import { describePattern } from './engine.mjs?v=nv3';
import {
  sanitizeSettings, createSession, recordResponse, finishTrial,
  createClock, clockStep, pauseClock, resumeClock,
} from './nback.mjs?v=nv3';
import { renderWorkedExamples } from './examples.mjs?v=nv3';
import { getSessionProgression } from '../cognivision/progression.mjs?v=auto-n1';

const $ = id => document.getElementById(id);
const VERDICTS = { hit: 'Hit', miss: 'Miss', falseAlarm: 'False alarm', correctRejection: 'Correct rejection' };
const STORAGE_KEY = 'poi.numbervision.session.v1';
const SETTINGS_KEY = 'poi.numbervision.settings.v1';
let settings = loadSettings();
let session = null;
let phase = 'ready';
let pausedPhase = 'playing';
let pauseReason = '';
let clock = null;
let stopped = false;
let frameRequest = 0;
let lastCheckpoint = 0;
let dockSignature = '';
let storageAvailable = true;

const active = () => phase === 'playing' || phase === 'countdown';
const seed = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const setText = (id, value) => { if ($(id).textContent !== String(value)) $(id).textContent = value; };

function loadSettings() {
  try {
    return sanitizeSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null') || {});
  } catch { return sanitizeSettings(); }
}

function save() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    if (!session || phase === 'ready') localStorage.removeItem(STORAGE_KEY);
    else {
      const snapshotClock = clock && active() ? clockStep(clock, performance.now()) : clock;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1, generatorVersion: session.generatorVersion ?? 1,
        settings: session.settings, seed: session.seed, phase, pausedPhase, stopped,
        history: session.history.map(result => ({
          responses: result.responses, responseTimes: result.responseTimes,
          elapsedMs: result.elapsedMs,
        })),
        responses: session.responses, responseTimes: session.responseTimes,
        clock: snapshotClock && { durationMs: snapshotClock.durationMs, remainingMs: snapshotClock.remainingMs },
      }));
    }
    storageAvailable = true;
    setText('save-status', phase === 'ready' ? 'Settings saved on this device' : 'Progress saved on this device');
  } catch {
    storageAvailable = false;
    setText('save-status', 'Progress stays in this tab; saving is unavailable');
  }
  lastCheckpoint = performance.now();
}

function replayResponses(rebuilt, record) {
  if (!Array.isArray(record.responses) || record.responses.length !== rebuilt.responses.length
      || record.responses.some(value => typeof value !== 'boolean')
      || !Array.isArray(record.responseTimes) || record.responseTimes.length !== rebuilt.responses.length) throw new Error('Invalid responses');
  for (let index = 0; index < record.responses.length; index += 1) {
    if (!record.responses[index]) continue;
    const elapsed = record.responseTimes[index];
    if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= rebuilt.settings.trialTime) throw new Error('Invalid response time');
    rebuilt = recordResponse(rebuilt, index, elapsed);
  }
  return rebuilt;
}

function restore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > 1500000) return false;
    const saved = JSON.parse(raw);
    if (saved.version !== 1 || typeof saved.seed !== 'string' || saved.seed.length > 160
        || !Array.isArray(saved.history) || !['countdown', 'playing', 'paused', 'summary'].includes(saved.phase)) return false;
    // Older saves contain only seed and responses. Replaying them with the new
    // catalogue would change their questions and rescore answers incorrectly.
    const generatorVersion = saved.generatorVersion === undefined ? 1 : saved.generatorVersion;
    let rebuilt = createSession({ settings: saved.settings, seed: saved.seed, generatorVersion });
    if (saved.history.length > rebuilt.settings.numTrials) return false;
    for (const record of saved.history) {
      rebuilt = replayResponses(rebuilt, record);
      rebuilt = finishTrial(rebuilt, { elapsedMs: record.elapsedMs });
    }
    const mode = saved.phase === 'paused' ? saved.pausedPhase : saved.phase;
    if (saved.phase === 'summary' || rebuilt.complete) {
      if (!rebuilt.complete && !saved.stopped) return false;
      phase = 'summary';
      stopped = !rebuilt.complete;
    } else {
      if (!['playing', 'countdown'].includes(mode) || (mode === 'countdown' && rebuilt.history.length)) return false;
      rebuilt = replayResponses(rebuilt, saved);
      const durationMs = mode === 'countdown' ? rebuilt.settings.countdownMs : rebuilt.settings.trialTime;
      const remainingMs = saved.clock?.remainingMs;
      if (saved.clock?.durationMs !== durationMs || !Number.isFinite(remainingMs) || remainingMs < 0 || remainingMs > durationMs) return false;
      clock = { ...createClock(durationMs, 0), remainingMs, elapsedMs: durationMs - remainingMs,
        deadlineMs: null, paused: true, expired: remainingMs <= 0 };
      phase = 'paused';
      pausedPhase = mode;
      pauseReason = 'Your saved session is paused. Resume with the same time remaining.';
    }
    settings = rebuilt.settings;
    session = rebuilt;
    if (phase === 'summary') applySessionProgression();
    return true;
  } catch { return false; }
}

// Derive the next distance from the completed session, never from an already
// adjusted preference. Reloading the same results cannot move another level.
function applySessionProgression() {
  const progression = getSessionProgression(session);
  settings = { ...session.settings, n: progression.nextN };
  return progression;
}

function cancelFrame() {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  frameRequest = 0;
}

function revealBoard() {
  const board = $('series-frame').getBoundingClientRect();
  const availableBottom = $('dock-shell').getBoundingClientRect().top - 12;
  if (board.top < 12 || board.bottom > availableBottom) {
    const top = Math.max(12, (availableBottom - board.height) / 2);
    window.scrollBy({ top: board.top - top, behavior: 'instant' });
  }
}

function scheduleFrame() {
  if (!active() || frameRequest) return;
  frameRequest = requestAnimationFrame(now => {
    frameRequest = 0;
    advanceTime(now);
    paintClock();
    if (active() && now - lastCheckpoint >= 500) save();
    scheduleFrame();
  });
}

function beginTrial() {
  phase = 'playing';
  // Generation/render preparation never consumes the next response window.
  clock = createClock(settings.trialTime, performance.now());
  render();
  save();
}

function closeTrial(endSession = false) {
  const trialIndex = session.trialIndex;
  session = finishTrial(session, { expectedTrialIndex: trialIndex,
    elapsedMs: clock?.elapsedMs ?? settings.trialTime });
  if (session.complete || endSession) {
    stopped = endSession && !session.complete;
    phase = 'summary';
    applySessionProgression();
    clock = null;
    cancelFrame();
    render();
    save();
  } else beginTrial();
}

function advanceTime(now = performance.now()) {
  if (!active() || !clock) return;
  clock = clockStep(clock, now);
  if (!clock.expired) return;
  if (phase === 'countdown') beginTrial();
  else closeTrial();
}

// A late event must not land in the series which replaced the one the player saw.
function acceptInput() {
  if (phase !== 'playing') return false;
  const trialIndex = session.trialIndex;
  advanceTime();
  return phase === 'playing' && trialIndex === session.trialIndex;
}

function startSession(nextSettings = settings) {
  cancelFrame();
  settings = sanitizeSettings(nextSettings);
  session = createSession({ settings, seed: seed() });
  stopped = false;
  pauseReason = '';
  if (settings.countdownMs) {
    phase = 'countdown';
    clock = createClock(settings.countdownMs, performance.now());
    render();
    save();
  } else beginTrial();
  revealBoard();
  scheduleFrame();
}

function startFromSetup() {
  if (!$('setup-form').reportValidity()) return;
  startSession(readSetup());
}

function stopSession() {
  if (!active() && phase !== 'paused') return;
  // Stop closes only the series already presented. Advancing first at a deadline
  // would create and score an extra series before the player ever saw it.
  const mode = phase === 'paused' ? pausedPhase : phase;
  if (mode === 'countdown') {
    cancelFrame();
    session = null;
    clock = null;
    phase = 'ready';
    fillSetup();
    render();
    save();
  } else if (mode === 'playing') {
    if (!clock.paused) clock = clockStep(clock, performance.now());
    closeTrial(true);
  }
}

function togglePlay() {
  if (document.querySelector('dialog[open]')) return;
  if (phase === 'ready') startFromSetup();
  else if (phase === 'summary') startSession();
  else stopSession();
}

function pause(reason = 'Resume when you are ready. Your remaining time is preserved.') {
  if (!active()) return;
  // An expired clock remains attached to its current series while paused. Resume
  // settles that deadline; Stop can still finish just the presented series.
  clock = pauseClock(clock, performance.now());
  pausedPhase = phase;
  phase = 'paused';
  pauseReason = reason;
  cancelFrame();
  render();
  save();
}

function resume() {
  if (phase !== 'paused' || document.querySelector('dialog[open]') || document.hidden) return;
  phase = pausedPhase;
  clock = resumeClock(clock, performance.now());
  advanceTime();
  render();
  save();
  revealBoard();
  scheduleFrame();
}

function metric(id, value, detail) {
  const small = document.createElement('small');
  small.textContent = detail;
  $(id).replaceChildren(document.createTextNode(value), small);
}

function renderMetrics() {
  const shownSettings = phase === 'summary' ? session.settings : settings;
  metric('level-label', `Level ${shownSettings.level}`, `${shownSettings.level + 1} operations · one pattern`);
  metric('n-label', `${shownSettings.n}-back`, shownSettings.n === 1 ? 'previous series' : `${shownSettings.n} series earlier`);
  const trial = phase === 'summary' ? session.history.length : session ? session.trialIndex + 1 : 0;
  metric('round-label', trial ? `Series ${trial}` : 'Ready', `of ${shownSettings.numTrials}`);
  const showScore = session?.history.length && (shownSettings.feedback === 'show' || phase === 'summary');
  metric('score-label', showScore ? `${session.score.accuracy}%` : '—',
    showScore ? `${session.score.hits} hits · ${session.score.misses} misses` : shownSettings.feedback === 'hide' ? 'shown at the end' : 'n-back accuracy');
}

const numberText = number => String(number).replace('-', '−');

function renderSeries() {
  const series = session?.series;
  if (!series) {
    $('series-values').replaceChildren();
    setText('series-title', 'Your number series');
    setText('series-description', 'The series appears when the session starts.');
    return;
  }
  setText('series-title', `Number series ${session.trialIndex + 1}`);
  setText('series-description', `Read left to right, then continue on the next row. ${series.terms.length} numbers show a repeating cycle of ${settings.level + 1} operations. Infer the entire rule, including its order and values.`);
  $('series-values').replaceChildren(...[...series.terms, null].map((value, index) => {
    const item = document.createElement('li');
    const position = document.createElement('span');
    position.className = 'term-index';
    position.textContent = String(index + 1).padStart(2, '0');
    position.setAttribute('aria-hidden', 'true');
    const number = document.createElement('strong');
    number.className = 'term-value';
    number.textContent = value === null ? '?' : numberText(value);
    if (value === null) {
      item.className = 'next-term';
      item.setAttribute('aria-label', 'Next term: work it out mentally. Match the complete rule, not this answer.');
    }
    item.append(position, number);
    return item;
  }));
}

function paintClock() {
  const timed = clock && (active() || phase === 'paused');
  const remaining = timed ? clock.remainingMs : settings.trialTime;
  const duration = timed ? clock.durationMs : settings.trialTime;
  const mode = phase === 'paused' ? pausedPhase : phase;
  setText('timer-label', mode === 'countdown' ? 'Starts in' : phase === 'ready' ? 'Time per series' : phase === 'paused' ? 'Time remaining · paused' : 'Next series in');
  setText('time-left', `${(Math.ceil(remaining / 100) / 10).toFixed(1)}s`);
  $('time-progress').value = duration ? remaining / duration : 0;
  $('time-progress').parentElement.classList.toggle('is-urgent', phase === 'playing' && remaining <= Math.min(5000, duration * 0.25));
  setText('cover-countdown', phase === 'countdown' ? Math.max(1, Math.ceil(remaining / 1000)) : '');
}

function renderBoardState() {
  const running = phase === 'playing';
  $('stage-cover').hidden = running;
  $('series').style.visibility = running ? 'visible' : 'hidden';
  $('cover-resume').hidden = phase !== 'paused';
  setText('phase-tag', phase === 'paused' ? 'Paused' : phase === 'countdown' ? 'Get ready' : phase === 'ready' ? 'Ready'
    : session.trialIndex < settings.n ? `Warm-up ${session.trialIndex + 1} / ${settings.n}` : `${settings.n}-back`);
  setText('series-kicker', session ? `Series ${session.trialIndex + 1} · ${settings.level + 1} operations · one pattern` : 'Reasoning × working memory');
  setText('series-heading', phase === 'ready' ? 'Find the rule. Remember its structure.' : phase === 'paused' ? 'Your place is kept.' : 'What rule repeats?');
  if (phase === 'ready') {
    setText('cover-title', 'A rule becomes a memory.');
    setText('cover-detail', 'Choose your Game settings above, then press Start NumberVision. Each series advances automatically when its timer ends.');
  } else if (phase === 'countdown') {
    setText('cover-title', 'Get ready.');
    setText('cover-detail', `${settings.trialTime / 1000} seconds per series. Press ${settings.keybindings[0].toUpperCase()} only when the complete rule matches ${settings.n} series back.`);
  } else if (phase === 'paused') {
    setText('cover-title', 'Session paused.');
    setText('cover-detail', pauseReason);
  }
  if (session) {
    const warmup = session.trialIndex < settings.n;
    setText('match-heading', warmup ? 'Remember the whole pattern.' : 'Same rule, all the way through?');
    setText('match-instruction', warmup
      ? `Infer the repeating cycle of ${settings.level + 1} operations. Remember every operation and its value, in order from the first number. The first ${settings.n === 1 ? 'series has' : `${settings.n} series have`} no earlier match yet.`
      : `Compare the complete rule with series ${session.targetTrialIndex + 1}, exactly ${settings.n} series back. Every operation, its value, and its place in the cycle must agree.`);
    setText('match-detail', warmup
      ? 'Leave Pattern untouched during warm-up. A press counts as a false alarm. The timer advances automatically.'
      : `Starting numbers may change. A changed operation, value or order makes a non-match. Press Pattern (${settings.keybindings[0].toUpperCase()}) once only when the entire rule matches.`);
    const result = session.lastResult;
    setText('last-trial-feedback', result && settings.feedback === 'show'
      ? `Series ${result.trialIndex + 1}: ${VERDICTS[result.verdicts[0]]}.` : '');
  }
  const ruleKey = document.querySelector('.rule-key');
  if (ruleKey) ruleKey.textContent = settings.keybindings[0].toUpperCase();
  paintClock();
}

function renderDock() {
  const signature = settings.keybindings[0];
  if (signature !== dockSignature) {
    dockSignature = signature;
    $('dock-left').replaceChildren();
    $('dock-right').replaceChildren();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'match-button pattern-button';
    button.dataset.feature = '0';
    const label = document.createElement('span');
    label.className = 'match-label pattern-label';
    label.textContent = 'Pattern';
    const key = document.createElement('kbd');
    key.className = 'key-cap';
    key.textContent = settings.keybindings[0].toUpperCase();
    const result = document.createElement('small');
    result.className = 'match-result';
    button.append(label, key, result);
    $('dock-left').append(button);
  }
  const button = document.querySelector('[data-feature="0"]');
  const pressed = Boolean(session?.responses[0] && phase !== 'summary');
  const feedback = pressed && settings.feedback === 'show';
  const hit = feedback && session.targets[0];
  button.disabled = phase !== 'playing' || pressed;
  button.setAttribute('aria-pressed', String(pressed));
  button.setAttribute('aria-label', `Whole pattern match (${settings.keybindings[0].toUpperCase()})${pressed ? ' — response recorded' : ''}`);
  button.classList.toggle('is-pressed', pressed);
  button.classList.toggle('is-hit', Boolean(hit));
  button.classList.toggle('is-false', feedback && !hit);
  button.querySelector('.match-result').textContent = pressed ? feedback ? hit ? 'Hit' : 'False alarm' : 'Recorded' : 'Match';
  setText('play-toggle', phase === 'ready' || phase === 'summary' ? 'Play' : 'Stop');
  $('play-toggle').setAttribute('aria-label', phase === 'ready' || phase === 'summary' ? 'Play session' : 'Stop session');
  const warmup = session && session.trialIndex < settings.n;
  setText('dock-instruction', phase === 'summary' ? `Session recorded. Your next session is set to ${settings.n}-back.`
    : phase === 'playing' && warmup ? 'Warm-up: remember the whole number pattern. No match yet.'
    : `Press Pattern only when the complete arithmetic rule matches ${settings.n} ${settings.n === 1 ? 'series' : 'series'} back.`);
  setText('dock-status', phase === 'ready' ? 'Choose your Game settings above, then start.'
    : phase === 'paused' ? 'Paused · Resume above · Space stops the session'
    : phase === 'countdown' ? 'Get ready · Your first series appears after the countdown'
    : phase === 'summary' ? `${session.history.length} ${session.history.length === 1 ? 'trial' : 'trials'} recorded`
    : pressed ? 'Match response recorded · Next series is automatic'
    : 'No response means no match · Next series is automatic');
}

function renderSummary() {
  const { score, settings: completedSettings } = session;
  const progression = getSessionProgression(session);
  document.querySelector('#summary-panel > .eyebrow').textContent = stopped ? 'Session stopped' : 'Session complete';
  setText('summary-heading', stopped ? 'Session stopped. Responses recorded.' : 'A rule becomes a memory.');
  setText('summary-description', `Level ${completedSettings.level}, ${completedSettings.n}-back. ${session.history.length} of ${completedSettings.numTrials} series presented. ${stopped ? 'The last presented series is included in your score.' : 'Every response and non-response is included in your score.'}`);
  setText('summary-n-title', progression.title);
  setText('summary-n-detail', progression.detail);
  $('summary-n-progression').dataset.outcome = progression.reason;
  setText('play-again', `Start ${settings.n}-back session`);
  setText('summary-trials', session.history.length);
  setText('summary-targets', session.history.filter(result => result.targets[0]).length);
  setText('summary-accuracy', `${score.accuracy}%`);
  setText('summary-hits', score.hits);
  setText('summary-misses', score.misses);
  setText('summary-false-alarms', score.falseAlarms);
  setText('summary-correct-rejections', score.correctRejections);
  $('feature-results').replaceChildren(...session.perFeature.map(result => {
    const row = document.createElement('tr');
    for (const [column, value] of ['Pattern', result.hits, result.misses, result.falseAlarms, result.correctRejections, `${result.accuracy}%`].entries()) {
      const cell = document.createElement(column ? 'td' : 'th');
      if (!column) cell.scope = 'row';
      cell.textContent = String(value);
      row.append(cell);
    }
    return row;
  }));
  setText('summary-suggestion', settings.level < 6
    ? `Level ${settings.level + 1} adds one more operation to the pattern. Every part still has to match together. Your next session uses ${settings.n}-back. You can also keep this pattern level and play fresh series.`
    : 'Repeat with fresh series, or change your n-back distance and pace in Settings.');
  $('next-level').hidden = settings.level >= 6;
  setText('next-level', `Try pattern level ${settings.level + 1}`);
  const review = $('trial-review');
  review.replaceChildren();
  const details = review.closest('details');
  if (details.open) renderTrialReview();
}

function renderTrialReview() {
  if (phase !== 'summary' || $('trial-review').childElementCount) return;
  $('trial-review').replaceChildren(...session.history.map(result => {
    const article = document.createElement('article');
    article.className = 'review-trial';
    const heading = document.createElement('h3');
    heading.textContent = `Series ${result.trialIndex + 1} · ${VERDICTS[result.verdicts[0]]}`;
    const terms = document.createElement('p');
    terms.className = 'review-series';
    terms.textContent = `${result.series.terms.map(numberText).join(', ')} …`;
    const rule = document.createElement('p');
    rule.className = 'review-rule';
    rule.textContent = `${describePattern(result.pattern)}. Next number: ${numberText(result.series.nextValue)}.`;
    const comparison = document.createElement('p');
    comparison.className = 'review-comparison';
    comparison.textContent = result.warmup ? 'Warm-up: no earlier series to compare.'
      : `Compared with series ${result.targetTrialIndex + 1}: ${describePattern(result.targetPattern)}. ${result.targets[0] ? 'All operations match in order.' : 'The complete rules differ.'}`;
    const outcome = document.createElement('p');
    outcome.className = 'review-outcome';
    outcome.textContent = result.responses[0]
      ? `You pressed Pattern after ${(result.responseTimes[0] / 1000).toFixed(1)} seconds.`
      : 'You left Pattern untouched.';
    article.append(heading, terms, rule, comparison, outcome);
    return article;
  }));
}

function renderSettingsOverview() {
  const shownSettings = phase === 'summary' ? session.settings : settings;
  $('settings-overview').hidden = phase === 'ready';
  const countdown = shownSettings.countdownMs ? `${shownSettings.countdownMs / 1000}s countdown` : 'No countdown';
  const feedback = shownSettings.feedback === 'show' ? 'Feedback on' : 'Feedback at the end';
  setText('settings-summary', `Level ${shownSettings.level} (${shownSettings.level + 1} operations) · ${shownSettings.n}-back · ${shownSettings.trialTime / 1000}s per series · ${countdown} · ${shownSettings.numTrials} series · ${feedback} · Key ${shownSettings.keybindings[0].toUpperCase()}`);
  setText('settings-overview-note', phase === 'summary'
    ? `These settings were used for this session. Your next session is set to ${settings.n}-back. Open settings to review or change it.`
    : phase === 'paused' ? 'Your game is paused. Resume to continue, or change settings for a new session.'
    : 'Open settings at any time; the game pauses while you choose.');
}

function render() {
  document.body.dataset.phase = phase;
  document.body.dataset.features = 1;
  $('play-area').hidden = phase === 'summary';
  $('summary-panel').hidden = phase !== 'summary';
  $('setup-panel').hidden = phase !== 'ready';
  $('match-panel').hidden = phase === 'ready';
  $('pause-toggle').disabled = phase === 'ready' || phase === 'summary';
  setText('pause-toggle', phase === 'paused' ? 'Resume' : 'Pause');
  renderSettingsOverview();
  renderMetrics();
  if (phase === 'summary') renderSummary();
  else { renderSeries(); renderBoardState(); }
  renderDock();
  if (!storageAvailable) setText('save-status', 'Progress stays in this tab; saving is unavailable');
}

function respond(index) {
  if (!acceptInput()) return;
  const next = recordResponse(session, index, clock.elapsedMs);
  if (next === session) return;
  session = next;
  renderDock();
  save();
}



function readSetup() {
  return sanitizeSettings({ ...settings, level: $('setup-level').value, n: $('setup-n').value,
    trialTime: Number($('setup-trial-time').value) * 1000, countdownMs: Number($('setup-countdown').value) * 1000,
    numTrials: $('setup-trials').value, feedback: $('setup-feedback').value,
    keybindings: [$('setup-key').value] });
}

function fillSetup() {
  $('setup-level').value = settings.level;
  $('setup-n').value = settings.n;
  $('setup-trial-time').value = settings.trialTime / 1000;
  $('setup-countdown').value = settings.countdownMs / 1000;
  $('setup-trials').value = settings.numTrials;
  $('setup-feedback').value = settings.feedback;
  $('setup-key').value = settings.keybindings[0].toUpperCase();
}

function fillSettings(draft = settings) {
  $('level-select').value = draft.level;
  $('n-select').value = draft.n;
  $('trial-time').value = draft.trialTime / 1000;
  $('countdown-time').value = draft.countdownMs / 1000;
  $('num-trials').value = draft.numTrials;
  $('feedback-select').value = draft.feedback;
  $('keybindings').replaceChildren(...draft.keybindings.map((key, index) => {
    const label = document.createElement('label');
    label.textContent = 'Whole pattern';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 1;
    input.pattern = '[A-Za-z0-9]';
    input.required = true;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Pattern response key');
    input.dataset.keybinding = index;
    input.dataset.previous = key.toUpperCase();
    input.value = key.toUpperCase();
    label.append(input);
    return label;
  }));
}

// Event bindings

// Pointerdown records at the actual touch/click time, as in N-tropy. Suppress its
// later synthetic click so a press held across the deadline cannot answer twice.
$('response-dock').addEventListener('pointerdown', event => {
  const button = event.target.closest('[data-feature]');
  if (!button || !event.isPrimary || event.button !== 0 || button.disabled) return;
  respond(Number(button.dataset.feature));
});
$('response-dock').addEventListener('click', event => {
  const button = event.target.closest('[data-feature]');
  if (button && event.detail === 0 && !button.disabled) respond(Number(button.dataset.feature));
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')
      || event.target.closest('input,select,textarea,[contenteditable="true"]')) return;
  const key = event.key.toLowerCase();
  if (key === ' ' && event.target.closest('button')) {
    const matchButton = event.target.closest('[data-feature]');
    if (matchButton) {
      event.preventDefault();
      if (!event.repeat) respond(Number(matchButton.dataset.feature));
    }
    return;
  }
  if (key === ' ' || key === 'escape') {
    event.preventDefault();
    if (event.repeat) return;
    if (key === ' ') togglePlay();
    else stopSession();
    return;
  }
  if (phase !== 'playing') return;
  const feature = settings.keybindings.indexOf(key);
  if (feature >= 0) {
    event.preventDefault();
    if (!event.repeat) respond(feature);
    return;
  }
});

$('play-toggle').addEventListener('click', togglePlay);
$('pause-toggle').addEventListener('click', () => phase === 'paused' ? resume() : pause());
$('cover-resume').addEventListener('click', resume);
$('setup-form').addEventListener('submit', event => { event.preventDefault(); startFromSetup(); });
$('setup-form').addEventListener('change', () => {
  if (phase !== 'ready' || !$('setup-form').checkValidity()) return;
  settings = readSetup();
  render(); save();
});
$('setup-key').addEventListener('input', event => {
  if (/^[a-z0-9]$/i.test(event.target.value)) event.target.value = event.target.value.toUpperCase();
});
$('setup-beginner').addEventListener('click', () => {
  if (phase !== 'ready') return;
  settings = sanitizeSettings();
  fillSetup();
  render(); save();
});
function openHelp(showExamples = false) {
  pause('Instructions are closed. Resume when you are ready.');
  renderWorkedExamples($('example-series'));
  $('help-dialog').showModal();
  if (showExamples) $('worked-examples').scrollIntoView({ block: 'start', behavior: 'instant' });
}
$('help-open').addEventListener('click', () => openHelp());
for (const button of document.querySelectorAll('[data-open-examples]')) button.addEventListener('click', () => openHelp(true));
function openSettings() {
  if (phase === 'ready' && $('setup-form').checkValidity()) settings = readSetup();
  pause('Settings are closed. Resume to keep this session and its remaining time.');
  fillSettings();
  setText('settings-start', phase === 'ready' ? 'Start NumberVision' : 'Start a new session');
  setText('settings-change-note', phase === 'ready'
    ? 'Nothing starts until you press Start NumberVision. Close to return to the settings on the main screen.'
    : phase === 'summary' ? 'Starting begins a fresh session with these settings. Close to keep viewing your results.'
    : 'Your current game is paused. Starting a new session replaces it with these settings. Close to keep your game and resume with the same time remaining.');
  $('settings-dialog').showModal();
}
for (const button of document.querySelectorAll('[data-open-settings]')) button.addEventListener('click', openSettings);
$('settings-beginner').addEventListener('click', () => fillSettings(sanitizeSettings()));
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click', () => $(button.dataset.close).close());
$('keybindings').addEventListener('input', event => {
  const input = event.target.closest('[data-keybinding]');
  if (!input) return;
  const key = input.value.toUpperCase();
  if (!/^[A-Z0-9]$/.test(key)) return;
  const other = [...document.querySelectorAll('[data-keybinding]')].find(field => field !== input && field.value.toUpperCase() === key);
  if (other) { other.value = input.dataset.previous; other.dataset.previous = other.value; }
  input.value = key;
  input.dataset.previous = key;
});
$('settings-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!$('settings-form').reportValidity()) return;
  const next = sanitizeSettings({ level: $('level-select').value, n: $('n-select').value,
    trialTime: Number($('trial-time').value) * 1000, countdownMs: Number($('countdown-time').value) * 1000,
    numTrials: $('num-trials').value, feedback: $('feedback-select').value,
    keybindings: [...document.querySelectorAll('[data-keybinding]')].map(field => field.value) });
  $('settings-dialog').close();
  startSession(next);
});
$('trial-review').closest('details').addEventListener('toggle', event => {
  if (event.target.open) renderTrialReview();
});
$('play-again').addEventListener('click', () => startSession());
$('next-level').addEventListener('click', () => {
  if (settings.level < 6) startSession({ ...settings, level: settings.level + 1 });
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause('Paused while you were away. Resume with the same time remaining.');
});
window.addEventListener('pagehide', () => {
  pause('Your saved session is paused. Resume with the same time remaining.');
  save();
});

if (!restore()) {
  session = null;
  clock = null;
  phase = 'ready';
}
fillSetup();
render();
if (phase === 'paused') revealBoard();
save();

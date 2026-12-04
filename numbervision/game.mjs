import { describePattern, getLevelRule, getLevelCatalogueCount, inspectSeries, MAX_LEVEL } from './engine.mjs?v=nv5';
import {
  MAX_N, PRESETS, sanitizeSettings, createSession, recordResponse, finishTrial,
  createClock, clockStep, pauseClock, resumeClock, computeDiagnostics,
} from './nback.mjs?v=nv5';
import { renderWorkedExamples, explainLureMethod } from './examples.mjs?v=nv5';
import { getSessionProgression } from '../cognivision/progression.mjs?v=auto-n2';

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
const isUntimed = () => Boolean(session && session.settings.pacing === 'untimed' && phase === 'playing');
const seed = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const setText = (id, value) => {
  const el = $(id);
  if (el && el.textContent !== String(value)) el.textContent = value;
};

function createUntimedClock(now, elapsedMs = 0) {
  return { untimed: true, durationMs: 0, remainingMs: 0, elapsedMs, startedAt: now, deadlineMs: null, paused: false, expired: false };
}

function stepClock(currentClock, now) {
  if (!currentClock) return null;
  if (currentClock.untimed) {
    if (currentClock.paused) return currentClock;
    const delta = Math.max(0, now - currentClock.startedAt);
    return { ...currentClock, elapsedMs: currentClock.elapsedMs + delta, startedAt: now };
  }
  return clockStep(currentClock, now);
}

function freezeClock(currentClock, now) {
  if (!currentClock) return null;
  if (currentClock.untimed) {
    const stepped = stepClock(currentClock, now);
    return { ...stepped, startedAt: null, paused: true };
  }
  return pauseClock(currentClock, now);
}

function unfreezeClock(currentClock, now) {
  if (!currentClock) return null;
  if (currentClock.untimed) {
    if (!currentClock.paused) return currentClock;
    return { ...currentClock, startedAt: now, paused: false };
  }
  return resumeClock(currentClock, now);
}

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
      const snapshotClock = clock && active() ? stepClock(clock, performance.now()) : clock;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1, generatorVersion: session.generatorVersion ?? 1,
        settings: session.settings, seed: session.seed, phase, pausedPhase, stopped,
        history: session.history.map(result => ({
          responses: result.responses, responseTimes: result.responseTimes,
          elapsedMs: result.elapsedMs,
        })),
        responses: session.responses, responseTimes: session.responseTimes,
        clock: snapshotClock && (snapshotClock.untimed
          ? { untimed: true, elapsedMs: Math.round(snapshotClock.elapsedMs) }
          : { durationMs: snapshotClock.durationMs, remainingMs: snapshotClock.remainingMs }),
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
  const untimed = rebuilt.settings.pacing === 'untimed';
  if (!Array.isArray(record.responses) || record.responses.length !== rebuilt.responses.length
      || record.responses.some(value => typeof value !== 'boolean')
      || !Array.isArray(record.responseTimes) || record.responseTimes.length !== rebuilt.responses.length) throw new Error('Invalid responses');
  for (let index = 0; index < record.responses.length; index += 1) {
    if (!record.responses[index]) continue;
    const elapsed = record.responseTimes[index];
    if (!Number.isFinite(elapsed) || elapsed < 0 || (!untimed && elapsed >= rebuilt.settings.trialTime)) throw new Error('Invalid response time');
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
    // Older saves contain only seed and responses. Replaying them with a newer
    // generator would change their questions and rescore answers incorrectly.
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
      if (mode === 'playing' && rebuilt.settings.pacing === 'untimed') {
        const elapsedMs = saved.clock?.elapsedMs;
        if (!saved.clock?.untimed || !Number.isFinite(elapsedMs) || elapsedMs < 0) return false;
        clock = { ...createUntimedClock(0, elapsedMs), startedAt: null, paused: true };
      } else {
        const durationMs = mode === 'countdown' ? rebuilt.settings.countdownMs : rebuilt.settings.trialTime;
        const remainingMs = saved.clock?.remainingMs;
        if (saved.clock?.durationMs !== durationMs || !Number.isFinite(remainingMs) || remainingMs < 0 || remainingMs > durationMs) return false;
        clock = {
          ...createClock(durationMs, 0), remainingMs, elapsedMs: durationMs - remainingMs,
          deadlineMs: null, paused: true, expired: remainingMs <= 0,
        };
      }
      phase = 'paused';
      pausedPhase = mode;
      pauseReason = 'Your saved session is paused. Resume when you are ready.';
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
  const maxN = (session.generatorVersion ?? 1) === 3 ? MAX_N : 5;
  const progression = getSessionProgression(session, { maxN });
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
  clock = session.settings.pacing === 'untimed'
    ? createUntimedClock(performance.now())
    : createClock(settings.trialTime, performance.now());
  render();
  save();
}

function closeTrial(endSession = false) {
  const trialIndex = session.trialIndex;
  const elapsed = clock ? Math.round(clock.elapsedMs) : settings.trialTime;
  session = finishTrial(session, { expectedTrialIndex: trialIndex, elapsedMs: elapsed });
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
  clock = stepClock(clock, now);
  if (clock.untimed || !clock.expired) return;
  if (phase === 'countdown') beginTrial();
  else closeTrial();
}

function advanceUntimedTrial() {
  if (phase !== 'playing' || !session || session.settings.pacing !== 'untimed') return;
  clock = stepClock(clock, performance.now());
  closeTrial(false);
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
  session = createSession({ settings, seed: seed(), generatorVersion: 3 });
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
    if (clock && !clock.paused) clock = stepClock(clock, performance.now());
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
  clock = freezeClock(clock, performance.now());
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
  clock = unfreezeClock(clock, performance.now());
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

function activeLevelRule(shownSettings) {
  const isV3 = !session || (session.generatorVersion ?? 1) === 3;
  if (isV3) return getLevelRule(shownSettings.level);
  return {
    level: shownSettings.level,
    name: `${shownSettings.level + 1} repeating operations`,
    shortName: `${shownSettings.level + 1} operations`,
    tier: 'Classic saved session',
    termCount: (shownSettings.level + 1) * 2 + 1,
    summary: `Repeating cycle of ${shownSettings.level + 1} arithmetic operations.`,
    whatToRemember: `Remember all ${shownSettings.level + 1} operations and their values in order.`,
    invariance: 'Starting values change; every operation, value, and order must agree.',
  };
}

function renderMetrics() {
  const shownSettings = phase === 'summary' ? session.settings : settings;
  const rule = activeLevelRule(shownSettings);
  metric('level-label', `Level ${shownSettings.level}`, rule.shortName);
  metric('n-label', `${shownSettings.n}-back`, shownSettings.n === 1 ? 'previous series' : `${shownSettings.n} series earlier`);
  const trial = phase === 'summary' ? session.history.length : session ? session.trialIndex + 1 : 0;
  metric('round-label', trial ? `Series ${trial}` : 'Ready', `of ${shownSettings.numTrials}`);
  const showScore = session?.history.length && (shownSettings.feedback === 'show' || phase === 'summary');
  metric('score-label', showScore ? `${session.score.accuracy}%` : '—',
    showScore ? `${session.score.hits} hits · ${session.score.misses} misses` : shownSettings.feedback === 'hide' ? 'shown at the end' : 'n-back accuracy');
}

const numberText = number => String(number).replace('-', '−');

function shouldShowVisualCues(activeSettings) {
  if ((session?.generatorVersion ?? 3) !== 3) return false;
  if (activeSettings.level > 2) return false;
  return activeSettings.visualCues === 'show' || activeSettings.visualCues === 'auto';
}

function buildVisualCue(value, level, maxVal) {
  if (!Number.isInteger(value) || value < 1) return null;
  if (level === 1 && value <= 12) {
    // Fixed-baseline vertical block tower so a 5-year-old immediately sees the staircase shape
    const tower = document.createElement('span');
    tower.className = 'term-tower';
    tower.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < value; i += 1) {
      const block = document.createElement('i');
      block.className = 'term-block';
      tower.append(block);
    }
    return tower;
  }
  if (value <= 15) {
    const grid = document.createElement('span');
    grid.className = 'term-dots';
    grid.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < value; i += 1) {
      const dot = document.createElement('i');
      dot.className = 'term-dot';
      grid.append(dot);
    }
    return grid;
  }
  const bar = document.createElement('progress');
  bar.className = 'term-bar';
  bar.max = maxVal;
  bar.value = Math.min(maxVal, value);
  bar.setAttribute('aria-hidden', 'true');
  return bar;
}

function renderSeries() {
  const series = session?.series;
  if (!series) {
    $('series-values').replaceChildren();
    setText('series-title', 'Your number series');
    setText('series-description', 'The series appears when the session starts.');
    return;
  }
  const shownSettings = session.settings;
  const rule = activeLevelRule(shownSettings);
  const showCues = shouldShowVisualCues(shownSettings);
  const maxBar = shownSettings.level === 1 ? 12 : 99;
  $('series-values').classList.toggle('has-visual-cues', showCues);
  $('series-values').classList.toggle('has-step-towers', showCues && shownSettings.level === 1);
  $('series-values').dataset.termCount = String(series.terms.length);
  setText('series-title', `Number series ${session.trialIndex + 1}`);
  setText('series-description', `Level ${shownSettings.level}: ${rule.name}. ${series.terms.length} numbers shown. ${rule.whatToRemember}`);
  setText('series-question', shownSettings.level === 1
    ? 'Watch how the block towers climb, drop, or stay level from left to right.'
    : shownSettings.level === 12
      ? 'Identify the pure structural architecture. Ignore every specific number and compare form.'
      : shownSettings.level === 8 || shownSettings.level === 10 || shownSettings.level === 11
        ? 'Separate odd and even positions mentally. Predict what comes next.'
        : 'Find the hidden rule. Predict what comes next mentally.');
  const items = shownSettings.level === 1 ? [...series.terms] : [...series.terms, null];
  $('series-values').replaceChildren(...items.map((value, index) => {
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
      item.append(position, number);
    } else {
      item.append(position, number);
      if (showCues) {
        const cue = buildVisualCue(value, shownSettings.level, maxBar);
        if (cue) item.append(cue);
      }
    }
    return item;
  }));
}

function paintClock() {
  const mode = phase === 'paused' ? pausedPhase : phase;
  const untimedMode = (session?.settings.pacing === 'untimed' && mode === 'playing')
    || (phase === 'ready' && settings.pacing === 'untimed');
  const progressEl = $('time-progress');
  const clockWrap = $('trial-clock');

  if (untimedMode) {
    const elapsed = clock && clock.untimed ? clock.elapsedMs : 0;
    setText('timer-label', phase === 'ready' ? 'Self-paced (untimed)' : phase === 'paused' ? 'Elapsed · paused' : 'Elapsed · self-paced');
    setText('time-left', phase === 'ready' ? 'Untimed' : `${(elapsed / 1000).toFixed(1)}s`);
    progressEl.hidden = true;
    clockWrap.classList.remove('is-urgent');
    setText('cover-countdown', '');
    return;
  }

  progressEl.hidden = false;
  const timed = clock && !clock.untimed && (active() || phase === 'paused');
  const remaining = timed ? clock.remainingMs : settings.trialTime;
  const duration = timed ? clock.durationMs : settings.trialTime;
  setText('timer-label', mode === 'countdown' ? 'Starts in' : phase === 'ready' ? 'Time per series' : phase === 'paused' ? 'Time remaining · paused' : 'Next series in');
  setText('time-left', `${(Math.ceil(remaining / 100) / 10).toFixed(1)}s`);
  progressEl.value = duration ? remaining / duration : 0;
  clockWrap.classList.toggle('is-urgent', phase === 'playing' && remaining <= Math.min(5000, duration * 0.25));
  setText('cover-countdown', phase === 'countdown' ? Math.max(1, Math.ceil(remaining / 1000)) : '');
}

function renderLevelPreview() {
  const rule = getLevelRule(settings.level);
  const count = getLevelCatalogueCount(rule.level);
  setText('preview-tier', `${rule.tier} · ${rule.termCount} numbers · ${count.toLocaleString()}+ distinct patterns`);
  setText('preview-title', `Level ${rule.level} · ${rule.name}`);
  setText('preview-summary', rule.summary);
  setText('preview-invariance', `${rule.whatToRemember} ${rule.invariance}`);
  for (const card of document.querySelectorAll('[data-preset]')) {
    const preset = PRESETS[card.dataset.preset];
    const selected = preset && preset.settings.level === settings.level
      && preset.settings.n === settings.n && preset.settings.pacing === settings.pacing;
    card.classList.toggle('is-selected', Boolean(selected));
    card.setAttribute('aria-pressed', String(Boolean(selected)));
  }
  const timeInput = $('setup-trial-time');
  if (timeInput) timeInput.disabled = settings.pacing === 'untimed';
}

function renderBoardState() {
  const running = phase === 'playing';
  const shownSettings = session ? session.settings : settings;
  const rule = activeLevelRule(shownSettings);
  $('stage-cover').hidden = running;
  $('series').style.visibility = running ? 'visible' : 'hidden';
  $('cover-resume').hidden = phase !== 'paused';
  setText('phase-tag', phase === 'paused' ? 'Paused' : phase === 'countdown' ? 'Get ready' : phase === 'ready' ? 'Ready'
    : session.trialIndex < shownSettings.n ? `Warm-up ${session.trialIndex + 1} / ${shownSettings.n}` : `${shownSettings.n}-back`);
  setText('series-kicker', session
    ? `Series ${session.trialIndex + 1} · Level ${shownSettings.level} · ${rule.name}`
    : 'Relational reasoning × working memory');
  setText('series-heading', phase === 'ready' ? 'Find the relation. Hold the structure.' : phase === 'paused' ? 'Your place is kept.' : rule.name);

  if (phase === 'ready') {
    setText('cover-title', 'A rule becomes a memory.');
    setText('cover-detail', 'Choose your level and pacing above, then press Start NumberVision.');
  } else if (phase === 'countdown') {
    setText('cover-title', 'Get ready.');
    setText('cover-detail', shownSettings.pacing === 'untimed'
      ? `Self-paced mode. Press ${shownSettings.keybindings[0].toUpperCase()} for a match, then press Next series (or Enter).`
      : `${shownSettings.trialTime / 1000} seconds per series. Press ${shownSettings.keybindings[0].toUpperCase()} only when the complete rule matches ${shownSettings.n} series back.`);
  } else if (phase === 'paused') {
    setText('cover-title', 'Session paused.');
    setText('cover-detail', pauseReason);
  }

  if (session) {
    const warmup = session.trialIndex < shownSettings.n;
    setText('match-heading', warmup ? 'Remember this rule.' : `Same rule as series ${session.targetTrialIndex + 1}?`);
    setText('match-instruction', warmup
      ? `Infer the Level ${shownSettings.level} rule and hold it in memory. The first ${shownSettings.n === 1 ? 'series has' : `${shownSettings.n} series have`} no earlier comparison yet.`
      : `Compare the complete rule with series ${session.targetTrialIndex + 1}, exactly ${shownSettings.n} series back.`);
    setText('match-detail', warmup
      ? 'Leave Pattern untouched during warm-up. A press counts as a false alarm.'
      : `Press Pattern (${shownSettings.keybindings[0].toUpperCase()}) once only when the complete rule agrees.`);
    setText('level-rule-name', `Level ${shownSettings.level} · ${rule.name}`);
    setText('level-rule-remember', rule.whatToRemember);
    setText('level-rule-inv', rule.invariance);
    setText('open-level-examples', `See Level ${shownSettings.level} comparisons`);
    setText('response-rule-pace', shownSettings.pacing === 'untimed'
      ? 'Self-paced: tap Next series (or Enter) when ready.'
      : 'Nothing to type or confirm. The timer keeps moving.');
    const result = session.lastResult;
    setText('last-trial-feedback', result && shownSettings.feedback === 'show'
      ? `Series ${result.trialIndex + 1}: ${VERDICTS[result.verdicts[0]]}.` : '');
  }
  const ruleKey = document.querySelector('.rule-key');
  if (ruleKey) ruleKey.textContent = shownSettings.keybindings[0].toUpperCase();
  paintClock();
}

function renderDock() {
  const shownSettings = session && phase !== 'ready' ? session.settings : settings;
  const untimedDock = shownSettings.pacing === 'untimed' && phase !== 'ready' && phase !== 'summary';
  const signature = `${shownSettings.keybindings[0]}:${untimedDock ? 'u' : 't'}`;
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
    key.textContent = shownSettings.keybindings[0].toUpperCase();
    const result = document.createElement('small');
    result.className = 'match-result';
    button.append(label, key, result);
    $('dock-left').append(button);

    if (untimedDock) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.id = 'next-series-btn';
      nextBtn.className = 'next-series-button';
      nextBtn.dataset.nextSeries = 'true';
      const nextLabel = document.createElement('span');
      nextLabel.textContent = 'Next series';
      const enterCap = document.createElement('kbd');
      enterCap.className = 'key-cap key-cap-wide';
      enterCap.textContent = '↵';
      nextBtn.append(nextLabel, enterCap);
      $('dock-right').append(nextBtn);
    }
  }
  const button = document.querySelector('[data-feature="0"]');
  const pressed = Boolean(session?.responses[0] && phase !== 'summary');
  const feedback = pressed && shownSettings.feedback === 'show';
  const hit = feedback && session.targets[0];
  button.disabled = phase !== 'playing' || pressed;
  button.setAttribute('aria-pressed', String(pressed));
  button.setAttribute('aria-label', `Whole pattern match (${shownSettings.keybindings[0].toUpperCase()})${pressed ? ' — response recorded' : ''}`);
  button.classList.toggle('is-pressed', pressed);
  button.classList.toggle('is-hit', Boolean(hit));
  button.classList.toggle('is-false', feedback && !hit);
  button.querySelector('.match-result').textContent = pressed ? feedback ? hit ? 'Hit' : 'False alarm' : 'Recorded' : 'Match';

  const nextBtn = document.querySelector('[data-next-series]');
  if (nextBtn) {
    nextBtn.disabled = phase !== 'playing';
    const isLast = session && session.trialIndex + 1 >= session.settings.numTrials;
    nextBtn.querySelector('span').textContent = isLast ? 'Finish' : 'Next series';
  }

  setText('play-toggle', phase === 'ready' || phase === 'summary' ? 'Play' : 'Stop');
  $('play-toggle').setAttribute('aria-label', phase === 'ready' || phase === 'summary' ? 'Play session' : 'Stop session');
  const warmup = session && session.trialIndex < shownSettings.n;
  setText('dock-instruction', phase === 'summary' ? `Session recorded. Your next session is set to ${settings.n}-back.`
    : phase === 'playing' && warmup ? 'Warm-up: remember the complete rule. No match yet.'
    : `Press Pattern only when the complete rule matches ${shownSettings.n} ${shownSettings.n === 1 ? 'series' : 'series'} back.`);
  setText('dock-status', phase === 'ready' ? 'Choose your settings above, then start.'
    : phase === 'paused' ? 'Paused · Resume above · Space stops the session'
    : phase === 'countdown' ? 'Get ready · Your first series appears after the countdown'
    : phase === 'summary' ? `${session.history.length} ${session.history.length === 1 ? 'trial' : 'trials'} recorded`
    : untimedDock
      ? (pressed ? 'Match response recorded · Press Next series (Enter) to continue' : 'No press means no match · Press Next series (Enter) when ready')
      : (pressed ? 'Match response recorded · Next series is automatic' : 'No response means no match · Next series is automatic'));
}

function renderSummary() {
  const { score, settings: completedSettings } = session;
  const maxN = (session.generatorVersion ?? 1) === 3 ? MAX_N : 5;
  const progression = getSessionProgression(session, { maxN });
  const rule = activeLevelRule(completedSettings);
  const diagnostics = computeDiagnostics(session.history);

  document.querySelector('#summary-panel > .eyebrow').textContent = stopped ? 'Session stopped' : 'Session complete';
  setText('summary-heading', stopped ? 'Session stopped. Responses recorded.' : 'A rule becomes a memory.');
  setText('summary-description', `Level ${completedSettings.level} (${rule.name}), ${completedSettings.n}-back. ${session.history.length} of ${completedSettings.numTrials} series presented. ${stopped ? 'The last presented series is included in your score.' : 'Every response and non-response is included in your score.'}`);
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

  // Signal-detection & relational diagnostics
  setText('diag-dprime', diagnostics.dPrime.toFixed(2));
  setText('diag-criterion', `${diagnostics.criterion >= 0 ? '+' : ''}${diagnostics.criterion.toFixed(2)} · ${diagnostics.biasLabel}`);
  setText('diag-hit-rt', diagnostics.medianHitRtMs === null ? '—' : `${(diagnostics.medianHitRtMs / 1000).toFixed(1)}s`);
  setText('diag-rates', diagnostics.hitRate === null
    ? '—'
    : `${diagnostics.hitRate}% hit · ${diagnostics.falseAlarmRate ?? 0}% FA`);

  $('lure-breakdown').replaceChildren(...(diagnostics.lureBreakdown.length
    ? diagnostics.lureBreakdown.map(entry => {
      const row = document.createElement('tr');
      for (const [col, val] of [entry.label, entry.presented, entry.falseAlarms, entry.correctRejections, `${entry.faRate}%`].entries()) {
        const cell = document.createElement(col ? 'td' : 'th');
        if (!col) cell.scope = 'row';
        cell.textContent = String(val);
        row.append(cell);
      }
      return row;
    })
    : [(() => {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 5;
      cell.textContent = 'No non-match trials recorded yet.';
      row.append(cell);
      return row;
    })()]));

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

  const maxLevel = (session.generatorVersion ?? 1) === 3 ? MAX_LEVEL : 6;
  const nextRule = settings.level < maxLevel ? getLevelRule(settings.level + 1) : null;
  setText('summary-suggestion', nextRule
    ? `Next relational tier: Level ${nextRule.level} (${nextRule.name}) — ${nextRule.summary} Your next session automatically uses ${settings.n}-back.`
    : 'You are at the apex relational tier (Level 12). Push memory distance up to 12-back or tighten pace in Settings.');
  $('next-level').hidden = settings.level >= maxLevel;
  if (nextRule) setText('next-level', `Try Level ${nextRule.level}: ${nextRule.shortName}`);
  const review = $('trial-review');
  review.replaceChildren();
  const details = review.closest('details');
  if (details.open) renderTrialReview();
}

function renderTrialReview() {
  if (phase !== 'summary' || $('trial-review').childElementCount) return;
  const isV3 = (session.generatorVersion ?? 1) === 3;
  $('trial-review').replaceChildren(...session.history.map(result => {
    const article = document.createElement('article');
    article.className = `review-trial verdict-${result.verdicts[0]}`;
    const heading = document.createElement('h3');
    const method = result.series.generation?.method;
    const lureTag = !result.warmup && !result.targets[0] && method && method !== 'new-series'
      ? (method === 'wrong-distance-rule'
        ? ` · Wrong-distance lure (${result.series.generation.lagDistance || '?'} back)`
        : ' · Close lure')
      : '';
    heading.textContent = `Series ${result.trialIndex + 1} · ${VERDICTS[result.verdicts[0]]}${lureTag}`;

    const terms = document.createElement('p');
    terms.className = 'review-series';
    terms.textContent = `${result.series.terms.map(numberText).join(', ')}  →  ${numberText(result.series.nextValue)}`;

    const rule = document.createElement('p');
    rule.className = 'review-rule';
    rule.textContent = describePattern(result.pattern);

    const nodes = [heading, terms, rule];
    if (isV3) {
      try {
        const info = inspectSeries(result.series.terms, result.series.level);
        if (info.steps.length) {
          const breakdown = document.createElement('ul');
          breakdown.className = 'review-steps';
          for (const step of info.steps) {
            const li = document.createElement('li');
            li.textContent = step;
            breakdown.append(li);
          }
          nodes.push(breakdown);
        }
      } catch { /* ignore */ }
    }

    const comparison = document.createElement('p');
    comparison.className = 'review-comparison';
    if (result.warmup) {
      comparison.textContent = 'Warm-up: no earlier series to compare.';
    } else if (result.targets[0]) {
      comparison.textContent = `Compared with series ${result.targetTrialIndex + 1}: ${describePattern(result.targetPattern)}. Exact relational match.`;
    } else {
      const reason = method === 'wrong-distance-rule'
        ? `Familiarity lure borrowed from series ${(result.series.generation.sourceTrialIndex ?? 0) + 1} (wrong lag).`
        : explainLureMethod(method);
      comparison.textContent = `Compared with series ${result.targetTrialIndex + 1}: ${describePattern(result.targetPattern)}. ${reason}`;
    }

    const outcome = document.createElement('p');
    outcome.className = 'review-outcome';
    outcome.textContent = result.responses[0]
      ? `You pressed Pattern after ${(result.responseTimes[0] / 1000).toFixed(1)}s.`
      : `You left Pattern untouched (${(result.elapsedMs / 1000).toFixed(1)}s).`;
    nodes.push(comparison, outcome);
    article.append(...nodes);
    return article;
  }));
}

function renderSettingsOverview() {
  const shownSettings = phase === 'summary' ? session.settings : settings;
  const rule = activeLevelRule(shownSettings);
  $('settings-overview').hidden = phase === 'ready';
  const pace = shownSettings.pacing === 'untimed' ? 'Self-paced' : `${shownSettings.trialTime / 1000}s per series`;
  const countdown = shownSettings.countdownMs ? `${shownSettings.countdownMs / 1000}s countdown` : 'No countdown';
  const feedback = shownSettings.feedback === 'show' ? 'Feedback on' : 'Feedback at the end';
  setText('settings-summary', `Level ${shownSettings.level} (${rule.shortName}) · ${shownSettings.n}-back · ${pace} · ${countdown} · ${shownSettings.numTrials} series · ${feedback} · Key ${shownSettings.keybindings[0].toUpperCase()}`);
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
  if (phase === 'ready') renderLevelPreview();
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
  return sanitizeSettings({
    ...settings,
    level: $('setup-level').value,
    n: $('setup-n').value,
    pacing: $('setup-pacing').value,
    trialTime: Number($('setup-trial-time').value) * 1000,
    countdownMs: Number($('setup-countdown').value) * 1000,
    numTrials: $('setup-trials').value,
    visualCues: $('setup-visual-cues').value,
    feedback: $('setup-feedback').value,
    keybindings: [$('setup-key').value],
  });
}

function fillSetup() {
  $('setup-level').value = settings.level;
  $('setup-n').value = settings.n;
  $('setup-pacing').value = settings.pacing;
  $('setup-trial-time').value = settings.trialTime / 1000;
  $('setup-trial-time').disabled = settings.pacing === 'untimed';
  $('setup-countdown').value = settings.countdownMs / 1000;
  $('setup-trials').value = settings.numTrials;
  $('setup-visual-cues').value = settings.visualCues;
  $('setup-feedback').value = settings.feedback;
  $('setup-key').value = settings.keybindings[0].toUpperCase();
}

function fillSettings(draft = settings) {
  $('level-select').value = draft.level;
  $('n-select').value = draft.n;
  $('pacing-select').value = draft.pacing;
  $('trial-time').value = draft.trialTime / 1000;
  $('trial-time').disabled = draft.pacing === 'untimed';
  $('countdown-time').value = draft.countdownMs / 1000;
  $('num-trials').value = draft.numTrials;
  $('visual-cues-select').value = draft.visualCues;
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
  const nextBtn = event.target.closest('[data-next-series]');
  if (nextBtn && !nextBtn.disabled) {
    advanceUntimedTrial();
    return;
  }
  const button = event.target.closest('[data-feature]');
  if (button && event.detail === 0 && !button.disabled) respond(Number(button.dataset.feature));
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')
      || event.target.closest('input,select,textarea,[contenteditable="true"]')) return;
  const key = event.key.toLowerCase();
  if (key === 'enter' && phase === 'playing' && session?.settings.pacing === 'untimed' && !event.target.closest('button')) {
    event.preventDefault();
    if (!event.repeat) advanceUntimedTrial();
    return;
  }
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
  const feature = session.settings.keybindings.indexOf(key);
  if (feature >= 0) {
    event.preventDefault();
    if (!event.repeat) respond(feature);
  }
});

$('play-toggle').addEventListener('click', togglePlay);
$('pause-toggle').addEventListener('click', () => phase === 'paused' ? resume() : pause());
$('cover-resume').addEventListener('click', resume);
$('setup-form').addEventListener('submit', event => { event.preventDefault(); startFromSetup(); });
$('setup-form').addEventListener('change', () => {
  if (phase !== 'ready' || !$('setup-form').checkValidity()) return;
  settings = readSetup();
  fillSetup();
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

for (const card of document.querySelectorAll('[data-preset]')) {
  card.addEventListener('click', () => {
    if (phase !== 'ready') return;
    const preset = PRESETS[card.dataset.preset];
    if (!preset) return;
    settings = sanitizeSettings({ ...preset.settings, keybindings: settings.keybindings });
    fillSetup();
    render(); save();
  });
}

for (const btn of document.querySelectorAll('[data-dialog-preset]')) {
  btn.addEventListener('click', () => {
    const preset = PRESETS[btn.dataset.dialogPreset];
    if (!preset) return;
    fillSettings(sanitizeSettings({ ...preset.settings, keybindings: settings.keybindings }));
  });
}

$('pacing-select').addEventListener('change', () => {
  $('trial-time').disabled = $('pacing-select').value === 'untimed';
});

function openHelp(showExamples = false) {
  pause('Instructions are closed. Resume when you are ready.');
  const targetLevel = session && phase !== 'ready' ? session.settings.level : settings.level;
  renderWorkedExamples($('example-series'), { level: targetLevel });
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
    : 'Your current game is paused. Starting a new session replaces it with these settings. Close to keep your game and resume.');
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
  const next = sanitizeSettings({
    level: $('level-select').value,
    n: $('n-select').value,
    pacing: $('pacing-select').value,
    trialTime: Number($('trial-time').value) * 1000,
    countdownMs: Number($('countdown-time').value) * 1000,
    numTrials: $('num-trials').value,
    visualCues: $('visual-cues-select').value,
    feedback: $('feedback-select').value,
    keybindings: [...document.querySelectorAll('[data-keybinding]')].map(field => field.value),
  });
  $('settings-dialog').close();
  startSession(next);
});

$('trial-review').closest('details').addEventListener('toggle', event => {
  if (event.target.open) renderTrialReview();
});
$('play-again').addEventListener('click', () => startSession());
$('next-level').addEventListener('click', () => {
  if (settings.level < MAX_LEVEL) startSession({ ...settings, level: settings.level + 1 });
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause('Paused while you were away. Resume when you are ready.');
});
window.addEventListener('pagehide', () => {
  pause('Your saved session is paused. Resume when you are ready.');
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

import {
  sanitizeSettings, createSession, recordResponse, finishTrial,
  createClock, clockStep, pauseClock, resumeClock,
} from './nback.mjs?v=cv5';
import { renderWorkedExamples } from './examples.mjs?v=cv5';
import {
  MIN_LEVEL, MAX_LEVEL, DIRS, getLevelRule,
  createInitialPlayState, applyPlayStep, isGoalState,
} from './relational.mjs?v=cv5';
import { getWorld, MANIFOLDS, MazeSound } from './maze-worlds.mjs?v=cv5';
import { MazeStage } from './maze-stage.mjs?v=cv5';
import { getSessionProgression } from './progression.mjs?v=auto-n1';

const $ = id => document.getElementById(id);
const LABELS = { N: 'Up', E: 'Right', S: 'Down', W: 'Left' };
const VERDICTS = { hit: 'Hit', miss: 'Miss', falseAlarm: 'False alarm', correctRejection: 'Correct rejection' };
const STORAGE_KEY = 'poi.cognivision.session.v5';
const SETTINGS_KEY = 'poi.cognivision.settings.v5';

const LEVEL_LEGEND_HINTS = Object.freeze({
  1: 'Star Shortcut (★) · Color Switch (S1) · Ember (!)',
  2: 'Switch (S1) → Gate (G1) conduit vs Open Bypass',
  3: '2-Beat Tide Gate (Even / Odd phase dial)',
  4: 'Cascading Switch→Gate Circuits (S1→G1→S2→G2)',
  5: 'Golden Energy Wells (+) vs Violet Drains (−)',
  6: '3D Bezier Warp Portals — press W or tap Warp',
  7: 'Pulsing Rival Core (OPEN / HOT) & Lock-Out Switch',
  8: '3-Beat Tide Gate × Invertible Corridor Currents',
  9: 'Polarity Prism (◆) flips Cyan & Amber barriers globally',
  10: 'Dual Agents α & β moving under Harmonic Coupling',
  11: 'Reactive Sentinel Rail · Bait (B) · Cut-Off (×)',
  12: 'Cross-Mechanic Pure Isomorphism — read the deep law',
});

let settings = loadSettings();
let session = null;
let phase = 'ready';
let pausedPhase = 'playing';
let pauseReason = '';
let clock = null;
let route = [];
let partnerRoute = [];
let playState = null;
let stateHistory = [];
let stopped = false;
let frameRequest = 0;
let lastCheckpoint = 0;
let dragPointer = null;
let lastPointerPosition = null;
let dockSignature = '';
let storageAvailable = true;

const canvasEl = $('maze-canvas');
const stage = canvasEl && typeof MazeStage === 'function' ? new MazeStage(canvasEl) : null;
const sound = typeof MazeSound === 'function' ? new MazeSound(settings.sound !== 'off') : null;

const active = () => phase === 'playing' || phase === 'countdown';
const isSolved = () => Boolean(session?.maze && playState && isGoalState(session.maze, playState));
const seed = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const setText = (id, value) => {
  const el = $(id);
  if (el && el.textContent !== String(value)) el.textContent = value;
};

function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) return sanitizeSettings(JSON.parse(saved));
    const v4 = localStorage.getItem('poi.cognivision.settings.v4');
    if (v4) return sanitizeSettings({ ...JSON.parse(v4), level: 1 });
    const v3 = localStorage.getItem('poi.cognivision.settings.v3');
    if (v3) return sanitizeSettings({ ...JSON.parse(v3), level: 1 });
    return sanitizeSettings();
  } catch { return sanitizeSettings(); }
}

function save() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    if (!session || phase === 'ready') localStorage.removeItem(STORAGE_KEY);
    else {
      const snapshotClock = clock && active() ? clockStep(clock, performance.now()) : clock;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 5, settings: session.settings, seed: session.seed, phase, pausedPhase, stopped,
        history: session.history.map(result => ({
          responses: result.responses, responseTimes: result.responseTimes,
          solved: result.solved, elapsedMs: result.elapsedMs,
        })),
        responses: session.responses, responseTimes: session.responseTimes, route,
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
      || !Array.isArray(record.responseTimes) || record.responseTimes.length !== rebuilt.responses.length) {
    throw new Error('Invalid responses');
  }
  for (let index = 0; index < record.responses.length; index += 1) {
    if (!record.responses[index]) continue;
    const elapsed = record.responseTimes[index];
    if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= rebuilt.settings.trialTime) {
      throw new Error('Invalid response time');
    }
    rebuilt = recordResponse(rebuilt, index, elapsed);
  }
  return rebuilt;
}

function restore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > 1500000) return false;
    const saved = JSON.parse(raw);
    if (saved.version !== 5 || typeof saved.seed !== 'string' || saved.seed.length > 160
        || !Array.isArray(saved.history) || !['countdown', 'playing', 'paused', 'summary'].includes(saved.phase)) {
      return false;
    }
    let rebuilt = createSession({ settings: saved.settings, seed: saved.seed });
    if (saved.history.length > rebuilt.settings.numTrials) return false;
    for (const record of saved.history) {
      rebuilt = replayResponses(rebuilt, record);
      rebuilt = finishTrial(rebuilt, { solved: record.solved === true, elapsedMs: record.elapsedMs });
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
      if (saved.clock?.durationMs !== durationMs || !Number.isFinite(remainingMs) || remainingMs < 0 || remainingMs > durationMs) {
        return false;
      }
      clock = {
        ...createClock(durationMs, 0),
        remainingMs,
        elapsedMs: durationMs - remainingMs,
        deadlineMs: null,
        paused: true,
        expired: remainingMs <= 0,
      };
      phase = 'paused';
      pausedPhase = mode;
      pauseReason = 'Your saved session is paused. Resume with the same time remaining.';
    }
    settings = rebuilt.settings;
    session = rebuilt;
    if (session.complete) applySessionProgression();
    resetRoute();
    return true;
  } catch { return false; }
}

function resetRoute() {
  if (session?.maze) {
    playState = createInitialPlayState(session.maze);
    route = [playState.cell];
    partnerRoute = Number.isInteger(playState.partnerCell) ? [playState.partnerCell] : [];
    stateHistory = [{ playState, route: [...route], partnerRoute: [...partnerRoute] }];
  } else {
    playState = null;
    route = [];
    partnerRoute = [];
    stateHistory = [];
  }
  dragPointer = null;
  lastPointerPosition = null;
}

function cancelFrame() {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  frameRequest = 0;
}

function revealBoard() {
  window.scrollTo?.({ top: 0, behavior: 'instant' });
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
  resetRoute();
  clock = createClock(settings.trialTime, performance.now());
  render();
  save();
}

function applySessionProgression() {
  const progression = getSessionProgression(session);
  if (progression.eligible) settings = sanitizeSettings({ ...settings, n: progression.nextN });
}

function closeTrial(endSession = false) {
  const trialIndex = session.trialIndex;
  session = finishTrial(session, {
    solved: isSolved(),
    expectedTrialIndex: trialIndex,
    elapsedMs: clock?.elapsedMs ?? settings.trialTime,
  });
  resetRoute();
  if (session.complete || endSession) {
    stopped = endSession && !session.complete;
    phase = 'summary';
    clock = null;
    cancelFrame();
    applySessionProgression();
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

function acceptInput() {
  if (phase !== 'playing') return false;
  const trialIndex = session.trialIndex;
  advanceTime();
  return phase === 'playing' && trialIndex === session.trialIndex;
}

function startSession(nextSettings = settings) {
  cancelFrame();
  settings = sanitizeSettings(nextSettings);
  sound?.setEnabled(settings.sound !== 'off');
  session = createSession({ settings, seed: seed() });
  stopped = false;
  pauseReason = '';
  resetRoute();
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
  clock = pauseClock(clock, performance.now());
  pausedPhase = phase;
  phase = 'paused';
  pauseReason = reason;
  dragPointer = null;
  lastPointerPosition = null;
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
  const target = $(id);
  if (!target) return;
  const small = document.createElement('small');
  small.textContent = detail;
  target.replaceChildren(document.createTextNode(value), small);
}

function renderMetrics() {
  const shown = phase === 'summary' ? session.settings : settings;
  metric('level-label', `Level ${shown.level}`, getLevelRule(shown.level).name);
  metric('n-label', `${shown.n}-back`, shown.n === 1 ? 'previous maze' : `${shown.n} mazes earlier`);
  const trial = phase === 'summary' ? session.history.length : session ? session.trialIndex + 1 : 0;
  metric('round-label', trial ? `${trial} / ${settings.numTrials}` : 'Ready', 'mazes');
  const showScore = session?.history.length && (settings.feedback === 'show' || phase === 'summary');
  metric(
    'score-label',
    showScore ? `${session.score.accuracy}%` : '—',
    showScore ? `${session.score.hits} hits · ${session.score.misses} misses` : settings.feedback === 'hide' ? 'shown at end' : 'n-back accuracy',
  );
}

function describeLiveMechanicHud(maze, state) {
  if (!maze || !state) return { status: 'Ready', onPortal: false, worldLabel: 'Sunlit Meadow' };
  const m = maze.mechanics || {};
  const parts = [];

  if (Number.isInteger(m.initialEnergy) && m.initialEnergy < 50) {
    parts.push(`Energy: ${state.energy}`);
  }
  if (m.gates?.some(g => g.period && g.period > 1)) {
    const tg = m.gates.find(g => g.period && g.period > 1);
    const nextBeat = (state.step + 1) % tg.period;
    const isOpenNext = tg.openPhases.includes(nextBeat);
    parts.push(tg.period === 2
      ? `Next Tide: ${nextBeat === 0 ? 'EVEN' : 'ODD'} (${isOpenNext ? 'OPEN' : 'LOCKED'})`
      : `Next Beat: B${nextBeat} (${isOpenNext ? 'OPEN' : 'LOCKED'})`);
  }
  if (m.prisms?.length) {
    parts.push(`Polarity: ${state.polarity === 0 ? 'CYAN' : 'AMBER'}`);
  }
  if (m.currents?.length) {
    parts.push(`Current: ${state.invertedCurrent ? 'INVERTED' : 'FORWARD'}`);
  }
  if (m.partner) {
    const label = m.partner.coupling === 'parallel' ? 'Parallel ∥' : m.partner.coupling === 'inverse' ? 'Inverse ⟲' : 'Mirror ⇄';
    parts.push(`Coupling: ${label}`);
  }
  if (m.sentinel) {
    const sLabel = state.sentinelDisabled ? 'Disabled ✓' : state.baited ? 'Baited ✓' : `Active (${state.sentinelPos + 1}/${(m.sentinel.rail || []).length})`;
    parts.push(`Sentinel: ${sLabel}`);
  }
  if (m.switches?.length && !parts.length) {
    const flipped = m.switches.filter((_, idx) => (state.switchMask & (1 << idx)) !== 0).length;
    parts.push(`Switches: ${flipped}/${m.switches.length}`);
  }
  if (!parts.length) {
    parts.push(maze.level === 1 ? 'Avoid Ember · Find Goal' : 'Find optimal strategy');
  }

  const onPortal = Boolean(m.portals?.some(p => p.a === state.cell || p.b === state.cell));
  const worldData = maze.world || maze.presentation || {};
  const world = getWorld(worldData.worldId ?? 0);
  const manifold = MANIFOLDS[(worldData.manifoldId ?? 0) % MANIFOLDS.length];
  return {
    status: parts.join(' · '),
    onPortal,
    worldLabel: `${world.name} · ${manifold.name}`,
  };
}

function renderMaze() {
  const maze = session?.maze || null;
  stage?.setState({
    maze,
    playState,
    route,
    partnerRoute,
    phase,
    morphMode: settings.morphMode,
    level: settings.level,
  });

  if (!maze || !playState) {
    setText('hud-steps', 'Steps: 0');
    setText('hud-mechanic', getLevelRule(settings.level).name);
    setText('hud-world', 'Living 3D Manifold');
    const warpBtn = $('warp-action');
    if (warpBtn) warpBtn.hidden = true;
    for (const button of document.querySelectorAll('[data-move]')) button.disabled = true;
    if ($('undo-route')) $('undo-route').disabled = true;
    if ($('reset-route')) $('reset-route').disabled = true;
    return;
  }

  const hud = describeLiveMechanicHud(maze, playState);
  setText('hud-steps', `Steps: ${playState.step}`);
  setText('hud-mechanic', hud.status);
  setText('hud-world', hud.worldLabel);
  const warpBtn = $('warp-action');
  if (warpBtn) {
    warpBtn.hidden = !hud.onPortal || phase !== 'playing';
    warpBtn.disabled = !hud.onPortal || phase !== 'playing';
  }

  const available = DIRS.filter((dir, dirIndex) => applyPlayStep(maze, playState, dirIndex, false) !== null);
  const current = playState.cell;
  const warmup = Boolean(session && session.trialIndex < settings.n);
  setText('position-status', phase === 'playing'
    ? `Row ${Math.floor(current / maze.size) + 1}, column ${current % maze.size + 1}. ${isSolved()
      ? (warmup ? 'Goal reached! Remember this pattern for upcoming mazes.' : 'Goal reached! Decide whether this strategic pattern matches.')
      : `Open moves: ${available.map(d => LABELS[d].toLowerCase()).join(', ') || 'none'}.${hud.onPortal ? ' Portal ready: press W to warp.' : ''}`}`
    : 'Maze controls resume when play is active.');

  for (const button of document.querySelectorAll('[data-move]')) {
    button.disabled = phase !== 'playing' || !available.includes(button.dataset.move);
  }
  if ($('undo-route')) $('undo-route').disabled = phase !== 'playing' || stateHistory.length <= 1;
  if ($('reset-route')) $('reset-route').disabled = phase !== 'playing' || stateHistory.length <= 1;
}

function paintClock() {
  const timed = clock && (active() || phase === 'paused');
  const remaining = timed ? clock.remainingMs : settings.trialTime;
  const duration = timed ? clock.durationMs : settings.trialTime;
  const mode = phase === 'paused' ? pausedPhase : phase;
  setText('timer-label', mode === 'countdown' ? 'Starts in' : phase === 'ready' ? 'Time per maze' : phase === 'paused' ? 'Time remaining · paused' : 'Next maze in');
  setText('time-left', `${(Math.ceil(remaining / 100) / 10).toFixed(1)}s`);
  const bar = $('time-progress');
  if (bar) {
    bar.value = duration ? remaining / duration : 0;
    bar.parentElement?.classList?.toggle('is-urgent', phase === 'playing' && remaining <= Math.min(5000, duration * 0.25));
  }
  setText('cover-countdown', phase === 'countdown' ? Math.max(1, Math.ceil(remaining / 1000)) : '');
}

function renderBoardState() {
  const running = phase === 'playing';
  if ($('stage-cover')) $('stage-cover').hidden = running;
  if ($('cover-resume')) $('cover-resume').hidden = phase !== 'paused';
  setText('phase-tag', phase === 'paused' ? 'Paused' : phase === 'countdown' ? 'Get ready' : phase === 'ready' ? 'Ready'
    : session.trialIndex < settings.n ? `Warm-up ${session.trialIndex + 1} / ${settings.n}` : `${settings.n}-back`);
  const rule = getLevelRule(settings.level);
  const warmup = Boolean(session && session.trialIndex < settings.n);
  setText('maze-kicker', session ? `Maze ${session.trialIndex + 1} · ${rule.name}` : 'Planning × strategy × relational memory');
  setText('maze-heading', phase === 'ready'
    ? (settings.level === 1 ? 'Guide the Orb to the Rainbow Goal.' : 'Plan the winning strategy.')
    : phase === 'paused' ? 'Your place is kept.'
      : warmup
        ? (isSolved()
          ? 'Goal reached! Remember this pattern.'
          : (settings.level === 1 ? 'Guide the Orb safely to OUT!' : 'Solve and remember this strategy.'))
        : isSolved() ? 'Goal reached! Does the pattern match?'
          : (settings.level === 1 ? 'Guide the Orb safely to OUT!' : 'Solve the strategy. Spot the match.'));

  if (phase === 'ready') {
    setText('cover-title', 'Every path is a living strategy.');
    setText('cover-detail', 'Pick your level above, then press Start MazeVision to enter the morphing manifold.');
  } else if (phase === 'countdown') {
    setText('cover-title', 'Entering the manifold…');
    setText('cover-detail', `${settings.trialTime / 1000}s per maze. Press ${settings.keybindings[0].toUpperCase()} when all strategic parts match ${settings.n} ${settings.n === 1 ? 'maze' : 'mazes'} back.`);
  } else if (phase === 'paused') {
    setText('cover-title', 'Session paused.');
    setText('cover-detail', pauseReason);
  }

  if (session) {
    const warmup = session.trialIndex < settings.n;
    setText('match-heading', warmup ? 'Encode this strategy first.' : 'Does the strategic pattern match?');
    setText('match-instruction', warmup
      ? `Solve the board and remember the required parts. ${settings.n === 1 ? 'This first maze has' : `The first ${settings.n} mazes have`} no earlier comparison yet.`
      : `Compare with maze ${session.targetTrialIndex + 1}, exactly ${settings.n} ${settings.n === 1 ? 'maze' : 'mazes'} back.`);
    setText('match-detail', warmup
      ? 'Leave Pattern untouched during warm-up. The next living maze arrives automatically.'
      : `Match: tap Pattern or press ${settings.keybindings[0].toUpperCase()} once. Different: leave it untouched.`);
    const result = session.lastResult;
    setText('last-trial-feedback', result && settings.feedback === 'show'
      ? `Maze ${result.trialIndex + 1}: ${VERDICTS[result.verdicts[0]]}.` : '');
  }
  const ruleKey = document.querySelector('.rule-key');
  if (ruleKey) ruleKey.textContent = settings.keybindings[0].toUpperCase();
  paintClock();
}

function renderDock() {
  const signature = settings.keybindings[0];
  if (signature !== dockSignature) {
    dockSignature = signature;
    $('dock-left')?.replaceChildren();
    $('dock-right')?.replaceChildren();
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
    $('dock-left')?.append(button);
  }
  const warmup = Boolean(session && session.trialIndex < settings.n);
  const button = document.querySelector('[data-feature="0"]');
  if (button) {
    const pressed = Boolean(session?.responses[0] && phase !== 'summary');
    const feedback = pressed && settings.feedback === 'show';
    const hit = feedback && session.targets[0];
    const warmupLocked = phase === 'playing' && warmup;
    button.disabled = phase !== 'playing' || pressed || warmupLocked;
    button.setAttribute('aria-pressed', String(pressed));
    button.setAttribute('aria-label', warmupLocked
      ? 'Pattern match unlocks after warm-up'
      : `Whole strategic pattern match (${settings.keybindings[0].toUpperCase()})${pressed ? ' — response recorded' : ''}`);
    button.classList.toggle('is-pressed', pressed);
    button.classList.toggle('is-hit', Boolean(hit));
    button.classList.toggle('is-false', feedback && !hit);
    const resEl = button.querySelector('.match-result');
    if (resEl) resEl.textContent = warmupLocked ? 'Warm-up' : pressed ? feedback ? hit ? 'Hit' : 'False alarm' : 'Recorded' : 'Match';
  }
  setText('play-toggle', phase === 'ready' || phase === 'summary' ? 'Play' : 'Stop');
  $('play-toggle')?.setAttribute('aria-label', phase === 'ready' || phase === 'summary' ? 'Play session' : 'Stop session');
  setText('dock-instruction', phase === 'summary' ? `Session recorded. Your next session uses ${settings.n}-back.`
    : phase === 'playing' && warmup ? 'Remember this maze. There is no earlier comparison yet.'
      : `Press Pattern when all parts for Level ${settings.level} match ${settings.n} ${settings.n === 1 ? 'maze' : 'mazes'} back.`);
  const pressed = Boolean(session?.responses[0] && phase !== 'summary');
  setText('dock-status', phase === 'ready' ? 'Choose your level above, then start.'
    : phase === 'paused' ? 'Paused · Resume above · Space stops'
      : phase === 'countdown' ? 'Get ready · Your first living maze is launching'
        : phase === 'summary' ? `${session.history.length} ${session.history.length === 1 ? 'trial' : 'trials'} recorded`
          : warmup ? 'Warm-up · Remember this pattern · Next world is automatic'
            : pressed ? 'Match recorded · Next world is automatic'
              : 'No press = no match · Next world is automatic');
}

function renderSummary() {
  const { score } = session;
  const completedSettings = session.settings;
  const progression = getSessionProgression(session);
  const solved = session.history.filter(result => result.solved).length;
  const eyebrow = document.querySelector('#summary-panel > .eyebrow');
  if (eyebrow) eyebrow.textContent = stopped ? 'Session stopped' : 'Session complete';
  setText('summary-heading', stopped ? 'Session stopped. Responses recorded.' : 'Strategy becomes structure.');
  setText('summary-description', `Level ${completedSettings.level} (${getLevelRule(completedSettings.level).name}), ${completedSettings.n}-back. ${session.history.length} of ${completedSettings.numTrials} mazes presented.`);
  setText('summary-n-title', progression.title);
  setText('summary-n-detail', progression.detail);
  if ($('summary-n-progression')) $('summary-n-progression').dataset.outcome = progression.reason;
  setText('play-again', `Start ${settings.n}-back session`);
  setText('summary-trials', session.history.length);
  setText('summary-solved', solved);
  setText('summary-accuracy', `${score.accuracy}%`);
  setText('summary-hits', score.hits);
  setText('summary-misses', score.misses);
  setText('summary-false-alarms', score.falseAlarms);
  setText('summary-correct-rejections', score.correctRejections);
  $('feature-results')?.replaceChildren(...session.perFeature.map(result => {
    const row = document.createElement('tr');
    for (const [column, value] of ['Pattern', result.hits, result.misses, result.falseAlarms, result.correctRejections, `${result.accuracy}%`].entries()) {
      const cell = document.createElement(column ? 'td' : 'th');
      if (!column) cell.scope = 'row';
      cell.textContent = String(value);
      row.append(cell);
    }
    return row;
  }));
  setText('summary-suggestion', settings.level < MAX_LEVEL
    ? `Strategic level stays at Level ${settings.level}. Ready for more? Try Level ${settings.level + 1}: ${getLevelRule(settings.level + 1).name}.`
    : `You trained at apex Level ${MAX_LEVEL}: ${getLevelRule(MAX_LEVEL).name}. Play again with fresh cross-mechanic patterns.`);
  if ($('next-level')) $('next-level').hidden = settings.level >= MAX_LEVEL;
  if (settings.level < MAX_LEVEL) setText('next-level', `Try Level ${settings.level + 1}`);
}

function renderSettingsOverview() {
  if ($('settings-overview')) $('settings-overview').hidden = phase === 'ready';
  const shown = phase === 'summary' ? session.settings : settings;
  const countdown = shown.countdownMs ? `${shown.countdownMs / 1000}s countdown` : 'No countdown';
  const feedback = shown.feedback === 'show' ? 'Feedback on' : 'Feedback at end';
  const morphLabel = shown.morphMode === 'flat' ? 'Flat grid' : shown.morphMode === 'calm' ? 'Gentle motion' : '3D morph';
  setText('settings-summary', `Level ${shown.level}: ${getLevelRule(shown.level).name} · ${shown.n}-back · ${morphLabel} · ${shown.trialTime / 1000}s · ${countdown} · ${shown.numTrials} mazes · ${feedback} · Key ${shown.keybindings[0].toUpperCase()}`);
  setText('settings-overview-note', phase === 'summary'
    ? `Next session automatically uses ${settings.n}-back.`
    : phase === 'paused' ? 'Paused. Resume to continue, or change settings for a new session.'
      : 'Open settings anytime; the session pauses while you adjust.');
}

function renderLearningGuide() {
  const rule = getLevelRule(settings.level);
  setText('level-guide-title', `Level ${rule.level} · ${rule.name}`);
  setText('level-guide-copy', rule.description);
  setText('setup-level-summary', rule.short);
  setText('legend-extra-text', LEVEL_LEGEND_HINTS[rule.level] || rule.short);
  $('level-rule-list')?.replaceChildren(...rule.parts.map(part => {
    const item = document.createElement('li');
    item.textContent = part;
    return item;
  }));
}

function renderSoundButton() {
  const btn = $('sound-toggle');
  if (!btn) return;
  const on = settings.sound !== 'off';
  btn.textContent = on ? 'Sound On' : 'Sound Off';
  btn.setAttribute('aria-pressed', String(on));
}

function render() {
  document.body.dataset.phase = phase;
  document.body.dataset.state = phase;
  document.body.classList.toggle('session-active', ['playing', 'countdown', 'paused'].includes(phase));
  document.body.dataset.features = 1;
  if ($('play-area')) $('play-area').hidden = phase === 'summary';
  if ($('summary-panel')) $('summary-panel').hidden = phase !== 'summary';
  if ($('setup-panel')) $('setup-panel').hidden = phase !== 'ready';
  if ($('match-panel')) $('match-panel').hidden = phase === 'ready';
  if ($('pause-toggle')) $('pause-toggle').disabled = phase === 'ready' || phase === 'summary';
  setText('pause-toggle', phase === 'paused' ? 'Resume' : 'Pause');
  renderSoundButton();
  renderSettingsOverview();
  renderLearningGuide();
  renderMetrics();
  if (phase === 'summary') renderSummary();
  else { renderMaze(); renderBoardState(); }
  renderDock();
  if (!storageAvailable) setText('save-status', 'Progress stays in this tab; saving is unavailable');
}

function respond(index) {
  if (!acceptInput()) return;
  const next = recordResponse(session, index, clock.elapsedMs);
  if (next === session) return;
  session = next;
  if (settings.feedback === 'show') {
    const isHit = Boolean(session.targets[index]);
    sound?.play(isHit ? 'hit' : 'false');
    stage?.triggerEvent(isHit ? 'hit' : 'false');
  } else {
    sound?.play('step');
  }
  renderDock();
  save();
}

function triggerTransitionFeedback(prev, next, maze, warped) {
  if (isGoalState(maze, next)) {
    sound?.play('goal');
    stage?.triggerEvent('goal', next.cell);
    return;
  }
  if (warped) {
    sound?.play('warp');
    stage?.triggerEvent('warp', next.cell);
    return;
  }
  if (next.polarity !== prev.polarity) {
    sound?.play('prism');
    stage?.triggerEvent('prism', next.cell);
    return;
  }
  if (next.switchMask !== prev.switchMask || next.sentinelDisabled !== prev.sentinelDisabled || next.baited !== prev.baited) {
    sound?.play('switch');
    stage?.triggerEvent('switch', next.cell);
    return;
  }
  if (next.energy > prev.energy) {
    sound?.play('energy');
    stage?.triggerEvent('energy', next.cell);
    return;
  }
  if (next.energy < prev.energy) {
    sound?.play('drain');
    stage?.triggerEvent('drain', next.cell);
    return;
  }
  sound?.play('step');
  stage?.triggerEvent('step', next.cell);
}

function move(direction, shouldRender = true) {
  if (!acceptInput() || !playState) return false;
  const dirIndex = DIRS.indexOf(direction);
  if (dirIndex < 0) return false;
  const prev = playState;
  const next = applyPlayStep(session.maze, prev, dirIndex, false);
  if (!next) {
    sound?.play('blocked');
    return false;
  }
  playState = next;
  route = [...route, next.cell];
  if (Number.isInteger(next.partnerCell)) partnerRoute = [...partnerRoute, next.partnerCell];
  stateHistory.push({ playState, route: [...route], partnerRoute: [...partnerRoute] });
  triggerTransitionFeedback(prev, next, session.maze, false);
  if (shouldRender) { renderMaze(); renderBoardState(); save(); }
  return true;
}

function warp() {
  if (!acceptInput() || !playState) return false;
  const prev = playState;
  const next = applyPlayStep(session.maze, prev, 0, true);
  if (!next) {
    sound?.play('blocked');
    return false;
  }
  playState = next;
  route = [...route, next.cell];
  if (Number.isInteger(next.partnerCell)) partnerRoute = [...partnerRoute, next.partnerCell];
  stateHistory.push({ playState, route: [...route], partnerRoute: [...partnerRoute] });
  triggerTransitionFeedback(prev, next, session.maze, true);
  renderMaze();
  renderBoardState();
  save();
  return true;
}

function undoRoute() {
  if (!acceptInput() || stateHistory.length < 2) return;
  stateHistory.pop();
  const snap = stateHistory.at(-1);
  playState = snap.playState;
  route = [...snap.route];
  partnerRoute = [...snap.partnerRoute];
  sound?.play('step');
  renderMaze();
  renderBoardState();
  save();
}

function pointCell(event) {
  const maze = session?.maze;
  if (!maze) return null;
  if (stage) return stage.screenToCell(event.clientX, event.clientY);
  const el = $('maze-canvas') || $('maze-frame');
  if (!el) return null;
  const box = el.getBoundingClientRect();
  const col = Math.floor(((event.clientX - box.left) / Math.max(1, box.width)) * maze.size);
  const row = Math.floor(((event.clientY - box.top) / Math.max(1, box.height)) * maze.size);
  if (col < 0 || row < 0 || col >= maze.size || row >= maze.size) return null;
  return row * maze.size + col;
}

function traceTo(cell, continuous = false) {
  if (!acceptInput() || cell === null || !playState) return;
  const maze = session.maze;
  if (cell === playState.cell) {
    if (!continuous && maze.mechanics?.portals?.some(p => p.a === cell || p.b === cell)) {
      warp();
    }
    return;
  }
  const trialIndex = session.trialIndex;
  const last = playState.cell;
  const dx = (cell % maze.size) - (last % maze.size);
  const dy = Math.floor(cell / maze.size) - Math.floor(last / maze.size);
  if (dx && dy) return;
  const distance = Math.abs(dx || dy);
  if (!continuous && distance > 1) return;
  const direction = dx < 0 ? 'W' : dx > 0 ? 'E' : dy < 0 ? 'N' : 'S';
  let changed = false;
  for (let step = 0; step < distance; step += 1) {
    if (session.trialIndex !== trialIndex || !move(direction, false)) break;
    changed = true;
  }
  if (changed) { renderMaze(); renderBoardState(); save(); }
}

function readSetup() {
  return sanitizeSettings({
    ...settings,
    level: $('setup-level').value,
    n: $('setup-n').value,
    morphMode: $('setup-morph')?.value || settings.morphMode,
    trialTime: Number($('setup-trial-time').value) * 1000,
    countdownMs: Number($('setup-countdown').value) * 1000,
    numTrials: $('setup-trials').value,
    feedback: $('setup-feedback').value,
    keybindings: [$('setup-key').value],
  });
}

function fillSetup() {
  if ($('setup-level')) $('setup-level').value = settings.level;
  if ($('setup-n')) $('setup-n').value = settings.n;
  if ($('setup-morph')) $('setup-morph').value = settings.morphMode || 'living';
  if ($('setup-trial-time')) $('setup-trial-time').value = settings.trialTime / 1000;
  if ($('setup-countdown')) $('setup-countdown').value = settings.countdownMs / 1000;
  if ($('setup-trials')) $('setup-trials').value = settings.numTrials;
  if ($('setup-feedback')) $('setup-feedback').value = settings.feedback;
  if ($('setup-key')) $('setup-key').value = settings.keybindings[0].toUpperCase();
}

function fillSettings(draft = settings) {
  if ($('level-select')) $('level-select').value = draft.level;
  if ($('n-select')) $('n-select').value = draft.n;
  if ($('morph-select')) $('morph-select').value = draft.morphMode || 'living';
  if ($('trial-time')) $('trial-time').value = draft.trialTime / 1000;
  if ($('countdown-time')) $('countdown-time').value = draft.countdownMs / 1000;
  if ($('num-trials')) $('num-trials').value = draft.numTrials;
  if ($('feedback-select')) $('feedback-select').value = draft.feedback;
  setText('settings-level-summary', getLevelRule(draft.level).short);
  $('keybindings')?.replaceChildren(...draft.keybindings.map((key, index) => {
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

for (const button of document.querySelectorAll('[data-move]')) button.addEventListener('click', () => move(button.dataset.move));
$('undo-route')?.addEventListener('click', undoRoute);
$('reset-route')?.addEventListener('click', () => {
  if (!acceptInput()) return;
  resetRoute(); renderMaze(); renderBoardState(); save();
});
$('warp-action')?.addEventListener('click', warp);
$('sound-toggle')?.addEventListener('click', () => {
  settings = sanitizeSettings({ ...settings, sound: settings.sound === 'off' ? 'on' : 'off' });
  sound?.setEnabled(settings.sound !== 'off');
  renderSoundButton();
  save();
});

const frame = $('maze-frame');
frame.addEventListener('pointerdown', event => {
  if (phase !== 'playing' || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  frame.focus({ preventScroll: true });
  dragPointer = event.pointerId;
  lastPointerPosition = { clientX: event.clientX, clientY: event.clientY };
  frame.setPointerCapture(event.pointerId);
  traceTo(pointCell(event));
});
frame.addEventListener('pointermove', event => {
  if (event.pointerId !== dragPointer || phase !== 'playing') return;
  const trialIndex = session.trialIndex;
  const samples = event.getCoalescedEvents?.() || [];
  for (const point of [...samples, event]) {
    const previous = lastPointerPosition || point;
    const width = ($('maze-canvas') || frame).getBoundingClientRect().width || 400;
    const stepSize = width / session.maze.size / 4;
    const count = Math.max(1, Math.ceil(Math.hypot(point.clientX - previous.clientX, point.clientY - previous.clientY) / stepSize));
    for (let step = 1; step <= count; step += 1) {
      if (phase !== 'playing' || session.trialIndex !== trialIndex) return;
      traceTo(pointCell({
        clientX: previous.clientX + ((point.clientX - previous.clientX) * step) / count,
        clientY: previous.clientY + ((point.clientY - previous.clientY) * step) / count,
      }), true);
    }
    lastPointerPosition = { clientX: point.clientX, clientY: point.clientY };
  }
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  frame.addEventListener(type, () => { dragPointer = null; lastPointerPosition = null; });
}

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
  if (key === 'm') {
    event.preventDefault();
    settings = sanitizeSettings({ ...settings, sound: settings.sound === 'off' ? 'on' : 'off' });
    sound?.setEnabled(settings.sound !== 'off');
    renderSoundButton();
    save();
    return;
  }
  if (key === ' ' && event.target.closest('button, summary')) {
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
    if (!event.repeat && (!session || session.trialIndex >= settings.n)) respond(feature);
    return;
  }
  if (key === 'w') {
    event.preventDefault();
    warp();
    return;
  }
  const direction = { ArrowUp: 'N', ArrowRight: 'E', ArrowDown: 'S', ArrowLeft: 'W' }[event.key];
  if (direction) { event.preventDefault(); move(direction); }
  if (event.key === 'Backspace') { event.preventDefault(); undoRoute(); }
});

$('play-toggle').addEventListener('click', togglePlay);
$('pause-toggle').addEventListener('click', () => (phase === 'paused' ? resume() : pause()));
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
  pause('Resume when you are ready. Your remaining time and response are kept.');
  renderWorkedExamples($('example-mazes'), { level: settings.level });
  if (!$('help-dialog').open) $('help-dialog').showModal();
  if (showExamples) $('worked-examples').scrollIntoView({ block: 'start', behavior: 'instant' });
}
$('help-open').addEventListener('click', () => openHelp());
for (const button of document.querySelectorAll('[data-open-examples]')) button.addEventListener('click', () => openHelp(true));

function openSettings() {
  if (phase === 'ready' && $('setup-form').checkValidity()) settings = readSetup();
  pause('Settings are closed. Resume to keep this session and its remaining time.');
  fillSettings();
  setText('settings-start', phase === 'ready' ? 'Start MazeVision' : 'Start a new session');
  setText('settings-change-note', phase === 'ready'
    ? 'Nothing starts until you press Start MazeVision.'
    : phase === 'summary' ? 'Starting begins a fresh session with these settings.'
      : 'Your current game is paused. Starting a new session replaces it; close to resume with your remaining time.');
  $('settings-dialog').showModal();
}
for (const button of document.querySelectorAll('[data-open-settings]')) button.addEventListener('click', openSettings);
$('settings-beginner').addEventListener('click', () => fillSettings(sanitizeSettings()));
$('level-select').addEventListener('change', () => setText('settings-level-summary', getLevelRule(Number($('level-select').value)).short));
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
    ...settings,
    level: $('level-select').value,
    n: $('n-select').value,
    morphMode: $('morph-select')?.value || settings.morphMode,
    trialTime: Number($('trial-time').value) * 1000,
    countdownMs: Number($('countdown-time').value) * 1000,
    numTrials: $('num-trials').value,
    feedback: $('feedback-select').value,
    keybindings: [...document.querySelectorAll('[data-keybinding]')].map(field => field.value),
  });
  $('settings-dialog').close();
  startSession(next);
});
$('play-again').addEventListener('click', () => startSession());
$('next-level').addEventListener('click', () => {
  if (settings.level < MAX_LEVEL) startSession({ ...settings, level: settings.level + 1 });
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause('Paused while you were away. Resume with the same time remaining.');
});
window.addEventListener('pagehide', () => {
  pause('Your saved session is paused. Resume with the same time remaining.');
  save();
});
window.addEventListener('resize', () => stage?.resize());

// Start 60fps living canvas stage immediately
stage?.start();

// Support optional URL query parameters for quick deep-linking / verification (?autostart=1&level=4&countdown=0)
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
if (params && (params.has('level') || params.has('autostart') || params.has('n') || params.has('countdown') || params.has('morph'))) {
  const override = { ...settings };
  if (params.has('level')) override.level = Number(params.get('level'));
  if (params.has('n')) override.n = Number(params.get('n'));
  if (params.has('countdown')) override.countdownMs = Number(params.get('countdown')) * 1000;
  if (params.has('morph')) override.morphMode = params.get('morph');
  settings = sanitizeSettings(override);
  fillSetup();
  if (params.get('autostart') === '1') {
    startSession(settings);
  } else {
    session = null;
    clock = null;
    phase = 'ready';
    render();
    save();
  }
} else {
  if (!restore()) {
    session = null;
    clock = null;
    phase = 'ready';
  }
  fillSetup();
  render();
  if (phase === 'paused') revealBoard();
  save();
}

if (window.location.hash === '#examples') openHelp(true);
window.addEventListener('hashchange', () => { if (window.location.hash === '#examples') openHelp(true); });
void MIN_LEVEL;

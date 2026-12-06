/**
 * MazeVision v5 — Interactive Controller.
 *
 * Connects the 60fps Canvas2D MazeStage, 12-level area-free strategic engine,
 * N-back session scheduler, Web Audio synth, and automatic progression.
 * Includes full warm-up lockout (never asks "Does the pattern match?" on warm-up),
 * deferred post-warmup accuracy display, and in-progress actionLog persistence.
 */

import {
  sanitizeSettings, createSession, recordResponse, finishTrial,
  createClock, clockStep, pauseClock, resumeClock,
} from './nback.mjs?v=cv6';
import { renderWorkedExamples } from './examples.mjs?v=cv6';
import {
  MIN_LEVEL, MAX_LEVEL, DIRS, getLevelRule,
  createInitialPlayState, applyPlayStep, isGoalState,
} from './relational.mjs?v=cv6';
import { getSessionProgression } from './progression.mjs?v=auto-n1';
import { MazeStage } from './maze-stage.mjs?v=cv6';
import { MazeSound, MANIFOLDS, getWorld } from './maze-worlds.mjs?v=cv6';

const $ = id => document.getElementById(id);
const STORAGE_KEY = 'poi.cognivision.session.v5';
const SETTINGS_KEY = 'poi.cognivision.settings.v5';
const MAX_ACTION_LOG = 200;

const VERDICTS = {
  hit: 'Hit',
  miss: 'Miss',
  falseAlarm: 'False alarm',
  correctRejection: 'Correct rejection',
};

const LEVEL_TAGS = [
  'Foundational', 'Causal Gates', 'Temporal Phase', 'Multi-Step Circuit',
  'Resource Trade-Off', 'Topological Warp', 'Dynamic Rival', 'Coupled Currents',
  'Global Inversion', 'Dual-Agent Sync', 'Adversarial Counter', 'Cross-Mechanic Synthesis',
];

const LEVEL_LEGEND_COPY = {
  1: 'Star Shortcut (★) · Color Switch (S1) · Ember (!)',
  2: 'Switch (S1) → Gate (G1) · Optional Bypass',
  3: '2-Beat Tide Gate (T) · Open / Closed Rhythm',
  4: 'Master Switch (S1) → Secondary Switch (S2) → Gates',
  5: 'Energy Wells (+2) · Drain Tiles (−2) · Stamina Budget',
  6: 'Linked Warp Portals (P1 ⇄ P1) · Press W or Tap Warp',
  7: 'Rival Pulse (R) · Lock-Out Switch (L) · Tempo Race',
  8: '3-Beat Tide Gate (T) · Directional Currents (→) · Inverter (I)',
  9: 'Blue / Amber Polarity Gates · Polarity Prism (◆)',
  10: 'Alpha (α) & Coupled Beta (β) · Dual Sync Goals',
  11: 'Patrol Sentinel (S) · Feint Bait (B) · Cut-Off Breaker (C)',
  12: 'Morphing Synthesis · Cross-Mechanic Structural Isomorphism',
};

let settings = loadSettings();
let session = null;
let phase = 'ready';
let pausedPhase = 'playing';
let pauseReason = '';
let clock = null;
let playState = null;
let route = [];
let partnerRoute = [];
let actionLog = [];
let stopped = false;
let frameRequest = 0;
let lastCheckpoint = 0;
let dragPointer = null;
let dockSignature = '';
let stage = null;
let sound = new MazeSound(settings.sound !== 'off');

const active = () => phase === 'playing' || phase === 'countdown';
const isWarmup = () => Boolean(session && session.trialIndex < session.settings.n);
const isSolved = () => Boolean(session?.maze && playState && isGoalState(session.maze, playState));
const makeSeed = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const setText = (id, value) => {
  const el = $(id);
  if (el && el.textContent !== String(value)) el.textContent = String(value);
};

function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) return sanitizeSettings(JSON.parse(saved));
    for (const legacyKey of ['poi.cognivision.settings.v4', 'poi.cognivision.settings.v3', 'poi.cognivision.settings.v2']) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy) return sanitizeSettings({ ...JSON.parse(legacy), level: 1, morphMode: 'living' });
    }
    return sanitizeSettings();
  } catch {
    return sanitizeSettings();
  }
}

function save() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    if (!session || phase === 'ready') {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    const snapshotClock = clock && active() ? clockStep(clock, performance.now()) : clock;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 5,
      settings: session.settings,
      seed: session.seed,
      phase,
      pausedPhase,
      stopped,
      remainingMs: snapshotClock ? snapshotClock.remainingMs : 0,
      durationMs: snapshotClock ? snapshotClock.durationMs : 0,
      trialIndex: session.trialIndex,
      responses: session.responses,
      responseTimes: session.responseTimes,
      actionLog: actionLog.slice(0, MAX_ACTION_LOG),
      history: session.history.map(item => ({
        responses: item.responses,
        responseTimes: item.responseTimes,
        solved: item.solved,
        elapsedMs: item.elapsedMs,
      })),
    }));
  } catch {
    // Ignore storage quota or sandbox errors cleanly
  }
}

function resetPlayStateForCurrentMaze() {
  if (!session?.maze) {
    playState = null;
    route = [];
    partnerRoute = [];
    actionLog = [];
    return;
  }
  playState = createInitialPlayState(session.maze);
  route = [playState.cell];
  partnerRoute = Number.isInteger(playState.partnerCell) ? [playState.partnerCell] : [];
  actionLog = [];
}

function syncStage() {
  if (!stage) return;
  stage.setState({
    maze: session?.maze || null,
    playState,
    route,
    partnerRoute,
    phase,
    morphMode: settings.morphMode,
    level: (session?.settings || settings).level,
  });
}

function hasPortalAtCurrentCell() {
  if (!session?.maze || !playState) return false;
  const portals = session.maze.mechanics?.portals || [];
  return portals.some(p => p.a === playState.cell || p.b === playState.cell);
}

function countSetBits(mask) {
  let n = Number(mask) || 0;
  let count = 0;
  while (n > 0) {
    count += n & 1;
    n >>= 1;
  }
  return count;
}

function applyAction(maze, state, action) {
  if (!maze || !state) return null;
  if (action === 'WARP') return applyPlayStep(maze, state, 0, true);
  const dirIdx = typeof action === 'number' ? action : DIRS.indexOf(action);
  if (dirIdx < 0 || dirIdx > 3) return null;
  return applyPlayStep(maze, state, dirIdx, false);
}

function detectStepEvent(prevState, nextState, action) {
  if (action === 'WARP') return 'warp';
  if (nextState.polarity !== prevState.polarity) return 'prism';
  if (nextState.switchMask !== prevState.switchMask || nextState.invertedCurrent !== prevState.invertedCurrent) return 'switch';
  if (nextState.energy > prevState.energy) return 'energy';
  if (nextState.energy < prevState.energy) return 'drain';
  return 'step';
}

function describeLiveMechanicHud(maze, state) {
  if (!maze || !state) return 'Plan your route';
  const m = maze.mechanics || {};
  const lv = maze.level || 1;
  if (lv === 1) {
    if (m.switches?.length) {
      const done = (state.switchMask & (1 << (m.switches[0].id ?? 0))) !== 0;
      return done ? 'Color Gate Open!' : 'Color Switch (S1) · Avoid Ember';
    }
    if (m.starCell != null) return 'Star Shortcut (★) · Avoid Ember';
    return 'Avoid Ember · Find Goal';
  }
  if (lv === 2 || lv === 4) {
    const total = (m.switches || []).length;
    const hit = countSetBits(state.switchMask);
    return `Switches: ${hit}/${total}`;
  }
  if (lv === 3) {
    const tideGate = m.gates?.find(g => g.period === 2);
    const open = tideGate ? tideGate.openPhases.includes((state.step + 1) % 2) : true;
    return `2-Beat Tide: ${open ? 'OPEN next' : 'LOCKED next'}`;
  }
  if (lv === 5) {
    return `Energy: ${state.energy ?? 0}⚡`;
  }
  if (lv === 6) {
    return hasPortalAtCurrentCell() ? 'On Portal! Press W to Warp' : 'Portals Active (W to Warp)';
  }
  if (lv === 7) {
    const locked = countSetBits(state.switchMask) > 0;
    return locked ? 'Rival Bypass Open' : `Rival Step ${state.step}`;
  }
  if (lv === 8) {
    const beat = (state.step % 3) + 1;
    const inverted = Boolean(state.invertedCurrent);
    return `3-Beat ${beat}/3 · Currents ${inverted ? 'INVERTED' : 'FLOWING'}`;
  }
  if (lv === 9) {
    return `Polarity: ${state.polarity === 1 ? 'AMBER' : 'BLUE'}`;
  }
  if (lv === 10) {
    const mode = m.partner?.coupling || 'parallel';
    const label = mode === 'mirrorY'
      ? 'Mirror V ⇅'
      : mode === 'mirrorX'
        ? 'Mirror H ⇄'
        : mode === 'inverse'
          ? 'Inverse ⟲'
          : 'Parallel ⇉';
    const aDone = state.cell === maze.end ? 'α✓' : 'α';
    const bDone = state.partnerCell === m.partner?.end ? 'β✓' : 'β';
    return `${label} · ${aDone} ${bDone}`;
  }
  if (lv === 11) {
    if (state.sentinelDisabled) return 'Sentinel Disabled';
    if (state.baited) return 'Sentinel Baited';
    return `Sentinel Step ${state.step}`;
  }
  // Level 12 cross-mechanic synthesis
  const parts = [];
  if (m.prisms?.length) parts.push(state.polarity === 1 ? 'Amber' : 'Blue');
  if (m.switches?.length) parts.push(`Sw ${countSetBits(state.switchMask)}/${m.switches.length}`);
  if (m.energy?.length) parts.push(`${state.energy ?? 0}⚡`);
  if (m.sentinel) parts.push(state.sentinelDisabled ? 'Sentinel Off' : 'Sentinel Active');
  return parts.length ? parts.join(' · ') : 'Morphing Synthesis';
}

function updateMechanicHud() {
  const maze = session?.maze;
  const steps = playState ? playState.step : 0;
  setText('hud-steps', `Steps: ${steps}`);
  setText('hud-mechanic', describeLiveMechanicHud(maze, playState));
  const pres = maze?.world || maze?.presentation;
  if (pres) {
    const world = getWorld(pres.worldId);
    const manifold = MANIFOLDS[pres.manifoldId % MANIFOLDS.length];
    setText('hud-world', `${world.name} · ${manifold.name}`);
  }
  const warpBtn = $('warp-action');
  if (warpBtn) {
    const canWarp = phase === 'playing' && hasPortalAtCurrentCell();
    warpBtn.hidden = !canWarp;
    warpBtn.disabled = !canWarp;
  }
  const lv = (session?.settings || settings).level;
  setText('legend-mechanics', LEVEL_LEGEND_COPY[lv] || LEVEL_LEGEND_COPY[1]);
}

function renderSetupView() {
  const rule = getLevelRule(settings.level);
  if ($('setup-level')) $('setup-level').value = String(settings.level);
  if ($('setup-n')) $('setup-n').value = String(settings.n);
  if ($('setup-morph')) $('setup-morph').value = settings.morphMode;
  if ($('setup-trial-time')) $('setup-trial-time').value = String(settings.trialTime / 1000);
  if ($('setup-countdown')) $('setup-countdown').value = String(settings.countdownMs / 1000);
  if ($('setup-trials')) $('setup-trials').value = String(settings.numTrials);
  if ($('setup-feedback')) $('setup-feedback').value = settings.feedback;
  if ($('setup-key')) $('setup-key').value = settings.keybindings[0].toUpperCase();

  setText('setup-level-title', `Level ${settings.level} · ${rule.name}`);
  setText('setup-level-tag', LEVEL_TAGS[settings.level - 1] || 'Strategic');
  setText('setup-level-description', rule.description);
  const partsEl = $('setup-level-parts');
  if (partsEl) {
    partsEl.replaceChildren(...rule.parts.map(text => {
      const li = document.createElement('li');
      li.textContent = text;
      return li;
    }));
  }
  setText('setup-summary', `Level ${settings.level} (${rule.name}) · ${settings.n}-back · ${settings.numTrials} mazes · ${settings.trialTime / 1000}s each`);
}

function renderSoundButton() {
  const btn = $('sound-toggle');
  if (!btn) return;
  const on = settings.sound !== 'off';
  btn.textContent = on ? 'Sound On' : 'Sound Off';
  btn.setAttribute('aria-pressed', String(on));
}

function renderMetrics() {
  const shown = session?.settings || settings;
  const rule = getLevelRule(shown.level);
  const currentNum = session ? Math.min(session.trialIndex + 1, shown.numTrials) : 1;

  setText('trial-eyebrow', `MAZE ${currentNum} · ${rule.name.toUpperCase()}`);
  setText('metric-level-btn', `Level ${shown.level}`);
  setText('metric-n', `${shown.n}-back`);
  setText('metric-progress', `${currentNum} / ${shown.numTrials}`);

  // Only reveal live accuracy once at least one non-warmup trial has completed (or in summary)
  const hasScoredTrial = Boolean(session && session.history.some(item => !item.warmup));
  const showAccuracy = phase === 'summary'
    || (shown.feedback === 'show' && hasScoredTrial);
  setText('metric-accuracy', showAccuracy && session ? `${session.score.accuracy}%` : '—');

  const warmup = isWarmup();
  const warmupPill = $('warmup-pill');
  if (warmupPill) {
    warmupPill.hidden = !warmup || phase === 'summary';
    if (warmup && session) {
      warmupPill.textContent = `Warm-up ${session.trialIndex + 1} / ${shown.n}`;
    }
  }

  // Heading: NEVER ask "Does the pattern match?" during warm-up!
  if (phase === 'countdown') {
    setText('maze-heading', 'Prepare for the first maze…');
  } else if (phase === 'paused') {
    setText('maze-heading', 'Session paused');
  } else if (isSolved()) {
    setText(
      'maze-heading',
      warmup ? 'Goal reached! Remember this pattern.' : 'Goal reached! Does the pattern match?',
    );
  } else if (warmup) {
    setText(
      'maze-heading',
      shown.level === 1 ? 'Guide the Orb safely to OUT!' : 'Solve and remember this strategy.',
    );
  } else {
    setText(
      'maze-heading',
      shown.level === 1 ? 'Guide the Orb to OUT and check the match.' : 'Solve and compare with N mazes ago.',
    );
  }

  // Guide card
  setText('guide-title', `Level ${shown.level} · ${rule.name}`);
  setText('guide-summary', rule.description);
  const guideParts = $('guide-parts');
  if (guideParts) {
    guideParts.replaceChildren(...rule.parts.map(text => {
      const li = document.createElement('li');
      li.textContent = text;
      return li;
    }));
  }

  // Comparison card
  if (warmup && session) {
    setText('comparison-heading', 'Encode this strategy first.');
    setText(
      'position-status',
      isSolved()
        ? 'Goal reached! Remember this pattern for upcoming mazes.'
        : 'Solve the board and remember the required parts. This warm-up maze has no earlier comparison yet.',
    );
  } else if (session) {
    const compareNum = session.trialIndex + 1 - shown.n;
    setText('comparison-heading', `Compare with Maze ${compareNum}.`);
    setText(
      'position-status',
      isSolved()
        ? `Goal reached! Decide whether this strategy matches Maze ${compareNum}.`
        : `Solve the optimal route and decide if it matches Maze ${compareNum}.`,
    );
  }

  // Last trial feedback
  const lastEl = $('last-trial-feedback');
  if (lastEl) {
    const last = session?.lastResult;
    if (!last || (shown.feedback === 'hide' && phase !== 'summary')) {
      lastEl.hidden = true;
    } else {
      lastEl.hidden = false;
      if (last.warmup && !last.responses[0]) {
        lastEl.textContent = `Maze ${last.trialIndex + 1}: Warm-up complete.`;
        lastEl.dataset.verdict = 'warmup';
      } else {
        const verdict = last.verdicts[0];
        lastEl.textContent = `Maze ${last.trialIndex + 1}: ${VERDICTS[verdict] || verdict}.`;
        lastEl.dataset.verdict = verdict;
      }
    }
  }
}

function renderDock() {
  const shown = session?.settings || settings;
  const key = shown.keybindings[0].toUpperCase();
  const pressed = Boolean(session?.responses?.[0]);
  const warmupLocked = phase === 'playing' && isWarmup();
  const verdict = pressed && session && shown.feedback === 'show'
    ? (session.targets[0] ? 'hit' : 'falseAlarm')
    : '';
  const sig = `${phase}|${key}|${pressed}|${warmupLocked}|${verdict}|${settings.morphMode}`;
  if (sig === dockSignature) return;
  dockSignature = sig;

  const button = $('match-button');
  if (button) {
    button.disabled = phase !== 'playing' || pressed || warmupLocked;
    button.dataset.pressed = String(pressed);
    button.dataset.warmup = String(warmupLocked);
    button.dataset.verdict = verdict;
    button.setAttribute(
      'aria-label',
      warmupLocked
        ? 'Pattern match unlocks after warm-up'
        : `Signal pattern match (${key})`,
    );
  }
  setText('match-key', key);

  let resultText = 'Match';
  if (warmupLocked) resultText = 'Warm-up';
  else if (pressed) {
    if (shown.feedback === 'show' && session) {
      resultText = session.targets[0] ? 'Hit!' : 'False alarm';
    } else {
      resultText = 'Recorded';
    }
  }
  setText('match-result', resultText);

  setText(
    'dock-status',
    warmupLocked
      ? 'Warm-up · Remember this pattern · Next world is automatic'
      : 'No response means no match · Next world is automatic',
  );

  if ($('morph-select')) $('morph-select').value = settings.morphMode;
}

function renderTimer() {
  const fill = $('timer-fill');
  if (!clock) {
    setText('timer-value', `${(settings.trialTime / 1000).toFixed(1)}s`);
    if (fill) fill.style.width = '100%';
    return;
  }
  const stepped = active() ? clockStep(clock, performance.now()) : clock;
  const seconds = Math.max(0, stepped.remainingMs / 1000);
  if (phase === 'countdown') {
    setText('timer-label', 'Starting in');
    setText('timer-value', `${seconds.toFixed(1)}s`);
    setText('countdown-number', String(Math.max(1, Math.ceil(seconds))));
  } else {
    setText('timer-label', 'Next maze in');
    setText('timer-value', `${seconds.toFixed(1)}s`);
  }
  if (fill) {
    const ratio = stepped.durationMs > 0 ? Math.max(0, Math.min(1, stepped.remainingMs / stepped.durationMs)) : 0;
    fill.style.width = `${(ratio * 100).toFixed(2)}%`;
  }
}

function renderSummary() {
  if (!session) return;
  const shown = session.settings;
  const rule = getLevelRule(shown.level);
  const solvedCount = session.history.filter(item => item.solved).length;
  const totalFinished = session.history.length;
  const progression = getSessionProgression(session);

  setText('summary-heading', stopped ? 'Session ended early' : 'Session complete');
  setText('summary-subtitle', `Level ${shown.level} · ${rule.name} · ${shown.n}-back (${totalFinished} of ${shown.numTrials} mazes)`);
  setText('summary-accuracy', `${session.score.accuracy}%`);
  setText('summary-hits', String(session.score.hits));
  setText('summary-misses', String(session.score.misses));
  setText('summary-false', String(session.score.falseAlarms));
  setText('summary-rejects', String(session.score.correctRejections));
  setText('summary-solved', `${solvedCount} / ${totalFinished}`);
  setText('progression-title', progression.title);
  setText('progression-detail', progression.detail);
  const banner = $('progression-banner');
  if (banner) banner.dataset.reason = progression.reason;
}

function renderAll() {
  const inReady = phase === 'ready';
  const inSummary = phase === 'summary';
  if ($('setup-view')) $('setup-view').hidden = !inReady;
  if ($('play-view')) $('play-view').hidden = inReady || inSummary;
  if ($('summary-panel')) $('summary-panel').hidden = !inSummary;

  if ($('pause-toggle')) {
    $('pause-toggle').hidden = inReady || inSummary;
    $('pause-toggle').textContent = phase === 'paused' ? 'Resume' : 'Pause';
  }
  if ($('countdown-overlay')) $('countdown-overlay').hidden = phase !== 'countdown';
  if ($('pause-overlay')) $('pause-overlay').hidden = phase !== 'paused';
  if (phase === 'paused' && $('pause-detail')) {
    $('pause-detail').textContent = pauseReason || 'Your maze progress and clock are frozen safely.';
  }

  renderSoundButton();
  if (inReady) {
    renderSetupView();
  } else if (inSummary) {
    renderSummary();
  } else {
    renderMetrics();
    renderDock();
    renderTimer();
    updateMechanicHud();
    syncStage();
    if (stage) stage.resize();
  }
}

function scheduleTick() {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  frameRequest = 0;
  if (!active()) return;
  const step = now => {
    frameRequest = 0;
    if (!active() || !clock) return;
    clock = clockStep(clock, now);
    renderTimer();
    if (now - lastCheckpoint > 2000) {
      lastCheckpoint = now;
      save();
    }
    if (clock.expired) {
      if (phase === 'countdown') {
        beginTrialClock(now);
      } else if (phase === 'playing') {
        completeCurrentTrial(now);
      }
      return;
    }
    frameRequest = requestAnimationFrame(step);
  };
  frameRequest = requestAnimationFrame(step);
}

function beginTrialClock(now = performance.now()) {
  phase = 'playing';
  clock = createClock(session.settings.trialTime, now);
  lastCheckpoint = now;
  dockSignature = '';
  resetPlayStateForCurrentMaze();
  save();
  renderAll();
  scheduleTick();
}

function applyAutomaticProgression() {
  if (!session) return;
  const progression = getSessionProgression(session);
  if (progression.eligible && progression.nextN !== settings.n) {
    settings = sanitizeSettings({ ...settings, n: progression.nextN });
  }
}

function completeCurrentTrial(now = performance.now()) {
  if (!session || session.complete) return;
  const elapsed = clock ? clockStep(clock, now).elapsedMs : session.settings.trialTime;
  session = finishTrial(session, {
    solved: isSolved(),
    expectedTrialIndex: session.trialIndex,
    elapsedMs: elapsed,
  });
  if (session.complete) {
    phase = 'summary';
    clock = null;
    stopped = false;
    applyAutomaticProgression();
    save();
    renderAll();
    return;
  }
  beginTrialClock(now);
}

function startSession(customSettings = null, customSeed = null) {
  if (customSettings) {
    settings = sanitizeSettings(customSettings);
  }
  stopped = false;
  pauseReason = '';
  session = createSession({ settings, seed: customSeed || makeSeed() });
  resetPlayStateForCurrentMaze();
  dockSignature = '';
  const now = performance.now();
  if (session.settings.countdownMs > 0) {
    phase = 'countdown';
    clock = createClock(session.settings.countdownMs, now);
    lastCheckpoint = now;
    save();
    renderAll();
    scheduleTick();
  } else {
    beginTrialClock(now);
  }
}

function pauseSession(reason = '') {
  if (!active()) return;
  pausedPhase = phase;
  pauseReason = reason;
  clock = clock ? pauseClock(clock, performance.now()) : null;
  phase = 'paused';
  if (frameRequest) {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
  }
  dockSignature = '';
  save();
  renderAll();
}

function resumeSession() {
  if (phase !== 'paused') return;
  const now = performance.now();
  phase = pausedPhase || 'playing';
  pauseReason = '';
  clock = clock ? resumeClock(clock, now) : createClock(settings.trialTime, now);
  lastCheckpoint = now;
  dockSignature = '';
  save();
  renderAll();
  scheduleTick();
}

function stopSession() {
  if (!session) return;
  if (frameRequest) {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
  }
  // Never advance trial or score when stopping during countdown
  if (phase === 'countdown' || (phase === 'paused' && pausedPhase === 'countdown')) {
    session = null;
    clock = null;
    phase = 'ready';
    stopped = false;
    actionLog = [];
    save();
    renderAll();
    return;
  }
  stopped = true;
  phase = 'summary';
  clock = null;
  save();
  renderAll();
}

function handlePlayAction(action) {
  if (phase !== 'playing' || !session?.maze || !playState) return false;
  const maze = session.maze;
  const prevState = playState;
  const prevSolved = isSolved();
  const nextState = applyAction(maze, prevState, action);
  if (!nextState) {
    sound.play('blocked');
    return false;
  }
  playState = nextState;
  route.push(playState.cell);
  if (Number.isInteger(playState.partnerCell)) partnerRoute.push(playState.partnerCell);
  if (actionLog.length < MAX_ACTION_LOG) actionLog.push(action);

  const eventKind = detectStepEvent(prevState, nextState, action);
  const nowSolved = isSolved();
  if (nowSolved && !prevSolved) {
    sound.play('goal');
    if (stage) stage.triggerEvent('goal', playState.cell);
  } else {
    sound.play(eventKind);
    if (stage) stage.triggerEvent(eventKind, playState.cell);
  }

  save();
  renderMetrics();
  updateMechanicHud();
  syncStage();
  return true;
}

function move(direction) {
  return handlePlayAction(direction);
}

function warp() {
  return handlePlayAction('WARP');
}

function undoRoute() {
  if (phase !== 'playing' || !session?.maze || actionLog.length === 0) return;
  const remaining = actionLog.slice(0, -1);
  resetPlayStateForCurrentMaze();
  for (const act of remaining) {
    const nextState = applyAction(session.maze, playState, act);
    if (!nextState) break;
    playState = nextState;
    route.push(playState.cell);
    if (Number.isInteger(playState.partnerCell)) partnerRoute.push(playState.partnerCell);
    actionLog.push(act);
  }
  sound.play('step');
  save();
  renderMetrics();
  updateMechanicHud();
  syncStage();
}

function resetRoute() {
  if (phase !== 'playing' || !session?.maze) return;
  resetPlayStateForCurrentMaze();
  sound.play('step');
  save();
  renderMetrics();
  updateMechanicHud();
  syncStage();
}

function respond(featureIndex = 0) {
  if (phase !== 'playing' || !session || session.complete) return false;
  if (isWarmup()) return false;
  if (session.responses[featureIndex]) return false;
  const now = performance.now();
  const stepped = clock ? clockStep(clock, now) : { elapsedMs: 0, expired: false };
  if (stepped.expired || stepped.elapsedMs >= session.settings.trialTime) return false;
  const next = recordResponse(session, featureIndex, stepped.elapsedMs);
  if (next === session) return false;
  session = next;

  const isHit = Boolean(session.targets[featureIndex]);
  if (session.settings.feedback === 'show') {
    sound.play(isHit ? 'hit' : 'false');
    if (stage) stage.triggerEvent(isHit ? 'hit' : 'false');
  } else {
    sound.play('step');
  }

  dockSignature = '';
  save();
  renderDock();
  renderMetrics();
  return true;
}

function moveTowardCell(targetCell) {
  if (phase !== 'playing' || !session?.maze || !playState || targetCell === null) return;
  const size = session.maze.size;
  const cur = playState.cell;
  if (targetCell === cur) {
    if (hasPortalAtCurrentCell()) warp();
    return;
  }
  const dr = Math.floor(targetCell / size) - Math.floor(cur / size);
  const dc = (targetCell % size) - (cur % size);
  if (Math.abs(dr) + Math.abs(dc) !== 1) return;
  const dir = dr === -1 ? 'N' : dr === 1 ? 'S' : dc === 1 ? 'E' : 'W';
  move(dir);
}

function openSettingsDialog() {
  const dialog = $('settings-dialog');
  if (!dialog) return;
  if (active()) pauseSession('Adjusting game settings.');
  const current = settings;
  if ($('dialog-level')) $('dialog-level').value = String(current.level);
  if ($('dialog-n')) $('dialog-n').value = String(current.n);
  if ($('dialog-morph')) $('dialog-morph').value = current.morphMode;
  if ($('dialog-trial-time')) $('dialog-trial-time').value = String(current.trialTime / 1000);
  if ($('dialog-countdown')) $('dialog-countdown').value = String(current.countdownMs / 1000);
  if ($('dialog-trials')) $('dialog-trials').value = String(current.numTrials);
  if ($('dialog-feedback')) $('dialog-feedback').value = current.feedback;
  if ($('dialog-key')) $('dialog-key').value = current.keybindings[0].toUpperCase();
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

function openHelpDialog(targetLevel = null) {
  const dialog = $('help-dialog');
  if (!dialog) return;
  if (active()) pauseSession('Reviewing visual examples.');
  const lv = Number.isInteger(targetLevel) ? targetLevel : (session?.settings?.level || settings.level);
  renderWorkedExamples($('examples-gallery'), { level: lv });
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

function applySettingsFromForm(values) {
  const next = sanitizeSettings({
    ...settings,
    level: Number(values.level),
    n: Number(values.n),
    morphMode: values.morphMode,
    trialTime: Math.round(Number(values.trialTime) * 1000),
    countdownMs: Math.round(Number(values.countdownMs) * 1000),
    numTrials: Number(values.numTrials),
    feedback: values.feedback,
    keybindings: [values.key0 || settings.keybindings[0]],
  });
  const structuralChange = next.level !== settings.level
    || next.n !== settings.n
    || next.numTrials !== settings.numTrials
    || next.trialTime !== settings.trialTime;
  settings = next;
  if (session && !structuralChange) {
    session = {
      ...session,
      settings: sanitizeSettings({
        ...session.settings,
        feedback: next.feedback,
        keybindings: next.keybindings,
        morphMode: next.morphMode,
        sound: next.sound,
      }),
    };
  }
  dockSignature = '';
  save();
  if (session && structuralChange && phase !== 'ready') {
    startSession(settings);
  } else {
    renderAll();
  }
}

function restore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 5 || !saved.seed || !saved.settings) return false;

    const restoredSettings = sanitizeSettings(saved.settings);
    let rebuilt = createSession({ settings: restoredSettings, seed: saved.seed });
    const historyEntries = Array.isArray(saved.history) ? saved.history : [];
    for (const item of historyEntries) {
      if (rebuilt.complete) break;
      if (item.responses?.[0]) {
        rebuilt = recordResponse(rebuilt, 0, item.responseTimes?.[0] ?? 0);
      }
      rebuilt = finishTrial(rebuilt, {
        solved: Boolean(item.solved),
        expectedTrialIndex: rebuilt.trialIndex,
        elapsedMs: item.elapsedMs ?? restoredSettings.trialTime,
      });
    }
    if (!rebuilt.complete && saved.responses?.[0]) {
      rebuilt = recordResponse(rebuilt, 0, saved.responseTimes?.[0] ?? 0);
    }

    session = rebuilt;
    stopped = Boolean(saved.stopped);

    if (rebuilt.complete || saved.phase === 'summary') {
      phase = 'summary';
      clock = null;
      resetPlayStateForCurrentMaze();
      return true;
    }

    const duration = saved.durationMs || (saved.pausedPhase === 'countdown' || saved.phase === 'countdown'
      ? restoredSettings.countdownMs
      : restoredSettings.trialTime);
    const remaining = Math.min(duration, Math.max(0, Number(saved.remainingMs) || duration));
    clock = {
      durationMs: duration,
      remainingMs: remaining,
      elapsedMs: duration - remaining,
      deadlineMs: null,
      paused: true,
      expired: remaining <= 0,
    };

    pausedPhase = saved.phase === 'paused' ? (saved.pausedPhase || 'playing') : saved.phase;
    phase = 'paused';
    pauseReason = 'Restored your previous session. Press Resume when ready.';

    // Replay saved in-progress maze actions (N/E/S/W/WARP) safely
    resetPlayStateForCurrentMaze();
    if (Array.isArray(saved.actionLog) && session.maze) {
      for (const act of saved.actionLog.slice(0, MAX_ACTION_LOG)) {
        const nextState = applyAction(session.maze, playState, act);
        if (!nextState) break;
        playState = nextState;
        route.push(playState.cell);
        if (Number.isInteger(playState.partnerCell)) partnerRoute.push(playState.partnerCell);
        actionLog.push(act);
      }
    }
    return true;
  } catch {
    return false;
  }
}

function readSetupFromDom() {
  return sanitizeSettings({
    ...settings,
    level: Number($('setup-level')?.value ?? settings.level),
    n: Number($('setup-n')?.value ?? settings.n),
    morphMode: $('setup-morph')?.value ?? settings.morphMode,
    trialTime: Math.round(Number($('setup-trial-time')?.value ?? (settings.trialTime / 1000)) * 1000),
    countdownMs: Math.round(Number($('setup-countdown')?.value ?? (settings.countdownMs / 1000)) * 1000),
    numTrials: Number($('setup-trials')?.value ?? settings.numTrials),
    feedback: $('setup-feedback')?.value ?? settings.feedback,
    keybindings: [$('setup-key')?.value || settings.keybindings[0]],
  });
}

function applyUrlOverrides() {
  if (typeof window === 'undefined' || !window.location?.search) return false;
  const params = new URLSearchParams(window.location.search);
  let hasOverride = false;
  const patch = {};
  if (params.has('level')) {
    const lv = Number(params.get('level'));
    if (Number.isInteger(lv) && lv >= MIN_LEVEL && lv <= MAX_LEVEL) { patch.level = lv; hasOverride = true; }
  }
  if (params.has('n')) {
    const n = Number(params.get('n'));
    if (Number.isInteger(n) && n >= 1 && n <= 5) { patch.n = n; hasOverride = true; }
  }
  if (params.has('countdown')) {
    const cd = Number(params.get('countdown'));
    if (Number.isFinite(cd) && cd >= 0) { patch.countdownMs = Math.round(cd * 1000); hasOverride = true; }
  }
  if (params.has('morph')) {
    const m = params.get('morph');
    if (['living', 'calm', 'flat'].includes(m)) { patch.morphMode = m; hasOverride = true; }
  }
  if (params.has('trialTime')) {
    const tt = Number(params.get('trialTime'));
    if (Number.isFinite(tt) && tt >= 1) { patch.trialTime = Math.round(tt * 1000); hasOverride = true; }
  }
  if (hasOverride) {
    settings = sanitizeSettings({ ...settings, ...patch });
  }
  return params.get('autostart') === '1';
}

function bindEvents() {
  // Setup inputs live preview
  for (const id of ['setup-level', 'setup-n', 'setup-morph', 'setup-trial-time', 'setup-countdown', 'setup-trials', 'setup-feedback', 'setup-key']) {
    const el = $(id);
    if (!el) continue;
    el.addEventListener('change', () => {
      settings = readSetupFromDom();
      save();
      renderSetupView();
    });
  }

  $('start-session')?.addEventListener('click', () => {
    settings = readSetupFromDom();
    startSession(settings);
  });

  $('setup-examples')?.addEventListener('click', () => openHelpDialog(settings.level));
  $('help-open')?.addEventListener('click', () => openHelpDialog());
  $('guide-examples-btn')?.addEventListener('click', () => openHelpDialog(session?.settings?.level || settings.level));
  $('metric-level-btn')?.addEventListener('click', () => openHelpDialog(session?.settings?.level || settings.level));

  $('settings-open')?.addEventListener('click', openSettingsDialog);
  $('dock-settings')?.addEventListener('click', openSettingsDialog);
  $('settings-close')?.addEventListener('click', () => closeDialog($('settings-dialog')));
  $('settings-cancel')?.addEventListener('click', () => closeDialog($('settings-dialog')));
  $('help-close')?.addEventListener('click', () => closeDialog($('help-dialog')));

  $('settings-form')?.addEventListener('submit', event => {
    event.preventDefault();
    applySettingsFromForm({
      level: $('dialog-level')?.value,
      n: $('dialog-n')?.value,
      morphMode: $('dialog-morph')?.value,
      trialTime: $('dialog-trial-time')?.value,
      countdownMs: $('dialog-countdown')?.value,
      numTrials: $('dialog-trials')?.value,
      feedback: $('dialog-feedback')?.value,
      key0: $('dialog-key')?.value,
    });
    closeDialog($('settings-dialog'));
  });

  $('sound-toggle')?.addEventListener('click', () => {
    const nextSound = settings.sound === 'off' ? 'on' : 'off';
    settings = sanitizeSettings({ ...settings, sound: nextSound });
    sound.setEnabled(nextSound !== 'off');
    if (nextSound !== 'off') sound.play('step');
    save();
    renderSoundButton();
  });

  $('morph-select')?.addEventListener('change', event => {
    settings = sanitizeSettings({ ...settings, morphMode: event.target.value });
    if (session) session = { ...session, settings: { ...session.settings, morphMode: settings.morphMode } };
    dockSignature = '';
    save();
    syncStage();
  });

  $('pause-toggle')?.addEventListener('click', () => {
    if (phase === 'paused') resumeSession();
    else pauseSession('Paused by player.');
  });
  $('resume-session')?.addEventListener('click', resumeSession);
  $('countdown-cancel')?.addEventListener('click', stopSession);
  $('stop-session')?.addEventListener('click', stopSession);
  $('pause-stop')?.addEventListener('click', stopSession);

  $('summary-restart')?.addEventListener('click', () => startSession(settings));
  $('summary-setup')?.addEventListener('click', () => {
    session = null;
    clock = null;
    phase = 'ready';
    stopped = false;
    actionLog = [];
    save();
    renderAll();
  });

  // Directional pad & warp
  for (const btn of document.querySelectorAll('[data-move]')) {
    btn.addEventListener('click', () => move(btn.dataset.move));
  }
  $('undo-move')?.addEventListener('click', undoRoute);
  $('reset-route')?.addEventListener('click', resetRoute);
  $('warp-action')?.addEventListener('click', warp);
  $('match-button')?.addEventListener('click', () => respond(0));

  // Canvas pointer tracing
  const canvas = $('maze-canvas');
  if (canvas) {
    canvas.addEventListener('pointerdown', event => {
      if (phase !== 'playing' || !stage) return;
      dragPointer = event.pointerId;
      if (typeof canvas.setPointerCapture === 'function') {
        try { canvas.setPointerCapture(event.pointerId); } catch {}
      }
      const cell = stage.screenToCell(event.clientX, event.clientY);
      moveTowardCell(cell);
    });
    canvas.addEventListener('pointermove', event => {
      if (dragPointer !== event.pointerId || phase !== 'playing' || !stage) return;
      const cell = stage.screenToCell(event.clientX, event.clientY);
      if (cell !== null && playState && cell !== playState.cell) {
        moveTowardCell(cell);
      }
    });
    const endDrag = event => {
      if (dragPointer === event.pointerId) dragPointer = null;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  // Global keyboard shortcuts
  document.addEventListener('keydown', event => {
    const tag = event.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if ($('settings-dialog')?.open || $('help-dialog')?.open) return;

    const key = String(event.key || '').toLowerCase();

    if (key === 'arrowup') { event.preventDefault(); move('N'); return; }
    if (key === 'arrowright') { event.preventDefault(); move('E'); return; }
    if (key === 'arrowdown') { event.preventDefault(); move('S'); return; }
    if (key === 'arrowleft') { event.preventDefault(); move('W'); return; }
    if (key === 'backspace') { event.preventDefault(); undoRoute(); return; }

    if (key === 'escape') {
      if (active()) { event.preventDefault(); pauseSession('Paused with Escape.'); }
      else if (phase === 'paused') { event.preventDefault(); resumeSession(); }
      return;
    }

    const matchKey = (session?.settings || settings).keybindings[0].toLowerCase();

    // Sound mute toggle with M, unless M is bound as the active Pattern Match key during play
    if (key === 'm' && !(phase === 'playing' && matchKey === 'm')) {
      event.preventDefault();
      $('sound-toggle')?.click();
      return;
    }

    if (key === 'w' && phase === 'playing' && hasPortalAtCurrentCell() && matchKey !== 'w') {
      event.preventDefault();
      warp();
      return;
    }

    if (key === ' ' && phase === 'playing') {
      const btn = $('match-button');
      if (btn && !btn.disabled && !isWarmup()) {
        event.preventDefault();
        respond(0);
      }
      return;
    }

    if (phase === 'playing' && key === matchKey) {
      if (!isWarmup()) {
        event.preventDefault();
        respond(0);
      }
    }
  });

  // Visibility pause guard
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active()) {
      pauseSession('Paused while tab was inactive.');
    }
  });

  window.addEventListener('resize', () => {
    if (stage) stage.resize();
  });
}

function init() {
  sound.setEnabled(settings.sound !== 'off');
  bindEvents();

  const canvas = $('maze-canvas');
  if (canvas && typeof canvas.getContext === 'function') {
    try {
      stage = new MazeStage(canvas);
      stage.start();
    } catch {
      stage = null;
    }
  }

  const autostart = applyUrlOverrides();
  if (autostart) {
    startSession(settings);
  } else {
    try {
      restore();
    } catch {
      session = null;
      phase = 'ready';
    }
    renderAll();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}

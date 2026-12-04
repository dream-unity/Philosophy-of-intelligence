import {
  NODE_STYLES, LEVELS, HOLD, STABILIZE, CAPACITY, GOAL_TOLERANCE, FIELD_STEPS,
  cardAt, initialWorld, advanceField, sampleField, stepWorld,
  describeCard, describeModifier, describeGoal, describeConstraint, describeForecast, describeForecastDetails,
  describeFieldSample, actionLabel, legalAction,
} from './engine.mjs?v=field5';
import {
  DEFAULT_SETTINGS, normalizeSettings, normalizeDimensions, recommendPractice,
  createSession, currentTrial, chooseAction, clearAction, revealMemory,
  tick, pauseSession, resumeSession, endSession, summarize, serializeSession, restoreSession,
  explainContrast,
} from './session.mjs?v=field5';
import { FlowScene } from './scene.mjs?v=field5';

const $ = id => document.getElementById(id);
const KEYS = {
  prefs: 'poi.xytelligence.settings.v4',
  dims: 'poi.xytelligence.dimensions.v1',
  save: 'poi.xytelligence.session.v4',
  stats: 'poi.xytelligence.results.v4',
  theme: 'poi.xytelligence.theme.v1',
  context: 'poi.xytelligence.context.v4',
};
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const setText = (id, value) => { const element = $(id); if (element && element.textContent !== String(value)) element.textContent = value; };
const quantity = value => Number(value).toFixed(1);
const show = (id, visible) => { if ($(id)) $(id).hidden = !visible; };
const read = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } };
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { show('storage-note', true); setText('storage-note', 'Play continues, but this browser could not save your progress.'); }
}
function announce(message) { setText('announcement', message); }

const names = NODE_STYLES.map(node => node.name);
const familyNames = {
  flow: 'simultaneous flows',
  reversal: 'flow reversals',
  gate: 'gated flows',
  inhibitor: 'inhibitors',
  switch: 'conditional reversals',
  feedback: 'feedback loops',
  hierarchy: 'higher-order meta-rules',
  migration: 'control migration',
  morph: 'polarity morphing',
};
const diagnosticLabels = {
  myopic: 'Short-horizon (greedy) bias',
  memoryLure: 'Current-cue interference',
  orderConfusion: 'Early/late order confusion',
  endpointShortcut: 'Late-frame reading',
  strategyPersistence: 'Prior-move persistence',
  higherOrderMiss: 'Conditional / meta-rule miss',
  competingGoals: 'Competing dual-target trade-off',
  blocked: 'Blocked boundary send',
  omission: 'Unanswered pulse',
};

let settings = normalizeSettings(read(KEYS.prefs, DEFAULT_SETTINGS));
let dimensions = normalizeDimensions(read(KEYS.dims, null), settings);
let results = read(KEYS.stats, []);
if (!Array.isArray(results)) results = [];
results = results.filter(item => item && Number.isInteger(item.seed) && Number.isFinite(item.accuracy)).slice(-50);

let session = null;
try { session = restoreSession(localStorage.getItem(KEYS.save)); } catch {}
if (session?.dimensions) dimensions = normalizeDimensions(session.dimensions, session.settings);

let practiceFocus = read(KEYS.context, null);
if (practiceFocus?.seed !== session?.seed) practiceFocus = null;

let returnSession = null;
let activeDialog = null;
let previousFocus = null;
let lastTime = performance.now();
let lastSave = lastTime;
let audioContext = null;
let feedbackUntil = 0;
let sceneSnapshot = null;
let lastLiveHud = 0;
let guideHintTrial = -1;
let warnedLowTrial = -1;
let inspectState = null; // { record, stage: 'start' | 'live' | 'after' }

// Serene idle living sculpture preview state
const idlePreview = {
  seed: 72819,
  index: 0,
  world: initialWorld(72819),
  card: cardAt(72819, 0, Math.max(3, settings.level)),
  elapsedMs: 0,
  durationMs: 14000,
  step: 0,
};

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const scene = new FlowScene(
  $('scene-mount'),
  action => selectAction(action),
  pinned => {
    if (pinned !== null) announce('Pinned ' + names[pinned] + ' as your personal plan bookmark.');
    else announce('Plan bookmark cleared.');
  },
);

function persist() {
  if (session && !session.guided) {
    try { localStorage.setItem(KEYS.save, serializeSession(session)); }
    catch { show('storage-note', true); setText('storage-note', 'Play continues, but this browser could not save your progress.'); }
  }
  save(KEYS.prefs, settings);
  save(KEYS.dims, dimensions);
  lastSave = performance.now();
}

function unlockSound() {
  if (!settings.sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audioContext ||= new Audio();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch {}
}

function playTone(frequency, duration = 0.55, volScale = 0.08, partials = [1, 2.01]) {
  if (!settings.sound || audioContext?.state !== 'running') return;
  const now = audioContext.currentTime;
  const baseGain = (settings.volume / 100) * volScale;
  if (baseGain <= 0.0005) return;
  partials.forEach((partial, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency * partial;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(baseGain / (index + 1) ** 2, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + index * 0.06);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.25);
  });
}

function bell(success = null, goalMet = false) {
  const frequency = success === false ? 392 : success === true ? 659.25 : 523.25;
  playTone(frequency, 0.65, 0.09, [1, 2.01, 3.98]);
  if (goalMet) window.setTimeout(() => playTone(783.99, 0.45, 0.06, [1, 1.5]), 95);
}

function selectTap() { playTone(440, 0.12, 0.04, [1]); }
function lowTimeNudge() { playTone(329.63, 0.16, 0.035, [1]); }

function randomSeed() {
  const values = new Uint32Array(1);
  if (window.crypto?.getRandomValues) window.crypto.getRandomValues(values);
  else values[0] = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  return values[0];
}

function selectPracticeSeed(baseSeed) {
  if (!settings.practice) return { seed: baseSeed, focus: null, recommendation: null };
  const rec = recommendPractice(results, settings, dimensions);
  const focus = rec.focusFamily;
  if (!focus) return { seed: baseSeed, focus: null, recommendation: rec };
  const genOpts = {
    breadth: dimensions.relationalBreadth,
    depth: dimensions.relationalDepth,
    flexibility: dimensions.strategicFlexibility,
    uncertainty: dimensions.uncertaintyManagement,
  };
  let bestSeed = baseSeed, bestCount = -1;
  for (let variant = 0; variant < 16; variant++) {
    const seed = (baseSeed + Math.imul(variant, 0x9e3779b9)) >>> 0;
    let count = 0;
    for (let index = 0; index < settings.trials - settings.n; index++) {
      const card = cardAt(seed, index, settings.level, genOpts);
      if (focus === 'hierarchy') count += card.channels.filter(ch => ch.metaController !== undefined).length;
      else count += card.channels.filter(ch => ch.kind === focus).length;
    }
    if (count > bestCount) { bestCount = count; bestSeed = seed; }
  }
  return { seed: bestSeed, focus, evidence: rec.focusEvidence, recommendation: rec };
}

function startSession() {
  unlockSound();
  inspectState = null;
  guideHintTrial = -1;
  warnedLowTrial = -1;
  scene.setPinnedNode(null);
  dimensions = normalizeDimensions({ ...dimensions, temporalMemory: settings.n, planningHorizon: settings.horizon }, settings);
  const choice = selectPracticeSeed(randomSeed());
  session = createSession(settings, choice.seed, {
    dimensions,
    overlapping: true,
    constraints: true,
    allowStabilize: settings.level >= 2,
    strictObjective: true,
  });
  returnSession = null;
  practiceFocus = { seed: choice.seed, focus: choice.focus, evidence: choice.evidence || null };
  save(KEYS.context, practiceFocus);
  lastTime = performance.now();
  resetFeedback();
  render();
  persist();
  bell();
  show('forecast-panel', false);
  $('forecast-toggle')?.setAttribute('aria-expanded', 'false');
  announce('Session started. Watch the relationships transform continuously and choose one move before the remembered pattern returns.');
}

function startGuide() {
  inspectState = null;
  guideHintTrial = -1;
  warnedLowTrial = -1;
  scene.setPinnedNode(null);
  if (session?.phase === 'running' && !session.guided) {
    syncClock();
    pauseSession(session);
    persist();
    returnSession = session;
  } else if (!session?.guided) {
    returnSession = null;
  }
  session = createSession(
    { ...DEFAULT_SETTINGS, n: 1, level: 1, horizon: 2, seconds: 12, trials: 8, adaptive: false, motion: settings.motion },
    72819,
    { guided: true, overlapping: true, strictObjective: true },
  );
  lastTime = performance.now();
  resetFeedback();
  unlockSound();
  render();
  bell();
  announce('Guided stream started. Follow the changing flow through the object; its pattern returns one trial later.');
}

function playAgain() {
  inspectState = null;
  if (session?.guided && returnSession) {
    session = returnSession;
    returnSession = null;
    lastTime = performance.now();
    resetFeedback();
    render();
    persist();
    return;
  }
  startSession();
}

function recordCompletion() {
  if (!session || session.phase !== 'results' || session.guided) return;
  if (results.some(item => item.seed === session.seed)) return;
  const summary = summarize(session);
  results.push({
    seed: session.seed,
    at: new Date().toISOString(),
    n: session.settings.n,
    level: session.settings.level,
    horizon: session.settings.horizon,
    seconds: session.settings.seconds,
    focus: practiceFocus?.focus || null,
    ...summary,
  });
  results = results.slice(-50);
  save(KEYS.stats, results);
  if (summary.completed && session.settings.adaptive) {
    settings = normalizeSettings({ ...settings, n: summary.nextN });
    dimensions = normalizeDimensions({ ...dimensions, temporalMemory: settings.n }, settings);
    save(KEYS.prefs, settings);
    save(KEYS.dims, dimensions);
  }
}

function transitionFeedback(record) {
  if (!record) return '';
  if (record.warmup) return 'Pattern stored. Watch the next transformation.';
  const decision = record.omission
    ? 'No response recorded. Use Hold (Space) to wait deliberately.'
    : record.blocked
      ? 'Send was blocked at the pulse.'
      : record.assisted
        ? 'Assisted choice recorded.'
        : record.bestRecovery
          ? 'Best recovery from a compromised state.'
          : record.correct
            ? (record.stabilized ? 'Echo anchored — strong continuation.' : 'Strong continuation.')
            : 'A stronger continuation was available.';
  const reserveNote = record.goal?.constraint && record.constraintMet === false ? ' Reserve dipped below floor.' : '';
  const goal = record.goalResult ? (record.goalResult.met ? ' Commitment reached.' : ' Commitment missed; world carries on.') : '';
  return decision + reserveNote + goal;
}

function resetFeedback() {
  feedbackUntil = 0;
  const el = $('status-message');
  if (el) el.dataset.outcome = '';
  if (!session || session.phase !== 'running') {
    setText('status-message', '');
    return;
  }
  const trial = currentTrial(session, { forecast: false });
  if (session.guided) {
    renderCoach(trial);
  } else {
    setText('status-message', '');
  }
}

function onBoundary() {
  const record = session.lastResult;
  warnedLowTrial = -1;
  if (session.phase === 'results') recordCompletion();
  render();
  if (record) {
    scene.settle({
      before: record.before,
      after: record.after,
      afterIntervention: record.afterIntervention,
      appliedAction: record.appliedAction,
      stabilized: record.stabilized,
      transfers: record.flows,
      channel: 'echo',
    });
  }
  setText('status-message', transitionFeedback(record));
  const el = $('status-message');
  if (el) el.dataset.outcome = record?.warmup ? 'warmup' : record?.independent ? 'success' : record?.assisted ? 'assisted' : 'miss';
  feedbackUntil = performance.now() + 1800;
  bell(record?.warmup ? null : record?.correct, Boolean(record?.goalResult?.met));
  persist();
  lastTime = performance.now();
}

function syncClock(now = performance.now()) {
  const elapsed = Math.max(0, now - lastTime);
  lastTime = now;
  if (!session || activeDialog || session.paused || session.phase !== 'running') return false;
  if (tick(session, elapsed)) {
    onBoundary();
    return true;
  }
  return false;
}

function selectAction(action) {
  if (syncClock() || activeDialog || !session || session.paused || session.phase !== 'running') return;
  if (!chooseAction(session, action)) {
    announce('Choose a reservoir or Hold while the stream is running.');
    return;
  }
  unlockSound();
  selectTap();
  renderSelection();
  renderScene();
  persist();
  announce(actionLabel(action) + ' selected for this pulse.');
}

function togglePause() {
  if (activeDialog) return;
  if (inspectState) { exitInspect(); return; }
  if (!session) { startSession(); return; }
  if (session.phase === 'results') { playAgain(); return; }
  syncClock();
  if (session.phase !== 'running') return;
  if (session.paused) resumeSession(session);
  else pauseSession(session);
  lastTime = performance.now();
  render();
  persist();
}

function endCurrent() {
  if (!session) return;
  endSession(session);
  recordCompletion();
  render();
  persist();
}

function rateMatrixHtml(cards, ordered = false) {
  const field = Array.isArray(cards) ? cards[0] : cards;
  if (field?.kind !== 'field') return '';
  const fmt = v => (v >= 0 ? '+' : '') + Number(v).toFixed(1);
  const k0 = field.knots[0].rates, k3 = field.knots.at(-1).rates;
  const interior = [field.knots[1].rates, field.knots[2].rates];
  if (!ordered) {
    const key = rates => rates.map(r => (r >= 0 ? '+' : '') + Number(r).toFixed(1)).join(',');
    interior.sort((a, b) => key(a).localeCompare(key(b)));
  }
  const head = ordered ? ['Route', 'Open', 'Early', 'Late', 'Close'] : ['Route', 'Open', 'Alt A', 'Alt B', 'Close'];
  const rows = field.channels.map((c, i) => {
    const tag = c.controller !== undefined ? ` (${c.kind === 'inhibitor' ? '⊘' : c.kind === 'gate' ? 'open' : c.kind === 'feedback' ? '↻' : '⇄'}${c.metaController !== undefined ? '+meta' : ''})` : '';
    return `<tr><td>${esc(names[c.a])}–${esc(names[c.b])}${esc(tag)}</td><td>${fmt(k0[i])}</td><td>${fmt(interior[0][i])}</td><td>${fmt(interior[1][i])}</td><td>${fmt(k3[i])}</td></tr>`;
  }).join('');
  return `<table class="rate-matrix"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}

function fieldDetails(cards, ordered = false) {
  const rows = describeForecastDetails(cards, { ordered });
  const ruleRows = rows.filter(r => !['How to read', 'Opening', 'Interior A', 'Interior B', 'Early pattern', 'Late pattern', 'Closing'].includes(r.label));
  return '<details class="field-rules"><summary>Exact rates &amp; rules</summary>'
    + rateMatrixHtml(cards, ordered)
    + '<dl>' + ruleRows.map(row => '<dt>' + esc(row.label) + '</dt><dd>' + esc(row.text) + '</dd>').join('') + '</dl></details>';
}

function renderForecast(trial) {
  const host = $('forecast-list');
  host.replaceChildren();
  const assisted = !!trial && !trial.warmup && (session.guided || session.assisted);
  show('echo-assist', assisted);
  $('echo-assist').innerHTML = assisted
    ? '<p><strong>Remembered pattern (Trial ' + (trial.sourceIndex + 1) + '):</strong> ' + esc(describeCard(trial.activeCard)) + ' ' + esc(describeModifier(trial.modifier)) + '.</p>' + fieldDetails(trial.activeCard, true)
    : '';
  if (!trial || trial.warmup) {
    setText('forecast-note', 'The first ' + (session?.settings.n || settings.n) + ' trial(s) build your memory stream. Each evolving pattern returns N trials later.');
    return;
  }
  for (const [offset, slot] of trial.forecast.entries()) {
    if (offset === 0) continue;
    const row = document.createElement('div');
    row.className = 'forecast-item';
    const label = 'Trial ' + (slot.index + 1) + ' · echo from trial ' + (slot.sourceIndex + 1);
    const definite = slot.liveCards.length === 1;
    const summary = definite ? describeCard(slot.liveCards[0]) : describeForecast(slot.liveCards);
    row.innerHTML = '<span class="forecast-when">+' + offset + '</span><div class="forecast-description"><strong>' + esc(label) + '</strong><small>' + esc(describeModifier(slot.modifier)) + '.</small><span class="future-order">' + esc(summary) + '</span>' + fieldDetails(slot.liveCards, definite) + '</div>';
    host.append(row);
  }
  setText('forecast-note', trial.forecast.length === 1
    ? 'Target due after this trial: live flow finishes, then your move and the remembered echo act.'
    : 'Future patterns disclose both possible interior orders without revealing which will happen first. Planning accounts for both.');
}

function renderMemoryStream(trial) {
  const host = $('memory-stream');
  if (!host || !session || !trial) return;
  const n = session.settings.n;
  const slots = [];
  const start = Math.max(0, trial.index - n);
  for (let i = start; i <= trial.index; i++) {
    const isEcho = !trial.warmup && i === trial.sourceIndex;
    const isCurrent = i === trial.index;
    const cls = isEcho ? 'stream-slot is-echo' : isCurrent ? 'stream-slot is-current' : 'stream-slot';
    const label = isEcho ? `T${i + 1} ↺` : `T${i + 1}`;
    slots.push(`<span class="${cls}" title="${isEcho ? 'Returns after your move' : isCurrent ? 'Current evolving trial' : 'In memory buffer'}">${label}</span>`);
  }
  host.innerHTML = slots.join('<span class="stream-arrow" aria-hidden="true">→</span>');
}

function phaseName(progress) {
  if (progress < 0.18) return 'Opening';
  if (progress < 0.44) return 'Early peak';
  if (progress < 0.62) return 'Shifting';
  if (progress < 0.86) return 'Late peak';
  return 'Closing';
}

function inspectSnapshot(record, stage) {
  if (stage === 'start') {
    return {
      state: record.liveBefore,
      card: record.newCard,
      progress: 0,
      mod: { type: 'normal' },
      selected: null,
    };
  }
  if (stage === 'early') {
    const step = Math.round(FIELD_STEPS * 0.26);
    const state = advanceField(record.liveBefore, record.newCard, 0, step, { type: 'normal' }).world;
    return { state, card: record.newCard, progress: 0.26, mod: { type: 'normal' }, selected: null };
  }
  if (stage === 'late') {
    const step = Math.round(FIELD_STEPS * 0.74);
    const state = advanceField(record.liveBefore, record.newCard, 0, step, { type: 'normal' }).world;
    return { state, card: record.newCard, progress: 0.74, mod: { type: 'normal' }, selected: record.action };
  }
  if (stage === 'move') {
    const mod = record.effectiveModifier || record.modifier || { type: 'normal' };
    return {
      state: record.afterIntervention || record.liveAfter,
      card: record.card || record.newCard,
      progress: 0.02,
      mod,
      selected: record.action,
    };
  }
  const mod = record.effectiveModifier || record.modifier || { type: 'normal' };
  return {
    state: record.after,
    card: record.card || record.newCard,
    progress: 1,
    mod,
    selected: null,
  };
}

function renderScene() {
  if (inspectState) {
    const { record, stage } = inspectState;
    const snap = inspectSnapshot(record, stage);
    const field = sampleField(snap.state, snap.card, snap.progress, snap.mod);
    scene.setWorld({
      state: snap.state,
      field,
      modifier: snap.mod,
      selected: snap.selected,
      goal: record.goal,
      nextGoal: record.nextGoal || null,
      goalNodes: record.goal?.conditions.map(c => c.node) || [],
      active: false,
      motion: false,
      paused: true,
      progress: snap.progress,
      trial: record.pulse,
    });
    return;
  }

  const trial = currentTrial(session, { forecast: false });
  const idle = !session || session.phase === 'results';
  const state = session?.world || idlePreview.world;
  const field = trial?.field || sampleField(idlePreview.world, idlePreview.card, idlePreview.elapsedMs / idlePreview.durationMs);
  sceneSnapshot = {
    state,
    field,
    modifier: trial?.modifier || { type: 'normal' },
    selected: session?.selected ?? null,
    goal: trial?.goal || null,
    nextGoal: trial?.nextGoal || null,
    goalNodes: trial?.goal?.conditions.map(condition => condition.node) || [],
    active: !idle && !session.paused && !activeDialog,
    motion: settings.motion && !reducedMotion,
    paused: !!session?.paused || !!activeDialog,
    progress: trial?.progress ?? (idlePreview.elapsedMs / idlePreview.durationMs),
    trial: trial?.pulse || 0,
  };
  scene.setWorld(sceneSnapshot);
}

function goalConditionLabel(condition) {
  if (condition.op === 'band') return quantity(condition.low) + '–' + quantity(condition.high);
  return (condition.op === 'min' ? '≥ ' : condition.op === 'max' ? '≤ ' : '') + quantity(condition.value);
}

function isConditionMet(value, cond) {
  const low = cond.low ?? (cond.op === 'min' ? cond.value : cond.op === 'max' ? 0 : cond.value);
  const high = cond.high ?? (cond.op === 'max' ? cond.value : cond.op === 'min' ? CAPACITY : cond.value);
  return value >= low - GOAL_TOLERANCE && value <= high + GOAL_TOLERANCE;
}

function renderGoalProgress() {
  const conditions = session?.goal?.conditions || [];
  const host = $('goal-progress');
  if (!conditions.length) { if (host.childElementCount) host.replaceChildren(); return; }
  if (host.children.length !== conditions.length) {
    host.innerHTML = conditions.map(condition => '<span class="goal-condition"><strong>' + esc(names[condition.node]) + '</strong> <span class="goal-current"></span><small> / ' + esc(goalConditionLabel(condition)) + '</small><span class="goal-check" aria-hidden="true"></span></span>').join('');
  }
  conditions.forEach((condition, index) => {
    const val = session.world[condition.node];
    const value = quantity(val);
    const el = host.children[index];
    const target = el.querySelector('.goal-current');
    if (target.textContent !== value) target.textContent = value;
    const check = el.querySelector('.goal-check');
    const met = isConditionMet(val, condition);
    if (check.textContent !== (met ? '✓' : '')) check.textContent = met ? '✓' : '';
  });
}

function stepIdlePreview(dt) {
  if (session || activeDialog || reducedMotion || !settings.motion) return;
  idlePreview.elapsedMs += dt;
  if (idlePreview.elapsedMs >= idlePreview.durationMs) {
    // Smoothly carry into the next continuous field at the shared boundary
    const remaining = advanceField(idlePreview.world, idlePreview.card, idlePreview.step, FIELD_STEPS);
    idlePreview.world = remaining.world;
    idlePreview.index = (idlePreview.index + 1) % 24;
    idlePreview.card = cardAt(idlePreview.seed, idlePreview.index, Math.max(3, settings.level));
    idlePreview.elapsedMs = 0;
    idlePreview.step = 0;
  }
  const progress = Math.min(1, idlePreview.elapsedMs / idlePreview.durationMs);
  const targetStep = Math.min(FIELD_STEPS, Math.floor(progress * FIELD_STEPS));
  if (targetStep > idlePreview.step) {
    const res = advanceField(idlePreview.world, idlePreview.card, idlePreview.step, targetStep);
    idlePreview.world = res.world;
    idlePreview.step = targetStep;
  }
  const field = sampleField(idlePreview.world, idlePreview.card, progress);
  scene.updateFrame({ state: idlePreview.world, field, progress });
}

function updateLiveView(now) {
  if (!session || session.phase !== 'running' || session.paused || activeDialog) return;
  const progress = 1 - session.remainingMs / (session.settings.seconds * 1000);
  const field = sampleField(session.world, session.liveProgramme, progress);
  scene.updateFrame({ state: session.world, field, progress });

  // Gentle low-time nudge at 2.0s remaining if no decision is chosen yet on a scored trial
  if (session.remainingMs <= 2000 && session.selected === null && session.index >= session.settings.n && warnedLowTrial !== session.index) {
    warnedLowTrial = session.index;
    lowTimeNudge();
  }

  if (now - lastLiveHud > 150) {
    lastLiveHud = now;
    setText('phase-label', phaseName(progress));
    renderGoalProgress();
    renderSelection();
    setText('cue-link', describeFieldSample(field));
    if (session.guided && !feedbackUntil) {
      const trial = currentTrial(session, { forecast: false, analysis: progress >= .88 });
      renderCoach(trial);
    }
  }
}

function renderSelection() {
  const active = !!session && session.phase === 'running' && !session.paused && !activeDialog;
  const canStabilize = Boolean(session?.allowStabilize && session?.stabilizeReady);
  for (let action = 0; action < 4; action++) {
    const button = $('action-' + action);
    button.disabled = !active;
    button.classList.toggle('is-blocked-now', active && !legalAction(session.world, action));
    button.setAttribute('aria-pressed', String(session?.selected === action));
    button.setAttribute('aria-label', actionLabel(action) + ', key ' + ['A', 'F', 'J', 'L'][action] + (active && !legalAction(session.world, action) ? '. Blocked now; live changes may open it.' : ''));
    button.title = actionLabel(action);
  }
  $('hold-btn').disabled = !active;
  $('hold-btn').setAttribute('aria-pressed', String(session?.selected === HOLD));

  const stabBtn = $('stabilize-btn');
  if (stabBtn) {
    const showStab = Boolean(session?.allowStabilize && session?.phase === 'running');
    stabBtn.hidden = !showStab;
    stabBtn.disabled = !active || !canStabilize;
    stabBtn.classList.toggle('is-cooldown', showStab && !session.stabilizeReady);
    stabBtn.setAttribute('aria-pressed', String(session?.selected === STABILIZE));
    stabBtn.innerHTML = session?.stabilizeReady ? 'Anchor <kbd>E</kbd>' : 'Anchor · cooldown';
  }

  $('primary-btn').disabled = !!activeDialog;
  setText('primary-btn', !session ? 'Play' : session.phase === 'results' ? (session.guided && returnSession ? 'Return' : 'Again') : session.paused ? 'Resume' : 'Pause');
  const blocked = active && session.selected !== null && !legalAction(session.world, session.selected, { canStabilize });
  setText('selection-text', !session
    ? ''
    : session.phase === 'results'
      ? 'Stream complete.'
      : session.paused
        ? 'Paused · state and clock preserved.'
        : session.selected === null
          ? (session.allowStabilize ? 'Select a send, Hold, or Anchor before the echo' : 'Select a clockwise send or Hold before the echo')
          : actionLabel(session.selected) + (blocked ? ' · blocked now (may open before pulse)' : ' · queued for the pulse'));
}

function renderTimer() {
  const active = !!session && session.phase === 'running';
  const timerEl = $('timer-text');
  setText('timer-text', !session ? 'Ready' : session.phase === 'results' ? 'Complete' : session.paused ? 'Paused' : (session.remainingMs / 1000).toFixed(1) + 's');
  if (timerEl) timerEl.classList.toggle('is-low', active && !session.paused && session.remainingMs <= 2500 && session.selected === null);
  const progress = $('timer-progress');
  progress.max = 1;
  progress.value = active ? Math.max(0, 1 - session.remainingMs / (session.settings.seconds * 1000)) : 0;
}

function renderCoach(trial) {
  if (!session?.guided || !trial) return;
  if (trial.warmup) {
    setText('status-message', trial.progress < .48 ? 'Watch several channels evolve at once. Wider ribbons exert stronger influence.' : 'Track which channel peaks early versus late. This full pattern returns one trial later.');
  } else if (trial.liveObservationComplete && trial.analysis) {
    const contrast = explainContrast(trial.world, trial.forecast, trial.goal, trial.analysis, {
      allowStabilize: session.allowStabilize,
      stabilizeReady: session.stabilizeReady,
    });
    setText('status-message', contrast ? contrast.text : 'Suggestion: ' + actionLabel(trial.analysis.bestActions[0]) + '.');
    guideHintTrial = trial.index;
  } else if (guideHintTrial !== trial.index) {
    setText('status-message', 'Follow the live transformation. Compare how your choice sets up the returning echo and upcoming target.');
  }
}

function openInspect(recordIndex, stage = 'start') {
  const record = session?.history?.find(r => r.index === recordIndex);
  if (!record) return;
  inspectState = { record, stage };
  render();
}

function exitInspect() {
  inspectState = null;
  render();
}

function renderInspectBanner() {
  show('inspect-banner', Boolean(inspectState));
  if (!inspectState) return;
  const { record, stage } = inspectState;
  setText('inspect-label', 'Trial ' + record.pulse + ' · ' + (record.action === null ? 'No response' : actionLabel(record.action)));
  for (const id of ['start', 'early', 'late', 'move', 'after']) {
    $('inspect-' + id)?.classList.toggle('is-active', stage === id);
  }
  let compareText = '';
  if (!record.warmup && record.card && record.bestActions?.length) {
    const best = record.bestActions[0];
    if (!record.correct && best !== record.appliedAction) {
      const alt = stepWorld(record.liveAfter, best, record.card, record.modifier, { canStabilize: true });
      const fmt = w => w.map((v, i) => names[i] + ' ' + quantity(v)).join(' · ');
      compareText = 'Counterfactual: ' + actionLabel(best) + ' would have finished at ' + fmt(alt.world) + '.';
    } else if (record.correct) {
      compareText = record.bestRecovery ? 'Best remaining recovery from an already-compromised trajectory.' : 'Matched optimal continuation for this trial.';
    }
  }
  setText('inspect-compare', compareText);
}

function render() {
  const p = !session ? 'idle' : session.phase === 'results' ? 'results' : session.paused ? 'paused' : 'running';
  document.body.dataset.phase = p;
  document.body.classList.toggle('is-guided', !!session?.guided);
  show('pause-overlay', p === 'paused');
  show('result-overlay', p === 'results' && !inspectState);
  renderInspectBanner();

  const chosen = session?.settings || settings;
  const activeDims = session?.dimensions || dimensions;
  setText('header-n', 'N = ' + chosen.n);
  setText('header-level', (session?.guided ? 'Guided · ' : '') + (LEVELS.find(level => level.id === activeDims.relationalDepth)?.name || 'Flow') + ' · ' + chosen.horizon + ' ahead');
  setText('trial-count', (!session ? 0 : session.phase === 'results' ? session.history.length : session.index + 1) + ' / ' + chosen.trials);
  const summary = session ? summarize(session) : null;
  setText('score-text', summary?.total ? (session.guided ? summary.correct + ' / ' + summary.total + ' guided' : summary.accuracy + '%') : '—');

  const trial = currentTrial(session);
  if (trial) {
    setText('cue-title', 'Trial ' + trial.pulse);
    setText('cue-link', describeFieldSample(trial.field));
    setText('cue-detail', 'Returns at T' + (trial.pulse + chosen.n));
    setText('memory-label', trial.warmup ? 'Warm-up ' + trial.pulse + ' / ' + chosen.n : 'Echo · Trial ' + (trial.sourceIndex + 1));
    setText('modifier-text', trial.warmup ? 'Observe & remember' : trial.modifier.type === 'reverse' ? 'Reverse time & flow' : trial.modifier.type === 'double' ? 'Double strength echo' : 'Original motion');
    setText('modifier-detail', trial.warmup ? 'Scoring begins at trial ' + (chosen.n + 1) + '.' : 'Your move commits, then the remembered sequence runs.');
    setText('phase-label', phaseName(trial.progress));
    setText('goal-text', trial.goal ? describeGoal(trial.goal) : 'Remember the evolution.');
    setText('goal-deadline', trial.goal ? 'Due after T' + (trial.goalEnd + 1) + ' · ' + trial.goalRemaining + ' left' : 'Warm-up');
    show('wind-down-badge', Boolean(trial.windingDown));

    const constraintEl = $('goal-constraint');
    if (constraintEl) {
      const hasConstraint = Boolean(trial.goal?.constraint);
      constraintEl.hidden = !hasConstraint;
      if (hasConstraint) {
        constraintEl.textContent = 'Reserve: ' + describeConstraint(trial.goal.constraint);
        constraintEl.classList.toggle('is-warn', trial.constraintMet === false);
      }
    }
    const nextGoalEl = $('next-goal-line');
    if (nextGoalEl) {
      const hasNext = Boolean(trial.nextGoal);
      nextGoalEl.hidden = !hasNext;
      if (hasNext) {
        nextGoalEl.innerHTML = '<strong>Next (after T' + (trial.nextGoalEnd + 1) + '):</strong> ' + esc(describeGoal(trial.nextGoal));
      }
    }

    $('goal-progress').replaceChildren();
    renderGoalProgress();
    renderMemoryStream(trial);
    show('reveal-btn', !trial.warmup && !session.assisted && !session.guided);
    renderForecast(trial);
    renderCoach(trial);
  } else {
    show('reveal-btn', false);
    show('wind-down-badge', false);
    show('goal-constraint', false);
    show('next-goal-line', false);
    $('goal-progress').replaceChildren();
    renderForecast(null);
  }
  renderScene();
  renderSelection();
  renderTimer();
  if (session?.phase === 'results' && !inspectState) renderResults();
}

function renderResults() {
  const summary = summarize(session);
  const caption = document.querySelector('.score-caption');
  if (session.guided) {
    setText('result-score', summary.correct + ' / ' + summary.total);
    if (caption) caption.textContent = 'guided decisions';
    setText('result-title', 'Guided stream complete.');
    $('result-details').innerHTML = '<p>You observed ' + session.history.length + ' continuously evolving trials. Guided suggestions do not count toward independent scores or adaptive N progression.</p>';
    $('result-diagnostics').innerHTML = '';
    setText('again-btn', returnSession ? 'Return to session' : 'Start independent session');
  } else {
    setText('result-score', summary.accuracy + '%');
    if (caption) caption.textContent = 'strong independent decisions';
    setText('result-title', 'The choices that changed things.');
    const progression = summary.completed && session.settings.adaptive
      ? 'Next session memory: ' + summary.nextN + '-back.'
      : summary.completed
        ? 'Automatic N adjustment is off.'
        : 'Ended early; memory distance unchanged.';
    const extras = [
      summary.recoveries ? `<strong>${summary.recoveries}</strong> best recover${summary.recoveries === 1 ? 'y' : 'ies'}` : '',
      summary.constraintsTotal ? `<strong>${summary.constraintsMet} / ${summary.constraintsTotal}</strong> reserve pulses held` : '',
      summary.stabilizesUsed ? `<strong>${summary.stabilizesUsed}</strong> echo anchor${summary.stabilizesUsed === 1 ? '' : 's'}` : '',
    ].filter(Boolean).join(' · ');
    $('result-details').innerHTML = '<p><strong>' + summary.hits + ' / ' + summary.total + '</strong> strong independent decisions · <strong>' + summary.goalsMet + ' / ' + summary.goals + '</strong> commitments reached · ' + summary.assisted + ' assisted · ' + summary.omissions + ' unanswered' + (extras ? ' · ' + extras : '') + '.</p><p>' + esc(progression) + '</p><p class="result-note">Scoring rewards any move preserving the best attainable future commitment and reserve constraint under disclosed possibilities. Session metrics measure performance inside this task, not general intelligence.</p>';

    const dims = summary.dimensions;
    const activeErrors = Object.entries(summary.diagnostics || {}).filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1]);
    const familyCells = Object.entries(summary.families || {})
      .filter(([, f]) => f.attempted > 0)
      .map(([k, f]) => `<div class="diag-cell"><strong>${esc(familyNames[k] || k)}</strong><span>${f.attemptedCorrect}/${f.attempted} unassisted (${Math.round(100 * f.attemptedCorrect / f.attempted)}%)</span></div>`)
      .join('');
    const errorCells = activeErrors.length
      ? activeErrors.slice(0, 4).map(([k, count]) => `<div class="diag-cell"><strong>${esc(diagnosticLabels[k] || k)}</strong><span>Observed on ${count} trial${count === 1 ? '' : 's'}</span></div>`).join('')
      : '<div class="diag-cell"><strong>Observed error patterns</strong><span>No recurring error bias detected this session.</span></div>';

    $('result-diagnostics').innerHTML =
      '<div class="diag-grid">'
      + `<div class="diag-cell"><strong>6-dimension settings</strong><span>${dims.temporalMemory}-back · Depth ${dims.relationalDepth} · Breadth ${dims.relationalBreadth} · Plan ${dims.planningHorizon} · Flex ${dims.strategicFlexibility} · Unc ${dims.uncertaintyManagement}</span></div>`
      + errorCells
      + familyCells
      + '</div>';
    setText('again-btn', 'Play again · ' + settings.n + '-back');
  }

  const reviewed = session.history.filter(record => !record.warmup);
  $('result-review').innerHTML = '<h3>Trial-by-trial review</h3>' + reviewed.map(record => {
    const chosen = record.action === null ? 'No response' : actionLabel(record.action);
    const alternatives = record.bestActions.map(actionLabel).join(' or ');
    const label = record.omission ? 'No response' : record.blocked ? 'Blocked at pulse' : record.assisted ? 'Assisted' : record.correct ? 'Strong choice' : 'Stronger continuation available';
    const worldLine = world => world.map((value, index) => names[index] + ' ' + quantity(value)).join(' · ');
    const diagTags = (record.diagnosis?.tags || []).filter(t => t !== 'omission' && t !== 'blocked').map(t => diagnosticLabels[t] || t);
    const diagLine = diagTags.length ? '<p><strong>Counterfactual evidence:</strong> ' + esc(diagTags.join('; ')) + '.</p>' : '';
    return '<details><summary><span>Trial ' + record.pulse + ' · ' + esc(label) + '</span><span class="eyebrow">' + esc(chosen) + '</span></summary>'
      + '<p><strong>Live sequence:</strong> ' + esc(describeCard(record.newCard)) + '</p>'
      + '<p><strong>Remembered echo:</strong> ' + esc(describeCard(record.card)) + ' ' + esc(describeModifier(record.modifier)) + '.</p>'
      + '<p><strong>Target:</strong> ' + esc(describeGoal(record.goal)) + ' after trial ' + (record.goalEnd + 1) + '.</p>'
      + '<p><strong>Your choice:</strong> ' + esc(chosen) + '. <strong>Best continuations:</strong> ' + esc(alternatives) + '.</p>'
      + diagLine
      + '<p><strong>Start:</strong> ' + worldLine(record.liveBefore) + '<br><strong>After live:</strong> ' + worldLine(record.liveAfter) + '<br><strong>After move &amp; echo:</strong> ' + worldLine(record.after) + '</p>'
      + '<ul>' + record.events.map(event => '<li>' + esc(event) + '</li>').join('') + '</ul>'
      + (record.reachableBefore === false ? '<p>Earlier moves had made this target unreachable; graded on the best remaining repair.</p>' : '')
      + '<div class="review-actions"><button class="quiet-button inspect-trigger" type="button" data-inspect="' + record.index + '">Inspect on board</button></div>'
      + '</details>';
  }).join('');

  $('result-review').querySelectorAll('.inspect-trigger').forEach(btn => {
    btn.addEventListener('click', () => openInspect(Number(btn.dataset.inspect), 'start'));
  });
}

function renderStats() {
  const rec = recommendPractice(results, settings, dimensions);
  const recent = [...results].reverse().slice(0, 20);
  let headerHtml = '';
  if (rec.sessionsAnalyzed > 0) {
    const focusLine = rec.focusFamily
      ? 'Next practice focus: <strong>' + esc(familyNames[rec.focusFamily] || rec.focusFamily) + '</strong> (' + rec.focusEvidence.correct + '/' + rec.focusEvidence.attempted + ' unassisted).'
      : 'No single relationship family currently below 80% with ≥ 6 attempts.';
    const patternLine = rec.primaryPattern
      ? '<br>Most frequent error evidence: <strong>' + esc(rec.primaryPattern.label) + '</strong> (' + rec.primaryPattern.count + '×) — ' + esc(rec.primaryPattern.advice)
      : '';
    headerHtml = '<div class="stats-summary">' + focusLine + patternLine + '</div>';
  }
  const rowsHtml = recent.length
    ? recent.map(result => '<article class="history-row"><span>'
      + esc(new Date(result.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))
      + ' · ' + result.n + '-back · Depth ' + (result.dimensions?.relationalDepth ?? result.level)
      + ' · ' + result.horizon + '-ahead<small>'
      + result.goalsMet + '/' + result.goals + ' targets · ' + result.omissions + ' unanswered'
      + (result.focus ? ' · focus: ' + esc(familyNames[result.focus] || result.focus) : '')
      + '</small></span><strong>' + result.accuracy + '%</strong></article>').join('')
    : '<p>Completed independent sessions will appear here.</p>';
  $('stats-content').innerHTML = headerHtml + rowsHtml + '<p class="result-note">Practice focus uses only unassisted explicit choices (never guided or assisted trials). All data stays in this browser.</p>';
}

function settingsToForm(value = settings, dims = dimensions) {
  for (const key of ['n', 'level', 'horizon', 'seconds', 'trials', 'volume']) $('set-' + key).value = String(value[key]);
  $('set-breadth').value = String(dims.relationalBreadth);
  $('set-flexibility').value = String(dims.strategicFlexibility);
  $('set-uncertainty').value = String(dims.uncertaintyManagement);
  for (const key of ['sound', 'motion', 'adaptive', 'practice']) $('set-' + key).checked = value[key];
  setText('set-volume-value', value.volume + '%');
}

function openDialog(id) {
  syncClock();
  if (session?.phase === 'running') pauseSession(session);
  persist();
  previousFocus = document.activeElement;
  activeDialog = id;
  if (id === 'settings-dialog') settingsToForm();
  if (id === 'stats-dialog') renderStats();
  render();
  $(id).showModal();
}

function closeDialog(id) {
  if ($(id).open) $(id).close();
  activeDialog = null;
  lastTime = performance.now();
  render();
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
}

function buildHelp() {
  $('help-content').innerHTML = `
    <p class="help-intro"><strong>Observe the evolving relationships. Remember their temporal order. Intervene to shape the future.</strong> Every trial is one continuous response window combining past, present, and future.</p>
    <h3>Reading the living object</h3>
    <div class="glyph-grid">
      <div class="glyph-item"><svg viewBox="0 0 36 24" aria-hidden="true"><path d="M2 12 Q18 4 34 12 Q18 20 2 12 Z" fill="rgba(180,138,69,.32)" stroke="#b48a45" stroke-width="1.4"/><path d="M16 9 L22 12 L16 15" fill="none" stroke="#1c1915" stroke-width="1.6"/></svg><div><strong>Ribbon &amp; arrows</strong><small>Width = influence strength; moving arrows = live flow.</small></div></div>
      <div class="glyph-item"><svg viewBox="0 0 36 24" aria-hidden="true"><line x1="2" y1="12" x2="34" y2="12" stroke="#8585ac" stroke-width="2"/><circle cx="18" cy="12" r="7" fill="none" stroke="#9a7538" stroke-width="1.4" stroke-dasharray="3 2"/></svg><div><strong>Reversal</strong><small>Channel narrows through zero and reverses direction.</small></div></div>
      <div class="glyph-item"><svg viewBox="0 0 36 24" aria-hidden="true"><line x1="2" y1="12" x2="34" y2="12" stroke="#568c6d" stroke-width="3"/><line x1="18" y1="4" x2="18" y2="20" stroke="#1c1915" stroke-width="2"/><path d="M18 7 L23 12 L18 17 L13 12 Z" fill="#fcfaf4" stroke="#1c1915" stroke-width="1.4"/></svg><div><strong>Gate (open %)</strong><small>Opens smoothly as its controller reservoir rises.</small></div></div>
      <div class="glyph-item"><svg viewBox="0 0 36 24" aria-hidden="true"><line x1="2" y1="12" x2="34" y2="12" stroke="#4c869c" stroke-width="3"/><line x1="15" y1="4" x2="15" y2="20" stroke="#9e3546" stroke-width="2.2"/><line x1="21" y1="4" x2="21" y2="20" stroke="#9e3546" stroke-width="2.2"/></svg><div><strong>Inhibitor (⊘)</strong><small>Clamps shut as its controller reservoir rises.</small></div></div>
      <div class="glyph-item"><svg viewBox="0 0 36 24" aria-hidden="true"><line x1="2" y1="12" x2="34" y2="12" stroke="#b48a45" stroke-width="2.5"/><path d="M18 5 L25 12 L18 19 L11 12 Z" fill="#fcfaf4" stroke="#9a7538" stroke-width="1.6"/><circle cx="18" cy="12" r="9" fill="none" stroke="#9a7538" stroke-width="1.4" stroke-dasharray="2 2.5"/></svg><div><strong>Switch &amp; Meta-rule</strong><small>Switch flips polarity (⇄); dotted gold ring (inv / ovr) changes another rule.</small></div></div>
      <div class="glyph-item"><svg viewBox="0 0 36 24" aria-hidden="true"><path d="M4 18 Q18 2 32 18" fill="none" stroke="#b07d24" stroke-width="2.4" stroke-dasharray="5 3"/><path d="M30 14 L34 19 L27 19 Z" fill="#b07d24"/></svg><div><strong>Send (A/F/J/L) &amp; Anchor (E)</strong><small>Gold arc sends up to 1.0 unit; Anchor dampens a harsh echo (1-trial cooldown).</small></div></div>
      <div class="glyph-item"><svg viewBox="0 0 36 24" aria-hidden="true"><line x1="4" y1="6" x2="18" y2="12" stroke="#72685b" stroke-width="1.6" stroke-dasharray="3 2"/><line x1="32" y1="6" x2="18" y2="12" stroke="#9a7538" stroke-width="2" stroke-dasharray="2 2"/><circle cx="18" cy="12" r="4" fill="#fcfaf4" stroke="#9a7538" stroke-width="1.5"/></svg><div><strong>Migration &amp; Morph</strong><small>Control authority can migrate (A→B) or morph between opening and inhibiting mid-trial.</small></div></div>
      <div class="glyph-item"><svg viewBox="0 0 36 24" aria-hidden="true"><circle cx="18" cy="12" r="9" fill="none" stroke="#8585ac" stroke-width="1.5"/><line x1="10" y1="15" x2="26" y2="15" stroke="#b32642" stroke-width="2.4"/><line x1="10" y1="8" x2="26" y2="8" stroke="#72685b" stroke-width="1.4" stroke-dasharray="2 2"/></svg><div><strong>Reserve &amp; Next Target</strong><small>Red line marks an ongoing reserve floor; dotted band previews the approaching commitment.</small></div></div>
    </div>
    <h3>One continuous trial</h3>
    <p>Four reservoirs share six conserved units of charge (0 to 4 each), displaying their live functional role (Controller, Acquiring, Reserve, Receiver, Relay, Source, Sink). Tap a reservoir (or press <strong>A, F, J, L</strong>) to queue a clockwise send of up to 1 unit: <strong>Sun → Moon → Leaf → Wave → Sun</strong>. Press <strong>Space</strong> to Hold, or <strong>E</strong> to Anchor (dampening the returning echo and neutralizing reverse/double surges, with a 1-trial cooldown).</p>
    <p>At the end of the trial, your chosen move commits once, and the <strong>complete evolving pattern from N trials ago</strong> returns as an echo—traced live across the board as the next trial immediately opens. Right-click or <strong>Shift+click</strong> any reservoir to pin a personal focus bookmark.</p>
    <div class="worked-plan"><p><strong>Why overlapping plans matter:</strong> Commitments overlap—the next target is disclosed before the current one settles and becomes binding without adapting around poor preparation. Keeping an ongoing reserve healthy while preparing the next target often beats a narrow greedy move.</p></div>
    <h3>Planning ahead</h3>
    <p>Targets persist across 2–4 trials, shown as hatched bands on the target reservoir(s). Press <strong>Look ahead (R)</strong> to inspect disclosed future alternatives without pausing. If you want to practice first, try a short guided stream—guided and assisted trials never affect your independent score or adaptive N.</p>
    <h3>Shortcuts</h3>
    <p><strong>A / F / J / L</strong> or <strong>1–4</strong>: select send · <strong>Space</strong>: Hold · <strong>E</strong>: Anchor · <strong>Shift+Click</strong>: pin focus · <strong>Backspace</strong>: clear · <strong>R</strong>: Look ahead · <strong>P / Esc</strong>: pause · <strong>?</strong>: Help.</p>
    <button id="help-guide-btn" class="primary-button" type="button">Try a guided stream</button>`;
  $('help-guide-btn').addEventListener('click', () => { closeDialog('help-dialog'); startGuide(); });
}

// Event Wiring (zero dead references to deleted welcome overlay!)
$('again-btn').addEventListener('click', playAgain);
$('primary-btn').addEventListener('click', togglePause);
$('resume-btn').addEventListener('click', togglePause);
$('end-btn').addEventListener('click', endCurrent);
$('hold-btn').addEventListener('click', () => selectAction(HOLD));
$('stabilize-btn')?.addEventListener('click', () => selectAction(STABILIZE));
for (let action = 0; action < 4; action++) $('action-' + action).addEventListener('click', () => selectAction(action));

$('reveal-btn').addEventListener('click', () => {
  if (syncClock() || activeDialog) return;
  if (revealMemory(session)) {
    render();
    persist();
    show('forecast-panel', true);
    $('forecast-toggle')?.setAttribute('aria-expanded', 'true');
    announce('Remembered sequence revealed. This trial is marked assisted.');
  }
});

function toggleForecast(forceState = null) {
  const panel = $('forecast-panel');
  if (!panel) return;
  const open = forceState === null ? panel.hidden : Boolean(forceState);
  show('forecast-panel', open);
  $('forecast-toggle')?.setAttribute('aria-expanded', String(open));
}
$('forecast-toggle')?.addEventListener('click', () => toggleForecast());
$('forecast-close')?.addEventListener('click', () => toggleForecast(false));

for (const stage of ['start', 'early', 'late', 'move', 'after']) {
  $('inspect-' + stage)?.addEventListener('click', () => inspectState && openInspect(inspectState.record.index, stage));
}
$('inspect-exit')?.addEventListener('click', exitInspect);

for (const [button, id] of [['settings-btn', 'settings-dialog'], ['result-settings-btn', 'settings-dialog'], ['help-btn', 'help-dialog'], ['stats-btn', 'stats-dialog']]) {
  $(button).addEventListener('click', () => openDialog(id));
}
for (const [button, id] of [['settings-cancel', 'settings-dialog'], ['help-close', 'help-dialog'], ['stats-close', 'stats-dialog']]) {
  $(button).addEventListener('click', () => closeDialog(id));
}
for (const id of ['settings-dialog', 'help-dialog', 'stats-dialog']) {
  $(id).addEventListener('cancel', event => { event.preventDefault(); closeDialog(id); });
}

$('settings-guide').addEventListener('click', () => { closeDialog('settings-dialog'); startGuide(); });
$('settings-default').addEventListener('click', () => settingsToForm(DEFAULT_SETTINGS, normalizeDimensions(null, DEFAULT_SETTINGS)));
$('set-level').addEventListener('change', () => {
  // Convenience sync when user changes overall relational depth, while keeping breadth/flexibility editable
  const lvl = Number($('set-level').value);
  $('set-breadth').value = String(lvl);
  $('set-flexibility').value = String(lvl >= 3 ? 2 : 1);
});
$('set-volume').addEventListener('input', () => setText('set-volume-value', $('set-volume').value + '%'));
$('settings-save').addEventListener('click', () => {
  const next = {};
  for (const key of ['n', 'level', 'horizon', 'seconds', 'trials', 'volume']) next[key] = Number($('set-' + key).value);
  for (const key of ['sound', 'motion', 'adaptive', 'practice']) next[key] = $('set-' + key).checked;
  settings = normalizeSettings(next);
  dimensions = normalizeDimensions({
    temporalMemory: settings.n,
    relationalDepth: settings.level,
    relationalBreadth: Number($('set-breadth').value),
    planningHorizon: settings.horizon,
    strategicFlexibility: Number($('set-flexibility').value),
    uncertaintyManagement: Number($('set-uncertainty').value),
  }, settings);
  idlePreview.card = cardAt(idlePreview.seed, idlePreview.index, Math.max(3, settings.level));
  closeDialog('settings-dialog');
  startSession();
});

$('theme-btn').addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  save(KEYS.theme, theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#11131a' : '#f8f5ee');
  $('theme-btn').setAttribute('aria-label', theme === 'dark' ? 'Use light theme' : 'Use dark theme');
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || activeDialog || event.target.closest('input,select,textarea,[contenteditable="true"]')) return;
  const key = event.key.toLowerCase();
  if (key === '?' || (event.key === '/' && event.shiftKey)) { event.preventDefault(); openDialog('help-dialog'); return; }
  if (key === 'escape' && inspectState) { event.preventDefault(); exitInspect(); return; }
  if (key === 'escape' && $('forecast-panel') && !$('forecast-panel').hidden) { event.preventDefault(); toggleForecast(false); return; }
  if (key === 'r' && session?.phase === 'running' && !session.paused) { event.preventDefault(); toggleForecast(); return; }
  if (key === 'enter' && event.target.closest('button,a,summary')) return;
  const keyMap = { a: 0, f: 1, j: 2, l: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
  if (Object.hasOwn(keyMap, key)) { event.preventDefault(); selectAction(keyMap[key]); }
  else if (key === ' ' && session?.phase === 'running' && !session.paused) { event.preventDefault(); selectAction(HOLD); }
  else if (key === 'e' && session?.phase === 'running' && !session.paused && session.allowStabilize) { event.preventDefault(); selectAction(STABILIZE); }
  else if (key === 'p' || key === 'escape') { event.preventDefault(); togglePause(); }
  else if (key === 'enter') { event.preventDefault(); togglePause(); }
  else if (key === 'backspace') {
    event.preventDefault();
    if (!syncClock() && clearAction(session)) { renderSelection(); renderScene(); persist(); }
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && session?.phase === 'running') { syncClock(); pauseSession(session); render(); persist(); }
  lastTime = performance.now();
});
window.addEventListener('pagehide', () => {
  if (session?.phase === 'running') pauseSession(session);
  persist();
});

function frame(now) {
  const dt = Math.min(80, Math.max(0, now - lastTime));
  if (session) {
    syncClock(now);
    renderTimer();
    updateLiveView(now);
  } else {
    lastTime = now;
    stepIdlePreview(dt);
  }
  scene.frame(now);
  if (feedbackUntil && now > feedbackUntil) resetFeedback();
  if (session?.phase === 'running' && !session.paused && !session.guided && now - lastSave > 1500) persist();
  requestAnimationFrame(frame);
}

const initialTheme = read(KEYS.theme, 'light') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = initialTheme;
const metaTheme = document.querySelector('meta[name="theme-color"]');
if (metaTheme) metaTheme.setAttribute('content', initialTheme === 'dark' ? '#11131a' : '#f8f5ee');
$('theme-btn').setAttribute('aria-label', initialTheme === 'dark' ? 'Use light theme' : 'Use dark theme');
buildHelp();
if (session?.phase === 'results') recordCompletion();
render();
requestAnimationFrame(frame);

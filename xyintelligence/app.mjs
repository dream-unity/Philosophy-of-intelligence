import {
  HOLD, STABILIZE, FIELD_STEPS,
  cardAt, initialWorld, advanceField, sampleField, stepWorld,
  describeCard, describeModifier, describeGoal, describeConstraint,
  describeForecast, describeForecastDetails, actionLabel, legalAction,
} from './engine.mjs?v=field5';
import {
  DEFAULT_SETTINGS, normalizeSettings, normalizeDimensions,
  createSession, currentTrial, chooseAction, clearAction, revealMemory,
  tick, pauseSession, resumeSession, endSession, summarize, serializeSession, restoreSession,
  explainContrast,
} from './session.mjs?v=field5';
import {
  TIERS, DEFAULT_TIER_ID, LOCUS_IDENTITIES,
  getTier, tierToSettings, tierToDimensions, tierToManifoldPrefs,
  evaluateTierProgression,
} from './curriculum.mjs?v=manifold3';
import { ANIMATION_CATALOG_SIZE } from './animations.mjs?v=manifold3';
import { FlowScene } from './scene.mjs?v=manifold3';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const setText = (id, value) => {
  const el = $(id);
  if (el && el.textContent !== String(value)) el.textContent = value;
};
const show = (id, visible) => {
  const el = $(id);
  if (el) el.hidden = !visible;
};

/**
 * Translates internal engine node labels into Xytelligence's abstract harmonic
 * locus identities so legacy node words never appear in the interface.
 */
const LOCUS_MAP = [
  [/\bSun\b/g, LOCUS_IDENTITIES[0].shortName],
  [/\bMoon\b/g, LOCUS_IDENTITIES[1].shortName],
  [/\bLeaf\b/g, LOCUS_IDENTITIES[2].shortName],
  [/\bWave\b/g, LOCUS_IDENTITIES[3].shortName],
];
function presentLoci(text) {
  let out = String(text ?? '');
  for (const [pattern, replacement] of LOCUS_MAP) out = out.replace(pattern, replacement);
  return out;
}

const KEYS = {
  tier: 'poi.xytelligence.tier.v7',
  prefs: 'poi.xytelligence.settings.v7',
  dims: 'poi.xytelligence.dimensions.v7',
  manifold: 'poi.xytelligence.manifold.v7',
  guided: 'poi.xytelligence.guided.v7',
  save: 'poi.xytelligence.session.v7',
  stats: 'poi.xytelligence.results.v7',
  theme: 'poi.xytelligence.theme.v7',
};

const DIAGNOSTIC_LABELS = {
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

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    show('storage-note', true);
    setText('storage-note', 'Play continues, though browser storage is unavailable.');
  }
}
function announce(msg) {
  setText('announcement', presentLoci(msg));
}

// Persistent state initialization
let activeTierId = getTier(readStore(KEYS.tier, DEFAULT_TIER_ID)).id;
let settings = normalizeSettings(readStore(KEYS.prefs, tierToSettings(activeTierId, DEFAULT_SETTINGS)));
let dimensions = normalizeDimensions(readStore(KEYS.dims, tierToDimensions(activeTierId)), settings);
let manifoldPrefs = readStore(KEYS.manifold, tierToManifoldPrefs(activeTierId));
let guidedMode = Boolean(readStore(KEYS.guided, false));
let resultsHistory = readStore(KEYS.stats, []);
if (!Array.isArray(resultsHistory)) resultsHistory = [];
resultsHistory = resultsHistory.filter(r => r && Number.isFinite(r.accuracy)).slice(-50);

let session = null;
try {
  session = restoreSession(localStorage.getItem(KEYS.save));
  if (session?.dimensions) dimensions = normalizeDimensions(session.dimensions, session.settings);
} catch {
  session = null;
}

let activeModal = null;
let drawerOpen = false;
let inspectState = null; // { record, stage: 'start'|'early'|'late'|'afterMove'|'afterEcho' }
let feedbackText = '';
let feedbackKind = '';
let feedbackUntil = 0;
let lastFrameMs = performance.now();
let lastSaveMs = lastFrameMs;
let audioCtx = null;

// Calm idle living 3D relational sculpture matching the currently selected tier!
const idleWorld = {
  seed: 72819,
  index: 0,
  world: initialWorld(72819),
  card: cardAt(72819, 0, settings.level),
  elapsedMs: 0,
  durationMs: 15000,
};

const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// Instantiate N-tropy-grade 3D WebGL Morphing Relational Sanctuary
const scene = new FlowScene(
  $('scene-mount'),
  action => handleActionSelect(action),
  pinned => {
    if (pinned !== null) announce(`Pinned ${LOCUS_IDENTITIES[pinned].shortName} as plan bookmark.`);
    else announce('Plan bookmark cleared.');
  },
  metrics => {
    setText('form-name', metrics.formLabel);
    const tier = getTier(activeTierId);
    const couplingPct = Math.round(tier.manifold.coupling * 100);
    setText(
      'form-sub',
      `${ANIMATION_CATALOG_SIZE} kinetic worlds · ${couplingPct > 0 ? `${couplingPct}% manifold coupling` : 'Free crystal drift'}`
    );
  },
);

function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  scene.setTheme(next);
  writeStore(KEYS.theme, next);
}

function syncManifoldConfig() {
  scene.configureManifold({
    morphSpeed: manifoldPrefs.morphSpeed,
    rotationSpeed: manifoldPrefs.rotationSpeed,
    rotationChaos: manifoldPrefs.rotationChaos,
    morphFx: manifoldPrefs.morphFx,
    motionEnabled: settings.motion && !reducedMotion,
  });
}

function playTone(freq = 440, duration = 0.09, type = 'sine', gainPeak = 0.06) {
  if (!settings.sound || settings.volume <= 0) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audioCtx) audioCtx = new Audio();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const vol = gainPeak * (settings.volume / 100);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {}
}

function persistState() {
  writeStore(KEYS.tier, activeTierId);
  writeStore(KEYS.prefs, settings);
  writeStore(KEYS.dims, dimensions);
  writeStore(KEYS.manifold, manifoldPrefs);
  writeStore(KEYS.guided, guidedMode);
  if (session && session.phase !== 'results') {
    try {
      localStorage.setItem(KEYS.save, serializeSession(session));
    } catch {}
  } else {
    try {
      localStorage.removeItem(KEYS.save);
    } catch {}
  }
  lastSaveMs = performance.now();
}

function setFeedback(text, kind = '', ms = 4200) {
  feedbackText = presentLoci(text);
  feedbackKind = kind;
  feedbackUntil = performance.now() + ms;
  const el = $('feedback-note');
  if (!el) return;
  el.hidden = !feedbackText;
  el.textContent = feedbackText;
  el.className = `xy-feedback-note${kind === 'hit' ? ' is-hit' : kind === 'miss' ? ' is-miss' : ''}`;
}

function clearFeedback() {
  feedbackText = '';
  feedbackKind = '';
  feedbackUntil = 0;
  show('feedback-note', false);
}

/* ==========================================================================
   Tier & Configuration Drawer Sync
   ========================================================================== */

function buildTierDots() {
  const host = $('tier-dots');
  if (!host) return;
  host.innerHTML = '';
  for (const tier of TIERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'xy-tier-dot';
    btn.textContent = String(tier.id);
    btn.title = `Tier ${tier.roman} · ${tier.name}`;
    btn.dataset.tier = String(tier.id);
    btn.addEventListener('click', () => selectTier(tier.id));
    host.appendChild(btn);
  }
}

function selectTier(id) {
  const tier = getTier(id);
  activeTierId = tier.id;
  settings = normalizeSettings(tierToSettings(tier.id, settings));
  dimensions = normalizeDimensions(tierToDimensions(tier.id), settings);
  manifoldPrefs = tierToManifoldPrefs(tier.id, manifoldPrefs);
  idleWorld.card = cardAt(idleWorld.seed, idleWorld.index, settings.level);
  syncManifoldConfig();
  syncDrawerInputs();
  syncUI();
  persistState();
  announce(`Selected Tier ${tier.id} · ${tier.name}.`);
}

function syncDrawerInputs() {
  const tier = getTier(activeTierId);
  setText('drawer-tier-mark', `Tier ${tier.roman}`);
  setText('tier-readout', `Tier ${tier.id} · ${tier.name}`);
  setText('tier-desc', tier.subtitle);
  document.querySelectorAll('.xy-tier-dot').forEach(btn => {
    btn.classList.toggle('is-active', Number(btn.dataset.tier) === tier.id);
  });

  const bindVal = (id, val, labelId, text) => {
    const el = $(id);
    if (el) el.value = String(val);
    if (labelId) setText(labelId, text);
  };
  bindVal('set-morph-speed', manifoldPrefs.morphSpeed, 'val-morph-speed', `${manifoldPrefs.morphSpeed}%`);
  bindVal('set-rot-speed', manifoldPrefs.rotationSpeed, 'val-rot-speed', `${manifoldPrefs.rotationSpeed}%`);
  bindVal('set-rot-chaos', manifoldPrefs.rotationChaos, 'val-rot-chaos', `${manifoldPrefs.rotationChaos}%`);
  if ($('set-morph-fx')) $('set-morph-fx').value = manifoldPrefs.morphFx;

  bindVal('set-n', dimensions.temporalMemory, 'val-n', String(dimensions.temporalMemory));
  bindVal('set-horizon', dimensions.planningHorizon, 'val-horizon', String(dimensions.planningHorizon));
  bindVal('set-breadth', dimensions.relationalBreadth, 'val-breadth', String(dimensions.relationalBreadth));
  bindVal('set-depth', dimensions.relationalDepth, 'val-depth', String(dimensions.relationalDepth));
  bindVal('set-flexibility', dimensions.strategicFlexibility, 'val-flexibility', String(dimensions.strategicFlexibility));
  bindVal('set-uncertainty', dimensions.uncertaintyManagement, 'val-uncertainty', String(dimensions.uncertaintyManagement));

  bindVal('set-seconds', settings.seconds, 'val-seconds', `${settings.seconds.toFixed(1)}s`);
  bindVal('set-trials', settings.trials, 'val-trials', String(settings.trials));

  if ($('set-guided')) $('set-guided').checked = guidedMode;
  if ($('set-adaptive')) $('set-adaptive').checked = settings.adaptive;
  if ($('set-sound')) $('set-sound').checked = settings.sound;
  if ($('set-motion')) $('set-motion').checked = settings.motion;
  show('end-session-btn', Boolean(session && session.phase !== 'results'));
}

function syncHeaderStatus() {
  const tier = getTier(activeTierId);
  const curSettings = session ? session.settings : settings;
  setText('status-n', `N = ${curSettings.n}`);
  setText('status-tier', `Tier ${tier.id} · ${tier.name}`);
  setText('status-horizon', `${curSettings.horizon} ahead`);
}

function toggleDrawer(force) {
  drawerOpen = force === undefined ? !drawerOpen : Boolean(force);
  show('settings-drawer', drawerOpen);
  $('drawer-toggle')?.setAttribute('aria-expanded', String(drawerOpen));
  if (drawerOpen) {
    if (session && session.phase === 'running') {
      pauseSession(session);
      syncUI();
    }
    syncDrawerInputs();
  }
}

/* ==========================================================================
   Session Lifecycle & Actions
   ========================================================================== */

function startFreshStream() {
  closeModals();
  toggleDrawer(false);
  inspectState = null;
  clearFeedback();

  const tier = getTier(activeTierId);
  const seed = ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0) || 1;
  // Enforce ALL THREE pillars (Relational Reasoning + Overlapping Planning + Reserve & Anchor Strategy) on EVERY tier!
  session = createSession(settings, seed, {
    dimensions,
    guided: guidedMode,
    allowStabilize: true,
    overlapping: true,
    constraints: true,
    strictObjective: true,
  });
  playTone(528, 0.12, 'triangle', 0.06);
  persistState();
  syncUI();
  announce(`Started Tier ${tier.roman} · ${tier.name} stream.`);
}

function handlePlayPause() {
  if (!session || session.phase === 'results') {
    startFreshStream();
    return;
  }
  if (session.phase === 'running') {
    pauseSession(session);
    playTone(330, 0.08, 'sine', 0.045);
    syncUI();
    persistState();
    announce('Stream paused.');
  } else if (session.phase === 'paused') {
    inspectState = null;
    resumeSession(session);
    playTone(495, 0.09, 'triangle', 0.05);
    syncUI();
    persistState();
    announce('Stream resumed.');
  }
}

function handleActionSelect(action) {
  if (!session || session.phase !== 'running') return;
  const trial = currentTrial(session);
  if (!trial || trial.warmup) {
    setFeedback('Warm-up pulse: observe & remember the evolving relational field.', '', 2400);
    return;
  }
  if (session.selected === action) {
    clearAction(session);
    playTone(280, 0.06, 'sine', 0.035);
  } else {
    const ok = chooseAction(session, action);
    if (!ok) {
      playTone(190, 0.11, 'sawtooth', 0.04);
      setFeedback(
        action === STABILIZE
          ? 'Anchor is on cooldown for this pulse.'
          : 'That locus intervention is blocked at its boundary.',
        'miss',
        2800
      );
      return;
    }
    const toneMap = { 0: 440, 1: 494, 2: 554, 3: 622, [-1]: 370, [STABILIZE]: 698 };
    playTone(toneMap[action] || 440, 0.085, 'triangle', 0.055);
  }
  syncUI();
}

function handleTrialSettled(record) {
  if (!record) return;
  if (record.warmup) {
    setFeedback(`Pulse ${record.pulse} encoded. Watch how the relational field evolves.`, '', 3000);
    return;
  }
  if (record.outcome === 'omission') {
    playTone(210, 0.14, 'sawtooth', 0.04);
    setFeedback('No response recorded before the echo. Use Hold (Space) to wait deliberately.', 'miss', 4200);
  } else if (record.optimal) {
    playTone(660, 0.1, 'triangle', 0.06);
    const bonus = record.goalChecked && record.goalMet ? ' Commitment satisfied!' : '';
    setFeedback(`Optimal strategic move (${actionLabel(record.chosen)}).${bonus}`, 'hit', 3600);
  } else {
    playTone(240, 0.13, 'sawtooth', 0.045);
    const diag = record.diagnostics?.[0] ? ` · ${DIAGNOSTIC_LABELS[record.diagnostics[0]] || record.diagnostics[0]}` : '';
    const best = record.bestActions?.length ? actionLabel(record.bestActions[0]) : 'Hold';
    setFeedback(`Suboptimal (${actionLabel(record.chosen)}). Best preserved line: ${best}${diag}.`, 'miss', 4800);
  }
}

function handleSessionComplete() {
  const sum = summarize(session);
  const prog = evaluateTierProgression(activeTierId, sum);
  resultsHistory.push({
    seed: session.seed,
    date: Date.now(),
    tierId: activeTierId,
    n: session.settings.n,
    horizon: session.settings.horizon,
    accuracy: sum.accuracy,
    independentAccuracy: sum.independentAccuracy,
    goalsMet: sum.goalsMet,
    goalCycles: sum.goalCycles,
    scored: sum.scored,
    diagnostics: sum.diagnostics,
  });
  resultsHistory = resultsHistory.slice(-50);
  writeStore(KEYS.stats, resultsHistory);

  if (settings.adaptive && prog.direction !== 'stay') {
    activeTierId = prog.nextTier.id;
    settings = normalizeSettings(tierToSettings(activeTierId, settings));
    dimensions = normalizeDimensions(tierToDimensions(activeTierId), settings);
    manifoldPrefs = tierToManifoldPrefs(activeTierId, manifoldPrefs);
    syncManifoldConfig();
  }
  persistState();
  openResultsModal(sum, prog);
}

/* ==========================================================================
   Board Inspection (5-Stage Faithful Replay)
   ========================================================================== */

function enterInspect(record, stage = 'afterEcho') {
  if (!record) return;
  if (session && session.phase === 'running') pauseSession(session);
  inspectState = { record, stage };
  closeModals();
  syncUI();
}

function buildInspectSnapshot() {
  if (!inspectState?.record) return null;
  const r = inspectState.record;
  const stage = inspectState.stage;
  const liveCard = r.newCard;
  const echoCard = r.activeCard;

  let world = r.liveBefore;
  let sample = sampleField(world, liveCard, 0);
  if (stage === 'early') {
    const res = advanceField(r.liveBefore, liveCard, 0, Math.round(FIELD_STEPS * 0.26));
    world = res.world;
    sample = sampleField(world, liveCard, 0.26);
  } else if (stage === 'late') {
    const res = advanceField(r.liveBefore, liveCard, 0, Math.round(FIELD_STEPS * 0.74));
    world = res.world;
    sample = sampleField(world, liveCard, 0.74);
  } else if (stage === 'afterMove') {
    const moveRes = stepWorld(r.liveAfter, r.chosen ?? HOLD, echoCard, r.modifier, { canStabilize: true });
    world = moveRes.afterIntervention;
    sample = echoCard ? sampleField(world, echoCard, 0, r.modifier) : sampleField(world, liveCard, 1);
  } else if (stage === 'afterEcho') {
    world = r.after;
    sample = echoCard ? sampleField(world, echoCard, 1, r.modifier) : sampleField(world, liveCard, 1);
  }

  return {
    seed: session?.seed ?? 72819,
    trialIndex: r.index,
    world,
    sample,
    goal: r.goal,
    nextGoal: null,
    selected: r.chosen,
    interactive: false,
    frozen: true,
    operatorWorlds: getTier(activeTierId).manifold.operatorWorlds,
  };
}

/* ==========================================================================
   Modals (Look Ahead, Memory Help, Guide, Diagnostics, Results)
   ========================================================================== */

function openModal(id) {
  closeModals();
  activeModal = id;
  show('modal-backdrop', true);
  show(id, true);
}

function closeModals() {
  activeModal = null;
  show('modal-backdrop', false);
  for (const id of ['forecast-modal', 'memory-modal', 'guide-modal', 'stats-modal', 'results-modal']) {
    show(id, false);
  }
}

function openForecastModal() {
  const body = $('forecast-body');
  if (!body) return;
  if (!session || session.phase === 'results') {
    body.innerHTML = `<p>Press <strong>Play</strong> to begin a relational stream. Look Ahead reveals the upcoming pulse window, possible interior orders, and returning echo modifiers across your planning horizon.</p>`;
    openModal('forecast-modal');
    return;
  }
  const trial = currentTrial(session);
  const forecast = trial.forecast || [];
  if (!forecast.length) {
    body.innerHTML = `<p>Warm-up pulse ${trial.pulse} of ${session.settings.n}. Observe how the six conduits evolve continuously across 26% and 74% — this field returns at pulse ${trial.pulse + session.settings.n}.</p>`;
    openModal('forecast-modal');
    return;
  }

  const cardsHtml = forecast.map((slot, idx) => {
    const mod = describeModifier(slot.modifier);
    const echoText = slot.known
      ? presentLoci(describeCard(slot.cards[0]))
      : presentLoci(describeForecast(slot.cards));
    const details = describeForecastDetails(slot.cards, { ordered: slot.known })
      .map(d => `<div><strong>${esc(d.label)}:</strong> ${esc(presentLoci(d.text))}</div>`)
      .join('');
    return `
      <div class="xy-detail-card">
        <h3>Step +${idx + 1} · Pulse ${slot.pulse} (Echo from T${slot.sourceIndex + 1} · ${esc(mod)})</h3>
        <div>${esc(echoText)}</div>
        ${details}
      </div>
    `;
  }).join('');

  body.innerHTML = cardsHtml;
  openModal('forecast-modal');
}

function openMemoryModal() {
  const body = $('memory-body');
  if (!body || !session || session.phase === 'results') return;
  const trial = currentTrial(session);
  if (!trial || trial.warmup || !trial.activeCard) return;
  if (session.phase === 'running') revealMemory(session);
  const details = describeForecastDetails([trial.activeCard], { ordered: true })
    .map(d => `<div><strong>${esc(d.label)}:</strong> ${esc(presentLoci(d.text))}</div>`)
    .join('');
  body.innerHTML = `
    <div class="xy-detail-card">
      <h3>Remembered Echo from Pulse T${trial.sourceIndex + 1} (${esc(describeModifier(trial.modifier))})</h3>
      <p>${esc(presentLoci(describeCard(trial.activeCard)))}</p>
      ${details}
    </div>
    <p><em>Assisted responses are tracked separately from independent working-memory accuracy.</em></p>
  `;
  openModal('memory-modal');
  syncUI();
}

function openStatsModal() {
  const body = $('stats-body');
  if (!body) return;
  if (!resultsHistory.length) {
    body.innerHTML = `<p>Complete your first stream to inspect multi-session relational accuracy, commitment success rates, and counterfactual error diagnostics.</p>`;
    openModal('stats-modal');
    return;
  }
  const latest = resultsHistory.at(-1);
  const avgAcc = Math.round(resultsHistory.reduce((s, r) => s + r.accuracy, 0) / resultsHistory.length);
  const diagTotals = {};
  for (const r of resultsHistory) {
    for (const [k, v] of Object.entries(r.diagnostics || {})) {
      diagTotals[k] = (diagTotals[k] || 0) + v;
    }
  }
  const topDiags = Object.entries(diagTotals)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  body.innerHTML = `
    <div class="xy-stat-grid">
      <div class="xy-stat-tile"><span class="xy-kicker">Streams</span><span class="xy-stat-num">${resultsHistory.length}</span></div>
      <div class="xy-stat-tile"><span class="xy-kicker">Mean Accuracy</span><span class="xy-stat-num">${avgAcc}%</span></div>
      <div class="xy-stat-tile"><span class="xy-kicker">Latest Tier</span><span class="xy-stat-num">${getTier(latest.tierId || activeTierId).roman}</span></div>
    </div>
    <div class="xy-detail-card">
      <h3>Counterfactual Error Profile</h3>
      ${topDiags.length
        ? topDiags.map(([k, v]) => `<div><strong>${esc(DIAGNOSTIC_LABELS[k] || k)}:</strong> ${v}</div>`).join('')
        : '<div>No recurring error patterns recorded yet.</div>'}
    </div>
  `;
  openModal('stats-modal');
}

function openResultsModal(sum, prog) {
  const body = $('results-body');
  if (!body) return;
  const topDiags = Object.entries(sum.diagnostics || {})
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  body.innerHTML = `
    <div class="xy-stat-grid">
      <div class="xy-stat-tile"><span class="xy-kicker">Optimal Rate</span><span class="xy-stat-num">${sum.accuracy}%</span></div>
      <div class="xy-stat-tile"><span class="xy-kicker">Independent</span><span class="xy-stat-num">${sum.independentAccuracy}%</span></div>
      <div class="xy-stat-tile"><span class="xy-kicker">Commitments</span><span class="xy-stat-num">${sum.goalsMet}/${sum.goalCycles}</span></div>
    </div>
    <div class="xy-detail-card">
      <h3>Tier Progression · Tier ${esc(prog.nextTier.roman)} (${esc(prog.nextTier.name)})</h3>
      <div>${esc(prog.reason)}</div>
    </div>
    <div class="xy-detail-card">
      <h3>Diagnostic Breakdown</h3>
      ${topDiags.length
        ? topDiags.map(([k, v]) => `<div><strong>${esc(DIAGNOSTIC_LABELS[k] || k)}:</strong> ${v}</div>`).join('')
        : '<div>Zero counterfactual planning errors on this stream.</div>'}
    </div>
  `;
  openModal('results-modal');
}

/* ==========================================================================
   Main UI Sync & Continuous Frame Loop
   ========================================================================== */

function syncUI() {
  syncHeaderStatus();
  const bodyState = session?.phase === 'running' ? 'playing' : session?.phase === 'paused' ? 'paused' : 'ready';
  document.body.dataset.state = bodyState;

  setText('play-btn', bodyState === 'playing' ? 'Pause' : bodyState === 'paused' ? 'Resume' : 'Play');

  if (!session || session.phase === 'results') {
    const tier = getTier(activeTierId);
    setText('trial-badge', `READY · TIER ${tier.id}`);
    setText('return-hint', 'Drag crystal to orbit');
    $('stream-strip').innerHTML = `<span class="xy-pulse-chip is-current">Tier ${tier.id} · ${tier.name}</span>`;
    setText('echo-kicker', 'RELATIONAL MANIFOLD');
    setText('echo-modifier', `${ANIMATION_CATALOG_SIZE} animated cinema worlds`);
    setText('active-rule', 'Conditional gates, overlapping targets & reserve constraints active');
    setText('phase-label', 'STANDBY');
    setText('countdown-text', `${settings.seconds.toFixed(1)}s`);
    $('phase-fill').style.width = `${((idleWorld.elapsedMs / idleWorld.durationMs) * 100).toFixed(1)}%`;

    setText('goal-deadline', `Tier ${tier.id} · ${tier.name}`);
    setText('goal-title', 'Press Play to begin.');
    setText('goal-progress', tier.subtitle);
    show('reserve-bar', false);
    show('next-goal', false);
    show('contrast-box', false);
    show('memory-open', false);
    show('dock-end-btn', false);
    show('inspect-bar', Boolean(inspectState));
    show('aux-controls', !inspectState);
    setText('prompt-hint', 'Use Tier ‹ › above or Settings, then press Play');
    setText('trial-counter', String(settings.trials));
    setText('trial-counter-sub', 'TRIALS');

    for (let i = 0; i < 4; i += 1) {
      const btn = $(`action-${i}`);
      if (btn) {
        btn.disabled = true;
        btn.classList.remove('is-selected');
      }
    }
    if ($('action-hold')) $('action-hold').disabled = true;
    show('action-stabilize', false);
    return;
  }

  const trial = currentTrial(session, { analysis: session.guided });
  const running = session.phase === 'running';
  const scored = !trial.warmup;

  setText('trial-badge', `PULSE ${trial.pulse}`);
  setText('return-hint', `Returns at T${trial.pulse + session.settings.n}`);

  // Memory trail chips
  const chips = [];
  if (scored) chips.push(`<span class="xy-pulse-chip is-source">T${trial.sourceIndex + 1} ↺</span>`);
  chips.push(`<span class="xy-pulse-chip is-current">T${trial.pulse}</span>`);
  $('stream-strip').innerHTML = chips.join(' <span style="opacity:.45">→</span> ');

  if (trial.warmup) {
    setText('echo-kicker', `WARM-UP ${trial.pulse} / ${session.settings.n}`);
    setText('echo-modifier', 'Observe & remember');
  } else {
    setText('echo-kicker', `ECHO · PULSE T${trial.sourceIndex + 1}`);
    setText('echo-modifier', describeModifier(trial.modifier));
  }

  const progress = Math.max(0, Math.min(1, trial.progress ?? 0));
  const phaseName = progress < 0.26 ? 'OPENING' : progress < 0.74 ? 'SHIFTING' : 'CLOSING';
  setText('phase-label', inspectState ? `INSPECT · ${inspectState.stage.toUpperCase()}` : phaseName);
  setText('countdown-text', `${(session.remainingMs / 1000).toFixed(1)}s`);
  $('phase-fill').style.width = `${(progress * 100).toFixed(1)}%`;

  // Commitment rail
  if (trial.warmup || !trial.goal) {
    setText('goal-deadline', 'Warm-up encoding');
    setText('goal-title', 'Remember the evolution.');
    setText('goal-progress', 'Track early (26%) and late (74%) conduit dominance plus conditional apertures.');
    show('reserve-bar', false);
    show('next-goal', false);
    show('contrast-box', false);
  } else {
    const remainingPulses = Math.max(1, session.goalEnd - session.index + 1);
    setText('goal-deadline', `Due after T${session.goalEnd + 1} · ${remainingPulses} left`);
    setText('goal-title', presentLoci(describeGoal(trial.goal)));

    const condSummaries = (trial.goal.conditions || []).map(c => {
      const val = (trial.world[c.node] ?? 0).toFixed(1);
      const targetStr = c.op === 'band' ? `${c.low}–${c.high}` : c.op === 'min' ? `≥ ${c.value}` : `≤ ${c.value}`;
      return `${LOCUS_IDENTITIES[c.node].shortName} ${val} / ${targetStr}`;
    });
    setText('goal-progress', condSummaries.join(' · '));

    if (trial.goal.constraint) {
      const c = trial.goal.constraint;
      const cur = trial.world[c.node] ?? 0;
      const atRisk = (c.op === 'min' && cur < c.value + 0.15) || (c.op === 'max' && cur > c.value - 0.15);
      show('reserve-bar', true);
      const rEl = $('reserve-bar');
      rEl.textContent = `Reserve: ${presentLoci(describeConstraint(c))} (now ${cur.toFixed(1)})`;
      rEl.classList.toggle('is-at-risk', atRisk);
    } else {
      show('reserve-bar', false);
    }

    if (session.nextGoal) {
      show('next-goal', true);
      setText('next-goal', `Next (after T${session.nextGoalEnd + 1}): ${presentLoci(describeGoal(session.nextGoal))}`);
    } else {
      show('next-goal', false);
    }

    if (session.guided && trial.analysis) {
      const contrast = explainContrast(trial.world, trial.forecast, trial.goal, trial.analysis, {
        allowStabilize: session.allowStabilize,
        stabilizeReady: session.stabilizeReady,
      });
      if (contrast?.text) {
        show('contrast-box', true);
        setText('contrast-box', presentLoci(contrast.text));
      } else {
        show('contrast-box', false);
      }
    } else {
      show('contrast-box', false);
    }
  }

  show('memory-open', scored);
  show('dock-end-btn', true);

  // Altar buttons & Inspect bar
  const canInspect = session.phase === 'paused' && session.history.length > 0;
  show('inspect-bar', Boolean(inspectState || canInspect));
  show('aux-controls', !inspectState);
  document.querySelectorAll('.xy-stage-btn[data-stage]').forEach(btn => {
    btn.classList.toggle('is-active', inspectState?.stage === btn.dataset.stage);
  });

  const interactive = running && scored && !inspectState;
  setText(
    'prompt-hint',
    inspectState
      ? 'Inspecting exact recorded trajectory stages'
      : trial.warmup
        ? 'Warm-up pulse — observe the 3D manifold evolution'
        : session.selected !== null
          ? `Queued: ${presentLoci(actionLabel(session.selected))}`
          : 'Select a locus, Hold, or Anchor before the echo'
  );

  for (let i = 0; i < 4; i += 1) {
    const btn = $(`action-${i}`);
    if (!btn) continue;
    const legal = interactive && legalAction(trial.world, i);
    btn.disabled = !legal;
    btn.classList.toggle('is-selected', session.selected === i);
  }
  const holdBtn = $('action-hold');
  if (holdBtn) {
    holdBtn.disabled = !interactive;
    holdBtn.classList.toggle('is-selected', session.selected === HOLD);
  }
  const stabBtn = $('action-stabilize');
  if (stabBtn) {
    show('action-stabilize', Boolean(session.allowStabilize));
    const ready = interactive && session.stabilizeReady;
    stabBtn.disabled = !ready;
    stabBtn.classList.toggle('is-selected', session.selected === STABILIZE);
    stabBtn.innerHTML = session.stabilizeReady
      ? 'Anchor <kbd>E</kbd>'
      : 'Anchor (cooldown)';
  }

  setText('trial-counter', `${trial.pulse}/${session.settings.trials}`);
  setText('trial-counter-sub', 'TRIALS');
}

function formatActiveRule(card) {
  if (!card?.channels) return 'Coupled currents evolving continuously.';
  const ctrls = card.channels.filter(c => c.controller !== undefined);
  if (!ctrls.length) return 'Coupled continuous flows evolving across six conduits.';
  const c = ctrls[0];
  const aName = LOCUS_IDENTITIES[c.a]?.numeral;
  const bName = LOCUS_IDENTITIES[c.b]?.numeral;
  const ctrlName = LOCUS_IDENTITIES[c.controller]?.shortName;
  const verb = c.kind === 'gate' ? 'opens' : c.kind === 'inhibitor' ? 'inhibits' : c.kind === 'feedback' ? 'regulates' : 'reverses';
  let text = `${ctrlName} ${verb} ${aName}–${bName}`;
  if (c.handoffTo !== undefined) text += ` → ${LOCUS_IDENTITIES[c.handoffTo]?.numeral}`;
  if (c.morphToKind) text += ` (${c.kind === 'gate' ? 'open→inhib' : 'inhib→open'})`;
  if (c.metaController !== undefined) text += ` · ${LOCUS_IDENTITIES[c.metaController]?.numeral} ${c.metaMode === 'invert' ? 'inverts' : 'overrides'}`;
  return text;
}

function syncAltarMeters(world, goal = null) {
  if (!world) return;
  const targetNodes = new Set((goal?.conditions || []).map(c => c.node));
  const reserveNode = goal?.constraint?.node ?? -1;
  for (let i = 0; i < 4; i += 1) {
    const val = Number(world[i] ?? 1.5);
    setText(`val-locus-${i}`, val.toFixed(1));
    const fill = $(`bar-locus-${i}`);
    if (fill) fill.style.width = `${Math.max(4, Math.min(100, (val / 4) * 100)).toFixed(1)}%`;
    const btn = $(`action-${i}`);
    if (btn) {
      btn.classList.toggle('is-target', targetNodes.has(i));
      btn.classList.toggle('is-reserve', reserveNode === i);
    }
  }
}

function stepLoop(now) {
  const dtMs = Math.min(80, Math.max(0, now - lastFrameMs));
  lastFrameMs = now;

  if (feedbackUntil && now > feedbackUntil) {
    clearFeedback();
  }

  const tier = getTier(activeTierId);
  const operatorWorlds = tier.manifold.operatorWorlds || 3;

  if (inspectState) {
    const snap = buildInspectSnapshot();
    scene.render(snap);
    if (snap) syncAltarMeters(snap.world, snap.goal);
  } else if (session && session.phase === 'running') {
    const settled = tick(session, dtMs);
    if (settled) {
      handleTrialSettled(session.lastResult);
      if (session.phase === 'results') {
        handleSessionComplete();
      }
      persistState();
    }
    const trial = session.phase === 'running' ? currentTrial(session) : null;
    if (trial) {
      const sample = sampleField(trial.world, trial.newCard, trial.progress ?? 0);
      scene.render({
        seed: session.seed,
        trialIndex: trial.index,
        world: trial.world,
        sample,
        goal: trial.goal,
        nextGoal: session.nextGoal,
        selected: session.selected,
        interactive: !trial.warmup,
        frozen: false,
        operatorWorlds,
      });
      syncAltarMeters(trial.world, trial.goal);
      setText('active-rule', formatActiveRule(trial.newCard));
      setText('countdown-text', `${(session.remainingMs / 1000).toFixed(1)}s`);
      $('phase-fill').style.width = `${((trial.progress ?? 0) * 100).toFixed(1)}%`;
      if (settled) syncUI();
    }
    if (now - lastSaveMs > 4000) persistState();
  } else if (session && session.phase === 'paused') {
    const trial = currentTrial(session);
    if (trial) {
      scene.render({
        seed: session.seed,
        trialIndex: trial.index,
        world: trial.world,
        sample: sampleField(trial.world, trial.newCard, trial.progress ?? 0),
        goal: trial.goal,
        nextGoal: session.nextGoal,
        selected: session.selected,
        interactive: false,
        frozen: true,
        operatorWorlds,
      });
      syncAltarMeters(trial.world, trial.goal);
      setText('active-rule', formatActiveRule(trial.newCard));
    }
  } else {
    // Serene living idle 3D relational sculpture preview matching current tier
    idleWorld.elapsedMs += dtMs;
    if (idleWorld.elapsedMs >= idleWorld.durationMs) {
      idleWorld.elapsedMs = 0;
      idleWorld.index = (idleWorld.index + 1) % 24;
      idleWorld.card = cardAt(idleWorld.seed, idleWorld.index, settings.level);
    }
    const p = idleWorld.elapsedMs / idleWorld.durationMs;
    const live = advanceField(idleWorld.world, idleWorld.card, 0, Math.round(p * FIELD_STEPS));
    const sample = sampleField(live.world, idleWorld.card, p);
    scene.render({
      seed: idleWorld.seed,
      trialIndex: idleWorld.index,
      world: live.world,
      sample,
      goal: null,
      nextGoal: null,
      selected: null,
      interactive: false,
      frozen: false,
      operatorWorlds,
    });
    syncAltarMeters(live.world, null);
    setText('active-rule', formatActiveRule(idleWorld.card));
    $('phase-fill').style.width = `${(p * 100).toFixed(1)}%`;
  }

  requestAnimationFrame(stepLoop);
}

/* ==========================================================================
   Event Wiring & Keyboard Controls
   ========================================================================== */

function bindEvents() {
  $('drawer-toggle')?.addEventListener('click', () => toggleDrawer());
  $('drawer-close')?.addEventListener('click', () => toggleDrawer(false));
  $('top-tier-prev')?.addEventListener('click', () => selectTier(Math.max(1, activeTierId - 1)));
  $('top-tier-next')?.addEventListener('click', () => selectTier(Math.min(TIERS.length, activeTierId + 1)));
  $('top-tier-open')?.addEventListener('click', () => toggleDrawer(true));
  $('theme-toggle')?.addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme;
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });
  $('guide-open')?.addEventListener('click', () => openModal('guide-modal'));
  $('stats-open')?.addEventListener('click', () => openStatsModal());
  $('forecast-open')?.addEventListener('click', () => openForecastModal());
  $('memory-open')?.addEventListener('click', () => openMemoryModal());
  $('play-btn')?.addEventListener('click', () => handlePlayPause());
  $('apply-start')?.addEventListener('click', () => startFreshStream());
  const finishCurrentStream = () => {
    if (!session) return;
    endSession(session);
    toggleDrawer(false);
    handleSessionComplete();
    syncUI();
  };
  $('end-session-btn')?.addEventListener('click', finishCurrentStream);
  $('dock-end-btn')?.addEventListener('click', finishCurrentStream);

  $('results-next-btn')?.addEventListener('click', () => startFreshStream());
  $('results-replay-btn')?.addEventListener('click', () => {
    const last = session?.history?.at(-1);
    if (last) enterInspect(last, 'afterEcho');
  });

  // Action altar buttons
  for (let i = 0; i < 4; i += 1) {
    $(`action-${i}`)?.addEventListener('click', () => handleActionSelect(i));
  }
  $('action-hold')?.addEventListener('click', () => handleActionSelect(HOLD));
  $('action-stabilize')?.addEventListener('click', () => handleActionSelect(STABILIZE));

  // 5-stage board inspection buttons
  document.querySelectorAll('.xy-stage-btn[data-stage]').forEach(btn => {
    btn.addEventListener('click', () => {
      const rec = inspectState?.record || session?.history?.at(-1);
      if (rec) enterInspect(rec, btn.dataset.stage);
    });
  });
  $('inspect-exit')?.addEventListener('click', () => {
    inspectState = null;
    syncUI();
  });

  // Tier stepper
  $('tier-prev')?.addEventListener('click', () => selectTier(Math.max(1, activeTierId - 1)));
  $('tier-next')?.addEventListener('click', () => selectTier(Math.min(TIERS.length, activeTierId + 1)));

  // Manifold controls
  const bindRange = (id, fn) => $(id)?.addEventListener('input', e => fn(Number(e.target.value)));
  bindRange('set-morph-speed', v => { manifoldPrefs.morphSpeed = v; setText('val-morph-speed', `${v}%`); syncManifoldConfig(); persistState(); });
  bindRange('set-rot-speed', v => { manifoldPrefs.rotationSpeed = v; setText('val-rot-speed', `${v}%`); syncManifoldConfig(); persistState(); });
  bindRange('set-rot-chaos', v => { manifoldPrefs.rotationChaos = v; setText('val-rot-chaos', `${v}%`); syncManifoldConfig(); persistState(); });
  $('set-morph-fx')?.addEventListener('change', e => { manifoldPrefs.morphFx = e.target.value; syncManifoldConfig(); persistState(); });

  // 6 Cognitive Dimensions
  bindRange('set-n', v => { dimensions.temporalMemory = v; settings.n = v; setText('val-n', String(v)); syncHeaderStatus(); persistState(); });
  bindRange('set-horizon', v => { dimensions.planningHorizon = v; settings.horizon = v; setText('val-horizon', String(v)); syncHeaderStatus(); persistState(); });
  bindRange('set-breadth', v => { dimensions.relationalBreadth = v; setText('val-breadth', String(v)); persistState(); });
  bindRange('set-depth', v => { dimensions.relationalDepth = v; settings.level = v; setText('val-depth', String(v)); persistState(); });
  bindRange('set-flexibility', v => { dimensions.strategicFlexibility = v; setText('val-flexibility', String(v)); persistState(); });
  bindRange('set-uncertainty', v => { dimensions.uncertaintyManagement = v; setText('val-uncertainty', String(v)); persistState(); });

  // Cadence & options
  bindRange('set-seconds', v => { settings.seconds = v; setText('val-seconds', `${v.toFixed(1)}s`); persistState(); });
  bindRange('set-trials', v => { settings.trials = v; setText('val-trials', String(v)); persistState(); });
  $('set-guided')?.addEventListener('change', e => { guidedMode = e.target.checked; persistState(); });
  $('set-adaptive')?.addEventListener('change', e => { settings.adaptive = e.target.checked; persistState(); });
  $('set-sound')?.addEventListener('change', e => { settings.sound = e.target.checked; persistState(); });
  $('set-motion')?.addEventListener('change', e => { settings.motion = e.target.checked; syncManifoldConfig(); persistState(); });

  // Modal close handlers
  $('modal-backdrop')?.addEventListener('click', () => closeModals());
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModals());
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();

    if (key === 'escape') {
      if (activeModal) closeModals();
      else if (drawerOpen) toggleDrawer(false);
      else if (inspectState) { inspectState = null; syncUI(); }
      return;
    }
    if (activeModal) return;

    if (key === 'a') { e.preventDefault(); handleActionSelect(0); }
    else if (key === 'f') { e.preventDefault(); handleActionSelect(1); }
    else if (key === 'j') { e.preventDefault(); handleActionSelect(2); }
    else if (key === 'l') { e.preventDefault(); handleActionSelect(3); }
    else if (key === ' ') {
      e.preventDefault();
      if (session?.phase === 'running') handleActionSelect(HOLD);
      else handlePlayPause();
    }
    else if (key === 'e') { e.preventDefault(); handleActionSelect(STABILIZE); }
    else if (key === 'r') { e.preventDefault(); openForecastModal(); }
    else if (key === 'm') { e.preventDefault(); openMemoryModal(); }
    else if (key === 'p') { e.preventDefault(); handlePlayPause(); }
  });
}

// Boot
applyTheme(readStore(KEYS.theme, 'light'));
buildTierDots();
syncManifoldConfig();
syncDrawerInputs();
bindEvents();
syncUI();
requestAnimationFrame(stepLoop);

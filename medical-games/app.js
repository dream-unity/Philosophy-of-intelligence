// Main Trauma Doctor game controller & state machine.
// Mirrors state strictly onto document.body.dataset.state ('title' | 'playing' | 'paused' | 'gameover').
// Supports ?autostart=1, ?mode=zero-to-hero|fixed|nback, ?tier=..., ?n=1..6, ?cases=20..1000, ?type=...

import { PATIENTS } from './roster.js';
import { DIFFICULTY_TIERS } from './case-families.js';
import { REASONING_TYPES } from './reasoning-types.js';
import { ClinicalDeckScheduler } from './case-decks.js';
import { wardRival } from './clinical-board.js';
import { readCaseCycle, readCaseForms, rememberCase } from './case-cycle.js';
import {
  DEFAULT_NBACK,
  DEFAULT_PREMISES,
  NBACK_COMPLEXITY_TIERS,
  clampNBack,
  clampPremises,
  evaluateLadderDecisions,
  ladderCallCountForPremises,
  ladderVarCountForPremises,
  makeLadderNBackDeck,
} from './ladder-nback.js';
import { TraumaSession } from './trauma-session.js';
import { TraumaWardScene } from './ward-scene.js';
import { ClinicalAudio } from './audio.js';
import {
  renderClinicalDossier,
  renderLadderNBackView,
  LADDER_LINE_KEYS,
  applyPatientBoardHighlight,
} from './case-view.js';

const $ = (sel) => document.querySelector(sel);

const SPEED_PRESETS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0];

const dom = {
  body: document.body,
  canvas: $('#ward-canvas'),
  titleOverlay: $('#title-overlay'),
  pauseModal: $('#pause-modal'),
  summaryModal: $('#summary-modal'),
  guideModal: $('#guide-modal'),

  // Title setup controls (Friend-or-Foe style 8-card radio grid + shift controls)
  diffCards: Array.from(document.querySelectorAll('[data-difficulty]')),
  casesInput: $('#cases-input'),
  speedControlCol: $('#speed-control-col'),
  nbackSetting: $('#nback-setting'),
  nbackLevelBtns: Array.from(document.querySelectorAll('[data-nback]')),
  nbackPremisesBtns: Array.from(document.querySelectorAll('[data-premises]')),
  nbackLevelHint: $('#nback-level-hint'),
  nbackPremisesHint: $('#nback-premises-hint'),
  speedDialBtn: $('#speed-dial-btn'),
  speedDialArc: $('#speed-dial-arc'),
  speedDialNeedle: $('#speed-dial-needle'),
  titleSpeedVal: $('#title-speed-val'),
  titleSpeedCrash: $('#title-speed-crash'),
  titleSpeedSlider: $('#title-speed-slider'),
  shortlistRow: $('#shortlist-row'),
  shortlistCheck: $('#shortlist-checkbox'),
  startBtn: $('#start-shift-btn'),
  openGuideBtn: $('#open-guide-btn'),
  closeGuideBtn: $('#close-guide-btn'),

  // Playing HUD & Controls
  hudTier: $('#hud-tier'),
  hudCase: $('#hud-case'),
  hudClockStat: $('#hud-ladder-clock-stat'),
  hudClock: $('#hud-clock'),
  hudCalls: $('#hud-calls'),
  hudScore: $('#hud-score'),
  hudStreakStat: $('#hud-streak-stat'),
  hudStreak: $('#hud-streak'),
  hudLadder: $('#hud-ladder'),
  paceControl: document.querySelector('.tm-pace-control'),
  paceSlider: $('#pace-slider'),
  paceValue: $('#pace-value'),
  muteBtn: $('#mute-btn'),
  hudHelpBtn: $('#hud-help-btn'),
  pauseBtn: $('#pause-btn'),
  endRunBtn: $('#end-run-btn'),
  wardWrap: $('#ward-stage-wrap'),
  bayButtonsBar: $('#bay-buttons-bar'),
  dossierContainer: $('#dossier-container'),

  // Pause modal buttons
  resumeBtn: $('#resume-btn'),
  restartBtn: $('#restart-btn'),
  returnTitleBtn: $('#return-title-btn'),

  // Summary modal elements
  summaryHeadline: $('#summary-headline'),
  summaryStats: $('#summary-stats'),
  summaryLevels: $('#summary-levels'),
  summaryPhases: $('#summary-phases'),
  summaryReasoning: $('#summary-reasoning'),
  playAgainBtn: $('#play-again-btn'),
  summaryTitleBtn: $('#summary-title-btn'),
};

const STORAGE_NBACK = 'tm_ladder_nback_v1';
const STORAGE_PREMISES = 'tm_ladder_premises_v1';

function readStoredInt(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const num = Number(raw);
    return Number.isFinite(num) ? num : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredInt(key, val) {
  try {
    window.localStorage.setItem(key, String(val));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

const state = {
  screen: 'title',
  selectedDifficulty: 'zero-to-hero', // 'zero-to-hero' | 'nback' | tierId
  setupMode: 'zero-to-hero', // 'zero-to-hero' | 'fixed' | 'nback'
  fixedTierId: 'super-super-easy',
  nbackLevel: clampNBack(readStoredInt(STORAGE_NBACK, DEFAULT_NBACK)),
  premisesPerTrial: clampPremises(readStoredInt(STORAGE_PREMISES, DEFAULT_PREMISES)),
  casesPerShift: 20,
  useShortlist: false,
  pace: 1.0,
  holdDebrief: false,

  session: null,
  scheduler: null,
  currentTrial: null,
  trialStartTs: 0,
  selectedIds: [],
  ruledOutIds: new Set(),
  hypothesisFlips: new Set(),
  chartSortMode: 'default', // 'default' | 'time' | 'wing'
  highlightedPatientId: null,
  pinnedHighlightId: null,
  debrief: null,
  debriefTimer: null,

  // Climb the Ladder (Ontological Worlds N-Back) runtime state
  ladderDeck: null,
  ladderTrial: null,
  ladderDecisions: [],
  ladderStats: null,
  ladderClockTimer: null,
  ladderElapsedMs: 0,
  ladderLastTickTs: 0,
  guidePausedFromPlay: false,
};

const audio = new ClinicalAudio();
const scene = new TraumaWardScene(dom.canvas, {
  onSelectPatient: (patientId) => handlePatientIntervention(patientId),
  onTimeout: handleTrialTimeout,
  onLayout: (bays, w, h) => syncBayOverlayPositions(bays, w, h),
});

function formatPace(val) {
  return `${val.toFixed(2).replace(/\.?0+$/, '')}×`;
}

function activePreviewTierRank() {
  if (state.setupMode === 'zero-to-hero') return 1;
  return DIFFICULTY_TIERS.find((t) => t.id === state.fixedTierId)?.rank || 1;
}

function updateSpeedDisplays() {
  const pace = Math.max(0.25, Math.min(3.0, Number(state.pace) || 1.0));
  state.pace = pace;
  const label = formatPace(pace);

  dom.titleSpeedVal.textContent = label;
  dom.titleSpeedSlider.value = String(pace);
  dom.paceSlider.value = String(pace);
  dom.paceValue.textContent = label;

  let baseSec;
  if (state.setupMode === 'nback') {
    const premiseScale = state.premisesPerTrial === 1 ? 1.15 : 1.45 + Math.max(0, state.premisesPerTrial - 2) * 0.22;
    baseSec = Math.max(24, Math.round(24 * premiseScale));
  } else {
    const tierRank = activePreviewTierRank();
    const tierScale = tierRank >= 4 ? 1.42 : 1 - (tierRank - 1) * 0.04;
    baseSec = Math.max(20, Math.round(24 * tierScale));
  }
  const firstCrashSec = Math.max(6, Math.round(baseSec / pace));
  dom.titleSpeedCrash.textContent = `Earliest bay ${firstCrashSec} s`;

  const t = Math.max(0, Math.min(1, (pace - 0.25) / (3.0 - 0.25)));
  const startDeg = 135;
  const sweepDeg = Math.max(8, t * 270);
  const endDeg = startDeg + sweepDeg;
  const rad = (endDeg * Math.PI) / 180;
  const r = 24;
  const cx = 32;
  const cy = 32;
  const endX = cx + r * Math.cos(rad);
  const endY = cy + r * Math.sin(rad);
  const largeArc = sweepDeg > 180 ? 1 : 0;
  dom.speedDialArc.setAttribute('d', `M 15.0 49.0 A 24 24 0 ${largeArc} 1 ${endX.toFixed(1)} ${endY.toFixed(1)}`);

  const needleR = 17;
  const nx = cx + needleR * Math.cos(rad);
  const ny = cy + needleR * Math.sin(rad);
  dom.speedDialNeedle.setAttribute('x2', nx.toFixed(1));
  dom.speedDialNeedle.setAttribute('y2', ny.toFixed(1));

  scene.setPaceMultiplier(pace);
}

function selectDifficulty(diffId) {
  state.selectedDifficulty = diffId;
  if (diffId === 'zero-to-hero') {
    state.setupMode = 'zero-to-hero';
  } else if (diffId === 'nback') {
    state.setupMode = 'nback';
  } else {
    state.setupMode = 'fixed';
    state.fixedTierId = diffId;
  }
  updateSetupVisibility();
}

function setScreen(next) {
  state.screen = next;
  dom.body.dataset.state = next;
  dom.titleOverlay.hidden = next !== 'title';
  dom.pauseModal.hidden = next !== 'paused';
  dom.summaryModal.hidden = next !== 'gameover';

  if (next === 'title') {
    dom.wardWrap.hidden = false;
    scene.setMode('title');
    requestAnimationFrame(() => scene.resize());
  } else if (next === 'paused') {
    scene.setMode('paused');
  } else if (next === 'gameover') {
    scene.setMode(state.setupMode === 'nback' ? 'paused' : 'debrief');
  } else if (next === 'playing') {
    if (state.setupMode === 'nback') {
      state.ladderLastTickTs = performance.now();
      scene.setMode('paused');
    } else {
      dom.wardWrap.hidden = false;
      scene.setMode(state.debrief ? 'debrief' : 'playing');
      requestAnimationFrame(() => scene.resize());
    }
  }
}

function clearDebriefTimer() {
  if (state.debriefTimer) {
    clearTimeout(state.debriefTimer);
    state.debriefTimer = null;
  }
}

function selectNBackLevel(level) {
  state.nbackLevel = clampNBack(level);
  writeStoredInt(STORAGE_NBACK, state.nbackLevel);
  updateLadderSetupControls();
}

function selectPremisesPerTrial(count) {
  state.premisesPerTrial = clampPremises(count);
  writeStoredInt(STORAGE_PREMISES, state.premisesPerTrial);
  updateLadderSetupControls();
  updateSpeedDisplays();
}

function updateLadderSetupControls() {
  dom.nbackLevelBtns.forEach((btn) => {
    const active = Number(btn.dataset.nback) === state.nbackLevel;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });
  dom.nbackPremisesBtns.forEach((btn) => {
    const active = Number(btn.dataset.premises) === state.premisesPerTrial;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });
  const tierInfo = NBACK_COMPLEXITY_TIERS[state.nbackLevel];
  if (dom.nbackLevelHint && tierInfo) {
    dom.nbackLevelHint.textContent = tierInfo.hint;
  }
  if (dom.nbackPremisesHint) {
    const k = state.premisesPerTrial;
    const v = ladderVarCountForPremises(k, state.nbackLevel);
    const calls = ladderCallCountForPremises(k);
    dom.nbackPremisesHint.textContent =
      k === 1
        ? `1 premise · ${v} patients · ${calls} calls per scored case`
        : `${k} premises · ${v} patients · ${calls} calls per scored case`;
  }
}

function updateSetupVisibility() {
  dom.diffCards.forEach((btn) => {
    const active = btn.dataset.difficulty === state.selectedDifficulty;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  const isNback = state.setupMode === 'nback';
  if (dom.nbackSetting) dom.nbackSetting.hidden = !isNback;
  dom.speedControlCol.hidden = false;

  const tierRank = activePreviewTierRank();
  dom.shortlistRow.hidden = isNback || tierRank > 3;
  const controlHint = document.querySelector('.tm-control-hint');
  if (controlHint) {
    controlHint.textContent = isNback
      ? 'Space/Enter next on Hold · A/S D/F H/J Q/W E/R T/Y lines · K/L logic · Space/N all · P pause · M mute'
      : 'Click bay or press 1–0 · Right-click bay to rule out · Space next · P pause · M mute';
  }
  updateLadderSetupControls();
  updateSpeedDisplays();
}

function readCasesPerShift() {
  const raw = Number(dom.casesInput.value);
  const clamped = Math.max(20, Math.min(1000, Number.isFinite(raw) ? Math.round(raw) : 20));
  state.casesPerShift = clamped;
  dom.casesInput.value = String(clamped);
  return clamped;
}

// =========================================================================
// LIVE CROSS-HIGHLIGHT & RIGHT-CLICK RULE-OUT SCRATCHPAD
// =========================================================================
function setHighlightedPatient(patientId) {
  const effective = patientId || state.pinnedHighlightId || null;
  if (state.highlightedPatientId === effective) return;
  state.highlightedPatientId = effective;
  scene.setHighlightedPatient(effective);
  applyPatientBoardHighlight(dom.dossierContainer, effective, state.ruledOutIds);
}

function toggleRuledOut(patientId) {
  if (state.screen !== 'playing' || state.debrief || !state.currentTrial) return;
  if (state.selectedIds.includes(patientId)) return;
  const nowRuled = !state.ruledOutIds.has(patientId);
  if (nowRuled) state.ruledOutIds.add(patientId);
  else state.ruledOutIds.delete(patientId);
  scene.setRuledOut(patientId, nowRuled);
  audio.playMark(nowRuled);
  applyPatientBoardHighlight(dom.dossierContainer, state.highlightedPatientId, state.ruledOutIds);
  const btn = dom.bayButtonsBar.querySelector(`[data-patient-id="${patientId}"]`);
  if (btn) btn.setAttribute('aria-description', nowRuled ? 'Ruled out' : '');
}

// Native accessible <button> hit areas synced 1:1 with canvas bay rectangles
function syncBayOverlayPositions(baysArg, widthArg, heightArg) {
  if (!dom.bayButtonsBar) return;
  const bays = baysArg || (typeof scene !== 'undefined' ? scene.bays : null);
  const w = widthArg || (typeof scene !== 'undefined' ? scene.width : 1) || 1;
  const h = heightArg || (typeof scene !== 'undefined' ? scene.height : 1) || 1;
  if (!bays) return;
  const buttons = dom.bayButtonsBar.querySelectorAll('.tm-bay-hit');
  buttons.forEach((btn, idx) => {
    const bay = bays[idx];
    if (!bay) return;
    btn.style.left = `${(bay.x / w) * 100}%`;
    btn.style.top = `${(bay.y / h) * 100}%`;
    btn.style.width = `${(bay.w / w) * 100}%`;
    btn.style.height = `${(bay.h / h) * 100}%`;
  });
}

function renderBayButtons() {
  if (state.setupMode === 'nback' || !state.currentTrial) {
    dom.bayButtonsBar.innerHTML = '';
    return;
  }

  dom.bayButtonsBar.innerHTML = PATIENTS.map((p, i) => {
    const keyNum = i === 9 ? '0' : String(i + 1);
    const chosen = state.selectedIds.includes(p.id);
    const disabled = !!state.debrief || chosen;
    return `<button type="button" class="tm-bay-hit" data-patient-id="${p.id}" aria-label="${keyNum} ${p.name}" title="Click or press ${keyNum} to treat ${p.name} · Right-click to rule out" ${disabled ? 'disabled' : ''}>
      <span class="tm-sr-only">${keyNum} ${p.name}</span>
    </button>`;
  }).join('');

  syncBayOverlayPositions();

  dom.bayButtonsBar.querySelectorAll('.tm-bay-hit').forEach((btn) => {
    const pid = btn.dataset.patientId;
    btn.addEventListener('click', (e) => {
      btn.blur();
      if (e.shiftKey) {
        toggleRuledOut(pid);
        return;
      }
      handlePatientIntervention(pid);
    });
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      toggleRuledOut(pid);
    });
    btn.addEventListener('mouseenter', () => setHighlightedPatient(pid));
    btn.addEventListener('mouseleave', () => setHighlightedPatient(null));
    btn.addEventListener('focus', () => setHighlightedPatient(pid));
    btn.addEventListener('blur', () => setHighlightedPatient(null));
  });
}

function updateHud() {
  if (state.setupMode === 'nback') {
    const stats = state.ladderStats;
    const trial = state.ladderTrial;
    dom.hudTier.textContent = `Climb the Ladder (${state.nbackLevel}-back)`;
    dom.hudLadder.textContent = state.premisesPerTrial === 1 ? '1 premise' : `${state.premisesPerTrial} premises`;
    const shownNum = trial ? trial.nback.trialNumber : Math.min(state.casesPerShift, (stats?.trialsSeen || 0) + 1);
    dom.hudCase.textContent = `${shownNum}/${state.casesPerShift}`;
    dom.hudScore.textContent = `${stats ? stats.cleared : 0}/${stats ? stats.scoredTotal : 0}`;
    if (dom.hudClockStat) dom.hudClockStat.hidden = false;
    if (dom.hudStreakStat) dom.hudStreakStat.hidden = true;
    updateLadderCallsHud();
    return;
  }

  if (!state.session) return;
  if (dom.hudClockStat) dom.hudClockStat.hidden = true;
  if (dom.hudStreakStat) dom.hudStreakStat.hidden = false;

  const tierId = state.session.activeTierId();
  const tierObj = DIFFICULTY_TIERS.find((t) => t.id === tierId) || DIFFICULTY_TIERS[0];
  dom.hudTier.textContent = tierObj.short;
  dom.hudLadder.textContent = state.session.ladder
    ? state.session.ladder.progressText()
    : 'Fixed Tier';
  const shownCase = state.debrief
    ? Math.min(state.session.targetTrials, state.session.total)
    : Math.min(state.session.targetTrials, state.session.total + 1);
  dom.hudCase.textContent = `${shownCase}/${state.session.targetTrials}`;
  dom.hudScore.textContent = `${state.session.cleared}/${state.session.total}`;
  dom.hudStreak.textContent = String(state.session.currentStreak);
}

function updateLadderCallsHud() {
  if (!dom.hudCalls || !state.ladderTrial) return;
  const nb = state.ladderTrial.nback;
  if (nb.isEncoding) {
    dom.hudCalls.classList.add('is-hold');
    dom.hudCalls.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg><span>Hold</span>`;
  } else {
    dom.hudCalls.classList.remove('is-hold');
    const total = ladderCallCountForPremises(nb.premiseCount);
    const answered = state.ladderDecisions.filter((v) => v !== null && v !== undefined).length;
    const remaining = Math.max(0, total - answered);
    dom.hudCalls.textContent = remaining === 1 ? '1 call' : `${remaining} calls`;
  }
}

function startShift({ pinnedReasoningType = null, forceCoupled = false } = {}) {
  clearDebriefTimer();
  stopLadderClock();
  readCasesPerShift();
  if (document.activeElement && document.activeElement.blur) {
    document.activeElement.blur();
  }

  state.session = new TraumaSession({
    mode: state.setupMode,
    tierId: state.fixedTierId,
    nbackLevel: state.nbackLevel,
    targetTrials: state.casesPerShift,
  });
  state.scheduler = new ClinicalDeckScheduler(Date.now() % 1000000 + 137, {
    previousTypes: readCaseCycle('ward'), previousForms: readCaseForms('ward'),
    forceCoupled,
  });
  if (pinnedReasoningType) {
    state.scheduler.queueReasoningType(pinnedReasoningType);
  }

  state.currentTrial = null;
  state.selectedIds = [];
  state.ruledOutIds.clear();
  state.hypothesisFlips.clear();
  state.highlightedPatientId = null;
  state.pinnedHighlightId = null;
  state.debrief = null;

  const isNback = state.setupMode === 'nback';
  dom.body.dataset.mode = isNback ? 'nback' : 'standard';
  dom.wardWrap.hidden = isNback;
  if (dom.paceControl) dom.paceControl.hidden = isNback;

  if (isNback) {
    state.ladderDeck = makeLadderNBackDeck(state.nbackLevel, state.premisesPerTrial, Math.random, {
      previousTypes: readCaseCycle('ladder80'),
    });
    state.ladderTrial = null;
    state.ladderDecisions = [];
    state.ladderStats = {
      trialsSeen: 0,
      scoredTotal: 0,
      cleared: 0,
      lineCorrect: 0,
      lineTotal: 0,
      logicCorrect: 0,
      fullMatchTotal: 0,
      fullMatchHits: 0,
      clashTotal: 0,
      clashHits: 0,
      combinedTrials: 0,
      timedOut: 0,
      solveTimesMs: [],
      currentStreak: 0,
      bestStreak: 0,
      byReasoningType: Object.create(null),
    };
    dom.bayButtonsBar.innerHTML = '';
  } else {
    state.ladderDeck = null;
    state.ladderTrial = null;
    state.ladderDecisions = [];
    state.ladderStats = null;
  }

  setScreen('playing');
  scene.setPaceMultiplier(state.pace);
  requestAnimationFrame(() => scene.resize());

  if (isNback) {
    advanceLadderTrial();
  } else {
    advanceStandardTrial();
  }
}

function advanceStandardTrial() {
  clearDebriefTimer();
  if (state.session && state.session.isComplete()) {
    endShiftSummary();
    return;
  }

  const tierId = state.session.activeTierId();
  state.currentTrial = state.scheduler.nextTrial(tierId);
  rememberCase('ward', state.currentTrial.reasoningType, state.currentTrial.formIndex);
  state.selectedIds = [];
  state.ruledOutIds.clear();
  state.hypothesisFlips.clear();
  state.highlightedPatientId = null;
  state.pinnedHighlightId = null;
  state.debrief = null;
  state.trialStartTs = performance.now();

  scene.loadTrial(state.currentTrial, {
    useShortlist: state.useShortlist && state.currentTrial.tierRank <= 3,
  });
  scene.setMode('playing');

  updateHud();
  renderBayButtons();
  renderCurrentDossier();
}

function scheduleWardAdvance() {
  clearDebriefTimer();
  const result = state.debrief;
  if (!result || state.holdDebrief) return;
  state.debriefTimer = setTimeout(() => {
    if (state.screen === 'playing' && state.debrief === result) advanceStandardTrial();
  }, result.cleared ? 5800 : 8000);
}

function renderCurrentDossier() {
  if (!state.currentTrial) return;
  renderClinicalDossier(dom.dossierContainer, {
    trial: state.currentTrial,
    useShortlist: state.useShortlist && state.currentTrial.tierRank <= 3,
    selectedIds: state.selectedIds,
    debrief: state.debrief,
    isLastCase: !!(state.session && state.session.isComplete()),
    holdDebrief: state.holdDebrief,
    highlightedPatientId: state.highlightedPatientId,
    ruledOutIds: state.ruledOutIds,
    chartSortMode: state.chartSortMode,
    hypothesisFlips: state.hypothesisFlips,
    onChangeSortMode: (mode) => {
      if (state.chartSortMode === mode) return;
      state.chartSortMode = mode;
      audio.playMark(false);
      renderCurrentDossier();
    },
    onToggleHypothesisFlip: (idx) => {
      if (state.debrief) return;
      if (state.hypothesisFlips.has(idx)) {
        state.hypothesisFlips.delete(idx);
        audio.playMark(false);
      } else {
        state.hypothesisFlips.add(idx);
        audio.playMark(true);
      }
      renderCurrentDossier();
    },
    onClearMarks: () => {
      state.ruledOutIds.forEach((pid) => scene.setRuledOut(pid, false));
      state.ruledOutIds.clear();
      state.hypothesisFlips.clear();
      state.pinnedHighlightId = null;
      state.highlightedPatientId = null;
      scene.setHighlightedPatient(null);
      audio.playMark(false);
      renderBayButtons();
      renderCurrentDossier();
    },
    onNextTrial: () => advanceStandardTrial(),
    onReviewCheck: open => open ? clearDebriefTimer() : scheduleWardAdvance(),
    onHoldToggle: () => {
      state.holdDebrief = !state.holdDebrief;
      renderCurrentDossier();
      scheduleWardAdvance();
    },
  });
}

function handlePatientIntervention(patientId) {
  if (state.screen !== 'playing' || state.setupMode === 'nback' || state.debrief || !state.currentTrial) {
    return;
  }
  if (state.selectedIds.includes(patientId)) return;

  const missed = state.currentTrial.targets.some(id => !state.selectedIds.includes(id) && scene.deadlinePassed(id));
  if (missed) {
    handleTrialTimeout();
    return;
  }

  const isCorrect = state.currentTrial.targets.includes(patientId);
  state.selectedIds.push(patientId);
  state.ruledOutIds.delete(patientId);
  scene.markPatientResult(patientId, isCorrect);
  audio.playSelect(isCorrect);

  if (!isCorrect) {
    finishStandardTrial({ cleared: false, reason: 'wrong', wrongId: patientId });
    return;
  }

  const allFound = state.currentTrial.targets.every((id) => state.selectedIds.includes(id));
  if (allFound) {
    finishStandardTrial({ cleared: true, reason: 'cleared', wrongId: null });
  } else {
    renderBayButtons();
    renderCurrentDossier();
  }
}

function handleTrialTimeout() {
  if (state.screen !== 'playing') return;
  if (state.setupMode === 'nback') {
    handleLadderTimeout();
    return;
  }
  if (state.debrief || !state.currentTrial) return;
  finishStandardTrial({ cleared: false, reason: 'timeout', wrongId: null });
}

function finishStandardTrial({ cleared, reason, wrongId }) {
  const elapsedMs = Math.max(100, performance.now() - state.trialStartTs);
  const { ladderEvent } = state.session.recordStandardTrial({
    trial: state.currentTrial,
    cleared,
    elapsedMs,
  });

  const chartMask = state.currentTrial.records.reduce((mask, record) =>
    state.hypothesisFlips.has(record.index) ? mask : mask | (1 << record.index), 0);
  const rival = reason === 'wrong' ? wardRival(state.currentTrial, wrongId) : state.currentTrial.explanation.rival;
  state.ruledOutIds.clear();
  state.hypothesisFlips.clear();
  state.pinnedHighlightId = null;
  state.highlightedPatientId = null;
  scene.setHighlightedPatient(null);
  state.debrief = { cleared, reason, wrongId, elapsedMs, ladderEvent, chartMask, rival };
  scene.revealDebrief(state.currentTrial.targets, rival?.patientId);
  scene.setMode('debrief');

  if (ladderEvent?.type === 'promoted') {
    audio.playPromote();
  } else if (cleared) {
    audio.playClear(state.session.currentStreak);
  } else {
    audio.playMiss();
  }

  updateHud();
  renderBayButtons();
  renderCurrentDossier();

  scheduleWardAdvance();
}

// =========================================================================
// CLIMB THE LADDER — FRIEND-OR-FOE ONTOLOGICAL WORLDS N-BACK FLOW
// =========================================================================
function stopLadderClock() {
  if (state.ladderClockTimer) {
    clearInterval(state.ladderClockTimer);
    state.ladderClockTimer = null;
  }
}

function startLadderClock() {
  stopLadderClock();
  state.ladderElapsedMs = 0;
  state.ladderLastTickTs = performance.now();
  if (dom.hudClock) dom.hudClock.textContent = '0.0 s';

  state.ladderClockTimer = setInterval(() => {
    const now = performance.now();
    if (state.screen !== 'playing' || state.setupMode !== 'nback' || !state.ladderTrial) {
      state.ladderLastTickTs = now;
      return;
    }
    const dtMs = Math.min(250, Math.max(0, now - state.ladderLastTickTs));
    state.ladderLastTickTs = now;
    state.ladderElapsedMs += dtMs;
    if (dom.hudClock) {
      dom.hudClock.textContent = `${(state.ladderElapsedMs / 1000).toFixed(1)} s`;
    }
  }, 100);
}

function advanceLadderTrial() {
  stopLadderClock();
  const stats = state.ladderStats;
  if (!state.ladderDeck || !stats || stats.trialsSeen >= state.casesPerShift) {
    endShiftSummary();
    return;
  }

  state.ladderTrial = state.ladderDeck.next();
  const nb = state.ladderTrial.nback;
  if (nb.reasoningType?.id) {
    rememberCase('ladder80', nb.reasoningType.id, 0);
  }
  state.ladderDecisions = nb.isEncoding ? [] : new Array(ladderCallCountForPremises(nb.premiseCount)).fill(null);

  scene.setMode('paused');
  startLadderClock();
  updateHud();
  renderCurrentLadder();
}

function renderCurrentLadder() {
  if (!state.ladderTrial) return;
  renderLadderNBackView(dom.dossierContainer, {
    trial: state.ladderTrial,
    decisions: state.ladderDecisions,
    onDecision: (idx, val) => handleLadderDecision(idx, val),
    onAdvance: () => handleLadderEncodingNext(),
  });
}

function handleLadderEncodingNext() {
  if (state.screen !== 'playing' || state.setupMode !== 'nback' || !state.ladderTrial) return;
  if (!state.ladderTrial.nback.isEncoding) return;
  audio.playClick();
  state.ladderStats.trialsSeen++;
  advanceLadderTrial();
}

function handleLadderDecision(idx, val) {
  if (state.screen !== 'playing' || state.setupMode !== 'nback' || !state.ladderTrial) return;
  const nb = state.ladderTrial.nback;
  if (nb.isEncoding) return;
  if (idx < 0 || idx >= ladderCallCountForPremises(nb.premiseCount)) return;

  state.ladderDecisions[idx] = Boolean(val);
  updateLadderCallsHud();

  const allAnswered = state.ladderDecisions.every((d) => d !== null && d !== undefined);
  if (!allAnswered) {
    audio.playClick();
    renderCurrentLadder();
    return;
  }

  completeScoredLadderTrial({ timedOut: false });
}

function handleLadderTimeout() {
  if (state.screen !== 'playing' || state.setupMode !== 'nback' || !state.ladderTrial) return;
  const nb = state.ladderTrial.nback;
  state.ladderStats.timedOut++;
  audio.playMiss();

  if (nb.isEncoding) {
    state.ladderStats.trialsSeen++;
    advanceLadderTrial();
    return;
  }
  completeScoredLadderTrial({ timedOut: true });
}

function completeScoredLadderTrial({ timedOut }) {
  stopLadderClock();
  const trial = state.ladderTrial;
  const nb = trial.nback;
  const stats = state.ladderStats;
  const elapsedMs = Math.max(100, state.ladderElapsedMs);

  stats.trialsSeen++;
  stats.scoredTotal++;
  stats.lineTotal += nb.premiseCount;
  if (nb.isFullMatch) stats.fullMatchTotal++;
  if (!nb.isConsistent) stats.clashTotal++;
  if (nb.partnerType) stats.combinedTrials++;

  let perfectCall = false;
  if (!timedOut) {
    const evalRes = evaluateLadderDecisions(trial, state.ladderDecisions);
    stats.lineCorrect += evalRes.lineCorrectCount;
    if (evalRes.logicOk) stats.logicCorrect++;
    if (nb.isFullMatch && evalRes.allMatchOk) stats.fullMatchHits++;
    if (!nb.isConsistent && evalRes.logicOk) stats.clashHits++;
    stats.solveTimesMs.push(elapsedMs);

    if (evalRes.perfect) {
      perfectCall = true;
      stats.cleared++;
      stats.currentStreak++;
      if (stats.currentStreak > stats.bestStreak) stats.bestStreak = stats.currentStreak;
      audio.playClear(stats.currentStreak);
    } else {
      stats.currentStreak = 0;
      audio.playMiss();
    }
  } else {
    stats.currentStreak = 0;
  }

  if (nb.reasoningType?.id) {
    const rid = nb.reasoningType.id;
    const entry = stats.byReasoningType[rid] || { total: 0, cleared: 0 };
    entry.total++;
    if (perfectCall) entry.cleared++;
    stats.byReasoningType[rid] = entry;
  }

  // Straight to next trial (zero debrief interruption, matching Friend or Foe)
  advanceLadderTrial();
}

// =========================================================================
// END RUN SUMMARY
// =========================================================================
function medianSeconds(timesMs) {
  if (!timesMs || !timesMs.length) return null;
  const sorted = timesMs.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const ms = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return ms / 1000;
}

function endShiftSummary() {
  clearDebriefTimer();
  stopLadderClock();

  if (state.setupMode === 'nback') {
    const stats = state.ladderStats;
    if (!stats) {
      setScreen('title');
      return;
    }

    const k = state.premisesPerTrial;
    const acc = stats.scoredTotal > 0 ? Math.round((stats.cleared / stats.scoredTotal) * 100) : 0;
    const lineAcc = stats.lineTotal > 0 ? Math.round((stats.lineCorrect / stats.lineTotal) * 100) : 0;
    const medSec = medianSeconds(stats.solveTimesMs);
    const fastestSec = stats.solveTimesMs.length ? Math.min(...stats.solveTimesMs) / 1000 : null;

    const premiseLabel = k === 1 ? '1 premise' : `${k} premises`;
    const callsCount = ladderCallCountForPremises(k);
    dom.summaryHeadline.textContent = `Climb the Ladder · ${state.nbackLevel}-back (${premiseLabel})`;
    dom.summaryStats.innerHTML = `
      <div class="tm-stat-tile">
        <span class="tm-stat-val">${acc}%</span>
        <span class="tm-stat-label">Cleared</span>
      </div>
      <div class="tm-stat-tile">
        <span class="tm-stat-val">${stats.cleared}/${stats.scoredTotal}</span>
        <span class="tm-stat-label">Scored</span>
      </div>
      <div class="tm-stat-tile">
        <span class="tm-stat-val">${lineAcc}%</span>
        <span class="tm-stat-label">Line Acc</span>
      </div>
      <div class="tm-stat-tile">
        <span class="tm-stat-val">${medSec !== null ? `${medSec.toFixed(1)}s` : '—'}</span>
        <span class="tm-stat-label">Median Time</span>
      </div>
    `;

    dom.summaryLevels.hidden = false;
    dom.summaryLevels.innerHTML = `
      <h4>Climb the Ladder Breakdown</h4>
      <ul class="tm-breakdown-list">
        <li><span>N-back depth</span><span class="tm-tabular">${state.nbackLevel}-back</span></li>
        <li><span>Premises per trial</span><span class="tm-tabular">${premiseLabel} (${callsCount} calls)</span></li>
        <li><span>Logic calls (Valid / Clash)</span><span class="tm-tabular">${stats.logicCorrect}/${stats.scoredTotal}</span></li>
        <li><span>${k === 1 ? 'Semantic matches caught' : `Full ${k}/${k} matches caught`}</span><span class="tm-tabular">${stats.fullMatchHits}/${stats.fullMatchTotal}</span></li>
        <li><span>Irreducible clashes caught</span><span class="tm-tabular">${stats.clashHits}/${stats.clashTotal}</span></li>
        <li><span>Combined multi-type cases</span><span class="tm-tabular">${stats.combinedTrials}/${stats.scoredTotal}</span></li>
        ${stats.timedOut > 0 ? `<li><span>Timed out</span><span class="tm-tabular">${stats.timedOut}</span></li>` : ''}
        <li><span>Fastest scored case</span><span class="tm-tabular">${fastestSec !== null ? `${fastestSec.toFixed(1)}s` : '—'}</span></li>
      </ul>
    `;
    dom.summaryPhases.hidden = true;

    const practiced = Object.entries(stats.byReasoningType || {})
      .map(([id, rec]) => ({ meta: REASONING_TYPES[id], ...rec }))
      .filter((x) => x.meta)
      .sort((a, b) => a.meta.number - b.meta.number);

    if (practiced.length) {
      dom.summaryReasoning.hidden = false;
      dom.summaryReasoning.innerHTML = `
        <h4>Reasoning Patterns Practiced This Shift (${practiced.length}/80)</h4>
        <ul class="tm-breakdown-list">
          ${practiced
            .map(
              (r) => `<li>
                <span>#${r.meta.number} ${r.meta.name} (${r.meta.levelLabel})</span>
                <span class="tm-tabular">${r.cleared}/${r.total}</span>
              </li>`
            )
            .join('')}
        </ul>
      `;
    } else {
      dom.summaryReasoning.hidden = true;
    }

    setScreen('gameover');
    return;
  }

  const snap = state.session ? state.session.snapshot() : null;
  if (!snap) {
    setScreen('title');
    return;
  }

  dom.summaryHeadline.textContent =
    snap.cleared >= Math.max(1, Math.ceil(snap.total * 0.7))
      ? 'Shift Complete · Strong Clinical Judgment'
      : 'Shift Review · Reasoning Breakdown';

  const medText = snap.medianSec !== null ? `${snap.medianSec.toFixed(1)}s` : '—';
  dom.summaryStats.innerHTML = `
    <div class="tm-stat-tile">
      <span class="tm-stat-val">${snap.accuracy}%</span>
      <span class="tm-stat-label">Accuracy</span>
    </div>
    <div class="tm-stat-tile">
      <span class="tm-stat-val">${snap.cleared}/${snap.total}</span>
      <span class="tm-stat-label">Cleared</span>
    </div>
    <div class="tm-stat-tile">
      <span class="tm-stat-val">${medText}</span>
      <span class="tm-stat-label">Median Time</span>
    </div>
    <div class="tm-stat-tile">
      <span class="tm-stat-val">${snap.bestStreak}</span>
      <span class="tm-stat-label">Best Streak</span>
    </div>
  `;

  if (snap.levelBreakdown.length) {
    dom.summaryLevels.hidden = false;
    dom.summaryLevels.innerHTML = `
      <h4>Cognitive Reasoning Levels</h4>
      <ul class="tm-breakdown-list">
        ${snap.levelBreakdown
          .map(
            (l) => `<li>
              <span>${l.meta.fullLabel}</span>
              <span class="tm-tabular">${l.cleared}/${l.total}</span>
            </li>`
          )
          .join('')}
      </ul>
    `;
  } else {
    dom.summaryLevels.hidden = true;
  }

  if (snap.phaseBreakdown.length) {
    dom.summaryPhases.hidden = false;
    dom.summaryPhases.innerHTML = `
      <h4>Trauma Care Phases</h4>
      <ul class="tm-breakdown-list">
        ${snap.phaseBreakdown
          .map(
            (p) => `<li>
              <span>${p.meta.label}</span>
              <span class="tm-tabular">${p.cleared}/${p.total}</span>
            </li>`
          )
          .join('')}
      </ul>
    `;
  } else {
    dom.summaryPhases.hidden = true;
  }

  if (snap.reasoningBreakdown.length) {
    dom.summaryReasoning.hidden = false;
    dom.summaryReasoning.innerHTML = `
      <h4>Reasoning Patterns Practiced This Shift</h4>
      <ul class="tm-breakdown-list">
        ${snap.reasoningBreakdown
          .map(
            (r) => `<li>
              <span>#${r.meta.number} ${r.meta.name} (${r.meta.levelLabel})</span>
              <span class="tm-tabular">${r.cleared}/${r.total}</span>
            </li>`
          )
          .join('')}
      </ul>
    `;
  } else {
    dom.summaryReasoning.hidden = true;
  }

  setScreen('gameover');
}

// =========================================================================
// EVENT WIRING & KEYBOARD CONTROLS
// =========================================================================
dom.dossierContainer.addEventListener('mouseover', (e) => {
  const el = e.target.closest('.tm-pname[data-pid]');
  if (el) setHighlightedPatient(el.dataset.pid);
});

dom.dossierContainer.addEventListener('mouseout', (e) => {
  const el = e.target.closest('.tm-pname[data-pid]');
  if (el) setHighlightedPatient(null);
});

dom.dossierContainer.addEventListener('click', (e) => {
  const el = e.target.closest('.tm-pname[data-pid]');
  if (!el) return;
  const pid = el.dataset.pid;
  state.pinnedHighlightId = state.pinnedHighlightId === pid ? null : pid;
  setHighlightedPatient(state.pinnedHighlightId);
});

dom.diffCards.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectDifficulty(btn.dataset.difficulty);
  });
});

dom.casesInput.addEventListener('blur', () => {
  readCasesPerShift();
});

dom.nbackLevelBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectNBackLevel(Number(btn.dataset.nback));
  });
});

dom.nbackPremisesBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectPremisesPerTrial(Number(btn.dataset.premises));
  });
});

dom.speedDialBtn.addEventListener('click', () => {
  const nextIdx = SPEED_PRESETS.findIndex((p) => p > state.pace + 0.01);
  state.pace = nextIdx === -1 ? SPEED_PRESETS[0] : SPEED_PRESETS[nextIdx];
  updateSpeedDisplays();
});

dom.titleSpeedSlider.addEventListener('input', () => {
  state.pace = Number(dom.titleSpeedSlider.value);
  updateSpeedDisplays();
});

dom.paceSlider.addEventListener('input', () => {
  state.pace = Number(dom.paceSlider.value);
  updateSpeedDisplays();
});

dom.shortlistCheck.addEventListener('change', () => {
  state.useShortlist = dom.shortlistCheck.checked;
});

dom.startBtn.addEventListener('click', () => startShift());

function openGuideModal() {
  if (!dom.guideModal.hidden) return;
  state.guidePausedFromPlay = state.screen === 'playing';
  if (state.guidePausedFromPlay) {
    clearDebriefTimer();
    scene.setMode('paused');
    state.screen = 'paused';
    dom.body.dataset.state = 'paused';
  }
  dom.guideModal.hidden = false;
}

function closeGuideModal() {
  if (dom.guideModal.hidden) return;
  dom.guideModal.hidden = true;
  if (state.guidePausedFromPlay) {
    state.guidePausedFromPlay = false;
    setScreen('playing');
  }
}

dom.openGuideBtn.addEventListener('click', () => openGuideModal());
if (dom.hudHelpBtn) {
  dom.hudHelpBtn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    openGuideModal();
  });
}
dom.closeGuideBtn.addEventListener('click', () => closeGuideModal());

dom.muteBtn.addEventListener('click', (e) => {
  e.currentTarget.blur();
  const muted = audio.toggleMute();
  dom.muteBtn.setAttribute('aria-pressed', String(muted));
  dom.muteBtn.dataset.muted = String(muted);
  dom.muteBtn.title = muted ? 'Unmute audio (M)' : 'Mute audio (M)';
});

dom.pauseBtn.addEventListener('click', (e) => {
  e.currentTarget.blur();
  if (state.screen === 'playing') {
    clearDebriefTimer();
    setScreen('paused');
  } else if (state.screen === 'paused') {
    setScreen('playing');
  }
});

dom.endRunBtn.addEventListener('click', (e) => {
  e.currentTarget.blur();
  endShiftSummary();
});

dom.resumeBtn.addEventListener('click', () => setScreen('playing'));
dom.restartBtn.addEventListener('click', () => startShift());
dom.returnTitleBtn.addEventListener('click', () => {
  clearDebriefTimer();
  setScreen('title');
});

dom.playAgainBtn.addEventListener('click', () => startShift());
dom.summaryTitleBtn.addEventListener('click', () => setScreen('title'));

window.addEventListener('keydown', (e) => {
  if (!dom.guideModal.hidden) {
    if (e.key === 'Escape') closeGuideModal();
    return;
  }
  if (e.key === '?' && state.screen === 'playing') {
    e.preventDefault();
    openGuideModal();
    return;
  }

  if (state.screen === 'title') {
    if (e.key === 'Enter' || e.key === ' ') {
      if (document.activeElement && ['SELECT', 'INPUT', 'BUTTON'].includes(document.activeElement.tagName)) {
        return;
      }
      e.preventDefault();
      startShift();
    }
    return;
  }

  if (e.key === 'm' || e.key === 'M') {
    const muted = audio.toggleMute();
    dom.muteBtn.setAttribute('aria-pressed', String(muted));
    dom.muteBtn.dataset.muted = String(muted);
    return;
  }

  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    e.preventDefault();
    if (state.screen === 'playing') {
      clearDebriefTimer();
      setScreen('paused');
    } else if (state.screen === 'paused') {
      setScreen('playing');
    }
    return;
  }

  if (state.screen !== 'playing') return;

  if (state.setupMode === 'nback') {
    if (!state.ladderTrial) return;
    const nb = state.ladderTrial.nback;
    if (nb.isEncoding) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleLadderEncodingNext();
      }
      return;
    }

    const key = e.key.toLowerCase();
    const k = nb.premiseCount;
    for (let i = 0; i < k; i++) {
      const [yesK, noK] = LADDER_LINE_KEYS[i];
      if (key === yesK.toLowerCase()) {
        e.preventDefault();
        handleLadderDecision(i, true);
        return;
      }
      if (key === noK.toLowerCase()) {
        e.preventDefault();
        handleLadderDecision(i, false);
        return;
      }
    }
    if (key === 'k') {
      e.preventDefault();
      handleLadderDecision(k, true);
      return;
    }
    if (key === 'l') {
      e.preventDefault();
      handleLadderDecision(k, false);
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      handleLadderDecision(k === 1 ? 0 : k + 1, true);
      return;
    }
    if (key === 'n') {
      e.preventDefault();
      handleLadderDecision(k === 1 ? 0 : k + 1, false);
      return;
    }
    return;
  }

  if (state.debrief) {
    // A focused disclosure or Hold button keeps its native keyboard action.
    if (e.target.closest?.('.tm-cc-why summary, [data-action="hold-debrief"]')) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      advanceStandardTrial();
    }
    return;
  }

  if (e.key >= '1' && e.key <= '9') {
    const idx = Number(e.key) - 1;
    if (PATIENTS[idx]) handlePatientIntervention(PATIENTS[idx].id);
  } else if (e.key === '0') {
    if (PATIENTS[9]) handlePatientIntervention(PATIENTS[9].id);
  }
});

function initFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const modeParam = params.get('mode');
  const tierParam = params.get('tier');

  if (modeParam === 'nback') {
    selectDifficulty('nback');
  } else if (tierParam && DIFFICULTY_TIERS.some((t) => t.id === tierParam)) {
    selectDifficulty(tierParam);
  } else {
    selectDifficulty('zero-to-hero');
  }

  const nParam = Number(params.get('n'));
  if (nParam >= 1 && nParam <= 6) {
    state.nbackLevel = clampNBack(nParam);
  }

  const premisesParam = Number(params.get('premises'));
  if (premisesParam >= 1 && premisesParam <= 6) {
    state.premisesPerTrial = clampPremises(premisesParam);
  }

  const casesParam = Number(params.get('cases'));
  if (casesParam >= 20 && casesParam <= 1000) {
    state.casesPerShift = Math.round(casesParam);
    dom.casesInput.value = String(state.casesPerShift);
  }

  const typeParam = params.get('type');
  const pinnedType = typeParam && REASONING_TYPES[typeParam] ? typeParam : null;
  const forceCoupled = params.get('coupled') === '1';

  updateSetupVisibility();
  scene.startLoop();

  if (params.get('autostart') === '1') {
    startShift({ pinnedReasoningType: pinnedType, forceCoupled });
  } else {
    setScreen('title');
  }
}

initFromUrl();

// Trauma Doctor — Interactive UI controller for all 80 clinical reasoning types across 2 cycles.

import { FAMILIES, REASONING_TYPES, TOTAL_TYPES } from './taxonomy.js';
import {
  FULL_DECK,
  getCase,
  getTypeMeta,
  getOrderedOptions,
  pickHiddenTruth,
  evaluateSingle,
  evaluateMulti,
  evaluateTwoStepCheck,
  evaluateTwoStepInterpretation,
  evaluateCommitThenTest,
  loadProgress,
  saveProgress,
  createInitialProgress,
  recordAttempt,
  getNextDeckIndex,
} from './engine.js';

const el = {
  cycleBadge: document.getElementById('td-cycle-badge'),
  caseCounter: document.getElementById('td-case-counter'),
  masteredCounter: document.getElementById('td-mastered-counter'),
  timerSep: document.getElementById('td-timer-sep'),
  timerReadout: document.getElementById('td-timer-readout'),
  timerBtn: document.getElementById('td-timer-btn'),
  progressBtn: document.getElementById('td-progress-btn'),
  helpBtn: document.getElementById('td-help-btn'),
  phase: document.getElementById('td-phase'),
  caseTitle: document.getElementById('td-case-title'),
  replayTag: document.getElementById('td-replay-tag'),
  clues: document.getElementById('td-clues'),
  reveal: document.getElementById('td-reveal'),
  revealLabel: document.getElementById('td-reveal-label'),
  revealText: document.getElementById('td-reveal-text'),
  decision: document.querySelector('.td-decision'),
  question: document.getElementById('td-question'),
  multiHint: document.getElementById('td-multi-hint'),
  options: document.getElementById('td-options'),
  submitRow: document.getElementById('td-submit-row'),
  submitBtn: document.getElementById('td-submit-btn'),
  feedback: document.getElementById('td-feedback'),
  verdict: document.getElementById('td-verdict'),
  typeReveal: document.getElementById('td-type-reveal'),
  choiceNote: document.getElementById('td-fb-choice-note'),
  fbText: document.getElementById('td-fb-text'),
  nextBtn: document.getElementById('td-next-btn'),
  replayBtn: document.getElementById('td-replay-btn'),
  progressModal: document.getElementById('td-progress-modal'),
  progressClose: document.getElementById('td-progress-close'),
  progressBody: document.getElementById('td-progress-body'),
  helpModal: document.getElementById('td-help-modal'),
  helpClose: document.getElementById('td-help-close'),
};

let progress = loadProgress();

const state = {
  caseItem: null,
  isReplay: false,
  step: 1, // 1 or 2 for two-step / commit-then-test
  hiddenTruth: null,
  step1Choice: null,
  step1Eval: null,
  selectedMulti: new Set(),
  answered: false,
  lastResult: null,
  renderedOptions: [],
  elapsedSeconds: 0,
  timerInterval: null,
  customJump: false, // true when loaded via ?type= or Progress picker
};

// ── Optional subtle WebAudio chime (silent if AudioContext blocked) ──────────

let audioCtx = null;
function playTone(good) {
  if (!progress.soundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    const now = audioCtx.currentTime;
    osc.frequency.setValueAtTime(good ? 520 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(good ? 680 : 210, now + 0.11);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // Ignore audio errors
  }
}

// ── Optional Timer (Default OFF) ─────────────────────────────────────────────

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

function resetTimer() {
  stopTimer();
  state.elapsedSeconds = 0;
  el.timerReadout.textContent = formatTime(0);
  if (progress.timerEnabled && !state.answered) {
    state.timerInterval = setInterval(() => {
      state.elapsedSeconds += 1;
      el.timerReadout.textContent = formatTime(state.elapsedSeconds);
    }, 1000);
  }
}

function syncTimerUI() {
  const on = Boolean(progress.timerEnabled);
  el.timerBtn.setAttribute('aria-pressed', String(on));
  el.timerBtn.textContent = on ? 'Timer: On' : 'Timer: Off';
  el.timerSep.hidden = !on;
  el.timerReadout.hidden = !on;
  if (on && !state.answered && !state.timerInterval) {
    state.timerInterval = setInterval(() => {
      state.elapsedSeconds += 1;
      el.timerReadout.textContent = formatTime(state.elapsedSeconds);
    }, 1000);
  } else if (!on) {
    stopTimer();
  }
}

// ── Case Loading & Rendering ─────────────────────────────────────────────────

function loadCase(caseItem, { isReplay = false, truthIndex = null, customJump = false } = {}) {
  state.caseItem = caseItem;
  state.isReplay = Boolean(isReplay && caseItem.replay);
  state.step = 1;
  state.step1Choice = null;
  state.step1Eval = null;
  state.selectedMulti = new Set();
  state.answered = false;
  state.lastResult = null;
  state.customJump = customJump;

  // Fix hidden truth BEFORE player picks Step 1 in two-step cases
  if (caseItem.kind === 'two-step') {
    const seed = truthIndex !== null ? truthIndex : progress.truthToggle;
    state.hiddenTruth = pickHiddenTruth(caseItem, seed);
  } else {
    state.hiddenTruth = null;
  }

  resetTimer();
  render();
}

function renderTopBar() {
  const c = state.caseItem;
  const cycle = c ? c.cycle : 1;
  const deckPosInCycle = (progress.index % TOTAL_TYPES) + 1;
  el.cycleBadge.textContent = `Cycle ${cycle}`;
  el.caseCounter.textContent = `Case ${deckPosInCycle}/${TOTAL_TYPES}`;
  el.masteredCounter.textContent = `${progress.masteredTypes.length}/${TOTAL_TYPES} types`;
  syncTimerUI();
}

function renderClues() {
  const c = state.caseItem;
  const activeClues = state.isReplay && c.replay ? c.replay.clues : c.clues;
  const changedIdx = state.isReplay && c.replay ? c.replay.changedClueIndex : -1;

  el.phase.textContent = c.phase;
  el.caseTitle.textContent = c.title;
  el.replayTag.hidden = !state.isReplay;

  el.clues.innerHTML = '';
  activeClues.forEach((text, idx) => {
    const li = document.createElement('li');
    li.className = 'td-clue' + (idx === changedIdx ? ' td-clue-changed' : '');
    const num = document.createElement('span');
    num.className = 'td-clue-num';
    num.textContent = `${idx + 1}.`;
    const body = document.createElement('span');
    body.textContent = text;
    li.append(num, body);
    el.clues.appendChild(li);
  });

  // Show Step 2 bedside reveal if we are on Step 2
  if (state.step === 2 && (c.kind === 'two-step' || c.kind === 'commit-then-test')) {
    el.reveal.hidden = false;
    el.revealLabel.textContent =
      c.kind === 'commit-then-test' ? 'Your lean — now challenge it' : 'Bedside observation';
    el.revealText.textContent =
      c.kind === 'commit-then-test'
        ? c.step1.reveal[state.step1Choice] || ''
        : state.step1Eval
          ? state.step1Eval.revealedText
          : '';
  } else {
    el.reveal.hidden = true;
    el.revealText.textContent = '';
  }
}

function getActiveOptionsAndQuestion() {
  const c = state.caseItem;
  if (state.isReplay && c.replay) {
    const opts = c.replay.options || c.options;
    return {
      question: c.replay.prompt || c.question,
      options: getOrderedOptions(c, opts, 'replay', c.fixedOrder ? true : null),
      isMulti: false,
      maxSelect: 1,
    };
  }
  if (c.kind === 'two-step') {
    if (state.step === 1) {
      return {
        question: c.question,
        options: getOrderedOptions(c, c.step1.options, 'step1', c.step1.fixedOrder ?? true),
        isMulti: false,
        maxSelect: 1,
      };
    }
    return {
      question: c.step2.question,
      options: getOrderedOptions(c, c.step2.options, 'step2', c.step2.fixedOrder ?? true),
      isMulti: false,
      maxSelect: 1,
    };
  }
  if (c.kind === 'commit-then-test') {
    if (state.step === 1) {
      return {
        question: c.question,
        options: getOrderedOptions(c, c.step1.options, 'commit1', c.step1.fixedOrder ?? true),
        isMulti: false,
        maxSelect: 1,
      };
    }
    return {
      question: c.step2.question,
      options: getOrderedOptions(c, c.step2.options, 'commit2', c.step2.fixedOrder ?? true),
      isMulti: false,
      maxSelect: 1,
    };
  }
  if (c.kind === 'multi') {
    return {
      question: c.question,
      options: getOrderedOptions(c, c.options, 'multi', c.fixedOrder ?? false),
      isMulti: true,
      maxSelect: c.maxSelect || null,
    };
  }
  return {
    question: c.question,
    options: getOrderedOptions(c, c.options, 'single', c.fixedOrder ?? false),
    isMulti: false,
    maxSelect: 1,
  };
}

function renderDecision() {
  const c = state.caseItem;
  const { question, options, isMulti, maxSelect } = getActiveOptionsAndQuestion();
  state.renderedOptions = options;

  el.decision.classList.toggle('is-answered', state.answered);
  el.question.textContent = question;

  if (isMulti && !state.answered) {
    const count = state.selectedMulti.size;
    el.multiHint.hidden = false;
    el.multiHint.textContent = maxSelect
      ? `Selected ${count} of ${maxSelect} — tap choices, then confirm.`
      : `Selected ${count} — tap all that apply, then confirm.`;
  } else {
    el.multiHint.hidden = true;
  }

  el.options.innerHTML = '';
  const correctIds = state.lastResult && state.lastResult.correctIds ? state.lastResult.correctIds : [];
  const validSet0 =
    state.lastResult && state.lastResult.validSets && state.lastResult.validSets[0]
      ? state.lastResult.validSets[0]
      : [];

  options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'td-opt';
    btn.dataset.optionId = opt.id;
    btn.disabled = state.answered;

    if (isMulti && !state.answered && state.selectedMulti.has(opt.id)) {
      btn.classList.add('td-opt-selected');
      btn.setAttribute('aria-pressed', 'true');
    } else if (isMulti) {
      btn.setAttribute('aria-pressed', 'false');
    }

    if (state.answered) {
      const wasPicked = isMulti
        ? state.selectedMulti.has(opt.id)
        : state.lastResult && state.lastResult.pickedId === opt.id;
      const isRightOpt = isMulti
        ? validSet0.includes(opt.id)
        : correctIds.includes(opt.id);

      if (wasPicked && state.lastResult.isCorrect) {
        btn.classList.add('td-opt-correct');
      } else if (wasPicked && !state.lastResult.isCorrect) {
        btn.classList.add('td-opt-wrong');
      } else if (!state.lastResult.isCorrect && isRightOpt) {
        btn.classList.add('td-opt-correct');
      } else {
        btn.classList.add('td-opt-muted');
      }
    }

    const key = document.createElement('span');
    key.className = 'td-opt-key';
    key.textContent = `${idx + 1}`;
    const label = document.createElement('span');
    label.textContent = opt.label;
    btn.append(key, label);

    btn.addEventListener('click', () => handleOptionPick(opt.id));
    el.options.appendChild(btn);
  });

  if (isMulti && !state.answered) {
    el.submitRow.hidden = false;
    el.submitBtn.disabled = state.selectedMulti.size === 0;
    const count = state.selectedMulti.size;
    el.submitBtn.textContent = maxSelect
      ? `Confirm selection (${count}/${maxSelect})`
      : `Confirm selection (${count})`;
  } else {
    el.submitRow.hidden = true;
  }

  // Feedback area (taxonomy name revealed ONLY here!)
  if (state.answered && state.lastResult) {
    const res = state.lastResult;
    const meta = res.typeMeta || getTypeMeta(c.typeNumber);
    el.feedback.hidden = false;
    el.feedback.classList.toggle('is-good', Boolean(res.isCorrect));
    el.feedback.classList.toggle('is-bad', !res.isCorrect);

    if (c.kind === 'two-step') {
      const checkLabel = res.isCheckStrong ? 'Strong check' : 'Weak check';
      const interpLabel = res.isInterpretationCorrect ? 'Sound interpretation' : 'Missed interpretation';
      el.verdict.textContent = `${checkLabel} · ${interpLabel}`;
    } else if (state.isReplay) {
      el.verdict.textContent = res.isCorrect ? 'Replay nailed' : 'Check the changed clue';
    } else {
      el.verdict.textContent = res.isCorrect ? 'Sound call' : 'Re-check the clinical link';
    }

    el.typeReveal.textContent = `#${String(meta.number).padStart(2, '0')} ${meta.name}`;

    // Show concise picked/correct summary when options collapse on compact screens
    if (res.choiceSummary) {
      el.choiceNote.hidden = false;
      el.choiceNote.textContent = res.choiceSummary;
    } else {
      el.choiceNote.hidden = true;
    }

    el.fbText.textContent = res.explanation;

    // Show optional unscored 1-Clue Replay button when available and not already in replay
    const canReplay = Boolean(c.replay) && !state.isReplay;
    el.replayBtn.hidden = !canReplay;
    el.nextBtn.textContent = state.isReplay ? 'Next case' : 'Next case';
  } else {
    el.feedback.hidden = true;
  }
}

function render() {
  renderTopBar();
  renderClues();
  renderDecision();
}

// ── Interactions ─────────────────────────────────────────────────────────────

function buildChoiceSummary(pickedLabel, isCorrect, correctLabels) {
  if (isCorrect) return `You chose: ${pickedLabel}`;
  const best = correctLabels.length ? ` · Best: ${correctLabels.join(' / ')}` : '';
  return `You chose: ${pickedLabel}${best}`;
}

function finishAttempt(result, pickedId, pickedLabel, correctLabels) {
  stopTimer();
  state.answered = true;
  state.lastResult = {
    ...result,
    pickedId,
    choiceSummary: buildChoiceSummary(pickedLabel, result.isCorrect, correctLabels),
  };
  progress = recordAttempt(progress, state.caseItem, result);
  saveProgress(progress);
  playTone(Boolean(result.isCorrect));
  render();
  el.nextBtn.focus({ preventScroll: true });
}

function handleOptionPick(optionId) {
  if (state.answered) return;
  const c = state.caseItem;

  // Replay mode is always single choice
  if (state.isReplay && c.replay) {
    const res = evaluateSingle(c, optionId, true);
    const opts = c.replay.options || c.options;
    const picked = opts.find((o) => o.id === optionId);
    const best = opts.filter((o) => res.correctIds.includes(o.id)).map((o) => o.label);
    finishAttempt(res, optionId, picked ? picked.label : optionId, best);
    return;
  }

  if (c.kind === 'multi') {
    if (state.selectedMulti.has(optionId)) {
      state.selectedMulti.delete(optionId);
    } else {
      if (c.maxSelect && state.selectedMulti.size >= c.maxSelect) {
        const first = state.selectedMulti.values().next().value;
        state.selectedMulti.delete(first);
      }
      state.selectedMulti.add(optionId);
    }
    renderDecision();
    return;
  }

  if (c.kind === 'two-step') {
    if (state.step === 1) {
      state.step1Choice = optionId;
      state.step1Eval = evaluateTwoStepCheck(c, optionId, state.hiddenTruth);
      state.step = 2;
      render();
      return;
    }
    const res = evaluateTwoStepInterpretation(c, state.step1Choice, state.hiddenTruth, optionId);
    const picked = c.step2.options.find((o) => o.id === optionId);
    const best = c.step2.options.filter((o) => res.correctIds.includes(o.id)).map((o) => o.label);
    finishAttempt(res, optionId, picked ? picked.label : optionId, best);
    return;
  }

  if (c.kind === 'commit-then-test') {
    if (state.step === 1) {
      state.step1Choice = optionId;
      state.step = 2;
      render();
      return;
    }
    const res = evaluateCommitThenTest(c, state.step1Choice, optionId);
    const picked = c.step2.options.find((o) => o.id === optionId);
    const best = c.step2.options.filter((o) => res.correctIds.includes(o.id)).map((o) => o.label);
    finishAttempt(res, optionId, picked ? picked.label : optionId, best);
    return;
  }

  // Standard single-choice case
  const res = evaluateSingle(c, optionId, false);
  const picked = c.options.find((o) => o.id === optionId);
  const best = c.options.filter((o) => res.correctIds.includes(o.id)).map((o) => o.label);
  finishAttempt(res, optionId, picked ? picked.label : optionId, best);
}

function handleMultiSubmit() {
  if (state.answered || state.selectedMulti.size === 0) return;
  const c = state.caseItem;
  const pickedIds = Array.from(state.selectedMulti);
  const res = evaluateMulti(c, pickedIds);
  const pickedLabels = c.options
    .filter((o) => pickedIds.includes(o.id))
    .map((o) => o.label)
    .join(' + ');
  const bestLabels =
    c.validSets && c.validSets[0]
      ? [
          c.options
            .filter((o) => c.validSets[0].includes(o.id))
            .map((o) => o.label)
            .join(' + '),
        ]
      : [];
  finishAttempt(res, pickedIds.join(','), pickedLabels, bestLabels);
}

function handleNextCase() {
  if (!state.customJump) {
    progress.index = getNextDeckIndex(progress);
    saveProgress(progress);
  }
  loadCase(FULL_DECK[progress.index]);
}

function handleReplay() {
  if (!state.caseItem || !state.caseItem.replay) return;
  loadCase(state.caseItem, { isReplay: true, customJump: state.customJump });
}

// ── Progress Modal ───────────────────────────────────────────────────────────

function openProgressModal() {
  const overallAcc = progress.overall.total
    ? Math.round((100 * progress.overall.correct) / progress.overall.total)
    : 0;
  const invAcc = progress.investigation.total
    ? Math.round((100 * progress.investigation.strong) / progress.investigation.total)
    : null;
  const interpAcc = progress.interpretation.total
    ? Math.round((100 * progress.interpretation.correct) / progress.interpretation.total)
    : null;

  let html = `
    <div class="td-stats-row">
      <div class="td-stat-box">
        <span class="td-stat-label">Skills Mastered</span>
        <span class="td-stat-val">${progress.masteredTypes.length} / ${TOTAL_TYPES}</span>
      </div>
      <div class="td-stat-box">
        <span class="td-stat-label">Overall Accuracy</span>
        <span class="td-stat-val">${overallAcc}% (${progress.overall.correct}/${progress.overall.total})</span>
      </div>
      <div class="td-stat-box">
        <span class="td-stat-label">Check Selection (2-Step)</span>
        <span class="td-stat-val">${invAcc !== null ? `${invAcc}% (${progress.investigation.strong}/${progress.investigation.total})` : '—'}</span>
      </div>
      <div class="td-stat-box">
        <span class="td-stat-label">Interpretation (2-Step)</span>
        <span class="td-stat-val">${interpAcc !== null ? `${interpAcc}% (${progress.interpretation.correct}/${progress.interpretation.total})` : '—'}</span>
      </div>
    </div>
    <p style="margin:0 0 12px 0;color:var(--text-dim);font-size:15px;">Tap any reasoning skill below to practice its clinical case directly (Cycle 1 or Cycle 2).</p>
  `;

  for (const fam of FAMILIES) {
    const types = REASONING_TYPES.filter((t) => t.familyId === fam.id);
    const doneInFam = types.filter((t) => progress.masteredTypes.includes(t.number)).length;
    html += `<div class="td-fam-block"><h3 class="td-fam-title">${fam.number}. ${fam.name} (${doneInFam}/${types.length})</h3><div class="td-type-grid">`;
    for (const t of types) {
      const mastered = progress.masteredTypes.includes(t.number);
      const pad = String(t.number).padStart(2, '0');
      html += `<button type="button" class="td-type-btn${mastered ? ' is-mastered' : ''}" data-jump-type="${t.number}">
        <span>${pad}. ${t.name}</span>
        <span class="td-type-mark">${mastered ? 'Done' : 'Open'}</span>
      </button>`;
    }
    html += `</div></div>`;
  }

  html += `
    <div class="td-modal-foot">
      <button type="button" class="td-ctl" id="td-sound-toggle">Sound: ${progress.soundEnabled ? 'On' : 'Off'}</button>
      <button type="button" class="td-ctl" id="td-reset-progress">Reset Progress</button>
    </div>
  `;

  el.progressBody.innerHTML = html;
  el.progressModal.hidden = false;

  el.progressBody.querySelectorAll('[data-jump-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const num = Number(btn.getAttribute('data-jump-type'));
      const c1 = getCase(num, 1);
      const c2 = getCase(num, 2);
      const useC2 = c1 && progress.completedIds.includes(c1.id) && c2;
      closeModals();
      loadCase(useC2 ? c2 : c1, { customJump: true });
    });
  });

  const soundBtn = document.getElementById('td-sound-toggle');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      progress.soundEnabled = !progress.soundEnabled;
      saveProgress(progress);
      soundBtn.textContent = `Sound: ${progress.soundEnabled ? 'On' : 'Off'}`;
    });
  }

  const resetBtn = document.getElementById('td-reset-progress');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      progress = createInitialProgress();
      saveProgress(progress);
      closeModals();
      loadCase(FULL_DECK[0]);
    });
  }
}

function closeModals() {
  el.progressModal.hidden = true;
  el.helpModal.hidden = true;
}

// ── Event Listeners ──────────────────────────────────────────────────────────

el.submitBtn.addEventListener('click', handleMultiSubmit);
el.nextBtn.addEventListener('click', handleNextCase);
el.replayBtn.addEventListener('click', handleReplay);

el.timerBtn.addEventListener('click', () => {
  progress.timerEnabled = !progress.timerEnabled;
  saveProgress(progress);
  syncTimerUI();
});

el.progressBtn.addEventListener('click', openProgressModal);
el.progressClose.addEventListener('click', closeModals);
el.helpBtn.addEventListener('click', () => {
  el.helpModal.hidden = false;
});
el.helpClose.addEventListener('click', closeModals);

el.progressModal.addEventListener('click', (e) => {
  if (e.target === el.progressModal) closeModals();
});
el.helpModal.addEventListener('click', (e) => {
  if (e.target === el.helpModal) closeModals();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModals();
    return;
  }
  if (!el.progressModal.hidden || !el.helpModal.hidden) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;

  const k = e.key.toLowerCase();
  if (k === 't') {
    progress.timerEnabled = !progress.timerEnabled;
    saveProgress(progress);
    syncTimerUI();
    return;
  }

  if (state.answered) {
    if (k === 'enter' || k === ' ') {
      e.preventDefault();
      handleNextCase();
    } else if (k === 'r' && state.caseItem && state.caseItem.replay && !state.isReplay) {
      e.preventDefault();
      handleReplay();
    }
    return;
  }

  if (['1', '2', '3', '4'].includes(k)) {
    const idx = Number(k) - 1;
    if (state.renderedOptions[idx]) {
      e.preventDefault();
      handleOptionPick(state.renderedOptions[idx].id);
    }
    return;
  }

  if (k === 'enter' && state.caseItem && state.caseItem.kind === 'multi' && state.selectedMulti.size > 0) {
    e.preventDefault();
    handleMultiSubmit();
  }
});

// ── Boot directly onto Patient 1 (or URL query ?type=N&cycle=1|2&replay=1&truth=0|1) ─

function boot() {
  const params = new URLSearchParams(window.location.search);
  const typeParam = Number(params.get('type'));
  const cycleParam = Number(params.get('cycle')) === 2 ? 2 : 1;
  const replayParam = params.get('replay') === '1';
  const truthParam = params.has('truth') ? Number(params.get('truth')) : null;

  if (typeParam >= 1 && typeParam <= TOTAL_TYPES) {
    const specific = getCase(typeParam, cycleParam);
    if (specific) {
      loadCase(specific, { isReplay: replayParam, truthIndex: truthParam, customJump: true });
      return;
    }
  }

  const startIndex = Math.max(0, Math.min(FULL_DECK.length - 1, progress.index || 0));
  loadCase(FULL_DECK[startIndex], { truthIndex: truthParam });
}

boot();

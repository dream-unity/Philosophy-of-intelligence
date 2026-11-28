// Trauma Doctor — Pure headless clinical reasoning engine, 80-type rotation, evaluators, and bank audit.

import { FAMILIES, FAMILY_BY_ID, REASONING_TYPES, TYPE_BY_NUMBER, TOTAL_TYPES } from './taxonomy.js';
import { CASES_F1 } from './cases-f1.js';
import { CASES_F2 } from './cases-f2.js';
import { CASES_F3 } from './cases-f3.js';
import { CASES_F4 } from './cases-f4.js';
import { CASES_F5 } from './cases-f5.js';
import { CASES_F6 } from './cases-f6.js';
import { CASES_F7 } from './cases-f7.js';
import { CASES_F8 } from './cases-f8.js';

export const ALL_CASES = [
  ...CASES_F1,
  ...CASES_F2,
  ...CASES_F3,
  ...CASES_F4,
  ...CASES_F5,
  ...CASES_F6,
  ...CASES_F7,
  ...CASES_F8,
];

export const CASE_BY_ID = Object.fromEntries(ALL_CASES.map((c) => [c.id, c]));

export function getCase(typeNumber, cycle = 1) {
  const pad = String(typeNumber).padStart(2, '0');
  return CASE_BY_ID[`t${pad}-c${cycle}`] || null;
}

export function getTypeMeta(typeNumber) {
  const type = TYPE_BY_NUMBER[typeNumber];
  if (!type) return null;
  const family = FAMILY_BY_ID[type.familyId];
  return { ...type, familyName: family ? family.name : '', familyShort: family ? family.shortName : '' };
}

// Deterministic hash for stable per-case option shuffling & hidden-truth selection
export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function deterministicShuffle(items, seedStr) {
  const arr = items.slice();
  let state = hashString(seedStr) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const EXACT_FIXED_IDS = new Set(['t11-c1', 't08-c1']);
const TRAILING_ANCHOR_RE = /^(both|neither|either|same|exact same|still equally|leaves both|no |none)/i;

export function getOrderedOptions(caseItem, options, seedSuffix = '', fixedOverride = null) {
  const list = (options || caseItem.options || []).slice();
  if (list.length <= 1) return list;

  // Step 1 / Step 2 of two-step & commit-then-test, and Calibration Cases 1 & 3 keep exact order
  if (
    EXACT_FIXED_IDS.has(caseItem.id) ||
    seedSuffix === 'step1' ||
    seedSuffix === 'step2' ||
    seedSuffix === 'commit1' ||
    seedSuffix === 'commit2'
  ) {
    return list;
  }

  // If the last option is a trailing anchor ("Both", "Neither", "Either", "Same..."), keep anchor last and shuffle peers
  const last = list[list.length - 1];
  if (TRAILING_ANCHOR_RE.test(last.label.trim()) && list.length >= 3) {
    const head = deterministicShuffle(list.slice(0, -1), `${caseItem.id}:${seedSuffix}`);
    return [...head, last];
  }

  if (fixedOverride === true && !caseItem.fixedOrder) return list;
  return deterministicShuffle(list, `${caseItem.id}:${seedSuffix}`);
}

/**
 * Interleaves all 8 families so consecutive cases switch families AND reasoning types,
 * visiting all 80 types in Cycle 1 before repeating any primary type, starting directly
 * on Calibration Case 1 (#11 Deductive — Jo & Sam), followed closely by #04 (Lee's double
 * vision) and #08 (Mara's son) in the opening shift.
 */
export function buildInterleavedTypeOrder(cycle = 1) {
  // Group type numbers by family (1..8)
  const queues = FAMILIES.map((fam) =>
    REASONING_TYPES.filter((t) => t.familyId === fam.id).map((t) => t.number)
  );

  // For Cycle 1, lead with the 3 calibration cases interleaved across different families:
  // Opening: #11 (Logical - Jo & Sam), #04 (Diagnostic - Lee's double vision),
  // #25 (Relational - baseline change), #33 (Predictive), #43 (Strategic),
  // #53 (Creative), #65 (Social/Ethical), #71 (Metacognitive), then #08 (Forensic - Mara's son).
  if (cycle === 1) {
    const pinnedFirst = [11, 4, 25, 33, 43, 53, 65, 71, 8];
    const used = new Set(pinnedFirst);
    const remQueues = queues.map((q) => q.filter((n) => !used.has(n)));
    const result = [...pinnedFirst];
    let guard = 0;
    while (result.length < TOTAL_TYPES && guard < 200) {
      guard++;
      for (let f = 0; f < remQueues.length; f++) {
        // Rotate family pick so consecutive items never share a family when possible
        const famIdx = (f + 1) % remQueues.length;
        if (remQueues[famIdx].length > 0) {
          const next = remQueues[famIdx].shift();
          result.push(next);
        }
      }
    }
    return result;
  }

  // Cycle 2: reverse each family queue and start on a different family offset
  const revQueues = queues.map((q) => q.slice().reverse());
  const result = [];
  let guard = 0;
  while (result.length < TOTAL_TYPES && guard < 200) {
    guard++;
    for (let f = 0; f < revQueues.length; f++) {
      const famIdx = (f + 3) % revQueues.length;
      if (revQueues[famIdx].length > 0) {
        result.push(revQueues[famIdx].shift());
      }
    }
  }
  return result;
}

export const CYCLE1_ORDER = buildInterleavedTypeOrder(1).map((n) => getCase(n, 1));
export const CYCLE2_ORDER = buildInterleavedTypeOrder(2).map((n) => getCase(n, 2));
export const FULL_DECK = [...CYCLE1_ORDER, ...CYCLE2_ORDER];

// ── Evaluators ───────────────────────────────────────────────────────────────

export function evaluateSingle(caseItem, optionId, isReplay = false) {
  const target = isReplay && caseItem.replay ? caseItem.replay : caseItem;
  const correctList = target.correct || [];
  const isCorrect = correctList.includes(optionId);
  const feedbackMap = target.feedback || {};
  const explanation =
    feedbackMap[optionId] ||
    (isCorrect ? 'Sound clinical reasoning.' : 'Check how the clues relate to the question.');
  return {
    isCorrect,
    explanation,
    correctIds: correctList.slice(),
    typeMeta: getTypeMeta(caseItem.typeNumber),
    isReplay,
  };
}

export function normalizeSet(ids) {
  return [...new Set(ids)].sort().join('|');
}

export function evaluateMulti(caseItem, selectedIds) {
  const pickedNorm = normalizeSet(selectedIds || []);
  const validNorms = (caseItem.validSets || []).map((s) => normalizeSet(s));
  const isCorrect = validNorms.includes(pickedNorm);
  const explanation = isCorrect ? caseItem.feedback.correct : caseItem.feedback.wrong;
  return {
    isCorrect,
    explanation,
    validSets: caseItem.validSets || [],
    typeMeta: getTypeMeta(caseItem.typeNumber),
    isReplay: false,
  };
}

/**
 * Fix hidden truth BEFORE player picks Step 1 in a two-step branching case.
 * Pass truthIndex (0 or 1) explicitly in tests, or derive deterministically / via RNG.
 */
export function pickHiddenTruth(caseItem, seedOrRng = 0) {
  const truths = caseItem.hiddenTruths || [];
  if (truths.length === 0) return null;
  if (typeof seedOrRng === 'number') {
    const idx = Math.abs(Math.floor(seedOrRng)) % truths.length;
    return truths[idx];
  }
  const idx = hashString(`${caseItem.id}:${seedOrRng}`) % truths.length;
  return truths[idx];
}

export function evaluateTwoStepCheck(caseItem, checkId, hiddenTruth) {
  const opt = (caseItem.step1.options || []).find((o) => o.id === checkId);
  const truthId = hiddenTruth ? hiddenTruth.id : '';
  const revealByCheck = caseItem.step1.reveal[checkId];
  const revealedText =
    typeof revealByCheck === 'string'
      ? revealByCheck
      : revealByCheck && revealByCheck[truthId]
        ? revealByCheck[truthId]
        : '';
  const checkQuality = opt ? opt.quality || 'best' : 'weak';
  const checkFeedback =
    (caseItem.step1.checkFeedback && caseItem.step1.checkFeedback[checkId]) || '';
  return {
    checkId,
    checkQuality,
    isStrongCheck: checkQuality === 'best',
    revealedText,
    checkFeedback,
    truthId,
  };
}

export function evaluateTwoStepInterpretation(caseItem, checkId, hiddenTruth, interpId) {
  const truthId = hiddenTruth ? hiddenTruth.id : '';
  const pathKey = `${checkId}:${truthId}`;
  const correctList =
    (caseItem.step2.correctByPath && caseItem.step2.correctByPath[pathKey]) || [];
  const isInterpretationCorrect = correctList.includes(interpId);
  const checkOpt = (caseItem.step1.options || []).find((o) => o.id === checkId);
  const isCheckStrong = checkOpt ? checkOpt.quality === 'best' : false;
  const checkFeedback =
    (caseItem.step1.checkFeedback && caseItem.step1.checkFeedback[checkId]) || '';
  const pathFb =
    (caseItem.step2.feedbackByPath && caseItem.step2.feedbackByPath[pathKey]) || null;
  const interpFeedback = pathFb
    ? isInterpretationCorrect
      ? pathFb.right
      : pathFb.wrong
    : isInterpretationCorrect
      ? 'Accurate interpretation of the observed result.'
      : 'Match your conclusion strictly to what the check actually separated.';

  return {
    isCheckStrong,
    isInterpretationCorrect,
    isCorrect: isInterpretationCorrect, // Credited honestly even after an uninformative check
    checkFeedback,
    interpFeedback,
    explanation: `${checkFeedback} ${interpFeedback}`.trim(),
    correctIds: correctList.slice(),
    typeMeta: getTypeMeta(caseItem.typeNumber),
    isReplay: false,
  };
}

export function evaluateCommitThenTest(caseItem, commitId, testId) {
  const correctList =
    (caseItem.step2.correctByCommit && caseItem.step2.correctByCommit[commitId]) || [];
  const isCorrect = correctList.includes(testId);
  const fbMap =
    (caseItem.step2.feedbackByCommit && caseItem.step2.feedbackByCommit[commitId]) || {};
  const explanation =
    fbMap[testId] ||
    (isCorrect
      ? 'Strong anti-anchoring check targeting your own lean.'
      : 'Choose the check that challenges your own lean rather than confirming it.');
  return {
    commitId,
    testId,
    isCorrect,
    explanation,
    correctIds: correctList.slice(),
    typeMeta: getTypeMeta(caseItem.typeNumber),
    isReplay: false,
  };
}

// ── Progress Persistence ─────────────────────────────────────────────────────

const STORAGE_KEY = 'trauma_doctor_progress_v11';

export function createInitialProgress() {
  return {
    index: 0, // 0..159 in FULL_DECK
    completedIds: [],
    masteredTypes: [], // typeNumbers solved accurately on first-try or replay-free attempt
    typeStats: {}, // { [typeNumber]: { attempts, correct } }
    investigation: { strong: 0, total: 0 },
    interpretation: { correct: 0, total: 0 },
    overall: { correct: 0, total: 0 },
    streak: 0,
    bestStreak: 0,
    timerEnabled: false, // Default OFF per spec: give people time to think
    soundEnabled: true,
    truthToggle: 0, // Rotates hidden truth fairly across sessions
  };
}

export function loadProgress(storage = null) {
  const store = storage || (typeof window !== 'undefined' ? window.localStorage : null);
  const base = createInitialProgress();
  if (!store) return base;
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      investigation: { ...base.investigation, ...(parsed.investigation || {}) },
      interpretation: { ...base.interpretation, ...(parsed.interpretation || {}) },
      overall: { ...base.overall, ...(parsed.overall || {}) },
      typeStats: { ...(parsed.typeStats || {}) },
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      masteredTypes: Array.isArray(parsed.masteredTypes) ? parsed.masteredTypes : [],
    };
  } catch {
    return base;
  }
}

export function saveProgress(progress, storage = null) {
  const store = storage || (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore private-mode storage failures
  }
}

export function recordAttempt(progress, caseItem, result) {
  if (result.isReplay) return progress; // 1-clue replays are unscored practice
  const next = {
    ...progress,
    completedIds: progress.completedIds.includes(caseItem.id)
      ? progress.completedIds.slice()
      : [...progress.completedIds, caseItem.id],
    masteredTypes: progress.masteredTypes.slice(),
    typeStats: { ...progress.typeStats },
    investigation: { ...progress.investigation },
    interpretation: { ...progress.interpretation },
    overall: { ...progress.overall },
  };

  const tKey = String(caseItem.typeNumber);
  const prevType = next.typeStats[tKey] || { attempts: 0, correct: 0 };
  const countedCorrect = Boolean(result.isCorrect);

  next.typeStats[tKey] = {
    attempts: prevType.attempts + 1,
    correct: prevType.correct + (countedCorrect ? 1 : 0),
  };

  next.overall.total += 1;
  if (countedCorrect) {
    next.overall.correct += 1;
    next.streak += 1;
    if (next.streak > next.bestStreak) next.bestStreak = next.streak;
    if (!next.masteredTypes.includes(caseItem.typeNumber)) {
      next.masteredTypes.push(caseItem.typeNumber);
    }
  } else {
    next.streak = 0;
  }

  if (caseItem.kind === 'two-step') {
    next.investigation.total += 1;
    if (result.isCheckStrong) next.investigation.strong += 1;
    next.interpretation.total += 1;
    if (result.isInterpretationCorrect) next.interpretation.correct += 1;
  }

  next.truthToggle = (next.truthToggle + 1) % 1000;
  return next;
}

export function getNextDeckIndex(progress) {
  return (progress.index + 1) % FULL_DECK.length;
}

// ── Self-Audit Metrics (Section 6) ───────────────────────────────────────────

export function countWords(text) {
  if (!text) return 0;
  const trimmed = String(text).trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function percentile(sortedNums, p) {
  if (!sortedNums.length) return 0;
  const idx = Math.min(sortedNums.length - 1, Math.floor((p / 100) * (sortedNums.length - 1)));
  return sortedNums[idx];
}

export function auditCaseBank() {
  const promptWordCounts = [];
  const questionWordCounts = [];
  const feedbackWordCounts = [];
  const typesCycle1 = new Set();
  const typesCycle2 = new Set();
  let singleTotal = 0;
  let longestIsCorrect = 0;
  const shuffledCorrectPositions = [0, 0, 0, 0];
  let replayCount = 0;
  let twoStepCount = 0;
  let commitTestCount = 0;
  let multiCount = 0;

  for (const c of ALL_CASES) {
    if (c.cycle === 1) typesCycle1.add(c.typeNumber);
    if (c.cycle === 2) typesCycle2.add(c.typeNumber);
    if (c.replay) replayCount++;
    if (c.kind === 'two-step') twoStepCount++;
    if (c.kind === 'commit-then-test') commitTestCount++;
    if (c.kind === 'multi') multiCount++;

    const promptText = `${c.clues.join(' ')} ${c.question}`;
    promptWordCounts.push(countWords(promptText));
    questionWordCounts.push(countWords(c.question));

    if (c.kind === 'single') {
      singleTotal++;
      const maxLen = Math.max(...c.options.map((o) => o.label.length));
      const correctOpt = c.options.find((o) => c.correct.includes(o.id));
      if (correctOpt && correctOpt.label.length === maxLen) {
        longestIsCorrect++;
      }
      const ordered = getOrderedOptions(c, c.options, 'audit');
      const pos = ordered.findIndex((o) => c.correct.includes(o.id));
      if (pos >= 0 && pos < shuffledCorrectPositions.length) {
        shuffledCorrectPositions[pos]++;
      }
      for (const fb of Object.values(c.feedback || {})) {
        feedbackWordCounts.push(countWords(fb));
      }
    } else if (c.kind === 'multi') {
      feedbackWordCounts.push(countWords(c.feedback.correct));
      feedbackWordCounts.push(countWords(c.feedback.wrong));
    } else if (c.kind === 'two-step') {
      for (const fb of Object.values(c.step2.feedbackByPath || {})) {
        feedbackWordCounts.push(countWords(fb.right));
        feedbackWordCounts.push(countWords(fb.wrong));
      }
    } else if (c.kind === 'commit-then-test') {
      for (const group of Object.values(c.step2.feedbackByCommit || {})) {
        for (const fb of Object.values(group)) {
          feedbackWordCounts.push(countWords(fb));
        }
      }
    }
  }

  promptWordCounts.sort((a, b) => a - b);
  questionWordCounts.sort((a, b) => a - b);
  feedbackWordCounts.sort((a, b) => a - b);

  return {
    totalCases: ALL_CASES.length,
    cycle1Types: typesCycle1.size,
    cycle2Types: typesCycle2.size,
    verifiedCoveragePct: (100 * Math.min(typesCycle1.size, typesCycle2.size)) / TOTAL_TYPES,
    replayCount,
    twoStepCount,
    commitTestCount,
    multiCount,
    promptWords: {
      min: promptWordCounts[0],
      median: percentile(promptWordCounts, 50),
      p90: percentile(promptWordCounts, 90),
      max: promptWordCounts[promptWordCounts.length - 1],
    },
    questionWords: {
      min: questionWordCounts[0],
      median: percentile(questionWordCounts, 50),
      max: questionWordCounts[questionWordCounts.length - 1],
    },
    feedbackWords: {
      min: feedbackWordCounts[0],
      median: percentile(feedbackWordCounts, 50),
      p90: percentile(feedbackWordCounts, 90),
      max: feedbackWordCounts[feedbackWordCounts.length - 1],
    },
    longestOptionIsCorrectPct: singleTotal ? Math.round((100 * longestIsCorrect) / singleTotal) : 0,
    shuffledCorrectPositions,
  };
}

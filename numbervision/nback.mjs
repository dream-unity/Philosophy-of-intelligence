import {
  makeRng,
  createPatternSeries,
  extractPattern,
  extractRelationalPattern,
  patternsMatch,
  patternKey,
  MIN_LEVEL,
  MAX_LEVEL,
} from './engine.mjs?v=nv5';
import { extractPattern as extractLegacyPattern } from './legacy-engine-v1.mjs?v=nv5';

// The complete relational rule is one stimulus and one response.
// Levels escalate relational order (Levels 1–12) while N-back (1–12) scales lag.
export const MAX_N = 12;
export const DEFAULT_KEYS = Object.freeze(['a']);
export const DEFAULT_SETTINGS = Object.freeze({
  level: 1,
  n: 1,
  trialTime: 20000,
  pacing: 'timed',
  countdownMs: 3000,
  numTrials: 35,
  feedback: 'show',
  visualCues: 'auto',
  keybindings: DEFAULT_KEYS,
});

export const PRESETS = Object.freeze({
  explorer: Object.freeze({
    id: 'explorer',
    label: 'First Steps (Age 5+)',
    description: 'Tiny step shapes (1–12), visual dot towers, self-paced untimed play, 15 series.',
    settings: Object.freeze({
      level: 1, n: 1, pacing: 'untimed', trialTime: 35000, countdownMs: 2000, numTrials: 15, feedback: 'show', visualCues: 'show',
    }),
  }),
  core: Object.freeze({
    id: 'core',
    label: 'Core Practice',
    description: 'Mixed two-step cycles (+, −, ×, ÷), 1-back, 20s timed pace, 35 series.',
    settings: Object.freeze({
      level: 3, n: 1, pacing: 'timed', trialTime: 20000, countdownMs: 3000, numTrials: 35, feedback: 'show', visualCues: 'auto',
    }),
  }),
  relational: Object.freeze({
    id: 'relational',
    label: 'Higher-Order Shift',
    description: '2nd-order changing steps (Level 6), 2-back, 22s timed pace, 30 series.',
    settings: Object.freeze({
      level: 6, n: 2, pacing: 'timed', trialTime: 22000, countdownMs: 3000, numTrials: 30, feedback: 'show', visualCues: 'auto',
    }),
  }),
  apex: Object.freeze({
    id: 'apex',
    label: 'Apex Mastery',
    description: 'Level 12 pure structural isomorphism (1,000+ parameter-free classes), 3-back, 26s pace.',
    settings: Object.freeze({
      level: 12, n: 3, pacing: 'timed', trialTime: 26000, countdownMs: 3000, numTrials: 35, feedback: 'show', visualCues: 'hide',
    }),
  }),
});

function boundedNumber(value, fallback, minimum, maximum, step = 1) {
  const number = Number(value ?? fallback);
  const finite = Number.isFinite(number) ? number : fallback;
  return Math.min(maximum, Math.max(minimum, Math.round(finite / step) * step));
}

export function sanitizeSettings(raw = {}, { generatorVersion = 3 } = {}) {
  if (!raw || typeof raw !== 'object') raw = {};
  const maxLevel = generatorVersion === 3 ? MAX_LEVEL : 6;
  const maxN = generatorVersion === 3 ? MAX_N : 5;
  const used = new Set();
  const fallbackKeys = [...DEFAULT_KEYS, ...'qwertyuiopzxcvbnmhdge0123456789'];
  const keybindings = DEFAULT_KEYS.map((defaultKey, index) => {
    const candidate = String(raw.keybindings?.[index] ?? defaultKey).trim().toLowerCase();
    const valid = /^[a-z0-9]$/.test(candidate) && !used.has(candidate);
    const key = valid ? candidate : !used.has(defaultKey)
      ? defaultKey : fallbackKeys.find(value => !used.has(value));
    used.add(key);
    return key;
  });
  const n = boundedNumber(raw.n, 1, 1, maxN);
  const minTrials = Math.max(10, n + 4);
  const pacing = raw.pacing === 'untimed' && generatorVersion === 3 ? 'untimed' : 'timed';
  const visualCues = ['auto', 'show', 'hide'].includes(raw.visualCues) ? raw.visualCues : 'auto';
  return {
    level: boundedNumber(raw.level, 1, MIN_LEVEL, maxLevel),
    n,
    trialTime: boundedNumber(raw.trialTime, 20000, 1000, 300000, 100),
    pacing,
    countdownMs: boundedNumber(raw.countdownMs, 3000, 0, 10000, 100),
    numTrials: boundedNumber(raw.numTrials, 35, minTrials, 999),
    feedback: raw.feedback === 'hide' ? 'hide' : 'show',
    visualCues,
    keybindings,
  };
}

// Identical outcome and accuracy rules to N-tropy/engine.mjs. Correct rejections
// are retained for reporting, but they do not inflate the accuracy denominator.
export function evaluateResponses(targets, responses = []) {
  return targets.map((isTarget, index) => {
    const pressed = Boolean(responses[index]);
    if (isTarget && pressed) return 'hit';
    if (isTarget && !pressed) return 'miss';
    if (!isTarget && pressed) return 'falseAlarm';
    return 'correctRejection';
  });
}

export function computeAccuracy(hits, misses, falseAlarms) {
  const denominator = hits + misses + falseAlarms;
  return denominator === 0 ? 100 : Math.round(hits / denominator * 100);
}

// Acklam's rational approximation for inverse standard normal CDF Φ⁻¹(p).
function probit(p) {
  const clamped = Math.min(1 - 1e-6, Math.max(1e-6, p));
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
    1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
    6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
    -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
    3.754408661907416e+00];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (clamped < pLow) {
    const q = Math.sqrt(-2 * Math.log(clamped));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5])
      / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (clamped <= pHigh) {
    const q = clamped - 0.5;
    const r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q
      / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const q = Math.sqrt(-2 * Math.log(1 - clamped));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5])
    / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

const LURE_CATEGORY_LABELS = Object.freeze({
  'wrong-distance': 'Wrong-distance familiarity lures (n ± 1)',
  'order-or-direction': 'Order, stream, weight, or causal-direction swaps',
  'same-kind-shift': 'Same-kind constant or offset shifts',
  'structural-or-polarity': 'Polarity flips, branch changes, or structural mimics',
  warmup: 'Warm-up trials',
  fresh: 'Novel distinct rules',
});

export function classifyLureCategory(result) {
  if (result.warmup) return 'warmup';
  const method = result.series?.generation?.method || 'new-series';
  if (method === 'wrong-distance-rule') return 'wrong-distance';
  if (['order-swap', 'reordered-operations', 'cyclic-shift', 'stream-swap', 'weight-swap',
    'direction-flip', 'magnitude-swap'].includes(method)) return 'order-or-direction';
  if (['same-kind-slot-0', 'same-kind-slot-1', 'same-kind-slot-2', 'same-kind-slot-3', 'same-direction-step',
    'second-order-shift', 'offset-shift', 'same-kind-stream-a', 'same-kind-stream-b',
    'same-kind-branch-shift', 'branch-a-shift', 'branch-b-shift', 'driver-shift',
    'one-operation-variation', 'slot-2-variation'].includes(method)) return 'same-kind-shift';
  if (['opposite-direction', 'sign-flip', 'polarity-flip', 'second-order-family-mimic',
    'second-order-scale-mimic', 'second-order-scale-shift', 'weight-change',
    'stream-a-variation', 'stream-b-variation', 'branch-variation', 'gate-switch',
    'topology-shift', 'structural-mimic'].includes(method)) return 'structural-or-polarity';
  return 'fresh';
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Signal-Detection Theory (d', criterion c), RT profile, and lure-taxonomy breakdown.
 * Uses Hautus (1995) log-linear correction (+0.5 / +1) so d' and c stay finite at 0% or 100%.
 */
export function computeDiagnostics(history = []) {
  let hits = 0;
  let misses = 0;
  let falseAlarms = 0;
  let correctRejections = 0;
  const hitRts = [];
  const faRts = [];
  const lureStats = {};
  for (const key of Object.keys(LURE_CATEGORY_LABELS)) {
    lureStats[key] = { key, label: LURE_CATEGORY_LABELS[key], presented: 0, falseAlarms: 0, correctRejections: 0 };
  }

  for (const result of history) {
    const verdict = result.verdicts?.[0];
    if (verdict === 'hit') {
      hits += 1;
      if (Number.isFinite(result.responseTimes?.[0])) hitRts.push(result.responseTimes[0]);
    } else if (verdict === 'miss') {
      misses += 1;
    } else if (verdict === 'falseAlarm') {
      falseAlarms += 1;
      if (Number.isFinite(result.responseTimes?.[0])) faRts.push(result.responseTimes[0]);
      const cat = classifyLureCategory(result);
      lureStats[cat].presented += 1;
      lureStats[cat].falseAlarms += 1;
    } else if (verdict === 'correctRejection') {
      correctRejections += 1;
      const cat = classifyLureCategory(result);
      lureStats[cat].presented += 1;
      lureStats[cat].correctRejections += 1;
    }
  }

  const targets = hits + misses;
  const nonTargets = falseAlarms + correctRejections;
  const hitRate = targets ? hits / targets : null;
  const falseAlarmRate = nonTargets ? falseAlarms / nonTargets : null;

  // Hautus log-linear adjustment for SDT
  const adjHit = (hits + 0.5) / (targets + 1);
  const adjFa = (falseAlarms + 0.5) / (nonTargets + 1);
  const zHit = probit(adjHit);
  const zFa = probit(adjFa);
  const dPrime = Number((zHit - zFa).toFixed(2));
  const criterion = Number((-0.5 * (zHit + zFa)).toFixed(2));
  const biasLabel = criterion > 0.35 ? 'Cautious (tends to withhold)' : criterion < -0.35 ? 'Liberal (tends to press)' : 'Balanced';

  const breakdown = Object.values(lureStats)
    .filter(entry => entry.presented > 0)
    .map(entry => ({
      ...entry,
      faRate: Math.round((entry.falseAlarms / entry.presented) * 100),
    }))
    .sort((a, b) => b.falseAlarms - a.falseAlarms || b.presented - a.presented);

  return {
    dPrime,
    criterion,
    biasLabel,
    hitRate: hitRate === null ? null : Math.round(hitRate * 100),
    falseAlarmRate: falseAlarmRate === null ? null : Math.round(falseAlarmRate * 100),
    medianHitRtMs: median(hitRts),
    medianFaRtMs: median(faRts),
    lureBreakdown: breakdown,
  };
}

function emptyScore() {
  return { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0, accuracy: 100 };
}

function addVerdicts(previous, verdicts) {
  const score = { ...previous };
  for (const verdict of verdicts) {
    if (verdict === 'hit') score.hits += 1;
    else if (verdict === 'miss') score.misses += 1;
    else if (verdict === 'falseAlarm') score.falseAlarms += 1;
    else score.correctRejections += 1;
  }
  score.accuracy = computeAccuracy(score.hits, score.misses, score.falseAlarms);
  return score;
}

function patternCopy(pattern) {
  return JSON.parse(JSON.stringify(pattern));
}

// Legacy v1/v2 fixed 10-trial match schedule (retained verbatim for old saves)
function legacyScheduledMatch(settings, seed, trialIndex) {
  if (trialIndex < settings.n) return false;
  const start = settings.n + Math.floor((trialIndex - settings.n) / 10) * 10;
  const length = Math.min(10, settings.numTrials - start);
  const count = Math.max(1, Math.round(length * 0.3));
  const ranked = Array.from({ length }, (_, offset) => ({
    index: start + offset,
    rank: makeRng(`${seed}|target:${start + offset}`)(),
  })).sort((first, second) => first.rank - second.rank || first.index - second.index);
  return ranked.slice(0, count).some(entry => entry.index === trialIndex);
}

/**
 * v3 Jittered-block anti-counting target schedule.
 * Variable block sizes (7..13) with jittered target counts (~25%..36%, average ~30%)
 * prevent players from counting out remaining non-matches at the end of a fixed block,
 * while still guaranteeing a healthy target ratio even in short 10–15 trial sessions.
 */
function buildJitteredTargetSet(settings, seed) {
  const targets = new Set();
  const rng = makeRng(`${seed}|nv3-schedule:${settings.n}:${settings.numTrials}`);
  let cursor = settings.n;
  while (cursor < settings.numTrials) {
    const remaining = settings.numTrials - cursor;
    let blockLen;
    if (remaining <= 13) blockLen = remaining;
    else {
      blockLen = 7 + Math.floor(rng() * 7); // 7..13
      if (remaining - blockLen < 5) blockLen = remaining;
    }
    const base = blockLen * 0.3;
    const jitter = (rng() - 0.5) * 1.1; // ±0.55 targets jitter
    const minTargets = blockLen >= 4 ? 1 : 0;
    const maxTargets = Math.max(minTargets, Math.floor(blockLen * 0.45));
    const count = Math.min(maxTargets, Math.max(minTargets, Math.round(base + jitter)));
    const indices = Array.from({ length: blockLen }, (_, i) => cursor + i);
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    for (let i = 0; i < count; i += 1) targets.add(indices[i]);
    cursor += blockLen;
  }
  return targets;
}

function makeLegacyTrial(settings, seed, trialIndex, history, generatorVersion) {
  const earlier = trialIndex >= settings.n ? history[trialIndex - settings.n] : null;
  const shouldMatch = Boolean(earlier && legacyScheduledMatch(settings, seed, trialIndex));
  const expandedLevelOne = generatorVersion === 2 && settings.level === 1;
  const options = { level: settings.level, seed: `${seed}|series:${trialIndex}`, generatorVersion };
  let wrongDistanceSource = null;
  if (expandedLevelOne && earlier && !shouldMatch) {
    const lureRng = makeRng(`${seed}|wrong-distance:${trialIndex}`);
    if (lureRng() < 0.15) {
      const recent = history.slice(-Math.max(8, settings.n + 3));
      const counts = new Map();
      for (const result of recent) {
        const key = patternKey(result.pattern);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const candidates = recent.filter(result => counts.get(patternKey(result.pattern)) === 1
        && !patternsMatch(result.pattern, earlier.pattern));
      if (candidates.length) wrongDistanceSource = candidates[Math.floor(lureRng() * candidates.length)];
    }
  }
  if (expandedLevelOne && !shouldMatch && !wrongDistanceSource) {
    options.excludedPatternKeys = history.map(result => patternKey(result.pattern));
  }
  if (earlier) {
    options.sourceSeries = earlier.series;
    if (shouldMatch) options.matchPattern = earlier.pattern;
    else if (wrongDistanceSource) {
      options.sourceSeries = wrongDistanceSource.series;
      options.matchPattern = wrongDistanceSource.pattern;
      options.avoidPattern = earlier.pattern;
    } else {
      options.avoidPattern = earlier.pattern;
      options.nearMiss = makeRng(`${seed}|near-miss:${trialIndex}`)() < (expandedLevelOne ? 0.35 : 0.6);
    }
  }
  const generated = createPatternSeries(options);
  if (wrongDistanceSource) {
    generated.generation = {
      ...generated.generation, method: 'wrong-distance-rule', sourceTrialIndex: wrongDistanceSource.trialIndex,
    };
  }
  const inferPattern = expandedLevelOne ? extractPattern : extractLegacyPattern;
  const pattern = inferPattern(generated.terms, settings.level + 1);
  if (!pattern) throw new Error('Number series does not reveal a unique arithmetic pattern.');
  const series = { ...generated, pattern };
  const isTarget = Boolean(earlier && patternsMatch(series.pattern, earlier.pattern));
  if (earlier && isTarget !== shouldMatch) throw new Error('Number series does not satisfy its n-back comparison.');
  return {
    series,
    targetTrialIndex: earlier ? earlier.trialIndex : null,
    targets: [isTarget],
    responses: [false],
    responseTimes: [null],
  };
}

function makeRelationalTrial(settings, seed, trialIndex, history, targetSet) {
  const earlier = trialIndex >= settings.n ? history[trialIndex - settings.n] : null;
  const shouldMatch = Boolean(earlier && targetSet.has(trialIndex));
  const nonMatchIndex = history.filter(r => !r.warmup && !r.targets[0]).length;
  const options = {
    level: settings.level,
    seed: `${seed}|series:${trialIndex}`,
    generatorVersion: 3,
    lureSlot: nonMatchIndex,
  };

  let wrongDistanceSource = null;
  if (earlier && !shouldMatch) {
    const lureRng = makeRng(`${seed}|nv3-lure:${trialIndex}`);
    // Level 1 uses gentler wrong-distance frequency (22%) for age 5+ accessibility; Levels 2–12 use 38% (calibrated against familiarity-only shortcuts)
    const wrongDistRate = settings.level === 1 ? 0.22 : 0.38;
    if (lureRng() < wrongDistRate) {
      const recentWindow = Math.max(6, settings.n + 3);
      const recent = history.slice(-recentWindow);
      const counts = new Map();
      for (const result of recent) {
        const key = patternKey(result.pattern);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const eligible = recent.filter(result => result.trialIndex !== earlier.trialIndex
        && counts.get(patternKey(result.pattern)) === 1
        && !patternsMatch(result.pattern, earlier.pattern));
      // Strongly prefer adjacent distances (n-1 or n+1) when available!
      const adjacent = eligible.filter(result => Math.abs((trialIndex - result.trialIndex) - settings.n) === 1);
      const pool = adjacent.length ? adjacent : eligible;
      if (pool.length) {
        wrongDistanceSource = pool[Math.floor(lureRng() * pool.length)];
      }
    }
  }

  if (!shouldMatch && !wrongDistanceSource) {
    options.excludedPatternKeys = history.map(result => patternKey(result.pattern));
  }

  if (earlier) {
    options.sourceSeries = earlier.series;
    if (shouldMatch) {
      options.matchPattern = earlier.pattern;
    } else if (wrongDistanceSource) {
      options.sourceSeries = wrongDistanceSource.series;
      options.matchPattern = wrongDistanceSource.pattern;
      options.avoidPattern = earlier.pattern;
    } else {
      options.avoidPattern = earlier.pattern;
      // 82% targeted adversarial near-miss cycling across every lure axis (defeating all shortcut bots!)
      options.nearMiss = makeRng(`${seed}|nv3-near:${trialIndex}`)() < 0.82;
    }
  }

  const generated = createPatternSeries(options);
  if (wrongDistanceSource) {
    generated.generation = {
      ...generated.generation,
      method: 'wrong-distance-rule',
      sourceTrialIndex: wrongDistanceSource.trialIndex,
      lagDistance: trialIndex - wrongDistanceSource.trialIndex,
    };
  }

  // Zero-trust re-extraction strictly from the visible terms
  const pattern = extractRelationalPattern(generated.terms, settings.level);
  const series = { ...generated, pattern };
  const isTarget = Boolean(earlier && patternsMatch(series.pattern, earlier.pattern));
  if (earlier && isTarget !== shouldMatch) {
    throw new Error('Number series does not satisfy its n-back comparison.');
  }
  return {
    series,
    targetTrialIndex: earlier ? earlier.trialIndex : null,
    targets: [isTarget],
    responses: [false],
    responseTimes: [null],
  };
}

function makeTrial(settings, seed, trialIndex, history, generatorVersion) {
  if (generatorVersion === 3) {
    const targetSet = buildJitteredTargetSet(settings, seed);
    return makeRelationalTrial(settings, seed, trialIndex, history, targetSet);
  }
  return makeLegacyTrial(settings, seed, trialIndex, history, generatorVersion);
}

export function createSession({
  settings: raw = {},
  seed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
  generatorVersion = 3,
} = {}) {
  if (![1, 2, 3].includes(generatorVersion)) throw new RangeError('Unsupported number-pattern generator version.');
  const settings = sanitizeSettings(raw, { generatorVersion });
  const sessionSeed = String(seed);
  return {
    version: 1,
    generatorVersion,
    settings,
    seed: sessionSeed,
    trialIndex: 0,
    history: [],
    ...makeTrial(settings, sessionSeed, 0, [], generatorVersion),
    complete: false,
    score: emptyScore(),
    perFeature: [emptyScore()],
    lastResult: null,
  };
}

/** A click or shortcut immediately records one match response for this channel. */
export function recordResponse(session, featureIndex, elapsedMs = 0) {
  const untimed = session.settings?.pacing === 'untimed';
  if (session.complete || !Number.isInteger(featureIndex) || featureIndex < 0
      || featureIndex !== 0 || session.responses[featureIndex]
      || !Number.isFinite(elapsedMs) || elapsedMs < 0
      || (!untimed && elapsedMs >= session.settings.trialTime)) return session;
  const responses = [...session.responses];
  const responseTimes = [...session.responseTimes];
  responses[featureIndex] = true;
  responseTimes[featureIndex] = Math.round(elapsedMs);
  return { ...session, responses, responseTimes };
}

/**
 * Close a presented trial at its deadline (or manual advance in untimed mode).
 * Pass the scheduled trial index to make stale callbacks harmless.
 */
export function finishTrial(session, {
  expectedTrialIndex = session.trialIndex,
  elapsedMs = session.settings.trialTime,
} = {}) {
  if (session.complete || expectedTrialIndex !== session.trialIndex) return session;
  const earlier = session.targetTrialIndex === null ? null : session.history[session.targetTrialIndex];
  const verdicts = evaluateResponses(session.targets, session.responses);
  const untimed = session.settings?.pacing === 'untimed';
  const clampedElapsed = untimed
    ? Math.max(0, Math.round(Number.isFinite(elapsedMs) ? elapsedMs : 0))
    : boundedNumber(elapsedMs, session.settings.trialTime, 0, session.settings.trialTime);
  const result = {
    trialIndex: session.trialIndex,
    warmup: session.trialIndex < session.settings.n,
    targetTrialIndex: session.targetTrialIndex,
    series: session.series,
    pattern: patternCopy(session.series.pattern),
    targetPattern: earlier ? patternCopy(earlier.pattern) : null,
    targets: [...session.targets],
    responses: [...session.responses],
    responseTimes: [...session.responseTimes],
    verdicts,
    elapsedMs: clampedElapsed,
  };
  const history = [...session.history, result];
  const trialIndex = session.trialIndex + 1;
  const complete = trialIndex >= session.settings.numTrials;
  const next = complete ? {
    series: null,
    targetTrialIndex: null,
    targets: [false],
    responses: [false],
    responseTimes: [null],
  } : makeTrial(session.settings, session.seed, trialIndex, history, session.generatorVersion ?? 1);
  return {
    ...session,
    ...next,
    trialIndex,
    history,
    complete,
    score: addVerdicts(session.score, verdicts),
    perFeature: session.perFeature.map((score, index) => addVerdicts(score, [verdicts[index]])),
    lastResult: result,
  };
}

function finiteTime(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be a finite number of milliseconds.`);
  return value;
}

/**
 * Deadline clock with explicit timestamps. Use performance.now() consistently
 * in the UI. A clock does not close trials; that remains a single UI transition.
 */
export function createClock(durationMs, now) {
  finiteTime(durationMs, 'Duration');
  finiteTime(now, 'Timestamp');
  if (durationMs < 0) throw new RangeError('Duration cannot be negative.');
  return {
    durationMs,
    remainingMs: durationMs,
    elapsedMs: 0,
    deadlineMs: now + durationMs,
    paused: false,
    expired: durationMs === 0,
  };
}

export function clockStep(clock, now) {
  finiteTime(now, 'Timestamp');
  const remainingMs = clock.paused ? clock.remainingMs
    : Math.min(clock.durationMs, Math.max(0, clock.deadlineMs - now));
  return {
    ...clock,
    remainingMs,
    elapsedMs: clock.durationMs - remainingMs,
    expired: remainingMs <= 0,
  };
}

export function pauseClock(clock, now) {
  const next = clockStep(clock, now);
  return { ...next, deadlineMs: null, paused: true };
}

export function resumeClock(clock, now) {
  finiteTime(now, 'Timestamp');
  if (!clock.paused) return clock;
  return { ...clock, deadlineMs: now + clock.remainingMs, paused: false };
}

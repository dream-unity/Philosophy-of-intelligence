import { makeRng, createPatternSeries, extractPattern, patternsMatch, patternKey } from './engine.mjs?v=nv3';
import { extractPattern as extractLegacyPattern } from './legacy-engine-v1.mjs?v=nv3';

// The complete ordered arithmetic rule is one stimulus and one response.
// Levels add operations inside that repeating rule, never extra match keys.
export const DEFAULT_KEYS = Object.freeze(['a']);
export const DEFAULT_SETTINGS = Object.freeze({
  level: 1,
  n: 1,
  trialTime: 20000,
  countdownMs: 3000,
  numTrials: 35,
  feedback: 'show',
  keybindings: DEFAULT_KEYS,
});

function boundedNumber(value, fallback, minimum, maximum, step = 1) {
  const number = Number(value ?? fallback);
  const finite = Number.isFinite(number) ? number : fallback;
  return Math.min(maximum, Math.max(minimum, Math.round(finite / step) * step));
}

export function sanitizeSettings(raw = {}) {
  if (!raw || typeof raw !== 'object') raw = {};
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
  return {
    level: boundedNumber(raw.level, 1, 1, 6),
    n: boundedNumber(raw.n, 1, 1, 5),
    trialTime: boundedNumber(raw.trialTime, 20000, 1000, 300000, 100),
    countdownMs: boundedNumber(raw.countdownMs, 3000, 0, 10000, 100),
    numTrials: boundedNumber(raw.numTrials, 35, 10, 999),
    feedback: raw.feedback === 'hide' ? 'hide' : 'show',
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

// Seeded, shuffled blocks give a useful mix even in short sessions. The first n
// trials remain warm-up; roughly 30% of the remaining trials repeat a complete
// earlier rule. Their starting values are generated separately from its identity.
function scheduledMatch(settings, seed, trialIndex) {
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

function makeTrial(settings, seed, trialIndex, history, generatorVersion) {
  const earlier = trialIndex >= settings.n ? history[trialIndex - settings.n] : null;
  const shouldMatch = Boolean(earlier && scheduledMatch(settings, seed, trialIndex));
  const expandedLevelOne = generatorVersion === 2 && settings.level === 1;
  const options = { level: settings.level, seed: `${seed}|series:${trialIndex}`, generatorVersion };
  let wrongDistanceSource = null;
  if (expandedLevelOne && earlier && !shouldMatch) {
    const lureRng = makeRng(`${seed}|wrong-distance:${trialIndex}`);
    if (lureRng() < 0.15) {
      // An occasional familiar rule from the wrong distance prevents "seen it
      // before" from replacing the actual N-back comparison. Only borrow rules
      // seen once in this recent window, avoiding another repeated-rule loop.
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
  // Every fresh Level 1 non-match introduces an unseen rule. The only repeats
  // are intentional targets or the explicitly checked wrong-distance lures.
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
    }
    else {
      options.avoidPattern = earlier.pattern;
      options.nearMiss = makeRng(`${seed}|near-miss:${trialIndex}`)() < (expandedLevelOne ? 0.35 : 0.6);
    }
  }
  const generated = createPatternSeries(options);
  if (wrongDistanceSource) {
    generated.generation = { ...generated.generation, method: 'wrong-distance-rule',
      sourceTrialIndex: wrongDistanceSource.trialIndex };
  }
  // Infer the rule from the displayed terms, not the generator's target flag.
  // Two observations at each phase distinguish addition from multiplication.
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

export function createSession({ settings: raw = {}, seed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
  generatorVersion = 2 } = {}) {
  if (![1, 2].includes(generatorVersion)) throw new RangeError('Unsupported number-pattern generator version.');
  const settings = sanitizeSettings(raw);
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
  if (session.complete || !Number.isInteger(featureIndex) || featureIndex < 0
      || featureIndex !== 0 || session.responses[featureIndex]
      || !Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs >= session.settings.trialTime) return session;
  const responses = [...session.responses];
  const responseTimes = [...session.responseTimes];
  responses[featureIndex] = true;
  responseTimes[featureIndex] = elapsedMs;
  return { ...session, responses, responseTimes };
}

/**
 * Close a presented trial at its deadline, including every non-response.
 * Pass the scheduled trial index to make stale callbacks harmless.
 */
export function finishTrial(session, {
  expectedTrialIndex = session.trialIndex,
  elapsedMs = session.settings.trialTime,
} = {}) {
  if (session.complete || expectedTrialIndex !== session.trialIndex) return session;
  const earlier = session.targetTrialIndex === null ? null : session.history[session.targetTrialIndex];
  const verdicts = evaluateResponses(session.targets, session.responses);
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
    elapsedMs: boundedNumber(elapsedMs, session.settings.trialTime, 0, session.settings.trialTime),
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

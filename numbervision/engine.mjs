/**
 * Numbervision's deterministic, verifiable number-series generator.
 *
 * A pattern is the entire ordered repeating cycle of operations. The initial
 * number is presentation, while each operation, operand and phase is part of
 * the pattern. Two complete cycles provide two distinct input/output examples
 * for every phase, so the supported operation can be inferred from the numbers.
 */

import { createPatternSeries as createLegacyPatternSeries } from './legacy-engine-v1.mjs?v=nv3';

const LIMIT = 9999;
const OPERATIONS = Object.freeze([
  ...Array.from({ length: 20 }, (_, index) => ({ kind: 'add', value: index + 1 })),
  ...Array.from({ length: 20 }, (_, index) => ({ kind: 'add', value: -index - 1 })),
  { kind: 'multiply', value: 2 }, { kind: 'multiply', value: 3 },
  { kind: 'divide', value: 2 }, { kind: 'divide', value: 3 },
].map(Object.freeze));
const STARTS = Object.freeze(Array.from({ length: 192 }, (_, index) => index < 96 ? index + 1 : 95 - index));
const startsCache = new Map();

/** Portable seeded PRNG, also used by the independent N-back trial scheduler. */
export function makeRng(seed = 'numbervision') {
  const input = String(seed);
  let state = 2166136261;
  for (let index = 0; index < input.length; index += 1) state = Math.imul(state ^ input.charCodeAt(index), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let result = Math.imul(state ^ (state >>> 15), state | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

const operationKey = operation => `${operation.kind}:${operation.value}`;
const sameOperation = (first, second) => first.kind === second.kind && first.value === second.value;
const copyPattern = pattern => ({ period: pattern.period, operations: pattern.operations.map(operation => ({ ...operation })) });

function supportedOperation(operation) {
  return operation && Number.isInteger(operation.value)
    && (operation.kind === 'add' ? operation.value !== 0 && Math.abs(operation.value) <= 20
      : ['multiply', 'divide'].includes(operation.kind) && [2, 3].includes(operation.value));
}

function primitiveCycle(operations) {
  for (let length = 1; length < operations.length; length += 1) {
    if (operations.length % length === 0 && operations.every((operation, index) => sameOperation(operation, operations[index % length]))) return false;
  }
  return true;
}

function validPattern(pattern) {
  return Boolean(pattern && Number.isInteger(pattern.period) && pattern.period >= 2 && pattern.period <= 7
    && Array.isArray(pattern.operations) && pattern.operations.length === pattern.period
    && pattern.operations.every(supportedOperation) && primitiveCycle(pattern.operations));
}

/** Identity is recomputed from the actual operations; cached labels are ignored. */
export function patternKey(pattern) {
  if (!validPattern(pattern)) throw new TypeError('A pattern must contain a complete, irreducible cycle of two to seven supported operations.');
  return `numbervision:1:${pattern.period}:${pattern.operations.map(operationKey).join('|')}`;
}

export function patternsMatch(first, second) {
  return validPattern(first) && validPattern(second) && patternKey(first) === patternKey(second);
}

function applyOperation(value, operation) {
  if (operation.kind === 'add') return value + operation.value;
  if (operation.kind === 'multiply') return value * operation.value;
  if (operation.kind === 'divide') return value / operation.value;
  return NaN;
}

function inferOperations(terms, period) {
  const operations = [];
  for (let phase = 0; phase < period; phase += 1) {
    const pairs = [];
    for (let index = phase; index < terms.length - 1; index += period) pairs.push([terms[index], terms[index + 1]]);
    // Two different inputs distinguish an addition from a multiplication, even
    // when one isolated transition (such as 3 to 6) could mean either one.
    if (new Set(pairs.map(pair => pair[0])).size < 2) return null;
    const candidates = OPERATIONS.filter(operation => pairs.every(([input, output]) => applyOperation(input, operation) === output));
    if (candidates.length !== 1) return null;
    operations.push({ ...candidates[0] });
  }
  return operations;
}

/**
 * Extract the unique supported cycle from the visible terms, never metadata.
 * The optional second argument is the PERIOD (2..7), not the difficulty level.
 */
export function extractPattern(terms, period = (terms?.length - 1) / 2) {
  if (!Array.isArray(terms) || !Number.isInteger(period) || period < 2 || period > 7
      || terms.length !== 2 * period + 1
      || terms.some(value => !Number.isSafeInteger(value) || Math.abs(value) > LIMIT)) {
    throw new TypeError('Show two complete operation cycles and their initial integer, with a period from two to seven.');
  }
  const operations = inferOperations(terms, period);
  if (!operations || !primitiveCycle(operations)) throw new TypeError('The visible numbers do not uniquely establish the stated repeating cycle.');
  for (let shorter = 1; shorter < period; shorter += 1) {
    if (inferOperations(terms, shorter)) throw new TypeError('The visible series has a shorter repeating cycle.');
  }
  return { period, operations };
}

/** A concise explanation for instructions and finished-trial review only. */
export function describePattern(pattern) {
  if (!validPattern(pattern)) throw new TypeError('Cannot describe an invalid number pattern.');
  return pattern.operations.map(operation => operation.kind === 'add'
    ? operation.value < 0 ? `−${Math.abs(operation.value)}` : `+${operation.value}`
    : `${operation.kind === 'multiply' ? '×' : '÷'}${operation.value}`).join(', ');
}

function evaluate(pattern, start) {
  const terms = [start];
  for (let index = 0; index <= 2 * pattern.period; index += 1) {
    const next = applyOperation(terms.at(-1), pattern.operations[index % pattern.period]);
    if (!Number.isSafeInteger(next) || Math.abs(next) > LIMIT || next === terms.at(-1)) return null;
    terms.push(next);
  }
  const nextValue = terms.pop();
  try {
    if (!patternsMatch(extractPattern(terms, pattern.period), pattern)) return null;
  } catch { return null; }
  return { terms, nextValue };
}

function validStarts(pattern) {
  const key = patternKey(pattern);
  if (startsCache.has(key)) return startsCache.get(key);
  const starts = STARTS.filter(start => evaluate(pattern, start));
  if (startsCache.size >= 512) startsCache.delete(startsCache.keys().next().value);
  startsCache.set(key, starts);
  return starts;
}

function pick(list, rng) { return list[Math.floor(rng() * list.length)]; }

function produce(pattern, level, seed, rng, sourceSeries = null, method = 'new-series') {
  if (!validPattern(pattern)) return null;
  const allStarts = validStarts(pattern);
  // Every accepted rule can be regenerated with genuinely different numbers.
  if (allStarts.length < 3) return null;
  const starts = sourceSeries ? allStarts.filter(start => start !== sourceSeries.terms[0]) : allStarts;
  if (!starts.length) return null;
  const { terms, nextValue } = evaluate(pattern, pick(starts, rng));
  return {
    level, seed: String(seed), terms, pattern: extractPattern(terms, level + 1), nextValue,
    generation: { method, ...(sourceSeries ? { sourceSeed: sourceSeries.seed } : {}) },
  };
}

function verifySource(sourceSeries, pattern, period) {
  if (!sourceSeries) return;
  if (!Array.isArray(sourceSeries.terms) || !patternsMatch(extractPattern(sourceSeries.terms, period), pattern)) {
    throw new TypeError('The source series must visibly contain the referenced pattern.');
  }
}

/**
 * The complete Level 1 catalogue, built without searching every starting value
 * on page load. Equal steps reduce to a one-step rule; inverse steps return to
 * the same inputs and cannot be inferred. Two divisions by different factors
 * have fewer than three valid starts in ±1..96 when the next term is included.
 * Every other ordered pair has at least three bounded, uniquely inferable
 * instances. Exhaustive catalogue tests verify those properties from the terms.
 *
 * These 1,846 identities include all 438 original rules and 1,408 additions.
 * Changing a starting value never contributes another catalogue identity.
 */
export const LEVEL_ONE_PATTERNS = Object.freeze(OPERATIONS.flatMap(first => OPERATIONS
  .filter(second => !sameOperation(first, second)
    && !(first.kind === 'add' && second.kind === 'add' && first.value + second.value === 0)
    && !(first.kind === 'divide' && second.kind === 'divide')
    && !(['multiply', 'divide'].includes(first.kind) && ['multiply', 'divide'].includes(second.kind)
      && first.kind !== second.kind && first.value === second.value))
  .map(second => Object.freeze({ period: 2, operations: Object.freeze([first, second]) }))));

const operationFamily = operation => operation.kind === 'add'
  ? operation.value > 0 ? 'add' : 'subtract' : operation.kind;
const levelOneEntries = LEVEL_ONE_PATTERNS.map(pattern => ({
  pattern, key: patternKey(pattern), family: pattern.operations.map(operationFamily).join('/'),
}));

// Sample a remaining family first so the larger addition/subtraction catalogue
// does not crowd out multiplication and division in ordinary short sessions.
function pickBalanced(entries, rng) {
  const groups = new Map();
  for (const entry of entries) {
    if (!groups.has(entry.family)) groups.set(entry.family, []);
    groups.get(entry.family).push(entry);
  }
  return pick(pick([...groups.values()], rng), rng);
}

/**
 * Create a fresh, matching, or deliberately similar nonmatching trial.
 * New Level 1 nonmatches honor all excluded identities; intended targets may
 * repeat their reference rule and always change its starting value. Every
 * returned pattern is re-extracted from its numbers, including near misses.
 * Version 1 and Levels 2–6 retain their exact original seeded generation.
 */
export function createPatternSeries({ level = 1, seed = 'numbervision-series', matchPattern = null,
  avoidPattern = null, sourceSeries = null, nearMiss = false, generatorVersion = 2,
  excludedPatternKeys = [] } = {}) {
  if (!Number.isInteger(level) || level < 1 || level > 6) throw new RangeError('Pattern level must be from one to six.');
  if (![1, 2].includes(generatorVersion)) throw new RangeError('Unsupported number-pattern generator version.');
  if (generatorVersion === 1 || level > 1) {
    return createLegacyPatternSeries({ level, seed, matchPattern, avoidPattern, sourceSeries, nearMiss });
  }
  if (!Array.isArray(excludedPatternKeys) || excludedPatternKeys.some(key => typeof key !== 'string')) {
    throw new TypeError('Excluded pattern identities must be an array of keys.');
  }
  const period = 2;
  const sessionSeed = String(seed);
  const rng = makeRng(`${sessionSeed}|series`);

  if (matchPattern) {
    if (!validPattern(matchPattern) || matchPattern.period !== period) throw new TypeError('A matching pattern must have the selected level’s cycle length.');
    if (avoidPattern && patternsMatch(matchPattern, avoidPattern)) throw new TypeError('A series cannot both match and avoid the same pattern.');
    verifySource(sourceSeries, matchPattern, period);
    const result = produce(copyPattern(matchPattern), level, sessionSeed, rng, sourceSeries, 'same-rule-new-start');
    if (!result) throw new TypeError('This pattern cannot be shown with sufficiently varied, bounded integer series.');
    return result;
  }

  if (avoidPattern && !validPattern(avoidPattern)) throw new TypeError('The avoided pattern must be a valid operation cycle.');
  const excluded = new Set(excludedPatternKeys);
  if (avoidPattern) excluded.add(patternKey(avoidPattern));
  const available = levelOneEntries.filter(entry => !excluded.has(entry.key));
  if (!available.length) throw new RangeError('No unused Level 1 pattern remains.');

  if (nearMiss && avoidPattern && avoidPattern.period === period) {
    verifySource(sourceSeries, avoidPattern, period);
    const reversed = [...avoidPattern.operations].reverse();
    const reorders = available.filter(entry => entry.pattern.operations.every((operation, index) => sameOperation(operation, reversed[index])));
    const variations = available.filter(entry => entry.pattern.operations.filter((operation, index) => sameOperation(operation, avoidPattern.operations[index])).length === 1);
    const strategies = [];
    if (reorders.length) strategies.push({ entries: reorders, method: 'reordered-operations' });
    if (variations.length) strategies.push({ entries: variations, method: 'one-operation-variation' });
    if (strategies.length) {
      const strategy = pick(strategies, rng);
      const selected = pickBalanced(strategy.entries, rng);
      const result = produce(selected.pattern, level, sessionSeed, rng, sourceSeries, strategy.method);
      if (!result) throw new Error('A verified Level 1 near miss could not be generated.');
      return result;
    }
  }

  const selected = pickBalanced(available, rng);
  const result = produce(selected.pattern, level, sessionSeed, rng);
  if (!result) throw new Error('A verified Level 1 pattern could not be generated.');
  return result;
}

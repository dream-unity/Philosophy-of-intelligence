/**
 * NumberVision's deterministic, verifiable number-series generator.
 *
 * Generator Version 3 (default): 12-level multi-order relational engine
 * (numbervision/relational.mjs), spanning tiny positive step shapes (1–12)
 * playable by a 5-year-old (Level 1) through 2/3/4-step cycles, 2nd-order
 * changing steps, two-term recurrences, interleaved dual streams, state-gated
 * conditional rules, coupled cross-stream systems, higher-order dual dynamics,
 * and pure parameter-free structural isomorphism (Level 12) — with >= 1,000
 * distinct playable patterns on every single level.
 *
 * Generator Versions 1 and 2 remain intact so previously saved sessions
 * replay with their exact original displayed numbers, targets, and scores.
 */

import { createPatternSeries as createLegacyPatternSeries } from './legacy-engine-v1.mjs?v=nv5';
import {
  makeRng as makeRelationalRng,
  MIN_LEVEL,
  MAX_LEVEL,
  LEVEL_RULES,
  getLevelRule,
  getLevelCatalogueCount,
  getLevelCatalogueSample,
  patternKey as relationalPatternKey,
  patternsMatch as relationalPatternsMatch,
  describeRelationalPattern,
  extractRelationalPattern,
  createRelationalSeries,
  inspectRelationalSeries as inspectSeries,
} from './relational.mjs?v=nv5';

export {
  MIN_LEVEL,
  MAX_LEVEL,
  LEVEL_RULES,
  getLevelRule,
  getLevelCatalogueCount,
  getLevelCatalogueSample,
  extractRelationalPattern,
  createRelationalSeries,
  inspectSeries,
};

const LIMIT = 9999;
const OPERATIONS = Object.freeze([
  ...Array.from({ length: 20 }, (_, index) => ({ kind: 'add', value: index + 1 })),
  ...Array.from({ length: 20 }, (_, index) => ({ kind: 'add', value: -index - 1 })),
  { kind: 'multiply', value: 2 }, { kind: 'multiply', value: 3 },
  { kind: 'divide', value: 2 }, { kind: 'divide', value: 3 },
].map(Object.freeze));
const STARTS = Object.freeze(Array.from({ length: 192 }, (_, index) => index < 96 ? index + 1 : 95 - index));
const startsCache = new Map();

/** Portable seeded PRNG, shared across the generator and N-back scheduler. */
export const makeRng = makeRelationalRng;

const isV3Pattern = pattern => Boolean(pattern && Number.isInteger(pattern.level) && typeof pattern.kind === 'string');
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

function validLegacyPattern(pattern) {
  return Boolean(pattern && Number.isInteger(pattern.period) && pattern.period >= 2 && pattern.period <= 7
    && Array.isArray(pattern.operations) && pattern.operations.length === pattern.period
    && pattern.operations.every(supportedOperation) && primitiveCycle(pattern.operations));
}

/** Identity is recomputed from the actual pattern structure; cached labels are ignored. */
export function patternKey(pattern) {
  if (isV3Pattern(pattern)) return relationalPatternKey(pattern);
  if (!validLegacyPattern(pattern)) throw new TypeError('A pattern must contain a complete, irreducible cycle of two to seven supported operations.');
  return `numbervision:1:${pattern.period}:${pattern.operations.map(operationKey).join('|')}`;
}

export function patternsMatch(first, second) {
  if (isV3Pattern(first) && isV3Pattern(second)) return relationalPatternsMatch(first, second);
  if (isV3Pattern(first) || isV3Pattern(second)) return false;
  return validLegacyPattern(first) && validLegacyPattern(second) && patternKey(first) === patternKey(second);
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
    if (new Set(pairs.map(pair => pair[0])).size < 2) return null;
    const candidates = OPERATIONS.filter(operation => pairs.every(([input, output]) => applyOperation(input, operation) === output));
    if (candidates.length !== 1) return null;
    operations.push({ ...candidates[0] });
  }
  return operations;
}

/**
 * Extract the unique legacy v1/v2 repeating cycle from visible terms.
 * For v3 relational levels (1..10), call extractRelationalPattern(terms, level)
 * or pass { generatorVersion: 3 } to extractPattern.
 */
export function extractLegacyV2Pattern(terms, period = (terms?.length - 1) / 2) {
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

export function extractPattern(terms, levelOrPeriod = (terms?.length - 1) / 2, options = {}) {
  if (options?.generatorVersion === 3) {
    return extractRelationalPattern(terms, levelOrPeriod);
  }
  return extractLegacyV2Pattern(terms, levelOrPeriod);
}

/** A concise explanation for instructions and finished-trial review only. */
export function describePattern(pattern) {
  if (isV3Pattern(pattern)) return describeRelationalPattern(pattern);
  if (!validLegacyPattern(pattern)) throw new TypeError('Cannot describe an invalid number pattern.');
  return pattern.operations.map(operation => operation.kind === 'add'
    ? operation.value < 0 ? `−${Math.abs(operation.value)}` : `+${operation.value}`
    : `${operation.kind === 'multiply' ? '×' : '÷'}${operation.value}`).join(', ');
}

function evaluateLegacyV2(pattern, start) {
  const terms = [start];
  for (let index = 0; index <= 2 * pattern.period; index += 1) {
    const next = applyOperation(terms.at(-1), pattern.operations[index % pattern.period]);
    if (!Number.isSafeInteger(next) || Math.abs(next) > LIMIT || next === terms.at(-1)) return null;
    terms.push(next);
  }
  const nextValue = terms.pop();
  try {
    if (!patternsMatch(extractLegacyV2Pattern(terms, pattern.period), pattern)) return null;
  } catch { return null; }
  return { terms, nextValue };
}

function validStarts(pattern) {
  const key = patternKey(pattern);
  if (startsCache.has(key)) return startsCache.get(key);
  const starts = STARTS.filter(start => evaluateLegacyV2(pattern, start));
  if (startsCache.size >= 512) startsCache.delete(startsCache.keys().next().value);
  startsCache.set(key, starts);
  return starts;
}

function pick(list, rng) { return list[Math.floor(rng() * list.length)]; }

function produceLegacyV2(pattern, level, seed, rng, sourceSeries = null, method = 'new-series') {
  if (!validLegacyPattern(pattern)) return null;
  const allStarts = validStarts(pattern);
  if (allStarts.length < 3) return null;
  const starts = sourceSeries ? allStarts.filter(start => start !== sourceSeries.terms[0]) : allStarts;
  if (!starts.length) return null;
  const { terms, nextValue } = evaluateLegacyV2(pattern, pick(starts, rng));
  return {
    level, seed: String(seed), terms, pattern: extractLegacyV2Pattern(terms, level + 1), nextValue,
    generation: { method, ...(sourceSeries ? { sourceSeed: sourceSeries.seed } : {}) },
  };
}

function verifyLegacySource(sourceSeries, pattern, period) {
  if (!sourceSeries) return;
  if (!Array.isArray(sourceSeries.terms) || !patternsMatch(extractLegacyV2Pattern(sourceSeries.terms, period), pattern)) {
    throw new TypeError('The source series must visibly contain the referenced pattern.');
  }
}

/** Legacy v2 Level 1 catalogue, retained verbatim for backward-compatible v2 replay & tests. */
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
 * - generatorVersion 3 (default): 10-level multi-order relational engine.
 * - generatorVersion 2 & 1: exact legacy seeded replay for older saved sessions.
 */
export function createPatternSeries({ level = 1, seed = 'numbervision-series', matchPattern = null,
  avoidPattern = null, sourceSeries = null, nearMiss = false, lureSlot = 0,
  generatorVersion = 3, excludedPatternKeys = [] } = {}) {
  if (![1, 2, 3].includes(generatorVersion)) throw new RangeError('Unsupported number-pattern generator version.');

  if (generatorVersion === 3) {
    return createRelationalSeries({
      level, seed, matchPattern, avoidPattern, sourceSeries, nearMiss, lureSlot, excludedPatternKeys,
    });
  }

  if (!Number.isInteger(level) || level < 1 || level > 6) throw new RangeError('Pattern level must be from one to six.');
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
    if (!validLegacyPattern(matchPattern) || matchPattern.period !== period) throw new TypeError('A matching pattern must have the selected level’s cycle length.');
    if (avoidPattern && patternsMatch(matchPattern, avoidPattern)) throw new TypeError('A series cannot both match and avoid the same pattern.');
    verifyLegacySource(sourceSeries, matchPattern, period);
    const result = produceLegacyV2(copyPattern(matchPattern), level, sessionSeed, rng, sourceSeries, 'same-rule-new-start');
    if (!result) throw new TypeError('This pattern cannot be shown with sufficiently varied, bounded integer series.');
    return result;
  }

  if (avoidPattern && !validLegacyPattern(avoidPattern)) throw new TypeError('The avoided pattern must be a valid operation cycle.');
  const excluded = new Set(excludedPatternKeys);
  if (avoidPattern) excluded.add(patternKey(avoidPattern));
  const available = levelOneEntries.filter(entry => !excluded.has(entry.key));
  if (!available.length) throw new RangeError('No unused Level 1 pattern remains.');

  if (nearMiss && avoidPattern && avoidPattern.period === period) {
    verifyLegacySource(sourceSeries, avoidPattern, period);
    const reversed = [...avoidPattern.operations].reverse();
    const reorders = available.filter(entry => entry.pattern.operations.every((operation, index) => sameOperation(operation, reversed[index])));
    const variations = available.filter(entry => entry.pattern.operations.filter((operation, index) => sameOperation(operation, avoidPattern.operations[index])).length === 1);
    const strategies = [];
    if (reorders.length) strategies.push({ entries: reorders, method: 'reordered-operations' });
    if (variations.length) strategies.push({ entries: variations, method: 'one-operation-variation' });
    if (strategies.length) {
      const strategy = pick(strategies, rng);
      const selected = pickBalanced(strategy.entries, rng);
      const result = produceLegacyV2(selected.pattern, level, sessionSeed, rng, sourceSeries, strategy.method);
      if (!result) throw new Error('A verified Level 1 near miss could not be generated.');
      return result;
    }
  }

  const selected = pickBalanced(available, rng);
  const result = produceLegacyV2(selected.pattern, level, sessionSeed, rng);
  if (!result) throw new Error('A verified Level 1 pattern could not be generated.');
  return result;
}

/**
 * NumberVision v4 — Core Primitives & Relational Levels 1–6.
 *
 * Every level guarantees >= 1,000 mathematically distinct, uniquely inferable
 * relational patterns verified strictly from the visible integers (zero-trust).
 */

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 12;

export function hashSeed(input) {
  const text = String(input);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function makeRng(seed = 'numbervision') {
  let a = hashSeed(seed) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (list, rng) => list[Math.floor(rng() * list.length)];
export const pickInt = (min, max, rng) => min + Math.floor(rng() * (max - min + 1));

export function weightedPick(groups, rng) {
  const nonEmpty = groups.filter(g => g.length > 0);
  if (!nonEmpty.length) return null;
  return pick(pick(nonEmpty, rng), rng);
}

export const signed = n => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);
export const fmtNum = n => (n < 0 ? `−${Math.abs(n)}` : String(n));

export function fmtOp(op) {
  if (op.kind === 'add') return signed(op.value);
  if (op.kind === 'multiply') return `×${fmtNum(op.value)}`;
  if (op.kind === 'divide') return `÷${fmtNum(op.value)}`;
  throw new TypeError(`Unknown operation kind: ${op.kind}`);
}

export function opKey(op) {
  return `${op.kind}:${op.value}`;
}

export function opFamily(op) {
  if (op.kind === 'add') return op.value >= 0 ? 'add-pos' : 'add-neg';
  return op.kind;
}

export function sameOp(a, b) {
  return Boolean(a && b && a.kind === b.kind && a.value === b.value);
}

export function applyOp(value, op) {
  if (op.kind === 'add') return value + op.value;
  if (op.kind === 'multiply') return value * op.value;
  if (op.kind === 'divide') return value % op.value === 0 ? value / op.value : null;
  return null;
}

export function makeOps(maxAdd, muls = [2, 3], divs = [2, 3]) {
  const ops = [];
  for (let v = 1; v <= maxAdd; v += 1) ops.push(Object.freeze({ kind: 'add', value: v }));
  for (let v = 1; v <= maxAdd; v += 1) ops.push(Object.freeze({ kind: 'add', value: -v }));
  for (const m of muls) ops.push(Object.freeze({ kind: 'multiply', value: m }));
  for (const d of divs) ops.push(Object.freeze({ kind: 'divide', value: d }));
  return Object.freeze(ops);
}

export function primitiveCycle(ops) {
  const n = ops.length;
  for (let p = 1; p < n; p += 1) {
    if (n % p !== 0) continue;
    let same = true;
    for (let i = 0; i < n; i += 1) {
      if (!sameOp(ops[i], ops[i % p])) { same = false; break; }
    }
    if (same) return false;
  }
  return true;
}

export function uniqueOpsForPairs(pairs, domain) {
  const out = [];
  for (const op of domain) {
    if (pairs.every(([a, b]) => applyOp(a, op) === b)) out.push(op);
  }
  return out;
}

export function uniqueOpForSubstream(seq, domain) {
  const pairs = [];
  for (let i = 0; i < seq.length - 1; i += 1) {
    if (seq[i] === seq[i + 1]) return null;
    pairs.push([seq[i], seq[i + 1]]);
  }
  const matches = uniqueOpsForPairs(pairs, domain);
  return matches.length === 1 ? matches[0] : null;
}

export function sameKindShiftOp(op, domain, rng) {
  const peers = domain.filter(cand => cand.kind === op.kind && cand.value !== op.value
    && (op.kind !== 'add' || Math.sign(cand.value) === Math.sign(op.value)));
  if (!peers.length) return null;
  const close = peers.filter(cand => op.kind !== 'add' || Math.abs(cand.value - op.value) <= 3);
  return pick(close.length ? close : peers, rng);
}

// Shared bounded LRU cache for valid instance lists
const instanceCache = new Map();
export function cacheGet(key, builder) {
  if (instanceCache.has(key)) return instanceCache.get(key);
  const val = builder();
  if (instanceCache.size > 1600) instanceCache.delete(instanceCache.keys().next().value);
  instanceCache.set(key, val);
  return val;
}

// ============================================================================
// Level Metadata (Pure relational descriptions — 12 calibrated levels)
// ============================================================================

export const LEVEL_RULES = Object.freeze({
  1: Object.freeze({
    level: 1,
    name: 'Tiny step shapes',
    shortName: 'Tiny step shapes',
    tier: 'First steps (Age 5+)',
    termCount: 5,
    summary: 'Five small friendly numbers (1–12) that move up, down, or stay steady by 0, 1, 2, or 3 steps.',
    whatToRemember: 'Watch the height shape of the four tiny steps (up, down, or flat) from left to right.',
    invariance: 'The starting number shifts up or down on a match. Only the exact step shape must agree.',
  }),
  2: Object.freeze({
    level: 2,
    name: 'Small two-step rhythms',
    shortName: '2-step +/− rhythm',
    tier: 'Early explorer',
    termCount: 5,
    summary: 'Two positive-number add or subtract steps alternate twice in order (all numbers stay positive 1–99).',
    whatToRemember: 'Remember both steps and their order (for example +4, then −2).',
    invariance: 'Starting numbers change on a match. Swapping the two steps is a non-match.',
  }),
  3: Object.freeze({
    level: 3,
    name: 'Mixed two-step cycles',
    shortName: '2-step mixed ops',
    tier: 'Core foundations',
    termCount: 5,
    summary: 'Two repeating operations combining +, −, ×, and ÷ across signed integers.',
    whatToRemember: 'Remember both operations, their exact numbers, and which comes first.',
    invariance: 'Starting numbers change. Every operation kind, size, and order must match.',
  }),
  4: Object.freeze({
    level: 4,
    name: 'Three-step cycles',
    shortName: '3-step cycle',
    tier: 'Core binding',
    termCount: 7,
    summary: 'Three repeating mixed operations shown twice in exact phase order.',
    whatToRemember: 'Hold all three operations in exact order — lures often alter only the third step or shift phase.',
    invariance: 'Starting numbers vary; a cyclic rotation (2nd, 3rd, 1st) is a non-match.',
  }),
  5: Object.freeze({
    level: 5,
    name: 'Four-step cycles',
    shortName: '4-step cycle',
    tier: 'Extended binding',
    termCount: 9,
    summary: 'Four primitive repeating mixed operations shown twice in exact order.',
    whatToRemember: 'Track all four ordered operations from left to right without collapsing or rotating them.',
    invariance: 'Starting numbers change; swapping any two slots or shifting phase breaks the match.',
  }),
  6: Object.freeze({
    level: 6,
    name: 'Changing steps (2nd-order)',
    shortName: '2nd-order steps',
    tier: 'Higher-order shift',
    termCount: 6,
    summary: 'The steps themselves follow a hidden rule — steadily drifting, scaling, or alternating in a meta-cycle.',
    whatToRemember: 'Find the differences between terms, then infer the rule governing how those steps change.',
    invariance: 'Matches change BOTH the starting number AND the opening gap — only the meta-rule matches.',
  }),
  7: Object.freeze({
    level: 7,
    name: 'Two-term recurrences',
    shortName: '2-term recurrence',
    tier: 'Ternary integration',
    termCount: 7,
    summary: 'Each new number combines the previous TWO numbers: xₙ = w₁·xₙ₋₁ + w₂·xₙ₋₂ + c.',
    whatToRemember: 'Hold the exact weight on the latest term, weight on the prior term, and constant offset.',
    invariance: 'Both opening seed numbers change on a match. Swapping w₁ and w₂ or shifting c breaks the match.',
  }),
  8: Object.freeze({
    level: 8,
    name: 'Interleaved dual streams',
    shortName: 'Dual streams',
    tier: 'Parallel attention',
    termCount: 8,
    summary: 'Two independent sequences are woven together: Stream A (odd positions) and Stream B (even positions).',
    whatToRemember: 'Split odd and even positions mentally and hold Stream A’s rule and Stream B’s rule in order.',
    invariance: 'Adjacent numbers are decoys. Swapping Stream A with Stream B is a non-match.',
  }),
  9: Object.freeze({
    level: 9,
    name: 'State-gated conditional rules',
    shortName: 'Conditional rules',
    tier: 'Non-linear branching',
    termCount: 8,
    summary: 'The next step depends on the current number’s value (even vs odd, or ≥0 vs <0) — never on position.',
    whatToRemember: 'Identify the gate condition and both exact branches. Branch order changes whenever the start changes.',
    invariance: 'Matches fire the two branches in a different sequence; only the exact IF/ELSE law matches.',
  }),
  10: Object.freeze({
    level: 10,
    name: 'Coupled cross-stream systems',
    shortName: 'Coupled streams',
    tier: 'Systems reasoning',
    termCount: 8,
    summary: 'Two interleaved streams where one stream drives the other (B→A, A→B) or both feed into each other (A↔B).',
    whatToRemember: 'Infer the causal direction, coupling sign (+ or −), offsets, and driver rule.',
    invariance: 'Both starting values vary. Reversing B→A to A→B or flipping coupling polarity breaks the match.',
  }),
  11: Object.freeze({
    level: 11,
    name: 'Higher-order dual dynamics',
    shortName: '2nd-order dual',
    tier: 'Multi-order synthesis',
    termCount: 10,
    summary: 'Two interleaved 5-term streams where one or both streams accelerate via a 2nd-order step drift.',
    whatToRemember: 'Demultiplex odd/even streams AND differentiate accelerating channel(s) to extract exact drifts and ops.',
    invariance: 'Matches vary BOTH starting values AND opening step sizes on accelerating streams.',
  }),
  12: Object.freeze({
    level: 12,
    name: 'Pure structural isomorphism',
    shortName: 'Pure isomorphism',
    tier: 'Apex abstraction',
    termCount: 10,
    summary: 'Pure qualitative causal architecture (dual-stream, coupled, or 4-step symbolic schemas) with every constant free to change.',
    whatToRemember: 'Strip away every specific number and match the exact underlying structural architecture alone.',
    invariance: 'BOTH starting values AND every underlying constant change on a match — only pure form agrees.',
  }),
});

export function getLevelRule(level) {
  return LEVEL_RULES[level] || LEVEL_RULES[1];
}

// ============================================================================
// Domains & Catalogues for Levels 1–6
// ============================================================================

// Level 1: 4-step finger-countable shapes over {-3..+3}^4 with all 5 terms in 1..12
// and >= 3 distinct valid starts (span <= 9). Count: > 2,200 distinct patterns!
const L1_STEP_DOMAIN = Object.freeze([-3, -2, -1, 0, 1, 2, 3]);

function classifyL1Shape(steps) {
  const allPos = steps.every(d => d > 0);
  const allNeg = steps.every(d => d < 0);
  const allZero = steps.every(d => d === 0);
  const allNonNeg = steps.every(d => d >= 0);
  const allNonPos = steps.every(d => d <= 0);
  if (allZero) return 'flat';
  if (steps[0] === steps[1] && steps[1] === steps[2] && steps[2] === steps[3]) {
    return steps[0] > 0 ? 'steady-up' : 'steady-down';
  }
  if (steps[0] === steps[2] && steps[1] === steps[3]) {
    if (Math.sign(steps[0]) === -Math.sign(steps[1]) && steps[0] !== 0) return 'bounce';
    return 'rhythm';
  }
  if (steps[0] >= 0 && steps[1] >= 0 && steps[2] <= 0 && steps[3] <= 0 && (steps[0] + steps[1] > 0) && (steps[2] + steps[3] < 0)) {
    return 'hill';
  }
  if (steps[0] <= 0 && steps[1] <= 0 && steps[2] >= 0 && steps[3] >= 0 && (steps[0] + steps[1] < 0) && (steps[2] + steps[3] > 0)) {
    return 'valley';
  }
  if (allPos || allNonNeg) return 'climb';
  if (allNeg || allNonPos) return 'drop';
  return 'gentle';
}

export const L1_PATTERNS = (() => {
  const list = [];
  for (const d0 of L1_STEP_DOMAIN) {
    for (const d1 of L1_STEP_DOMAIN) {
      for (const d2 of L1_STEP_DOMAIN) {
        for (const d3 of L1_STEP_DOMAIN) {
          const p0 = 0;
          const p1 = d0;
          const p2 = p1 + d1;
          const p3 = p2 + d2;
          const p4 = p3 + d3;
          const minP = Math.min(p0, p1, p2, p3, p4);
          const maxP = Math.max(p0, p1, p2, p3, p4);
          // All 5 terms in 1..12 with at least 3 distinct positive starts
          if (maxP - minP > 9) continue;
          const steps = Object.freeze([d0, d1, d2, d3]);
          list.push(Object.freeze({
            level: 1,
            kind: 'tiny-shape',
            steps,
            shape: classifyL1Shape(steps),
            minStart: 1 - minP,
            maxStart: 12 - maxP,
          }));
        }
      }
    }
  }
  return Object.freeze(list);
})();

const L1_BY_SHAPE = (() => {
  const map = new Map();
  for (const p of L1_PATTERNS) {
    if (!map.has(p.shape)) map.set(p.shape, []);
    map.get(p.shape).push(p);
  }
  return map;
})();

// Level 2: Positive-only repeating 2-step add/sub rhythm [a, b], a,b in ±1..±18
// Count: 36 * 34 = 1,224 distinct playable patterns!
const L2_STEPS = Object.freeze([
  ...Array.from({ length: 18 }, (_, i) => i + 1),
  ...Array.from({ length: 18 }, (_, i) => -(i + 1)),
]);

export const L2_PATTERNS = Object.freeze(
  L2_STEPS.flatMap(a => L2_STEPS
    .filter(b => a !== b && a + b !== 0)
    .map(b => Object.freeze({ level: 2, kind: 'cycle-add', steps: Object.freeze([a, b]) })))
);

// Level 3: Signed 2-step mixed cycle (+, -, ×2..4, ÷2..4), ±1..±20
// Count: > 2,000 distinct playable patterns!
export const L3_OPS = makeOps(20, [2, 3, 4], [2, 3, 4]);
const L3_STARTS = Object.freeze([
  ...Array.from({ length: 96 }, (_, i) => i + 1),
  ...Array.from({ length: 64 }, (_, i) => -(i + 1)),
]);

export const L3_PATTERNS = Object.freeze(
  L3_OPS.flatMap(first => L3_OPS
    .filter(second => !sameOp(first, second)
      && !(first.kind === 'add' && second.kind === 'add' && first.value + second.value === 0)
      && !(first.kind === 'divide' && second.kind === 'divide')
      && !(['multiply', 'divide'].includes(first.kind) && ['multiply', 'divide'].includes(second.kind)
        && first.kind !== second.kind && first.value === second.value))
    .map(second => Object.freeze({ level: 3, kind: 'cycle', period: 2, operations: Object.freeze([first, second]) })))
);

// Level 4: 3-step asymmetric mixed cycle (7 terms) — > 30,000 patterns
export const L4_OPS = makeOps(15, [2, 3], [2, 3]);

// Level 5: 4-step primitive mixed cycle (9 terms) — > 500,000 patterns
export const L5_OPS = makeOps(12, [2, 3], [2, 3]);

// Level 6: 2nd-order changing steps (6 terms) — > 1,400 distinct patterns!
const L6_DRIFTS = Object.freeze([
  ...Array.from({ length: 20 }, (_, i) => i + 1),
  ...Array.from({ length: 20 }, (_, i) => -(i + 1)),
]);
const L6_SCALE_OPS = Object.freeze([
  Object.freeze({ kind: 'multiply', value: 2 }),
  Object.freeze({ kind: 'multiply', value: 3 }),
  Object.freeze({ kind: 'multiply', value: -2 }),
  Object.freeze({ kind: 'divide', value: 2 }),
  Object.freeze({ kind: 'divide', value: 3 }),
]);
const L6_ALT_DRIFTS = Object.freeze([
  ...Array.from({ length: 18 }, (_, i) => i + 1),
  ...Array.from({ length: 18 }, (_, i) => -(i + 1)),
]);
const L6_META_MULDIV = Object.freeze([
  Object.freeze({ kind: 'multiply', value: 2 }),
  Object.freeze({ kind: 'multiply', value: 3 }),
  Object.freeze({ kind: 'divide', value: 2 }),
  Object.freeze({ kind: 'divide', value: 3 }),
]);
const L6_META_ADDS = Object.freeze([
  ...Array.from({ length: 12 }, (_, i) => Object.freeze({ kind: 'add', value: i + 1 })),
  ...Array.from({ length: 12 }, (_, i) => Object.freeze({ kind: 'add', value: -(i + 1) })),
]);
const L6_META_DOMAIN = Object.freeze([...L6_META_ADDS, ...L6_META_MULDIV]);

export const L6_PATTERNS = Object.freeze([
  ...L6_DRIFTS.map(drift => Object.freeze({ level: 6, kind: 'second-order', subtype: 'drift', drift })),
  ...L6_SCALE_OPS.map(scale => Object.freeze({ level: 6, kind: 'second-order', subtype: 'scale', scale })),
  ...L6_ALT_DRIFTS.flatMap(a => L6_ALT_DRIFTS
    .filter(b => a !== b && a + b !== 0)
    .map(b => Object.freeze({ level: 6, kind: 'second-order', subtype: 'alt-drift', drifts: Object.freeze([a, b]) }))),
  ...L6_META_MULDIV.flatMap(md => L6_META_ADDS.flatMap(ad => [
    Object.freeze({ level: 6, kind: 'second-order', subtype: 'mixed-meta', ops: Object.freeze([md, ad]) }),
    Object.freeze({ level: 6, kind: 'second-order', subtype: 'mixed-meta', ops: Object.freeze([ad, md]) }),
  ])),
]);

// ============================================================================
// Zero-Trust Extractors for Levels 1–6
// ============================================================================

export function extractLevel1(terms) {
  if (!Array.isArray(terms) || terms.length !== 5 || !terms.every(v => Number.isSafeInteger(v) && v >= 1 && v <= 12)) {
    return null;
  }
  const steps = [terms[1] - terms[0], terms[2] - terms[1], terms[3] - terms[2], terms[4] - terms[3]];
  if (steps.some(d => d < -3 || d > 3)) return null;
  const p = [0, steps[0], steps[0] + steps[1], steps[0] + steps[1] + steps[2], steps[0] + steps[1] + steps[2] + steps[3]];
  const minP = Math.min(...p);
  const maxP = Math.max(...p);
  if (maxP - minP > 9) return null;
  return { level: 1, kind: 'tiny-shape', steps, shape: classifyL1Shape(steps) };
}

export function extractLevel2(terms) {
  if (!Array.isArray(terms) || terms.length !== 5 || !terms.every(v => Number.isSafeInteger(v) && v >= 1 && v <= 99)) {
    return null;
  }
  const d0 = terms[1] - terms[0];
  const d1 = terms[2] - terms[1];
  if (d0 === 0 || d1 === 0 || d0 === d1 || d0 + d1 === 0) return null;
  if (Math.abs(d0) > 18 || Math.abs(d1) > 18) return null;
  if (terms[3] - terms[2] !== d0 || terms[4] - terms[3] !== d1) return null;
  return { level: 2, kind: 'cycle-add', steps: [d0, d1] };
}

export function extractCycle(terms, period, domain, level, maxAbs = 999) {
  if (!Array.isArray(terms) || terms.length !== 2 * period + 1
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;
  const operations = [];
  for (let slot = 0; slot < period; slot += 1) {
    const pairs = [];
    for (let i = slot; i < terms.length - 1; i += period) {
      if (terms[i] === terms[i + 1]) return null;
      pairs.push([terms[i], terms[i + 1]]);
    }
    const matches = uniqueOpsForPairs(pairs, domain);
    if (matches.length !== 1) return null;
    operations.push(matches[0]);
  }
  if (!primitiveCycle(operations)) return null;
  if (period === 2 && operations[0].kind === 'add' && operations[1].kind === 'add'
    && operations[0].value + operations[1].value === 0) return null;
  return { level, kind: 'cycle', period, operations };
}

export function extractLevel3(terms) {
  return extractCycle(terms, 2, L3_OPS, 3, 600);
}

export function extractLevel4(terms) {
  return extractCycle(terms, 3, L4_OPS, 4, 999);
}

export function extractLevel5(terms) {
  return extractCycle(terms, 4, L5_OPS, 5, 1500);
}

export function extractLevel6(terms) {
  if (!Array.isArray(terms) || terms.length !== 6 || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= 999)) {
    return null;
  }
  const diffs = [];
  for (let i = 0; i < 5; i += 1) {
    const d = terms[i + 1] - terms[i];
    if (d === 0) return null;
    diffs.push(d);
  }
  // Reject 1st-order constant or period-2 cycles
  if (diffs.every(d => d === diffs[0])) return null;
  if (diffs[0] === diffs[2] && diffs[2] === diffs[4] && diffs[1] === diffs[3]) return null;

  // 1. Constant 2nd-order drift
  const dd = [diffs[1] - diffs[0], diffs[2] - diffs[1], diffs[3] - diffs[2], diffs[4] - diffs[3]];
  if (dd[0] !== 0 && Math.abs(dd[0]) <= 20 && dd.every(v => v === dd[0])) {
    return { level: 6, kind: 'second-order', subtype: 'drift', drift: dd[0] };
  }

  // 2. Geometric step scaling
  const scaleMatches = L6_SCALE_OPS.filter(op =>
    diffs.slice(0, 4).every((d, i) => applyOp(d, op) === diffs[i + 1])
  );
  if (scaleMatches.length === 1) {
    return { level: 6, kind: 'second-order', subtype: 'scale', scale: scaleMatches[0] };
  }

  // 3. Alternating 2-step meta-drift
  if (dd[0] !== 0 && dd[1] !== 0 && dd[0] !== dd[1] && dd[0] + dd[1] !== 0
    && Math.abs(dd[0]) <= 18 && Math.abs(dd[1]) <= 18
    && dd[2] === dd[0] && dd[3] === dd[1]) {
    return { level: 6, kind: 'second-order', subtype: 'alt-drift', drifts: [dd[0], dd[1]] };
  }

  // 4. Mixed 2-step meta-cycle on diffs (one mul/div, one add)
  const slot0 = uniqueOpsForPairs([[diffs[0], diffs[1]], [diffs[2], diffs[3]]], L6_META_DOMAIN);
  const slot1 = uniqueOpsForPairs([[diffs[1], diffs[2]], [diffs[3], diffs[4]]], L6_META_DOMAIN);
  if (slot0.length === 1 && slot1.length === 1) {
    const o0 = slot0[0];
    const o1 = slot1[0];
    const hasMD = (o0.kind !== 'add') !== (o1.kind !== 'add');
    if (hasMD && diffs[0] !== diffs[1] && diffs[1] !== diffs[2] && diffs[2] !== diffs[3] && diffs[3] !== diffs[4]) {
      return { level: 6, kind: 'second-order', subtype: 'mixed-meta', ops: [o0, o1] };
    }
  }
  return null;
}

// ============================================================================
// Evaluators & Instance Finders for Levels 1–6
// ============================================================================

export function evalLevel1(pattern, start) {
  const terms = [start];
  for (let i = 0; i < 4; i += 1) terms.push(terms[i] + pattern.steps[i]);
  if (terms.some(v => v < 1 || v > 12)) return null;
  const nextValue = Math.max(1, Math.min(12, terms[4] + pattern.steps[3]));
  const ext = extractLevel1(terms);
  if (!ext || ext.steps.some((v, i) => v !== pattern.steps[i])) return null;
  return { terms, nextValue };
}

export function evalLevel2(pattern, start) {
  const terms = [start];
  for (let i = 0; i < 5; i += 1) terms.push(terms[i] + pattern.steps[i % 2]);
  const nextValue = terms.pop();
  if (terms.some(v => v < 1 || v > 99) || nextValue < 1 || nextValue > 120) return null;
  const ext = extractLevel2(terms);
  if (!ext || ext.steps[0] !== pattern.steps[0] || ext.steps[1] !== pattern.steps[1]) return null;
  return { terms, nextValue };
}

export function evalCycle(pattern, start, maxAbs) {
  const period = pattern.operations.length;
  const terms = [start];
  for (let i = 0; i <= 2 * period; i += 1) {
    const next = applyOp(terms[i], pattern.operations[i % period]);
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs || next === terms[i]) return null;
    terms.push(next);
  }
  const nextValue = terms.pop();
  const ext = pattern.level === 3 ? extractLevel3(terms)
    : pattern.level === 4 ? extractLevel4(terms)
    : extractLevel5(terms);
  if (!ext || ext.operations.length !== period
    || ext.operations.some((op, idx) => !sameOp(op, pattern.operations[idx]))) return null;
  return { terms, nextValue };
}

export function evalLevel6(pattern, start, initDelta) {
  if (initDelta === 0) return null;
  const terms = [start];
  let delta = initDelta;
  for (let i = 0; i < 6; i += 1) {
    const next = terms[i] + delta;
    if (!Number.isSafeInteger(next) || Math.abs(next) > 999 || next === terms[i]) return null;
    terms.push(next);
    if (i < 5) {
      if (pattern.subtype === 'drift') delta += pattern.drift;
      else if (pattern.subtype === 'scale') delta = applyOp(delta, pattern.scale);
      else if (pattern.subtype === 'alt-drift') delta += pattern.drifts[i % 2];
      else delta = applyOp(delta, pattern.ops[i % 2]);
      if (!Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > 400) return null;
    }
  }
  const nextValue = terms.pop();
  const ext = extractLevel6(terms);
  if (!ext || ext.subtype !== pattern.subtype) return null;
  if (pattern.subtype === 'drift' && ext.drift !== pattern.drift) return null;
  if (pattern.subtype === 'scale' && !sameOp(ext.scale, pattern.scale)) return null;
  if (pattern.subtype === 'alt-drift' && (ext.drifts[0] !== pattern.drifts[0] || ext.drifts[1] !== pattern.drifts[1])) return null;
  if (pattern.subtype === 'mixed-meta' && (!sameOp(ext.ops[0], pattern.ops[0]) || !sameOp(ext.ops[1], pattern.ops[1]))) return null;
  return { terms, nextValue };
}

export function findInstancesLow(pattern, key, rng, avoidTerms = null) {
  const avoidFirst = avoidTerms ? avoidTerms[0] : null;
  const avoidGap = avoidTerms && avoidTerms.length > 1 ? avoidTerms[1] - avoidTerms[0] : null;

  if (pattern.level === 1) {
    const all = cacheGet(key, () => {
      const list = [];
      for (let s = 1; s <= 12; s += 1) {
        const res = evalLevel1(pattern, s);
        if (res) list.push(res);
      }
      return list;
    });
    const filtered = avoidFirst === null ? all : all.filter(item => item.terms[0] !== avoidFirst);
    return filtered.length ? pick(filtered, rng) : null;
  }

  if (pattern.level === 2) {
    const all = cacheGet(key, () => {
      const list = [];
      for (let s = 1; s <= 99; s += 1) {
        const res = evalLevel2(pattern, s);
        if (res) list.push(res);
      }
      return list;
    });
    const filtered = avoidFirst === null ? all : all.filter(item => item.terms[0] !== avoidFirst);
    return filtered.length ? pick(filtered, rng) : null;
  }

  if (pattern.level === 3) {
    const all = cacheGet(key, () => {
      const list = [];
      for (const s of L3_STARTS) {
        const res = evalCycle(pattern, s, 600);
        if (res) list.push(res);
      }
      return list;
    });
    if (all.length < 3) return null;
    const filtered = avoidFirst === null ? all : all.filter(item => item.terms[0] !== avoidFirst);
    return filtered.length ? pick(filtered, rng) : null;
  }

  if (pattern.level === 4 || pattern.level === 5) {
    const maxAbs = pattern.level === 4 ? 999 : 1500;
    const all = cacheGet(key, () => {
      const list = [];
      for (let s = -64; s <= 96; s += 1) {
        if (s === 0) continue;
        const res = evalCycle(pattern, s, maxAbs);
        if (res) list.push(res);
      }
      if (list.length < 4) {
        for (const step of [2, 3, 4, 6, 8, 9, 12, 16, 18, 24, 27, 36, 48, 54, 72, 81, 96, 108, 144, 162, 216, 243, 324]) {
          for (const sign of [1, -1]) {
            const s = sign * step;
            if (s >= -64 && s <= 96) continue;
            const res = evalCycle(pattern, s, maxAbs);
            if (res) list.push(res);
          }
        }
      }
      return list;
    });
    if (all.length < 2) return null;
    const filtered = avoidFirst === null ? all : all.filter(item => item.terms[0] !== avoidFirst);
    return filtered.length ? pick(filtered, rng) : null;
  }

  if (pattern.level === 6) {
    const all = cacheGet(key, () => {
      const list = [];
      const deltas = pattern.subtype === 'scale'
        ? [-256, -243, -162, -128, -81, -72, -64, -54, -48, -36, -32, -27, -24, -18, -16, -12, -9, -8, -6, -4, -3, -2, -1,
            1, 2, 3, 4, 6, 8, 9, 12, 16, 18, 24, 27, 32, 36, 48, 54, 64, 72, 81, 128, 162, 243, 256]
        : pattern.subtype === 'mixed-meta'
          ? Array.from({ length: 217 }, (_, i) => i - 108).filter(d => d !== 0)
          : Array.from({ length: 49 }, (_, i) => i - 24).filter(d => d !== 0);
      for (let s = -24; s <= 36; s += 3) {
        let perStart = 0;
        for (const d0 of deltas) {
          const res = evalLevel6(pattern, s, d0);
          if (res) {
            list.push(res);
            perStart += 1;
            if (perStart >= 4) break;
          }
        }
        if (list.length >= 64) return list;
      }
      return list;
    });
    if (all.length < 2) return null;
    const variedBoth = avoidFirst === null ? all
      : all.filter(item => item.terms[0] !== avoidFirst && (item.terms[1] - item.terms[0]) !== avoidGap);
    if (variedBoth.length) return pick(variedBoth, rng);
    const variedStart = avoidFirst === null ? all : all.filter(item => item.terms[0] !== avoidFirst);
    return variedStart.length ? pick(variedStart, rng) : null;
  }

  return null;
}

export function l1ShapeDistance(a, b) {
  let sum = 0;
  let dirDiffs = 0;
  for (let i = 0; i < 4; i += 1) {
    sum += Math.abs(a.steps[i] - b.steps[i]);
    if (Math.sign(a.steps[i]) !== Math.sign(b.steps[i])) dirDiffs += 1;
  }
  return { sum, dirDiffs };
}

export function pickFreshLowPattern(level, rng) {
  if (level === 1) {
    // 65% intuitive child-friendly named shapes (stairs, hills, valleys, bounces), 35% full >2,200 catalogue
    if (rng() < 0.65) {
      const intuitive = ['steady-up', 'steady-down', 'bounce', 'hill', 'valley', 'climb', 'drop', 'rhythm', 'flat']
        .map(s => L1_BY_SHAPE.get(s) || [])
        .filter(g => g.length > 0);
      return weightedPick(intuitive, rng);
    }
    return pick(L1_PATTERNS, rng);
  }
  if (level === 2) return pick(L2_PATTERNS, rng);
  if (level === 3) {
    const groups = new Map();
    for (const p of L3_PATTERNS) {
      const k = p.operations.map(opFamily).join('/');
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }
    return weightedPick([...groups.values()], rng);
  }
  if (level === 4 || level === 5) {
    const period = level === 4 ? 3 : 4;
    const domain = level === 4 ? L4_OPS : L5_OPS;
    const mulDivs = domain.filter(o => o.kind !== 'add');
    const adds = domain.filter(o => o.kind === 'add');
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const ops = [];
      const includeMD = rng() < 0.68;
      const mdSlot = includeMD ? Math.floor(rng() * period) : -1;
      for (let slot = 0; slot < period; slot += 1) {
        if (slot === mdSlot) ops.push(pick(mulDivs, rng));
        else ops.push(rng() < 0.18 ? pick(mulDivs, rng) : pick(adds, rng));
      }
      if (!primitiveCycle(ops)) continue;
      // Avoid immediate cancelling mul/div or add/sub pairs
      let trivial = false;
      for (let i = 0; i < period; i += 1) {
        const a = ops[i];
        const b = ops[(i + 1) % period];
        if (a.kind === 'divide' && b.kind === 'divide') { trivial = true; break; }
        if (a.kind === 'multiply' && b.kind === 'divide' && a.value === b.value) { trivial = true; break; }
        if (a.kind === 'divide' && b.kind === 'multiply' && a.value === b.value) { trivial = true; break; }
      }
      if (trivial) continue;
      return { level, kind: 'cycle', period, operations: ops };
    }
    return null;
  }
  if (level === 6) {
    const bySubtype = ['drift', 'scale', 'alt-drift', 'mixed-meta']
      .map(st => L6_PATTERNS.filter(p => p.subtype === st));
    return weightedPick(bySubtype, rng);
  }
  return null;
}

export function buildLureCandidatesLow(level, avoidPattern, rng, lureSlot = 0) {
  const list = [];
  if (level === 1) {
    // High-contrast child-friendly non-matches (clearly different direction/shape!)
    const contrasting = L1_PATTERNS.filter(p => {
      if (p.shape === avoidPattern.shape && avoidPattern.shape !== 'gentle') return false;
      const { sum, dirDiffs } = l1ShapeDistance(p, avoidPattern);
      return sum >= 5 && dirDiffs >= 2;
    });
    const intuitiveContrast = contrasting.filter(p => p.shape !== 'gentle');
    if (intuitiveContrast.length && rng() < 0.7) {
      list.push({ method: 'contrasting-shape', candidates: intuitiveContrast });
    }
    if (contrasting.length) list.push({ method: 'contrasting-shape', candidates: contrasting });
    return list;
  }
  if (level === 2) {
    const [a, b] = avoidPattern.steps;
    const swap = L2_PATTERNS.filter(p => p.steps[0] === b && p.steps[1] === a);
    const slot0 = L2_PATTERNS.filter(p => p.steps[1] === b && p.steps[0] !== a && Math.sign(p.steps[0]) === Math.sign(a));
    const slot1 = L2_PATTERNS.filter(p => p.steps[0] === a && p.steps[1] !== b && Math.sign(p.steps[1]) === Math.sign(b));
    const signFlip = L2_PATTERNS.filter(p => (p.steps[0] === -a && p.steps[1] === b) || (p.steps[0] === a && p.steps[1] === -b));
    const ordered = [
      { method: 'order-swap', candidates: swap },
      { method: 'same-kind-slot-0', candidates: slot0 },
      { method: 'order-swap', candidates: swap },
      { method: 'same-kind-slot-1', candidates: slot1 },
      { method: 'sign-flip', candidates: signFlip },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
    return list;
  }
  if (level === 3) {
    const [o0, o1] = avoidPattern.operations;
    const swap = L3_PATTERNS.filter(p => sameOp(p.operations[0], o1) && sameOp(p.operations[1], o0));
    const sameKind0 = L3_PATTERNS.filter(p => sameOp(p.operations[1], o1) && !sameOp(p.operations[0], o0)
      && opFamily(p.operations[0]) === opFamily(o0));
    const sameKind1 = L3_PATTERNS.filter(p => sameOp(p.operations[0], o0) && !sameOp(p.operations[1], o1)
      && opFamily(p.operations[1]) === opFamily(o1));
    const oneVar = L3_PATTERNS.filter(p => sameOp(p.operations[0], o0) !== sameOp(p.operations[1], o1));
    const ordered = [
      { method: 'order-swap', candidates: swap },
      { method: 'same-kind-slot-0', candidates: sameKind0 },
      { method: 'order-swap', candidates: swap },
      { method: 'same-kind-slot-1', candidates: sameKind1 },
      { method: 'one-operation-variation', candidates: oneVar },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
    return list;
  }
  if (level === 4 || level === 5) {
    const period = level === 4 ? 3 : 4;
    const domain = level === 4 ? L4_OPS : L5_OPS;
    const ops = avoidPattern.operations;
    const strategies = [];
    // Prioritize last slot (defeats prefix-only bots) and swaps/rotations (defeats unordered bots)
    for (const slot of period === 3 ? [2, 0, 1] : [3, 2, 0, 1]) {
      strategies.push(() => {
        const alt = sameKindShiftOp(ops[slot], domain, rng);
        if (!alt) return null;
        const nextOps = ops.slice();
        nextOps[slot] = alt;
        return { method: `same-kind-slot-${slot}`, pattern: { level, kind: 'cycle', period, operations: nextOps } };
      });
    }
    strategies.push(() => {
      const nextOps = ops.slice();
      const idx = period - 2;
      [nextOps[idx], nextOps[idx + 1]] = [nextOps[idx + 1], nextOps[idx]];
      return { method: 'order-swap', pattern: { level, kind: 'cycle', period, operations: nextOps } };
    });
    strategies.push(() => ({
      method: 'cyclic-shift',
      pattern: { level, kind: 'cycle', period, operations: [...ops.slice(1), ops[0]] },
    }));
    strategies.push(() => {
      const nextOps = ops.slice();
      [nextOps[0], nextOps[1]] = [nextOps[1], nextOps[0]];
      return { method: 'order-swap', pattern: { level, kind: 'cycle', period, operations: nextOps } };
    });
    for (let i = 0; i < strategies.length; i += 1) {
      const built = strategies[(lureSlot + i) % strategies.length]();
      if (built && primitiveCycle(built.pattern.operations)
        && built.pattern.operations.some((op, idx) => !sameOp(op, ops[idx]))) {
        list.push({ method: built.method, candidates: [built.pattern] });
      }
    }
    return list;
  }
  if (level === 6) {
    if (avoidPattern.subtype === 'drift') {
      const d = avoidPattern.drift;
      const opp = L6_PATTERNS.filter(p => p.subtype === 'drift' && p.drift === -d);
      const sameSign = L6_PATTERNS.filter(p => p.subtype === 'drift' && Math.sign(p.drift) === Math.sign(d) && p.drift !== d);
      const altMimic = L6_PATTERNS.filter(p => p.subtype === 'alt-drift' && (p.drifts[0] === d || p.drifts[1] === d));
      const scales = L6_PATTERNS.filter(p => p.subtype === 'scale');
      const ordered = [
        { method: 'polarity-flip', candidates: opp },
        { method: 'second-order-shift', candidates: sameSign },
        { method: 'polarity-flip', candidates: opp },
        { method: 'second-order-family-mimic', candidates: altMimic },
        { method: 'second-order-scale-mimic', candidates: scales },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else if (avoidPattern.subtype === 'alt-drift') {
      const [a, b] = avoidPattern.drifts;
      const swap = L6_PATTERNS.filter(p => p.subtype === 'alt-drift' && p.drifts[0] === b && p.drifts[1] === a);
      const slot0 = L6_PATTERNS.filter(p => p.subtype === 'alt-drift' && p.drifts[1] === b && p.drifts[0] !== a && Math.sign(p.drifts[0]) === Math.sign(a));
      const slot1 = L6_PATTERNS.filter(p => p.subtype === 'alt-drift' && p.drifts[0] === a && p.drifts[1] !== b && Math.sign(p.drifts[1]) === Math.sign(b));
      const driftMimic = L6_PATTERNS.filter(p => p.subtype === 'drift' && (p.drift === a || p.drift === b));
      const ordered = [
        { method: 'order-swap', candidates: swap },
        { method: 'same-kind-slot-0', candidates: slot0 },
        { method: 'order-swap', candidates: swap },
        { method: 'same-kind-slot-1', candidates: slot1 },
        { method: 'second-order-family-mimic', candidates: driftMimic },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else if (avoidPattern.subtype === 'mixed-meta') {
      const [o0, o1] = avoidPattern.ops;
      const swap = L6_PATTERNS.filter(p => p.subtype === 'mixed-meta' && sameOp(p.ops[0], o1) && sameOp(p.ops[1], o0));
      const shift0 = L6_PATTERNS.filter(p => p.subtype === 'mixed-meta' && sameOp(p.ops[1], o1) && !sameOp(p.ops[0], o0) && opFamily(p.ops[0]) === opFamily(o0));
      const shift1 = L6_PATTERNS.filter(p => p.subtype === 'mixed-meta' && sameOp(p.ops[0], o0) && !sameOp(p.ops[1], o1) && opFamily(p.ops[1]) === opFamily(o1));
      const scales = L6_PATTERNS.filter(p => p.subtype === 'scale');
      const ordered = [
        { method: 'order-swap', candidates: swap },
        { method: 'same-kind-slot-0', candidates: shift0 },
        { method: 'order-swap', candidates: swap },
        { method: 'same-kind-slot-1', candidates: shift1 },
        { method: 'second-order-scale-mimic', candidates: scales },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else {
      const otherScale = L6_PATTERNS.filter(p => p.subtype === 'scale' && !sameOp(p.scale, avoidPattern.scale));
      const mixedMimic = L6_PATTERNS.filter(p => p.subtype === 'mixed-meta');
      list.push({ method: 'second-order-scale-shift', candidates: otherScale });
      list.push({ method: 'second-order-family-mimic', candidates: mixedMimic });
    }
    return list;
  }
  return list;
}

/**
 * NumberVision v4 — Higher-Order Relational Levels 7–11.
 *
 * Level 7: Linear two-term recurrences (RC-3, rank-3 verified) — > 1,300 patterns
 * Level 8: Interleaved dual streams (parallel channels)        — 1,406 patterns
 * Level 9: State-gated conditional rules (non-linear IF/ELSE)  — > 1,150 patterns
 * Level 10: Coupled cross-stream systems (RC-4 causal loops)   — 1,732 patterns
 * Level 11: Higher-order dual dynamics (2nd-order dual)        — 1,896 patterns
 */

import {
  pick, weightedPick, applyOp, sameOp, opFamily, makeOps,
  uniqueOpForSubstream, cacheGet,
} from './relational-core.mjs';

// ============================================================================
// Level 7: Two-Term Linear Recurrences (x_n = w1*x_{n-1} + w2*x_{n-2} + c)
// ============================================================================

const L7_WEIGHTS = Object.freeze([
  [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 1], [1, 2], [-2, 1], [1, -2],
  [2, -2], [-2, 2], [-2, -1], [-1, -2],
  [0, -1], [0, 2], [0, -2], [0, 3], [0, -3],
  [3, -1], [-3, 1], [3, -2], [-3, 2],
  [1, 3], [1, -3], [-1, 3], [-1, -3],
  [2, -3], [-2, 3], [3, 1], [-3, -1],
  [4, -1], [-4, 1], [2, 2],
]);
const L7_OFFSETS = Object.freeze(Array.from({ length: 41 }, (_, i) => i - 20)); // -20..+20 (41 offsets)

// 1,310 distinct full-rank-3 linear recurrences (excludes (2,-1) L6 drift, (0,1) period-2, and w1+w2=1,c=0 rank-2)
export const L7_PATTERNS = Object.freeze(
  L7_WEIGHTS.flatMap(([w1, w2]) => L7_OFFSETS
    .filter(offset => !(w1 + w2 === 1 && offset === 0))
    .map(offset => Object.freeze({
      level: 7, kind: 'recurrence', w1, w2, offset,
    })))
);

function det3(r0, r1, r2) {
  return r0[0] * (r1[1] * r2[2] - r1[2] * r2[1])
    - r0[1] * (r1[0] * r2[2] - r1[2] * r2[0])
    + r0[2] * (r1[0] * r2[1] - r1[1] * r2[0]);
}

export function extractLevel7(terms, { allowLength = 7, maxAbs = 999 } = {}) {
  if (!Array.isArray(terms) || terms.length !== allowLength
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;

  const rows = [];
  for (let i = 2; i < terms.length; i += 1) {
    rows.push([terms[i - 1], terms[i - 2], 1, terms[i]]);
  }
  let solved = null;
  for (let a = 0; a < rows.length - 2 && !solved; a += 1) {
    for (let b = a + 1; b < rows.length - 1 && !solved; b += 1) {
      for (let c = b + 1; c < rows.length && !solved; c += 1) {
        const D = det3(rows[a], rows[b], rows[c]);
        if (D === 0) continue;
        const D1 = det3([rows[a][3], rows[a][1], 1], [rows[b][3], rows[b][1], 1], [rows[c][3], rows[c][1], 1]);
        const D2 = det3([rows[a][0], rows[a][3], 1], [rows[b][0], rows[b][3], 1], [rows[c][0], rows[c][3], 1]);
        const D3 = det3([rows[a][0], rows[a][1], rows[a][3]], [rows[b][0], rows[b][1], rows[b][3]], [rows[c][0], rows[c][1], rows[c][3]]);
        if (D1 % D !== 0 || D2 % D !== 0 || D3 % D !== 0) return null;
        solved = { w1: D1 / D, w2: D2 / D, offset: D3 / D };
      }
    }
  }
  if (!solved) return null;
  const { w1, w2, offset } = solved;
  if (w2 === 0 || (w1 === 2 && w2 === -1) || (w1 === 0 && w2 === 1)) return null;
  if (!L7_WEIGHTS.some(([a, b]) => a === w1 && b === w2)) return null;
  if (offset < -20 || offset > 20) return null;
  for (const [p1, p2, , target] of rows) {
    if (w1 * p1 + w2 * p2 + offset !== target) return null;
  }
  return { level: 7, kind: 'recurrence', w1, w2, offset };
}

export function evalLevel7(pattern, x0, x1, length = 7, maxAbs = 999) {
  const terms = [x0, x1];
  for (let i = 2; i <= length; i += 1) {
    const next = pattern.w1 * terms[i - 1] + pattern.w2 * terms[i - 2] + pattern.offset;
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs) return null;
    terms.push(next);
  }
  const nextValue = terms.pop();
  const ext = extractLevel7(terms, { allowLength: length, maxAbs });
  if (!ext || ext.w1 !== pattern.w1 || ext.w2 !== pattern.w2 || ext.offset !== pattern.offset) return null;
  return { terms, nextValue };
}

// ============================================================================
// Level 8: Interleaved Dual Streams (38 * 37 = 1,406 distinct patterns!)
// ============================================================================

export const L8_OPS = makeOps(16, [2, 3, 4], [2, 3, 4]); // 38 ops
export const L8_PATTERNS = Object.freeze(
  L8_OPS.flatMap(streamA => L8_OPS
    .filter(streamB => !sameOp(streamA, streamB))
    .map(streamB => Object.freeze({ level: 8, kind: 'dual-stream', streamA, streamB })))
);

export function extractLevel8(terms, { maxAbs = 999 } = {}) {
  if (!Array.isArray(terms) || terms.length !== 8
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;
  const a = [terms[0], terms[2], terms[4], terms[6]];
  const b = [terms[1], terms[3], terms[5], terms[7]];
  const streamA = uniqueOpForSubstream(a, L8_OPS);
  const streamB = uniqueOpForSubstream(b, L8_OPS);
  if (!streamA || !streamB || sameOp(streamA, streamB)) return null;
  // Reject overlap with simple period-2 additive cycle on adjacent terms
  const d0 = terms[1] - terms[0];
  const d1 = terms[2] - terms[1];
  if (terms[3] - terms[2] === d0 && terms[4] - terms[3] === d1
    && terms[5] - terms[4] === d0 && terms[6] - terms[5] === d1 && terms[7] - terms[6] === d0) {
    return null;
  }
  return { level: 8, kind: 'dual-stream', streamA, streamB };
}

export function evalLevel8(pattern, a0, b0, maxAbs = 999) {
  const a = [a0];
  const b = [b0];
  for (let i = 0; i < 4; i += 1) {
    const na = applyOp(a[i], pattern.streamA);
    const nb = i < 3 ? applyOp(b[i], pattern.streamB) : 0;
    if (!Number.isSafeInteger(na) || Math.abs(na) > maxAbs || na === a[i]) return null;
    if (i < 3 && (!Number.isSafeInteger(nb) || Math.abs(nb) > maxAbs || nb === b[i])) return null;
    a.push(na);
    if (i < 3) b.push(nb);
  }
  const terms = [a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3]];
  const nextValue = a[4];
  const ext = extractLevel8(terms, { maxAbs });
  if (!ext || !sameOp(ext.streamA, pattern.streamA) || !sameOp(ext.streamB, pattern.streamB)) return null;
  return { terms, nextValue };
}

// ============================================================================
// Level 9: State-Gated Conditional Rules (> 1,150 distinct non-alternating rules!)
//   1. Sign Gate: x >= 0 -> x + nonNegStep (-28..-1), x < 0 -> x + negStep (+1..+28), |a| != |b| -> 756
//   2. Parity-Halve Gate: even -> x/2 + c (-10..+10), odd -> x + k (odd in ±1..±15) -> 336
//   3. Parity-Affine Gate: even -> x/2 + c (-8..+8), odd -> 3x + k (k in ±1,±3,±5) -> 102
//   Total: 1,194 distinct playable conditional rules!
// ============================================================================

const L9_SIGN_POS = Object.freeze(Array.from({ length: 28 }, (_, i) => -(i + 1)));
const L9_SIGN_NEG = Object.freeze(Array.from({ length: 28 }, (_, i) => i + 1));
const L9_PARITY_EVEN_SHIFTS = Object.freeze(Array.from({ length: 21 }, (_, i) => i - 10)); // -10..+10
const L9_PARITY_ODD_STEPS = Object.freeze([-15, -13, -11, -9, -7, -5, -3, -1, 1, 3, 5, 7, 9, 11, 13, 15]);
const L9_AFFINE_EVEN_SHIFTS = Object.freeze(Array.from({ length: 17 }, (_, i) => i - 8)); // -8..+8
const L9_AFFINE_ODD_SHIFTS = Object.freeze([-5, -3, -1, 1, 3, 5]);

export const L9_PATTERNS = Object.freeze([
  ...L9_SIGN_POS.flatMap(nonNegStep => L9_SIGN_NEG
    .filter(negStep => Math.abs(nonNegStep) !== Math.abs(negStep))
    .map(negStep => Object.freeze({ level: 9, kind: 'state-gated', gate: 'sign', nonNegStep, negStep }))),
  ...L9_PARITY_EVEN_SHIFTS.flatMap(evenShift => L9_PARITY_ODD_STEPS.map(oddStep => Object.freeze({
    level: 9, kind: 'state-gated', gate: 'parity-halve', evenShift, oddStep,
  }))),
  ...L9_AFFINE_EVEN_SHIFTS.flatMap(evenShift => L9_AFFINE_ODD_SHIFTS.map(oddShift => Object.freeze({
    level: 9, kind: 'state-gated', gate: 'parity-affine', evenShift, oddMul: 3, oddShift,
  }))),
]);

function isStrictlyAlternating(flags) {
  for (let i = 1; i < flags.length; i += 1) {
    if (flags[i] === flags[i - 1]) return false;
  }
  return true;
}

export function extractLevel9(terms, { maxAbs = 500 } = {}) {
  if (!Array.isArray(terms) || terms.length !== 8
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;

  const pairs = [];
  for (let i = 0; i < 7; i += 1) {
    if (terms[i] === terms[i + 1]) return null;
    pairs.push([terms[i], terms[i + 1]]);
  }

  // Check Parity gates
  let parityMatch = null;
  const parityFlags = pairs.map(([x]) => (Math.abs(x) % 2 === 0 ? 'E' : 'O'));
  const evenPairs = pairs.filter(([x]) => Math.abs(x) % 2 === 0);
  const oddPairs = pairs.filter(([x]) => Math.abs(x) % 2 === 1);
  if (evenPairs.length >= 2 && oddPairs.length >= 2 && !isStrictlyAlternating(parityFlags)) {
    const evenShifts = new Set(evenPairs.map(([x, y]) => y - x / 2));
    if (evenShifts.size === 1) {
      const evenShift = [...evenShifts][0];
      // Check parity-halve (odd -> x + k)
      const oddSteps = new Set(oddPairs.map(([x, y]) => y - x));
      const distinctOdds = new Set(oddPairs.map(([x]) => x));
      if (oddSteps.size === 1) {
        const oddStep = [...oddSteps][0];
        if (evenShift >= -10 && evenShift <= 10 && L9_PARITY_ODD_STEPS.includes(oddStep)) {
          // Ensure it doesn't ALSO fit 3x + k (which could happen if all odd inputs were equal)
          const fitsAffine = oddPairs.every(([x, y]) => y === 3 * x + (oddPairs[0][1] - 3 * oddPairs[0][0]));
          if (!fitsAffine || distinctOdds.size >= 2) {
            parityMatch = { level: 9, kind: 'state-gated', gate: 'parity-halve', evenShift, oddStep };
          }
        }
      }
      // Check parity-affine (odd -> 3x + k) — requires >= 2 distinct odd inputs so slope 3 is witnessed!
      if (!parityMatch && distinctOdds.size >= 2) {
        const oddShifts = new Set(oddPairs.map(([x, y]) => y - 3 * x));
        if (oddShifts.size === 1) {
          const oddShift = [...oddShifts][0];
          if (evenShift >= -8 && evenShift <= 8 && L9_AFFINE_ODD_SHIFTS.includes(oddShift)) {
            parityMatch = { level: 9, kind: 'state-gated', gate: 'parity-affine', evenShift, oddMul: 3, oddShift };
          }
        }
      }
    }
  }

  // Check Sign gate
  let signMatch = null;
  const signFlags = pairs.map(([x]) => (x >= 0 ? 'P' : 'N'));
  const posPairs = pairs.filter(([x]) => x >= 0);
  const negPairs = pairs.filter(([x]) => x < 0);
  if (posPairs.length >= 2 && negPairs.length >= 2 && !isStrictlyAlternating(signFlags)) {
    const posDiffs = new Set(posPairs.map(([x, y]) => y - x));
    const negDiffs = new Set(negPairs.map(([x, y]) => y - x));
    if (posDiffs.size === 1 && negDiffs.size === 1) {
      const nonNegStep = [...posDiffs][0];
      const negStep = [...negDiffs][0];
      if (nonNegStep <= -1 && nonNegStep >= -28 && negStep >= 1 && negStep <= 28
        && Math.abs(nonNegStep) !== Math.abs(negStep)) {
        signMatch = { level: 9, kind: 'state-gated', gate: 'sign', nonNegStep, negStep };
      }
    }
  }

  if (parityMatch && signMatch) return null; // Reject cross-gate ambiguity
  return parityMatch || signMatch;
}

export function evalLevel9(pattern, start, maxAbs = 500) {
  const terms = [start];
  for (let i = 0; i < 8; i += 1) {
    const x = terms[i];
    let next;
    if (pattern.gate === 'sign') {
      next = x + (x >= 0 ? pattern.nonNegStep : pattern.negStep);
    } else if (pattern.gate === 'parity-halve') {
      next = Math.abs(x) % 2 === 0 ? (x / 2) + pattern.evenShift : x + pattern.oddStep;
    } else {
      next = Math.abs(x) % 2 === 0 ? (x / 2) + pattern.evenShift : 3 * x + pattern.oddShift;
    }
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs || next === x) return null;
    terms.push(next);
  }
  const nextValue = terms.pop();
  const ext = extractLevel9(terms, { maxAbs });
  if (!ext || ext.gate !== pattern.gate) return null;
  if (pattern.gate === 'sign' && (ext.nonNegStep !== pattern.nonNegStep || ext.negStep !== pattern.negStep)) return null;
  if (pattern.gate === 'parity-halve' && (ext.evenShift !== pattern.evenShift || ext.oddStep !== pattern.oddStep)) return null;
  if (pattern.gate === 'parity-affine' && (ext.evenShift !== pattern.evenShift || ext.oddShift !== pattern.oddShift)) return null;
  return { terms, nextValue };
}

// ============================================================================
// Level 10: Coupled Cross-Stream Systems (RC-4 — 1,732 distinct patterns!)
//   B->A: 24 drivers * 2 signs * 13 offsets = 624
//   A->B: 24 drivers * 2 signs * 13 offsets = 624
//   Mutual: 4 sign pairs * 11 offsetA * 11 offsetB = 484
// ============================================================================

const L10_DRIVERS = makeOps(10, [2, 3], [2, 3]); // 24 ops
const L10_OFFSETS = Object.freeze(Array.from({ length: 13 }, (_, i) => i - 6)); // -6..+6
const L10_MUTUAL_OFFSETS = Object.freeze(Array.from({ length: 11 }, (_, i) => i - 5)); // -5..+5
const L10_MUTUAL_SIGNS = Object.freeze([[1, 1], [1, -1], [-1, 1], [-1, -1]]);

export const L10_PATTERNS = Object.freeze([
  ...L10_DRIVERS.flatMap(driverOp => [1, -1].flatMap(sign => L10_OFFSETS.map(offset => Object.freeze({
    level: 10, kind: 'coupled', topology: 'b-to-a', sign, offset, driverOp,
  })))),
  ...L10_DRIVERS.flatMap(driverOp => [1, -1].flatMap(sign => L10_OFFSETS.map(offset => Object.freeze({
    level: 10, kind: 'coupled', topology: 'a-to-b', sign, offset, driverOp,
  })))),
  ...L10_MUTUAL_SIGNS.flatMap(([signA, signB]) => L10_MUTUAL_OFFSETS.flatMap(offsetA => L10_MUTUAL_OFFSETS.map(offsetB => Object.freeze({
    level: 10, kind: 'coupled', topology: 'mutual', signA, signB, offsetA, offsetB,
  })))),
]);

function checkCoupledChannel(target, source, maxOffset) {
  // Reject constant source (would look like constant additive step on target)
  if (new Set(source.slice(0, 3)).size < 2) return null;
  const matches = [];
  for (const sign of [1, -1]) {
    const offsets = new Set([0, 1, 2].map(i => target[i + 1] - target[i] - sign * source[i]));
    if (offsets.size === 1) {
      const offset = [...offsets][0];
      if (Math.abs(offset) <= maxOffset) matches.push({ sign, offset });
    }
  }
  return matches.length === 1 ? matches[0] : null;
}

export function extractLevel10(terms, { maxAbs = 650 } = {}) {
  if (!Array.isArray(terms) || terms.length !== 8
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;
  const a = [terms[0], terms[2], terms[4], terms[6]];
  const b = [terms[1], terms[3], terms[5], terms[7]];

  // Reject independent dual streams (Level 8 overlap!)
  if (uniqueOpForSubstream(a, L8_OPS) && uniqueOpForSubstream(b, L8_OPS)) return null;

  const found = [];
  // 1. B -> A
  const bDriver = uniqueOpForSubstream(b, L10_DRIVERS);
  if (bDriver && !uniqueOpForSubstream(a, L8_OPS)) {
    const coupled = checkCoupledChannel(a, b, 6);
    if (coupled) found.push({ level: 10, kind: 'coupled', topology: 'b-to-a', sign: coupled.sign, offset: coupled.offset, driverOp: bDriver });
  }
  // 2. A -> B
  const aDriver = uniqueOpForSubstream(a, L10_DRIVERS);
  if (aDriver && !uniqueOpForSubstream(b, L8_OPS)) {
    const coupled = checkCoupledChannel(b, a, 6);
    if (coupled) found.push({ level: 10, kind: 'coupled', topology: 'a-to-b', sign: coupled.sign, offset: coupled.offset, driverOp: aDriver });
  }
  // 3. Mutual A <-> B
  if (!uniqueOpForSubstream(a, L8_OPS) && !uniqueOpForSubstream(b, L8_OPS)) {
    const cA = checkCoupledChannel(a, b, 5);
    const cB = checkCoupledChannel(b, a, 5);
    if (cA && cB) {
      found.push({
        level: 10, kind: 'coupled', topology: 'mutual',
        signA: cA.sign, signB: cB.sign, offsetA: cA.offset, offsetB: cB.offset,
      });
    }
  }
  return found.length === 1 ? found[0] : null;
}

export function evalLevel10(pattern, a0, b0, maxAbs = 650) {
  const a = [a0];
  const b = [b0];
  for (let i = 0; i < 4; i += 1) {
    let na;
    let nb;
    if (pattern.topology === 'b-to-a') {
      na = a[i] + pattern.sign * b[i] + pattern.offset;
      nb = i < 3 ? applyOp(b[i], pattern.driverOp) : 0;
    } else if (pattern.topology === 'a-to-b') {
      na = applyOp(a[i], pattern.driverOp);
      nb = i < 3 ? b[i] + pattern.sign * a[i] + pattern.offset : 0;
    } else {
      na = a[i] + pattern.signA * b[i] + pattern.offsetA;
      nb = i < 3 ? b[i] + pattern.signB * a[i] + pattern.offsetB : 0;
    }
    if (!Number.isSafeInteger(na) || Math.abs(na) > maxAbs) return null;
    if (i < 3 && (!Number.isSafeInteger(nb) || Math.abs(nb) > maxAbs)) return null;
    a.push(na);
    if (i < 3) b.push(nb);
  }
  const terms = [a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3]];
  const nextValue = a[4];
  const ext = extractLevel10(terms, { maxAbs });
  if (!ext || ext.topology !== pattern.topology) return null;
  if (pattern.topology === 'mutual') {
    if (ext.signA !== pattern.signA || ext.signB !== pattern.signB
      || ext.offsetA !== pattern.offsetA || ext.offsetB !== pattern.offsetB) return null;
  } else if (ext.sign !== pattern.sign || ext.offset !== pattern.offset || !sameOp(ext.driverOp, pattern.driverOp)) {
    return null;
  }
  return { terms, nextValue };
}

// ============================================================================
// Level 11: Higher-Order Dual Dynamics (10 terms — 1,896 distinct patterns!)
//   Two 5-term interleaved streams (A = t0,t2,t4,t6,t8; B = t1,t3,t5,t7,t9)
//   1. dual-drift: both streams have constant 2nd-order drifts (dA != dB) -> 24*23 = 552
//   2. a-drift-b-op: Stream A accelerates (dA), Stream B obeys 1st-order opB -> 24*28 = 672
//   3. a-op-b-drift: Stream A obeys 1st-order opA, Stream B accelerates (dB) -> 28*24 = 672
// ============================================================================

const L11_DRIFTS = Object.freeze([
  ...Array.from({ length: 12 }, (_, i) => i + 1),
  ...Array.from({ length: 12 }, (_, i) => -(i + 1)),
]);
const L11_OPS = makeOps(12, [2, 3], [2, 3]); // 28 ops

export const L11_PATTERNS = Object.freeze([
  ...L11_DRIFTS.flatMap(dA => L11_DRIFTS.filter(dB => dA !== dB)
    .map(dB => Object.freeze({ level: 11, kind: 'dual-second-order', subtype: 'dual-drift', dA, dB }))),
  ...L11_DRIFTS.flatMap(dA => L11_OPS.map(opB => Object.freeze({
    level: 11, kind: 'dual-second-order', subtype: 'a-drift-b-op', dA, opB,
  }))),
  ...L11_OPS.flatMap(opA => L11_DRIFTS.map(dB => Object.freeze({
    level: 11, kind: 'dual-second-order', subtype: 'a-op-b-drift', opA, dB,
  }))),
]);

function extract5TermDrift(seq) {
  const diffs = [seq[1] - seq[0], seq[2] - seq[1], seq[3] - seq[2], seq[4] - seq[3]];
  if (diffs.some(d => d === 0)) return null;
  const dd0 = diffs[1] - diffs[0];
  if (dd0 === 0 || Math.abs(dd0) > 12) return null;
  if (diffs[2] - diffs[1] !== dd0 || diffs[3] - diffs[2] !== dd0) return null;
  return dd0;
}

export function extractLevel11(terms, { maxAbs = 999 } = {}) {
  if (!Array.isArray(terms) || terms.length !== 10
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= maxAbs)) return null;
  const a = [terms[0], terms[2], terms[4], terms[6], terms[8]];
  const b = [terms[1], terms[3], terms[5], terms[7], terms[9]];

  const dA = extract5TermDrift(a);
  const dB = extract5TermDrift(b);
  const opA = uniqueOpForSubstream(a, L11_OPS);
  const opB = uniqueOpForSubstream(b, L11_OPS);

  if (dA !== null && dB !== null && dA !== dB && !opA && !opB) {
    return { level: 11, kind: 'dual-second-order', subtype: 'dual-drift', dA, dB };
  }
  if (dA !== null && !opA && opB && dB === null) {
    return { level: 11, kind: 'dual-second-order', subtype: 'a-drift-b-op', dA, opB };
  }
  if (opA && dA === null && dB !== null && !opB) {
    return { level: 11, kind: 'dual-second-order', subtype: 'a-op-b-drift', opA, dB };
  }
  return null;
}

function gen5Drift(start, delta0, drift, maxAbs) {
  const seq = [start];
  let d = delta0;
  for (let i = 0; i < 5; i += 1) {
    const next = seq[i] + d;
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs || next === seq[i]) return null;
    seq.push(next);
    d += drift;
    if (d === 0) return null;
  }
  return seq; // length 6 (5 terms + nextValue)
}

function gen5Op(start, op, maxAbs) {
  const seq = [start];
  for (let i = 0; i < 5; i += 1) {
    const next = applyOp(seq[i], op);
    if (!Number.isSafeInteger(next) || Math.abs(next) > maxAbs || next === seq[i]) return null;
    seq.push(next);
  }
  return seq;
}

function find5DriftInstances(drift, maxAbs) {
  return cacheGet(`l11-drift:${drift}`, () => {
    const out = [];
    for (let s = -20; s <= 32; s += 4) {
      for (const d0 of [-15, -11, -7, -4, -2, -1, 1, 2, 4, 7, 11, 15]) {
        const seq = gen5Drift(s, d0, drift, maxAbs);
        if (seq && extract5TermDrift(seq.slice(0, 5)) === drift && !uniqueOpForSubstream(seq.slice(0, 5), L11_OPS)) {
          out.push(seq);
        }
        if (out.length >= 24) return out;
      }
    }
    return out;
  });
}

function find5OpInstances(op, maxAbs) {
  return cacheGet(`l11-op:${op.kind}:${op.value}`, () => {
    const out = [];
    const starts = op.kind === 'divide'
      ? [81, 162, 243, -81, -162, -243, 32, 48, 64, 80, 96, 112, 128, 144, 160, 192, 256, 320, -32, -48, -64, -96, -128]
      : [-24, -18, -12, -9, -6, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 24, 30];
    for (const s of starts) {
      const seq = gen5Op(s, op, maxAbs);
      if (seq && sameOp(uniqueOpForSubstream(seq.slice(0, 5), L11_OPS), op) && extract5TermDrift(seq.slice(0, 5)) === null) {
        out.push(seq);
      }
      if (out.length >= 20) return out;
    }
    return out;
  });
}

// ============================================================================
// Unified Instance Finder, Sampler & Adversarial Lures for Levels 7–11
// ============================================================================

export function findInstancesHigh(pattern, key, rng, avoidTerms = null) {
  const avoidFirst = avoidTerms ? avoidTerms[0] : null;
  const avoidSecond = avoidTerms && avoidTerms.length > 1 ? avoidTerms[1] : null;

  if (pattern.level === 7) {
    const all = cacheGet(key, () => {
      const list = [];
      for (let x0 = -10; x0 <= 12; x0 += 2) {
        for (let x1 = -10; x1 <= 12; x1 += 3) {
          if (x0 === x1) continue;
          const res = evalLevel7(pattern, x0, x1, 7, 999);
          if (res) list.push(res);
          if (list.length >= 40) return list;
        }
      }
      if (list.length < 4) {
        for (let x0 = -8; x0 <= 8; x0 += 1) {
          for (let x1 = -8; x1 <= 8; x1 += 1) {
            const res = evalLevel7(pattern, x0, x1, 7, 999);
            if (res) list.push(res);
            if (list.length >= 24) return list;
          }
        }
      }
      return list;
    });
    if (all.length < 2) return null;
    const varied = avoidFirst === null ? all
      : all.filter(item => item.terms[0] !== avoidFirst && item.terms[1] !== avoidSecond);
    return varied.length ? pick(varied, rng) : pick(all.filter(item => item.terms[0] !== avoidFirst), rng);
  }

  if (pattern.level === 8) {
    const all = cacheGet(key, () => {
      const list = [];
      const aStarts = pattern.streamA.kind === 'divide'
        ? [27, 54, 81, 108, 162, 243, -27, -54, -81, 16, 24, 32, 48, 64, 80, 96, 128, 192, 256, -256, 512, -512, 768, -768, -16, -24, -32, -48, -64, -128]
        : [-18, -12, -8, -5, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20];
      const bStarts = pattern.streamB.kind === 'divide'
        ? [27, 54, 81, 108, 162, 243, -27, -54, -81, 16, 24, 32, 48, 64, 80, 96, 128, 192, 256, -256, 512, -512, 768, -768, -16, -24, -32, -48, -64, -128]
        : [-15, -9, -6, -4, -2, 1, 2, 3, 5, 7, 9, 11, 14, 18, 22];
      for (const a0 of aStarts) {
        for (const b0 of bStarts) {
          if (a0 === b0) continue;
          const res = evalLevel8(pattern, a0, b0, 999);
          if (res) list.push(res);
          if (list.length >= 40) return list;
        }
      }
      return list;
    });
    if (all.length < 2) return null;
    const varied = avoidFirst === null ? all
      : all.filter(item => item.terms[0] !== avoidFirst && item.terms[1] !== avoidSecond);
    return varied.length ? pick(varied, rng) : pick(all.filter(item => item.terms[0] !== avoidFirst), rng);
  }

  if (pattern.level === 9) {
    const all = cacheGet(key, () => {
      const list = [];
      for (let s = -48; s <= 72; s += 1) {
        const res = evalLevel9(pattern, s, 500);
        if (res) list.push(res);
        if (list.length >= 48) return list;
      }
      return list;
    });
    if (all.length < 2) return null;
    const branchSig = terms => (pattern.gate === 'sign'
      ? terms.slice(0, 7).map(v => (v >= 0 ? 'P' : 'N')).join('')
      : terms.slice(0, 7).map(v => (Math.abs(v) % 2 === 0 ? 'E' : 'O')).join(''));
    const avoidSig = avoidTerms ? branchSig(avoidTerms) : null;
    const diffSig = avoidSig ? all.filter(item => item.terms[0] !== avoidFirst && branchSig(item.terms) !== avoidSig) : all;
    if (diffSig.length) return pick(diffSig, rng);
    const diffStart = avoidFirst === null ? all : all.filter(item => item.terms[0] !== avoidFirst);
    return diffStart.length ? pick(diffStart, rng) : null;
  }

  if (pattern.level === 10) {
    const all = cacheGet(key, () => {
      const list = [];
      const driverDiv = pattern.topology !== 'mutual' && pattern.driverOp.kind === 'divide';
      const divStarts = [27, 54, 81, 108, -27, -54, -81, 16, 24, 32, 48, 64, 80, 96, -16, -24, -32, -48, -64];
      const baseStarts = [-14, -9, -6, -4, -2, -1, 1, 2, 3, 4, 5, 7, 9, 12, 15];
      const aStarts = pattern.topology === 'a-to-b' && driverDiv ? divStarts : baseStarts;
      const bStarts = pattern.topology === 'b-to-a' && driverDiv ? divStarts : baseStarts;
      for (const a0 of aStarts) {
        for (const b0 of bStarts) {
          if (a0 === b0) continue;
          const res = evalLevel10(pattern, a0, b0, 650);
          if (res) list.push(res);
          if (list.length >= 40) return list;
        }
      }
      return list;
    });
    if (all.length < 2) return null;
    const varied = avoidFirst === null ? all
      : all.filter(item => item.terms[0] !== avoidFirst && item.terms[1] !== avoidSecond);
    return varied.length ? pick(varied, rng) : pick(all.filter(item => item.terms[0] !== avoidFirst), rng);
  }

  if (pattern.level === 11) {
    const aPool = pattern.subtype === 'a-op-b-drift'
      ? find5OpInstances(pattern.opA, 999)
      : find5DriftInstances(pattern.dA, 999);
    const bPool = pattern.subtype === 'a-drift-b-op'
      ? find5OpInstances(pattern.opB, 999)
      : find5DriftInstances(pattern.dB, 999);
    if (aPool.length < 2 || bPool.length < 2) return null;

    const avoidGapA = avoidTerms ? avoidTerms[2] - avoidTerms[0] : null;
    const avoidGapB = avoidTerms ? avoidTerms[3] - avoidTerms[1] : null;

    const pickA = (strict) => {
      const filt = aPool.filter(seq => avoidFirst === null
        || (seq[0] !== avoidFirst && (!strict || pattern.subtype === 'a-op-b-drift' || (seq[1] - seq[0]) !== avoidGapA)));
      return filt.length ? pick(filt, rng) : pick(aPool, rng);
    };
    const pickB = (strict) => {
      const filt = bPool.filter(seq => avoidSecond === null
        || (seq[0] !== avoidSecond && (!strict || pattern.subtype === 'a-drift-b-op' || (seq[1] - seq[0]) !== avoidGapB)));
      return filt.length ? pick(filt, rng) : pick(bPool, rng);
    };

    for (let attempt = 0; attempt < 24; attempt += 1) {
      const seqA = pickA(attempt < 14);
      const seqB = pickB(attempt < 14);
      if (seqA[0] === seqB[0]) continue;
      const terms = [seqA[0], seqB[0], seqA[1], seqB[1], seqA[2], seqB[2], seqA[3], seqB[3], seqA[4], seqB[4]];
      const ext = extractLevel11(terms, { maxAbs: 999 });
      if (!ext || ext.subtype !== pattern.subtype) continue;
      if (pattern.subtype === 'dual-drift' && (ext.dA !== pattern.dA || ext.dB !== pattern.dB)) continue;
      if (pattern.subtype === 'a-drift-b-op' && (ext.dA !== pattern.dA || !sameOp(ext.opB, pattern.opB))) continue;
      if (pattern.subtype === 'a-op-b-drift' && (!sameOp(ext.opA, pattern.opA) || ext.dB !== pattern.dB)) continue;
      return { terms, nextValue: seqA[5] };
    }
    return null;
  }

  return null;
}

export function pickFreshHighPattern(level, rng) {
  if (level === 7) {
    const map = new Map();
    for (const p of L7_PATTERNS) {
      const k = `${p.w1},${p.w2}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(p);
    }
    return weightedPick([...map.values()], rng);
  }
  if (level === 8) {
    const map = new Map();
    for (const p of L8_PATTERNS) {
      const k = `${opFamily(p.streamA)}/${opFamily(p.streamB)}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(p);
    }
    return weightedPick([...map.values()], rng);
  }
  if (level === 9) {
    const groups = ['sign', 'parity-halve', 'parity-affine'].map(g => L9_PATTERNS.filter(p => p.gate === g));
    return weightedPick(groups, rng);
  }
  if (level === 10) {
    const map = new Map();
    for (const p of L10_PATTERNS) {
      const k = p.topology === 'mutual' ? `mutual:${p.signA},${p.signB}` : `${p.topology}:${opFamily(p.driverOp)}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(p);
    }
    return weightedPick([...map.values()], rng);
  }
  if (level === 11) {
    const groups = ['dual-drift', 'a-drift-b-op', 'a-op-b-drift'].map(st => L11_PATTERNS.filter(p => p.subtype === st));
    return weightedPick(groups, rng);
  }
  return null;
}

export function buildLureCandidatesHigh(level, avoidPattern, rng, lureSlot = 0) {
  const list = [];
  if (level === 7) {
    const { w1, w2, offset } = avoidPattern;
    const weightSwap = L7_PATTERNS.filter(p => p.w1 === w2 && p.w2 === w1 && p.offset === offset && w1 !== w2);
    const offsetShift = L7_PATTERNS.filter(p => p.w1 === w1 && p.w2 === w2 && p.offset !== offset && Math.abs(p.offset - offset) <= 2);
    const signFlip = L7_PATTERNS.filter(p => p.offset === offset && ((p.w1 === w1 && p.w2 === -w2) || (p.w1 === -w1 && p.w2 === w2)));
    const weightChange = L7_PATTERNS.filter(p => p.offset === offset && (p.w1 === w1 || p.w2 === w2) && !(p.w1 === w1 && p.w2 === w2));
    const ordered = [
      { method: 'weight-swap', candidates: weightSwap },
      { method: 'offset-shift', candidates: offsetShift },
      { method: 'weight-swap', candidates: weightSwap },
      { method: 'offset-shift', candidates: offsetShift },
      { method: 'polarity-flip', candidates: signFlip },
      { method: 'weight-change', candidates: weightChange },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (level === 8) {
    const { streamA, streamB } = avoidPattern;
    const swap = L8_PATTERNS.filter(p => sameOp(p.streamA, streamB) && sameOp(p.streamB, streamA));
    const shiftB = L8_PATTERNS.filter(p => sameOp(p.streamA, streamA) && !sameOp(p.streamB, streamB) && opFamily(p.streamB) === opFamily(streamB));
    const shiftA = L8_PATTERNS.filter(p => sameOp(p.streamB, streamB) && !sameOp(p.streamA, streamA) && opFamily(p.streamA) === opFamily(streamA));
    const kindB = L8_PATTERNS.filter(p => sameOp(p.streamA, streamA) && opFamily(p.streamB) !== opFamily(streamB));
    const ordered = [
      { method: 'stream-swap', candidates: swap },
      { method: 'same-kind-stream-b', candidates: shiftB },
      { method: 'stream-swap', candidates: swap },
      { method: 'same-kind-stream-a', candidates: shiftA },
      { method: 'stream-b-variation', candidates: kindB },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (level === 9) {
    if (avoidPattern.gate === 'sign') {
      const swapMag = L9_PATTERNS.filter(p => p.gate === 'sign' && p.nonNegStep === -avoidPattern.negStep && p.negStep === -avoidPattern.nonNegStep);
      const shiftPos = L9_PATTERNS.filter(p => p.gate === 'sign' && p.negStep === avoidPattern.negStep && p.nonNegStep !== avoidPattern.nonNegStep && Math.abs(p.nonNegStep - avoidPattern.nonNegStep) <= 4);
      const shiftNeg = L9_PATTERNS.filter(p => p.gate === 'sign' && p.nonNegStep === avoidPattern.nonNegStep && p.negStep !== avoidPattern.negStep && Math.abs(p.negStep - avoidPattern.negStep) <= 4);
      const otherGate = L9_PATTERNS.filter(p => p.gate !== 'sign');
      const ordered = [
        { method: 'magnitude-swap', candidates: swapMag },
        { method: 'branch-a-shift', candidates: shiftPos },
        { method: 'magnitude-swap', candidates: swapMag },
        { method: 'branch-b-shift', candidates: shiftNeg },
        { method: 'gate-switch', candidates: otherGate },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else if (avoidPattern.gate === 'parity-halve') {
      const shiftEven = L9_PATTERNS.filter(p => p.gate === 'parity-halve' && p.oddStep === avoidPattern.oddStep && p.evenShift !== avoidPattern.evenShift && Math.abs(p.evenShift - avoidPattern.evenShift) <= 3);
      const shiftOdd = L9_PATTERNS.filter(p => p.gate === 'parity-halve' && p.evenShift === avoidPattern.evenShift && p.oddStep !== avoidPattern.oddStep && Math.sign(p.oddStep) === Math.sign(avoidPattern.oddStep));
      const flipOdd = L9_PATTERNS.filter(p => p.gate === 'parity-halve' && p.evenShift === avoidPattern.evenShift && p.oddStep === -avoidPattern.oddStep);
      const affineMimic = L9_PATTERNS.filter(p => p.gate === 'parity-affine' && p.evenShift === avoidPattern.evenShift);
      const ordered = [
        { method: 'polarity-flip', candidates: flipOdd },
        { method: 'branch-a-shift', candidates: shiftEven },
        { method: 'branch-b-shift', candidates: shiftOdd },
        { method: 'gate-switch', candidates: affineMimic },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else {
      const shiftEven = L9_PATTERNS.filter(p => p.gate === 'parity-affine' && p.oddShift === avoidPattern.oddShift && p.evenShift !== avoidPattern.evenShift && Math.abs(p.evenShift - avoidPattern.evenShift) <= 3);
      const shiftOdd = L9_PATTERNS.filter(p => p.gate === 'parity-affine' && p.evenShift === avoidPattern.evenShift && p.oddShift !== avoidPattern.oddShift);
      const halveMimic = L9_PATTERNS.filter(p => p.gate === 'parity-halve' && p.evenShift === avoidPattern.evenShift);
      const ordered = [
        { method: 'branch-b-shift', candidates: shiftOdd },
        { method: 'branch-a-shift', candidates: shiftEven },
        { method: 'gate-switch', candidates: halveMimic },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    }
  } else if (level === 10) {
    if (avoidPattern.topology === 'b-to-a' || avoidPattern.topology === 'a-to-b') {
      const oppTopo = avoidPattern.topology === 'b-to-a' ? 'a-to-b' : 'b-to-a';
      const dirFlip = L10_PATTERNS.filter(p => p.topology === oppTopo && p.sign === avoidPattern.sign
        && p.offset === avoidPattern.offset && sameOp(p.driverOp, avoidPattern.driverOp));
      const polFlip = L10_PATTERNS.filter(p => p.topology === avoidPattern.topology && p.sign === -avoidPattern.sign
        && p.offset === avoidPattern.offset && sameOp(p.driverOp, avoidPattern.driverOp));
      const offShift = L10_PATTERNS.filter(p => p.topology === avoidPattern.topology && p.sign === avoidPattern.sign
        && p.offset !== avoidPattern.offset && Math.abs(p.offset - avoidPattern.offset) <= 2 && sameOp(p.driverOp, avoidPattern.driverOp));
      const drvShift = L10_PATTERNS.filter(p => p.topology === avoidPattern.topology && p.sign === avoidPattern.sign
        && p.offset === avoidPattern.offset && !sameOp(p.driverOp, avoidPattern.driverOp) && opFamily(p.driverOp) === opFamily(avoidPattern.driverOp));
      const mutualMimic = L10_PATTERNS.filter(p => p.topology === 'mutual');
      const ordered = [
        { method: 'direction-flip', candidates: dirFlip },
        { method: 'polarity-flip', candidates: polFlip },
        { method: 'direction-flip', candidates: dirFlip },
        { method: 'offset-shift', candidates: offShift },
        { method: 'polarity-flip', candidates: polFlip },
        { method: 'driver-shift', candidates: drvShift },
        { method: 'topology-shift', candidates: mutualMimic },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else {
      const polFlip = L10_PATTERNS.filter(p => p.topology === 'mutual'
        && (p.signA !== avoidPattern.signA || p.signB !== avoidPattern.signB)
        && p.offsetA === avoidPattern.offsetA && p.offsetB === avoidPattern.offsetB);
      const offA = L10_PATTERNS.filter(p => p.topology === 'mutual' && p.signA === avoidPattern.signA
        && p.signB === avoidPattern.signB && p.offsetB === avoidPattern.offsetB && p.offsetA !== avoidPattern.offsetA && Math.abs(p.offsetA - avoidPattern.offsetA) <= 2);
      const offB = L10_PATTERNS.filter(p => p.topology === 'mutual' && p.signA === avoidPattern.signA
        && p.signB === avoidPattern.signB && p.offsetA === avoidPattern.offsetA && p.offsetB !== avoidPattern.offsetB && Math.abs(p.offsetB - avoidPattern.offsetB) <= 2);
      const unilateral = L10_PATTERNS.filter(p => p.topology !== 'mutual');
      const ordered = [
        { method: 'polarity-flip', candidates: polFlip },
        { method: 'offset-shift', candidates: offA },
        { method: 'polarity-flip', candidates: polFlip },
        { method: 'offset-shift', candidates: offB },
        { method: 'topology-shift', candidates: unilateral },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    }
  } else if (level === 11) {
    if (avoidPattern.subtype === 'dual-drift') {
      const { dA, dB } = avoidPattern;
      const swap = L11_PATTERNS.filter(p => p.subtype === 'dual-drift' && p.dA === dB && p.dB === dA);
      const flip = L11_PATTERNS.filter(p => p.subtype === 'dual-drift' && ((p.dA === -dA && p.dB === dB) || (p.dA === dA && p.dB === -dB)));
      const shiftA = L11_PATTERNS.filter(p => p.subtype === 'dual-drift' && p.dB === dB && p.dA !== dA && Math.sign(p.dA) === Math.sign(dA) && Math.abs(p.dA - dA) <= 3);
      const shiftB = L11_PATTERNS.filter(p => p.subtype === 'dual-drift' && p.dA === dA && p.dB !== dB && Math.sign(p.dB) === Math.sign(dB) && Math.abs(p.dB - dB) <= 3);
      const ordered = [
        { method: 'stream-swap', candidates: swap },
        { method: 'polarity-flip', candidates: flip },
        { method: 'stream-swap', candidates: swap },
        { method: 'same-kind-stream-a', candidates: shiftA },
        { method: 'same-kind-stream-b', candidates: shiftB },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else if (avoidPattern.subtype === 'a-drift-b-op') {
      const { dA, opB } = avoidPattern;
      const swap = L11_PATTERNS.filter(p => p.subtype === 'a-op-b-drift' && p.dB === dA && sameOp(p.opA, opB));
      const flip = L11_PATTERNS.filter(p => p.subtype === 'a-drift-b-op' && p.dA === -dA && sameOp(p.opB, opB));
      const shiftB = L11_PATTERNS.filter(p => p.subtype === 'a-drift-b-op' && p.dA === dA && !sameOp(p.opB, opB) && opFamily(p.opB) === opFamily(opB));
      const shiftA = L11_PATTERNS.filter(p => p.subtype === 'a-drift-b-op' && sameOp(p.opB, opB) && p.dA !== dA && Math.sign(p.dA) === Math.sign(dA) && Math.abs(p.dA - dA) <= 3);
      const ordered = [
        { method: 'stream-swap', candidates: swap },
        { method: 'polarity-flip', candidates: flip },
        { method: 'stream-swap', candidates: swap },
        { method: 'same-kind-stream-b', candidates: shiftB },
        { method: 'same-kind-stream-a', candidates: shiftA },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    } else {
      const { opA, dB } = avoidPattern;
      const swap = L11_PATTERNS.filter(p => p.subtype === 'a-drift-b-op' && p.dA === dB && sameOp(p.opB, opA));
      const flip = L11_PATTERNS.filter(p => p.subtype === 'a-op-b-drift' && p.dB === -dB && sameOp(p.opA, opA));
      const shiftA = L11_PATTERNS.filter(p => p.subtype === 'a-op-b-drift' && p.dB === dB && !sameOp(p.opA, opA) && opFamily(p.opA) === opFamily(opA));
      const shiftB = L11_PATTERNS.filter(p => p.subtype === 'a-op-b-drift' && sameOp(p.opA, opA) && p.dB !== dB && Math.sign(p.dB) === Math.sign(dB) && Math.abs(p.dB - dB) <= 3);
      const ordered = [
        { method: 'stream-swap', candidates: swap },
        { method: 'polarity-flip', candidates: flip },
        { method: 'stream-swap', candidates: swap },
        { method: 'same-kind-stream-a', candidates: shiftA },
        { method: 'same-kind-stream-b', candidates: shiftB },
      ];
      for (let i = 0; i < ordered.length; i += 1) {
        const entry = ordered[(lureSlot + i) % ordered.length];
        if (entry.candidates.length) list.push(entry);
      }
    }
  }
  return list;
}

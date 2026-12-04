/**
 * NumberVision v4 — Level 12: Pure Structural Isomorphism (Apex Abstraction).
 *
 * > 1,060 mutually exclusive, 100% parameter-free structural isomorphism classes,
 * all at uniform length (10 terms). On every match, BOTH starting values AND
 * underlying numerical constants/parameters change — only the pure qualitative
 * causal architecture agrees.
 */

import {
  pick, weightedPick, applyOp, opKey, makeOps, uniqueOpsForPairs, cacheGet,
} from './relational-core.mjs';

export const STREAM_LAWS_5 = Object.freeze([
  'steady-up', 'steady-down', 'exp-grow', 'exp-decay',
  'alt-sign-grow', 'alt-sign-decay',
  'alt-up-up-inc', 'alt-up-up-dec', 'alt-dn-dn-inc', 'alt-dn-dn-dec',
  'alt-up-dn-rise', 'alt-up-dn-fall', 'alt-dn-up-rise', 'alt-dn-up-fall',
  'alt-add-mul', 'alt-sub-mul', 'alt-mul-add', 'alt-mul-sub',
  'alt-add-div', 'alt-sub-div', 'alt-div-add', 'alt-div-sub',
  'accel-up', 'accel-down', 'step-expand', 'step-contract',
]);

export const STREAM_LAW_LABELS = Object.freeze({
  'steady-up': 'Steady rise (+k)',
  'steady-down': 'Steady drop (−k)',
  'exp-grow': 'Exponential growth (×r)',
  'exp-decay': 'Exponential decay (÷r)',
  'alt-sign-grow': 'Alternating sign growth (×(−r))',
  'alt-sign-decay': 'Alternating sign decay (÷(−r))',
  'alt-up-up-inc': 'Two-step rise (small then big +)',
  'alt-up-up-dec': 'Two-step rise (big then small +)',
  'alt-dn-dn-inc': 'Two-step drop (small then big −)',
  'alt-dn-dn-dec': 'Two-step drop (big then small −)',
  'alt-up-dn-rise': 'Rising sawtooth (+big, −small)',
  'alt-up-dn-fall': 'Falling sawtooth (+small, −big)',
  'alt-dn-up-rise': 'Rising dip (−small, +big)',
  'alt-dn-up-fall': 'Falling dip (−big, +small)',
  'alt-add-mul': 'Add then scale (+, ×)',
  'alt-sub-mul': 'Subtract then scale (−, ×)',
  'alt-mul-add': 'Scale then add (×, +)',
  'alt-mul-sub': 'Scale then subtract (×, −)',
  'alt-add-div': 'Add then halve/third (+, ÷)',
  'alt-sub-div': 'Subtract then halve/third (−, ÷)',
  'alt-div-add': 'Halve/third then add (÷, +)',
  'alt-div-sub': 'Halve/third then subtract (÷, −)',
  'accel-up': 'Accelerating steps (2nd-order +d)',
  'accel-down': 'Decelerating steps (2nd-order −d)',
  'step-expand': 'Multiplying gaps (Δ × r)',
  'step-contract': 'Shrinking gaps (Δ ÷ r)',
});

const STREAM_CONFUSION_GROUPS = Object.freeze({
  'steady-up': ['accel-up', 'alt-up-up-inc', 'exp-grow', 'steady-down'],
  'steady-down': ['accel-down', 'alt-dn-dn-inc', 'exp-decay', 'steady-up'],
  'exp-grow': ['step-expand', 'alt-sign-grow', 'accel-up', 'alt-mul-add', 'exp-decay'],
  'exp-decay': ['step-contract', 'alt-sign-decay', 'steady-down', 'alt-div-sub', 'exp-grow'],
  'alt-sign-grow': ['exp-grow', 'alt-sign-decay', 'step-expand'],
  'alt-sign-decay': ['exp-decay', 'alt-sign-grow', 'step-contract'],
  'alt-up-up-inc': ['alt-up-up-dec', 'steady-up', 'accel-up'],
  'alt-up-up-dec': ['alt-up-up-inc', 'steady-up', 'alt-up-dn-rise'],
  'alt-dn-dn-inc': ['alt-dn-dn-dec', 'steady-down', 'accel-down'],
  'alt-dn-dn-dec': ['alt-dn-dn-inc', 'steady-down', 'alt-dn-up-fall'],
  'alt-up-dn-rise': ['alt-up-dn-fall', 'alt-dn-up-rise', 'alt-up-up-dec'],
  'alt-up-dn-fall': ['alt-up-dn-rise', 'alt-dn-up-fall', 'alt-dn-dn-inc'],
  'alt-dn-up-rise': ['alt-dn-up-fall', 'alt-up-dn-rise', 'alt-up-up-inc'],
  'alt-dn-up-fall': ['alt-dn-up-rise', 'alt-up-dn-fall', 'alt-dn-dn-dec'],
  'alt-add-mul': ['alt-mul-add', 'alt-sub-mul', 'exp-grow'],
  'alt-sub-mul': ['alt-mul-sub', 'alt-add-mul', 'alt-up-dn-rise'],
  'alt-mul-add': ['alt-add-mul', 'alt-mul-sub', 'exp-grow'],
  'alt-mul-sub': ['alt-sub-mul', 'alt-mul-add', 'exp-grow'],
  'alt-add-div': ['alt-div-add', 'alt-sub-div', 'exp-decay'],
  'alt-sub-div': ['alt-div-sub', 'alt-add-div', 'exp-decay'],
  'alt-div-add': ['alt-add-div', 'alt-div-sub', 'exp-decay'],
  'alt-div-sub': ['alt-sub-div', 'alt-div-add', 'exp-decay'],
  'accel-up': ['step-expand', 'steady-up', 'accel-down'],
  'accel-down': ['steady-down', 'accel-up', 'alt-dn-dn-inc'],
  'step-expand': ['exp-grow', 'accel-up', 'step-contract'],
  'step-contract': ['exp-decay', 'accel-down', 'step-expand'],
});

const SYM_OPS = makeOps(14, [2, 3], [2, 3]);
const SYM_TOKENS = Object.freeze(['UP', 'DOWN', 'GROW', 'SHRINK']);

export const SYM_TOKEN_LABELS = Object.freeze({
  UP: '+k',
  DOWN: '−k',
  GROW: '×r',
  SHRINK: '÷r',
});

function opToSymToken(op) {
  if (op.kind === 'add') return op.value > 0 ? 'UP' : 'DOWN';
  return op.kind === 'multiply' ? 'GROW' : 'SHRINK';
}

function validSym4Tuple(tokens) {
  // Reject period-1 and period-2 collapses
  if (tokens[0] === tokens[2] && tokens[1] === tokens[3]) return false;
  // Avoid adjacent SHRINK,SHRINK or GROW/SHRINK cancellations which shrink valid bounded starts
  for (let i = 0; i < 4; i += 1) {
    const a = tokens[i];
    const b = tokens[(i + 1) % 4];
    if (a === 'SHRINK' && b === 'SHRINK') return false;
    if ((a === 'GROW' && b === 'SHRINK') || (a === 'SHRINK' && b === 'GROW')) return false;
  }
  return true;
}

const SYM4_SCHEMAS = (() => {
  const list = [];
  for (const t0 of SYM_TOKENS) {
    for (const t1 of SYM_TOKENS) {
      for (const t2 of SYM_TOKENS) {
        for (const t3 of SYM_TOKENS) {
          const tokens = Object.freeze([t0, t1, t2, t3]);
          if (validSym4Tuple(tokens)) list.push(tokens);
        }
      }
    }
  }
  return Object.freeze(list);
})();

const OFFSET_SIGNS = Object.freeze(['0', '+', '-']);
const MUTUAL_SIGN_PAIRS = Object.freeze([[1, 1], [1, -1], [-1, 1], [-1, -1]]);

// Non-linear driver laws for unilateral coupling (integrating a linear steady-up/down driver collapses into a quadratic dual-iso!)
const COUPLED_DRIVER_LAWS = Object.freeze(STREAM_LAWS_5.filter(l => l !== 'steady-up' && l !== 'steady-down'));

// Total Level 12 patterns:
//   dual-iso: 26 * 26 = 676
//   b-to-a-iso: 2 * 3 * 24 = 144
//   a-to-b-iso: 2 * 3 * 24 = 144
//   mutual-iso: 4 * 3 * 3 = 36
//   cycle-iso: 124 primitive 4-step symbolic schemas
//   Grand total: 1,124 distinct 100% parameter-free structural isomorphism classes!
export const L12_PATTERNS = Object.freeze([
  ...STREAM_LAWS_5.flatMap(lawA => STREAM_LAWS_5.map(lawB => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA, lawB,
  }))),
  ...COUPLED_DRIVER_LAWS.flatMap(driverLaw => [1, -1].flatMap(sign => OFFSET_SIGNS.map(offsetSign => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'b-to-a-iso', sign, offsetSign, driverLaw,
  })))),
  ...COUPLED_DRIVER_LAWS.flatMap(driverLaw => [1, -1].flatMap(sign => OFFSET_SIGNS.map(offsetSign => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'a-to-b-iso', sign, offsetSign, driverLaw,
  })))),
  ...MUTUAL_SIGN_PAIRS.flatMap(([signA, signB]) => OFFSET_SIGNS.flatMap(offsetSignA => OFFSET_SIGNS.map(offsetSignB => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'mutual-iso', signA, signB, offsetSignA, offsetSignB,
  })))),
  ...SYM4_SCHEMAS.map(tokens => Object.freeze({
    level: 12, kind: 'structural-iso', subtype: 'cycle-iso', tokens,
  })),
]);

// ============================================================================
// Zero-Trust 5-Term Qualitative Stream Classifier (Mutually Exclusive)
// ============================================================================

export function classifyStreamLaw5(seq) {
  if (!Array.isArray(seq) || seq.length !== 5 || !seq.every(v => Number.isSafeInteger(v) && Math.abs(v) <= 1500)) {
    return null;
  }
  const diffs = [seq[1] - seq[0], seq[2] - seq[1], seq[3] - seq[2], seq[4] - seq[3]];
  if (diffs.some(d => d === 0)) return null;

  const hits = [];

  // 1. Steady additive
  if (diffs.every(d => d === diffs[0])) {
    hits.push({ law: diffs[0] > 0 ? 'steady-up' : 'steady-down', fp: `add:${diffs[0]}` });
  }

  // 2. Pure exponential grow / decay (r in {2, 3}) & alternating-sign grow / decay (r in {-2, -3})
  for (const r of [2, 3]) {
    if (seq.every(v => v !== 0) && [0, 1, 2, 3].every(i => seq[i] * r === seq[i + 1])) {
      hits.push({ law: 'exp-grow', fp: `mul:${r}` });
    }
    if (seq.every(v => v !== 0) && [0, 1, 2, 3].every(i => seq[i] % r === 0 && seq[i] / r === seq[i + 1])) {
      hits.push({ law: 'exp-decay', fp: `div:${r}` });
    }
    if (seq.every(v => v !== 0) && [0, 1, 2, 3].every(i => seq[i] * (-r) === seq[i + 1])) {
      hits.push({ law: 'alt-sign-grow', fp: `mul:${-r}` });
    }
    if (seq.every(v => v !== 0) && [0, 1, 2, 3].every(i => seq[i] % r === 0 && seq[i] / (-r) === seq[i + 1])) {
      hits.push({ law: 'alt-sign-decay', fp: `div:${-r}` });
    }
  }

  // 3. Repeating 2-step additive
  if (diffs[0] === diffs[2] && diffs[1] === diffs[3] && diffs[0] !== diffs[1] && diffs[0] + diffs[1] !== 0) {
    const a = diffs[0];
    const b = diffs[1];
    let law = null;
    if (a > 0 && b > 0) law = a < b ? 'alt-up-up-inc' : 'alt-up-up-dec';
    else if (a < 0 && b < 0) law = Math.abs(a) < Math.abs(b) ? 'alt-dn-dn-inc' : 'alt-dn-dn-dec';
    else if (a > 0 && b < 0) law = a > Math.abs(b) ? 'alt-up-dn-rise' : 'alt-up-dn-fall';
    else if (a < 0 && b > 0) law = b > Math.abs(a) ? 'alt-dn-up-rise' : 'alt-dn-up-fall';
    if (law) hits.push({ law, fp: `alt:${a},${b}` });
  }

  // 4. Repeating 2-step mixed add/sub + mul/div (only if not pure steady/exp/alt-add)
  if (hits.length === 0) {
    const s0 = uniqueOpsForPairs([[seq[0], seq[1]], [seq[2], seq[3]]], SYM_OPS);
    const s1 = uniqueOpsForPairs([[seq[1], seq[2]], [seq[3], seq[4]]], SYM_OPS);
    if (s0.length === 1 && s1.length === 1) {
      const o0 = s0[0];
      const o1 = s1[0];
      const fp = `mix:${opKey(o0)},${opKey(o1)}`;
      if (o0.kind === 'add' && o1.kind === 'multiply') hits.push({ law: o0.value > 0 ? 'alt-add-mul' : 'alt-sub-mul', fp });
      else if (o0.kind === 'multiply' && o1.kind === 'add') hits.push({ law: o1.value > 0 ? 'alt-mul-add' : 'alt-mul-sub', fp });
      else if (o0.kind === 'add' && o1.kind === 'divide') hits.push({ law: o0.value > 0 ? 'alt-add-div' : 'alt-sub-div', fp });
      else if (o0.kind === 'divide' && o1.kind === 'add') hits.push({ law: o1.value > 0 ? 'alt-div-add' : 'alt-div-sub', fp });
    }
  }

  // 5. 2nd-order constant drift
  const dd = [diffs[1] - diffs[0], diffs[2] - diffs[1], diffs[3] - diffs[2]];
  if (dd[0] !== 0 && dd[1] === dd[0] && dd[2] === dd[0]) {
    hits.push({ law: dd[0] > 0 ? 'accel-up' : 'accel-down', fp: `drift:${dd[0]}` });
  }

  // 6. 2nd-order step expansion / contraction (only when not pure exp-grow / exp-decay)
  if (!hits.some(h => h.law === 'exp-grow' || h.law === 'exp-decay') && diffs.every(d => d > 0)) {
    for (const r of [2, 3]) {
      if (diffs[0] * r === diffs[1] && diffs[1] * r === diffs[2] && diffs[2] * r === diffs[3]) {
        hits.push({ law: 'step-expand', fp: `d-mul:${r}:${diffs[0]}` });
      }
      if (diffs[0] % r === 0 && diffs[0] / r === diffs[1]
        && diffs[1] % r === 0 && diffs[1] / r === diffs[2]
        && diffs[2] % r === 0 && diffs[2] / r === diffs[3]) {
        hits.push({ law: 'step-contract', fp: `d-div:${r}:${diffs[0]}` });
      }
    }
  }

  return hits.length === 1 ? hits[0] : null;
}

function classifyCoupled5(target, source) {
  if (new Set(source.slice(0, 4)).size < 3) return null;
  const matches = [];
  for (const sign of [1, -1]) {
    const offsets = new Set([0, 1, 2, 3].map(i => target[i + 1] - target[i] - sign * source[i]));
    if (offsets.size === 1) {
      const offset = [...offsets][0];
      if (Math.abs(offset) <= 12) {
        const offsetSign = offset === 0 ? '0' : offset > 0 ? '+' : '-';
        matches.push({ sign, offset, offsetSign });
      }
    }
  }
  return matches.length === 1 ? matches[0] : null;
}

function classifyCycleIso10(terms) {
  // 10 terms = 9 transitions = [op0, op1, op2, op3, op0, op1, op2, op3, op0]
  const ops = [];
  for (let slot = 0; slot < 4; slot += 1) {
    const pairs = [];
    for (let i = slot; i < 9; i += 4) {
      if (terms[i] === terms[i + 1]) return null;
      pairs.push([terms[i], terms[i + 1]]);
    }
    const matches = uniqueOpsForPairs(pairs, SYM_OPS);
    if (matches.length !== 1) return null;
    ops.push(matches[0]);
  }
  const tokens = ops.map(opToSymToken);
  if (!validSym4Tuple(tokens)) return null;
  return {
    pattern: { level: 12, kind: 'structural-iso', subtype: 'cycle-iso', tokens },
    fp: ops.map(opKey).join('|'),
  };
}

export function extractLevel12WithMeta(terms) {
  if (!Array.isArray(terms) || terms.length !== 10
    || !terms.every(v => Number.isSafeInteger(v) && Math.abs(v) <= 1500)) return null;

  const a = [terms[0], terms[2], terms[4], terms[6], terms[8]];
  const b = [terms[1], terms[3], terms[5], terms[7], terms[9]];
  const lawA = classifyStreamLaw5(a);
  const lawB = classifyStreamLaw5(b);

  const candidates = [];

  if (lawA && lawB) {
    candidates.push({
      pattern: { level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA: lawA.law, lawB: lawB.law },
      fp: `dual:${lawA.fp}/${lawB.fp}`,
    });
  } else if (!lawA && lawB) {
    const cA = classifyCoupled5(a, b);
    if (cA) {
      candidates.push({
        pattern: {
          level: 12, kind: 'structural-iso', subtype: 'b-to-a-iso',
          sign: cA.sign, offsetSign: cA.offsetSign, driverLaw: lawB.law,
        },
        fp: `b2a:${cA.offset}/${lawB.fp}`,
      });
    }
  } else if (lawA && !lawB) {
    const cB = classifyCoupled5(b, a);
    if (cB) {
      candidates.push({
        pattern: {
          level: 12, kind: 'structural-iso', subtype: 'a-to-b-iso',
          sign: cB.sign, offsetSign: cB.offsetSign, driverLaw: lawA.law,
        },
        fp: `a2b:${cB.offset}/${lawA.fp}`,
      });
    }
  } else {
    const cA = classifyCoupled5(a, b);
    const cB = classifyCoupled5(b, a);
    if (cA && cB) {
      candidates.push({
        pattern: {
          level: 12, kind: 'structural-iso', subtype: 'mutual-iso',
          signA: cA.sign, signB: cB.sign, offsetSignA: cA.offsetSign, offsetSignB: cB.offsetSign,
        },
        fp: `mut:${cA.offset},${cB.offset}`,
      });
    }
  }

  const cyc = classifyCycleIso10(terms);
  if (cyc) candidates.push(cyc);

  return candidates.length === 1 ? candidates[0] : null;
}

export function extractLevel12(terms) {
  const res = extractLevel12WithMeta(terms);
  return res ? res.pattern : null;
}

// ============================================================================
// Fast Parameterized Generators for All 24 5-Term Stream Laws & Level 12 Classes
// ============================================================================

function buildStreamPool5(law) {
  return cacheGet(`l12-stream5:${law}`, () => {
    const list = [];
    const pushIfValid = (seq, nextVal) => {
      if (seq.length !== 5 || seq.some(v => !Number.isSafeInteger(v) || Math.abs(v) > 999)) return;
      const cls = classifyStreamLaw5(seq);
      if (cls && cls.law === law) list.push({ seq, nextVal, fp: cls.fp });
    };

    if (law === 'steady-up' || law === 'steady-down') {
      const sign = law === 'steady-up' ? 1 : -1;
      for (const k of [2, 3, 4, 5, 6, 7, 8, 9, 11, 13]) {
        for (const s of [-18, -7, 1, 5, 14, 29]) {
          const seq = [0, 1, 2, 3, 4].map(i => s + i * sign * k);
          pushIfValid(seq, s + 5 * sign * k);
        }
      }
    } else if (law === 'exp-grow') {
      for (const r of [2, 3]) {
        for (const s of [-5, -3, -2, -1, 1, 2, 3, 4, 5, 7]) {
          const seq = [s, s * r, s * r * r, s * r ** 3, s * r ** 4];
          pushIfValid(seq, s * r ** 5);
        }
      }
    } else if (law === 'exp-decay') {
      for (const r of [2, 3]) {
        const base = r ** 4;
        for (const m of [-5, -3, -2, -1, 1, 2, 3, 4, 5, 7]) {
          const s = m * base;
          const seq = [s, s / r, s / (r * r), s / (r ** 3), s / base];
          pushIfValid(seq, Math.trunc(seq[4] / r));
        }
      }
    } else if (law === 'alt-sign-grow') {
      for (const r of [2, 3]) {
        for (const s of [-5, -3, -2, -1, 1, 2, 3, 4, 5, 7]) {
          const seq = [s, -s * r, s * r * r, -s * (r ** 3), s * (r ** 4)];
          pushIfValid(seq, -s * (r ** 5));
        }
      }
    } else if (law === 'alt-sign-decay') {
      for (const r of [2, 3]) {
        const base = r ** 4;
        for (const m of [-5, -3, -2, -1, 1, 2, 3, 4, 5, 7]) {
          const s = m * base;
          const seq = [s, -s / r, s / (r * r), -s / (r ** 3), s / base];
          pushIfValid(seq, Math.trunc(-seq[4] / r));
        }
      }
    } else if (law.startsWith('alt-up-') || law.startsWith('alt-dn-')) {
      const pairs = [
        [2, 5], [3, 7], [4, 9], [2, 8], [3, 10], [5, 11], [1, 6], [4, 12],
      ];
      for (const [small, big] of pairs) {
        let a;
        let b;
        if (law === 'alt-up-up-inc') { a = small; b = big; }
        else if (law === 'alt-up-up-dec') { a = big; b = small; }
        else if (law === 'alt-dn-dn-inc') { a = -small; b = -big; }
        else if (law === 'alt-dn-dn-dec') { a = -big; b = -small; }
        else if (law === 'alt-up-dn-rise') { a = big; b = -small; }
        else if (law === 'alt-up-dn-fall') { a = small; b = -big; }
        else if (law === 'alt-dn-up-rise') { a = -small; b = big; }
        else { a = -big; b = small; }
        for (const s of [-12, -3, 4, 15, 32]) {
          const seq = [s, s + a, s + a + b, s + 2 * a + b, s + 2 * a + 2 * b];
          pushIfValid(seq, seq[4] + a);
        }
      }
    } else if (law === 'alt-add-mul' || law === 'alt-sub-mul' || law === 'alt-mul-add' || law === 'alt-mul-sub') {
      const addSign = (law.includes('add')) ? 1 : -1;
      const addFirst = law.startsWith('alt-add') || law.startsWith('alt-sub');
      for (const r of [2, 3]) {
        for (const a of [2, 3, 4, 5, 7, 9]) {
          const op0 = addFirst ? { kind: 'add', value: addSign * a } : { kind: 'multiply', value: r };
          const op1 = addFirst ? { kind: 'multiply', value: r } : { kind: 'add', value: addSign * a };
          for (const s of [-9, -4, 2, 3, 5, 8, 11]) {
            const seq = [s];
            for (let i = 0; i < 5; i += 1) seq.push(applyOp(seq[i], i % 2 === 0 ? op0 : op1));
            const nextVal = seq.pop();
            pushIfValid(seq, nextVal);
          }
        }
      }
    } else if (law === 'alt-add-div' || law === 'alt-sub-div' || law === 'alt-div-add' || law === 'alt-div-sub') {
      const addSign = law.includes('add') ? 1 : -1;
      const addFirst = law.startsWith('alt-add') || law.startsWith('alt-sub');
      for (const r of [2, 3]) {
        for (const a of [2, 4, 6, 8, 10, 12]) {
          const op0 = addFirst ? { kind: 'add', value: addSign * a } : { kind: 'divide', value: r };
          const op1 = addFirst ? { kind: 'divide', value: r } : { kind: 'add', value: addSign * a };
          let pairHits = 0;
          for (let s = -48; s <= 120; s += 2) {
            const seq = [s];
            let ok = true;
            for (let i = 0; i < 4; i += 1) {
              const nx = applyOp(seq[i], i % 2 === 0 ? op0 : op1);
              if (nx === null) { ok = false; break; }
              seq.push(nx);
            }
            if (!ok) continue;
            const nv = applyOp(seq[4], op0);
            const before = list.length;
            pushIfValid(seq, nv !== null ? nv : seq[4]);
            if (list.length > before) {
              pairHits += 1;
              if (pairHits >= 5) break;
            }
          }
        }
      }
    } else if (law === 'accel-up' || law === 'accel-down') {
      const sign = law === 'accel-up' ? 1 : -1;
      for (const d of [2, 3, 4, 5, 6, 7]) {
        for (const d0 of [-5, -2, 1, 3, 6]) {
          for (const s of [-10, 2, 17, 35]) {
            const seq = [s];
            let cur = d0;
            for (let i = 0; i < 5; i += 1) {
              seq.push(seq[i] + cur);
              cur += sign * d;
            }
            const nv = seq.pop();
            pushIfValid(seq, nv);
          }
        }
      }
    } else if (law === 'step-expand') {
      for (const r of [2, 3]) {
        for (const d0 of [1, 2, 3, 4, 5]) {
          for (const s of [-11, 2, 7, 19, 31]) {
            const seq = [s];
            let cur = d0;
            for (let i = 0; i < 5; i += 1) {
              seq.push(seq[i] + cur);
              cur *= r;
            }
            const nv = seq.pop();
            pushIfValid(seq, nv);
          }
        }
      }
    } else if (law === 'step-contract') {
      for (const r of [2, 3]) {
        const base = r ** 3;
        for (const m of [1, 2, 3, 4, 5]) {
          const d0 = m * base;
          for (const s of [-25, -4, 3, 12, 29]) {
            const seq = [s];
            let cur = d0;
            let ok = true;
            for (let i = 0; i < 4; i += 1) {
              seq.push(seq[i] + cur);
              if (i < 3 && cur % r !== 0) { ok = false; break; }
              cur = Math.trunc(cur / r);
            }
            if (ok) pushIfValid(seq, seq[4] + cur);
          }
        }
      }
    }
    return list;
  });
}

function offsetsForSign(signCode) {
  if (signCode === '0') return [0];
  if (signCode === '+') return [1, 2, 3, 4, 5, 6, 7, 8];
  return [-1, -2, -3, -4, -5, -6, -7, -8];
}

function patternEqualsL12(a, b) {
  if (!a || !b || a.subtype !== b.subtype) return false;
  if (a.subtype === 'dual-iso') return a.lawA === b.lawA && a.lawB === b.lawB;
  if (a.subtype === 'b-to-a-iso' || a.subtype === 'a-to-b-iso') {
    return a.sign === b.sign && a.offsetSign === b.offsetSign && a.driverLaw === b.driverLaw;
  }
  if (a.subtype === 'mutual-iso') {
    return a.signA === b.signA && a.signB === b.signB
      && a.offsetSignA === b.offsetSignA && a.offsetSignB === b.offsetSignB;
  }
  return a.tokens.every((t, i) => t === b.tokens[i]);
}

function makeOpForToken(token, rng) {
  if (token === 'UP') return { kind: 'add', value: 1 + Math.floor(rng() * 12) };
  if (token === 'DOWN') return { kind: 'add', value: -(1 + Math.floor(rng() * 12)) };
  if (token === 'GROW') return { kind: 'multiply', value: rng() < 0.65 ? 2 : 3 };
  return { kind: 'divide', value: rng() < 0.7 ? 2 : 3 };
}

export function produceLevel12(pattern, rng, avoidTerms = null) {
  const avoidMeta = avoidTerms ? extractLevel12WithMeta(avoidTerms) : null;
  const avoidFp = avoidMeta ? avoidMeta.fp : null;
  const avoidFirst = avoidTerms ? avoidTerms[0] : null;

  if (pattern.subtype === 'dual-iso') {
    const poolA = buildStreamPool5(pattern.lawA);
    const poolB = buildStreamPool5(pattern.lawB);
    if (!poolA.length || !poolB.length) return null;
    for (let attempt = 0; attempt < 48; attempt += 1) {
      const itemA = pick(poolA, rng);
      const itemB = pick(poolB, rng);
      if (itemA.seq[0] === itemB.seq[0]) continue;
      if (avoidFirst !== null && itemA.seq[0] === avoidFirst) continue;
      const terms = [
        itemA.seq[0], itemB.seq[0], itemA.seq[1], itemB.seq[1], itemA.seq[2],
        itemB.seq[2], itemA.seq[3], itemB.seq[3], itemA.seq[4], itemB.seq[4],
      ];
      const meta = extractLevel12WithMeta(terms);
      if (!meta || !patternEqualsL12(meta.pattern, pattern)) continue;
      if (avoidFp && attempt < 36 && meta.fp === avoidFp) continue;
      return { terms, nextValue: itemA.nextVal };
    }
    return null;
  }

  if (pattern.subtype === 'b-to-a-iso' || pattern.subtype === 'a-to-b-iso') {
    const drvPool = buildStreamPool5(pattern.driverLaw);
    const offsets = offsetsForSign(pattern.offsetSign);
    const baseStarts = [-18, -11, -5, -2, 1, 3, 7, 13, 19, 27];
    if (!drvPool.length) return null;
    for (let attempt = 0; attempt < 64; attempt += 1) {
      const drv = pick(drvPool, rng);
      const offset = pick(offsets, rng);
      const s0 = pick(baseStarts, rng);
      const dep = [s0];
      let ok = true;
      for (let i = 0; i < 5; i += 1) {
        const src = i < 4 ? drv.seq[i] : drv.seq[4];
        const next = dep[i] + pattern.sign * src + offset;
        if (!Number.isSafeInteger(next) || Math.abs(next) > 1400) { ok = false; break; }
        dep.push(next);
      }
      if (!ok) continue;
      const a = pattern.subtype === 'b-to-a-iso' ? dep : drv.seq;
      const b = pattern.subtype === 'b-to-a-iso' ? drv.seq : dep;
      if (avoidFirst !== null && a[0] === avoidFirst) continue;
      const terms = [a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3], a[4], b[4]];
      const meta = extractLevel12WithMeta(terms);
      if (!meta || !patternEqualsL12(meta.pattern, pattern)) continue;
      if (avoidFp && attempt < 48 && meta.fp === avoidFp) continue;
      return { terms, nextValue: pattern.subtype === 'b-to-a-iso' ? dep[5] : drv.nextVal };
    }
    return null;
  }

  if (pattern.subtype === 'mutual-iso') {
    const offAs = offsetsForSign(pattern.offsetSignA);
    const offBs = offsetsForSign(pattern.offsetSignB);
    const starts = [-9, -6, -4, -2, -1, 1, 2, 3, 4, 5, 7, 9, 11];
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const offA = pick(offAs, rng);
      const offB = pick(offBs, rng);
      const a0 = pick(starts, rng);
      const b0 = pick(starts, rng);
      if (a0 === b0 || (avoidFirst !== null && a0 === avoidFirst)) continue;
      const a = [a0];
      const b = [b0];
      let ok = true;
      for (let i = 0; i < 5; i += 1) {
        const na = a[i] + pattern.signA * b[i] + offA;
        const nb = i < 4 ? b[i] + pattern.signB * a[i] + offB : 0;
        if (Math.abs(na) > 1400 || (i < 4 && Math.abs(nb) > 1400)) { ok = false; break; }
        a.push(na);
        if (i < 4) b.push(nb);
      }
      if (!ok) continue;
      const terms = [a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3], a[4], b[4]];
      const meta = extractLevel12WithMeta(terms);
      if (!meta || !patternEqualsL12(meta.pattern, pattern)) continue;
      if (avoidFp && attempt < 60 && meta.fp === avoidFp) continue;
      return { terms, nextValue: a[5] };
    }
    return null;
  }

  if (pattern.subtype === 'cycle-iso') {
    const startCandidates = [
      2, 3, 4, 6, 8, 9, 12, 16, 18, 24, 27, 32, 36, 48, 54, 64, 72, 81, 96, 108, 128, 144, 162, 192,
      -4, -6, -8, -12, -16, -18, -24, -36, -48, -64, -72, 5, 7, 10, 14, 15, 20, 22, 28, 30, 40,
    ];
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const ops = pattern.tokens.map(tok => makeOpForToken(tok, rng));
      // Pick several starts to test this op tuple
      for (let sTry = 0; sTry < 14; sTry += 1) {
        const s = startCandidates[(Math.floor(rng() * startCandidates.length) + sTry) % startCandidates.length];
        if (avoidFirst !== null && s === avoidFirst) continue;
        const terms = [s];
        let ok = true;
        for (let i = 0; i < 10; i += 1) {
          const next = applyOp(terms[i], ops[i % 4]);
          if (next === null || !Number.isSafeInteger(next) || Math.abs(next) > 1400 || next === terms[i]) {
            ok = false; break;
          }
          terms.push(next);
        }
        if (!ok) continue;
        const nextValue = terms.pop();
        const meta = extractLevel12WithMeta(terms);
        if (!meta || !patternEqualsL12(meta.pattern, pattern)) continue;
        if (avoidFp && attempt < 70 && meta.fp === avoidFp) continue;
        return { terms, nextValue };
      }
    }
    return null;
  }
  return null;
}

export function pickFreshLevel12Pattern(rng) {
  const groups = ['dual-iso', 'b-to-a-iso', 'a-to-b-iso', 'mutual-iso', 'cycle-iso']
    .map(st => L12_PATTERNS.filter(p => p.subtype === st));
  return weightedPick(groups, rng);
}

export function buildLureCandidatesL12(avoidPattern, rng, lureSlot = 0) {
  const list = [];
  if (avoidPattern.subtype === 'dual-iso') {
    const { lawA, lawB } = avoidPattern;
    const swap = lawA !== lawB ? [{ level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA: lawB, lawB: lawA }] : [];
    const nearB = (STREAM_CONFUSION_GROUPS[lawB] || []).map(alt => ({ level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA, lawB: alt }));
    const nearA = (STREAM_CONFUSION_GROUPS[lawA] || []).map(alt => ({ level: 12, kind: 'structural-iso', subtype: 'dual-iso', lawA: alt, lawB }));
    const coupledMimic = L12_PATTERNS.filter(p => (p.subtype === 'b-to-a-iso' && p.driverLaw === lawB) || (p.subtype === 'a-to-b-iso' && p.driverLaw === lawA));
    const ordered = [
      { method: 'stream-swap', candidates: swap },
      { method: 'structural-mimic', candidates: nearB },
      { method: 'stream-swap', candidates: swap },
      { method: 'structural-mimic', candidates: nearA },
      { method: 'topology-shift', candidates: coupledMimic },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (avoidPattern.subtype === 'b-to-a-iso' || avoidPattern.subtype === 'a-to-b-iso') {
    const opp = avoidPattern.subtype === 'b-to-a-iso' ? 'a-to-b-iso' : 'b-to-a-iso';
    const dirFlip = [{ ...avoidPattern, subtype: opp }];
    const polFlip = [{ ...avoidPattern, sign: -avoidPattern.sign }];
    const offShift = OFFSET_SIGNS.filter(s => s !== avoidPattern.offsetSign).map(offsetSign => ({ ...avoidPattern, offsetSign }));
    const drvMimic = (STREAM_CONFUSION_GROUPS[avoidPattern.driverLaw] || []).map(driverLaw => ({ ...avoidPattern, driverLaw }));
    const ordered = [
      { method: 'direction-flip', candidates: dirFlip },
      { method: 'polarity-flip', candidates: polFlip },
      { method: 'direction-flip', candidates: dirFlip },
      { method: 'offset-shift', candidates: offShift },
      { method: 'structural-mimic', candidates: drvMimic },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (avoidPattern.subtype === 'mutual-iso') {
    const polFlip = L12_PATTERNS.filter(p => p.subtype === 'mutual-iso'
      && (p.signA !== avoidPattern.signA || p.signB !== avoidPattern.signB)
      && p.offsetSignA === avoidPattern.offsetSignA && p.offsetSignB === avoidPattern.offsetSignB);
    const offShift = L12_PATTERNS.filter(p => p.subtype === 'mutual-iso'
      && p.signA === avoidPattern.signA && p.signB === avoidPattern.signB
      && (p.offsetSignA !== avoidPattern.offsetSignA || p.offsetSignB !== avoidPattern.offsetSignB));
    const unilateral = L12_PATTERNS.filter(p => p.subtype === 'b-to-a-iso' || p.subtype === 'a-to-b-iso');
    const ordered = [
      { method: 'polarity-flip', candidates: polFlip },
      { method: 'offset-shift', candidates: offShift },
      { method: 'polarity-flip', candidates: polFlip },
      { method: 'topology-shift', candidates: unilateral },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  } else if (avoidPattern.subtype === 'cycle-iso') {
    const t = avoidPattern.tokens;
    const swapLast = [t[0], t[1], t[3], t[2]];
    const swapFirst = [t[1], t[0], t[2], t[3]];
    const rotated = [t[1], t[2], t[3], t[0]];
    const swaps = [swapLast, swapFirst]
      .filter(cand => validSym4Tuple(cand) && cand.some((tok, idx) => tok !== t[idx]))
      .map(tokens => ({ level: 12, kind: 'structural-iso', subtype: 'cycle-iso', tokens }));
    const rotList = validSym4Tuple(rotated) && rotated.some((tok, idx) => tok !== t[idx])
      ? [{ level: 12, kind: 'structural-iso', subtype: 'cycle-iso', tokens: rotated }] : [];
    const oneSlotDiff = L12_PATTERNS.filter(p => p.subtype === 'cycle-iso'
      && p.tokens.filter((tok, idx) => tok !== t[idx]).length === 1);
    const ordered = [
      { method: 'order-swap', candidates: swaps },
      { method: 'cyclic-shift', candidates: rotList },
      { method: 'order-swap', candidates: swaps },
      { method: 'structural-mimic', candidates: oneSlotDiff },
    ];
    for (let i = 0; i < ordered.length; i += 1) {
      const entry = ordered[(lureSlot + i) % ordered.length];
      if (entry.candidates.length) list.push(entry);
    }
  }
  return list;
}

// Climb the Ladder — Maximal-Relational Ontological Worlds Clinical N-Back Engine.
// Unifies Friend or Foe's solver-certified semantic N-back technique (with customizable
// premises per trial K in [2..6] and N-back levels N in [1..6]) with all 80 clinical
// reasoning types, 16 high-fluid-intelligence relational operator families (including
// 3-var nonlinear majority/exception/causal-biconditional & 4-var analogies/couplings),
// zero-unary guarantees for N >= 2, strict word/char budgets, and high-acuity clinical
// terminology learned on the fly with zero prior knowledge.

import { PATIENTS } from './roster.js';
import {
  ALL_LADDER_TYPE_IDS,
  CLINICAL_LEXICONS,
  LADDER_80_PROFILES,
  TERM_BY_KEY,
  extractClinicalGlossary,
} from './ladder-clinical-lexicon.js';

export const MIN_NBACK = 1;
export const MAX_NBACK = 6;
export const DEFAULT_NBACK = 1;

export const MIN_PREMISES = 2;
export const MAX_PREMISES = 6;
export const DEFAULT_PREMISES = 3;

export const LADDER_ROSTER = PATIENTS.map((p) => p.name);

export const NONLINEAR_FAMILIES = new Set([
  'conditional2',
  'disjunction2',
  'conditional3',
  'lab-cond',
  'epistemic-nonlinear',
  'majority3',
  'exception3',
  'causal-bicond3',
  'coupling4',
]);

export const ALL_OPERATOR_FAMILIES = Object.freeze([
  'lab-unary',
  'lab-rel',
  'smullyan',
  'nested3',
  'analogy',
  'epistemic-parity',
  'conditional2',
  'lab-cond',
  'disjunction2',
  'conditional3',
  'epistemic-nonlinear',
  'majority3',
  'exception3',
  'causal-bicond3',
  'analogy4',
  'coupling4',
]);

// Word & character ceilings matching Friend or Foe's exact K=3 budget (25w / 129c),
// scaled cleanly for customizable K in [2..6].
export function ladderBudgetForPremises(premiseCount) {
  const k = clampPremises(premiseCount);
  if (k === 3) return { maxWords: 25, maxChars: 129 };
  return {
    maxWords: Math.round((25 * k) / 3) + (k >= 5 ? 4 : 1),
    maxChars: Math.round((129 * k) / 3) + (k >= 5 ? 24 : 8),
  };
}

export const NBACK_COMPLEXITY_TIERS = Object.freeze({
  1: {
    nBack: 1,
    label: '1-back',
    hint: 'Compare each case with the previous case',
    allowUnary: true,
    minNonlinear: 0,
    minDistinctFamilies: 2,
    combineRate: 0.25,
    decoyOverlapRate: 0.42,
    rewriteRate: 0.55,
    clashRate: 0.32,
    allowedFamilies: [
      'lab-unary', 'lab-rel', 'smullyan', 'analogy', 'epistemic-parity',
      'conditional2', 'disjunction2', 'majority3',
    ],
  },
  2: {
    nBack: 2,
    label: '2-back',
    hint: 'Compare with the case 2 steps back · 0 unary shortcuts',
    allowUnary: false,
    minNonlinear: 1,
    minDistinctFamilies: 2,
    combineRate: 0.48,
    decoyOverlapRate: 0.60,
    rewriteRate: 0.70,
    clashRate: 0.35,
    allowedFamilies: [
      'lab-rel', 'smullyan', 'nested3', 'analogy', 'epistemic-parity',
      'conditional2', 'lab-cond', 'disjunction2', 'majority3', 'exception3',
      'analogy4',
    ],
  },
  3: {
    nBack: 3,
    label: '3-back',
    hint: 'Compare 3 steps back · coupled nonlinear & dual-type cases',
    allowUnary: false,
    minNonlinear: 2,
    minDistinctFamilies: 3,
    combineRate: 0.68,
    decoyOverlapRate: 0.74,
    rewriteRate: 0.80,
    clashRate: 0.38,
    allowedFamilies: [
      'lab-rel', 'smullyan', 'nested3', 'analogy', 'epistemic-parity',
      'conditional2', 'lab-cond', 'disjunction2', 'conditional3',
      'epistemic-nonlinear', 'majority3', 'exception3', 'causal-bicond3',
      'analogy4', 'coupling4',
    ],
  },
  4: {
    nBack: 4,
    label: '4-back',
    hint: 'Compare 4 steps back · high-arity relational coupling',
    allowUnary: false,
    minNonlinear: 2,
    minDistinctFamilies: 3,
    combineRate: 0.82,
    decoyOverlapRate: 0.84,
    rewriteRate: 0.88,
    clashRate: 0.42,
    allowedFamilies: [
      'lab-rel', 'smullyan', 'nested3', 'analogy', 'epistemic-parity',
      'conditional2', 'lab-cond', 'disjunction2', 'conditional3',
      'epistemic-nonlinear', 'majority3', 'exception3', 'causal-bicond3',
      'analogy4', 'coupling4',
    ],
  },
  5: {
    nBack: 5,
    label: '5-back',
    hint: 'Compare 5 steps back · near-ceiling fluid load',
    allowUnary: false,
    minNonlinear: 3,
    minDistinctFamilies: 3,
    combineRate: 0.92,
    decoyOverlapRate: 0.92,
    rewriteRate: 0.94,
    clashRate: 0.45,
    allowedFamilies: [
      'lab-rel', 'smullyan', 'nested3', 'analogy', 'epistemic-parity',
      'conditional2', 'lab-cond', 'disjunction2', 'conditional3',
      'epistemic-nonlinear', 'majority3', 'exception3', 'causal-bicond3',
      'analogy4', 'coupling4',
    ],
  },
  6: {
    nBack: 6,
    label: '6-back',
    hint: 'Compare 6 steps back · maximum fluid intelligence ceiling',
    allowUnary: false,
    minNonlinear: 3,
    minDistinctFamilies: 3,
    combineRate: 1.0,
    decoyOverlapRate: 0.96,
    rewriteRate: 0.98,
    clashRate: 0.48,
    allowedFamilies: [
      'lab-rel', 'smullyan', 'nested3', 'analogy', 'epistemic-parity',
      'conditional2', 'lab-cond', 'disjunction2', 'conditional3',
      'epistemic-nonlinear', 'majority3', 'exception3', 'causal-bicond3',
      'analogy4', 'coupling4',
    ],
  },
});

export function clampNBack(n) {
  const v = Math.round(Number(n) || DEFAULT_NBACK);
  return Math.max(MIN_NBACK, Math.min(MAX_NBACK, v));
}

export function clampPremises(k) {
  const v = Math.round(Number(k) || DEFAULT_PREMISES);
  return Math.max(MIN_PREMISES, Math.min(MAX_PREMISES, v));
}

// ---------------------------------------------------------------------------
// Bitmask utilities (BigInt — exact up to K = 6 => 64 worlds, zero overflow)
// ---------------------------------------------------------------------------

export function allWorldsMask(k) {
  return (1n << BigInt(1 << k)) - 1n;
}

export function popcountBig(mask) {
  let n = mask;
  let c = 0;
  while (n !== 0n) {
    n &= n - 1n;
    c++;
  }
  return c;
}

export function worldBitsToSigns(w, k) {
  const signs = new Array(k);
  for (let i = 0; i < k; i++) {
    signs[i] = ((w >> i) & 1) === 1 ? 1 : -1;
  }
  return signs;
}

function isBalancedWorld(w, k) {
  const allOnes = (1 << k) - 1;
  return w !== 0 && w !== allOnes;
}

function balancedWorlds(k) {
  const total = 1 << k;
  const out = [];
  for (let w = 1; w < total - 1; w++) out.push(w);
  return out;
}

const PERM_CACHE = new Map();

export function getPermutations(k) {
  if (PERM_CACHE.has(k)) return PERM_CACHE.get(k);
  const res = [];
  const arr = Array.from({ length: k }, (_, i) => i);
  function heap(n) {
    if (n === 1) {
      res.push(arr.slice());
      return;
    }
    for (let i = 0; i < n; i++) {
      heap(n - 1);
      const swapIdx = n % 2 === 0 ? i : 0;
      const tmp = arr[swapIdx];
      arr[swapIdx] = arr[n - 1];
      arr[n - 1] = tmp;
    }
  }
  heap(k);
  PERM_CACHE.set(k, res);
  return res;
}

export function permuteMask(refMask, phi, k) {
  const total = 1 << k;
  let out = 0n;
  for (let wCur = 0; wCur < total; wCur++) {
    let wRef = 0;
    for (let i = 0; i < k; i++) {
      if ((wCur >> phi[i]) & 1) wRef |= (1 << i);
    }
    if ((refMask >> BigInt(wRef)) & 1n) {
      out |= 1n << BigInt(wCur);
    }
  }
  return out;
}

function computeMask(k, predicate) {
  const total = 1 << k;
  let mask = 0n;
  for (let w = 0; w < total; w++) {
    const signs = worldBitsToSigns(w, k);
    if (predicate(signs)) {
      mask |= 1n << BigInt(w);
    }
  }
  return mask;
}

export function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

export function statementStats(statements) {
  const joined = statements.map((s) => s.text).join(' ');
  return {
    words: countWords(joined),
    chars: joined.length,
  };
}

// ---------------------------------------------------------------------------
// Cached 16-Family Clinical Relational Statement Blueprints
//   Masks depend ONLY on (k, allowedFamilies) — cached once, bound to any
//   patient names & high-acuity clinical lexicon in O(1).
// ---------------------------------------------------------------------------

const DEFAULT_LEXICON = CLINICAL_LEXICONS[0];
const BLUEPRINT_CACHE = new Map();

function resolveLex(lexicon) {
  const raw = lexicon || DEFAULT_LEXICON;
  const p1 = TERM_BY_KEY[raw.pos1] || TERM_BY_KEY.Normoxic;
  const p2 = TERM_BY_KEY[raw.pos2] || TERM_BY_KEY.Perfused;
  const n1 = TERM_BY_KEY[raw.neg1] || TERM_BY_KEY.Hypoxic;
  const n2 = TERM_BY_KEY[raw.neg2] || TERM_BY_KEY.Acidotic;
  return {
    pos1: p1.text,
    pos2: p2.text,
    neg1: n1.text,
    neg2: n2.text,
    pos1P: p1.phrase,
    pos2P: p2.phrase,
    neg1P: n1.phrase,
    neg2P: n2.phrase,
  };
}

function getStatementBlueprints(k, allowedFamilies = null) {
  const key = `${k}:${allowedFamilies ? allowedFamilies.slice().sort().join(',') : '*'}`;
  if (BLUEPRINT_CACHE.has(key)) return BLUEPRINT_CACHE.get(key);

  const allow = allowedFamilies ? new Set(allowedFamilies) : null;
  const full = allWorldsMask(k);
  const templates = [];
  let seq = 0;

  const total = 1 << k;
  const signTable = new Array(total);
  for (let w = 0; w < total; w++) {
    signTable[w] = worldBitsToSigns(w, k);
  }

  function add(family, render, predicate, vars) {
    if (allow && !allow.has(family)) return;
    let mask = 0n;
    for (let w = 0; w < total; w++) {
      if (predicate(signTable[w])) mask |= 1n << BigInt(w);
    }
    if (mask === 0n || mask === full) return;
    templates.push({
      id: seq++,
      family,
      nonlinear: NONLINEAR_FAMILIES.has(family),
      arity: vars.length,
      mask,
      popcount: popcountBig(mask),
      vars,
      render,
    });
  }

  // 1. Lab unary (1-var, ONLY enabled on 1-back; forbidden on N >= 2)
  if (!allow || allow.has('lab-unary')) {
    for (let a = 0; a < k; a++) {
      add('lab-unary', (p, l) => `Lab: ${p[a]} ${l.pos1P}.`, (v) => v[a] === 1, [a]);
      add('lab-unary', (p, l) => `Lab: ${p[a]} ${l.neg1P}.`, (v) => v[a] === -1, [a]);
    }
  }

  // 2. Pairwise relational families (arity 2)
  for (let a = 0; a < k; a++) {
    for (let b = 0; b < k; b++) {
      if (a === b) continue;

      if (!allow || allow.has('smullyan')) {
        add('smullyan', (p, l) => `${p[a]} says ${p[b]} ${l.pos1P}.`, (v) => v[a] === v[b], [a, b]);
        add('smullyan', (p, l) => `${p[a]} says ${p[b]} ${l.pos2P}.`, (v) => v[a] === v[b], [a, b]);
        add('smullyan', (p, l) => `${p[a]} says ${p[b]} ${l.neg1P}.`, (v) => v[a] === -v[b], [a, b]);
        add('smullyan', (p, l) => `${p[a]} says ${p[b]} ${l.neg2P}.`, (v) => v[a] === -v[b], [a, b]);
      }

      if ((!allow || allow.has('lab-rel')) && a < b) {
        add('lab-rel', (p) => `Lab: ${p[a]} matches ${p[b]}.`, (v) => v[a] === v[b], [a, b]);
        add('lab-rel', (p) => `Lab: ${p[a]} mirrors ${p[b]}.`, (v) => v[a] === v[b], [a, b]);
        add('lab-rel', (p) => `Lab: ${p[a]} opposes ${p[b]}.`, (v) => v[a] === -v[b], [a, b]);
      }

      if (!allow || allow.has('conditional2')) {
        add('conditional2', (p, l) => `If ${p[a]} ${l.pos1P}, ${p[b]} ${l.neg1P}.`, (v) => (v[a] === 1 ? v[b] === -1 : true), [a, b]);
        add('conditional2', (p, l) => `If ${p[a]} ${l.pos1P}, ${p[b]} ${l.pos2P}.`, (v) => (v[a] === 1 ? v[b] === 1 : true), [a, b]);
        add('conditional2', (p, l) => `If ${p[a]} ${l.neg1P}, ${p[b]} ${l.pos1P}.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b]);
        add('conditional2', (p, l) => `If ${p[a]} ${l.neg1P}, ${p[b]} ${l.neg2P}.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b]);
        add('conditional2', (p, l) => `${p[a]} errs only if ${p[b]} ${l.neg1P}.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b]);
        add('conditional2', (p, l) => `${p[a]} errs only if ${p[b]} ${l.pos1P}.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b]);
      }

      if (!allow || allow.has('lab-cond')) {
        add('lab-cond', (p, l) => `Lab: if ${p[a]} ${l.pos1P}, ${p[b]} ${l.neg1P}.`, (v) => (v[a] === 1 ? v[b] === -1 : true), [a, b]);
        add('lab-cond', (p, l) => `Lab: if ${p[a]} ${l.neg1P}, ${p[b]} ${l.pos1P}.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b]);
        add('lab-cond', (p, l) => `Lab: if ${p[a]} ${l.pos2P}, ${p[b]} ${l.pos1P}.`, (v) => (v[a] === 1 ? v[b] === 1 : true), [a, b]);
        add('lab-cond', (p, l) => `Lab: if ${p[a]} ${l.neg2P}, ${p[b]} ${l.neg1P}.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b]);
      }

      if (!allow || allow.has('disjunction2')) {
        if (a < b) {
          add('disjunction2', (p, l) => `${p[a]} or ${p[b]} ${l.pos1P}.`, (v) => v[a] === 1 || v[b] === 1, [a, b]);
          add('disjunction2', (p, l) => `${p[a]} or ${p[b]} ${l.neg1P}.`, (v) => v[a] === -1 || v[b] === -1, [a, b]);
          add('disjunction2', (p, l) => `Not both ${p[a]} and ${p[b]} are ${l.pos1}.`, (v) => !(v[a] === 1 && v[b] === 1), [a, b]);
          add('disjunction2', (p, l) => `Not both ${p[a]} and ${p[b]} are ${l.neg1}.`, (v) => !(v[a] === -1 && v[b] === -1), [a, b]);
        }
        add('disjunction2', (p, l) => `${p[a]} ${l.pos1P} or ${p[b]} ${l.neg2P}.`, (v) => v[a] === 1 || v[b] === -1, [a, b]);
      }
    }
  }

  // 3. Ternary relational families (arity 3 — active when K >= 3)
  if (k >= 3) {
    for (let a = 0; a < k; a++) {
      for (let b = 0; b < k; b++) {
        if (b === a) continue;
        for (let c = 0; c < k; c++) {
          if (c === a || c === b) continue;

          if (!allow || allow.has('nested3')) {
            if (b < c) {
              add('nested3', (p) => `${p[a]} says ${p[b]} matches ${p[c]}.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c]);
              add('nested3', (p) => `${p[a]} says ${p[b]} opposes ${p[c]}.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c]);
            }
            add('nested3', (p) => `${p[a]} says ${p[b]} opposes ${p[c]}'s opposite.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c]);
            add('nested3', (p) => `${p[a]} says ${p[b]} matches ${p[c]}'s opposite.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c]);
          }

          if ((!allow || allow.has('analogy')) && a < b) {
            add('analogy', (p, l) => `As ${p[a]} is to ${p[b]}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] * v[b]) === v[c], [a, b, c]);
            add('analogy', (p, l) => `As ${p[a]} is to ${p[b]}, ${p[c]} ${l.neg1P}.`, (v) => (v[a] * v[b]) === -v[c], [a, b, c]);
            add('analogy', (p, l) => `${p[a]} matches ${p[b]} iff ${p[c]} ${l.pos2P}.`, (v) => (v[a] * v[b]) === v[c], [a, b, c]);
            add('analogy', (p, l) => `${p[a]} matches ${p[b]} iff ${p[c]} ${l.neg2P}.`, (v) => (v[a] * v[b]) === -v[c], [a, b, c]);
          }

          if (!allow || allow.has('epistemic-parity')) {
            if (b < c) {
              add('epistemic-parity', (p, l) => `${p[a]} says ${p[b]} calls ${p[c]} ${l.pos1}.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c]);
              add('epistemic-parity', (p, l) => `${p[a]} says ${p[b]} finds ${p[c]} ${l.neg1 === 'Tamponade' ? 'in Tamponade' : l.neg1}.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c]);
              add('epistemic-parity', (p) => `${p[a]} errs iff ${p[b]} and ${p[c]} differ.`, (v) => (v[a] === -1) === (v[b] !== v[c]), [a, b, c]);
              add('epistemic-parity', (p) => `${p[a]} errs iff ${p[b]} and ${p[c]} match.`, (v) => (v[a] === -1) === (v[b] === v[c]), [a, b, c]);
            }
          }

          if ((!allow || allow.has('conditional3')) && b < c) {
            add('conditional3', (p, l) => `If ${p[a]} ${l.pos1P}, ${p[b]} matches ${p[c]}.`, (v) => (v[a] === 1 ? v[b] === v[c] : true), [a, b, c]);
            add('conditional3', (p, l) => `If ${p[a]} ${l.pos1P}, ${p[b]} opposes ${p[c]}.`, (v) => (v[a] === 1 ? v[b] === -v[c] : true), [a, b, c]);
            add('conditional3', (p, l) => `If ${p[a]} ${l.neg1P}, ${p[b]} matches ${p[c]}.`, (v) => (v[a] === -1 ? v[b] === v[c] : true), [a, b, c]);
            add('conditional3', (p, l) => `If ${p[a]} ${l.neg1P}, ${p[b]} opposes ${p[c]}.`, (v) => (v[a] === -1 ? v[b] === -v[c] : true), [a, b, c]);
          }

          if (!allow || allow.has('epistemic-nonlinear')) {
            add('epistemic-nonlinear', (p, l) => `${p[a]} says: if ${p[b]} ${l.pos1P}, ${p[c]} ${l.neg1P}.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === -1 : true), [a, b, c]);
            add('epistemic-nonlinear', (p, l) => `${p[a]} says: if ${p[b]} ${l.pos1P}, ${p[c]} ${l.pos2P}.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === 1 : true), [a, b, c]);
            add('epistemic-nonlinear', (p, l) => `${p[a]} says: if ${p[b]} ${l.neg1P}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === -1 ? v[c] === 1 : true), [a, b, c]);
            if (b < c) {
              add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[b]} or ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === 1 || v[c] === 1), [a, b, c]);
              add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[b]} or ${p[c]} ${l.neg1P}.`, (v) => (v[a] === 1) === (v[b] === -1 || v[c] === -1), [a, b, c]);
            }
          }

          // Majority threshold (3-var nonlinear & halving — quantitative/statistical fluid g!)
          if ((!allow || allow.has('majority3')) && a < b && b < c) {
            add('majority3', (p, l) => `Most of ${p[a]}, ${p[b]}, ${p[c]} are ${l.pos1}.`, (v) => (v[a] + v[b] + v[c]) > 0, [a, b, c]);
            add('majority3', (p, l) => `Most of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1 === 'Tamponade' ? 'have Tamponade' : `are ${l.neg1}`}.`, (v) => (v[a] + v[b] + v[c]) < 0, [a, b, c]);
          }

          // Non-monotonic exception / defeasible clinical rule (3-var nonlinear 3/4)
          if ((!allow || allow.has('exception3')) && a < b) {
            add('exception3', (p, l) => `${p[a]} matches ${p[b]} unless ${p[c]} ${l.neg1P}.`, (v) => (v[c] === -1 ? true : v[a] === v[b]), [a, b, c]);
            add('exception3', (p, l) => `${p[a]} opposes ${p[b]} unless ${p[c]} ${l.pos1P}.`, (v) => (v[c] === 1 ? true : v[a] === -v[b]), [a, b, c]);
            add('exception3', (p, l) => `${p[a]} matches ${p[b]} unless ${p[c]} ${l.pos1P}.`, (v) => (v[c] === 1 ? true : v[a] === v[b]), [a, b, c]);
            add('exception3', (p, l) => `${p[a]} opposes ${p[b]} unless ${p[c]} ${l.neg1P}.`, (v) => (v[c] === -1 ? true : v[a] === -v[b]), [a, b, c]);
          }

          // Causal/diagnostic biconditional (3-var nonlinear & halving — abductive/mechanistic!)
          if ((!allow || allow.has('causal-bicond3')) && b < c) {
            add('causal-bicond3', (p, l) => `${p[a]} ${l.neg1P} iff ${p[b]} and ${p[c]} err.`, (v) => (v[a] === -1) === (v[b] === -1 && v[c] === -1), [a, b, c]);
            add('causal-bicond3', (p, l) => `${p[a]} ${l.pos1P} iff ${p[b]} or ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === 1 || v[c] === 1), [a, b, c]);
            add('causal-bicond3', (p, l) => `${p[a]} ${l.neg1P} iff ${p[b]} or ${p[c]} errs.`, (v) => (v[a] === -1) === (v[b] === -1 || v[c] === -1), [a, b, c]);
            add('causal-bicond3', (p, l) => `${p[a]} ${l.pos1P} iff neither ${p[b]} nor ${p[c]} errs.`, (v) => (v[a] === 1) === (v[b] === 1 && v[c] === 1), [a, b, c]);
          }
        }
      }
    }
  }

  // 4. Quaternary relational families (arity 4 — active when K >= 4)
  if (k >= 4) {
    const pairs = [];
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) pairs.push([i, j]);
    }
    for (let p1 = 0; p1 < pairs.length; p1++) {
      const [a, b] = pairs[p1];
      for (let p2 = 0; p2 < pairs.length; p2++) {
        const [c, d] = pairs[p2];
        if (c === a || c === b || d === a || d === b) continue;

        if ((!allow || allow.has('analogy4')) && p1 < p2) {
          add('analogy4', (p) => `As ${p[a]} is to ${p[b]}, ${p[c]} is to ${p[d]}.`, (v) => (v[a] * v[b]) === (v[c] * v[d]), [a, b, c, d]);
          add('analogy4', (p) => `${p[a]} to ${p[b]} opposes ${p[c]} to ${p[d]}.`, (v) => (v[a] * v[b]) === -(v[c] * v[d]), [a, b, c, d]);
        }

        if (!allow || allow.has('coupling4')) {
          add('coupling4', (p) => `If ${p[a]} matches ${p[b]}, ${p[c]} opposes ${p[d]}.`, (v) => (v[a] === v[b] ? v[c] === -v[d] : true), [a, b, c, d]);
          add('coupling4', (p) => `If ${p[a]} opposes ${p[b]}, ${p[c]} matches ${p[d]}.`, (v) => (v[a] === -v[b] ? v[c] === v[d] : true), [a, b, c, d]);
          add('coupling4', (p) => `If ${p[a]} matches ${p[b]}, ${p[c]} matches ${p[d]}.`, (v) => (v[a] === v[b] ? v[c] === v[d] : true), [a, b, c, d]);
          add('coupling4', (p) => `If ${p[a]} opposes ${p[b]}, ${p[c]} opposes ${p[d]}.`, (v) => (v[a] === -v[b] ? v[c] === -v[d] : true), [a, b, c, d]);
        }
      }
    }
  }

  BLUEPRINT_CACHE.set(key, templates);
  return templates;
}

export function buildClinicalStatements(patients, allowedFamilies = null, lexicon = null) {
  const blueprints = getStatementBlueprints(patients.length, allowedFamilies);
  const lex = resolveLex(lexicon);
  return blueprints.map((bp) => {
    const text = bp.render(patients, lex);
    return {
      family: bp.family,
      nonlinear: bp.nonlinear,
      arity: bp.arity,
      text,
      mask: bp.mask,
      popcount: bp.popcount,
      vars: bp.vars,
      words: countWords(text),
      chars: text.length,
    };
  });
}

// ---------------------------------------------------------------------------
// Exhaustive 2^K World Solver & Strict Minimality / Irreducible Clash Verifier
// ---------------------------------------------------------------------------

export function solveLadderCell(patients, statements) {
  const k = patients.length;
  const full = allWorldsMask(k);
  const masks = statements.map((s) => s.mask);

  let intersection = full;
  for (const m of masks) intersection &= m;

  const solutions = [];
  const total = 1 << k;
  for (let w = 0; w < total; w++) {
    if ((intersection >> BigInt(w)) & 1n) {
      solutions.push(w);
    }
  }

  const isConsistent = solutions.length > 0;
  const hasUniqueWorld = solutions.length === 1;
  const uniqueWorldBalanced = hasUniqueWorld && isBalancedWorld(solutions[0], k);

  let minimalConsistent = false;
  let irreducibleClash = false;

  if (statements.length === k) {
    if (hasUniqueWorld) {
      minimalConsistent = true;
      for (let drop = 0; drop < k; drop++) {
        let sub = full;
        for (let j = 0; j < k; j++) {
          if (j !== drop) sub &= masks[j];
        }
        if (popcountBig(sub) < 2) {
          minimalConsistent = false;
          break;
        }
      }
    } else if (!isConsistent) {
      irreducibleClash = true;
      for (let drop = 0; drop < k; drop++) {
        let sub = full;
        for (let j = 0; j < k; j++) {
          if (j !== drop) sub &= masks[j];
        }
        if (sub === 0n) {
          irreducibleClash = false;
          break;
        }
      }
    }
  }

  const distinctMasks = new Set(masks).size === statements.length;
  const certified = distinctMasks && ((minimalConsistent && uniqueWorldBalanced) || irreducibleClash);

  const world = hasUniqueWorld ? worldBitsToSigns(solutions[0], k) : null;
  const criticals = world ? patients.filter((_, i) => world[i] === -1) : [];
  const stables = world ? patients.filter((_, i) => world[i] === 1) : [];

  return {
    k,
    solutions,
    intersection,
    isConsistent,
    hasUniqueWorld,
    uniqueWorldBalanced,
    minimalConsistent,
    irreducibleClash,
    distinctMasks,
    certified,
    world,
    criticals,
    stables,
  };
}

// ---------------------------------------------------------------------------
// Exact Semantic N-Back Alignment with Ontological Worlds No-First Tie-Break
// ---------------------------------------------------------------------------

function isBetterNoFirst(candMatches, bestMatches) {
  for (let i = 0; i < candMatches.length; i++) {
    if (candMatches[i] !== bestMatches[i]) {
      return candMatches[i] === false;
    }
  }
  return false;
}

export function analyzeLadderAlignment(refStatements, curStatements, k) {
  const perms = getPermutations(k);
  const refMasks = refStatements.map((s) => s.mask);
  const curMasks = curStatements.map((s) => s.mask);

  let bestCount = -1;
  let bestMatches = new Array(k).fill(false);
  let bestPhi = perms[0];

  for (let p = 0; p < perms.length; p++) {
    const phi = perms[p];
    const mappedCounts = new Map();
    for (let i = 0; i < k; i++) {
      const m = permuteMask(refMasks[i], phi, k);
      mappedCounts.set(m, (mappedCounts.get(m) || 0) + 1);
    }

    const lineMatches = new Array(k);
    let count = 0;
    for (let c = 0; c < k; c++) {
      const m = curMasks[c];
      const avail = mappedCounts.get(m) || 0;
      if (avail > 0) {
        mappedCounts.set(m, avail - 1);
        lineMatches[c] = true;
        count++;
      } else {
        lineMatches[c] = false;
      }
    }

    if (
      count > bestCount ||
      (count === bestCount && isBetterNoFirst(lineMatches, bestMatches))
    ) {
      bestCount = count;
      bestMatches = lineMatches;
      bestPhi = phi;
    }
  }

  return {
    matchedCount: bestCount,
    lineMatches: bestMatches,
    isFullMatch: bestCount === k,
    bijection: bestPhi,
  };
}

// ---------------------------------------------------------------------------
// Constructive Fast Samplers with 80-Type Preference & Zero-Unary Discipline
// ---------------------------------------------------------------------------

function shuffle(arr, draw) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(draw() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function pick(arr, draw) {
  return arr[Math.floor(draw() * arr.length)];
}

function indexByMask(catalog) {
  const byMask = new Map();
  for (const stmt of catalog) {
    let bucket = byMask.get(stmt.mask);
    if (!bucket) {
      bucket = [];
      byMask.set(stmt.mask, bucket);
    }
    bucket.push(stmt);
  }
  return byMask;
}

function pickStatementForMask(bucket, opts, draw) {
  const { avoidFamily, preferNonlinear, preferredFamilies, preferCompact } = opts || {};
  let pool = bucket;
  if (preferCompact) {
    const tight = pool.filter((s) => s.chars <= 42);
    if (tight.length) pool = tight;
  }
  if (preferNonlinear) {
    const nl = pool.filter((s) => s.nonlinear);
    if (nl.length) pool = nl;
  }
  if (avoidFamily) {
    const diff = pool.filter((s) => s.family !== avoidFamily);
    if (diff.length) pool = diff;
  }
  if (preferredFamilies && preferredFamilies.size) {
    const pref = pool.filter((s) => preferredFamilies.has(s.family));
    if (pref.length && draw() < 0.78) pool = pref;
  }
  return pick(pool, draw);
}

function meetsTierCriteria(statements, tier, k, budget, strict = true) {
  const stats = statementStats(statements);
  if (stats.words > budget.maxWords || stats.chars > budget.maxChars) return false;
  if (!tier.allowUnary && statements.some((s) => s.arity < 2)) return false;
  if (!strict) return true;

  const families = new Set(statements.map((s) => s.family));
  const minFam = Math.min(tier.minDistinctFamilies, k);
  if (families.size < minFam) return false;

  const nlCount = statements.filter((s) => s.nonlinear).length;
  const maxPossibleNl = k === 2 ? 1 : k;
  const minNl = Math.min(tier.minNonlinear, maxPossibleNl);
  if (nlCount < minNl) return false;

  return true;
}

function sampleMinimalConsistentCell(patients, byMask, tier, draw, opts = {}) {
  const k = patients.length;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const bal = balancedWorlds(k);
  const allMasks = Array.from(byMask.keys());
  const halfPop = 1 << (k - 1);
  const maxAttempts = opts.maxAttempts || 180;
  const strict = opts.strict !== false;
  const preferredFamilies = opts.preferredFamilies || null;

  const halvingMasks = allMasks.filter((m) => popcountBig(m) === halfPop);
  const nonlinearHalving = halvingMasks.filter((m) =>
    byMask.get(m).some((s) => s.nonlinear)
  );
  const nonlinearAll = allMasks.filter((m) =>
    byMask.get(m).some((s) => s.nonlinear)
  );
  const preferredMasks = preferredFamilies && preferredFamilies.size
    ? allMasks.filter((m) => byMask.get(m).some((s) => preferredFamilies.has(s.family)))
    : [];

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const wTarget = pick(bal, draw);
    const targetBit = 1n << BigInt(wTarget);
    let rem = full;
    const chosenMasks = [];
    const usedMaskSet = new Set();
    let ok = true;

    const wantNl = strict ? Math.min(tier.minNonlinear, k === 2 ? 1 : k) : 0;
    let nlPlaced = 0;

    for (let step = 0; step < k; step++) {
      const remCount = popcountBig(rem);
      const isLast = step === k - 1;
      const targetAfter = 1 << (k - 1 - step);
      const needNlNow = nlPlaced < wantNl;

      let pool;
      if (isLast) {
        pool = needNlNow && nonlinearAll.length ? nonlinearAll : allMasks;
      } else if (step === 0 && preferredMasks.length && draw() < 0.55) {
        pool = preferredMasks;
      } else if (needNlNow && nonlinearHalving.length && draw() < 0.78) {
        pool = nonlinearHalving;
      } else if (k === 3 && step === 0 && needNlNow && draw() < 0.45) {
        pool = nonlinearAll;
      } else {
        pool = halvingMasks;
      }

      const candidates = [];
      for (let i = 0; i < pool.length; i++) {
        const m = pool[i];
        if (usedMaskSet.has(m)) continue;
        if ((m & targetBit) === 0n) continue;
        const nextRem = rem & m;
        const nextCount = popcountBig(nextRem);
        if (isLast) {
          if (nextCount === 1) candidates.push(m);
        } else if (k <= 3) {
          if (nextCount >= 2 && nextCount < remCount && nextCount <= targetAfter + 2) {
            candidates.push(m);
          }
        } else {
          if (nextCount === targetAfter) candidates.push(m);
        }
      }

      if (candidates.length === 0 && pool !== allMasks) {
        for (let i = 0; i < allMasks.length; i++) {
          const m = allMasks[i];
          if (usedMaskSet.has(m)) continue;
          if ((m & targetBit) === 0n) continue;
          const nextRem = rem & m;
          const nextCount = popcountBig(nextRem);
          if (isLast) {
            if (nextCount === 1) candidates.push(m);
          } else if (nextCount === targetAfter || (k <= 3 && nextCount >= 2 && nextCount < remCount)) {
            candidates.push(m);
          }
        }
      }

      if (candidates.length === 0) {
        ok = false;
        break;
      }

      const chosen = pick(candidates, draw);
      chosenMasks.push(chosen);
      usedMaskSet.add(chosen);
      rem &= chosen;
      if (byMask.get(chosen).some((s) => s.nonlinear)) nlPlaced++;
    }

    if (!ok) continue;

    const usedFamilies = new Set();
    const statements = [];
    for (let i = 0; i < k; i++) {
      const bucket = byMask.get(chosenMasks[i]);
      const preferNl = statements.filter((s) => s.nonlinear).length < wantNl;
      let filtered = bucket.filter((s) => !usedFamilies.has(s.family));
      if (!filtered.length) filtered = bucket;
      const chosenStmt = pickStatementForMask(
        filtered,
        { preferNonlinear: preferNl, preferredFamilies, preferCompact: attempt > 80 },
        draw
      );
      usedFamilies.add(chosenStmt.family);
      statements.push(chosenStmt);
    }

    const shuffled = shuffle(statements, draw);
    if (!meetsTierCriteria(shuffled, tier, k, budget, strict)) continue;

    const solved = solveLadderCell(patients, shuffled);
    if (solved.minimalConsistent && solved.uniqueWorldBalanced) {
      return { statements: shuffled, solved };
    }
  }

  return null;
}

function sampleIrreducibleClashCell(patients, byMask, tier, draw, opts = {}) {
  const k = patients.length;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const allMasks = Array.from(byMask.keys());
  const halfPop = 1 << (k - 1);
  const maxAttempts = opts.maxAttempts || 180;
  const strict = opts.strict !== false;
  const preferredFamilies = opts.preferredFamilies || null;

  const halvingMasks = allMasks.filter((m) => popcountBig(m) === halfPop);
  const nonlinearHalving = halvingMasks.filter((m) =>
    byMask.get(m).some((s) => s.nonlinear)
  );
  const nonlinearAll = allMasks.filter((m) =>
    byMask.get(m).some((s) => s.nonlinear)
  );

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const core = [];
    const used = new Set();
    let rem = full;
    let ok = true;
    const wantNl = strict ? (k === 2 ? 0 : Math.min(tier.minNonlinear, k)) : 0;
    let nlPlaced = 0;

    for (let step = 0; step < k - 1; step++) {
      const targetAfter = 1 << (k - 1 - step);
      const needNl = nlPlaced < wantNl;
      const pool = needNl && nonlinearHalving.length && draw() < 0.78
        ? nonlinearHalving
        : halvingMasks;

      const candidates = [];
      for (let i = 0; i < pool.length; i++) {
        const m = pool[i];
        if (used.has(m)) continue;
        if (popcountBig(rem & m) === targetAfter) candidates.push(m);
      }

      if (candidates.length === 0 && pool !== halvingMasks) {
        for (let i = 0; i < halvingMasks.length; i++) {
          const m = halvingMasks[i];
          if (used.has(m)) continue;
          if (popcountBig(rem & m) === targetAfter) candidates.push(m);
        }
      }

      if (candidates.length === 0) {
        ok = false;
        break;
      }

      const chosen = pick(candidates, draw);
      core.push(chosen);
      used.add(chosen);
      rem &= chosen;
      if (byMask.get(chosen).some((s) => s.nonlinear)) nlPlaced++;
    }

    if (!ok || rem === 0n) continue;

    const withoutJ = new Array(k - 1);
    for (let drop = 0; drop < k - 1; drop++) {
      let sub = full;
      for (let j = 0; j < k - 1; j++) {
        if (j !== drop) sub &= core[j];
      }
      withoutJ[drop] = sub;
    }

    const needClosingNl = nlPlaced < wantNl;
    const searchOrder = needClosingNl && nonlinearAll.length
      ? [nonlinearAll, allMasks]
      : [allMasks];

    const closingCandidates = [];
    for (const pool of searchOrder) {
      for (let i = 0; i < pool.length; i++) {
        const m = pool[i];
        if (used.has(m)) continue;
        if ((rem & m) !== 0n) continue;
        let allSubConsistent = true;
        for (let drop = 0; drop < k - 1; drop++) {
          if ((withoutJ[drop] & m) === 0n) {
            allSubConsistent = false;
            break;
          }
        }
        if (allSubConsistent) closingCandidates.push(m);
      }
      if (closingCandidates.length > 0) break;
    }

    if (closingCandidates.length === 0) continue;

    const closingMask = pick(closingCandidates, draw);
    const chosenMasks = [...core, closingMask];

    const usedFamilies = new Set();
    const statements = [];
    for (let i = 0; i < k; i++) {
      const bucket = byMask.get(chosenMasks[i]);
      const preferNl = statements.filter((s) => s.nonlinear).length < wantNl;
      let filtered = bucket.filter((s) => !usedFamilies.has(s.family));
      if (!filtered.length) filtered = bucket;
      const chosenStmt = pickStatementForMask(
        filtered,
        { preferNonlinear: preferNl, preferredFamilies, preferCompact: attempt > 80 },
        draw
      );
      usedFamilies.add(chosenStmt.family);
      statements.push(chosenStmt);
    }

    const shuffled = shuffle(statements, draw);
    const clashTier = k === 2 ? { ...tier, minNonlinear: 0 } : tier;
    if (!meetsTierCriteria(shuffled, clashTier, k, budget, strict)) continue;

    const solved = solveLadderCell(patients, shuffled);
    if (solved.irreducibleClash) {
      return { statements: shuffled, solved };
    }
  }

  return null;
}

// Guaranteed zero-unary algebraic fallbacks for ANY K in {2..6}.
function fallbackConsistentCell(patients, byMask, tier, lexicon, draw) {
  const k = patients.length;
  const result = sampleMinimalConsistentCell(
    patients, byMask, tier, draw,
    { maxAttempts: 180, strict: false }
  );
  if (result) return result;

  // Deterministic zero-unary minimal balanced chain:
  // v[0]=v[1], ..., v[k-3]=v[k-2], v[k-2]=-v[k-1], and (v[0]=-1 => v[k-1]=-1)
  // Leaves uniquely { (+, +, ..., +, -) } with 0 unary statements!
  const relAllowed = tier.allowedFamilies.filter((f) => f !== 'lab-unary');
  const fullCatalog = buildClinicalStatements(patients, relAllowed, lexicon);
  const fullByMask = indexByMask(fullCatalog);
  const stmts = [];
  for (let i = 0; i < k - 1; i++) {
    const sign = i === k - 2 ? -1 : 1;
    const mi = computeMask(k, (v) => v[i] === sign * v[i + 1]);
    stmts.push(fullByMask.get(mi)[0]);
  }
  const mBreak = computeMask(k, (v) => (v[0] === -1 ? v[k - 1] === -1 : true));
  stmts.push(fullByMask.get(mBreak)[0]);
  const solved = solveLadderCell(patients, stmts);
  return { statements: stmts, solved };
}

function fallbackClashCell(patients, byMask, tier, lexicon, draw) {
  const k = patients.length;
  const result = sampleIrreducibleClashCell(
    patients, byMask, tier, draw,
    { maxAttempts: 180, strict: false }
  );
  if (result) return result;

  // Deterministic zero-unary odd-parity cycle
  const relAllowed = tier.allowedFamilies.filter((f) => f !== 'lab-unary');
  const fullCatalog = buildClinicalStatements(patients, relAllowed, lexicon);
  const fullByMask = indexByMask(fullCatalog);
  const stmts = [];
  for (let i = 0; i < k - 1; i++) {
    const mi = computeMask(k, (v) => v[i] === v[i + 1]);
    stmts.push(fullByMask.get(mi)[0]);
  }
  const mLast = computeMask(k, (v) => v[k - 1] === -v[0]);
  stmts.push(fullByMask.get(mLast)[0]);
  const solved = solveLadderCell(patients, stmts);
  return { statements: stmts, solved };
}

// ---------------------------------------------------------------------------
// Patient Roster Selection with Controlled Decoy Overlap
// ---------------------------------------------------------------------------

function choosePatients(k, refPatients, decoyOverlapRate, draw) {
  if (!refPatients || draw() >= decoyOverlapRate) {
    return shuffle(LADDER_ROSTER, draw).slice(0, k);
  }
  const maxOverlap = Math.min(k - 1, refPatients.length);
  const overlapCount = Math.max(1, Math.min(maxOverlap, Math.round(k * 0.6)));
  const reused = shuffle(refPatients, draw).slice(0, overlapCount);
  const freshPool = LADDER_ROSTER.filter((name) => !refPatients.includes(name));
  const fresh = shuffle(freshPool, draw).slice(0, k - overlapCount);
  return shuffle([...reused, ...fresh], draw);
}

// ---------------------------------------------------------------------------
// Synthesize Full Match / Partial Match
// ---------------------------------------------------------------------------

function synthesizeFullMatch(refTrial, tier, lexicon, preferredFamilies, draw) {
  const k = refTrial.nback.premiseCount;
  const budget = ladderBudgetForPremises(k);
  const curPatients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
  const catalog = buildClinicalStatements(curPatients, tier.allowedFamilies, lexicon);
  const byMask = indexByMask(catalog);
  const fallbackAllowed = tier.allowUnary
    ? ALL_OPERATOR_FAMILIES
    : ALL_OPERATOR_FAMILIES.filter((f) => f !== 'lab-unary');
  const fullCatalog = buildClinicalStatements(curPatients, fallbackAllowed, lexicon);
  const fullByMask = indexByMask(fullCatalog);

  const perms = shuffle(getPermutations(k), draw);
  const maxTryPerms = Math.min(perms.length, 32);

  for (let p = 0; p < maxTryPerms; p++) {
    const phi = perms[p];
    const rewritten = [];
    let allFound = true;

    for (let i = 0; i < k; i++) {
      const refStmt = refTrial.nback.statements[i];
      const targetMask = permuteMask(refStmt.mask, phi, k);
      const bucket = byMask.get(targetMask) || fullByMask.get(targetMask);
      if (!bucket || bucket.length === 0) {
        allFound = false;
        break;
      }
      const forceRewrite = draw() < tier.rewriteRate;
      const stmt = pickStatementForMask(
        bucket,
        {
          avoidFamily: forceRewrite ? refStmt.family : null,
          preferredFamilies,
          preferCompact: p > 12,
        },
        draw
      );
      rewritten.push(stmt);
    }

    if (!allFound) continue;
    const shuffled = shuffle(rewritten, draw);
    const stats = statementStats(shuffled);
    if (stats.words > budget.maxWords || stats.chars > budget.maxChars) continue;
    if (!tier.allowUnary && shuffled.some((s) => s.arity < 2)) continue;

    const solved = solveLadderCell(curPatients, shuffled);
    if (!solved.certified) continue;

    const alignment = analyzeLadderAlignment(refTrial.nback.statements, shuffled, k);
    if (alignment.isFullMatch) {
      return { patients: curPatients, statements: shuffled, solved, alignment };
    }
  }

  return null;
}

function synthesizePartialMatch(refTrial, wantClash, tier, lexicon, preferredFamilies, draw) {
  const k = refTrial.nback.premiseCount;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const curPatients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
  const catalog = buildClinicalStatements(curPatients, tier.allowedFamilies, lexicon);
  const byMask = indexByMask(catalog);
  const allMasks = Array.from(byMask.keys());

  const keepCount = k === 2 ? 1 : (draw() < 0.65 ? k - 1 : Math.max(1, k - 2));
  const perms = shuffle(getPermutations(k), draw);

  for (let attempt = 0; attempt < 28; attempt++) {
    const phi = perms[attempt % perms.length];
    const refIndices = shuffle(Array.from({ length: k }, (_, i) => i), draw).slice(0, keepCount);

    const keptMasks = [];
    const keptStmts = [];
    const usedMasks = new Set();
    let rem = full;
    let ok = true;

    for (const idx of refIndices) {
      const refStmt = refTrial.nback.statements[idx];
      const m = permuteMask(refStmt.mask, phi, k);
      const bucket = byMask.get(m);
      if (!bucket || usedMasks.has(m)) {
        ok = false;
        break;
      }
      keptMasks.push(m);
      usedMasks.add(m);
      rem &= m;
      const stmt = pickStatementForMask(
        bucket,
        {
          avoidFamily: draw() < tier.rewriteRate ? refStmt.family : null,
          preferredFamilies,
          preferCompact: attempt > 14,
        },
        draw
      );
      keptStmts.push(stmt);
    }

    if (!ok || rem === 0n) continue;

    const need = k - keepCount;
    let added = null;

    if (need === 1) {
      if (wantClash) {
        const withoutJ = [];
        for (let drop = 0; drop < keptMasks.length; drop++) {
          let sub = full;
          for (let j = 0; j < keptMasks.length; j++) {
            if (j !== drop) sub &= keptMasks[j];
          }
          withoutJ.push(sub);
        }
        const cands = allMasks.filter((m) => {
          if (usedMasks.has(m)) return false;
          if ((rem & m) !== 0n) return false;
          return withoutJ.every((sub) => (sub & m) !== 0n);
        });
        if (cands.length) {
          const mLast = pick(cands, draw);
          added = [pickStatementForMask(byMask.get(mLast), { preferredFamilies }, draw)];
        }
      } else {
        const balInRem = balancedWorlds(k).filter((w) => (rem >> BigInt(w)) & 1n);
        if (balInRem.length) {
          const wTarget = pick(balInRem, draw);
          const targetBit = 1n << BigInt(wTarget);
          const cands = allMasks.filter(
            (m) => !usedMasks.has(m) && (rem & m) === targetBit
          );
          if (cands.length) {
            const mLast = pick(cands, draw);
            added = [pickStatementForMask(byMask.get(mLast), { preferredFamilies }, draw)];
          }
        }
      }
    }

    if (!added) continue;

    const candidate = shuffle([...keptStmts, ...added], draw);
    const stats = statementStats(candidate);
    if (stats.words > budget.maxWords || stats.chars > budget.maxChars) continue;
    if (!tier.allowUnary && candidate.some((s) => s.arity < 2)) continue;

    const solved = solveLadderCell(curPatients, candidate);
    const validKind = wantClash ? solved.irreducibleClash : (solved.minimalConsistent && solved.uniqueWorldBalanced);
    if (!validKind) continue;

    const alignment = analyzeLadderAlignment(refTrial.nback.statements, candidate, k);
    if (!alignment.isFullMatch && alignment.matchedCount >= 1) {
      return { patients: curPatients, statements: candidate, solved, alignment };
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Decision Evaluation (K line calls + Logic + All K)
// ---------------------------------------------------------------------------

export function expectedLadderDecisions(trial) {
  const nb = trial.nback;
  if (nb.isEncoding) return [];
  return [...nb.alignment.lineMatches, nb.isConsistent, nb.isFullMatch];
}

export function evaluateLadderDecisions(trial, decisions) {
  const nb = trial.nback;
  const k = nb.premiseCount;
  const expected = nb.expectedDecisions;
  const total = expected.length;

  const perRow = expected.map((exp, idx) => Boolean(decisions[idx] === exp));
  const lineResults = perRow.slice(0, k);
  const logicOk = perRow[k];
  const allMatchOk = perRow[k + 1];
  const correctCount = perRow.filter(Boolean).length;
  const perfect = correctCount === total;

  return {
    total,
    correctCount,
    perfect,
    perRow,
    lineResults,
    lineCorrectCount: lineResults.filter(Boolean).length,
    logicOk,
    allMatchOk,
    expected,
  };
}

// ---------------------------------------------------------------------------
// LadderNBackDeck — 80-Reasoning-Type Rotating & Combining Trial Stream
// ---------------------------------------------------------------------------

export class LadderNBackDeck {
  constructor(nBack = DEFAULT_NBACK, premiseCount = DEFAULT_PREMISES, draw = Math.random, opts = {}) {
    this.nBack = clampNBack(nBack);
    this.premiseCount = clampPremises(premiseCount);
    this.draw = typeof draw === 'function' ? draw : Math.random;
    this.tier = NBACK_COMPLEXITY_TIERS[this.nBack];
    this.history = [];
    this.recentFullMatches = 0;

    // Non-repeating 80-type rotation queue (honors prior shift history if supplied)
    const seen = new Set(Array.isArray(opts.previousTypes) ? opts.previousTypes : []);
    const unseen = ALL_LADDER_TYPE_IDS.filter((id) => !seen.has(id));
    this.typeQueue = shuffle(unseen.length ? unseen : ALL_LADDER_TYPE_IDS, this.draw);
  }

  _drawNextReasoningProfile() {
    if (this.typeQueue.length === 0) {
      this.typeQueue = shuffle(ALL_LADDER_TYPE_IDS, this.draw);
    }
    const primaryId = this.typeQueue.shift();
    const primary = LADDER_80_PROFILES[primaryId];

    // Combine with a secondary reasoning type from a different cognitive family
    // according to N-back level and premise count.
    const combineProb = Math.min(1, this.tier.combineRate + (this.premiseCount >= 4 ? 0.18 : 0));
    let partner = null;
    if (this.draw() < combineProb) {
      const diffFam = ALL_LADDER_TYPE_IDS.filter(
        (id) => LADDER_80_PROFILES[id].type.familyId !== primary.type.familyId
      );
      partner = LADDER_80_PROFILES[pick(diffFam, this.draw)];
    }

    const preferredFamilies = new Set([
      ...primary.families,
      ...(partner ? partner.families : []),
    ]);

    return { primary, partner, preferredFamilies };
  }

  next() {
    const trialNumber = this.history.length + 1;
    const isEncoding = trialNumber <= this.nBack;
    const refTrial = isEncoding ? null : this.history[this.history.length - this.nBack];
    const refNumber = refTrial ? refTrial.nback.trialNumber : null;
    const k = this.premiseCount;
    const tier = this.tier;
    const draw = this.draw;

    const { primary, partner, preferredFamilies } = this._drawNextReasoningProfile();
    const lexicon = primary.lexicon;
    const effectiveClashRate = primary.preferClash
      ? Math.min(0.72, tier.clashRate + 0.22)
      : tier.clashRate;

    let built = null;

    if (isEncoding) {
      const wantClash = draw() < effectiveClashRate;
      const prevPatients = this.history.length
        ? this.history[this.history.length - 1].nback.patients
        : null;
      const patients = choosePatients(k, prevPatients, tier.decoyOverlapRate * 0.5, draw);
      const catalog = buildClinicalStatements(patients, tier.allowedFamilies, lexicon);
      const byMask = indexByMask(catalog);

      const sampled = wantClash
        ? (sampleIrreducibleClashCell(patients, byMask, tier, draw, { preferredFamilies }) ||
           fallbackClashCell(patients, byMask, tier, lexicon, draw))
        : (sampleMinimalConsistentCell(patients, byMask, tier, draw, { preferredFamilies }) ||
           fallbackConsistentCell(patients, byMask, tier, lexicon, draw));

      built = {
        patients,
        statements: sampled.statements,
        solved: sampled.solved,
        alignment: null,
      };
    } else {
      const wantFullMatch = this.recentFullMatches < 2 && draw() < 0.34;
      if (wantFullMatch) {
        built = synthesizeFullMatch(refTrial, tier, lexicon, preferredFamilies, draw);
      }

      if (!built) {
        const wantClash = draw() < effectiveClashRate;
        if (draw() < 0.45) {
          built = synthesizePartialMatch(refTrial, wantClash, tier, lexicon, preferredFamilies, draw);
        }

        if (!built) {
          for (let tries = 0; tries < 6 && !built; tries++) {
            const patients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
            const catalog = buildClinicalStatements(patients, tier.allowedFamilies, lexicon);
            const byMask = indexByMask(catalog);
            const sampled = wantClash
              ? (sampleIrreducibleClashCell(patients, byMask, tier, draw, { preferredFamilies }) ||
                 fallbackClashCell(patients, byMask, tier, lexicon, draw))
              : (sampleMinimalConsistentCell(patients, byMask, tier, draw, { preferredFamilies }) ||
                 fallbackConsistentCell(patients, byMask, tier, lexicon, draw));
            const alignment = analyzeLadderAlignment(refTrial.nback.statements, sampled.statements, k);
            if (!alignment.isFullMatch || tries === 5) {
              built = {
                patients,
                statements: sampled.statements,
                solved: sampled.solved,
                alignment,
              };
            }
          }
        }
      }
    }

    const isConsistent = built.solved.isConsistent;
    const isFullMatch = Boolean(built.alignment && built.alignment.isFullMatch);
    if (!isEncoding) {
      this.recentFullMatches = isFullMatch ? this.recentFullMatches + 1 : 0;
    }

    const stats = statementStats(built.statements);
    const glossary = extractClinicalGlossary(built.statements);
    const unaryCount = built.statements.filter((s) => s.arity < 2).length;
    const arityAvg = built.statements.reduce((sum, s) => sum + s.arity, 0) / built.statements.length;
    const expectedDecisions = isEncoding
      ? []
      : [...built.alignment.lineMatches, isConsistent, isFullMatch];

    const trial = {
      id: `ladder-${this.nBack}b-${k}p-${trialNumber}`,
      mode: 'climb-the-ladder',
      evidence: {
        mode: 'climb-the-ladder',
        order: '',
        nBack: this.nBack,
        premiseCount: k,
        trialNumber,
        refNumber,
        isEncoding,
        patients: built.patients.slice(),
        statements: built.statements.map((s) => s.text),
        words: stats.words,
        chars: stats.chars,
      },
      nback: {
        nBack: this.nBack,
        premiseCount: k,
        tier: tier.nBack,
        trialNumber,
        refNumber,
        isEncoding,
        isConsistent,
        isFullMatch,
        patients: built.patients.slice(),
        statements: built.statements,
        solved: built.solved,
        alignment: built.alignment,
        expectedDecisions,
        words: stats.words,
        chars: stats.chars,
        reasoningType: primary.type,
        partnerType: partner ? partner.type : null,
        lexicon,
        glossary,
        unaryCount,
        arityAvg,
      },
    };

    this.history.push(trial);
    return trial;
  }
}

export function makeLadderNBackDeck(
  nBack = DEFAULT_NBACK,
  premiseCount = DEFAULT_PREMISES,
  draw = Math.random,
  opts = {}
) {
  return new LadderNBackDeck(nBack, premiseCount, draw, opts);
}

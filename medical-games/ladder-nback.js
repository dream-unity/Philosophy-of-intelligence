// Climb the Ladder — Maximal-Relational Ontological Worlds Clinical N-Back Engine.
// Unifies Friend or Foe's solver-certified semantic N-back technique (with customizable
// premises per trial K in [2..6] and N-back levels N in [1..6]) with:
//   - All 80 reasoning types (individually mapped + cross-family combinations)
//   - 22 high-fluid-intelligence relational operator families (including 3/8 unique-cause
//     differential abduction, nonlinear mutual exclusion, majority thresholds, defeasible
//     exceptions, necessary-condition chains, 4-var analogies, systems couplings, 4-var
//     parity, and 4-var second-order mentalizing)
//   - 100% connected variable graphs across all K patients (zero disconnected sub-puzzles)
//   - Strict unary discipline (<= 1 on 1-back; 0 on 2-back..6-back)
//   - Monotonic ternary/quaternary & nonlinear scaling (100% arity >= 3 on 6-back K >= 3)
//   - Adversarial k-1 & k-2 partial-match near-misses + cross-lexicon structural transfer
//   - Strict word/char budgets (K=3 strictly <= 25 words / 129 chars)
//   - 12 high-acuity critical-care lexicons (28 terms) learned on the fly with zero prior knowledge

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
  'nested-cond3',
  'lab-cond',
  'epistemic-nonlinear',
  'majority3',
  'exactly-one3',
  'at-most-one3',
  'exception3',
  'causal-bicond3',
  'coupling4',
  'nested-epistemic4',
]);

export const ALL_OPERATOR_FAMILIES = Object.freeze([
  'lab-unary',
  'smullyan-reflexive',
  'lab-rel',
  'smullyan',
  'exclusive2',
  'nested3',
  'analogy',
  'epistemic-parity',
  'conditional2',
  'lab-cond',
  'disjunction2',
  'conditional3',
  'nested-cond3',
  'epistemic-nonlinear',
  'majority3',
  'exactly-one3',
  'at-most-one3',
  'exception3',
  'causal-bicond3',
  'analogy4',
  'coupling4',
  'parity4',
  'nested-epistemic4',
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

const ALL_RELATIONAL_FAMILIES = ALL_OPERATOR_FAMILIES.filter((f) => f !== 'lab-unary');

export const NBACK_COMPLEXITY_TIERS = Object.freeze({
  1: {
    nBack: 1,
    label: '1-back',
    hint: 'Compare each case with the previous case · 0 unary shortcuts',
    maxUnary: 0,
    minNonlinear: 1,
    minTernaryPlus: 0,
    minQuaternary: 0,
    minDistinctFamilies: 2,
    minRewrittenOnMatch: 2,
    combineRate: 0.25,
    decoyOverlapRate: 0.44,
    rewriteRate: 0.72,
    clashRate: 0.32,
    allowedFamilies: [
      'smullyan-reflexive', 'lab-rel', 'smullyan', 'exclusive2', 'analogy', 'epistemic-parity',
      'conditional2', 'disjunction2', 'majority3', 'exactly-one3', 'at-most-one3',
    ],
  },
  2: {
    nBack: 2,
    label: '2-back',
    hint: 'Compare 2 steps back · connected relational & reflexive chains',
    maxUnary: 0,
    minNonlinear: 1,
    minTernaryPlus: 1,
    minQuaternary: 0,
    minDistinctFamilies: 2,
    minRewrittenOnMatch: 2,
    combineRate: 0.52,
    decoyOverlapRate: 0.62,
    rewriteRate: 0.80,
    clashRate: 0.36,
    allowedFamilies: [
      'smullyan-reflexive', 'lab-rel', 'smullyan', 'exclusive2', 'nested3', 'analogy', 'epistemic-parity',
      'conditional2', 'lab-cond', 'disjunction2', 'conditional3', 'nested-cond3', 'majority3',
      'exactly-one3', 'at-most-one3', 'exception3', 'causal-bicond3', 'analogy4',
    ],
  },
  3: {
    nBack: 3,
    label: '3-back',
    hint: 'Compare 3 steps back · coupled nonlinear & dual-type clinical cases',
    maxUnary: 0,
    minNonlinear: 2,
    minTernaryPlus: 2,
    minQuaternary: 0,
    minDistinctFamilies: 3,
    minRewrittenOnMatch: 2,
    combineRate: 0.72,
    decoyOverlapRate: 0.76,
    rewriteRate: 0.88,
    clashRate: 0.40,
    allowedFamilies: ALL_RELATIONAL_FAMILIES,
  },
  4: {
    nBack: 4,
    label: '4-back',
    hint: 'Compare 4 steps back · high-arity 3- & 4-patient relational coupling',
    maxUnary: 0,
    minNonlinear: 2,
    minTernaryPlus: 2,
    minQuaternary: 1,
    minDistinctFamilies: 3,
    minRewrittenOnMatch: 6, // clamped to k => 100% lines disguised on full match!
    combineRate: 0.85,
    decoyOverlapRate: 0.85,
    rewriteRate: 0.94,
    clashRate: 0.42,
    allowedFamilies: ALL_RELATIONAL_FAMILIES,
  },
  5: {
    nBack: 5,
    label: '5-back',
    hint: 'Compare 5 steps back · near-ceiling HAM-Nat / TMS / EMS fluid load',
    maxUnary: 0,
    minNonlinear: 3,
    minTernaryPlus: 3,
    minQuaternary: 1,
    minDistinctFamilies: 3,
    minRewrittenOnMatch: 6,
    combineRate: 0.94,
    decoyOverlapRate: 0.92,
    rewriteRate: 0.98,
    clashRate: 0.45,
    allowedFamilies: ALL_RELATIONAL_FAMILIES,
  },
  6: {
    nBack: 6,
    label: '6-back',
    hint: 'Compare 6 steps back · 100% ternary/quaternary fluid ceiling',
    maxUnary: 0,
    minNonlinear: 3,
    minTernaryPlus: 6, // clamped to k when k >= 3 => 100% arity >= 3!
    minQuaternary: 2,
    minDistinctFamilies: 3,
    minRewrittenOnMatch: 6,
    combineRate: 1.0,
    decoyOverlapRate: 0.96,
    rewriteRate: 1.0,
    clashRate: 0.48,
    allowedFamilies: ALL_RELATIONAL_FAMILIES,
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
// Bitmask & Relational Graph Utilities (BigInt — exact up to K = 6 => 64 worlds)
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

// Check that all K patients form a single connected relational graph across the K premises
// (eliminates decoupled mini-puzzles so every trial stresses global relational integration).
export function isConnectedGraph(statements, k) {
  if (k <= 1) return true;
  const adj = Array.from({ length: k }, () => []);
  for (const s of statements) {
    const vs = s.vars || [];
    for (let i = 0; i < vs.length; i++) {
      for (let j = i + 1; j < vs.length; j++) {
        adj[vs[i]].push(vs[j]);
        adj[vs[j]].push(vs[i]);
      }
    }
  }
  const seen = new Uint8Array(k);
  const queue = [0];
  seen[0] = 1;
  let count = 1;
  while (queue.length) {
    const u = queue.shift();
    for (const v of adj[u]) {
      if (!seen[v]) {
        seen[v] = 1;
        count++;
        queue.push(v);
      }
    }
  }
  return count === k;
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
// Cached 22-Family Clinical Relational Statement Blueprints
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
    pos1Pl: p1.plural || `are ${p1.text}`,
    neg1Pl: n1.plural || `are ${n1.text}`,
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

  function add(family, render, predicate, vars, templateTag = '') {
    if (allow && !allow.has(family)) return;
    let mask = 0n;
    for (let w = 0; w < total; w++) {
      if (predicate(signTable[w])) mask |= 1n << BigInt(w);
    }
    if (mask === 0n || mask === full) return;
    templates.push({
      id: seq++,
      templateId: templateTag ? `${family}:${templateTag}` : `${family}:${seq}`,
      family,
      nonlinear: NONLINEAR_FAMILIES.has(family),
      arity: vars.length,
      mask,
      popcount: popcountBig(mask),
      vars,
      render,
    });
  }

  // 1. Lab unary (arity 1 — retained for direct solver tests; excluded from ALL N=1..6 tiers!)
  if (!allow || allow.has('lab-unary')) {
    for (let a = 0; a < k; a++) {
      add('lab-unary', (p, l) => `Lab: ${p[a]} ${l.pos1P}.`, (v) => v[a] === 1, [a], 'pos');
      add('lab-unary', (p, l) => `Lab: ${p[a]} ${l.neg1P}.`, (v) => v[a] === -1, [a], 'neg');
    }
  }

  // 2. Pairwise relational families (arity 2)
  for (let a = 0; a < k; a++) {
    for (let b = 0; b < k; b++) {
      if (a === b) continue;

      // Third-order Friend-or-Foe reflexive Smullyan traps: collapses via double negation to v[b] = ±1!
      if (!allow || allow.has('smullyan-reflexive')) {
        add('smullyan-reflexive', (p) => `${p[a]} says ${p[b]} opposes ${p[a]}'s opposite.`, (v) => (v[a] === 1) === (v[b] === v[a]), [a, b], 'opp-opp');
        add('smullyan-reflexive', (p) => `${p[a]} says ${p[b]} matches ${p[a]}'s opposite.`, (v) => (v[a] === 1) === (v[b] === -v[a]), [a, b], 'match-opp');
      }

      if (!allow || allow.has('smullyan')) {
        add('smullyan', (p, l) => `${p[a]} says ${p[b]} ${l.pos1P}.`, (v) => v[a] === v[b], [a, b], 'pos1');
        add('smullyan', (p, l) => `${p[a]} says ${p[b]} ${l.pos2P}.`, (v) => v[a] === v[b], [a, b], 'pos2');
        add('smullyan', (p, l) => `${p[a]} says ${p[b]} ${l.neg1P}.`, (v) => v[a] === -v[b], [a, b], 'neg1');
        add('smullyan', (p, l) => `${p[a]} says ${p[b]} ${l.neg2P}.`, (v) => v[a] === -v[b], [a, b], 'neg2');
      }

      if ((!allow || allow.has('lab-rel')) && a < b) {
        add('lab-rel', (p) => `Lab: ${p[a]} matches ${p[b]}.`, (v) => v[a] === v[b], [a, b], 'match');
        add('lab-rel', (p) => `Lab: ${p[a]} mirrors ${p[b]}.`, (v) => v[a] === v[b], [a, b], 'mirror');
        add('lab-rel', (p) => `Lab: ${p[a]} opposes ${p[b]}.`, (v) => v[a] === -v[b], [a, b], 'oppose');
      }

      // Differential exclusion (arity 2 XOR — halving)
      if ((!allow || allow.has('exclusive2')) && a < b) {
        add('exclusive2', (p, l) => `Only one of ${p[a]}, ${p[b]} ${l.neg1P}.`, (v) => v[a] === -v[b], [a, b], 'xor-neg');
        add('exclusive2', (p, l) => `Only one of ${p[a]}, ${p[b]} ${l.pos1P}.`, (v) => v[a] === -v[b], [a, b], 'xor-pos');
        add('exclusive2', (p, l) => `Both or neither of ${p[a]}, ${p[b]} ${l.neg1Pl}.`, (v) => v[a] === v[b], [a, b], 'xnor-neg');
      }

      if (!allow || allow.has('conditional2')) {
        add('conditional2', (p, l) => `If ${p[a]} ${l.pos1P}, ${p[b]} ${l.neg1P}.`, (v) => (v[a] === 1 ? v[b] === -1 : true), [a, b], 'p-n');
        add('conditional2', (p, l) => `If ${p[a]} ${l.pos1P}, ${p[b]} ${l.pos2P}.`, (v) => (v[a] === 1 ? v[b] === 1 : true), [a, b], 'p-p');
        add('conditional2', (p, l) => `If ${p[a]} ${l.neg1P}, ${p[b]} ${l.pos1P}.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b], 'n-p');
        add('conditional2', (p, l) => `If ${p[a]} ${l.neg1P}, ${p[b]} ${l.neg2P}.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b], 'n-n');
        add('conditional2', (p, l) => `${p[a]} errs only if ${p[b]} ${l.neg1P}.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b], 'onlyif-n');
        add('conditional2', (p, l) => `${p[a]} errs only if ${p[b]} ${l.pos1P}.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b], 'onlyif-p');
      }

      if (!allow || allow.has('lab-cond')) {
        add('lab-cond', (p, l) => `Lab: if ${p[a]} ${l.pos1P}, ${p[b]} ${l.neg1P}.`, (v) => (v[a] === 1 ? v[b] === -1 : true), [a, b], 'p-n');
        add('lab-cond', (p, l) => `Lab: if ${p[a]} ${l.neg1P}, ${p[b]} ${l.pos1P}.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b], 'n-p');
        add('lab-cond', (p, l) => `Lab: if ${p[a]} ${l.pos2P}, ${p[b]} ${l.pos1P}.`, (v) => (v[a] === 1 ? v[b] === 1 : true), [a, b], 'p-p');
        add('lab-cond', (p, l) => `Lab: if ${p[a]} ${l.neg2P}, ${p[b]} ${l.neg1P}.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b], 'n-n');
      }

      if (!allow || allow.has('disjunction2')) {
        if (a < b) {
          add('disjunction2', (p, l) => `${p[a]} or ${p[b]} ${l.pos1P}.`, (v) => v[a] === 1 || v[b] === 1, [a, b], 'or-p');
          add('disjunction2', (p, l) => `${p[a]} or ${p[b]} ${l.neg1P}.`, (v) => v[a] === -1 || v[b] === -1, [a, b], 'or-n');
          add('disjunction2', (p, l) => `Not both ${p[a]} and ${p[b]} ${l.pos1Pl}.`, (v) => !(v[a] === 1 && v[b] === 1), [a, b], 'nand-p');
          add('disjunction2', (p, l) => `Not both ${p[a]} and ${p[b]} ${l.neg1Pl}.`, (v) => !(v[a] === -1 && v[b] === -1), [a, b], 'nand-n');
        }
        add('disjunction2', (p, l) => `${p[a]} ${l.pos1P} or ${p[b]} ${l.neg2P}.`, (v) => v[a] === 1 || v[b] === -1, [a, b], 'p-or-n');
        add('disjunction2', (p, l) => `${p[a]} ${l.pos1P} unless ${p[b]} ${l.pos1P}.`, (v) => v[a] === 1 || v[b] === 1, [a, b], 'unless-p');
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

          if (!allow || allow.has('smullyan-reflexive')) {
            add('smullyan-reflexive', (p) => `${p[a]} says ${p[b]} matches ${p[a]} on ${p[c]}.`, (v) => (v[a] === 1) === (v[b] === v[a]), [a, b, c], 'match-on');
            add('smullyan-reflexive', (p) => `${p[a]} says ${p[b]} differs from ${p[a]} on ${p[c]}.`, (v) => (v[a] === 1) === (v[b] === -v[a]), [a, b, c], 'diff-on');
          }

          if (!allow || allow.has('nested3')) {
            if (b < c) {
              add('nested3', (p) => `${p[a]} says ${p[b]} matches ${p[c]}.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c], 'match');
              add('nested3', (p) => `${p[a]} says ${p[b]} opposes ${p[c]}.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c], 'opp');
            }
            add('nested3', (p) => `${p[a]} says ${p[b]} opposes ${p[c]}'s opposite.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c], 'opp-opp');
            add('nested3', (p) => `${p[a]} says ${p[b]} matches ${p[c]}'s opposite.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c], 'match-opp');
          }

          if ((!allow || allow.has('analogy')) && a < b) {
            add('analogy', (p, l) => `As ${p[a]} is to ${p[b]}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] * v[b]) === v[c], [a, b, c], 'as-p');
            add('analogy', (p, l) => `As ${p[a]} is to ${p[b]}, ${p[c]} ${l.neg1P}.`, (v) => (v[a] * v[b]) === -v[c], [a, b, c], 'as-n');
            add('analogy', (p, l) => `${p[a]} matches ${p[b]} iff ${p[c]} ${l.pos2P}.`, (v) => (v[a] * v[b]) === v[c], [a, b, c], 'iff-p');
            add('analogy', (p, l) => `${p[a]} matches ${p[b]} iff ${p[c]} ${l.neg2P}.`, (v) => (v[a] * v[b]) === -v[c], [a, b, c], 'iff-n');
          }

          if (!allow || allow.has('epistemic-parity')) {
            if (b < c) {
              add('epistemic-parity', (p, l) => `${p[a]} says ${p[b]} calls ${p[c]} ${l.pos1}.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c], 'calls-p');
              add('epistemic-parity', (p, l) => `${p[a]} says ${p[b]} finds ${p[c]} ${l.neg1 === 'Tamponade' ? 'in Tamponade' : l.neg1}.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c], 'finds-n');
              add('epistemic-parity', (p) => `${p[a]} errs iff ${p[b]} and ${p[c]} differ.`, (v) => (v[a] === -1) === (v[b] !== v[c]), [a, b, c], 'errs-diff');
              add('epistemic-parity', (p) => `${p[a]} errs iff ${p[b]} and ${p[c]} match.`, (v) => (v[a] === -1) === (v[b] === v[c]), [a, b, c], 'errs-match');
            }
          }

          if ((!allow || allow.has('conditional3')) && b < c) {
            add('conditional3', (p, l) => `If ${p[a]} ${l.pos1P}, ${p[b]} matches ${p[c]}.`, (v) => (v[a] === 1 ? v[b] === v[c] : true), [a, b, c], 'p-match');
            add('conditional3', (p, l) => `If ${p[a]} ${l.pos1P}, ${p[b]} opposes ${p[c]}.`, (v) => (v[a] === 1 ? v[b] === -v[c] : true), [a, b, c], 'p-opp');
            add('conditional3', (p, l) => `If ${p[a]} ${l.neg1P}, ${p[b]} matches ${p[c]}.`, (v) => (v[a] === -1 ? v[b] === v[c] : true), [a, b, c], 'n-match');
            add('conditional3', (p, l) => `If ${p[a]} ${l.neg1P}, ${p[b]} opposes ${p[c]}.`, (v) => (v[a] === -1 ? v[b] === -v[c] : true), [a, b, c], 'n-opp');
            // Contrapositive twins (exact same 6/8 truth masks with reversed relational direction!)
            add('conditional3', (p, l) => `If ${p[b]} opposes ${p[c]}, ${p[a]} ${l.neg1P}.`, (v) => (v[b] === -v[c] ? v[a] === -1 : true), [a, b, c], 'contra-opp-n');
            add('conditional3', (p, l) => `If ${p[b]} matches ${p[c]}, ${p[a]} ${l.neg1P}.`, (v) => (v[b] === v[c] ? v[a] === -1 : true), [a, b, c], 'contra-match-n');
            add('conditional3', (p, l) => `If ${p[b]} opposes ${p[c]}, ${p[a]} ${l.pos1P}.`, (v) => (v[b] === -v[c] ? v[a] === 1 : true), [a, b, c], 'contra-opp-p');
            add('conditional3', (p, l) => `If ${p[b]} matches ${p[c]}, ${p[a]} ${l.pos1P}.`, (v) => (v[b] === v[c] ? v[a] === 1 : true), [a, b, c], 'contra-match-p');
          }

          // Necessary-condition clinical chaining (arity 3, nonlinear 6/8 — TMS/EMS deductive necessity!)
          if ((!allow || allow.has('nested-cond3')) && b < c) {
            add('nested-cond3', (p, l) => `${p[a]} ${l.neg1P} only if ${p[b]} matches ${p[c]}.`, (v) => (v[a] === -1 ? v[b] === v[c] : true), [a, b, c], 'n-match');
            add('nested-cond3', (p, l) => `${p[a]} ${l.neg1P} only if ${p[b]} opposes ${p[c]}.`, (v) => (v[a] === -1 ? v[b] === -v[c] : true), [a, b, c], 'n-opp');
            add('nested-cond3', (p, l) => `${p[a]} ${l.pos1P} only if ${p[b]} matches ${p[c]}.`, (v) => (v[a] === 1 ? v[b] === v[c] : true), [a, b, c], 'p-match');
            add('nested-cond3', (p, l) => `${p[a]} ${l.pos1P} only if ${p[b]} opposes ${p[c]}.`, (v) => (v[a] === 1 ? v[b] === -v[c] : true), [a, b, c], 'p-opp');
          }

          if (!allow || allow.has('epistemic-nonlinear')) {
            add('epistemic-nonlinear', (p, l) => `${p[a]} says: if ${p[b]} ${l.pos1P}, ${p[c]} ${l.neg1P}.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === -1 : true), [a, b, c], 'if-p-n');
            add('epistemic-nonlinear', (p, l) => `${p[a]} says: if ${p[b]} ${l.pos1P}, ${p[c]} ${l.pos2P}.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === 1 : true), [a, b, c], 'if-p-p');
            add('epistemic-nonlinear', (p, l) => `${p[a]} says: if ${p[b]} ${l.neg1P}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === -1 ? v[c] === 1 : true), [a, b, c], 'if-n-p');
            add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[c]} ${l.neg1P} if ${p[b]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === -1 : true), [a, b, c], 'post-p-n');
            add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[c]} ${l.pos1P} if ${p[b]} ${l.neg1P}.`, (v) => (v[a] === 1) === (v[b] === -1 ? v[c] === 1 : true), [a, b, c], 'post-n-p');
            if (b < c) {
              add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[b]} or ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === 1 || v[c] === 1), [a, b, c], 'or-p');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[b]} or ${p[c]} ${l.neg1P}.`, (v) => (v[a] === 1) === (v[b] === -1 || v[c] === -1), [a, b, c], 'or-n');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says both ${p[b]} and ${p[c]} ${l.pos1Pl}.`, (v) => (v[a] === 1) === (v[b] === 1 && v[c] === 1), [a, b, c], 'and-p');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says both ${p[b]} and ${p[c]} ${l.neg1Pl}.`, (v) => (v[a] === 1) === (v[b] === -1 && v[c] === -1), [a, b, c], 'and-n');
            }
          }

          // Majority threshold (3-var nonlinear & halving — quantitative/statistical fluid g)
          if ((!allow || allow.has('majority3')) && a < b && b < c) {
            add('majority3', (p, l) => `Most of ${p[a]}, ${p[b]}, ${p[c]} ${l.pos1Pl}.`, (v) => (v[a] + v[b] + v[c]) > 0, [a, b, c]);
            add('majority3', (p, l) => `Most of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1Pl}.`, (v) => (v[a] + v[b] + v[c]) < 0, [a, b, c]);
          }

          // Unique-cause differential abduction (3-var nonlinear 3/8 mask — HAM-Nat/TMS triage!)
          if ((!allow || allow.has('exactly-one3')) && a < b && b < c) {
            add('exactly-one3', (p, l) => `Only one of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1P}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) === 1, [a, b, c]);
            add('exactly-one3', (p, l) => `Only one of ${p[a]}, ${p[b]}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) === 1, [a, b, c]);
          }

          // Mutual exclusion triage (3-var nonlinear 4/8 halving — non-affine!)
          if ((!allow || allow.has('at-most-one3')) && a < b && b < c) {
            add('at-most-one3', (p, l) => `At most one of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1P}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) <= 1, [a, b, c]);
            add('at-most-one3', (p, l) => `At most one of ${p[a]}, ${p[b]}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) <= 1, [a, b, c]);
          }

          // Non-monotonic exception / defeasible clinical rule (3-var nonlinear 6/8)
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

    // 4-patient systems parity (arity 4, halving)
    if (!allow || allow.has('parity4')) {
      for (let a = 0; a < k; a++) {
        for (let b = a + 1; b < k; b++) {
          for (let c = b + 1; c < k; c++) {
            for (let d = c + 1; d < k; d++) {
              add('parity4', (p, l) => `Even count of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.neg1Pl}.`, (v) => (v[a] * v[b] * v[c] * v[d]) === 1, [a, b, c, d]);
              add('parity4', (p, l) => `Odd count of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.neg1Pl}.`, (v) => (v[a] * v[b] * v[c] * v[d]) === -1, [a, b, c, d]);
            }
          }
        }
      }
    }

    // 4-patient second-order defeasible mentalizing (arity 4, nonlinear & halving!)
    if (!allow || allow.has('nested-epistemic4')) {
      for (let a = 0; a < k; a++) {
        for (let b = 0; b < k; b++) {
          if (b === a) continue;
          for (let c = b + 1; c < k; c++) {
            if (c === a) continue;
            for (let d = 0; d < k; d++) {
              if (d === a || d === b || d === c) continue;
              add(
                'nested-epistemic4',
                (p, l) => `${p[a]} says ${p[b]} matches ${p[c]} unless ${p[d]} ${l.neg1P}.`,
                (v) => (v[a] === 1) === (v[d] === -1 ? true : v[b] === v[c]),
                [a, b, c, d]
              );
              add(
                'nested-epistemic4',
                (p, l) => `${p[a]} says ${p[b]} opposes ${p[c]} unless ${p[d]} ${l.pos1P}.`,
                (v) => (v[a] === 1) === (v[d] === 1 ? true : v[b] === -v[c]),
                [a, b, c, d]
              );
            }
          }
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
      templateId: bp.templateId,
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
  const connected = isConnectedGraph(statements, k);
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
    connected,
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
// Constructive Fast Samplers with 80-Type Realization & Graph Connectivity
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
  const {
    avoidFamily,
    avoidTemplateId,
    preferNonlinear,
    preferArity,
    primaryFamilies,
    partnerFamilies,
    preferCompact,
  } = opts || {};
  let pool = bucket;

  if (preferArity) {
    const high = pool.filter((s) => s.arity >= preferArity);
    if (high.length) pool = high;
  }
  if (preferNonlinear) {
    const nl = pool.filter((s) => s.nonlinear);
    if (nl.length) pool = nl;
  }
  if (avoidFamily || avoidTemplateId) {
    const diffBoth = pool.filter(
      (s) => (!avoidFamily || s.family !== avoidFamily) && (!avoidTemplateId || s.templateId !== avoidTemplateId)
    );
    if (diffBoth.length) {
      pool = diffBoth;
    } else if (avoidTemplateId) {
      const diffTpl = pool.filter((s) => s.templateId !== avoidTemplateId);
      if (diffTpl.length) pool = diffTpl;
    } else if (avoidFamily) {
      const diffFam = pool.filter((s) => s.family !== avoidFamily);
      if (diffFam.length) pool = diffFam;
    }
  }
  if (preferCompact) {
    const sorted = pool.slice().sort((a, b) => a.chars - b.chars);
    pool = sorted.slice(0, Math.min(2, sorted.length));
  }
  if (primaryFamilies && primaryFamilies.size) {
    const pMatch = pool.filter((s) => primaryFamilies.has(s.family));
    if (pMatch.length && draw() < 0.94) return pick(pMatch, draw);
  }
  if (partnerFamilies && partnerFamilies.size) {
    const sMatch = pool.filter((s) => partnerFamilies.has(s.family));
    if (sMatch.length && draw() < 0.88) return pick(sMatch, draw);
  }
  return pick(pool, draw);
}

function tierFloors(tier, k, isClash = false) {
  const maxUnary = tier.maxUnary;
  const minTernary = k >= 3 ? Math.min(tier.minTernaryPlus || 0, k) : 0;
  const minQuat = k >= 4 ? Math.min(tier.minQuaternary || 0, k) : 0;
  const maxNl = k === 2 ? (isClash ? 0 : 1) : k;
  const minNl = Math.min(tier.minNonlinear || 0, maxNl);
  const minFam = Math.min(tier.minDistinctFamilies || 2, k);
  return { maxUnary, minTernary, minQuat, minNl, minFam };
}

function meetsTierCriteria(statements, tier, k, budget, strict = true, isClash = false) {
  const stats = statementStats(statements);
  if (stats.words > budget.maxWords || stats.chars > budget.maxChars) return false;

  const unaryCount = statements.filter((s) => s.arity < 2).length;
  if (unaryCount > tier.maxUnary) return false;
  if (!isConnectedGraph(statements, k)) return false;

  const { minTernary, minQuat, minNl, minFam } = tierFloors(tier, k, isClash);
  // 6-back (minTernary === k when k >= 3) enforces 100% ternary/quaternary even in relaxed fallback!
  if (minTernary === k && k >= 3 && statements.some((s) => s.arity < 3)) return false;

  if (!strict) return true;

  const families = new Set(statements.map((s) => s.family));
  if (families.size < minFam) return false;

  const nlCount = statements.filter((s) => s.nonlinear).length;
  if (nlCount < minNl) return false;

  if (minTernary > 0) {
    const tCount = statements.filter((s) => s.arity >= 3).length;
    if (tCount < minTernary) return false;
  }
  if (minQuat > 0) {
    const qCount = statements.filter((s) => s.arity >= 4).length;
    if (qCount < minQuat) return false;
  }

  return true;
}

function realizeStatementsForMasks(chosenMasks, byMask, {
  k,
  wantNl,
  wantTernary,
  wantQuat,
  primaryFamilies,
  partnerFamilies,
  preferCompact,
}, draw) {
  const usedFamilies = new Set();
  const statements = [];
  let nlNow = 0;
  let ternNow = 0;
  let quatNow = 0;
  let gotPrimary = false;
  let gotPartner = false;

  for (let i = 0; i < chosenMasks.length; i++) {
    const bucket = byMask.get(chosenMasks[i]);
    const preferNl = nlNow < wantNl;
    const preferArity = quatNow < wantQuat ? 4 : (ternNow < wantTernary ? 3 : 0);

    let filtered = bucket.filter((s) => !usedFamilies.has(s.family));
    if (!filtered.length) filtered = bucket;

    const stmt = pickStatementForMask(
      filtered,
      {
        preferNonlinear: preferNl,
        preferArity,
        primaryFamilies: !gotPrimary ? primaryFamilies : null,
        partnerFamilies: gotPrimary && !gotPartner ? partnerFamilies : null,
        preferCompact,
      },
      draw
    );

    usedFamilies.add(stmt.family);
    if (stmt.nonlinear) nlNow++;
    if (stmt.arity >= 3) ternNow++;
    if (stmt.arity >= 4) quatNow++;
    if (primaryFamilies && primaryFamilies.has(stmt.family)) gotPrimary = true;
    if (partnerFamilies && partnerFamilies.has(stmt.family)) gotPartner = true;
    statements.push(stmt);
  }
  return { statements, gotPrimary, gotPartner };
}

function buildMaskPools(byMask, primaryFamilies, partnerFamilies) {
  const allMasks = Array.from(byMask.keys());
  const nonlinearAll = [];
  const ternaryAll = [];
  const quaternaryAll = [];
  const primaryMasks = [];
  const partnerMasks = [];

  for (let i = 0; i < allMasks.length; i++) {
    const m = allMasks[i];
    const bucket = byMask.get(m);
    let hasNl = false;
    let hasTern = false;
    let hasQuat = false;
    let hasPrim = false;
    let hasPart = false;
    for (let j = 0; j < bucket.length; j++) {
      const s = bucket[j];
      if (s.nonlinear) hasNl = true;
      if (s.arity >= 3) hasTern = true;
      if (s.arity >= 4) hasQuat = true;
      if (primaryFamilies && primaryFamilies.has(s.family)) hasPrim = true;
      if (partnerFamilies && partnerFamilies.has(s.family)) hasPart = true;
    }
    if (hasNl) nonlinearAll.push(m);
    if (hasTern) ternaryAll.push(m);
    if (hasQuat) quaternaryAll.push(m);
    if (hasPrim) primaryMasks.push(m);
    if (hasPart) partnerMasks.push(m);
  }
  return { allMasks, nonlinearAll, ternaryAll, quaternaryAll, primaryMasks, partnerMasks };
}

function sampleMinimalConsistentCell(patients, byMask, tier, draw, opts = {}) {
  const k = patients.length;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const bal = balancedWorlds(k);
  const halfPop = 1 << (k - 1);
  const maxAttempts = opts.maxAttempts || 220;
  const strict = opts.strict !== false;
  const primaryFamilies = opts.primaryFamilies || null;
  const partnerFamilies = opts.partnerFamilies || null;

  const { allMasks, nonlinearAll, ternaryAll, quaternaryAll, primaryMasks, partnerMasks } =
    buildMaskPools(byMask, primaryFamilies, partnerFamilies);
  const { minTernary, minQuat, minNl } = tierFloors(tier, k, false);
  const requireAllTernary = minTernary === k && k >= 3 && ternaryAll.length >= k;

  const baseAll = requireAllTernary ? ternaryAll : allMasks;
  const halvingMasks = baseAll.filter((m) => popcountBig(m) === halfPop);
  const nonlinearHalving = halvingMasks.filter((m) => byMask.get(m).some((s) => s.nonlinear));
  const quatHalving = quaternaryAll.filter((m) => popcountBig(m) === halfPop);
  const primBase = requireAllTernary
    ? primaryMasks.filter((m) => byMask.get(m).some((s) => s.arity >= 3))
    : primaryMasks;
  const partBase = requireAllTernary
    ? partnerMasks.filter((m) => byMask.get(m).some((s) => s.arity >= 3))
    : partnerMasks;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const wTarget = pick(bal, draw);
    const targetBit = 1n << BigInt(wTarget);
    let rem = full;
    const chosenMasks = [];
    const usedMaskSet = new Set();
    let ok = true;

    const wantNl = strict ? minNl : 0;
    const wantQuat = strict ? minQuat : 0;
    let nlPlaced = 0;
    let quatPlaced = 0;

    for (let step = 0; step < k; step++) {
      const remCount = popcountBig(rem);
      const isLast = step === k - 1;
      const targetAfter = 1 << (k - 1 - step);
      const needNlNow = nlPlaced < wantNl;
      const needQuatNow = quatPlaced < wantQuat;

      let pool;
      if (step === 0 && primBase.length && draw() < 0.94) {
        pool = primBase;
      } else if (step === 1 && partBase.length && k >= 3 && draw() < 0.85) {
        pool = partBase;
      } else if (needQuatNow && (isLast ? quaternaryAll.length : quatHalving.length || quaternaryAll.length)) {
        pool = isLast ? quaternaryAll : (quatHalving.length && draw() < 0.75 ? quatHalving : quaternaryAll);
      } else if (isLast) {
        pool = needNlNow && nonlinearAll.length
          ? (requireAllTernary ? baseAll.filter((m) => byMask.get(m).some((s) => s.nonlinear)) : nonlinearAll)
          : baseAll;
      } else if (needNlNow && nonlinearHalving.length && draw() < 0.78) {
        pool = nonlinearHalving;
      } else if (k === 3 && step === 0 && needNlNow && draw() < 0.5) {
        pool = requireAllTernary ? baseAll : nonlinearAll;
      } else {
        pool = halvingMasks.length ? halvingMasks : baseAll;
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
        } else if (nextCount === targetAfter || (nextCount >= 2 && nextCount <= targetAfter + 2 && step === 0)) {
          candidates.push(m);
        }
      }

      if (candidates.length === 0 && pool !== baseAll) {
        for (let i = 0; i < baseAll.length; i++) {
          const m = baseAll[i];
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
      const b = byMask.get(chosen);
      if (b.some((s) => s.nonlinear)) nlPlaced++;
      if (b.some((s) => s.arity >= 4)) quatPlaced++;
    }

    if (!ok) continue;

    const { statements, gotPrimary, gotPartner } = realizeStatementsForMasks(
      chosenMasks,
      byMask,
      {
        k,
        wantNl,
        wantTernary: requireAllTernary ? k : (strict ? minTernary : 0),
        wantQuat,
        primaryFamilies,
        partnerFamilies,
        preferCompact: attempt > 35,
      },
      draw
    );

    if (strict && attempt < 110 && primBase.length && !gotPrimary) continue;
    if (strict && attempt < 65 && partBase.length && k >= 3 && !gotPartner) continue;

    const shuffled = shuffle(statements, draw);
    if (!meetsTierCriteria(shuffled, tier, k, budget, strict, false)) continue;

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
  const halfPop = 1 << (k - 1);
  const maxAttempts = opts.maxAttempts || 220;
  const strict = opts.strict !== false;
  const primaryFamilies = opts.primaryFamilies || null;
  const partnerFamilies = opts.partnerFamilies || null;

  const { allMasks, nonlinearAll, ternaryAll, quaternaryAll, primaryMasks, partnerMasks } =
    buildMaskPools(byMask, primaryFamilies, partnerFamilies);
  const { minTernary, minQuat, minNl } = tierFloors(tier, k, true);
  const requireAllTernary = minTernary === k && k >= 3 && ternaryAll.length >= k;

  const baseAll = requireAllTernary ? ternaryAll : allMasks;
  const halvingMasks = baseAll.filter((m) => popcountBig(m) === halfPop);
  const nonlinearHalving = halvingMasks.filter((m) => byMask.get(m).some((s) => s.nonlinear));
  const quatHalving = quaternaryAll.filter((m) => popcountBig(m) === halfPop);
  const primBase = requireAllTernary
    ? primaryMasks.filter((m) => byMask.get(m).some((s) => s.arity >= 3))
    : primaryMasks;
  const partBase = requireAllTernary
    ? partnerMasks.filter((m) => byMask.get(m).some((s) => s.arity >= 3))
    : partnerMasks;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const core = [];
    const used = new Set();
    let rem = full;
    let ok = true;
    const wantNl = strict ? minNl : 0;
    const wantQuat = strict ? minQuat : 0;
    let nlPlaced = 0;
    let quatPlaced = 0;

    for (let step = 0; step < k - 1; step++) {
      const targetAfter = 1 << (k - 1 - step);
      const needNl = nlPlaced < wantNl;
      const needQuat = quatPlaced < wantQuat;

      let pool;
      if (step === 0 && primBase.length && draw() < 0.92) {
        pool = primBase;
      } else if (step === 1 && partBase.length && k >= 3 && draw() < 0.82) {
        pool = partBase;
      } else if (needQuat && (quatHalving.length || quaternaryAll.length)) {
        pool = quatHalving.length && draw() < 0.75 ? quatHalving : quaternaryAll;
      } else if (needNl && nonlinearHalving.length && draw() < 0.78) {
        pool = nonlinearHalving;
      } else {
        pool = halvingMasks.length ? halvingMasks : baseAll;
      }

      const candidates = [];
      for (let i = 0; i < pool.length; i++) {
        const m = pool[i];
        if (used.has(m)) continue;
        const nextCount = popcountBig(rem & m);
        if (nextCount === targetAfter || (k === 3 && step === 0 && nextCount >= 3 && nextCount <= 6)) {
          candidates.push(m);
        }
      }

      if (candidates.length === 0 && pool !== halvingMasks) {
        const fallbackPool = halvingMasks.length ? halvingMasks : baseAll;
        for (let i = 0; i < fallbackPool.length; i++) {
          const m = fallbackPool[i];
          if (used.has(m)) continue;
          const nextCount = popcountBig(rem & m);
          if (nextCount === targetAfter || (k === 3 && nextCount >= 1 && nextCount < popcountBig(rem))) {
            candidates.push(m);
          }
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
      const b = byMask.get(chosen);
      if (b.some((s) => s.nonlinear)) nlPlaced++;
      if (b.some((s) => s.arity >= 4)) quatPlaced++;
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
    const needClosingQuat = quatPlaced < wantQuat;
    const nlBase = requireAllTernary
      ? baseAll.filter((m) => byMask.get(m).some((s) => s.nonlinear))
      : nonlinearAll;
    const searchOrder = [];
    if (needClosingQuat && quaternaryAll.length) searchOrder.push(quaternaryAll);
    if (needClosingNl && nlBase.length) searchOrder.push(nlBase);
    searchOrder.push(baseAll);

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

    const { statements, gotPrimary, gotPartner } = realizeStatementsForMasks(
      chosenMasks,
      byMask,
      {
        k,
        wantNl,
        wantTernary: requireAllTernary ? k : (strict ? minTernary : 0),
        wantQuat,
        primaryFamilies,
        partnerFamilies,
        preferCompact: attempt > 35,
      },
      draw
    );

    if (strict && attempt < 100 && primBase.length && !gotPrimary) continue;
    if (strict && attempt < 55 && partBase.length && k >= 3 && !gotPartner) continue;

    const shuffled = shuffle(statements, draw);
    if (!meetsTierCriteria(shuffled, tier, k, budget, strict, true)) continue;

    const solved = solveLadderCell(patients, shuffled);
    if (solved.irreducibleClash) {
      return { statements: shuffled, solved };
    }
  }

  return null;
}

// Guaranteed zero-unary, connected-graph algebraic fallbacks for ANY K in {2..6}.
function pickShortestArity(bucket, minArity) {
  const filtered = minArity > 0 ? bucket.filter((s) => s.arity >= minArity) : bucket;
  const pool = filtered.length ? filtered : bucket;
  let best = pool[0];
  for (let i = 1; i < pool.length; i++) {
    if (pool[i].chars < best.chars) best = pool[i];
  }
  return best;
}

function fallbackConsistentCell(patients, byMask, tier, lexicon, draw) {
  const k = patients.length;
  const result = sampleMinimalConsistentCell(
    patients, byMask, tier, draw,
    { maxAttempts: 420, strict: false }
  );
  if (result) return result;

  const relAllowed = tier.allowedFamilies.filter((f) => f !== 'lab-unary');
  const fullCatalog = buildClinicalStatements(patients, relAllowed, lexicon);
  const fullByMask = indexByMask(fullCatalog);

  if (k === 3 && tier.minTernaryPlus >= 3) {
    // Compact 3-variable ternary algebraic fallback (unique balanced world [+1, +1, -1]).
    const m1 = computeMask(3, (v) => v[0] * v[1] * v[2] === -1); // odd parity (4 worlds)
    const m2 = computeMask(3, (v) => (v[0] + v[1] + v[2]) >= 1); // majority positive (4 worlds)
    const m3 = computeMask(3, (v) => (v[0] === 1 && v[1] === 1) ? v[2] === -1 : true); // conditional3
    if (fullByMask.has(m1) && fullByMask.has(m2) && fullByMask.has(m3)) {
      const stmts = [
        pickShortestArity(fullByMask.get(m1), 3),
        pickShortestArity(fullByMask.get(m2), 3),
        pickShortestArity(fullByMask.get(m3), 3),
      ];
      const solved = solveLadderCell(patients, stmts);
      if (solved.minimalConsistent && solved.uniqueWorldBalanced) {
        return { statements: stmts, solved };
      }
    }
  }

  const stmts = [];
  for (let i = 0; i < k - 1; i++) {
    const sign = i === k - 2 ? -1 : 1;
    const mi = computeMask(k, (v) => v[i] === sign * v[i + 1]);
    stmts.push(pickShortestArity(fullByMask.get(mi), 0));
  }
  const mBreak = computeMask(k, (v) => (v[0] === -1 ? v[k - 1] === -1 : true));
  stmts.push(pickShortestArity(fullByMask.get(mBreak), 0));
  const solved = solveLadderCell(patients, stmts);
  return { statements: stmts, solved };
}

function fallbackClashCell(patients, byMask, tier, lexicon, draw) {
  const k = patients.length;
  const result = sampleIrreducibleClashCell(
    patients, byMask, tier, draw,
    { maxAttempts: 420, strict: false }
  );
  if (result) return result;

  const relAllowed = tier.allowedFamilies.filter((f) => f !== 'lab-unary');
  const fullCatalog = buildClinicalStatements(patients, relAllowed, lexicon);
  const fullByMask = indexByMask(fullCatalog);

  if (k === 3 && tier.minTernaryPlus >= 3) {
    // Compact 3-variable ternary irreducible clash: majority+, parity+, and at-most-one+.
    const m1 = computeMask(3, (v) => (v[0] + v[1] + v[2]) >= 1); // 2 or 3 positive
    const m2 = computeMask(3, (v) => v[0] * v[1] * v[2] === -1); // 0 or 2 positive (so m1&m2 = exactly 2+)
    const m3 = computeMask(3, (v) => (v[0] === 1 ? 1 : 0) + (v[1] === 1 ? 1 : 0) + (v[2] === 1 ? 1 : 0) <= 1); // 0 or 1 positive
    if (fullByMask.has(m1) && fullByMask.has(m2) && fullByMask.has(m3)) {
      const stmts = [
        pickShortestArity(fullByMask.get(m1), 3),
        pickShortestArity(fullByMask.get(m2), 3),
        pickShortestArity(fullByMask.get(m3), 3),
      ];
      const solved = solveLadderCell(patients, stmts);
      if (solved.irreducibleClash) {
        return { statements: stmts, solved };
      }
    }
  }

  const stmts = [];
  for (let i = 0; i < k - 1; i++) {
    const mi = computeMask(k, (v) => v[i] === v[i + 1]);
    stmts.push(pickShortestArity(fullByMask.get(mi), 0));
  }
  const mLast = computeMask(k, (v) => v[k - 1] === -v[0]);
  stmts.push(pickShortestArity(fullByMask.get(mLast), 0));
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

// Order bijections phi: refIdx -> curIdx so reused decoy patient names shift to DIFFERENT
// logical slots whenever possible (exact Friend-or-Foe anti-surface-matching defense!).
function orderDecoyBijections(refPatients, curPatients, k, draw) {
  const all = getPermutations(k);
  const shifted = [];
  const rest = [];
  for (let p = 0; p < all.length; p++) {
    const phi = all[p];
    let allMoved = true;
    for (let i = 0; i < k; i++) {
      if (curPatients[phi[i]] === refPatients[i]) {
        allMoved = false;
        break;
      }
    }
    if (allMoved) shifted.push(phi);
    else rest.push(phi);
  }
  return [...shuffle(shifted, draw), ...shuffle(rest, draw)];
}

// Non-identity shuffle so matched trials never sit in identical line order 1->1, 2->2, ...
function nonIdentityShuffle(arr, draw) {
  const out = shuffle(arr, draw);
  if (out.length >= 2 && out.every((item, idx) => item === arr[idx])) {
    const tmp = out[0];
    out[0] = out[1];
    out[1] = tmp;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Synthesize Full Match & Adversarial Partial Match (both k-1 AND k-2!)
// ---------------------------------------------------------------------------

function synthesizeFullMatch(refTrial, tier, lexicon, primaryFamilies, partnerFamilies, draw) {
  const k = refTrial.nback.premiseCount;
  const budget = ladderBudgetForPremises(k);
  const curPatients = choosePatients(k, refTrial.nback.patients, Math.max(0.5, tier.decoyOverlapRate), draw);
  const catalog = buildClinicalStatements(curPatients, tier.allowedFamilies, lexicon);
  const byMask = indexByMask(catalog);
  const fallbackAllowed = tier.maxUnary > 0 ? ALL_OPERATOR_FAMILIES : ALL_RELATIONAL_FAMILIES;
  const fullCatalog = buildClinicalStatements(curPatients, fallbackAllowed, lexicon);
  const fullByMask = indexByMask(fullCatalog);

  const perms = orderDecoyBijections(refTrial.nback.patients, curPatients, k, draw);
  const baseLimit = Math.min(perms.length, 24);
  const totalTries = baseLimit * 2;
  const mustBeTernary = tier.minTernaryPlus >= k && k >= 3;
  const minRewriteGoal = Math.min(k, tier.minRewrittenOnMatch || 2);

  for (let p = 0; p < totalTries; p++) {
    const phi = perms[p % baseLimit];
    const rewritten = [];
    let allFound = true;
    let rewrittenCount = 0;
    const compactMode = p >= baseLimit;

    for (let i = 0; i < k; i++) {
      const refStmt = refTrial.nback.statements[i];
      const targetMask = permuteMask(refStmt.mask, phi, k);
      const rawBucket = compactMode
        ? (fullByMask.get(targetMask) || byMask.get(targetMask))
        : (byMask.get(targetMask) || fullByMask.get(targetMask));
      if (!rawBucket || rawBucket.length === 0) {
        allFound = false;
        break;
      }
      const bucket = mustBeTernary
        ? rawBucket.filter((s) => s.arity >= 3)
        : rawBucket;
      if (!bucket.length) {
        allFound = false;
        break;
      }
      const forceRewrite = !compactMode || p < baseLimit + Math.ceil(baseLimit / 2);
      const stmt = pickStatementForMask(
        bucket,
        {
          avoidFamily: forceRewrite ? refStmt.family : null,
          avoidTemplateId: forceRewrite ? refStmt.templateId : null,
          preferArity: mustBeTernary ? 3 : 0,
          primaryFamilies: compactMode ? null : primaryFamilies,
          partnerFamilies: compactMode ? null : partnerFamilies,
          preferCompact: compactMode,
        },
        draw
      );
      if (stmt.templateId !== refStmt.templateId || stmt.family !== refStmt.family) {
        rewrittenCount++;
      }
      rewritten.push(stmt);
    }

    if (!allFound) continue;
    const minReq = compactMode ? Math.max(1, minRewriteGoal - 1) : minRewriteGoal;
    if (rewrittenCount < minReq) continue;

    const shuffled = nonIdentityShuffle(rewritten, draw);
    const stats = statementStats(shuffled);
    if (stats.words > budget.maxWords || stats.chars > budget.maxChars) continue;
    if (shuffled.filter((s) => s.arity < 2).length > tier.maxUnary) continue;
    if (!isConnectedGraph(shuffled, k)) continue;
    if (mustBeTernary && shuffled.some((s) => s.arity < 3)) continue;

    const solved = solveLadderCell(curPatients, shuffled);
    if (!solved.certified) continue;

    const alignment = analyzeLadderAlignment(refTrial.nback.statements, shuffled, k);
    if (alignment.isFullMatch) {
      const decoyShifted = refTrial.nback.patients.every((name, idx) => curPatients[phi[idx]] !== name);
      return {
        patients: curPatients,
        statements: shuffled,
        solved,
        alignment,
        rewrittenCount,
        decoyShifted,
      };
    }
  }

  return null;
}

// Adversarial lure scoring: prefer replacement masks whose patient variables overlap
// the dropped reference statement (converse / polarity-flip / quantifier-shift lures!).
function pickAdversarialReplacementMask(cands, byMask, droppedMappedVars, preferArity, draw) {
  if (!cands.length) return null;
  const targetVarSet = new Set(droppedMappedVars || []);
  let best = [];
  let bestScore = -1;

  for (let i = 0; i < cands.length; i++) {
    const m = cands[i];
    const bucket = byMask.get(m);
    let score = 0;
    for (let j = 0; j < bucket.length; j++) {
      const s = bucket[j];
      const overlap = s.vars.filter((v) => targetVarSet.has(v)).length;
      const sc = overlap * 3 + (s.nonlinear ? 2 : 0) + (preferArity && s.arity >= preferArity ? 2 : 0);
      if (sc > score) score = sc;
    }
    if (score > bestScore) {
      bestScore = score;
      best = [m];
    } else if (score === bestScore) {
      best.push(m);
    }
  }
  return pick(best, draw);
}

function synthesizePartialMatch(refTrial, wantClash, tier, lexicon, primaryFamilies, partnerFamilies, draw) {
  const k = refTrial.nback.premiseCount;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const curPatients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
  const catalog = buildClinicalStatements(curPatients, tier.allowedFamilies, lexicon);
  const byMask = indexByMask(catalog);
  const { allMasks, ternaryAll } = buildMaskPools(byMask, primaryFamilies, partnerFamilies);
  const requireAllTernary = k >= 3 && tier.minTernaryPlus >= k && ternaryAll.length >= k;
  const candUniverse = requireAllTernary ? ternaryAll : allMasks;

  // Support BOTH k-1 (single-line near-miss) AND k-2 (two-line lure) for k >= 3!
  const keepCount = k === 2 ? 1 : (draw() < 0.58 ? k - 1 : Math.max(1, k - 2));
  const perms = orderDecoyBijections(refTrial.nback.patients, curPatients, k, draw);
  const { minNl, minTernary, minQuat } = tierFloors(tier, k, wantClash);

  for (let attempt = 0; attempt < 40; attempt++) {
    const phi = perms[attempt % perms.length];
    const shuffledIndices = shuffle(Array.from({ length: k }, (_, i) => i), draw);
    const refIndices = shuffledIndices.slice(0, keepCount);
    const droppedIndices = shuffledIndices.slice(keepCount);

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
      if (requireAllTernary && !bucket.some((s) => s.arity >= 3)) {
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
          preferArity: requireAllTernary ? 3 : 0,
          primaryFamilies,
          partnerFamilies,
          preferCompact: attempt > 18,
        },
        draw
      );
      keptStmts.push(stmt);
    }

    if (!ok || rem === 0n) continue;

    // Exclude ALL permuted masks from the dropped reference premises so replacements are genuine non-matches!
    const forbiddenRefMasks = new Set(
      droppedIndices.map((idx) => permuteMask(refTrial.nback.statements[idx].mask, phi, k))
    );
    const droppedVars0 = refTrial.nback.statements[droppedIndices[0]].vars.map((v) => phi[v]);

    const need = k - keepCount;
    let addedMasks = null;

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
        const cands = candUniverse.filter((m) => {
          if (usedMasks.has(m) || forbiddenRefMasks.has(m)) return false;
          if ((rem & m) !== 0n) return false;
          return withoutJ.every((sub) => (sub & m) !== 0n);
        });
        if (cands.length) {
          const mLast = pickAdversarialReplacementMask(cands, byMask, droppedVars0, minQuat ? 4 : minTernary ? 3 : 0, draw);
          addedMasks = [mLast];
        }
      } else {
        const balInRem = balancedWorlds(k).filter((w) => (rem >> BigInt(w)) & 1n);
        if (balInRem.length) {
          const wTarget = pick(balInRem, draw);
          const targetBit = 1n << BigInt(wTarget);
          const cands = candUniverse.filter(
            (m) => !usedMasks.has(m) && !forbiddenRefMasks.has(m) && (rem & m) === targetBit
          );
          if (cands.length) {
            const mLast = pickAdversarialReplacementMask(cands, byMask, droppedVars0, minQuat ? 4 : minTernary ? 3 : 0, draw);
            addedMasks = [mLast];
          }
        }
      }
    } else if (need === 2) {
      // Constructive 2-step completion for k-2 partial matches (e.g., 1/3, 2/4, 3/5, 4/6)!
      const remCount = popcountBig(rem);
      if (wantClash) {
        const step1Cands = candUniverse.filter((m) => {
          if (usedMasks.has(m) || forbiddenRefMasks.has(m)) return false;
          const nc = popcountBig(rem & m);
          return nc >= 1 && nc < remCount;
        });
        if (step1Cands.length) {
          const m1 = pickAdversarialReplacementMask(step1Cands, byMask, droppedVars0, minTernary ? 3 : 0, draw);
          const coreMasks = [...keptMasks, m1];
          const rem1 = rem & m1;
          const withoutJ = [];
          for (let drop = 0; drop < coreMasks.length; drop++) {
            let sub = full;
            for (let j = 0; j < coreMasks.length; j++) {
              if (j !== drop) sub &= coreMasks[j];
            }
            withoutJ.push(sub);
          }
          const step2Cands = candUniverse.filter((m) => {
            if (usedMasks.has(m) || m === m1 || forbiddenRefMasks.has(m)) return false;
            if ((rem1 & m) !== 0n) return false;
            return withoutJ.every((sub) => (sub & m) !== 0n);
          });
          if (step2Cands.length) {
            const droppedVars1 = refTrial.nback.statements[droppedIndices[1]].vars.map((v) => phi[v]);
            const m2 = pickAdversarialReplacementMask(step2Cands, byMask, droppedVars1, minQuat ? 4 : minTernary ? 3 : 0, draw);
            addedMasks = [m1, m2];
          }
        }
      } else {
        const balInRem = balancedWorlds(k).filter((w) => (rem >> BigInt(w)) & 1n);
        if (balInRem.length) {
          const wTarget = pick(balInRem, draw);
          const targetBit = 1n << BigInt(wTarget);
          const step1Cands = candUniverse.filter((m) => {
            if (usedMasks.has(m) || forbiddenRefMasks.has(m)) return false;
            if ((m & targetBit) === 0n) return false;
            const nc = popcountBig(rem & m);
            return nc >= 2 && nc < remCount;
          });
          if (step1Cands.length) {
            const m1 = pickAdversarialReplacementMask(step1Cands, byMask, droppedVars0, minTernary ? 3 : 0, draw);
            const rem1 = rem & m1;
            const step2Cands = candUniverse.filter(
              (m) => !usedMasks.has(m) && m !== m1 && !forbiddenRefMasks.has(m) && (rem1 & m) === targetBit
            );
            if (step2Cands.length) {
              const droppedVars1 = refTrial.nback.statements[droppedIndices[1]].vars.map((v) => phi[v]);
              const m2 = pickAdversarialReplacementMask(step2Cands, byMask, droppedVars1, minQuat ? 4 : minTernary ? 3 : 0, draw);
              addedMasks = [m1, m2];
            }
          }
        }
      }
    }

    if (!addedMasks) continue;

    const existingNl = keptStmts.filter((s) => s.nonlinear).length;
    const existingTern = keptStmts.filter((s) => s.arity >= 3).length;
    const existingQuat = keptStmts.filter((s) => s.arity >= 4).length;

    const { statements: addedStmts } = realizeStatementsForMasks(
      addedMasks,
      byMask,
      {
        k,
        wantNl: Math.max(0, minNl - existingNl),
        wantTernary: Math.max(0, minTernary - existingTern),
        wantQuat: Math.max(0, minQuat - existingQuat),
        primaryFamilies,
        partnerFamilies,
        preferCompact: attempt > 18,
      },
      draw
    );

    const candidate = shuffle([...keptStmts, ...addedStmts], draw);
    if (!meetsTierCriteria(candidate, tier, k, budget, attempt < 26, wantClash)) continue;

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
    this.fullMatches = 0;
    this.nonMatches = 0;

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
    const combineProb = Math.min(1, this.tier.combineRate + (this.premiseCount >= 4 ? 0.16 : 0));
    let partner = null;
    if (this.draw() < combineProb) {
      const diffFam = ALL_LADDER_TYPE_IDS.filter(
        (id) => LADDER_80_PROFILES[id].type.familyId !== primary.type.familyId
      );
      partner = LADDER_80_PROFILES[pick(diffFam, this.draw)];
    }

    const primaryFamilies = new Set(primary.families);
    const partnerFamilies = partner ? new Set(partner.families) : null;

    return { primary, partner, primaryFamilies, partnerFamilies };
  }

  _selectLexicon(primary, refTrial) {
    // On N >= 2 scored trials, enforce cross-domain clinical lexicon shift whenever
    // the primary type's default lexicon matches the N-back anchor trial!
    if (refTrial && this.nBack >= 2 && refTrial.nback.lexicon && primary.lexicon.id === refTrial.nback.lexicon.id) {
      const others = CLINICAL_LEXICONS.filter((l) => l.id !== refTrial.nback.lexicon.id);
      return pick(others, this.draw);
    }
    return primary.lexicon;
  }

  next() {
    const trialNumber = this.history.length + 1;
    const isEncoding = trialNumber <= this.nBack;
    const refTrial = isEncoding ? null : this.history[this.history.length - this.nBack];
    const refNumber = refTrial ? refTrial.nback.trialNumber : null;
    const k = this.premiseCount;
    const tier = this.tier;
    const draw = this.draw;

    const { primary, partner, primaryFamilies, partnerFamilies } = this._drawNextReasoningProfile();
    const lexicon = this._selectLexicon(primary, refTrial);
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
        ? (sampleIrreducibleClashCell(patients, byMask, tier, draw, { primaryFamilies, partnerFamilies }) ||
           fallbackClashCell(patients, byMask, tier, lexicon, draw))
        : (sampleMinimalConsistentCell(patients, byMask, tier, draw, { primaryFamilies, partnerFamilies }) ||
           fallbackConsistentCell(patients, byMask, tier, lexicon, draw));

      built = {
        patients,
        statements: sampled.statements,
        solved: sampled.solved,
        alignment: null,
        rewrittenCount: 0,
        decoyShifted: false,
      };
    } else {
      // Friend-or-Foe calibrated full-match targeting (~36–38% full match, preventing "No" bias)
      const scoredSoFar = this.fullMatches + this.nonMatches;
      const matchRatio = scoredSoFar ? this.fullMatches / scoredSoFar : 0.36;
      const wantFullMatch = this.recentFullMatches < 2 && (matchRatio < 0.36 ? draw() < 0.56 : draw() < 0.24);
      if (wantFullMatch) {
        built = synthesizeFullMatch(refTrial, tier, lexicon, primaryFamilies, partnerFamilies, draw);
      }

      if (!built) {
        const wantClash = draw() < effectiveClashRate;
        const wantZeroLure = draw() < 0.16;
        if (!wantZeroLure && draw() < 0.72) {
          built = synthesizePartialMatch(refTrial, wantClash, tier, lexicon, primaryFamilies, partnerFamilies, draw);
        }

        if (!built) {
          for (let tries = 0; tries < 8 && !built; tries++) {
            const patients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
            const catalog = buildClinicalStatements(patients, tier.allowedFamilies, lexicon);
            const byMask = indexByMask(catalog);
            const sampled = wantClash
              ? (sampleIrreducibleClashCell(patients, byMask, tier, draw, { primaryFamilies, partnerFamilies }) ||
                 fallbackClashCell(patients, byMask, tier, lexicon, draw))
              : (sampleMinimalConsistentCell(patients, byMask, tier, draw, { primaryFamilies, partnerFamilies }) ||
                 fallbackConsistentCell(patients, byMask, tier, lexicon, draw));
            const alignment = analyzeLadderAlignment(refTrial.nback.statements, sampled.statements, k);
            const okLure =
              tries === 7 ||
              (wantZeroLure
                ? (alignment.matchedCount === 0 || (tries >= 4 && !alignment.isFullMatch))
                : !alignment.isFullMatch);
            if (okLure) {
              built = {
                patients,
                statements: sampled.statements,
                solved: sampled.solved,
                alignment,
                rewrittenCount: 0,
                decoyShifted: false,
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
      if (isFullMatch) this.fullMatches++;
      else this.nonMatches++;
    }

    const stats = statementStats(built.statements);
    const glossary = extractClinicalGlossary(built.statements);
    const unaryCount = built.statements.filter((s) => s.arity < 2).length;
    const ternaryPlusCount = built.statements.filter((s) => s.arity >= 3).length;
    const quaternaryCount = built.statements.filter((s) => s.arity >= 4).length;
    const arityAvg = built.statements.reduce((sum, s) => sum + s.arity, 0) / built.statements.length;
    const connectedGraph = isConnectedGraph(built.statements, k);
    const primaryRealized = built.statements.some((s) => primaryFamilies.has(s.family));
    const partnerRealized = partnerFamilies ? built.statements.some((s) => partnerFamilies.has(s.family)) : false;
    const crossLexiconTransfer = Boolean(refTrial && refTrial.nback.lexicon && refTrial.nback.lexicon.id !== lexicon.id);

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
        ternaryPlusCount,
        quaternaryCount,
        arityAvg,
        connectedGraph,
        primaryRealized,
        partnerRealized,
        crossLexiconTransfer,
        rewrittenCount: built.rewrittenCount || 0,
        decoyShifted: Boolean(built.decoyShifted),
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

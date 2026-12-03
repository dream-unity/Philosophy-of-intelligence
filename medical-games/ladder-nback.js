// Climb the Ladder — Maximal-Relational Ontological Worlds Clinical N-Back Engine.
// Unifies Friend or Foe's solver-certified semantic N-back technique (with customizable
// premises per trial K in [2..6] and N-back levels N in [1..6]) with:
//   - All 80 reasoning types (individually mapped across arity 2..6 + cross-family combos)
//   - 33 high-fluid-intelligence relational operator families spanning arity 2..6
//     (including 3rd-order Smullyan reflexive traps, self-referential 2-var epistemic traps,
//     defeasible exceptions, unique-cause differential abduction, nonlinear mutual exclusion,
//     majority thresholds, necessary-condition chains, 4-var causal biconditionals & analogies,
//     systems couplings, 4/5/6-var global parity, and 4/5/6-var second-order mentalizing)
//   - 100% connected variable graphs across all K patients (zero disconnected sub-puzzles)
//   - 0 unary shortcuts across ALL N=1..6 x K=2..6 configurations
//   - Monotonic ternary/quaternary/quinary/senary & nonlinear scaling (100% arity >= 3 on 6-back K >= 3)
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

export const MIN_PREMISES = 1;
export const MAX_PREMISES = 6;
export const DEFAULT_PREMISES = 3;

export const MIN_TIMER_SEC = 3;
export const MAX_TIMER_SEC = 120;
export const DEFAULT_TIMER_SEC = 12;
export const LADDER_TIMER_PRESETS = Object.freeze([0, 5, 8, 12, 15, 20, 30]);

export function clampLadderTimerSec(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return DEFAULT_TIMER_SEC;
  const rounded = Math.round(num);
  if (rounded <= 0) return 0; // 0 = No timer (untimed)
  return Math.max(MIN_TIMER_SEC, Math.min(MAX_TIMER_SEC, rounded));
}

export const LADDER_ROSTER = PATIENTS.map((p) => p.name);

export const NONLINEAR_FAMILIES = new Set([
  'conjunction2',
  'conditional2',
  'disjunction2',
  'exception2',
  'epistemic-self2',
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
  'causal-bicond4',
  'exactly-one4',
  'majority4',
  'nested-epistemic4',
  'majority5',
  'coupling5',
  'causal-bicond5',
  'nested-epistemic5',
  'coupling6',
  'causal-bicond6',
  'nested-epistemic6',
  'epistemic-clash2',
  'lab-clash2',
  'epistemic-clash3',
  'cycle-clash3',
  'parity-clash3',
  'epistemic-clash4',
  'cycle-clash4',
  'parity-clash4',
  'epistemic-clash5',
  'cycle-clash5',
  'parity-clash5',
]);

export const ALL_OPERATOR_FAMILIES = Object.freeze([
  'lab-unary',
  'smullyan-reflexive',
  'lab-rel',
  'smullyan',
  'exclusive2',
  'conjunction2',
  'conditional2',
  'lab-cond',
  'disjunction2',
  'exception2',
  'epistemic-self2',
  'nested3',
  'analogy',
  'epistemic-parity',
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
  'causal-bicond4',
  'exactly-one4',
  'majority4',
  'parity4',
  'nested-epistemic4',
  'majority5',
  'parity5',
  'coupling5',
  'causal-bicond5',
  'nested-epistemic5',
  'parity6',
  'coupling6',
  'causal-bicond6',
  'nested-epistemic6',
]);

// Number of active patient variables for a given (premiseCount, nBack) configuration.
// For K >= 2, each premise introduces a coupled variable (V = K).
// For K === 1 (single-premise mode), relational arity scales monotonically with N-back
// difficulty (2 -> 3 -> 4 -> 5 patients) so even 1-premise trials maximally stress
// fluid relational reasoning with zero unary shortcuts.
export function ladderVarCountForPremises(premiseCount, nBack = DEFAULT_NBACK) {
  const k = clampPremises(premiseCount);
  if (k >= 2) return k;
  const n = clampNBack(nBack);
  if (n <= 1) return 2;
  if (n <= 3) return 3;
  if (n <= 5) return 4;
  return 5;
}

// Decision rows per scored trial:
//   - K === 1: 2 non-redundant calls (Line 1 Match/No + Logic Valid/Clash; All 1 === Line 1)
//   - K >= 2:  K + 2 calls (Line 1..K + Logic Valid/Clash + All K Match/No)
export function ladderCallCountForPremises(premiseCount) {
  const k = clampPremises(premiseCount);
  return k === 1 ? 2 : k + 2;
}

// Word & character ceilings matching Friend or Foe's exact K=3 budget (25w / 129c),
// scaled cleanly for customizable K in [1..6].
export function ladderBudgetForPremises(premiseCount) {
  const k = clampPremises(premiseCount);
  if (k === 1) return { maxWords: 16, maxChars: 86 };
  if (k === 3) return { maxWords: 25, maxChars: 129 };
  const wordBonus = k === 6 ? 5 : k === 5 ? 4 : 1;
  const charBonus = k === 6 ? 32 : k === 5 ? 24 : 8;
  return {
    maxWords: Math.round((25 * k) / 3) + wordBonus,
    maxChars: Math.round((129 * k) / 3) + charBonus,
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
    minQuinary: 0,
    minSenary: 0,
    minDistinctFamilies: 2,
    minRewrittenOnMatch: 2,
    combineRate: 0.25,
    decoyOverlapRate: 0.44,
    rewriteRate: 0.78,
    clashRate: 0.30,
    allowedFamilies: [
      'smullyan-reflexive', 'lab-rel', 'smullyan', 'exclusive2', 'conjunction2',
      'conditional2', 'lab-cond', 'disjunction2', 'exception2', 'epistemic-self2',
      'nested3', 'analogy', 'epistemic-parity', 'conditional3', 'majority3',
      'exactly-one3', 'at-most-one3', 'exception3', 'causal-bicond3',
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
    minQuinary: 0,
    minSenary: 0,
    minDistinctFamilies: 2,
    minRewrittenOnMatch: 2,
    combineRate: 0.52,
    decoyOverlapRate: 0.62,
    rewriteRate: 0.84,
    clashRate: 0.35,
    allowedFamilies: [
      'smullyan-reflexive', 'lab-rel', 'smullyan', 'exclusive2', 'conjunction2',
      'conditional2', 'lab-cond', 'disjunction2', 'exception2', 'epistemic-self2',
      'nested3', 'analogy', 'epistemic-parity', 'conditional3', 'nested-cond3',
      'epistemic-nonlinear', 'majority3', 'exactly-one3', 'at-most-one3', 'exception3',
      'causal-bicond3', 'analogy4', 'causal-bicond4', 'exactly-one4', 'majority4',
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
    minQuinary: 0,
    minSenary: 0,
    minDistinctFamilies: 3,
    minRewrittenOnMatch: 2,
    combineRate: 0.72,
    decoyOverlapRate: 0.76,
    rewriteRate: 0.90,
    clashRate: 0.38,
    allowedFamilies: ALL_RELATIONAL_FAMILIES,
  },
  4: {
    nBack: 4,
    label: '4-back',
    hint: 'Compare 4 steps back · high-arity 3-, 4- & 5-patient relational coupling',
    maxUnary: 0,
    minNonlinear: 2,
    minTernaryPlus: 2,
    minQuaternary: 1,
    minQuinary: 1,
    minSenary: 0,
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
    minQuinary: 1,
    minSenary: 1,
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
    hint: 'Compare 6 steps back · 100% ternary-to-senary fluid ceiling',
    maxUnary: 0,
    minNonlinear: 3,
    minTernaryPlus: 6, // clamped to k when k >= 3 => 100% arity >= 3!
    minQuaternary: 2,
    minQuinary: 1,
    minSenary: 1,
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

function popcount32(x) {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

export function popcountBig(mask) {
  if (mask === 0n) return 0;
  if (mask <= 0xffffffffn) return popcount32(Number(mask));
  if (mask <= 0xffffffffffffffffn) {
    return popcount32(Number(mask & 0xffffffffn)) + popcount32(Number(mask >> 32n));
  }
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

const PERM_WORLD_MAPS_CACHE = new Map();

function getPermWorldMaps(k) {
  if (PERM_WORLD_MAPS_CACHE.has(k)) return PERM_WORLD_MAPS_CACHE.get(k);
  const perms = getPermutations(k);
  const total = 1 << k;
  const maps = new Array(perms.length);
  for (let p = 0; p < perms.length; p++) {
    const phi = perms[p];
    const wMap = new Uint8Array(total);
    for (let wCur = 0; wCur < total; wCur++) {
      let wRef = 0;
      for (let i = 0; i < k; i++) {
        if ((wCur >> phi[i]) & 1) wRef |= (1 << i);
      }
      wMap[wCur] = wRef;
    }
    maps[p] = wMap;
  }
  PERM_WORLD_MAPS_CACHE.set(k, maps);
  return maps;
}

export function permuteMask(refMask, phi, k) {
  const total = 1 << k;
  const rLo = Number(refMask & 0xffffffffn) >>> 0;
  const rHi = total > 32 ? (Number((refMask >> 32n) & 0xffffffffn) >>> 0) : 0;
  let outLo = 0;
  let outHi = 0;
  const loLim = Math.min(total, 32);
  for (let wCur = 0; wCur < loLim; wCur++) {
    let wRef = 0;
    for (let i = 0; i < k; i++) {
      if ((wCur >> phi[i]) & 1) wRef |= (1 << i);
    }
    const bit = wRef < 32 ? ((rLo >>> wRef) & 1) : ((rHi >>> (wRef - 32)) & 1);
    if (bit) outLo |= (1 << wCur);
  }
  for (let wCur = 32; wCur < total; wCur++) {
    let wRef = 0;
    for (let i = 0; i < k; i++) {
      if ((wCur >> phi[i]) & 1) wRef |= (1 << i);
    }
    const bit = wRef < 32 ? ((rLo >>> wRef) & 1) : ((rHi >>> (wRef - 32)) & 1);
    if (bit) outHi |= (1 << (wCur - 32));
  }
  if (total <= 32) return BigInt(outLo >>> 0);
  return (BigInt(outHi >>> 0) << 32n) | BigInt(outLo >>> 0);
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
    neg1Is: n1.key === 'Tamponade' ? 'is in Tamponade' : n1.phrase,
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

      // Third-order Friend-or-Foe reflexive Smullyan traps with phrasing twins
      if (!allow || allow.has('smullyan-reflexive')) {
        add('smullyan-reflexive', (p) => `${p[a]} says ${p[b]} opposes ${p[a]}'s opposite.`, (v) => (v[a] === 1) === (v[b] === v[a]), [a, b], 'opp-opp');
        add('smullyan-reflexive', (p) => `${p[a]} claims ${p[b]} differs from ${p[a]}'s opposite.`, (v) => (v[a] === 1) === (v[b] === v[a]), [a, b], 'diff-opp');
        add('smullyan-reflexive', (p) => `${p[a]} says ${p[b]} matches ${p[a]}'s opposite.`, (v) => (v[a] === 1) === (v[b] === -v[a]), [a, b], 'match-opp');
        add('smullyan-reflexive', (p) => `${p[a]} claims ${p[b]} mirrors ${p[a]}'s opposite.`, (v) => (v[a] === 1) === (v[b] === -v[a]), [a, b], 'mir-opp');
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

      // 2-patient nonlinear conjunction / De Morgan NOR (arity 2, popcount 1/4 — unlocks 100% nonlinear K=2 clashes!)
      if (!allow || allow.has('conjunction2')) {
        if (a < b) {
          add('conjunction2', (p, l) => `Lab: both ${p[a]} and ${p[b]} ${l.pos1Pl}.`, (v) => v[a] === 1 && v[b] === 1, [a, b], 'both-p');
          add('conjunction2', (p, l) => `Neither ${p[a]} nor ${p[b]} ${l.neg1Is}.`, (v) => v[a] === 1 && v[b] === 1, [a, b], 'neither-n');
          add('conjunction2', (p, l) => `Lab: both ${p[a]} and ${p[b]} ${l.neg1Pl}.`, (v) => v[a] === -1 && v[b] === -1, [a, b], 'both-n');
          add('conjunction2', (p, l) => `Neither ${p[a]} nor ${p[b]} ${l.pos1P}.`, (v) => v[a] === -1 && v[b] === -1, [a, b], 'neither-p');
        }
        add('conjunction2', (p, l) => `${p[a]} ${l.pos1P}, yet ${p[b]} ${l.neg1Is}.`, (v) => v[a] === 1 && v[b] === -1, [a, b], 'p-yet-n');
        add('conjunction2', (p, l) => `Lab: ${p[a]} ${l.pos1P} and ${p[b]} errs.`, (v) => v[a] === 1 && v[b] === -1, [a, b], 'p-and-err');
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

      // Defeasible 2-patient exception (arity 2, nonlinear 3/4 mask — covers all 4 nonlinear 2-var masks!)
      if (!allow || allow.has('exception2')) {
        add('exception2', (p, l) => `${p[a]} ${l.pos1P} unless ${p[b]} ${l.neg1P}.`, (v) => (v[b] === -1 ? true : v[a] === 1), [a, b], 'p-unless-n');
        add('exception2', (p, l) => `${p[a]} ${l.neg1P} unless ${p[b]} ${l.pos1P}.`, (v) => (v[b] === 1 ? true : v[a] === -1), [a, b], 'n-unless-p');
        add('exception2', (p, l) => `${p[a]} ${l.neg1P} unless ${p[b]} ${l.neg2P}.`, (v) => (v[b] === -1 ? true : v[a] === -1), [a, b], 'n-unless-n');
        add('exception2', (p, l) => `${p[a]} ${l.pos2P} unless ${p[b]} ${l.pos1P}.`, (v) => (v[b] === 1 ? true : v[a] === 1), [a, b], 'p-unless-p');
      }

      // Self-referential 2-patient nonlinear epistemic trap (arity 2, nonlinear 3/4 mask!)
      if (!allow || allow.has('epistemic-self2')) {
        add('epistemic-self2', (p, l) => `${p[a]} says ${p[a]} or ${p[b]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[a] === 1 || v[b] === 1), [a, b], 'self-or-p');
        add('epistemic-self2', (p, l) => `${p[a]} says both ${p[a]} and ${p[b]} ${l.pos1Pl}.`, (v) => (v[a] === 1) === (v[a] === 1 && v[b] === 1), [a, b], 'self-and-p');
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
            add('smullyan-reflexive', (p, l) => `${p[a]} says ${p[b]} opposes ${p[a]}'s opposite iff ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === ((v[b] === v[a]) === (v[c] === 1)), [a, b, c], 'opp-iff-p');
            add('smullyan-reflexive', (p, l) => `${p[a]} claims ${p[b]} mirrors ${p[a]}'s opposite iff ${p[c]} ${l.neg1P}.`, (v) => (v[a] === 1) === ((v[b] === -v[a]) === (v[c] === -1)), [a, b, c], 'mir-iff-n');
            add('smullyan-reflexive', (p, l) => `${p[a]} says ${p[b]} matches ${p[a]}'s opposite iff ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === ((v[b] === -v[a]) === (v[c] === 1)), [a, b, c], 'mat-iff-p');
            add('smullyan-reflexive', (p, l) => `${p[a]} claims ${p[b]} opposes ${p[a]}'s opposite iff ${p[c]} ${l.neg1P}.`, (v) => (v[a] === 1) === ((v[b] === v[a]) === (v[c] === -1)), [a, b, c], 'opp-iff-n');
          }

          if (!allow || allow.has('nested3')) {
            if (b < c) {
              add('nested3', (p) => `${p[a]} says ${p[b]} matches ${p[c]}.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c], 'match');
              add('nested3', (p) => `${p[a]} claims ${p[b]} mirrors ${p[c]}.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c], 'mir');
              add('nested3', (p) => `${p[a]} says ${p[b]} opposes ${p[c]}.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c], 'opp');
              add('nested3', (p) => `${p[a]} claims ${p[b]} differs from ${p[c]}.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c], 'diff');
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
            add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[c]} ${l.pos2P} if ${p[b]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === 1 : true), [a, b, c], 'post-p-p');
            add('epistemic-nonlinear', (p, l) => `${p[a]} says: if ${p[b]} ${l.neg1P}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === -1 ? v[c] === 1 : true), [a, b, c], 'if-n-p');
            add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[c]} ${l.neg1P} if ${p[b]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === -1 : true), [a, b, c], 'post-p-n');
            add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[c]} ${l.pos1P} if ${p[b]} ${l.neg1P}.`, (v) => (v[a] === 1) === (v[b] === -1 ? v[c] === 1 : true), [a, b, c], 'post-n-p');
            if (b < c) {
              add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[b]} or ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === 1 || v[c] === 1), [a, b, c], 'or-p');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says not both ${p[b]} and ${p[c]} ${l.neg1Pl}.`, (v) => (v[a] === 1) === (v[b] === 1 || v[c] === 1), [a, b, c], 'nand-n');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says ${p[b]} or ${p[c]} ${l.neg1P}.`, (v) => (v[a] === 1) === (v[b] === -1 || v[c] === -1), [a, b, c], 'or-n');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says not both ${p[b]} and ${p[c]} ${l.pos1Pl}.`, (v) => (v[a] === 1) === (v[b] === -1 || v[c] === -1), [a, b, c], 'nand-p');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says both ${p[b]} and ${p[c]} ${l.pos1Pl}.`, (v) => (v[a] === 1) === (v[b] === 1 && v[c] === 1), [a, b, c], 'and-p');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says neither ${p[b]} nor ${p[c]} ${l.neg1P}.`, (v) => (v[a] === 1) === (v[b] === 1 && v[c] === 1), [a, b, c], 'nor-n');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says both ${p[b]} and ${p[c]} ${l.neg1Pl}.`, (v) => (v[a] === 1) === (v[b] === -1 && v[c] === -1), [a, b, c], 'and-n');
              add('epistemic-nonlinear', (p, l) => `${p[a]} says neither ${p[b]} nor ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1) === (v[b] === -1 && v[c] === -1), [a, b, c], 'nor-p');
            }
          }

          // Majority threshold (3-var nonlinear & halving — with cross-template twins!)
          if ((!allow || allow.has('majority3')) && a < b && b < c) {
            add('majority3', (p, l) => `Most of ${p[a]}, ${p[b]}, ${p[c]} ${l.pos1Pl}.`, (v) => (v[a] + v[b] + v[c]) > 0, [a, b, c], 'most-p');
            add('majority3', (p, l) => `2+ of ${p[a]}, ${p[b]}, ${p[c]} ${l.pos1Pl}.`, (v) => (v[a] + v[b] + v[c]) > 0, [a, b, c], '2p-p');
            add('majority3', (p, l) => `Most of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1Pl}.`, (v) => (v[a] + v[b] + v[c]) < 0, [a, b, c], 'most-n');
            add('majority3', (p, l) => `2+ of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1Pl}.`, (v) => (v[a] + v[b] + v[c]) < 0, [a, b, c], '2p-n');
          }

          // Unique-cause differential abduction (3-var nonlinear 3/8 mask — with exact complement twins!)
          if ((!allow || allow.has('exactly-one3')) && a < b && b < c) {
            add('exactly-one3', (p, l) => `Only one of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1P}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) === 1, [a, b, c], 'one-n');
            add('exactly-one3', (p, l) => `2 of ${p[a]}, ${p[b]}, ${p[c]} ${l.pos1Pl}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) === 2, [a, b, c], 'two-p');
            add('exactly-one3', (p, l) => `Only one of ${p[a]}, ${p[b]}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) === 1, [a, b, c], 'one-p');
            add('exactly-one3', (p, l) => `2 of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1Pl}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) === 2, [a, b, c], 'two-n');
          }

          // Mutual exclusion triage (3-var nonlinear 4/8 halving — non-affine!)
          if ((!allow || allow.has('at-most-one3')) && a < b && b < c) {
            add('at-most-one3', (p, l) => `At most one of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1P}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) <= 1, [a, b, c], 'le1-n');
            add('at-most-one3', (p, l) => `At most one of ${p[a]}, ${p[b]}, ${p[c]} ${l.pos1P}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) <= 1, [a, b, c], 'le1-p');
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
          add('analogy4', (p) => `As ${p[a]} is to ${p[b]}, ${p[c]} is to ${p[d]}.`, (v) => (v[a] * v[b]) === (v[c] * v[d]), [a, b, c, d], 'as-eq');
          add('analogy4', (p) => `${p[a]} matches ${p[b]} iff ${p[c]} matches ${p[d]}.`, (v) => (v[a] * v[b]) === (v[c] * v[d]), [a, b, c, d], 'iff-mm');
          add('analogy4', (p) => `${p[a]} to ${p[b]} opposes ${p[c]} to ${p[d]}.`, (v) => (v[a] * v[b]) === -(v[c] * v[d]), [a, b, c, d], 'to-opp');
          add('analogy4', (p) => `${p[a]} matches ${p[b]} iff ${p[c]} opposes ${p[d]}.`, (v) => (v[a] * v[b]) === -(v[c] * v[d]), [a, b, c, d], 'iff-mo');
        }

        if (!allow || allow.has('coupling4')) {
          add('coupling4', (p) => `If ${p[a]} matches ${p[b]}, ${p[c]} opposes ${p[d]}.`, (v) => (v[a] === v[b] ? v[c] === -v[d] : true), [a, b, c, d], 'm-o');
          add('coupling4', (p) => `${p[a]} matches ${p[b]} only if ${p[c]} opposes ${p[d]}.`, (v) => (v[a] === v[b] ? v[c] === -v[d] : true), [a, b, c, d], 'oi-m-o');
          add('coupling4', (p) => `${p[a]} opposes ${p[b]} unless ${p[c]} opposes ${p[d]}.`, (v) => (v[c] === -v[d] ? true : v[a] === -v[b]), [a, b, c, d], 'u-o-o');
          add('coupling4', (p) => `If ${p[a]} opposes ${p[b]}, ${p[c]} matches ${p[d]}.`, (v) => (v[a] === -v[b] ? v[c] === v[d] : true), [a, b, c, d], 'o-m');
          add('coupling4', (p) => `${p[a]} opposes ${p[b]} only if ${p[c]} matches ${p[d]}.`, (v) => (v[a] === -v[b] ? v[c] === v[d] : true), [a, b, c, d], 'oi-o-m');
          add('coupling4', (p) => `${p[a]} matches ${p[b]} unless ${p[c]} matches ${p[d]}.`, (v) => (v[c] === v[d] ? true : v[a] === v[b]), [a, b, c, d], 'u-m-m');
          add('coupling4', (p) => `If ${p[a]} matches ${p[b]}, ${p[c]} matches ${p[d]}.`, (v) => (v[a] === v[b] ? v[c] === v[d] : true), [a, b, c, d], 'm-m');
          add('coupling4', (p) => `${p[a]} matches ${p[b]} only if ${p[c]} matches ${p[d]}.`, (v) => (v[a] === v[b] ? v[c] === v[d] : true), [a, b, c, d], 'oi-m-m');
          add('coupling4', (p) => `If ${p[a]} opposes ${p[b]}, ${p[c]} opposes ${p[d]}.`, (v) => (v[a] === -v[b] ? v[c] === -v[d] : true), [a, b, c, d], 'o-o');
          add('coupling4', (p) => `${p[a]} opposes ${p[b]} only if ${p[c]} opposes ${p[d]}.`, (v) => (v[a] === -v[b] ? v[c] === -v[d] : true), [a, b, c, d], 'oi-o-o');
        }

        // 4-patient causal biconditional (arity 4, STRICTLY NONLINEAR degree-3 & EXACTLY HALVING 8/16!)
        if (!allow || allow.has('causal-bicond4')) {
          add('causal-bicond4', (p, l) => `${p[a]} matches ${p[b]} iff ${p[c]} and ${p[d]} ${l.pos1Pl}.`, (v) => (v[a] === v[b]) === (v[c] === 1 && v[d] === 1), [a, b, c, d], 'm-and-p');
          add('causal-bicond4', (p, l) => `${p[a]} matches ${p[b]} iff ${p[c]} and ${p[d]} ${l.neg1Pl}.`, (v) => (v[a] === v[b]) === (v[c] === -1 && v[d] === -1), [a, b, c, d], 'm-and-n');
          add('causal-bicond4', (p, l) => `${p[a]} opposes ${p[b]} iff ${p[c]} or ${p[d]} ${l.neg1P}.`, (v) => (v[a] === -v[b]) === (v[c] === -1 || v[d] === -1), [a, b, c, d], 'o-or-n');
          add('causal-bicond4', (p, l) => `${p[a]} opposes ${p[b]} iff ${p[c]} or ${p[d]} ${l.pos1P}.`, (v) => (v[a] === -v[b]) === (v[c] === 1 || v[d] === 1), [a, b, c, d], 'o-or-p');
        }
      }
    }

    // 4-patient parity, differential triage & majority threshold (arity 4)
    for (let a = 0; a < k; a++) {
      for (let b = a + 1; b < k; b++) {
        for (let c = b + 1; c < k; c++) {
          for (let d = c + 1; d < k; d++) {
            if (!allow || allow.has('parity4')) {
              add('parity4', (p, l) => `Even ${l.neg1}: ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}.`, (v) => (v[a] * v[b] * v[c] * v[d]) === 1, [a, b, c, d], 'even-n');
              add('parity4', (p, l) => `Even ${l.pos1}: ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}.`, (v) => (v[a] * v[b] * v[c] * v[d]) === 1, [a, b, c, d], 'even-p');
              add('parity4', (p, l) => `Odd ${l.neg1}: ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}.`, (v) => (v[a] * v[b] * v[c] * v[d]) === -1, [a, b, c, d], 'odd-n');
              add('parity4', (p, l) => `Odd ${l.pos1}: ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}.`, (v) => (v[a] * v[b] * v[c] * v[d]) === -1, [a, b, c, d], 'odd-p');
            }
            if (!allow || allow.has('exactly-one4')) {
              add('exactly-one4', (p, l) => `Only one of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.neg1P}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) + (v[d] === -1 ? 1 : 0) === 1, [a, b, c, d], 'one-n');
              add('exactly-one4', (p, l) => `3 of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.pos1Pl}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) + (v[d] === 1 ? 1 : 0) === 3, [a, b, c, d], 'three-p');
              add('exactly-one4', (p, l) => `Only one of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.pos1P}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) + (v[d] === 1 ? 1 : 0) === 1, [a, b, c, d], 'one-p');
              add('exactly-one4', (p, l) => `3 of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.neg1Pl}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) + (v[d] === -1 ? 1 : 0) === 3, [a, b, c, d], 'three-n');
            }
            if (!allow || allow.has('majority4')) {
              add('majority4', (p, l) => `At least 3 of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.pos1Pl}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) + (v[d] === 1 ? 1 : 0) >= 3, [a, b, c, d], 'ge3-p');
              add('majority4', (p, l) => `At least 3 of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.neg1Pl}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) + (v[d] === -1 ? 1 : 0) >= 3, [a, b, c, d], 'ge3-n');
              add('majority4', (p, l) => `3+ of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.pos1Pl}.`, (v) => (v[a] === 1 ? 1 : 0) + (v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) + (v[d] === 1 ? 1 : 0) >= 3, [a, b, c, d], '3p-p');
              add('majority4', (p, l) => `3+ of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]} ${l.neg1Pl}.`, (v) => (v[a] === -1 ? 1 : 0) + (v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) + (v[d] === -1 ? 1 : 0) >= 3, [a, b, c, d], '3p-n');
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
                [a, b, c, d],
                'match-unless-n'
              );
              add(
                'nested-epistemic4',
                (p, l) => `${p[a]} says: if ${p[d]} ${l.pos1P}, ${p[b]} matches ${p[c]}.`,
                (v) => (v[a] === 1) === (v[d] === 1 ? v[b] === v[c] : true),
                [a, b, c, d],
                'if-p-match'
              );
              add(
                'nested-epistemic4',
                (p, l) => `${p[a]} says ${p[b]} opposes ${p[c]} unless ${p[d]} ${l.pos1P}.`,
                (v) => (v[a] === 1) === (v[d] === 1 ? true : v[b] === -v[c]),
                [a, b, c, d],
                'opp-unless-p'
              );
              add(
                'nested-epistemic4',
                (p, l) => `${p[a]} says: if ${p[d]} ${l.neg1P}, ${p[b]} opposes ${p[c]}.`,
                (v) => (v[a] === 1) === (v[d] === -1 ? v[b] === -v[c] : true),
                [a, b, c, d],
                'if-n-opp'
              );
            }
          }
        }
      }
    }
  }

  // 5. Quinary relational families (arity 5 — active when K >= 5, ALL exact halving 16/32!)
  if (k >= 5) {
    for (let a = 0; a < k; a++) {
      for (let b = a + 1; b < k; b++) {
        for (let c = b + 1; c < k; c++) {
          for (let d = c + 1; d < k; d++) {
            for (let e = d + 1; e < k; e++) {
              if (!allow || allow.has('majority5')) {
                add('majority5', (p, l) => `Most of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]} ${l.pos1Pl}.`, (v) => (v[a] + v[b] + v[c] + v[d] + v[e]) > 0, [a, b, c, d, e], 'most-p');
                add('majority5', (p, l) => `Most of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]} ${l.neg1Pl}.`, (v) => (v[a] + v[b] + v[c] + v[d] + v[e]) < 0, [a, b, c, d, e], 'most-n');
                add('majority5', (p, l) => `3+ of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]} ${l.pos1Pl}.`, (v) => (v[a] + v[b] + v[c] + v[d] + v[e]) > 0, [a, b, c, d, e], '3p-p');
                add('majority5', (p, l) => `3+ of ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]} ${l.neg1Pl}.`, (v) => (v[a] + v[b] + v[c] + v[d] + v[e]) < 0, [a, b, c, d, e], '3p-n');
              }
              if (!allow || allow.has('parity5')) {
                add('parity5', (p, l) => `Even ${l.neg1}: ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}.`, (v) => (v[a] * v[b] * v[c] * v[d] * v[e]) === 1, [a, b, c, d, e], 'even-n');
                add('parity5', (p, l) => `Odd ${l.pos1}: ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}.`, (v) => (v[a] * v[b] * v[c] * v[d] * v[e]) === 1, [a, b, c, d, e], 'odd-p');
                add('parity5', (p, l) => `Odd ${l.neg1}: ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}.`, (v) => (v[a] * v[b] * v[c] * v[d] * v[e]) === -1, [a, b, c, d, e], 'odd-n');
                add('parity5', (p, l) => `Even ${l.pos1}: ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}.`, (v) => (v[a] * v[b] * v[c] * v[d] * v[e]) === -1, [a, b, c, d, e], 'even-p');
              }
            }
          }
        }
      }
    }

    // 5-patient second-order epistemic differential & threshold (arity 5, NONLINEAR & EXACTLY HALVING 16/32!)
    if (!allow || allow.has('nested-epistemic5')) {
      for (let a = 0; a < k; a++) {
        const rest = [];
        for (let r = 0; r < k; r++) if (r !== a) rest.push(r);
        for (let i1 = 0; i1 < rest.length; i1++) {
          for (let i2 = i1 + 1; i2 < rest.length; i2++) {
            for (let i3 = i2 + 1; i3 < rest.length; i3++) {
              for (let i4 = i3 + 1; i4 < rest.length; i4++) {
                const b = rest[i1];
                const c = rest[i2];
                const d = rest[i3];
                const e = rest[i4];
                add(
                  'nested-epistemic5',
                  (p, l) => `${p[a]} says only one of ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]} ${l.neg1P}.`,
                  (v) => (v[a] === 1) === (((v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) + (v[d] === -1 ? 1 : 0) + (v[e] === -1 ? 1 : 0)) === 1),
                  [a, b, c, d, e],
                  'one-n'
                );
                add(
                  'nested-epistemic5',
                  (p, l) => `${p[a]} says 3 of ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]} ${l.pos1Pl}.`,
                  (v) => (v[a] === 1) === (((v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) + (v[d] === 1 ? 1 : 0) + (v[e] === 1 ? 1 : 0)) === 3),
                  [a, b, c, d, e],
                  'three-p'
                );
                add(
                  'nested-epistemic5',
                  (p, l) => `${p[a]} says 3+ of ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]} ${l.pos1Pl}.`,
                  (v) => (v[a] === 1) === (((v[b] === 1 ? 1 : 0) + (v[c] === 1 ? 1 : 0) + (v[d] === 1 ? 1 : 0) + (v[e] === 1 ? 1 : 0)) >= 3),
                  [a, b, c, d, e],
                  'ge3-p'
                );
                add(
                  'nested-epistemic5',
                  (p, l) => `${p[a]} says at most 1 of ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]} ${l.neg1P}.`,
                  (v) => (v[a] === 1) === (((v[b] === -1 ? 1 : 0) + (v[c] === -1 ? 1 : 0) + (v[d] === -1 ? 1 : 0) + (v[e] === -1 ? 1 : 0)) <= 1),
                  [a, b, c, d, e],
                  'le1-n'
                );
              }
            }
          }
        }
      }
    }

    // 5-patient systems coupling (arity 5, NONLINEAR, exact halving 16/32, cross-template twins!)
    if (!allow || allow.has('coupling5')) {
      for (let a = 0; a < k; a++) {
        for (let b = a + 1; b < k; b++) {
          const rest = [];
          for (let r = 0; r < k; r++) if (r !== a && r !== b) rest.push(r);
          for (let i1 = 0; i1 < rest.length; i1++) {
            for (let i2 = i1 + 1; i2 < rest.length; i2++) {
              for (let i3 = i2 + 1; i3 < rest.length; i3++) {
                const c = rest[i1];
                const d = rest[i2];
                const e = rest[i3];
                add(
                  'coupling5',
                  (p, l) => `${p[a]} matches ${p[b]} iff most of ${p[c]}, ${p[d]}, ${p[e]} ${l.pos1Pl}.`,
                  (v) => (v[a] === v[b]) === ((v[c] + v[d] + v[e]) > 0),
                  [a, b, c, d, e],
                  'm-mp'
                );
                add(
                  'coupling5',
                  (p, l) => `${p[a]} opposes ${p[b]} iff most of ${p[c]}, ${p[d]}, ${p[e]} ${l.neg1Pl}.`,
                  (v) => (v[a] === -v[b]) === ((v[c] + v[d] + v[e]) < 0),
                  [a, b, c, d, e],
                  'o-mn'
                );
                add(
                  'coupling5',
                  (p, l) => `${p[a]} matches ${p[b]} iff most of ${p[c]}, ${p[d]}, ${p[e]} ${l.neg1Pl}.`,
                  (v) => (v[a] === v[b]) === ((v[c] + v[d] + v[e]) < 0),
                  [a, b, c, d, e],
                  'm-mn'
                );
                add(
                  'coupling5',
                  (p, l) => `${p[a]} opposes ${p[b]} iff most of ${p[c]}, ${p[d]}, ${p[e]} ${l.pos1Pl}.`,
                  (v) => (v[a] === -v[b]) === ((v[c] + v[d] + v[e]) > 0),
                  [a, b, c, d, e],
                  'o-mp'
                );
              }
            }
          }
        }
      }
    }

    // 5-patient causal biconditional (arity 5, NONLINEAR, exact halving 16/32, De Morgan twins!)
    if (!allow || allow.has('causal-bicond5')) {
      for (let a = 0; a < k; a++) {
        const rest = [];
        for (let r = 0; r < k; r++) if (r !== a) rest.push(r);
        for (let i1 = 0; i1 < rest.length; i1++) {
          for (let i2 = i1 + 1; i2 < rest.length; i2++) {
            for (let i3 = i2 + 1; i3 < rest.length; i3++) {
              for (let i4 = i3 + 1; i4 < rest.length; i4++) {
                const q = [rest[i1], rest[i2], rest[i3], rest[i4]];
                const pairings = [
                  [q[0], q[1], q[2], q[3]],
                  [q[0], q[2], q[1], q[3]],
                  [q[0], q[3], q[1], q[2]],
                ];
                for (const [b, c, d, e] of pairings) {
                  add(
                    'causal-bicond5',
                    (p, l) => `${p[a]} ${l.pos1P} iff ${p[b]} matches ${p[c]} and ${p[d]} matches ${p[e]}.`,
                    (v) => (v[a] === 1) === (v[b] === v[c] && v[d] === v[e]),
                    [a, b, c, d, e],
                    'p-mm'
                  );
                  add(
                    'causal-bicond5',
                    (p, l) => `${p[a]} ${l.neg1P} iff ${p[b]} opposes ${p[c]} or ${p[d]} opposes ${p[e]}.`,
                    (v) => (v[a] === -1) === (v[b] !== v[c] || v[d] !== v[e]),
                    [a, b, c, d, e],
                    'n-oo'
                  );
                  add(
                    'causal-bicond5',
                    (p, l) => `${p[a]} ${l.neg1P} iff ${p[b]} matches ${p[c]} and ${p[d]} matches ${p[e]}.`,
                    (v) => (v[a] === -1) === (v[b] === v[c] && v[d] === v[e]),
                    [a, b, c, d, e],
                    'n-mm'
                  );
                  add(
                    'causal-bicond5',
                    (p, l) => `${p[a]} ${l.pos1P} iff ${p[b]} opposes ${p[c]} or ${p[d]} opposes ${p[e]}.`,
                    (v) => (v[a] === 1) === (v[b] !== v[c] || v[d] !== v[e]),
                    [a, b, c, d, e],
                    'p-oo'
                  );
                }
              }
            }
          }
        }
      }
    }
  }

  // 6. Senary relational families (arity 6 — active when K === 6, ALL exact halving 32/64!)
  if (k === 6) {
    if (!allow || allow.has('parity6')) {
      add('parity6', (p, l) => `Even ${l.neg1}: ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]}, ${p[4]}, ${p[5]}.`, (v) => (v[0] * v[1] * v[2] * v[3] * v[4] * v[5]) === 1, [0, 1, 2, 3, 4, 5], 'even-n');
      add('parity6', (p, l) => `Even ${l.pos1}: ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]}, ${p[4]}, ${p[5]}.`, (v) => (v[0] * v[1] * v[2] * v[3] * v[4] * v[5]) === 1, [0, 1, 2, 3, 4, 5], 'even-p');
      add('parity6', (p, l) => `Odd ${l.neg1}: ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]}, ${p[4]}, ${p[5]}.`, (v) => (v[0] * v[1] * v[2] * v[3] * v[4] * v[5]) === -1, [0, 1, 2, 3, 4, 5], 'odd-n');
      add('parity6', (p, l) => `Odd ${l.pos1}: ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]}, ${p[4]}, ${p[5]}.`, (v) => (v[0] * v[1] * v[2] * v[3] * v[4] * v[5]) === -1, [0, 1, 2, 3, 4, 5], 'odd-p');
    }
    if (!allow || allow.has('nested-epistemic6')) {
      for (let a = 0; a < 6; a++) {
        const rest = [0, 1, 2, 3, 4, 5].filter((x) => x !== a);
        const [b, c, d, e, f] = rest;
        add(
          'nested-epistemic6',
          (p, l) => `${p[a]} says most of ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}, ${p[f]} ${l.pos1Pl}.`,
          (v) => (v[a] === 1) === ((v[b] + v[c] + v[d] + v[e] + v[f]) > 0),
          [a, b, c, d, e, f],
          'most-p'
        );
        add(
          'nested-epistemic6',
          (p, l) => `${p[a]} says 3+ of ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}, ${p[f]} ${l.pos1Pl}.`,
          (v) => (v[a] === 1) === ((v[b] + v[c] + v[d] + v[e] + v[f]) > 0),
          [a, b, c, d, e, f],
          '3p-p'
        );
        add(
          'nested-epistemic6',
          (p, l) => `${p[a]} says most of ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}, ${p[f]} ${l.neg1Pl}.`,
          (v) => (v[a] === 1) === ((v[b] + v[c] + v[d] + v[e] + v[f]) < 0),
          [a, b, c, d, e, f],
          'most-n'
        );
        add(
          'nested-epistemic6',
          (p, l) => `${p[a]} says 3+ of ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}, ${p[f]} ${l.neg1Pl}.`,
          (v) => (v[a] === 1) === ((v[b] + v[c] + v[d] + v[e] + v[f]) < 0),
          [a, b, c, d, e, f],
          '3p-n'
        );
      }
    }
    // 6-patient systems coupling (arity 6, NONLINEAR, exact halving 32/64, with twins!)
    if (!allow || allow.has('coupling6')) {
      for (let a = 0; a < 6; a++) {
        for (let b = a + 1; b < 6; b++) {
          const [c, d, e, f] = [0, 1, 2, 3, 4, 5].filter((x) => x !== a && x !== b);
          add(
            'coupling6',
            (p, l) => `${p[a]} matches ${p[b]} iff 3+ of ${p[c]}, ${p[d]}, ${p[e]}, ${p[f]} ${l.pos1Pl}.`,
            (v) => (v[a] === v[b]) === (((v[c] === 1 ? 1 : 0) + (v[d] === 1 ? 1 : 0) + (v[e] === 1 ? 1 : 0) + (v[f] === 1 ? 1 : 0)) >= 3),
            [a, b, c, d, e, f],
            'm-ge3p'
          );
          add(
            'coupling6',
            (p, l) => `${p[a]} opposes ${p[b]} iff 2+ of ${p[c]}, ${p[d]}, ${p[e]}, ${p[f]} ${l.neg1Pl}.`,
            (v) => (v[a] === -v[b]) === (((v[c] === -1 ? 1 : 0) + (v[d] === -1 ? 1 : 0) + (v[e] === -1 ? 1 : 0) + (v[f] === -1 ? 1 : 0)) >= 2),
            [a, b, c, d, e, f],
            'o-ge2n'
          );
          add(
            'coupling6',
            (p, l) => `${p[a]} matches ${p[b]} iff 3+ of ${p[c]}, ${p[d]}, ${p[e]}, ${p[f]} ${l.neg1Pl}.`,
            (v) => (v[a] === v[b]) === (((v[c] === -1 ? 1 : 0) + (v[d] === -1 ? 1 : 0) + (v[e] === -1 ? 1 : 0) + (v[f] === -1 ? 1 : 0)) >= 3),
            [a, b, c, d, e, f],
            'm-ge3n'
          );
          add(
            'coupling6',
            (p, l) => `${p[a]} opposes ${p[b]} iff 2+ of ${p[c]}, ${p[d]}, ${p[e]}, ${p[f]} ${l.pos1Pl}.`,
            (v) => (v[a] === -v[b]) === (((v[c] === 1 ? 1 : 0) + (v[d] === 1 ? 1 : 0) + (v[e] === 1 ? 1 : 0) + (v[f] === 1 ? 1 : 0)) >= 2),
            [a, b, c, d, e, f],
            'o-ge2p'
          );
        }
      }
    }
    // 6-patient causal biconditional (arity 6, NONLINEAR, exact halving 32/64, De Morgan twins!)
    if (!allow || allow.has('causal-bicond6')) {
      for (let a = 0; a < 6; a++) {
        const rest = [0, 1, 2, 3, 4, 5].filter((x) => x !== a);
        for (let i1 = 0; i1 < rest.length; i1++) {
          for (let i2 = i1 + 1; i2 < rest.length; i2++) {
            const b = rest[i1];
            const c = rest[i2];
            const [d, e, f] = rest.filter((x) => x !== b && x !== c);
            add(
              'causal-bicond6',
              (p, l) => `${p[a]} ${l.pos1P} iff ${p[b]} matches ${p[c]} and 2+ of ${p[d]}, ${p[e]}, ${p[f]} ${l.pos1Pl}.`,
              (v) => (v[a] === 1) === (v[b] === v[c] && (v[d] + v[e] + v[f]) > 0),
              [a, b, c, d, e, f],
              'p-m-mp'
            );
            add(
              'causal-bicond6',
              (p, l) => `${p[a]} ${l.neg1P} iff ${p[b]} opposes ${p[c]} or 2+ of ${p[d]}, ${p[e]}, ${p[f]} ${l.neg1Pl}.`,
              (v) => (v[a] === -1) === (v[b] !== v[c] || (v[d] + v[e] + v[f]) < 0),
              [a, b, c, d, e, f],
              'n-o-mn'
            );
            add(
              'causal-bicond6',
              (p, l) => `${p[a]} ${l.neg1P} iff ${p[b]} matches ${p[c]} and 2+ of ${p[d]}, ${p[e]}, ${p[f]} ${l.neg1Pl}.`,
              (v) => (v[a] === -1) === (v[b] === v[c] && (v[d] + v[e] + v[f]) < 0),
              [a, b, c, d, e, f],
              'n-m-mn'
            );
            add(
              'causal-bicond6',
              (p, l) => `${p[a]} ${l.pos1P} iff ${p[b]} opposes ${p[c]} or 2+ of ${p[d]}, ${p[e]}, ${p[f]} ${l.pos1Pl}.`,
              (v) => (v[a] === 1) === (v[b] !== v[c] || (v[d] + v[e] + v[f]) > 0),
              [a, b, c, d, e, f],
              'p-o-mp'
            );
          }
        }
      }
    }
  }

  BLUEPRINT_CACHE.set(key, templates);
  return templates;
}

const BLUEPRINT_INDEX_CACHE = new Map();

function materializeStatement(bp, patients, lex) {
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
}

function getBlueprintIndex(k, allowedFamilies = null) {
  const key = `${k}:${allowedFamilies ? allowedFamilies.slice().sort().join(',') : '*'}`;
  if (BLUEPRINT_INDEX_CACHE.has(key)) return BLUEPRINT_INDEX_CACHE.get(key);

  const blueprints = getStatementBlueprints(k, allowedFamilies);
  const byMask = new Map();
  const byFamilyMaskSets = new Map();
  for (let i = 0; i < blueprints.length; i++) {
    const bp = blueprints[i];
    let bucket = byMask.get(bp.mask);
    if (!bucket) {
      bucket = [];
      byMask.set(bp.mask, bucket);
    }
    bucket.push(bp);

    let fset = byFamilyMaskSets.get(bp.family);
    if (!fset) {
      fset = new Set();
      byFamilyMaskSets.set(bp.family, fset);
    }
    fset.add(bp.mask);
  }

  const byFamilyMasks = new Map();
  for (const [fam, set] of byFamilyMaskSets.entries()) {
    byFamilyMasks.set(fam, Array.from(set));
  }

  const halfPop = 1 << (k - 1);
  const allMasks = Array.from(byMask.keys());
  const nonlinearAll = [];
  const ternaryAll = [];
  const quaternaryAll = [];
  const quinaryAll = [];
  const senaryAll = [];
  const maskHasNl = new Set();
  const maskHasTern = new Set();
  const maskHasQuat = new Set();
  const maskHasQuin = new Set();
  const maskHasSen = new Set();

  for (let i = 0; i < allMasks.length; i++) {
    const m = allMasks[i];
    const bucket = byMask.get(m);
    let hasNl = false;
    let hasTern = false;
    let hasQuat = false;
    let hasQuin = false;
    let hasSen = false;
    for (let j = 0; j < bucket.length; j++) {
      const s = bucket[j];
      if (s.nonlinear) hasNl = true;
      if (s.arity >= 3) hasTern = true;
      if (s.arity >= 4) hasQuat = true;
      if (s.arity >= 5) hasQuin = true;
      if (s.arity >= 6) hasSen = true;
    }
    if (hasNl) { nonlinearAll.push(m); maskHasNl.add(m); }
    if (hasTern) { ternaryAll.push(m); maskHasTern.add(m); }
    if (hasQuat) { quaternaryAll.push(m); maskHasQuat.add(m); }
    if (hasQuin) { quinaryAll.push(m); maskHasQuin.add(m); }
    if (hasSen) { senaryAll.push(m); maskHasSen.add(m); }
  }

  const halvingAll = allMasks.filter((m) => popcountBig(m) === halfPop);
  const halvingTern = ternaryAll.filter((m) => popcountBig(m) === halfPop);
  const nonlinearHalvingAll = halvingAll.filter((m) => maskHasNl.has(m));
  const nonlinearHalvingTern = halvingTern.filter((m) => maskHasNl.has(m));
  const nonlinearTern = ternaryAll.filter((m) => maskHasNl.has(m));
  const quatHalving = quaternaryAll.filter((m) => popcountBig(m) === halfPop);
  const quinHalving = quinaryAll.filter((m) => popcountBig(m) === halfPop);

  const idx = {
    blueprints,
    byMask,
    byFamilyMasks,
    allMasks,
    nonlinearAll,
    nonlinearTern,
    ternaryAll,
    quaternaryAll,
    quinaryAll,
    senaryAll,
    halvingAll,
    halvingTern,
    nonlinearHalvingAll,
    nonlinearHalvingTern,
    quatHalving,
    quinHalving,
    maskHasNl,
    maskHasTern,
    maskHasQuat,
    maskHasQuin,
    maskHasSen,
  };
  BLUEPRINT_INDEX_CACHE.set(key, idx);
  return idx;
}

function getMasksForFamilies(bpIndex, families, requireTernary = false) {
  if (!families || !families.size) return [];
  const seen = new Set();
  const out = [];
  for (const fam of families) {
    const list = bpIndex.byFamilyMasks.get(fam);
    if (!list) continue;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (seen.has(m)) continue;
      if (requireTernary && !bpIndex.maskHasTern.has(m)) continue;
      seen.add(m);
      out.push(m);
    }
  }
  return out;
}

export function buildClinicalStatements(patients, allowedFamilies = null, lexicon = null) {
  const blueprints = getStatementBlueprints(patients.length, allowedFamilies);
  const lex = resolveLex(lexicon);
  return blueprints.map((bp) => materializeStatement(bp, patients, lex));
}

// ---------------------------------------------------------------------------
// Certified Single-Premise Relational & Smullyan Contradiction Blueprints (K=1)
// Every entry is exhaustively verified to have mask === 0n across all 2^V worlds
// and spans ALL V patients (arity === V, connected graph, zero unary shortcuts).
// ---------------------------------------------------------------------------

const SINGLE_CLASH_CACHE = new Map();

function getSinglePremiseClashBlueprints(vCount) {
  if (SINGLE_CLASH_CACHE.has(vCount)) return SINGLE_CLASH_CACHE.get(vCount);
  const out = [];
  const addClash = (family, render, predicate, vars, tag) => {
    const mask = computeMask(vCount, predicate);
    if (mask !== 0n) {
      throw new Error(`Single-premise clash blueprint ${family}:${tag} is not unsatisfiable (mask=${mask})`);
    }
    const uniqueVars = Array.from(new Set(vars)).sort((a, b) => a - b);
    out.push({
      templateId: `${family}:${tag}`,
      family,
      nonlinear: NONLINEAR_FAMILIES.has(family),
      arity: uniqueVars.length,
      render,
      mask,
      popcount: 0,
      vars: uniqueVars,
    });
  };

  if (vCount === 2) {
    for (const [a, b] of [[0, 1], [1, 0]]) {
      addClash(
        'epistemic-clash2',
        (p, l) => `${p[a]} says ${p[a]} opposes ${p[b]} iff ${p[b]} ${l.pos1P}.`,
        (v) => (v[a] === 1) === ((v[a] === -v[b]) === (v[b] === 1)),
        [a, b],
        'opp-iff-p'
      );
      addClash(
        'epistemic-clash2',
        (p, l) => `${p[a]} says ${p[a]} matches ${p[b]} iff ${p[b]} ${l.neg1P}.`,
        (v) => (v[a] === 1) === ((v[a] === v[b]) === (v[b] === -1)),
        [a, b],
        'mat-iff-n'
      );
      addClash(
        'epistemic-clash2',
        (p, l) => `${p[a]} says ${p[a]} opposes ${p[b]} if ${p[b]} ${l.pos1P}, else matches ${p[b]}.`,
        (v) => (v[a] === 1) === (v[b] === 1 ? v[a] === -v[b] : v[a] === v[b]),
        [a, b],
        'split-p'
      );
    }
    addClash(
      'lab-clash2',
      (p, l) => `Lab: ${p[0]} mirrors ${p[1]}, yet only one ${l.neg1P}.`,
      (v) => v[0] === v[1] && ((v[0] === -1 ? 1 : 0) + (v[1] === -1 ? 1 : 0)) === 1,
      [0, 1],
      'mir-one-n'
    );
    addClash(
      'lab-clash2',
      (p, l) => `Lab: ${p[0]} opposes ${p[1]}, yet both ${l.pos1Pl}.`,
      (v) => v[0] === -v[1] && v[0] === 1 && v[1] === 1,
      [0, 1],
      'opp-both-p'
    );
    addClash(
      'lab-clash2',
      (p, l) => `Lab: ${p[0]} opposes ${p[1]}, yet neither ${l.pos1P}.`,
      (v) => v[0] === -v[1] && v[0] === -1 && v[1] === -1,
      [0, 1],
      'opp-none-p'
    );
  } else if (vCount === 3) {
    for (let a = 0; a < 3; a++) {
      const [b, c] = [0, 1, 2].filter((x) => x !== a);
      addClash(
        'epistemic-clash3',
        (p, l) => `${p[a]} says ${p[b]} matches ${p[c]} iff odd count of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1Pl}.`,
        (v) => (v[a] === 1) === ((v[b] === v[c]) === ((v[a] * v[b] * v[c]) === -1)),
        [a, b, c],
        'mat-odd-n'
      );
      addClash(
        'epistemic-clash3',
        (p, l) => `${p[a]} says ${p[b]} opposes ${p[c]} iff even count of ${p[a]}, ${p[b]}, ${p[c]} ${l.neg1Pl}.`,
        (v) => (v[a] === 1) === ((v[b] === -v[c]) === ((v[a] * v[b] * v[c]) === 1)),
        [a, b, c],
        'opp-even-n'
      );
    }
    addClash(
      'cycle-clash3',
      (p, l) => `${l.neg1} lab: ${p[0]} mirrors ${p[1]}, ${p[1]} mirrors ${p[2]}, yet ${p[0]} opposes ${p[2]}.`,
      (v) => v[0] === v[1] && v[1] === v[2] && v[0] === -v[2],
      [0, 1, 2],
      'trans-cycle'
    );
    addClash(
      'cycle-clash3',
      (p, l) => `${l.pos1} lab: ${p[0]} opposes ${p[1]}, ${p[1]} opposes ${p[2]}, and ${p[0]} opposes ${p[2]}.`,
      (v) => v[0] === -v[1] && v[1] === -v[2] && v[0] === -v[2],
      [0, 1, 2],
      'odd-triad'
    );
    addClash(
      'parity-clash3',
      (p, l) => `Lab: only one of ${p[0]}, ${p[1]}, ${p[2]} ${l.neg1P}, yet all 3 match.`,
      (v) => ((v[0] === -1 ? 1 : 0) + (v[1] === -1 ? 1 : 0) + (v[2] === -1 ? 1 : 0)) === 1 && v[0] === v[1] && v[1] === v[2],
      [0, 1, 2],
      'one-allmatch'
    );
    addClash(
      'parity-clash3',
      (p, l) => `${l.neg1} lab: ${p[0]} matches ${p[1]} iff ${p[1]} opposes ${p[2]}, yet ${p[0]} matches ${p[2]}.`,
      (v) => ((v[0] === v[1]) === (v[1] === -v[2])) && v[0] === v[2],
      [0, 1, 2],
      'bicond-cycle'
    );
  } else if (vCount === 4) {
    for (let a = 0; a < 4; a++) {
      const [b, c, d] = [0, 1, 2, 3].filter((x) => x !== a);
      addClash(
        'epistemic-clash4',
        (p, l) => `${p[a]} says ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}: odd ${l.neg1} iff other 3 even.`,
        (v) => (v[a] === 1) === (((v[a] * v[b] * v[c] * v[d]) === -1) === ((v[b] * v[c] * v[d]) === 1)),
        [a, b, c, d],
        'odd-other-even'
      );
      addClash(
        'epistemic-clash4',
        (p, l) => `${p[a]} says ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}: even ${l.neg1} iff other 3 odd.`,
        (v) => (v[a] === 1) === (((v[a] * v[b] * v[c] * v[d]) === 1) === ((v[b] * v[c] * v[d]) === -1)),
        [a, b, c, d],
        'even-other-odd'
      );
    }
    addClash(
      'cycle-clash4',
      (p, l) => `${l.neg1} lab: ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]} all match, yet ${p[0]} opposes ${p[3]}.`,
      (v) => v[0] === v[1] && v[1] === v[2] && v[2] === v[3] && v[0] === -v[3],
      [0, 1, 2, 3],
      'all-opp'
    );
    addClash(
      'cycle-clash4',
      (p, l) => `${l.pos1} lab: ${p[0]} opposes ${p[1]} and ${p[3]}, ${p[1]} opposes ${p[2]}, ${p[2]} matches ${p[3]}.`,
      (v) => v[0] === -v[1] && v[1] === -v[2] && v[2] === v[3] && v[0] === -v[3],
      [0, 1, 2, 3],
      'signed-4cycle'
    );
    addClash(
      'parity-clash4',
      (p, l) => `Lab: all 4 of ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]} match, yet odd count ${l.neg1Pl}.`,
      (v) => v[0] === v[1] && v[1] === v[2] && v[2] === v[3] && (v[0] * v[1] * v[2] * v[3]) === -1,
      [0, 1, 2, 3],
      'all4-odd'
    );
    addClash(
      'parity-clash4',
      (p, l) => `Lab: all 4 of ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]} match, yet only 1 ${l.neg1P}.`,
      (v) => v[0] === v[1] && v[1] === v[2] && v[2] === v[3] && ((v[0] === -1 ? 1 : 0) + (v[1] === -1 ? 1 : 0) + (v[2] === -1 ? 1 : 0) + (v[3] === -1 ? 1 : 0)) === 1,
      [0, 1, 2, 3],
      'all4-one'
    );
  } else if (vCount === 5) {
    for (let a = 0; a < 5; a++) {
      const [b, c, d, e] = [0, 1, 2, 3, 4].filter((x) => x !== a);
      addClash(
        'epistemic-clash5',
        (p, l) => `${p[a]} says ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}: odd ${l.neg1} iff other 4 even.`,
        (v) => (v[a] === 1) === (((v[a] * v[b] * v[c] * v[d] * v[e]) === -1) === ((v[b] * v[c] * v[d] * v[e]) === 1)),
        [a, b, c, d, e],
        'odd-other-even'
      );
      addClash(
        'epistemic-clash5',
        (p, l) => `${p[a]} says ${p[a]}, ${p[b]}, ${p[c]}, ${p[d]}, ${p[e]}: even ${l.neg1} iff other 4 odd.`,
        (v) => (v[a] === 1) === (((v[a] * v[b] * v[c] * v[d] * v[e]) === 1) === ((v[b] * v[c] * v[d] * v[e]) === -1)),
        [a, b, c, d, e],
        'even-other-odd'
      );
    }
    addClash(
      'cycle-clash5',
      (p, l) => `${l.neg1} lab: ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]}, ${p[4]} all match, yet ${p[0]} opposes ${p[4]}.`,
      (v) => v[0] === v[1] && v[1] === v[2] && v[2] === v[3] && v[3] === v[4] && v[0] === -v[4],
      [0, 1, 2, 3, 4],
      'all5-opp'
    );
    addClash(
      'cycle-clash5',
      (p, l) => `${l.pos1} lab: ring ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]}, ${p[4]} each opposes the next.`,
      (v) => v[0] === -v[1] && v[1] === -v[2] && v[2] === -v[3] && v[3] === -v[4] && v[0] === -v[4],
      [0, 1, 2, 3, 4],
      'odd-5cycle'
    );
    addClash(
      'parity-clash5',
      (p, l) => `Lab: ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]}, ${p[4]} all match, yet only 1 ${l.neg1P}.`,
      (v) => v[0] === v[1] && v[1] === v[2] && v[2] === v[3] && v[3] === v[4] && ((v[0] === -1 ? 1 : 0) + (v[1] === -1 ? 1 : 0) + (v[2] === -1 ? 1 : 0) + (v[3] === -1 ? 1 : 0) + (v[4] === -1 ? 1 : 0)) === 1,
      [0, 1, 2, 3, 4],
      'all5-one'
    );
    addClash(
      'parity-clash5',
      (p, l) => `Lab: ${p[0]}, ${p[1]}, ${p[2]}, ${p[3]}, ${p[4]} all match, yet 2 ${l.neg1Pl}.`,
      (v) => v[0] === v[1] && v[1] === v[2] && v[2] === v[3] && v[3] === v[4] && ((v[0] === -1 ? 1 : 0) + (v[1] === -1 ? 1 : 0) + (v[2] === -1 ? 1 : 0) + (v[3] === -1 ? 1 : 0) + (v[4] === -1 ? 1 : 0)) === 2,
      [0, 1, 2, 3, 4],
      'all5-two'
    );
  }

  SINGLE_CLASH_CACHE.set(vCount, out);
  return out;
}

// ---------------------------------------------------------------------------
// Exhaustive 2^K World Solver & Strict Minimality / Irreducible Clash Verifier
// ---------------------------------------------------------------------------

export function solveLadderCell(patients, statements) {
  const varCount = patients.length;
  const stmtCount = statements.length;
  const full = allWorldsMask(varCount);
  const masks = statements.map((s) => s.mask);

  let intersection = full;
  for (const m of masks) intersection &= m;

  const solutions = [];
  const total = 1 << varCount;
  for (let w = 0; w < total; w++) {
    if ((intersection >> BigInt(w)) & 1n) {
      solutions.push(w);
    }
  }

  const isConsistent = solutions.length > 0;
  const hasUniqueWorld = solutions.length === 1;
  const uniqueWorldBalanced = hasUniqueWorld && isBalancedWorld(solutions[0], varCount);

  let minimalConsistent = false;
  let irreducibleClash = false;

  if (stmtCount === 1) {
    // Single-premise relational trial over V >= 2 patients:
    //   - Consistent (Valid): strictly contingent (0 < |S| < 2^V) with at least one balanced world
    //   - Clash: unsatisfiable (mask === 0n) relational / Smullyan / cycle contradiction
    if (isConsistent && solutions.length < total && solutions.some((w) => isBalancedWorld(w, varCount))) {
      minimalConsistent = true;
    } else if (!isConsistent) {
      irreducibleClash = true;
    }
  } else if (stmtCount === varCount) {
    if (hasUniqueWorld) {
      minimalConsistent = true;
      for (let drop = 0; drop < varCount; drop++) {
        let sub = full;
        for (let j = 0; j < varCount; j++) {
          if (j !== drop) sub &= masks[j];
        }
        if (popcountBig(sub) < 2) {
          minimalConsistent = false;
          break;
        }
      }
    } else if (!isConsistent) {
      irreducibleClash = true;
      for (let drop = 0; drop < varCount; drop++) {
        let sub = full;
        for (let j = 0; j < varCount; j++) {
          if (j !== drop) sub &= masks[j];
        }
        if (sub === 0n) {
          irreducibleClash = false;
          break;
        }
      }
    }
  }

  const distinctMasks = new Set(masks).size === stmtCount;
  const connected = isConnectedGraph(statements, varCount);
  const certified = stmtCount === 1
    ? (connected && (minimalConsistent || irreducibleClash))
    : (distinctMasks && ((minimalConsistent && uniqueWorldBalanced) || irreducibleClash));

  const world = hasUniqueWorld ? worldBitsToSigns(solutions[0], varCount) : null;
  const criticals = world ? patients.filter((_, i) => world[i] === -1) : [];
  const stables = world ? patients.filter((_, i) => world[i] === 1) : [];

  return {
    k: varCount,
    varCount,
    premiseCount: stmtCount,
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

function isBetterNoFirstBits(candBits, bestBits, stmtCount) {
  for (let i = 0; i < stmtCount; i++) {
    const a = (candBits >> i) & 1;
    const b = (bestBits >> i) & 1;
    if (a !== b) return a === 0;
  }
  return false;
}

export function analyzeLadderAlignment(refStatements, curStatements, varCount) {
  const stmtCount = curStatements.length;
  const perms = getPermutations(varCount);
  const worldMaps = getPermWorldMaps(varCount);
  const total = 1 << varCount;
  const loLim = Math.min(total, 32);

  const refLo = new Uint32Array(stmtCount);
  const refHi = new Uint32Array(stmtCount);
  const refPop = new Uint8Array(stmtCount);
  const curLo = new Uint32Array(stmtCount);
  const curHi = new Uint32Array(stmtCount);
  const curPop = new Uint8Array(stmtCount);

  for (let i = 0; i < stmtCount; i++) {
    const rm = refStatements[i].mask;
    refLo[i] = Number(rm & 0xffffffffn) >>> 0;
    refHi[i] = total > 32 ? (Number((rm >> 32n) & 0xffffffffn) >>> 0) : 0;
    refPop[i] = popcount32(refLo[i]) + (total > 32 ? popcount32(refHi[i]) : 0);

    const cm = curStatements[i].mask;
    curLo[i] = Number(cm & 0xffffffffn) >>> 0;
    curHi[i] = total > 32 ? (Number((cm >> 32n) & 0xffffffffn) >>> 0) : 0;
    curPop[i] = popcount32(curLo[i]) + (total > 32 ? popcount32(curHi[i]) : 0);
  }

  // Permuting variables never changes popcount: only ref masks whose popcount appears
  // in curPop can ever match any cur statement under any bijection phi.
  const activeRefIdx = [];
  for (let i = 0; i < stmtCount; i++) {
    const rp = refPop[i];
    for (let c = 0; c < stmtCount; c++) {
      if (curPop[c] === rp) {
        activeRefIdx.push(i);
        break;
      }
    }
  }

  const maxPossible = activeRefIdx.length;
  if (maxPossible === 0) {
    return {
      matchedCount: 0,
      lineMatches: new Array(stmtCount).fill(false),
      isFullMatch: false,
      bijection: perms[0],
    };
  }

  let bestCount = -1;
  let bestBits = 0;
  let bestPhi = perms[0];

  for (let p = 0; p < perms.length; p++) {
    const wMap = worldMaps[p];
    let usedCur = 0;
    let count = 0;

    for (let ai = 0; ai < maxPossible; ai++) {
      if (count + (maxPossible - ai) < bestCount) break;
      const ri = activeRefIdx[ai];
      const rLo = refLo[ri];
      const rHi = refHi[ri];

      let outLo = 0;
      let outHi = 0;
      if (total <= 32) {
        for (let wCur = 0; wCur < loLim; wCur++) {
          if ((rLo >>> wMap[wCur]) & 1) outLo |= (1 << wCur);
        }
      } else {
        for (let wCur = 0; wCur < 32; wCur++) {
          const wRef = wMap[wCur];
          if ((wRef < 32 ? (rLo >>> wRef) : (rHi >>> (wRef - 32))) & 1) outLo |= (1 << wCur);
        }
        for (let wCur = 32; wCur < total; wCur++) {
          const wRef = wMap[wCur];
          if ((wRef < 32 ? (rLo >>> wRef) : (rHi >>> (wRef - 32))) & 1) outHi |= (1 << (wCur - 32));
        }
      }
      const mLo = outLo >>> 0;
      const mHi = outHi >>> 0;

      for (let c = 0; c < stmtCount; c++) {
        if ((usedCur & (1 << c)) === 0 && curLo[c] === mLo && curHi[c] === mHi) {
          usedCur |= (1 << c);
          count++;
          break;
        }
      }
    }

    if (
      count > bestCount ||
      (count === bestCount && isBetterNoFirstBits(usedCur, bestBits, stmtCount))
    ) {
      bestCount = count;
      bestBits = usedCur;
      bestPhi = perms[p];
      // If full match (all stmtCount bits set), no bijection can improve count or No-first tie-break!
      if (bestCount === stmtCount) break;
    }
  }

  const lineMatches = new Array(stmtCount);
  for (let c = 0; c < stmtCount; c++) {
    lineMatches[c] = Boolean((bestBits >> c) & 1);
  }

  return {
    matchedCount: bestCount,
    lineMatches,
    isFullMatch: bestCount === stmtCount,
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

const COPRIME_PRIMES = [7, 13, 19, 29, 37, 43, 53, 61, 71];

// Bounded pseudorandom stride collector: scans large K=5..6 mask pools in uniform
// coprime order and stops once maxCollect matches are gathered (still checks the full
// pool when matches are rare, so completeness is 100% preserved).
function collectMasks(pool, maxCollect, predicate, draw) {
  const n = pool.length;
  const out = [];
  if (n === 0) return out;
  if (n <= 128 || maxCollect <= 0) {
    for (let i = 0; i < n; i++) {
      const m = pool[i];
      if (predicate(m)) out.push(m);
    }
    return out;
  }
  const start = Math.floor(draw() * n);
  let stride = 1;
  const pStart = Math.floor(draw() * COPRIME_PRIMES.length);
  for (let t = 0; t < COPRIME_PRIMES.length; t++) {
    const p = COPRIME_PRIMES[(pStart + t) % COPRIME_PRIMES.length];
    if (n % p !== 0) {
      stride = p;
      break;
    }
  }
  let idx = start;
  for (let i = 0; i < n; i++) {
    const m = pool[idx];
    if (predicate(m)) {
      out.push(m);
      if (out.length >= maxCollect) break;
    }
    idx += stride;
    if (idx >= n) idx -= n;
  }
  return out;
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
    patients,
    lex,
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

  const realize = (item) => (typeof item.text === 'string' ? item : materializeStatement(item, patients, lex));
  const pickCompactFrom = (arr) => {
    const mat = arr.map(realize);
    mat.sort((a, b) => a.chars - b.chars);
    return mat[0];
  };

  if (primaryFamilies && primaryFamilies.size) {
    const pMatch = pool.filter((s) => primaryFamilies.has(s.family));
    if (pMatch.length && draw() < 0.96) {
      return preferCompact ? pickCompactFrom(pMatch) : realize(pick(pMatch, draw));
    }
  }
  if (partnerFamilies && partnerFamilies.size) {
    const sMatch = pool.filter((s) => partnerFamilies.has(s.family));
    if (sMatch.length && draw() < 0.90) {
      return preferCompact ? pickCompactFrom(sMatch) : realize(pick(sMatch, draw));
    }
  }
  if (preferCompact) {
    const mat = pool.map(realize);
    mat.sort((a, b) => a.chars - b.chars);
    return pick(mat.slice(0, Math.min(2, mat.length)), draw);
  }
  return realize(pick(pool, draw));
}

function tierFloors(tier, k, isClash = false) {
  const maxUnary = tier.maxUnary;
  const minTernary = k >= 3 ? Math.min(tier.minTernaryPlus || 0, k) : 0;
  const minQuat = k >= 4 ? Math.min(tier.minQuaternary || 0, k) : 0;
  const minQuin = k >= 5 ? Math.min(tier.minQuinary || 0, k) : 0;
  const minSen = k === 6 ? Math.min(tier.minSenary || 0, 1) : 0;
  const maxNl = k === 2 ? (isClash ? 2 : 1) : k;
  const baseNl = tier.minNonlinear || 0;
  const scaledNl = k === 2 && isClash
    ? (tier.nBack >= 3 ? 2 : 1)
    : (k >= 5 && tier.nBack >= 4
      ? Math.max(baseNl, tier.nBack >= 5 ? k - 1 : k - 2)
      : baseNl);
  const minNl = Math.min(scaledNl, maxNl);
  const minFam = Math.min(tier.minDistinctFamilies || 2, k);
  return { maxUnary, minTernary, minQuat, minQuin, minSen, minNl, minFam };
}

function meetsTierCriteria(statements, tier, k, budget, strict = true, isClash = false) {
  const stats = statementStats(statements);
  if (stats.words > budget.maxWords || stats.chars > budget.maxChars) return false;

  const unaryCount = statements.filter((s) => s.arity < 2).length;
  if (unaryCount > tier.maxUnary) return false;
  if (!isConnectedGraph(statements, k)) return false;

  const { minTernary, minQuat, minQuin, minSen, minNl, minFam } = tierFloors(tier, k, isClash);
  // 6-back (minTernary === k when k >= 3) enforces 100% ternary-to-senary even in relaxed fallback!
  if (minTernary === k && k >= 3 && statements.some((s) => s.arity < 3)) return false;
  // On K=2 trials (both consistent & clash), always enforce nonlinear reasoning
  if (k === 2 && minNl >= 1 && !statements.some((s) => s.nonlinear)) return false;

  if (!strict) return true;

  const families = new Set(statements.map((s) => s.family));
  if (families.size < minFam) return false;

  const nlCount = statements.filter((s) => s.nonlinear).length;
  if (nlCount < minNl) return false;

  if (minTernary > 0 && statements.filter((s) => s.arity >= 3).length < minTernary) return false;
  if (minQuat > 0 && statements.filter((s) => s.arity >= 4).length < minQuat) return false;
  if (minQuin > 0 && statements.filter((s) => s.arity >= 5).length < minQuin) return false;
  if (minSen > 0 && statements.filter((s) => s.arity >= 6).length < minSen) return false;

  return true;
}

function realizeStatementsForMasks(chosenMasks, byMask, {
  k,
  wantNl,
  wantTernary,
  wantQuat,
  wantQuin,
  wantSen,
  primaryFamilies,
  partnerFamilies,
  preferCompact,
  patients,
  lex,
}, draw) {
  const usedFamilies = new Set();
  const statements = [];
  let nlNow = 0;
  let ternNow = 0;
  let quatNow = 0;
  let quinNow = 0;
  let senNow = 0;
  let gotPrimary = false;
  let gotPartner = false;

  for (let i = 0; i < chosenMasks.length; i++) {
    const bucket = byMask.get(chosenMasks[i]);
    const preferNl = nlNow < wantNl;
    const preferArity = senNow < (wantSen || 0)
      ? 6
      : quinNow < (wantQuin || 0)
        ? 5
        : quatNow < wantQuat
          ? 4
          : (ternNow < wantTernary ? 3 : 0);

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
        patients,
        lex,
      },
      draw
    );

    usedFamilies.add(stmt.family);
    if (stmt.nonlinear) nlNow++;
    if (stmt.arity >= 3) ternNow++;
    if (stmt.arity >= 4) quatNow++;
    if (stmt.arity >= 5) quinNow++;
    if (stmt.arity >= 6) senNow++;
    if (primaryFamilies && primaryFamilies.has(stmt.family)) gotPrimary = true;
    if (partnerFamilies && partnerFamilies.has(stmt.family)) gotPartner = true;
    statements.push(stmt);
  }
  return { statements, gotPrimary, gotPartner };
}

function sampleMinimalConsistentCell(patients, bpIndex, lex, tier, draw, opts = {}) {
  const k = patients.length;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const bal = balancedWorlds(k);
  const maxAttempts = opts.maxAttempts || 180;
  const strict = opts.strict !== false;
  const primaryFamilies = opts.primaryFamilies || null;
  const partnerFamilies = opts.partnerFamilies || null;

  const {
    byMask,
    allMasks,
    nonlinearAll,
    nonlinearTern,
    ternaryAll,
    quaternaryAll,
    quinaryAll,
    senaryAll,
    halvingAll,
    halvingTern,
    nonlinearHalvingAll,
    nonlinearHalvingTern,
    quatHalving,
    quinHalving,
    maskHasNl,
    maskHasQuat,
    maskHasQuin,
    maskHasSen,
  } = bpIndex;
  const { minTernary, minQuat, minQuin, minSen, minNl } = tierFloors(tier, k, false);
  const requireAllTernary = minTernary === k && k >= 3 && ternaryAll.length >= k;

  const baseAll = requireAllTernary ? ternaryAll : allMasks;
  const halvingMasks = requireAllTernary ? halvingTern : halvingAll;
  const nonlinearHalving = requireAllTernary ? nonlinearHalvingTern : nonlinearHalvingAll;
  const nlBase = requireAllTernary ? nonlinearTern : nonlinearAll;
  const primBase = getMasksForFamilies(bpIndex, primaryFamilies, requireAllTernary);
  const partBase = getMasksForFamilies(bpIndex, partnerFamilies, requireAllTernary);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const wTarget = pick(bal, draw);
    const targetBit = 1n << BigInt(wTarget);
    let rem = full;
    const chosenMasks = [];
    const usedMaskSet = new Set();
    let ok = true;

    const wantNl = strict ? minNl : (k === 2 ? 1 : 0);
    const wantQuat = strict ? minQuat : 0;
    const wantQuin = strict ? minQuin : 0;
    const wantSen = strict ? minSen : 0;
    let nlPlaced = 0;
    let quatPlaced = 0;
    let quinPlaced = 0;
    let senPlaced = 0;

    for (let step = 0; step < k; step++) {
      const remCount = popcountBig(rem);
      const isLast = step === k - 1;
      const targetAfter = 1 << (k - 1 - step);
      const needNlNow = nlPlaced < wantNl;
      const needQuatNow = quatPlaced < wantQuat;
      const needQuinNow = quinPlaced < wantQuin;
      const needSenNow = senPlaced < wantSen;

      let pool;
      if (needSenNow && senaryAll.length && (step === 0 || step === 1 || isLast)) {
        pool = senaryAll;
      } else if (step === 0 && primBase.length && draw() < 0.96) {
        pool = primBase;
      } else if (step === 1 && partBase.length && k >= 3 && draw() < 0.88) {
        pool = partBase;
      } else if (needQuinNow && (isLast ? quinaryAll.length : quinHalving.length || quinaryAll.length)) {
        pool = isLast ? quinaryAll : (quinHalving.length ? quinHalving : quinaryAll);
      } else if (needQuatNow && (isLast ? quaternaryAll.length : quatHalving.length || quaternaryAll.length)) {
        pool = isLast ? quaternaryAll : (quatHalving.length && draw() < 0.78 ? quatHalving : quaternaryAll);
      } else if (isLast) {
        pool = needNlNow && nlBase.length ? nlBase : baseAll;
      } else if (needNlNow && nonlinearHalving.length && draw() < 0.84) {
        pool = nonlinearHalving;
      } else if (k <= 3 && step === 0 && needNlNow && draw() < 0.55) {
        pool = requireAllTernary ? baseAll : nonlinearAll;
      } else {
        pool = halvingMasks.length ? halvingMasks : baseAll;
      }

      const matchStep = (m) => {
        if (usedMaskSet.has(m)) return false;
        if ((m & targetBit) === 0n) return false;
        const nextCount = popcountBig(rem & m);
        if (isLast) return nextCount === 1;
        if (k <= 3) return nextCount >= 2 && nextCount < remCount && nextCount <= targetAfter + 2;
        return nextCount === targetAfter || (nextCount >= 2 && nextCount <= targetAfter + 2 && step === 0);
      };

      let candidates = collectMasks(pool, 28, matchStep, draw);

      if (candidates.length === 0 && pool !== baseAll) {
        candidates = collectMasks(
          baseAll,
          28,
          (m) => {
            if (usedMaskSet.has(m)) return false;
            if ((m & targetBit) === 0n) return false;
            const nextCount = popcountBig(rem & m);
            if (isLast) return nextCount === 1;
            return nextCount === targetAfter || (k <= 3 && nextCount >= 2 && nextCount < remCount);
          },
          draw
        );
      }

      if (candidates.length === 0) {
        ok = false;
        break;
      }

      const chosen = pick(candidates, draw);
      chosenMasks.push(chosen);
      usedMaskSet.add(chosen);
      rem &= chosen;
      if (maskHasNl.has(chosen)) nlPlaced++;
      if (maskHasQuat.has(chosen)) quatPlaced++;
      if (maskHasQuin.has(chosen)) quinPlaced++;
      if (maskHasSen.has(chosen)) senPlaced++;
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
        wantQuin,
        wantSen,
        primaryFamilies,
        partnerFamilies,
        preferCompact: k >= 6 ? true : attempt > 24,
        patients,
        lex,
      },
      draw
    );

    if (strict && attempt < 90 && primBase.length && !gotPrimary) continue;
    if (strict && attempt < 55 && partBase.length && k >= 3 && !gotPartner) continue;

    const shuffled = shuffle(statements, draw);
    if (!meetsTierCriteria(shuffled, tier, k, budget, strict, false)) continue;

    const solved = solveLadderCell(patients, shuffled);
    if (solved.minimalConsistent && solved.uniqueWorldBalanced) {
      return { statements: shuffled, solved };
    }
  }

  return null;
}

function sampleIrreducibleClashCell(patients, bpIndex, lex, tier, draw, opts = {}) {
  const k = patients.length;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const maxAttempts = opts.maxAttempts || 180;
  const strict = opts.strict !== false;
  const primaryFamilies = opts.primaryFamilies || null;
  const partnerFamilies = opts.partnerFamilies || null;

  const {
    byMask,
    allMasks,
    nonlinearAll,
    nonlinearTern,
    ternaryAll,
    quaternaryAll,
    quinaryAll,
    senaryAll,
    halvingAll,
    halvingTern,
    nonlinearHalvingAll,
    nonlinearHalvingTern,
    quatHalving,
    quinHalving,
    maskHasNl,
    maskHasQuat,
    maskHasQuin,
    maskHasSen,
  } = bpIndex;
  const { minTernary, minQuat, minQuin, minSen, minNl } = tierFloors(tier, k, true);
  const requireAllTernary = minTernary === k && k >= 3 && ternaryAll.length >= k;

  const baseAll = requireAllTernary ? ternaryAll : allMasks;
  const halvingMasks = requireAllTernary ? halvingTern : halvingAll;
  const nonlinearHalving = requireAllTernary ? nonlinearHalvingTern : nonlinearHalvingAll;
  const nlBase = requireAllTernary ? nonlinearTern : nonlinearAll;
  const primBase = getMasksForFamilies(bpIndex, primaryFamilies, requireAllTernary);
  const partBase = getMasksForFamilies(bpIndex, partnerFamilies, requireAllTernary);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const core = [];
    const used = new Set();
    let rem = full;
    let ok = true;
    const wantNl = strict ? minNl : 0;
    const wantQuat = strict ? minQuat : 0;
    const wantQuin = strict ? minQuin : 0;
    const wantSen = strict ? minSen : 0;
    let nlPlaced = 0;
    let quatPlaced = 0;
    let quinPlaced = 0;
    let senPlaced = 0;

    for (let step = 0; step < k - 1; step++) {
      const targetAfter = 1 << (k - 1 - step);
      const needNl = nlPlaced < wantNl;
      const needQuat = quatPlaced < wantQuat;
      const needQuin = quinPlaced < wantQuin;
      const needSen = senPlaced < wantSen;

      let pool;
      if (step === 0 && primBase.length && draw() < 0.94) {
        pool = primBase;
      } else if (needSen && senaryAll.length && (step === 1 || step === 2)) {
        pool = senaryAll;
      } else if (step === 1 && partBase.length && k >= 3 && draw() < 0.85) {
        pool = partBase;
      } else if (needQuin && (quinHalving.length || quinaryAll.length)) {
        pool = quinHalving.length ? quinHalving : quinaryAll;
      } else if (needQuat && (quatHalving.length || quaternaryAll.length)) {
        pool = quatHalving.length && draw() < 0.78 ? quatHalving : quaternaryAll;
      } else if (k === 2 && needNl && nlBase.length) {
        pool = nlBase;
      } else if (needNl && nonlinearHalving.length && draw() < 0.84) {
        pool = nonlinearHalving;
      } else {
        pool = halvingMasks.length ? halvingMasks : baseAll;
      }

      const remPop = k === 3 ? popcountBig(rem) : 0;
      let candidates = collectMasks(
        pool,
        28,
        (m) => {
          if (used.has(m)) return false;
          const nextCount = popcountBig(rem & m);
          if (k === 2 && step === 0) return nextCount === 3 || nextCount === 2;
          return nextCount === targetAfter || (k === 3 && step === 0 && nextCount >= 3 && nextCount <= 6);
        },
        draw
      );

      if (candidates.length === 0 && pool !== halvingMasks) {
        const fallbackPool = k === 2 ? baseAll : (halvingMasks.length ? halvingMasks : baseAll);
        candidates = collectMasks(
          fallbackPool,
          28,
          (m) => {
            if (used.has(m)) return false;
            const nextCount = popcountBig(rem & m);
            if (k === 2 && step === 0) return nextCount === 3 || nextCount === 2;
            return nextCount === targetAfter || (k === 3 && nextCount >= 1 && nextCount < remPop);
          },
          draw
        );
      }

      if (candidates.length === 0) {
        ok = false;
        break;
      }

      const chosen = pick(candidates, draw);
      core.push(chosen);
      used.add(chosen);
      rem &= chosen;
      if (maskHasNl.has(chosen)) nlPlaced++;
      if (maskHasQuat.has(chosen)) quatPlaced++;
      if (maskHasQuin.has(chosen)) quinPlaced++;
      if (maskHasSen.has(chosen)) senPlaced++;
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
    const needClosingQuin = quinPlaced < wantQuin;
    const needClosingSen = senPlaced < wantSen;
    const searchOrder = [];
    if (needClosingSen && senaryAll.length) searchOrder.push(senaryAll);
    if (needClosingQuin && quinaryAll.length) searchOrder.push(quinaryAll);
    if (needClosingQuat && quaternaryAll.length) searchOrder.push(quaternaryAll);
    if (needClosingNl && nlBase.length) searchOrder.push(nlBase);
    searchOrder.push(baseAll);

    let closingCandidates = [];
    for (const pool of searchOrder) {
      closingCandidates = collectMasks(
        pool,
        28,
        (m) => {
          if (used.has(m)) return false;
          if ((rem & m) !== 0n) return false;
          for (let drop = 0; drop < k - 1; drop++) {
            if ((withoutJ[drop] & m) === 0n) return false;
          }
          return true;
        },
        draw
      );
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
        wantQuin,
        wantSen,
        primaryFamilies,
        partnerFamilies,
        preferCompact: k >= 6 ? attempt > 1 : attempt > 24,
        patients,
        lex,
      },
      draw
    );

    if (strict && attempt < 85 && primBase.length && !gotPrimary) continue;
    if (strict && attempt < 50 && partBase.length && k >= 3 && !gotPartner) continue;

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
function pickShortestArity(bucket, minArity, patients, lex) {
  const filtered = minArity > 0 ? bucket.filter((s) => s.arity >= minArity) : bucket;
  const pool = filtered.length ? filtered : bucket;
  let best = materializeStatement(pool[0], patients, lex);
  for (let i = 1; i < pool.length; i++) {
    const cur = materializeStatement(pool[i], patients, lex);
    if (cur.chars < best.chars) best = cur;
  }
  return best;
}

function fallbackConsistentCell(patients, bpIndex, lex, tier, draw) {
  const k = patients.length;
  const result = sampleMinimalConsistentCell(
    patients, bpIndex, lex, tier, draw,
    { maxAttempts: k >= 6 ? 320 : 240, strict: false }
  );
  if (result) return result;

  const relAllowed = tier.allowedFamilies.filter((f) => f !== 'lab-unary');
  const fullByMask = getBlueprintIndex(k, relAllowed).byMask;

  if (k === 3 && tier.minTernaryPlus >= 3) {
    // Compact 3-variable ternary algebraic fallback (unique balanced world [+1, +1, -1]).
    const m1 = computeMask(3, (v) => v[0] * v[1] * v[2] === -1); // odd parity (4 worlds)
    const m2 = computeMask(3, (v) => (v[0] + v[1] + v[2]) >= 1); // majority positive (4 worlds)
    const m3 = computeMask(3, (v) => (v[0] === 1 && v[1] === 1) ? v[2] === -1 : true); // conditional3
    if (fullByMask.has(m1) && fullByMask.has(m2) && fullByMask.has(m3)) {
      const stmts = [
        pickShortestArity(fullByMask.get(m1), 3, patients, lex),
        pickShortestArity(fullByMask.get(m2), 3, patients, lex),
        pickShortestArity(fullByMask.get(m3), 3, patients, lex),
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
    stmts.push(pickShortestArity(fullByMask.get(mi), 0, patients, lex));
  }
  const mBreak = computeMask(k, (v) => (v[0] === -1 ? v[k - 1] === -1 : true));
  stmts.push(pickShortestArity(fullByMask.get(mBreak), 0, patients, lex));
  const solved = solveLadderCell(patients, stmts);
  return { statements: stmts, solved };
}

function fallbackClashCell(patients, bpIndex, lex, tier, draw) {
  const k = patients.length;
  const result = sampleIrreducibleClashCell(
    patients, bpIndex, lex, tier, draw,
    { maxAttempts: 240, strict: false }
  );
  if (result) return result;

  const relAllowed = tier.allowedFamilies.filter((f) => f !== 'lab-unary');
  const fullByMask = getBlueprintIndex(k, relAllowed).byMask;

  if (k === 3 && tier.minTernaryPlus >= 3) {
    // Compact 3-variable ternary irreducible clash: majority+, parity+, and at-most-one+.
    const m1 = computeMask(3, (v) => (v[0] + v[1] + v[2]) >= 1); // 2 or 3 positive
    const m2 = computeMask(3, (v) => v[0] * v[1] * v[2] === -1); // 0 or 2 positive (so m1&m2 = exactly 2+)
    const m3 = computeMask(3, (v) => (v[0] === 1 ? 1 : 0) + (v[1] === 1 ? 1 : 0) + (v[2] === 1 ? 1 : 0) <= 1); // 0 or 1 positive
    if (fullByMask.has(m1) && fullByMask.has(m2) && fullByMask.has(m3)) {
      const stmts = [
        pickShortestArity(fullByMask.get(m1), 3, patients, lex),
        pickShortestArity(fullByMask.get(m2), 3, patients, lex),
        pickShortestArity(fullByMask.get(m3), 3, patients, lex),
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
    stmts.push(pickShortestArity(fullByMask.get(mi), 0, patients, lex));
  }
  const mLast = computeMask(k, (v) => v[k - 1] === -v[0]);
  stmts.push(pickShortestArity(fullByMask.get(mLast), 0, patients, lex));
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
  const lex = resolveLex(lexicon);
  const byMask = getBlueprintIndex(k, tier.allowedFamilies).byMask;
  const fallbackAllowed = tier.maxUnary > 0 ? ALL_OPERATOR_FAMILIES : ALL_RELATIONAL_FAMILIES;
  const fullByMask = tier.allowedFamilies === fallbackAllowed
    ? byMask
    : getBlueprintIndex(k, fallbackAllowed).byMask;

  const perms = orderDecoyBijections(refTrial.nback.patients, curPatients, k, draw);
  const shiftedPerms = perms.filter((phi) => refTrial.nback.patients.every((name, idx) => curPatients[phi[idx]] !== name));
  const unshiftedPerms = perms.filter((phi) => !refTrial.nback.patients.every((name, idx) => curPatients[phi[idx]] !== name));
  const shiftedCap = shiftedPerms.slice(0, Math.min(shiftedPerms.length, k >= 6 ? 24 : 20));
  const unshiftedCap = unshiftedPerms.slice(0, Math.min(unshiftedPerms.length, 8));
  const trialQueue = [
    ...shiftedCap.map((phi) => ({ phi, compactMode: false, lateCompact: false })),
    ...shiftedCap.map((phi) => ({ phi, compactMode: true, lateCompact: false })),
    ...shiftedCap.slice(0, 6).map((phi) => ({ phi, compactMode: true, lateCompact: true })),
    ...unshiftedCap.map((phi) => ({ phi, compactMode: false, lateCompact: false })),
    ...unshiftedCap.map((phi) => ({ phi, compactMode: true, lateCompact: true })),
  ];
  const mustBeTernary = tier.minTernaryPlus >= k && k >= 3;
  const minRewriteGoal = Math.min(k, tier.minRewrittenOnMatch || 2);

  for (let p = 0; p < trialQueue.length; p++) {
    const { phi, compactMode, lateCompact } = trialQueue[p];
    const rewritten = [];
    let allFound = true;
    let rewrittenCount = 0;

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
      const forceRewrite = !lateCompact;
      const stmt = pickStatementForMask(
        bucket,
        {
          avoidFamily: forceRewrite ? refStmt.family : null,
          avoidTemplateId: forceRewrite ? refStmt.templateId : null,
          preferArity: mustBeTernary ? 3 : 0,
          primaryFamilies,
          partnerFamilies,
          preferCompact: compactMode,
          patients: curPatients,
          lex,
        },
        draw
      );
      if (stmt.templateId !== refStmt.templateId || stmt.family !== refStmt.family) {
        rewrittenCount++;
      }
      rewritten.push(stmt);
    }

    if (!allFound) continue;
    const minReq = lateCompact
      ? Math.max(1, Math.min(minRewriteGoal - 1, k - 2))
      : compactMode
        ? Math.max(1, minRewriteGoal - 1)
        : minRewriteGoal;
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
// the dropped reference statement AND realize the assigned 80-type primary/partner families!
function pickAdversarialReplacementMask(
  cands,
  byMask,
  droppedMappedVars,
  preferArity,
  primaryFamilies,
  partnerFamilies,
  draw
) {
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
      const primBonus = primaryFamilies && primaryFamilies.has(s.family) ? 6 : 0;
      const partBonus = partnerFamilies && partnerFamilies.has(s.family) ? 3 : 0;
      const sc =
        overlap * 3 +
        (s.nonlinear ? 2 : 0) +
        (preferArity && s.arity >= preferArity ? 3 : 0) +
        primBonus +
        partBonus;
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
  const lex = resolveLex(lexicon);
  const bpIndex = getBlueprintIndex(k, tier.allowedFamilies);
  const { byMask, allMasks, ternaryAll } = bpIndex;
  const requireAllTernary = k >= 3 && tier.minTernaryPlus >= k && ternaryAll.length >= k;
  const candUniverse = requireAllTernary ? ternaryAll : allMasks;

  // Support BOTH k-1 (single-line near-miss) AND k-2 (two-line lure) for k >= 3!
  const initialKeepCount = k === 2 ? 1 : (draw() < 0.60 ? k - 1 : Math.max(1, k - 2));
  const perms = orderDecoyBijections(refTrial.nback.patients, curPatients, k, draw);
  const { minNl, minTernary, minQuat, minQuin, minSen } = tierFloors(tier, k, wantClash);

  for (let attempt = 0; attempt < 56; attempt++) {
    const keepCount = attempt >= 28 && k >= 3 ? k - 1 : initialKeepCount;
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
      if (requireAllTernary && !bpIndex.maskHasTern.has(m)) {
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
          avoidTemplateId: draw() < tier.rewriteRate ? refStmt.templateId : null,
          preferArity: requireAllTernary ? 3 : 0,
          primaryFamilies,
          partnerFamilies,
          preferCompact: attempt > 14,
          patients: curPatients,
          lex,
        },
        draw
      );
      keptStmts.push(stmt);
    }

    if (!ok || rem === 0n) continue;

    const alreadyGotPrimary = primaryFamilies && keptStmts.some((s) => primaryFamilies.has(s.family));
    const alreadyGotPartner = partnerFamilies && keptStmts.some((s) => partnerFamilies.has(s.family));
    const needPrim = !alreadyGotPrimary ? primaryFamilies : null;
    const needPart = !alreadyGotPartner ? partnerFamilies : null;
    const targetArity = minSen ? 6 : minQuin ? 5 : minQuat ? 4 : minTernary ? 3 : 0;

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
        const cands = collectMasks(
          candUniverse,
          48,
          (m) => {
            if (usedMasks.has(m) || forbiddenRefMasks.has(m)) return false;
            if ((rem & m) !== 0n) return false;
            for (let drop = 0; drop < withoutJ.length; drop++) {
              if ((withoutJ[drop] & m) === 0n) return false;
            }
            return true;
          },
          draw
        );
        if (cands.length) {
          const mLast = pickAdversarialReplacementMask(
            cands, byMask, droppedVars0, targetArity, needPrim, needPart, draw
          );
          addedMasks = [mLast];
        }
      } else {
        const balInRem = balancedWorlds(k).filter((w) => (rem >> BigInt(w)) & 1n);
        if (balInRem.length) {
          const wTarget = pick(balInRem, draw);
          const targetBit = 1n << BigInt(wTarget);
          const cands = collectMasks(
            candUniverse,
            48,
            (m) => !usedMasks.has(m) && !forbiddenRefMasks.has(m) && (rem & m) === targetBit,
            draw
          );
          if (cands.length) {
            const mLast = pickAdversarialReplacementMask(
              cands, byMask, droppedVars0, targetArity, needPrim, needPart, draw
            );
            addedMasks = [mLast];
          }
        }
      }
    } else if (need === 2) {
      // Constructive 2-step completion for k-2 partial matches (e.g., 1/3, 2/4, 3/5, 4/6)!
      const remCount = popcountBig(rem);
      if (wantClash) {
        const step1Cands = collectMasks(
          candUniverse,
          48,
          (m) => {
            if (usedMasks.has(m) || forbiddenRefMasks.has(m)) return false;
            const nc = popcountBig(rem & m);
            return nc >= 1 && nc < remCount;
          },
          draw
        );
        if (step1Cands.length) {
          const m1 = pickAdversarialReplacementMask(
            step1Cands, byMask, droppedVars0, minTernary ? 3 : 0, needPrim, needPart, draw
          );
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
          const step2Cands = collectMasks(
            candUniverse,
            48,
            (m) => {
              if (usedMasks.has(m) || m === m1 || forbiddenRefMasks.has(m)) return false;
              if ((rem1 & m) !== 0n) return false;
              for (let drop = 0; drop < withoutJ.length; drop++) {
                if ((withoutJ[drop] & m) === 0n) return false;
              }
              return true;
            },
            draw
          );
          if (step2Cands.length) {
            const droppedVars1 = refTrial.nback.statements[droppedIndices[1]].vars.map((v) => phi[v]);
            const m2 = pickAdversarialReplacementMask(
              step2Cands, byMask, droppedVars1, targetArity, needPrim, needPart, draw
            );
            addedMasks = [m1, m2];
          }
        }
      } else {
        const balInRem = balancedWorlds(k).filter((w) => (rem >> BigInt(w)) & 1n);
        if (balInRem.length) {
          const wTarget = pick(balInRem, draw);
          const targetBit = 1n << BigInt(wTarget);
          const step1Cands = collectMasks(
            candUniverse,
            48,
            (m) => {
              if (usedMasks.has(m) || forbiddenRefMasks.has(m)) return false;
              if ((m & targetBit) === 0n) return false;
              const nc = popcountBig(rem & m);
              return nc >= 2 && nc < remCount;
            },
            draw
          );
          if (step1Cands.length) {
            const m1 = pickAdversarialReplacementMask(
              step1Cands, byMask, droppedVars0, minTernary ? 3 : 0, needPrim, needPart, draw
            );
            const rem1 = rem & m1;
            const step2Cands = collectMasks(
              candUniverse,
              48,
              (m) => !usedMasks.has(m) && m !== m1 && !forbiddenRefMasks.has(m) && (rem1 & m) === targetBit,
              draw
            );
            if (step2Cands.length) {
              const droppedVars1 = refTrial.nback.statements[droppedIndices[1]].vars.map((v) => phi[v]);
              const m2 = pickAdversarialReplacementMask(
                step2Cands, byMask, droppedVars1, targetArity, needPrim, needPart, draw
              );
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
    const existingQuin = keptStmts.filter((s) => s.arity >= 5).length;
    const existingSen = keptStmts.filter((s) => s.arity >= 6).length;

    const { statements: addedStmts } = realizeStatementsForMasks(
      addedMasks,
      byMask,
      {
        k,
        wantNl: Math.max(0, minNl - existingNl),
        wantTernary: Math.max(0, minTernary - existingTern),
        wantQuat: Math.max(0, minQuat - existingQuat),
        wantQuin: Math.max(0, minQuin - existingQuin),
        wantSen: Math.max(0, minSen - existingSen),
        primaryFamilies: needPrim,
        partnerFamilies: needPart,
        preferCompact: attempt > 14,
        patients: curPatients,
        lex,
      },
      draw
    );

    const candidate = shuffle([...keptStmts, ...addedStmts], draw);
    if (!meetsTierCriteria(candidate, tier, k, budget, attempt < 34, wantClash)) continue;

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
// Single-Premise (K = 1) Maximal-Relational N-Back Synthesizer
// Scales arity V = 2..5 with N-back level (1..6), supports Valid & Clash trials
// and all 4 quadrants: (Match, Valid), (No, Valid), (Match, Clash), (No, Clash).
// ---------------------------------------------------------------------------

function fitsBudget(stmt, budget) {
  return stmt.words <= budget.maxWords && stmt.chars <= budget.maxChars;
}

const ABSTRACT_ONLY_FAMILIES = new Set(['lab-rel', 'nested3', 'analogy4', 'coupling4']);

function hasFullEssentialArity(mask, varCount) {
  const totalW = 1 << varCount;
  for (let bit = 0; bit < varCount; bit++) {
    const flip = 1 << bit;
    let depends = false;
    for (let w = 0; w < totalW; w++) {
      if (w & flip) continue;
      if (((mask >> BigInt(w)) & 1n) !== ((mask >> BigInt(w | flip)) & 1n)) {
        depends = true;
        break;
      }
    }
    if (!depends) return false;
  }
  return true;
}

function sampleSingleValid(patients, bpIndex, lex, varCount, tier, primaryFamilies, partnerFamilies, draw, opts = {}) {
  const budget = ladderBudgetForPremises(1);
  // Strictly enforce full mathematical essential arity === varCount on K=1 (zero unary collapse!)
  const fullArityBps = bpIndex.blueprints.filter(
    (bp) => bp.arity === varCount && bp.family !== 'smullyan-reflexive' && hasFullEssentialArity(bp.mask, varCount)
  );
  const nlProb = [0, 0.55, 0.72, 0.80, 0.88, 0.94, 1.0][tier.nBack] || 0.75;
  const preferNl = draw() < nlProb;
  const preferClinical = draw() < 0.88;
  const targetPop = opts.preferPopcount || 0;
  const excludeMaskCheck = opts.excludeMatchAgainst || null;

  const bothBps = primaryFamilies && primaryFamilies.size && partnerFamilies && partnerFamilies.size
    ? fullArityBps.filter((bp) => primaryFamilies.has(bp.family) && partnerFamilies.has(bp.family))
    : [];
  const primBps = primaryFamilies && primaryFamilies.size
    ? fullArityBps.filter((bp) => primaryFamilies.has(bp.family))
    : [];
  const partBps = partnerFamilies && partnerFamilies.size
    ? fullArityBps.filter((bp) => partnerFamilies.has(bp.family))
    : [];
  const nlBps = fullArityBps.filter((bp) => bp.nonlinear);

  const rawPools = [];
  if (bothBps.length) rawPools.push(bothBps);
  if (primBps.length) rawPools.push(primBps);
  if (partBps.length) rawPools.push(partBps);
  rawPools.push(fullArityBps);

  const pools = [];
  for (const rp of rawPools) {
    const clinSub = preferClinical ? rp.filter((bp) => !ABSTRACT_ONLY_FAMILIES.has(bp.family)) : [];
    const nlClinSub = preferNl && clinSub.length ? clinSub.filter((bp) => bp.nonlinear) : [];
    const nlSub = preferNl ? rp.filter((bp) => bp.nonlinear) : [];
    if (nlClinSub.length) pools.push(nlClinSub);
    if (clinSub.length) pools.push(clinSub);
    if (nlSub.length) pools.push(nlSub);
    pools.push(rp);
  }
  if (preferNl && nlBps.length) pools.push(nlBps);

  for (let pIdx = 0; pIdx < pools.length; pIdx++) {
    const basePool = pools[pIdx];
    const popPool = targetPop > 0 ? basePool.filter((bp) => bp.popcount === targetPop) : [];
    const tryList = popPool.length && draw() < 0.7 ? [popPool, basePool] : [basePool];

    for (const pool of tryList) {
      const lim = Math.min(pool.length, 40);
      for (let t = 0; t < lim; t++) {
        const bp = pick(pool, draw);
        const stmt = materializeStatement(bp, patients, lex);
        if (!fitsBudget(stmt, budget)) continue;
        const solved = solveLadderCell(patients, [stmt]);
        if (!solved.certified || !solved.isConsistent) continue;
        if (excludeMaskCheck) {
          const align = analyzeLadderAlignment(excludeMaskCheck, [stmt], varCount);
          if (align.matchedCount > 0) continue;
          return { statements: [stmt], solved, alignment: align };
        }
        return { statements: [stmt], solved, alignment: null };
      }
    }
  }
  return null;
}

function sampleSingleClash(patients, varCount, lex, draw, opts = {}) {
  const budget = ladderBudgetForPremises(1);
  const allClash = getSinglePremiseClashBlueprints(varCount);
  const avoidFamily = opts.avoidFamily || null;
  const avoidTemplateId = opts.avoidTemplateId || null;
  const primaryFamilies = opts.primaryFamilies || null;
  const partnerFamilies = opts.partnerFamilies || null;

  const notAvoid = (bp) =>
    (!avoidFamily || bp.family !== avoidFamily) && (!avoidTemplateId || bp.templateId !== avoidTemplateId);

  const pools = [];
  if (primaryFamilies && primaryFamilies.size && partnerFamilies && partnerFamilies.size) {
    const bothDiff = allClash.filter((bp) => primaryFamilies.has(bp.family) && partnerFamilies.has(bp.family) && notAvoid(bp));
    if (bothDiff.length) pools.push(bothDiff);
  }
  if (primaryFamilies && primaryFamilies.size) {
    const primDiff = allClash.filter((bp) => primaryFamilies.has(bp.family) && notAvoid(bp));
    if (primDiff.length) pools.push(primDiff);
    const primAny = allClash.filter((bp) => primaryFamilies.has(bp.family));
    if (primAny.length && !avoidFamily) pools.push(primAny);
  }
  const diffBoth = (avoidFamily || avoidTemplateId) ? allClash.filter(notAvoid) : [];
  if (diffBoth.length) pools.push(diffBoth);
  pools.push(allClash);

  for (const pool of pools) {
    const shuffled = shuffle(pool, draw);
    for (let i = 0; i < shuffled.length; i++) {
      const stmt = materializeStatement(shuffled[i], patients, lex);
      if (!fitsBudget(stmt, budget)) continue;
      const solved = solveLadderCell(patients, [stmt]);
      if (solved.certified && solved.irreducibleClash) {
        return { statements: [stmt], solved };
      }
    }
  }
  // Shortest guaranteed fallback
  const mat = allClash.map((bp) => materializeStatement(bp, patients, lex)).sort((a, b) => a.chars - b.chars);
  const best = mat[0];
  return { statements: [best], solved: solveLadderCell(patients, [best]) };
}

function synthesizeSinglePremiseTrial({
  isEncoding,
  refTrial,
  prevPatients,
  tier,
  lexicon,
  varCount,
  bpIndex,
  lex,
  primaryFamilies,
  partnerFamilies,
  effectiveClashRate,
  wantFullMatch,
  draw,
}) {
  const budget = ladderBudgetForPremises(1);

  if (isEncoding) {
    const patients = choosePatients(varCount, prevPatients, tier.decoyOverlapRate * 0.5, draw);
    const wantClash = draw() < effectiveClashRate;
    const sampled = wantClash
      ? sampleSingleClash(patients, varCount, lex, draw, { primaryFamilies, partnerFamilies })
      : (sampleSingleValid(patients, bpIndex, lex, varCount, tier, primaryFamilies, partnerFamilies, draw) ||
         sampleSingleClash(patients, varCount, lex, draw, { primaryFamilies, partnerFamilies }));
    return {
      patients,
      statements: sampled.statements,
      solved: sampled.solved,
      alignment: null,
      rewrittenCount: 0,
      decoyShifted: false,
    };
  }

  const refStmt = refTrial.nback.statements[0];
  const refPatients = refTrial.nback.patients;
  const curPatients = choosePatients(varCount, refPatients, Math.max(0.5, tier.decoyOverlapRate), draw);

  if (wantFullMatch) {
    if (!refTrial.nback.isConsistent) {
      // Both anchor & current are Clash (⊥ ≡ ⊥) disguised across DIFFERENT clash families & lexicons!
      const clash = sampleSingleClash(curPatients, varCount, lex, draw, {
        avoidFamily: refStmt.family,
        avoidTemplateId: refStmt.templateId,
        primaryFamilies,
        partnerFamilies,
      });
      const alignment = analyzeLadderAlignment(refTrial.nback.statements, clash.statements, varCount);
      const rewritten = clash.statements[0].templateId !== refStmt.templateId || clash.statements[0].family !== refStmt.family ? 1 : 0;
      const decoyShifted = refPatients.every((name, idx) => curPatients[alignment.bijection[idx]] !== name);
      return {
        patients: curPatients,
        statements: clash.statements,
        solved: clash.solved,
        alignment,
        rewrittenCount: rewritten,
        decoyShifted,
      };
    }

    // Valid full match: permute refStmt.mask along decoy-shifted bijection & disguise wording/family/lexicon!
    const perms = orderDecoyBijections(refPatients, curPatients, varCount, draw);
    const shiftedPerms = perms.filter((phi) => refPatients.every((name, idx) => curPatients[phi[idx]] !== name));
    const unshiftedPerms = perms.filter((phi) => !refPatients.every((name, idx) => curPatients[phi[idx]] !== name));
    const orderedPerms = [...shiftedPerms.slice(0, 24), ...unshiftedPerms.slice(0, 8)];

    for (let pass = 0; pass < 3; pass++) {
      const compactMode = pass >= 1;
      const requireRewrite = pass < 2;
      for (let p = 0; p < orderedPerms.length; p++) {
        const phi = orderedPerms[p];
        const targetMask = permuteMask(refStmt.mask, phi, varCount);
        const rawBucket = bpIndex.byMask.get(targetMask);
        if (!rawBucket || !rawBucket.length) continue;
        const bucket = rawBucket.filter(
          (bp) => bp.arity === varCount && bp.family !== 'smullyan-reflexive' && hasFullEssentialArity(bp.mask, varCount)
        );
        if (!bucket.length) continue;

        const stmt = pickStatementForMask(
          bucket,
          {
            avoidFamily: refStmt.family,
            avoidTemplateId: refStmt.templateId,
            preferArity: varCount,
            primaryFamilies,
            partnerFamilies,
            preferCompact: compactMode,
            patients: curPatients,
            lex,
          },
          draw
        );
        if (!fitsBudget(stmt, budget)) continue;
        const rewritten = stmt.templateId !== refStmt.templateId || stmt.family !== refStmt.family ? 1 : 0;
        if (requireRewrite && rewritten === 0) continue;
        const solved = solveLadderCell(curPatients, [stmt]);
        if (!solved.certified || !solved.isConsistent) continue;
        const alignment = analyzeLadderAlignment(refTrial.nback.statements, [stmt], varCount);
        if (alignment.isFullMatch) {
          const decoyShifted = refPatients.every((name, idx) => curPatients[phi[idx]] !== name);
          return {
            patients: curPatients,
            statements: [stmt],
            solved,
            alignment,
            rewrittenCount: rewritten,
            decoyShifted,
          };
        }
      }
    }
  }

  // Non-match trial (adversarial near-miss Valid OR Clash opposite to anchor!)
  const wantClash = refTrial.nback.isConsistent && draw() < effectiveClashRate;
  if (wantClash) {
    const clash = sampleSingleClash(curPatients, varCount, lex, draw, { primaryFamilies, partnerFamilies });
    const alignment = analyzeLadderAlignment(refTrial.nback.statements, clash.statements, varCount);
    return {
      patients: curPatients,
      statements: clash.statements,
      solved: clash.solved,
      alignment,
      rewrittenCount: 0,
      decoyShifted: false,
    };
  }

  const sampled = sampleSingleValid(
    curPatients,
    bpIndex,
    lex,
    varCount,
    tier,
    primaryFamilies,
    partnerFamilies,
    draw,
    {
      preferPopcount: refTrial.nback.isConsistent ? refStmt.popcount : 0,
      excludeMatchAgainst: refTrial.nback.statements,
    }
  );
  if (sampled) {
    return {
      patients: curPatients,
      statements: sampled.statements,
      solved: sampled.solved,
      alignment: sampled.alignment,
      rewrittenCount: 0,
      decoyShifted: false,
    };
  }

  // Fallback to guaranteed non-matching Clash if valid anchor, else guaranteed Valid
  if (refTrial.nback.isConsistent) {
    const clash = sampleSingleClash(curPatients, varCount, lex, draw, { primaryFamilies, partnerFamilies });
    return {
      patients: curPatients,
      statements: clash.statements,
      solved: clash.solved,
      alignment: analyzeLadderAlignment(refTrial.nback.statements, clash.statements, varCount),
      rewrittenCount: 0,
      decoyShifted: false,
    };
  }
  const anyValid = sampleSingleValid(curPatients, bpIndex, lex, varCount, tier, primaryFamilies, partnerFamilies, draw);
  return {
    patients: curPatients,
    statements: anyValid.statements,
    solved: anyValid.solved,
    alignment: analyzeLadderAlignment(refTrial.nback.statements, anyValid.statements, varCount),
    rewrittenCount: 0,
    decoyShifted: false,
  };
}

// ---------------------------------------------------------------------------
// Decision Evaluation (K line calls + Logic + All K for K>=2; Line 1 + Logic for K=1)
// ---------------------------------------------------------------------------

export function expectedLadderDecisions(trial) {
  const nb = trial.nback;
  if (nb.isEncoding) return [];
  if (nb.premiseCount === 1) {
    return [nb.alignment.lineMatches[0], nb.isConsistent];
  }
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
  const allMatchOk = k === 1 ? perRow[0] : perRow[k + 1];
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

export function evaluateLadderBinaryChoice(trial, choseMatch) {
  const nb = trial && trial.nback;
  const expectedMatch = Boolean(nb && nb.isFullMatch);
  const choice = Boolean(choseMatch);
  return {
    expectedMatch,
    choice,
    correct: choice === expectedMatch,
    isConsistent: Boolean(nb && nb.isConsistent),
    matchedCount: nb && nb.alignment ? nb.alignment.matchedCount : 0,
    premiseCount: nb ? nb.premiseCount : 0,
  };
}

// ---------------------------------------------------------------------------
// LadderNBackDeck — 80-Reasoning-Type Rotating & Combining Trial Stream
// ---------------------------------------------------------------------------

export class LadderNBackDeck {
  constructor(nBack = DEFAULT_NBACK, premiseCount = DEFAULT_PREMISES, draw = Math.random, opts = {}) {
    this.nBack = clampNBack(nBack);
    this.premiseCount = clampPremises(premiseCount);
    this.varCount = ladderVarCountForPremises(this.premiseCount, this.nBack);
    this.draw = typeof draw === 'function' ? draw : Math.random;
    this.tier = NBACK_COMPLEXITY_TIERS[this.nBack];
    this.history = [];
    this.recentFullMatches = 0;
    this.fullMatches = 0;
    this.nonMatches = 0;
    this.clashCount = 0;
    this.consistentCount = 0;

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
    const combineProb = this.premiseCount === 1
      ? Math.min(0.85, Math.max(0.32, this.tier.combineRate * 0.78))
      : Math.min(1, this.tier.combineRate + (this.premiseCount >= 4 ? 0.16 : 0));
    let partner = null;
    if (this.draw() < combineProb) {
      const diffFam = ALL_LADDER_TYPE_IDS.filter(
        (id) => LADDER_80_PROFILES[id].type.familyId !== primary.type.familyId
      );
      if (this.premiseCount === 1) {
        // On K=1, choose a partner from a different family that shares a full-essential-arity operator at this.varCount
        // so the single compound premise authentically realizes BOTH reasoning types!
        const activeAtV = new Set();
        const bpIdx = getBlueprintIndex(this.varCount, this.tier.allowedFamilies);
        for (const bp of bpIdx.blueprints) {
          if (bp.arity === this.varCount && bp.family !== 'smullyan-reflexive' && hasFullEssentialArity(bp.mask, this.varCount)) {
            activeAtV.add(bp.family);
          }
        }
        for (const bp of getSinglePremiseClashBlueprints(this.varCount)) {
          activeAtV.add(bp.family);
        }
        const pActive = new Set(primary.families.filter((f) => activeAtV.has(f)));
        const compatibleAtV = diffFam.filter((id) =>
          LADDER_80_PROFILES[id].families.some((f) => pActive.has(f))
        );
        const pSet = new Set(primary.families);
        const compatibleAny = compatibleAtV.length
          ? compatibleAtV
          : diffFam.filter((id) => LADDER_80_PROFILES[id].families.some((f) => pSet.has(f)));
        partner = LADDER_80_PROFILES[pick(compatibleAny.length ? compatibleAny : diffFam, this.draw)];
      } else {
        partner = LADDER_80_PROFILES[pick(diffFam, this.draw)];
      }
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
    const varCount = this.varCount;
    const tier = this.tier;
    const draw = this.draw;

    const { primary, partner, primaryFamilies, partnerFamilies } = this._drawNextReasoningProfile();
    const lexicon = this._selectLexicon(primary, refTrial);
    // Self-calibrating clash target prevents positive feedback loops from full-match cloning
    const totalSoFar = this.clashCount + this.consistentCount;
    const clashRatio = totalSoFar >= 3 ? this.clashCount / totalSoFar : tier.clashRate;
    const baseClashTarget = primary.preferClash
      ? Math.min(0.62, tier.clashRate + 0.16)
      : tier.clashRate;
    const effectiveClashRate = clashRatio > tier.clashRate + 0.06
      ? Math.max(0.12, baseClashTarget - 0.24)
      : clashRatio < tier.clashRate - 0.08
        ? Math.min(0.68, baseClashTarget + 0.16)
        : baseClashTarget;

    let built = null;

    const bpIndex = getBlueprintIndex(varCount, tier.allowedFamilies);
    const lex = resolveLex(lexicon);

    if (k === 1) {
      const prevPatients = this.history.length
        ? this.history[this.history.length - 1].nback.patients
        : null;
      const scoredSoFar = this.fullMatches + this.nonMatches;
      const matchRatio = scoredSoFar ? this.fullMatches / scoredSoFar : 0.36;
      const wantFullMatch = !isEncoding && this.recentFullMatches < 2 && (matchRatio < 0.37 ? draw() < 0.66 : draw() < 0.22);

      built = synthesizeSinglePremiseTrial({
        isEncoding,
        refTrial,
        prevPatients,
        tier,
        lexicon,
        varCount,
        bpIndex,
        lex,
        primaryFamilies,
        partnerFamilies,
        effectiveClashRate,
        wantFullMatch,
        draw,
      });
    } else if (isEncoding) {
      const wantClash = draw() < effectiveClashRate;
      const prevPatients = this.history.length
        ? this.history[this.history.length - 1].nback.patients
        : null;
      const patients = choosePatients(k, prevPatients, tier.decoyOverlapRate * 0.5, draw);

      const sampled = wantClash
        ? (sampleIrreducibleClashCell(patients, bpIndex, lex, tier, draw, { primaryFamilies, partnerFamilies }) ||
           fallbackClashCell(patients, bpIndex, lex, tier, draw))
        : (sampleMinimalConsistentCell(patients, bpIndex, lex, tier, draw, { primaryFamilies, partnerFamilies }) ||
           fallbackConsistentCell(patients, bpIndex, lex, tier, draw));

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
      const wantFullMatch = this.recentFullMatches < 2 && (matchRatio < 0.37 ? draw() < 0.66 : draw() < 0.22);
      if (wantFullMatch) {
        built = synthesizeFullMatch(refTrial, tier, lexicon, primaryFamilies, partnerFamilies, draw);
      }

      if (!built) {
        const wantClash = draw() < effectiveClashRate;
        const wantZeroLure = draw() < 0.13;
        if (!wantZeroLure && draw() < 0.94) {
          built = synthesizePartialMatch(refTrial, wantClash, tier, lexicon, primaryFamilies, partnerFamilies, draw);
        }

        if (!built) {
          for (let tries = 0; tries < 8 && !built; tries++) {
            const patients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
            const sampled = wantClash
              ? (sampleIrreducibleClashCell(patients, bpIndex, lex, tier, draw, { primaryFamilies, partnerFamilies }) ||
                 fallbackClashCell(patients, bpIndex, lex, tier, draw))
              : (sampleMinimalConsistentCell(patients, bpIndex, lex, tier, draw, { primaryFamilies, partnerFamilies }) ||
                 fallbackConsistentCell(patients, bpIndex, lex, tier, draw));
            const alignment = analyzeLadderAlignment(refTrial.nback.statements, sampled.statements, k);
            const okLure =
              tries === 7 ||
              (wantZeroLure
                ? (alignment.matchedCount === 0 || (tries >= 4 && !alignment.isFullMatch))
                : !alignment.isFullMatch);
            if (okLure) {
              let rwCount = 0;
              let shifted = false;
              if (alignment.isFullMatch && alignment.bijection) {
                const phi = alignment.bijection;
                shifted = refTrial.nback.patients.every((name, idx) => patients[phi[idx]] !== name);
                const refByPermMask = new Map();
                for (const rs of refTrial.nback.statements) {
                  refByPermMask.set(permuteMask(rs.mask, phi, k), rs);
                }
                for (const cs of sampled.statements) {
                  const rs = refByPermMask.get(cs.mask);
                  if (!rs || cs.templateId !== rs.templateId || cs.family !== rs.family) rwCount++;
                }
              }
              built = {
                patients,
                statements: sampled.statements,
                solved: sampled.solved,
                alignment,
                rewrittenCount: rwCount,
                decoyShifted: shifted,
              };
            }
          }
        }
      }
    }

    const isConsistent = built.solved.isConsistent;
    const isFullMatch = Boolean(built.alignment && built.alignment.isFullMatch);
    if (isConsistent) this.consistentCount++;
    else this.clashCount++;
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
    const quinaryCount = built.statements.filter((s) => s.arity >= 5).length;
    const senaryCount = built.statements.filter((s) => s.arity >= 6).length;
    const arityAvg = built.statements.reduce((sum, s) => sum + s.arity, 0) / built.statements.length;
    const connectedGraph = isConnectedGraph(built.statements, built.patients.length);
    const primaryRealized = built.statements.some((s) => primaryFamilies.has(s.family));
    const partnerRealized = partnerFamilies ? built.statements.some((s) => partnerFamilies.has(s.family)) : false;
    const crossLexiconTransfer = Boolean(refTrial && refTrial.nback.lexicon && refTrial.nback.lexicon.id !== lexicon.id);

    const expectedDecisions = isEncoding
      ? []
      : k === 1
        ? [built.alignment.lineMatches[0], isConsistent]
        : [...built.alignment.lineMatches, isConsistent, isFullMatch];

    const trial = {
      id: `ladder-${this.nBack}b-${k}p-${trialNumber}`,
      mode: 'climb-the-ladder',
      evidence: {
        mode: 'climb-the-ladder',
        order: '',
        nBack: this.nBack,
        premiseCount: k,
        varCount: built.patients.length,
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
        varCount: built.patients.length,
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
        quinaryCount,
        senaryCount,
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

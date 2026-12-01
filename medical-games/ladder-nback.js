// Climb the Ladder — Ontological Worlds clinical N-back engine for Trauma Doctor.
// Follows the exact solver-certified epistemic/relational N-back technique from
// Friend or Foe, extended cleanly to support customizable premise counts K in [2..6]
// and N-back levels N in [1..6] with authentic Trauma Doctor clinical semantics.

import { PATIENTS } from './roster.js';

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
]);

// Word & character ceilings scaled proportionally to Friend or Foe's K=3 budget (25w / 129c).
export function ladderBudgetForPremises(premiseCount) {
  const k = clampPremises(premiseCount);
  if (k === 3) return { maxWords: 25, maxChars: 129 };
  return {
    maxWords: Math.round((25 * k) / 3) + (k >= 5 ? 3 : 1),
    maxChars: Math.round((129 * k) / 3) + (k >= 5 ? 18 : 6),
  };
}

export const NBACK_COMPLEXITY_TIERS = Object.freeze({
  1: {
    nBack: 1,
    label: '1-back',
    hint: 'Compare each case with the previous case',
    minNonlinear: 0,
    minDistinctFamilies: 2,
    decoyOverlapRate: 0.40,
    rewriteRate: 0.50,
    clashRate: 0.32,
    allowedFamilies: [
      'smullyan', 'nested2', 'analogy', 'lab',
      'epistemic-parity', 'conditional2', 'disjunction2',
    ],
  },
  2: {
    nBack: 2,
    label: '2-back',
    hint: 'Compare with the case 2 steps back',
    minNonlinear: 1,
    minDistinctFamilies: 2,
    decoyOverlapRate: 0.58,
    rewriteRate: 0.66,
    clashRate: 0.35,
    allowedFamilies: [
      'smullyan', 'nested2', 'nested3', 'analogy', 'lab', 'lab-cond',
      'epistemic-parity', 'conditional2', 'disjunction2',
    ],
  },
  3: {
    nBack: 3,
    label: '3-back',
    hint: 'Compare with the case 3 steps back',
    minNonlinear: 1,
    minDistinctFamilies: 3,
    decoyOverlapRate: 0.72,
    rewriteRate: 0.78,
    clashRate: 0.38,
    allowedFamilies: [
      'smullyan', 'nested2', 'nested3', 'analogy', 'lab', 'lab-cond',
      'epistemic-parity', 'conditional2', 'disjunction2',
      'conditional3', 'epistemic-nonlinear',
    ],
  },
  4: {
    nBack: 4,
    label: '4-back',
    hint: 'Compare with the case 4 steps back',
    minNonlinear: 2,
    minDistinctFamilies: 3,
    decoyOverlapRate: 0.82,
    rewriteRate: 0.86,
    clashRate: 0.42,
    allowedFamilies: [
      'smullyan', 'nested2', 'nested3', 'analogy', 'lab', 'lab-cond',
      'epistemic-parity', 'conditional2', 'disjunction2',
      'conditional3', 'epistemic-nonlinear',
    ],
  },
  5: {
    nBack: 5,
    label: '5-back',
    hint: 'Compare with the case 5 steps back',
    minNonlinear: 2,
    minDistinctFamilies: 3,
    decoyOverlapRate: 0.90,
    rewriteRate: 0.92,
    clashRate: 0.45,
    allowedFamilies: [
      'smullyan', 'nested2', 'nested3', 'analogy', 'lab', 'lab-cond',
      'epistemic-parity', 'conditional2', 'disjunction2',
      'conditional3', 'epistemic-nonlinear',
    ],
  },
  6: {
    nBack: 6,
    label: '6-back',
    hint: 'Compare with the case 6 steps back',
    minNonlinear: 3,
    minDistinctFamilies: 3,
    decoyOverlapRate: 0.96,
    rewriteRate: 0.96,
    clashRate: 0.48,
    allowedFamilies: [
      'smullyan', 'nested2', 'nested3', 'analogy', 'lab', 'lab-cond',
      'epistemic-parity', 'conditional2', 'disjunction2',
      'conditional3', 'epistemic-nonlinear',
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

// Permutes a truth-set mask over K ref variables along bijection phi: refIdx -> curIdx.
// A cur world wCur belongs to the permuted mask iff wRef (with bit i = bit(wCur, phi[i]))
// belonged to refMask.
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
// Clinical statement catalog over K patients
//   +1 pole: Stable / Clear / Normal (bay monitor reports truth)
//   -1 pole: Critical / Shock / Bleed (bay monitor reports false / errs)
//   Lab: objective bedside laboratory readout (always factual)
// ---------------------------------------------------------------------------

const BLUEPRINT_CACHE = new Map();

function getStatementBlueprints(k, allowedFamilies = null) {
  const key = `${k}:${allowedFamilies ? allowedFamilies.slice().sort().join(',') : '*'}`;
  if (BLUEPRINT_CACHE.has(key)) return BLUEPRINT_CACHE.get(key);

  const allow = allowedFamilies ? new Set(allowedFamilies) : null;
  const full = allWorldsMask(k);
  const templates = [];
  let seq = 0;

  // Precompute sign table for all 2^k worlds once per k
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
      mask,
      popcount: popcountBig(mask),
      vars,
      render,
    });
  }

  // 1. Lab unary (1-var, halving)
  if (!allow || allow.has('lab')) {
    for (let a = 0; a < k; a++) {
      add('lab', (p) => `Lab: ${p[a]} is Stable.`, (v) => v[a] === 1, [a]);
      add('lab', (p) => `Lab: ${p[a]} is Clear.`, (v) => v[a] === 1, [a]);
      add('lab', (p) => `Lab: ${p[a]} is Critical.`, (v) => v[a] === -1, [a]);
      add('lab', (p) => `Lab: ${p[a]} is in Shock.`, (v) => v[a] === -1, [a]);
    }
  }

  // 2. Pairwise families (2 vars: a !== b)
  for (let a = 0; a < k; a++) {
    for (let b = 0; b < k; b++) {
      if (a === b) continue;

      if (!allow || allow.has('smullyan')) {
        add('smullyan', (p) => `${p[a]} says ${p[b]} is Stable.`, (v) => v[a] === v[b], [a, b]);
        add('smullyan', (p) => `${p[a]} says ${p[b]} is Clear.`, (v) => v[a] === v[b], [a, b]);
        add('smullyan', (p) => `${p[a]} says ${p[b]} is Normal.`, (v) => v[a] === v[b], [a, b]);
        add('smullyan', (p) => `${p[a]} says ${p[b]} is Critical.`, (v) => v[a] === -v[b], [a, b]);
        add('smullyan', (p) => `${p[a]} says ${p[b]} is in Shock.`, (v) => v[a] === -v[b], [a, b]);
        add('smullyan', (p) => `${p[a]} says ${p[b]} is a Bleed.`, (v) => v[a] === -v[b], [a, b]);
      }

      if (!allow || allow.has('nested2')) {
        add('nested2', (p) => `${p[a]} says ${p[b]} matches ${p[a]}.`, (v) => v[a] === (v[b] === v[a] ? 1 : -1), [a, b]);
        add('nested2', (p) => `${p[a]} says ${p[b]} opposes ${p[a]}.`, (v) => v[a] === (v[b] === -v[a] ? 1 : -1), [a, b]);
        add('nested2', (p) => `${p[a]} says ${p[b]} is ${p[a]}'s opposite.`, (v) => v[a] === (v[b] === -v[a] ? 1 : -1), [a, b]);
        add('nested2', (p) => `${p[a]} says ${p[b]} opposes ${p[a]}'s opposite.`, (v) => v[a] === (v[b] === v[a] ? 1 : -1), [a, b]);
      }

      if ((!allow || allow.has('lab')) && a < b) {
        add('lab', (p) => `Lab: ${p[a]} matches ${p[b]}.`, (v) => v[a] === v[b], [a, b]);
        add('lab', (p) => `Lab: ${p[a]} mirrors ${p[b]}.`, (v) => v[a] === v[b], [a, b]);
        add('lab', (p) => `Lab: ${p[a]} opposes ${p[b]}.`, (v) => v[a] === -v[b], [a, b]);
      }

      if (!allow || allow.has('epistemic-parity')) {
        add('epistemic-parity', (p) => `${p[a]} says ${p[b]} calls ${p[a]} Stable.`, (v) => v[a] === (v[b] === v[a] ? 1 : -1), [a, b]);
        add('epistemic-parity', (p) => `${p[a]} says ${p[b]} calls ${p[a]} Critical.`, (v) => v[a] === (v[b] === -v[a] ? 1 : -1), [a, b]);
      }

      if (!allow || allow.has('conditional2')) {
        add('conditional2', (p) => `If ${p[a]} is Stable, ${p[b]} is Critical.`, (v) => (v[a] === 1 ? v[b] === -1 : true), [a, b]);
        add('conditional2', (p) => `If ${p[a]} is Stable, ${p[b]} is Clear.`, (v) => (v[a] === 1 ? v[b] === 1 : true), [a, b]);
        add('conditional2', (p) => `If ${p[a]} is Critical, ${p[b]} is Stable.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b]);
        add('conditional2', (p) => `If ${p[a]} is Shock, ${p[b]} is Bleed.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b]);
        add('conditional2', (p) => `${p[a]} errs only if ${p[b]} is Critical.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b]);
        add('conditional2', (p) => `${p[a]} errs only if ${p[b]} is Stable.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b]);
      }

      if (!allow || allow.has('lab-cond')) {
        add('lab-cond', (p) => `Lab: if ${p[a]} is Stable, ${p[b]} is Shock.`, (v) => (v[a] === 1 ? v[b] === -1 : true), [a, b]);
        add('lab-cond', (p) => `Lab: if ${p[a]} is Critical, ${p[b]} is Clear.`, (v) => (v[a] === -1 ? v[b] === 1 : true), [a, b]);
        add('lab-cond', (p) => `Lab: if ${p[a]} is Clear, ${p[b]} is Normal.`, (v) => (v[a] === 1 ? v[b] === 1 : true), [a, b]);
        add('lab-cond', (p) => `Lab: if ${p[a]} is Bleed, ${p[b]} is Critical.`, (v) => (v[a] === -1 ? v[b] === -1 : true), [a, b]);
      }

      if (!allow || allow.has('disjunction2')) {
        if (a < b) {
          add('disjunction2', (p) => `${p[a]} or ${p[b]} is Stable.`, (v) => v[a] === 1 || v[b] === 1, [a, b]);
          add('disjunction2', (p) => `${p[a]} or ${p[b]} is Critical.`, (v) => v[a] === -1 || v[b] === -1, [a, b]);
          add('disjunction2', (p) => `Not both ${p[a]} and ${p[b]} are Stable.`, (v) => !(v[a] === 1 && v[b] === 1), [a, b]);
          add('disjunction2', (p) => `Not both ${p[a]} and ${p[b]} are Critical.`, (v) => !(v[a] === -1 && v[b] === -1), [a, b]);
        }
        add('disjunction2', (p) => `${p[a]} is Stable or ${p[b]} is Shock.`, (v) => v[a] === 1 || v[b] === -1, [a, b]);
      }
    }
  }

  // 3. Ternary families (3 distinct vars — active when K >= 3)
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
            add('analogy', (p) => `As ${p[a]} is to ${p[b]}, ${p[c]} is Stable.`, (v) => (v[a] * v[b]) === v[c], [a, b, c]);
            add('analogy', (p) => `As ${p[a]} is to ${p[b]}, ${p[c]} is Critical.`, (v) => (v[a] * v[b]) === -v[c], [a, b, c]);
            add('analogy', (p) => `${p[a]} to ${p[b]} equals ${p[c]} to Clear.`, (v) => (v[a] * v[b]) === v[c], [a, b, c]);
            add('analogy', (p) => `${p[a]} to ${p[b]} equals ${p[c]} to Shock.`, (v) => (v[a] * v[b]) === -v[c], [a, b, c]);
          }

          if (!allow || allow.has('epistemic-parity')) {
            if (b < c) {
              add('epistemic-parity', (p) => `${p[a]} says ${p[b]} calls ${p[c]} Stable.`, (v) => v[a] === (v[b] === v[c] ? 1 : -1), [a, b, c]);
              add('epistemic-parity', (p) => `${p[a]} says ${p[b]} calls ${p[c]} Critical.`, (v) => v[a] === (v[b] === -v[c] ? 1 : -1), [a, b, c]);
            }
            if (a < b && b < c) {
              add('epistemic-parity', (p) => `Lab: odd ${p[a]}, ${p[b]}, ${p[c]} are Critical.`, (v) => (v[a] * v[b] * v[c]) === -1, [a, b, c]);
              add('epistemic-parity', (p) => `Lab: even ${p[a]}, ${p[b]}, ${p[c]} are Critical.`, (v) => (v[a] * v[b] * v[c]) === 1, [a, b, c]);
            }
          }

          if ((!allow || allow.has('conditional3')) && b < c) {
            add('conditional3', (p) => `If ${p[a]} is Stable, ${p[b]} matches ${p[c]}.`, (v) => (v[a] === 1 ? v[b] === v[c] : true), [a, b, c]);
            add('conditional3', (p) => `If ${p[a]} is Stable, ${p[b]} opposes ${p[c]}.`, (v) => (v[a] === 1 ? v[b] === -v[c] : true), [a, b, c]);
            add('conditional3', (p) => `If ${p[a]} is Critical, ${p[b]} matches ${p[c]}.`, (v) => (v[a] === -1 ? v[b] === v[c] : true), [a, b, c]);
            add('conditional3', (p) => `If ${p[a]} is Critical, ${p[b]} opposes ${p[c]}.`, (v) => (v[a] === -1 ? v[b] === -v[c] : true), [a, b, c]);
          }

          if (!allow || allow.has('epistemic-nonlinear')) {
            add('epistemic-nonlinear', (p) => `${p[a]} says: if ${p[b]} is Stable, ${p[c]} is Critical.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === -1 : true), [a, b, c]);
            add('epistemic-nonlinear', (p) => `${p[a]} says: if ${p[b]} is Stable, ${p[c]} is Clear.`, (v) => (v[a] === 1) === (v[b] === 1 ? v[c] === 1 : true), [a, b, c]);
            add('epistemic-nonlinear', (p) => `${p[a]} says: if ${p[b]} is Critical, ${p[c]} is Stable.`, (v) => (v[a] === 1) === (v[b] === -1 ? v[c] === 1 : true), [a, b, c]);
            if (b < c) {
              add('epistemic-nonlinear', (p) => `${p[a]} says ${p[b]} or ${p[c]} is Stable.`, (v) => (v[a] === 1) === (v[b] === 1 || v[c] === 1), [a, b, c]);
              add('epistemic-nonlinear', (p) => `${p[a]} says ${p[b]} or ${p[c]} is Critical.`, (v) => (v[a] === 1) === (v[b] === -1 || v[c] === -1), [a, b, c]);
            }
          }
        }
      }
    }
  }

  BLUEPRINT_CACHE.set(key, templates);
  return templates;
}

export function buildClinicalStatements(patients, allowedFamilies = null) {
  const blueprints = getStatementBlueprints(patients.length, allowedFamilies);
  return blueprints.map((bp) => {
    const text = bp.render(patients);
    return {
      family: bp.family,
      nonlinear: bp.nonlinear,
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

export function solveLadderCell(patients, statements, opts = {}) {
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

  // Check every (K-1)-subset when statements.length === k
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
  const certified = distinctMasks && (
    (minimalConsistent && uniqueWorldBalanced) ||
    (opts.requireIrreducibleClash ? irreducibleClash : irreducibleClash)
  );

  const world = hasUniqueWorld ? worldBitsToSigns(solutions[0], k) : null;
  const criticals = world
    ? patients.filter((_, i) => world[i] === -1)
    : [];
  const stables = world
    ? patients.filter((_, i) => world[i] === 1)
    : [];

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
    // Count mapped ref masks (supports duplicate masks cleanly if ever tested).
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
// Constructive Fast Samplers for K in {2, 3, 4, 5, 6}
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
  const { avoidFamily, preferNonlinear, maxWordLen } = opts || {};
  let pool = bucket;
  if (maxWordLen) {
    const tight = pool.filter((s) => s.words <= maxWordLen);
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
  return pick(pool, draw);
}

function meetsTierCriteria(statements, tier, k, budget, strict = true) {
  const stats = statementStats(statements);
  if (stats.words > budget.maxWords || stats.chars > budget.maxChars) return false;
  if (!strict) return true;

  const families = new Set(statements.map((s) => s.family));
  const minFam = Math.min(tier.minDistinctFamilies, k);
  if (families.size < minFam) return false;

  const nlCount = statements.filter((s) => s.nonlinear).length;
  // For K=2, a consistent cell can hold at most 1 nonlinear (3/4-world) statement,
  // and a 2-premise clash requires two 2-world statements (0 nonlinear).
  const maxPossibleNl = k === 2 ? 1 : k;
  const minNl = Math.min(tier.minNonlinear, maxPossibleNl);
  if (nlCount < minNl) return false;

  return true;
}

function sampleMinimalConsistentCell(patients, catalog, byMask, tier, draw, opts = {}) {
  const k = patients.length;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const bal = balancedWorlds(k);
  const allMasks = Array.from(byMask.keys());
  const halfPop = 1 << (k - 1);
  const maxAttempts = opts.maxAttempts || 160;
  const strict = opts.strict !== false;

  const halvingMasks = allMasks.filter((m) => popcountBig(m) === halfPop);
  const nonlinearHalving = halvingMasks.filter((m) =>
    byMask.get(m).some((s) => s.nonlinear)
  );
  const nonlinearAll = allMasks.filter((m) =>
    byMask.get(m).some((s) => s.nonlinear)
  );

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
      } else if (needNlNow && nonlinearHalving.length && draw() < 0.72) {
        pool = nonlinearHalving;
      } else if (k === 3 && step === 0 && needNlNow && draw() < 0.45) {
        pool = nonlinearAll;
      } else {
        pool = halvingMasks;
      }

      // Filter masks that contain wTarget and shrink rem appropriately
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

      // Fallback to allMasks if specialized pool came up empty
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

    // Realize chosen masks into diverse clinical sentences
    const usedFamilies = new Set();
    const statements = [];
    for (let i = 0; i < k; i++) {
      const bucket = byMask.get(chosenMasks[i]);
      const preferNl = statements.filter((s) => s.nonlinear).length < wantNl;
      // Prefer a family not yet used
      let filtered = bucket.filter((s) => !usedFamilies.has(s.family));
      if (!filtered.length) filtered = bucket;
      const chosenStmt = pickStatementForMask(filtered, { preferNonlinear: preferNl }, draw);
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

function sampleIrreducibleClashCell(patients, catalog, byMask, tier, draw, opts = {}) {
  const k = patients.length;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const allMasks = Array.from(byMask.keys());
  const halfPop = 1 << (k - 1);
  const maxAttempts = opts.maxAttempts || 160;
  const strict = opts.strict !== false;

  const halvingMasks = allMasks.filter((m) => popcountBig(m) === halfPop);
  const nonlinearHalving = halvingMasks.filter((m) =>
    byMask.get(m).some((s) => s.nonlinear)
  );
  const nonlinearAll = allMasks.filter((m) =>
    byMask.get(m).some((s) => s.nonlinear)
  );

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Build a (K-1)-statement independent core whose intersection has size 2 (or 1..3 for K<=3)
    const core = [];
    const used = new Set();
    let rem = full;
    let ok = true;
    const wantNl = strict ? (k === 2 ? 0 : Math.min(tier.minNonlinear, k)) : 0;
    let nlPlaced = 0;

    for (let step = 0; step < k - 1; step++) {
      const targetAfter = 1 << (k - 1 - step);
      const needNl = nlPlaced < wantNl;
      let pool = needNl && nonlinearHalving.length && draw() < 0.72
        ? nonlinearHalving
        : halvingMasks;

      const candidates = [];
      for (let i = 0; i < pool.length; i++) {
        const m = pool[i];
        if (used.has(m)) continue;
        const nextRem = rem & m;
        const nextCount = popcountBig(nextRem);
        if (nextCount === targetAfter) candidates.push(m);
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

    // Precompute every (K-2)-subset intersection of core
    const withoutJ = new Array(k - 1);
    for (let drop = 0; drop < k - 1; drop++) {
      let sub = full;
      for (let j = 0; j < k - 1; j++) {
        if (j !== drop) sub &= core[j];
      }
      withoutJ[drop] = sub;
    }

    // Find closing mask mLast disjoint from rem, yet consistent with EVERY withoutJ[drop]
    const needClosingNl = nlPlaced < wantNl;
    const searchOrder = needClosingNl && nonlinearAll.length
      ? [nonlinearAll, allMasks]
      : [allMasks];

    let closingCandidates = [];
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
      const chosenStmt = pickStatementForMask(filtered, { preferNonlinear: preferNl }, draw);
      usedFamilies.add(chosenStmt.family);
      statements.push(chosenStmt);
    }

    const shuffled = shuffle(statements, draw);
    // For K=2 clashes, nonlinear is impossible (both masks must have popcount 2), so adjust check.
    const clashTier = k === 2 ? { ...tier, minNonlinear: 0 } : tier;
    if (!meetsTierCriteria(shuffled, clashTier, k, budget, strict)) continue;

    const solved = solveLadderCell(patients, shuffled, { requireIrreducibleClash: true });
    if (solved.irreducibleClash) {
      return { statements: shuffled, solved };
    }
  }

  return null;
}

// Guaranteed algebraic fallback so generation NEVER fails for any (N, K).
function fallbackConsistentCell(patients, catalog, byMask, draw) {
  const k = patients.length;
  const result = sampleMinimalConsistentCell(
    patients, catalog, byMask, NBACK_COMPLEXITY_TIERS[1], draw,
    { maxAttempts: 200, strict: false }
  );
  if (result) return result;
  // Deterministic minimal chain: Lab P0 Stable, P0 says P1 Stable, ..., P_{k-2} says P_{k-1} Critical
  const fullCatalog = buildClinicalStatements(patients, null);
  const fullByMask = indexByMask(fullCatalog);
  const stmts = [];
  const m0 = computeMask(k, (v) => v[0] === 1);
  stmts.push(fullByMask.get(m0)[0]);
  for (let i = 0; i < k - 1; i++) {
    const sign = i === k - 2 ? -1 : 1;
    const mi = computeMask(k, (v) => v[i] === sign * v[i + 1]);
    stmts.push(fullByMask.get(mi)[0]);
  }
  const solved = solveLadderCell(patients, stmts);
  return { statements: stmts, solved };
}

function fallbackClashCell(patients, catalog, byMask, draw) {
  const k = patients.length;
  const result = sampleIrreducibleClashCell(
    patients, catalog, byMask, NBACK_COMPLEXITY_TIERS[1], draw,
    { maxAttempts: 200, strict: false }
  );
  if (result) return result;
  // Deterministic odd-parity cycle: P0=P1, P1=P2, ..., P_{k-2}=P_{k-1}, P_{k-1}=-P0
  const fullCatalog = buildClinicalStatements(patients, null);
  const fullByMask = indexByMask(fullCatalog);
  const stmts = [];
  for (let i = 0; i < k - 1; i++) {
    const mi = computeMask(k, (v) => v[i] === v[i + 1]);
    stmts.push(fullByMask.get(mi)[0]);
  }
  const mLast = computeMask(k, (v) => v[k - 1] === -v[0]);
  stmts.push(fullByMask.get(mLast)[0]);
  const solved = solveLadderCell(patients, stmts, { requireIrreducibleClash: true });
  return { statements: stmts, solved };
}

// ---------------------------------------------------------------------------
// Patient Roster Selection with Controlled Decoy Overlap
// ---------------------------------------------------------------------------

function choosePatients(k, refPatients, decoyOverlapRate, draw) {
  if (!refPatients || draw() >= decoyOverlapRate) {
    return shuffle(LADDER_ROSTER, draw).slice(0, k);
  }
  // Reuse 1..(k-1) patient names from the reference trial, shuffled into new roles
  const maxOverlap = Math.min(k - 1, refPatients.length);
  const overlapCount = Math.max(1, Math.min(maxOverlap, Math.round(k * 0.6)));
  const reused = shuffle(refPatients, draw).slice(0, overlapCount);
  const freshPool = LADDER_ROSTER.filter((name) => !refPatients.includes(name));
  const fresh = shuffle(freshPool, draw).slice(0, k - overlapCount);
  return shuffle([...reused, ...fresh], draw);
}

// ---------------------------------------------------------------------------
// Synthesize Full Match / Partial Match / Fresh Mismatch
// ---------------------------------------------------------------------------

function synthesizeFullMatch(refTrial, tier, draw) {
  const k = refTrial.nback.premiseCount;
  const budget = ladderBudgetForPremises(k);
  const curPatients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
  const catalog = buildClinicalStatements(curPatients, tier.allowedFamilies);
  const byMask = indexByMask(catalog);
  const fullCatalog = buildClinicalStatements(curPatients, null);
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
        { avoidFamily: forceRewrite ? refStmt.family : null },
        draw
      );
      rewritten.push(stmt);
    }

    if (!allFound) continue;
    const shuffled = shuffle(rewritten, draw);
    const stats = statementStats(shuffled);
    if (stats.words > budget.maxWords || stats.chars > budget.maxChars) continue;

    const solved = solveLadderCell(curPatients, shuffled);
    if (!solved.certified) continue;

    const alignment = analyzeLadderAlignment(refTrial.nback.statements, shuffled, k);
    if (alignment.isFullMatch) {
      return { patients: curPatients, statements: shuffled, solved, alignment };
    }
  }

  return null;
}

function synthesizePartialMatch(refTrial, wantClash, tier, draw) {
  const k = refTrial.nback.premiseCount;
  const full = allWorldsMask(k);
  const budget = ladderBudgetForPremises(k);
  const curPatients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
  const catalog = buildClinicalStatements(curPatients, tier.allowedFamilies);
  const byMask = indexByMask(catalog);
  const allMasks = Array.from(byMask.keys());

  // Only attempt structural partial copy when consistency matches OR when replacing >= 1 statement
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
        { avoidFamily: draw() < tier.rewriteRate ? refStmt.family : null },
        draw
      );
      keptStmts.push(stmt);
    }

    if (!ok || rem === 0n) continue;

    // Complete the remaining (k - keepCount) statements
    const need = k - keepCount;
    let added = null;

    if (need === 1) {
      if (wantClash) {
        // Need closing mask disjoint from rem yet consistent with every (k-2) subset of keptMasks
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
          added = [pickStatementForMask(byMask.get(mLast), {}, draw)];
        }
      } else {
        // Consistent minimal completion: pick balanced world in rem and a mask narrowing rem to {w}
        const balInRem = balancedWorlds(k).filter((w) => (rem >> BigInt(w)) & 1n);
        if (balInRem.length) {
          const wTarget = pick(balInRem, draw);
          const targetBit = 1n << BigInt(wTarget);
          const cands = allMasks.filter(
            (m) => !usedMasks.has(m) && (rem & m) === targetBit
          );
          if (cands.length) {
            const mLast = pick(cands, draw);
            added = [pickStatementForMask(byMask.get(mLast), {}, draw)];
          }
        }
      }
    }

    if (!added) continue;

    const candidate = shuffle([...keptStmts, ...added], draw);
    const stats = statementStats(candidate);
    if (stats.words > budget.maxWords || stats.chars > budget.maxChars) continue;

    const solved = solveLadderCell(curPatients, candidate, { requireIrreducibleClash: wantClash });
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
  return [
    ...nb.alignment.lineMatches,
    nb.isConsistent,
    nb.isFullMatch,
  ];
}

export function evaluateLadderDecisions(trial, decisions) {
  const nb = trial.nback;
  const k = nb.premiseCount;
  const expected = nb.expectedDecisions;
  const total = expected.length; // k + 2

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
// LadderNBackDeck — Trial Stream Generator
// ---------------------------------------------------------------------------

export class LadderNBackDeck {
  constructor(nBack = DEFAULT_NBACK, premiseCount = DEFAULT_PREMISES, draw = Math.random) {
    this.nBack = clampNBack(nBack);
    this.premiseCount = clampPremises(premiseCount);
    this.draw = typeof draw === 'function' ? draw : Math.random;
    this.tier = NBACK_COMPLEXITY_TIERS[this.nBack];
    this.history = [];
    this.recentFullMatches = 0;
  }

  next() {
    const trialNumber = this.history.length + 1;
    const isEncoding = trialNumber <= this.nBack;
    const refTrial = isEncoding ? null : this.history[this.history.length - this.nBack];
    const refNumber = refTrial ? refTrial.nback.trialNumber : null;
    const k = this.premiseCount;
    const tier = this.tier;
    const draw = this.draw;

    let built = null;

    if (isEncoding) {
      const wantClash = draw() < tier.clashRate;
      const prevPatients = this.history.length
        ? this.history[this.history.length - 1].nback.patients
        : null;
      const patients = choosePatients(k, prevPatients, tier.decoyOverlapRate * 0.5, draw);
      const catalog = buildClinicalStatements(patients, tier.allowedFamilies);
      const byMask = indexByMask(catalog);

      const sampled = wantClash
        ? (sampleIrreducibleClashCell(patients, catalog, byMask, tier, draw) ||
           fallbackClashCell(patients, catalog, byMask, draw))
        : (sampleMinimalConsistentCell(patients, catalog, byMask, tier, draw) ||
           fallbackConsistentCell(patients, catalog, byMask, draw));

      built = {
        patients,
        statements: sampled.statements,
        solved: sampled.solved,
        alignment: null,
      };
    } else {
      // Decide target match structure: ~34% full K/K match (avoid 3 full matches in a row)
      const wantFullMatch = this.recentFullMatches < 2 && draw() < 0.34;
      if (wantFullMatch) {
        built = synthesizeFullMatch(refTrial, tier, draw);
      }

      if (!built) {
        const wantClash = draw() < tier.clashRate;
        // ~45% chance of structured partial match (high relational lure), else fresh cell
        if (draw() < 0.45) {
          built = synthesizePartialMatch(refTrial, wantClash, tier, draw);
        }

        if (!built) {
          for (let tries = 0; tries < 6 && !built; tries++) {
            const patients = choosePatients(k, refTrial.nback.patients, tier.decoyOverlapRate, draw);
            const catalog = buildClinicalStatements(patients, tier.allowedFamilies);
            const byMask = indexByMask(catalog);
            const sampled = wantClash
              ? (sampleIrreducibleClashCell(patients, catalog, byMask, tier, draw) ||
                 fallbackClashCell(patients, catalog, byMask, draw))
              : (sampleMinimalConsistentCell(patients, catalog, byMask, tier, draw) ||
                 fallbackConsistentCell(patients, catalog, byMask, draw));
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
      },
    };

    this.history.push(trial);
    return trial;
  }
}

export function makeLadderNBackDeck(
  nBack = DEFAULT_NBACK,
  premiseCount = DEFAULT_PREMISES,
  draw = Math.random
) {
  return new LadderNBackDeck(nBack, premiseCount, draw);
}

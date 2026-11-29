// Binary cross-checks for graph scenarios and reversible two-/three-chart
// relations for clinical ward cases. Six disputed charts have 64 possible filings.

import { attachUncertainty, createRng, shuffle } from './case-layout.js';
import { buildClinicalGraph } from './case-graph.js';

export const CLAUSE_OPS = Object.freeze([
  { id: 'eq', symbol: '=', eval: (a, b) => a === b },
  { id: 'neq', symbol: '≠', eval: (a, b) => a !== b },
  { id: 'imp', symbol: '⇒', eval: (a, b) => !a || !!b },
  { id: 'or', symbol: 'or', eval: (a, b) => !!a || !!b },
  { id: 'nand', symbol: 'not both', eval: (a, b) => !(a && b) },
]);

const OP_BY_ID = Object.freeze(Object.fromEntries(CLAUSE_OPS.map((o) => [o.id, o])));

export function evalClauseOnWorld(clause, worldMask) {
  const bitA = (worldMask >> clause.aIdx) & 1;
  if (clause.opId === 'observation') return Boolean(bitA) === clause.matchesPrinted;
  const bitB = (worldMask >> clause.bIdx) & 1;
  if (clause.cIdx !== undefined) {
    const swaps = 3 - bitA - bitB - ((worldMask >> clause.cIdx) & 1);
    switch (clause.opId) {
      case 'odd': return swaps % 2 === 1;
      case 'even': return swaps % 2 === 0;
      case 'mostCorrect': return swaps <= 1;
      case 'mostSwapped': return swaps >= 2;
    }
  }
  const aLit = clause.aNeg ? 1 - bitA : bitA;
  const bLit = clause.bNeg ? 1 - bitB : bitB;
  return OP_BY_ID[clause.opId].eval(aLit, bLit);
}

function clauseWorldMask(clause, activeIndices) {
  const n = activeIndices.length;
  const total = 1 << n;
  let mask = 0n;
  for (let sub = 0; sub < total; sub++) {
    let fullWorld = 0b111111;
    for (let k = 0; k < n; k++) {
      if (((sub >> k) & 1) === 0) fullWorld &= ~(1 << activeIndices[k]);
    }
    if (evalClauseOnWorld(clause, fullWorld)) {
      mask |= 1n << BigInt(sub);
    }
  }
  return mask;
}

/**
 * Verify that `clauses` uniquely determine `trueSubWorld` AND satisfy strict Target-ID Minimality:
 * dropping ANY single clause admits at least one alternate world whose evaluated target set has
 * the EXACT SAME SIZE as `trueTargets` but is a DIFFERENT set.
 */
export function verifyClausesTargetMinimal(clauses, activeIndices, trueSubWorld, altSameSizeDiffMask) {
  if (altSameSizeDiffMask === 0n) return false;
  const total = 1 << activeIndices.length;
  const allMask = (1n << BigInt(total)) - 1n;
  const masks = clauses.map((c) => c.mask ?? clauseWorldMask(c, activeIndices));

  let fullConj = allMask;
  for (const m of masks) fullConj &= m;
  const expected = 1n << BigInt(trueSubWorld);
  if (fullConj !== expected) return false;

  for (let skip = 0; skip < masks.length; skip++) {
    let partial = allMask;
    for (let i = 0; i < masks.length; i++) {
      if (i !== skip) partial &= masks[i];
    }
    if ((partial & altSameSizeDiffMask) === 0n) {
      return false;
    }
  }
  return true;
}

export function formatCrossCheck(clause, records) {
  const recA = records[clause.aIdx];
  const recB = records[clause.bIdx];
  const labelA = recA.label;
  const labelB = recB.label;

  if (clause.opId === 'eq') {
    return {
      aIdx: clause.aIdx,
      bIdx: clause.bIdx,
      opId: clause.opId,
      aNeg: false,
      bNeg: false,
      symbol: '=',
      text: `${labelA} and ${labelB} either both hold as printed or both are flipped.`,
      shortText: `${recA.shortLabel} = ${recB.shortLabel}`,
    };
  }
  if (clause.opId === 'neq') {
    return {
      aIdx: clause.aIdx,
      bIdx: clause.bIdx,
      opId: clause.opId,
      aNeg: false,
      bNeg: false,
      symbol: '≠',
      text: `Exactly one of ${labelA} or ${labelB} holds as printed (the other is flipped).`,
      shortText: `${recA.shortLabel} ≠ ${recB.shortLabel}`,
    };
  }
  if (clause.opId === 'imp') {
    const lhs = clause.aNeg ? `${labelA} is flipped` : `${labelA} holds as printed`;
    const rhs = clause.bNeg ? `${labelB} is flipped` : `${labelB} holds as printed`;
    return {
      aIdx: clause.aIdx,
      bIdx: clause.bIdx,
      opId: clause.opId,
      aNeg: clause.aNeg,
      bNeg: clause.bNeg,
      symbol: '⇒',
      text: `If ${lhs}, then ${rhs}.`,
      shortText: `${clause.aNeg ? '¬' : ''}${recA.shortLabel} ⇒ ${clause.bNeg ? '¬' : ''}${recB.shortLabel}`,
    };
  }
  if (clause.opId === 'or') {
    const lhs = clause.aNeg ? `${labelA} is flipped` : `${labelA} holds as printed`;
    const rhs = clause.bNeg ? `${labelB} is flipped` : `${labelB} holds as printed`;
    return {
      aIdx: clause.aIdx,
      bIdx: clause.bIdx,
      opId: clause.opId,
      aNeg: clause.aNeg,
      bNeg: clause.bNeg,
      symbol: 'or',
      text: `At least one is true: ${lhs}, or ${rhs}.`,
      shortText: `${clause.aNeg ? '¬' : ''}${recA.shortLabel} or ${clause.bNeg ? '¬' : ''}${recB.shortLabel}`,
    };
  }
  const lhs = clause.aNeg ? `${labelA} is flipped` : `${labelA} holds as printed`;
  const rhs = clause.bNeg ? `${labelB} is flipped` : `${labelB} holds as printed`;
  return {
    aIdx: clause.aIdx,
    bIdx: clause.bIdx,
    opId: clause.opId,
    aNeg: clause.aNeg,
    bNeg: clause.bNeg,
    symbol: 'not both',
    text: `Cannot both be true: ${lhs}, and ${rhs}.`,
    shortText: `not both (${clause.aNeg ? '¬' : ''}${recA.shortLabel}, ${clause.bNeg ? '¬' : ''}${recB.shortLabel})`,
  };
}

function precomputePairCandidates(aIdx, bIdx, trueWorld, activeIndices) {
  const bitA = (trueWorld >> aIdx) & 1;
  const bitB = (trueWorld >> bIdx) & 1;
  const sym =
    bitA === bitB
      ? { aIdx, bIdx, opId: 'eq', aNeg: false, bNeg: false }
      : { aIdx, bIdx, opId: 'neq', aNeg: false, bNeg: false };
  sym.mask = clauseWorldMask(sym, activeIndices);

  const asym = [];
  for (const opId of ['imp', 'or', 'nand']) {
    for (const aNeg of [false, true]) {
      for (const bNeg of [false, true]) {
        const c = { aIdx, bIdx, opId, aNeg, bNeg };
        if (evalClauseOnWorld(c, trueWorld)) {
          c.mask = clauseWorldMask(c, activeIndices);
          asym.push(c);
        }
      }
    }
  }
  return { sym, asym, all: [sym, ...asym] };
}

/**
 * Fast constructive search for a connected coupled 2-SAT system over `pairs` that:
 *  - uniquely satisfies `trueSubWorld`,
 *  - uses balanced operators (mix of =/!= and =>/or/not both),
 *  - satisfies strict target-ID minimality (`verifyClausesTargetMinimal`).
 */
export function findMinimalCoupledSystem(rng, pairs, trueWorldMask, activeIndices, trueSubWorld, altSameSizeDiffMask, minDistinctOps) {
  const total = 1 << activeIndices.length;
  const allMask = (1n << BigInt(total)) - 1n;
  const expected = 1n << BigInt(trueSubWorld);
  const pools = pairs.map(([a, b]) => precomputePairCandidates(a, b, trueWorldMask, activeIndices));

  // Strategy A (instant exact): pick (N-1) spanning edges as eq/neq (or mix) + 1..2 closing asymmetric clauses.
  // Because N-1 eq/neq edges cut 64 worlds down to {trueSubWorld, ~trueSubWorld},
  // ANY asymmetric clause that rules out ~trueSubWorld immediately yields unique satisfiability!
  // We also test replacing 1 or 2 eq/neq edges with asymmetric clauses for richer operator variety.
  const nEdges = pairs.length;
  const tryOrder = shuffle(rng, Array.from({ length: nEdges }, (_, i) => i));

  // Pattern 1: 1 asymmetric closing edge + (nEdges - 1) eq/neq edges (on 3-cycle or 6-cycle)
  // Pattern 2: 2-3 asymmetric edges + remaining eq/neq edges (richer 2-SAT coupling)
  const trials = nEdges <= 3 ? 45 : 75;
  for (let t = 0; t < trials; t++) {
    const asymCount = nEdges <= 3 ? (t < 20 ? 1 : 2) : (t < 30 ? 2 : t < 55 ? 3 : 1);
    const chosenIndices = shuffle(rng, tryOrder);
    const asymPositions = new Set(chosenIndices.slice(0, asymCount));

    const chosen = new Array(nEdges);
    let conj = allMask;
    const opsUsed = new Set();

    // Place symmetric edges first to prune world space cleanly
    for (let i = 0; i < nEdges; i++) {
      if (!asymPositions.has(i)) {
        const c = pools[i].sym;
        chosen[i] = c;
        conj &= c.mask;
        opsUsed.add(c.opId);
      }
    }

    // Now pick asymmetric edges that strictly eliminate remaining wrong worlds
    let failed = false;
    for (const i of asymPositions) {
      const remainingWrong = conj & ~expected;
      const cands = pools[i].asym.filter((c) => (remainingWrong & ~c.mask) !== 0n);
      const pickPool = cands.length ? cands : pools[i].asym;
      // Prefer operators not yet used for diversity
      const fresh = pickPool.filter((c) => !opsUsed.has(c.opId));
      const src = fresh.length ? fresh : pickPool;
      const c = src[Math.floor(rng() * src.length)];
      if (!c) { failed = true; break; }
      chosen[i] = c;
      conj &= c.mask;
      opsUsed.add(c.opId);
    }

    if (failed || conj !== expected) continue;
    if (opsUsed.size < minDistinctOps) continue;

    if (verifyClausesTargetMinimal(chosen, activeIndices, trueSubWorld, altSameSizeDiffMask)) {
      return chosen;
    }
  }

  return null;
}

// Each shape specifies two-chart comparisons, three-chart parity checks, and
// three-chart majority checks. Every statement can be independently reversed
// without sacrificing unique solvability. This prevents the format of a clue
// from giving away what it says, even on repeated exposure to the same layout.
// Letters denote positions in a shuffled list, never fixed chart identities.
// Several connected arrangements support each mix of relations; relabelling
// them also varies which of the two wings a cross-check must reconcile.
const wardDesigns = {
  3: [
    {pairs:['AB','AC'], parity:['ABC']},
    {pairs:['AB','AC'], majority:['ABC']},
  ],
  6: [
    {pairs:['AB','CD','BF','AE'], parity:['DEF','CDF']},
    {pairs:['CE','BE','DF','AB'], parity:['CEF','ADF']},
    {pairs:['AF','AC','BD','DE'], parity:['BDF','CEF']},
    {pairs:['CD','AF','AC'], parity:['ADE','ABE','BDF']},
    {pairs:['AD','BF','CD'], parity:['CEF','ACE','ABD']},
    {pairs:['CE','AF','CF'], parity:['ADF','BDF','ABE']},
    {pairs:['EF','AD','CF'], parity:['CDE','ABC'], majority:['BEF']},
    {pairs:['AF','BE','AE'], parity:['BCF','ACD'], majority:['ABD']},
    {pairs:['DE','AD','CF'], parity:['BDE','BEF'], majority:['ACD']},
    {pairs:['AF','DF'], parity:['BCD','BDE','BCE','ACD']},
    {pairs:['CD','AC'], parity:['BCF','DEF','ADF','BCE']},
    {pairs:['BE','CE'], parity:['ADF','BCD','BEF','ABF']},
    {pairs:['BD','CD'], parity:['ABF','BCF','AEF'], majority:['CDE']},
    {pairs:['AE','CF'], parity:['ADE','BDE','CDE'], majority:['BCF']},
    {pairs:['AC','AE'], parity:['ABC','ABD','BDF'], majority:['AEF']},
    {pairs:['CF','DE'], parity:['ABF','ACE'], majority:['ACF','BDE']},
    {pairs:['CF','BD'], parity:['ADF','ABE'], majority:['CEF','ABD']},
  ],
};
const relationGroups = ['pairs', 'parity', 'majority'];
export const WARD_RELATION_SHAPES = Object.freeze(Object.fromEntries(
  Object.entries(wardDesigns).map(([size, designs]) => {
    const shapes = new Map();
    for (const design of designs) {
      const counts = relationGroups.map(group => design[group]?.length ?? 0);
      shapes.set(counts.join('/'), counts);
    }
    return [size, [...shapes.values()]];
  })
));

const wardLayouts = new Map();
const bitCount = n => {
  let count = 0;
  while (n) { n &= n - 1; count++; }
  return count;
};

function compileWardLayout(rows, size) {
  const count = 1 << size;
  const inverse = new Int8Array(count).fill(-1);
  let connected = 1;
  for (let i = 0; i < size; i++) {
    if (rows.filter(row => row.mask & (1 << i)).length < 2) return null;
    for (const row of rows) if (row.mask & connected) connected |= row.mask;
  }
  if (connected !== count - 1) return null;
  for (let world = 0; world < count; world++) {
    const observed = rows.reduce((signature, row, i) => {
      const holds = row.majority ? row.counts[world] >= 2 : row.counts[world] % 2 === 1;
      return signature | (Number(holds) << i);
    }, 0);
    if (inverse[observed] !== -1) return null;
    inverse[observed] = world;
  }
  const signatures = new Uint8Array(count);
  inverse.forEach((world, signature) => { signatures[world] = signature; });
  return { rows, inverse, signatures };
}

function wardLayoutBank(size) {
  if (wardLayouts.has(size)) return wardLayouts.get(size);
  const count = 1 << size;
  const indices = Array.from({length:size}, (_, i) => i);
  const rowCache = new Map(), bank = [], seen = new Set();
  const rng = createRng(99391 + size);
  function relation(subjects, majority) {
    const mask = subjects.reduce((bits, i) => bits | (1 << i), 0);
    const key = mask + (majority ? count : 0);
    if (!rowCache.has(key)) {
      const counts = Uint8Array.from({length:count}, (_, world) => bitCount(mask & world));
      rowCache.set(key, {key, mask, subjects, counts, majority});
    }
    return rowCache.get(key);
  }
  for (const design of wardDesigns[size]) {
    let accepted = 0;
    for (let attempt = 0; attempt < 48 && accepted < (size === 3 ? 3 : 16); attempt++) {
      const labels = shuffle(rng, indices);
      const rows = relationGroups.flatMap(group => (design[group] ?? []).map(subjects => {
        const mapped = [...subjects].map(letter => labels[letter.charCodeAt(0) - 65]);
        return relation(mapped, group === 'majority');
      }));
      const key = rows.map(row => row.key).sort((a,b) => a-b).join('/');
      if (seen.has(key)) continue;
      const layout = compileWardLayout(rows, size);
      if (!layout) throw new Error('Unusable ward chart relation design: ' + key);
      bank.push(layout);
      seen.add(key);
      accepted++;
    }
  }
  wardLayouts.set(size, bank);
  return bank;
}

export function findWardRelations(rng, active, truth, alternatives, preferred = alternatives) {
  const size = active.length;
  const bank = wardLayoutBank(size);
  // Materialise only clinically meaningful alternate worlds; each index is a
  // different, outright patient call using complete, consistent observations.
  const quality = Uint8Array.from({length: 1 << size}, (_, world) => {
    const bit = 1n << BigInt(world);
    if (preferred & bit) return 2;
    return alternatives & bit ? 1 : 0;
  });
  let best, bestQuality = -1;
  for (const layout of shuffle(rng, bank)) {
    const signature = layout.signatures[truth];
    let total = 0;
    for (let i = 0; i < size; i++) {
      const value = quality[layout.inverse[signature ^ (1 << i)]];
      if (!value) { total = -1; break; }
      total += value;
    }
    if (total > bestQuality) { best = layout; bestQuality = total; }
    if (total === size * 2) break;
  }
  if (!best) return null;
  const signature = best.signatures[truth];
  return best.rows.map((row, i) => {
    const positive = Boolean(signature & (1 << i));
    const [aIdx,bIdx,cIdx] = row.subjects.map(j => active[j]);
    if (cIdx === undefined) return {aIdx, bIdx, aNeg:false, bNeg:false, opId:positive ? 'neq' : 'eq'};
    // A parity of three correct charts has the opposite parity of swaps.
    const opId = row.majority ? (positive ? 'mostCorrect' : 'mostSwapped') : (positive ? 'even' : 'odd');
    return {aIdx,bIdx,cIdx,opId};
  });
}

export function synthesizeEpistemicLogic(rng, baseRecords, family, params, tierDisputedCount) {
  if (tierDisputedCount === 0) {
    const graph = buildClinicalGraph(baseRecords, 0b111111);
    const targets = family.evaluate(graph, params);
    if (targets.length < 1 || targets.length > 4) return null;
    return {
      records: baseRecords,
      trueWorldMask: 0b111111,
      trueTargets: targets,
      crossChecks: [],
    };
  }

  // Tier 4 (Easy): 1 disputed record settled by 1 symmetric = / != against a confirmed anchor
  if (tierDisputedCount === 1) {
    const orderIdx = shuffle(rng, [0, 1, 2, 3, 4, 5]);
    for (const dIdx of orderIdx) {
      const trueBit = rng() < 0.5 ? 1 : 0;
      const records = baseRecords.map((r, i) => (i === dIdx ? attachUncertainty(rng, r, trueBit) : r));
      const trueMask = trueBit === 1 ? 0b111111 : 0b111111 & ~(1 << dIdx);
      const altMask = trueMask ^ (1 << dIdx);

      const trueTargets = family.evaluate(buildClinicalGraph(records, trueMask), params);
      const altTargets = family.evaluate(buildClinicalGraph(records, altMask), params);
      if (trueTargets.length < 1 || trueTargets.length > 4) continue;
      if (trueTargets.join(',') === altTargets.join(',')) continue;

      const confirmedIndices = [0, 1, 2, 3, 4, 5].filter((i) => i !== dIdx);
      const anchorIdx = confirmedIndices[Math.floor(rng() * confirmedIndices.length)];
      const opId = trueBit === 1 ? 'eq' : 'neq';
      const clause =
        rng() < 0.5
          ? { aIdx: anchorIdx, bIdx: dIdx, opId, aNeg: false, bNeg: false }
          : { aIdx: dIdx, bIdx: anchorIdx, opId, aNeg: false, bNeg: false };

      return {
        records,
        trueWorldMask: trueMask,
        trueTargets,
        crossChecks: [formatCrossCheck(clause, records)],
      };
    }
    return null;
  }

  // Tier 5 (Medium: 3 disputed) or Tier 6 (Hard: 6 disputed)
  const activeIndices =
    tierDisputedCount === 6
      ? [0, 1, 2, 3, 4, 5]
      : shuffle(rng, [0, 1, 2, 3, 4, 5]).slice(0, 3).sort((a, b) => a - b);

  let trueWorldMask = 0b111111;
  let trueSubWorld = 0;
  const records = baseRecords.map((r, i) => {
    const pos = activeIndices.indexOf(i);
    if (pos === -1) return r;
    const bit = rng() < 0.5 ? 1 : 0;
    if (bit === 0) trueWorldMask &= ~(1 << i);
    else trueSubWorld |= 1 << pos;
    return attachUncertainty(rng, r, bit);
  });

  const totalWorlds = 1 << activeIndices.length;
  const worldTargetKeys = new Array(totalWorlds);
  const worldTargetSizes = new Array(totalWorlds);
  let trueTargets = null;

  for (let sub = 0; sub < totalWorlds; sub++) {
    let fullWorld = 0b111111;
    for (let k = 0; k < activeIndices.length; k++) {
      if (((sub >> k) & 1) === 0) fullWorld &= ~(1 << activeIndices[k]);
    }
    const t = family.evaluate(buildClinicalGraph(records, fullWorld), params);
    worldTargetKeys[sub] = t.join(',');
    worldTargetSizes[sub] = t.length;
    if (sub === trueSubWorld) trueTargets = t;
  }

  if (!trueTargets || trueTargets.length < 1 || trueTargets.length > 4) return null;
  const trueKey = trueTargets.join(',');
  const trueSize = trueTargets.length;

  let altSameSizeDiffMask = 0n;
  for (let sub = 0; sub < totalWorlds; sub++) {
    if (sub !== trueSubWorld && worldTargetSizes[sub] === trueSize && worldTargetKeys[sub] !== trueKey) {
      altSameSizeDiffMask |= 1n << BigInt(sub);
    }
  }
  if (altSameSizeDiffMask === 0n) return null;

  const ring = shuffle(rng, activeIndices);
  const pairSets =
    tierDisputedCount === 3
      ? [
          [
            [ring[0], ring[1]],
            [ring[1], ring[2]],
            [ring[2], ring[0]],
          ],
        ]
      : [
          // Single connected 6-node cycle (6 clauses)
          [
            [ring[0], ring[1]],
            [ring[1], ring[2]],
            [ring[2], ring[3]],
            [ring[3], ring[4]],
            [ring[4], ring[5]],
            [ring[5], ring[0]],
          ],
          // Single connected 6-node cycle + 1 chord (7 clauses)
          [
            [ring[0], ring[1]],
            [ring[1], ring[2]],
            [ring[2], ring[3]],
            [ring[3], ring[4]],
            [ring[4], ring[5]],
            [ring[5], ring[0]],
            [ring[0], ring[3]],
          ],
        ];

  const minDistinctOps = tierDisputedCount === 6 ? 3 : 2;
  for (const pairs of pairSets) {
    const chosen = findMinimalCoupledSystem(
      rng,
      pairs,
      trueWorldMask,
      activeIndices,
      trueSubWorld,
      altSameSizeDiffMask,
      minDistinctOps
    );
    if (chosen) {
      return {
        records,
        trueWorldMask,
        trueTargets,
        crossChecks: shuffle(rng, chosen).map((c) => formatCrossCheck(c, records)),
      };
    }
  }

  return null;
}

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const BANNED_COPY = /\b(invert(?:ed|ing)?|inversion|echo|breach|safe|threat|dossier|friend|foe|spy|double|foreigner)\b/i;

function makeRng(seed = 20261201) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let mod;
test.before(async () => {
  const href = pathToFileURL(path.resolve(__dirname, '../medical-games/ladder-nback.js')).href;
  mod = await import(href);
});

test('1. Semantic alignment detects cross-family equivalence & patient renaming across K=2..6', () => {
  for (const k of [2, 3, 4, 5, 6]) {
    const pRef = mod.LADDER_ROSTER.slice(0, k);
    const pCur = mod.LADDER_ROSTER.slice(10 - k, 10).reverse();
    const catRef = mod.buildClinicalStatements(pRef);
    const catCur = mod.buildClinicalStatements(pCur);

    // Pick K distinct masks from ref, permute along a non-trivial bijection phi
    const deck = mod.makeLadderNBackDeck(1, k, makeRng(100 + k));
    const t1 = deck.next();
    const phi = Array.from({ length: k }, (_, i) => (i + 1) % k);

    const curByMask = new Map();
    for (const s of catCur) {
      if (!curByMask.has(s.mask)) curByMask.set(s.mask, []);
      curByMask.get(s.mask).push(s);
    }

    const mappedCur = t1.nback.statements.map((refStmt) => {
      const m = mod.permuteMask(refStmt.mask, phi, k);
      const bucket = curByMask.get(m);
      assert.ok(bucket && bucket.length > 0, `K=${k}: expected rewritten statement for permuted mask`);
      const diffFam = bucket.find((s) => s.family !== refStmt.family);
      return diffFam || bucket[0];
    });

    const align = mod.analyzeLadderAlignment(t1.nback.statements, mappedCur.reverse(), k);
    assert.equal(align.isFullMatch, true, `K=${k}: permuted & reversed statements must be full match`);
    assert.equal(align.matchedCount, k);
    assert.deepEqual(align.lineMatches, new Array(k).fill(true));
  }
});

test('2. Ontological Worlds No-first tie-breaking prefers earliest No on tied alignments', () => {
  const patients = ['Nadia', 'Caleb', 'Priya'];
  const cat = mod.buildClinicalStatements(patients);
  const find = (text) => {
    const s = cat.find((x) => x.text === text);
    assert.ok(s, `missing statement: ${text}`);
    return s;
  };

  // Ref has 1 positive unary ("Nadia is Normoxic"), cur has 3 positive unaries.
  // Bijection mapping Ref Nadia -> Cur Priya gives lineMatches = [false, false, true] (earliest No at line 1, line 2!)
  // Bijection mapping Ref Nadia -> Cur Nadia gives [true, false, false].
  // No-first tie-breaking MUST pick [false, false, true]!
  const ref = [
    find('Lab: Nadia is Normoxic.'),
    find('Lab: Caleb is Hypoxic.'),
    find('Nadia says Priya is Hypoxic.'),
  ];
  const cur = [
    find('Lab: Nadia is Normoxic.'),
    find('Lab: Caleb is Normoxic.'),
    find('Lab: Priya is Normoxic.'),
  ];
  const align = mod.analyzeLadderAlignment(ref, cur, 3);
  assert.equal(align.matchedCount, 1);
  assert.deepEqual(align.lineMatches, [false, false, true]);
});

test('3. All N in [1..6] x K in [1..6] generate solver-certified trials within strict budgets', () => {
  const t0 = Date.now();
  for (let k = mod.MIN_PREMISES; k <= mod.MAX_PREMISES; k++) {
    const budget = mod.ladderBudgetForPremises(k);
    const expectedCalls = mod.ladderCallCountForPremises(k);
    for (let n = mod.MIN_NBACK; n <= mod.MAX_NBACK; n++) {
      const expectedVars = mod.ladderVarCountForPremises(k, n);
      const deck = mod.makeLadderNBackDeck(n, k, makeRng(n * 1000 + k * 37));
      const trialsPerConfig = n + 8;

      for (let i = 0; i < trialsPerConfig; i++) {
        const trial = deck.next();
        const nb = trial.nback;
        const ev = trial.evidence;

        assert.equal(ev.mode, 'climb-the-ladder');
        assert.equal(ev.order, '', 'Climb the Ladder must have empty intro banner');
        assert.equal(ev.premiseCount, k);
        assert.equal(ev.varCount, expectedVars);
        assert.equal(ev.nBack, n);
        assert.equal(ev.statements.length, k);
        assert.equal(nb.patients.length, expectedVars);

        // Encoding vs scored
        if (i < n) {
          assert.equal(nb.isEncoding, true);
          assert.equal(nb.expectedDecisions.length, 0);
        } else {
          assert.equal(nb.isEncoding, false);
          assert.equal(nb.expectedDecisions.length, expectedCalls);
          assert.equal(nb.refNumber, i + 1 - n);

          // Re-verify alignment independently
          const refTrial = deck.history[i - n];
          const recheck = mod.analyzeLadderAlignment(refTrial.nback.statements, nb.statements, expectedVars);
          assert.deepEqual(recheck.lineMatches, nb.alignment.lineMatches);
          assert.equal(recheck.isFullMatch, nb.isFullMatch);
        }

        // Strict solver certification (either minimal consistent balanced world OR irreducible clash)
        const reSolved = mod.solveLadderCell(nb.patients, nb.statements, {
          requireIrreducibleClash: !nb.isConsistent,
        });
        assert.equal(reSolved.distinctMasks, true, `N=${n},K=${k},#${i + 1}: masks must be distinct`);
        if (nb.isConsistent) {
          assert.equal(reSolved.minimalConsistent, true, `N=${n},K=${k},#${i + 1}: must be strictly minimal consistent`);
          if (k >= 2) {
            assert.equal(reSolved.uniqueWorldBalanced, true, `N=${n},K=${k},#${i + 1}: unique world must be balanced`);
          } else {
            assert.ok(
              reSolved.solutions.length > 0 && reSolved.solutions.length < (1 << expectedVars),
              `N=${n},K=1,#${i + 1}: single premise must be strictly contingent`
            );
          }
        } else {
          assert.equal(reSolved.irreducibleClash, true, `N=${n},K=${k},#${i + 1}: clash must be irreducible across all ${k} premises`);
        }

        // Word & char budgets + zero banned copy
        assert.ok(
          ev.words <= budget.maxWords,
          `N=${n},K=${k},#${i + 1}: words ${ev.words} > ${budget.maxWords} (${ev.statements.join(' | ')})`
        );
        assert.ok(
          ev.chars <= budget.maxChars,
          `N=${n},K=${k},#${i + 1}: chars ${ev.chars} > ${budget.maxChars} (${ev.statements.join(' | ')})`
        );
        for (const line of ev.statements) {
          assert.equal(BANNED_COPY.test(line), false, `Banned word in line: "${line}"`);
        }
      }
    }
  }
  const elapsedMs = Date.now() - t0;
  assert.ok(elapsedMs < 12000, `Expected fast synthesis across all 36 (N,K) configs, took ${elapsedMs}ms`);
});

test('4. Decision evaluator scores exact calls cleanly across K=1..6', () => {
  for (let k = mod.MIN_PREMISES; k <= mod.MAX_PREMISES; k++) {
    const expectedCalls = mod.ladderCallCountForPremises(k);
    const deck = mod.makeLadderNBackDeck(1, k, makeRng(555 + k));
    deck.next(); // encoding
    const scored = deck.next();
    const expected = scored.nback.expectedDecisions;
    assert.equal(expected.length, expectedCalls);

    const perfectEval = mod.evaluateLadderDecisions(scored, expected);
    assert.equal(perfectEval.perfect, true);
    assert.equal(perfectEval.correctCount, expectedCalls);
    assert.equal(perfectEval.lineCorrectCount, k);

    const flipped = expected.slice();
    flipped[0] = !flipped[0];
    const missEval = mod.evaluateLadderDecisions(scored, flipped);
    assert.equal(missEval.perfect, false);
    assert.equal(missEval.correctCount, expectedCalls - 1);
    assert.equal(missEval.lineResults[0], false);
  }
});

test('5. Nonlinear relational density and clash mix are active across 1-back to 6-back', () => {
  const nlRate = (nBack) => {
    const deck = mod.makeLadderNBackDeck(nBack, 3, makeRng(8080 + nBack));
    let nlStmts = 0;
    let totalStmts = 0;
    let clashes = 0;
    let fullMatches = 0;
    const totalTrials = nBack + 24;
    for (let i = 0; i < totalTrials; i++) {
      const t = deck.next();
      totalStmts += t.nback.statements.length;
      nlStmts += t.nback.statements.filter((s) => s.nonlinear).length;
      if (!t.nback.isConsistent) clashes++;
      if (!t.nback.isEncoding && t.nback.isFullMatch) fullMatches++;
    }
    return { nlFrac: nlStmts / totalStmts, clashes, fullMatches };
  };

  const r1 = nlRate(1);
  const r6 = nlRate(6);
  assert.ok(r6.nlFrac > r1.nlFrac, `6-back nonlinear density (${r6.nlFrac.toFixed(2)}) should exceed 1-back (${r1.nlFrac.toFixed(2)})`);
  assert.ok(r1.clashes >= 2 && r6.clashes >= 4, `Expected active clash trials in 1-back (${r1.clashes}) & 6-back (${r6.clashes})`);
  assert.ok(r1.fullMatches >= 2 && r6.fullMatches >= 2, `Expected full K/K match trials in 1-back (${r1.fullMatches}) & 6-back (${r6.fullMatches})`);
});

test('6. Zero unary premises (arity >= 2 everywhere) enforced across all N in [2..6] x K in [1..6]', () => {
  for (let k = mod.MIN_PREMISES; k <= mod.MAX_PREMISES; k++) {
    for (let n = 2; n <= mod.MAX_NBACK; n++) {
      const deck = mod.makeLadderNBackDeck(n, k, makeRng(4200 + n * 100 + k));
      for (let i = 0; i < n + 10; i++) {
        const t = deck.next();
        const nb = t.nback;
        assert.equal(
          nb.unaryCount,
          0,
          `N=${n},K=${k},#${i + 1}: expected 0 unary statements, got ${nb.unaryCount} (${nb.statements.map((s) => s.text).join(' | ')})`
        );
        for (const s of nb.statements) {
          assert.ok(s.arity >= 2, `N=${n},K=${k},#${i + 1}: statement "${s.text}" has arity ${s.arity} < 2`);
        }
      }
    }
  }
});

test('7. Full 80-reasoning-type non-repeating rotation, cross-type combinations, and clinical glossary completeness', async () => {
  const lexHref = pathToFileURL(path.resolve(__dirname, '../medical-games/ladder-clinical-lexicon.js')).href;
  const lexMod = await import(lexHref);

  const deck = mod.makeLadderNBackDeck(3, 4, makeRng(9901));
  const seenTypes = new Set();
  let combinedCount = 0;
  let totalGlossaryTerms = 0;

  for (let i = 0; i < 80; i++) {
    const t = deck.next();
    const nb = t.nback;
    assert.ok(nb.reasoningType && nb.reasoningType.id, `Trial #${i + 1} missing reasoningType`);
    assert.equal(seenTypes.has(nb.reasoningType.id), false, `Duplicate reasoning type ${nb.reasoningType.id} within first 80 trials`);
    seenTypes.add(nb.reasoningType.id);

    if (nb.partnerType) {
      assert.notEqual(nb.partnerType.familyId, nb.reasoningType.familyId, 'Combined partner type must come from a different reasoning family');
      combinedCount++;
    }

    // Verify glossary includes every clinical pole term appearing in the trial text
    const joined = nb.statements.map((s) => s.text).join(' ');
    const glKeys = new Set([...nb.glossary.pos.map((x) => x.key), ...nb.glossary.neg.map((x) => x.key)]);
    for (const key of Object.keys(lexMod.TERM_BY_KEY)) {
      if (new RegExp(`\\b${key}\\b`).test(joined)) {
        assert.equal(glKeys.has(key), true, `Missing glossary entry for clinical term "${key}" in trial #${i + 1}`);
        totalGlossaryTerms++;
      }
    }
  }

  assert.equal(seenTypes.size, 80, 'Expected all 80 reasoning types to be covered in 80 trials without repeat');
  assert.ok(combinedCount >= 20, `Expected active cross-family combinations on 3-back K=4, got ${combinedCount}`);
  assert.ok(totalGlossaryTerms >= 120, `Expected rich clinical terminology across 80 trials, got ${totalGlossaryTerms} term hits`);
});

test('8. High-fluid-intelligence nonlinear 3-var and 4-var relational families actively appear', () => {
  const familiesSeen = new Set();
  for (const [n, k] of [[2, 3], [3, 4], [4, 4], [5, 5], [6, 6]]) {
    const deck = mod.makeLadderNBackDeck(n, k, makeRng(7700 + n * 13 + k));
    for (let i = 0; i < 30; i++) {
      const t = deck.next();
      for (const s of t.nback.statements) {
        familiesSeen.add(s.family);
      }
    }
  }

  for (const required of ['majority3', 'exception3', 'causal-bicond3', 'analogy4', 'coupling4']) {
    assert.equal(
      familiesSeen.has(required),
      true,
      `Expected high-fluid-intelligence operator family "${required}" to appear (seen: ${[...familiesSeen].join(', ')})`
    );
  }
});

test('9. 100% connected variable graph & 0 unary shortcuts across ALL 36 (N=1..6, K=1..6) configs', () => {
  for (let k = mod.MIN_PREMISES; k <= mod.MAX_PREMISES; k++) {
    for (let n = mod.MIN_NBACK; n <= mod.MAX_NBACK; n++) {
      const deck = mod.makeLadderNBackDeck(n, k, makeRng(5100 + n * 41 + k * 7));
      for (let i = 0; i < n + 8; i++) {
        const t = deck.next();
        const nb = t.nback;
        assert.equal(
          nb.connectedGraph,
          true,
          `N=${n},K=${k},#${i + 1}: premises must form a single connected patient graph (${nb.statements.map((s) => s.text).join(' | ')})`
        );
        assert.equal(
          nb.unaryCount,
          0,
          `N=${n},K=${k},#${i + 1}: expected 0 unary shortcuts even on 1-back, got ${nb.unaryCount}`
        );
      }
    }
  }
});

test('10. Monotonic ternary/quaternary relational density & 100% arity >= 3 on 6-back (K >= 3)', () => {
  const avgArity = (nBack, k) => {
    const deck = mod.makeLadderNBackDeck(nBack, k, makeRng(6200 + nBack * 31 + k));
    let sumArity = 0;
    let total = 0;
    let quatCount = 0;
    let minAritySeen = Infinity;
    for (let i = 0; i < nBack + 18; i++) {
      const t = deck.next();
      for (const s of t.nback.statements) {
        sumArity += s.arity;
        total++;
        if (s.arity >= 4) quatCount++;
        if (s.arity < minAritySeen) minAritySeen = s.arity;
      }
    }
    return { avg: sumArity / total, quatCount, minAritySeen };
  };

  const a1 = avgArity(1, 4);
  const a3 = avgArity(3, 4);
  const a6k3 = avgArity(6, 3);
  const a6k4 = avgArity(6, 4);
  const a6k5 = avgArity(6, 5);
  const a6k6 = avgArity(6, 6);

  assert.ok(a3.avg > a1.avg, `3-back avg arity (${a3.avg.toFixed(2)}) should exceed 1-back (${a1.avg.toFixed(2)})`);
  assert.ok(a6k4.avg > a3.avg, `6-back avg arity (${a6k4.avg.toFixed(2)}) should exceed 3-back (${a3.avg.toFixed(2)})`);
  assert.equal(a6k3.minAritySeen, 3, `6-back K=3 must have 100% ternary premises (min arity was ${a6k3.minAritySeen})`);
  assert.ok(a6k4.minAritySeen >= 3, `6-back K=4 must have 100% ternary/quaternary premises (min arity was ${a6k4.minAritySeen})`);
  assert.ok(a6k5.minAritySeen >= 3, `6-back K=5 must have 100% ternary-to-quinary premises (min arity was ${a6k5.minAritySeen})`);
  assert.ok(a6k6.minAritySeen >= 3, `6-back K=6 must have 100% ternary-to-senary premises with zero binary fallback (min arity was ${a6k6.minAritySeen})`);
  assert.ok(a6k4.quatCount >= 20, `6-back K=4 should have heavy quaternary density, got ${a6k4.quatCount}`);
});

test('11. All 6 new HAM-Nat/TMS/EMS operator families appear & all 80 bespoke specs realize strongly', async () => {
  const lexHref = pathToFileURL(path.resolve(__dirname, '../medical-games/ladder-clinical-lexicon.js')).href;
  const lexMod = await import(lexHref);

  assert.equal(Object.keys(lexMod.BESPOKE_80_SPECS).length, 80, 'Expected all 80 reasoning types to have bespoke specs');
  assert.equal(lexMod.CLINICAL_LEXICONS.length, 12, 'Expected 12 high-acuity clinical lexicons');

  const familiesSeen = new Set();
  let primaryHits = 0;
  let partnerTotal = 0;
  let partnerHits = 0;

  const deck = mod.makeLadderNBackDeck(4, 4, makeRng(8300));
  for (let i = 0; i < 80; i++) {
    const t = deck.next();
    const nb = t.nback;
    if (nb.primaryRealized) primaryHits++;
    if (nb.partnerType) {
      partnerTotal++;
      if (nb.partnerRealized) partnerHits++;
    }
    for (const s of nb.statements) familiesSeen.add(s.family);
  }

  for (const required of ['exclusive2', 'nested-cond3', 'exactly-one3', 'at-most-one3', 'parity4', 'nested-epistemic4']) {
    assert.equal(
      familiesSeen.has(required),
      true,
      `Expected new HAM-Nat/TMS/EMS operator family "${required}" to appear (seen: ${[...familiesSeen].join(', ')})`
    );
  }
  assert.ok(primaryHits >= 55, `Expected strong primary 80-type realization across 80 trials, got ${primaryHits}/80`);
  assert.ok(partnerTotal >= 40 && partnerHits >= 20, `Expected active partner realization, got ${partnerHits}/${partnerTotal}`);
});

test('12. Partial matches include both k-1 and k-2 lures AND N >= 2 enforces 100% cross-lexicon transfer', () => {
  const deck = mod.makeLadderNBackDeck(2, 4, makeRng(9404));
  let match3of4 = 0;
  let match2of4 = 0;
  let full4of4 = 0;
  let scoredCount = 0;
  let crossLexCount = 0;

  for (let i = 0; i < 45; i++) {
    const t = deck.next();
    const nb = t.nback;
    if (!nb.isEncoding) {
      scoredCount++;
      if (nb.crossLexiconTransfer) crossLexCount++;
      const mc = nb.alignment.matchedCount;
      if (mc === 4) full4of4++;
      else if (mc === 3) match3of4++;
      else if (mc === 2) match2of4++;
    }
  }

  assert.equal(crossLexCount, scoredCount, `Expected 100% cross-lexicon transfer on 2-back scored trials (${crossLexCount}/${scoredCount})`);
  assert.ok(full4of4 >= 3, `Expected full 4/4 matches, got ${full4of4}`);
  assert.ok(match3of4 >= 3, `Expected adversarial k-1 (3/4) near-misses, got ${match3of4}`);
  assert.ok(match2of4 >= 2, `Expected adversarial k-2 (2/4) partial matches, got ${match2of4}`);
});

test('13. Friend-or-Foe parity: 3rd-order smullyan-reflexive traps, decoy bijection shifting, disguised rewrites & zero-match lures', () => {
  // Verify exact self-referential collapse math on smullyan-reflexive templates
  const cat = mod.buildClinicalStatements(['Nadia', 'Caleb', 'Priya'], ['smullyan-reflexive']);
  const oppOpp = cat.find((s) => s.text === "Nadia says Caleb opposes Nadia's opposite.");
  const matchOpp = cat.find((s) => s.text === "Nadia says Caleb matches Nadia's opposite.");
  assert.ok(oppOpp && matchOpp, 'Expected Friend-or-Foe reflexive Smullyan statements in catalog');
  assert.equal(oppOpp.arity, 2);
  // Every world in oppOpp.mask must have Caleb (bit 1) = 1; every world in matchOpp.mask must have Caleb = 0
  for (let w = 0; w < 8; w++) {
    assert.equal(Boolean((oppOpp.mask >> BigInt(w)) & 1n), Boolean((w >> 1) & 1));
    assert.equal(Boolean((matchOpp.mask >> BigInt(w)) & 1n), !Boolean((w >> 1) & 1));
  }

  // Verify live appearance, decoy-shifted full matches, disguised rewriting, and zero-match lures
  let reflexiveHits = 0;
  let fullMatchTotal = 0;
  let decoyShiftedHits = 0;
  let rewrittenLines = 0;
  let fullMatchLines = 0;
  let zeroMatchLures = 0;

  for (const [n, k] of [[1, 3], [3, 3], [5, 3], [4, 4]]) {
    const deck = mod.makeLadderNBackDeck(n, k, makeRng(13000 + n * 53 + k));
    for (let i = 0; i < n + 26; i++) {
      const t = deck.next();
      const nb = t.nback;
      for (const s of nb.statements) {
        if (s.family === 'smullyan-reflexive') reflexiveHits++;
      }
      if (!nb.isEncoding) {
        if (nb.isFullMatch) {
          fullMatchTotal++;
          if (nb.decoyShifted) decoyShiftedHits++;
          rewrittenLines += nb.rewrittenCount;
          fullMatchLines += k;
        } else if (nb.alignment.matchedCount === 0) {
          zeroMatchLures++;
        }
      }
    }
  }

  assert.ok(reflexiveHits >= 4, `Expected smullyan-reflexive traps to appear actively, got ${reflexiveHits}`);
  assert.ok(fullMatchTotal >= 14, `Expected calibrated ~35% full-match volume across 4 decks, got ${fullMatchTotal}`);
  assert.ok(decoyShiftedHits / fullMatchTotal >= 0.75, `Expected decoy-shifted bijections on full matches (${decoyShiftedHits}/${fullMatchTotal})`);
  assert.ok(rewrittenLines / fullMatchLines >= 0.75, `Expected high cross-template rewrite rate on full matches (${rewrittenLines}/${fullMatchLines})`);
  assert.ok(zeroMatchLures >= 3, `Expected explicit 0-match lures alongside k-1/k-2 lures, got ${zeroMatchLures}`);
});

test('14. Arity 2..6 maximal relational operators (quinary K=5 & senary K=6) and K=2 80-type realization', () => {
  // K=2: verify strong 80-type primary realization & new nonlinear arity-2 families
  const k2Deck = mod.makeLadderNBackDeck(1, 2, makeRng(14002));
  let k2PrimaryHits = 0;
  let k2Consistent = 0;
  let k2ConsistentNl = 0;
  const k2Fams = new Set();
  for (let i = 0; i < 40; i++) {
    const t = k2Deck.next();
    const nb = t.nback;
    if (nb.primaryRealized) k2PrimaryHits++;
    if (nb.isConsistent) {
      k2Consistent++;
      if (nb.statements.some((s) => s.nonlinear)) k2ConsistentNl++;
    }
    for (const s of nb.statements) k2Fams.add(s.family);
  }
  assert.ok(k2PrimaryHits >= 24, `Expected >= 60% primary 80-type realization on K=2, got ${k2PrimaryHits}/40`);
  assert.equal(k2ConsistentNl, k2Consistent, `Every consistent K=2 trial must include a nonlinear premise (${k2ConsistentNl}/${k2Consistent})`);
  assert.ok(k2Fams.has('exception2') || k2Fams.has('epistemic-self2'), `Expected new nonlinear arity-2 families on K=2 (seen: ${[...k2Fams].join(', ')})`);

  // K=5 & K=6: verify quinary (arity 5) and senary (arity 6) operators actively appear within budgets
  const highArityFams = new Set();
  let quinaryHits = 0;
  let senaryHits = 0;
  for (const [n, k] of [[4, 5], [6, 5], [4, 6], [6, 6]]) {
    const deck = mod.makeLadderNBackDeck(n, k, makeRng(14500 + n * 17 + k));
    const budget = mod.ladderBudgetForPremises(k);
    for (let i = 0; i < n + 16; i++) {
      const t = deck.next();
      const nb = t.nback;
      assert.ok(nb.words <= budget.maxWords && nb.chars <= budget.maxChars, `N=${n},K=${k} exceeded budget`);
      quinaryHits += nb.quinaryCount;
      senaryHits += nb.senaryCount;
      for (const s of nb.statements) highArityFams.add(s.family);
    }
  }
  assert.ok(quinaryHits >= 15, `Expected active quinary (arity >= 5) relational premises on K=5..6, got ${quinaryHits}`);
  assert.ok(senaryHits >= 4, `Expected active senary (arity 6) relational premises on K=6, got ${senaryHits}`);
  assert.ok(
    highArityFams.has('majority5') || highArityFams.has('nested-epistemic5') || highArityFams.has('parity5'),
    `Expected quinary families on K=5..6 (seen: ${[...highArityFams].join(', ')})`
  );
  assert.ok(
    highArityFams.has('nested-epistemic6') || highArityFams.has('parity6'),
    `Expected senary families on K=6 (seen: ${[...highArityFams].join(', ')})`
  );
});

test('15. Single-premise mode (K=1) scales arity 2->5 with N-back, covers all 4 quadrants & 80 types, and activates coupling5/causal-bicond5', () => {
  assert.equal(mod.MIN_PREMISES, 1);
  assert.equal(mod.ladderCallCountForPremises(1), 2);
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6].map((n) => mod.ladderVarCountForPremises(1, n)),
    [2, 3, 3, 4, 4, 5]
  );

  const budget1 = mod.ladderBudgetForPremises(1);
  assert.ok(budget1.maxWords <= 16 && budget1.maxChars <= 86);

  // Verify all 4 semantic quadrants + cross-lexicon transfer + zero unary + connected graph across 1..6 back
  const quadrants = { mv: 0, nv: 0, mc: 0, nc: 0 };
  const famsK1 = new Set();
  for (let n = 1; n <= 6; n++) {
    const deck = mod.makeLadderNBackDeck(n, 1, makeRng(15000 + n * 71));
    const expectedV = mod.ladderVarCountForPremises(1, n);
    let scored = 0;
    let crossLex = 0;
    let clashes = 0;
    for (let i = 0; i < n + 26; i++) {
      const t = deck.next();
      const nb = t.nback;
      assert.equal(nb.premiseCount, 1);
      assert.equal(nb.varCount, expectedV);
      assert.equal(nb.patients.length, expectedV);
      assert.equal(nb.statements.length, 1);
      assert.equal(nb.unaryCount, 0);
      assert.equal(nb.connectedGraph, true);
      assert.equal(nb.statements[0].arity, expectedV, `K=1 N=${n}: expected arity ${expectedV}, got ${nb.statements[0].arity} (${nb.statements[0].text})`);
      assert.ok(nb.words <= budget1.maxWords && nb.chars <= budget1.maxChars);
      assert.equal(BANNED_COPY.test(nb.statements[0].text), false);
      famsK1.add(nb.statements[0].family);

      if (!nb.isConsistent) clashes++;
      if (!nb.isEncoding) {
        scored++;
        if (nb.crossLexiconTransfer) crossLex++;
        assert.equal(nb.expectedDecisions.length, 2);
        if (nb.isFullMatch && nb.isConsistent) quadrants.mv++;
        else if (!nb.isFullMatch && nb.isConsistent) quadrants.nv++;
        else if (nb.isFullMatch && !nb.isConsistent) quadrants.mc++;
        else quadrants.nc++;
      }
    }
    if (n >= 2) {
      assert.equal(crossLex, scored, `K=1 N=${n}: expected 100% cross-lexicon transfer (${crossLex}/${scored})`);
    }
    assert.ok(clashes >= 3, `K=1 N=${n}: expected active single-premise relational clashes, got ${clashes}`);
  }

  assert.ok(quadrants.mv >= 15, `Expected Match+Valid quadrant on K=1, got ${quadrants.mv}`);
  assert.ok(quadrants.nv >= 30, `Expected No+Valid quadrant on K=1, got ${quadrants.nv}`);
  assert.ok(quadrants.mc >= 4, `Expected Match+Clash (⊥ ≡ ⊥) quadrant on K=1, got ${quadrants.mc}`);
  assert.ok(quadrants.nc >= 8, `Expected No+Clash quadrant on K=1, got ${quadrants.nc}`);

  // Verify 80-type rotation without repeat on K=1 (6-back, V=5) and new arity-5 operators
  const deck80 = mod.makeLadderNBackDeck(6, 1, makeRng(15880));
  const seen80 = new Set();
  for (let i = 0; i < 80; i++) {
    const t = deck80.next();
    seen80.add(t.nback.reasoningType.id);
    famsK1.add(t.nback.statements[0].family);
  }
  assert.equal(seen80.size, 80, 'Expected full 80-reasoning-type non-repeating rotation on K=1');
  assert.ok(
    famsK1.has('coupling5') || famsK1.has('causal-bicond5'),
    `Expected new arity-5 families (coupling5 / causal-bicond5) on 6-back K=1 (seen: ${[...famsK1].join(', ')})`
  );
});

test('16. Phase-2 relational depth: K=2 conjunction2 nonlinear clashes, K=1 dual-type realization, K=6 senary mix, calibrated clash balance & Tamponade grammar', () => {
  // 1. K=2 across N=1..6: strong nonlinear density, active conjunction2, high rewrite/decoy, no clash runaway
  let k2Nl = 0;
  let k2TotalStmts = 0;
  let k2Rw = 0;
  let k2FmLines = 0;
  let k2Decoy = 0;
  let k2Fm = 0;
  const k2Fams = new Set();
  for (let n = 1; n <= 6; n++) {
    const deck = mod.makeLadderNBackDeck(n, 2, makeRng(16000 + n * 43));
    const total = n + 24;
    let clashes = 0;
    for (let i = 0; i < total; i++) {
      const nb = deck.next().nback;
      if (!nb.isConsistent) clashes++;
      for (const s of nb.statements) {
        k2TotalStmts++;
        if (s.nonlinear) k2Nl++;
        k2Fams.add(s.family);
        if (/\bin Tamponade\b/.test(s.text)) {
          assert.ok(
            /\b(is in Tamponade|finds [A-Z][a-z]+ in Tamponade)\b/.test(s.text),
            `Ungrammatical Tamponade phrasing: "${s.text}"`
          );
        }
      }
      if (!nb.isEncoding && nb.isFullMatch) {
        k2Fm++;
        k2Rw += nb.rewrittenCount;
        k2FmLines += 2;
        if (nb.decoyShifted) k2Decoy++;
      }
    }
    assert.ok(clashes / total <= 0.60, `K=2 N=${n}: clash rate runaway (${clashes}/${total})`);
  }
  assert.ok(k2Fams.has('conjunction2'), `Expected conjunction2 nonlinear family on K=2 (seen: ${[...k2Fams].join(', ')})`);
  assert.ok(k2Nl / k2TotalStmts >= 0.55, `Expected >= 55% nonlinear density on K=2, got ${(100 * k2Nl / k2TotalStmts).toFixed(1)}%`);
  assert.ok(k2Rw / k2FmLines >= 0.80, `Expected >= 80% rewrite rate on K=2 full matches, got ${(100 * k2Rw / k2FmLines).toFixed(1)}%`);
  assert.ok(k2Decoy / k2Fm >= 0.80, `Expected >= 80% decoy-shift rate on K=2 full matches, got ${(100 * k2Decoy / k2Fm).toFixed(1)}%`);

  // 2. K=1 across N=1..6: strong primary & dual-type partner realization + high rewrite rate + full essential arity + high clinical glossary coverage + Tamponade grammar
  const essentialArity = (mask, vCount) => {
    const totalW = 1 << vCount;
    let ess = 0;
    for (let bit = 0; bit < vCount; bit++) {
      const flip = 1 << bit;
      for (let w = 0; w < totalW; w++) {
        if (w & flip) continue;
        if (((mask >> BigInt(w)) & 1n) !== ((mask >> BigInt(w | flip)) & 1n)) {
          ess++;
          break;
        }
      }
    }
    return ess;
  };
  let k1Prim = 0;
  let k1Total = 0;
  let k1Part = 0;
  let k1PartTotal = 0;
  let k1Rw = 0;
  let k1Fm = 0;
  let k1Gloss = 0;
  for (let n = 1; n <= 6; n++) {
    const deck = mod.makeLadderNBackDeck(n, 1, makeRng(16200 + n * 59));
    const total = n + 24;
    const expectedV = mod.ladderVarCountForPremises(1, n);
    for (let i = 0; i < total; i++) {
      const nb = deck.next().nback;
      k1Total++;
      if (nb.primaryRealized) k1Prim++;
      if (nb.partnerType) {
        k1PartTotal++;
        if (nb.partnerRealized) k1Part++;
      }
      if (nb.glossary.pos.length + nb.glossary.neg.length > 0) k1Gloss++;
      if (nb.isConsistent) {
        assert.equal(
          essentialArity(nb.statements[0].mask, expectedV),
          expectedV,
          `K=1 N=${n}: valid premise must have full essential arity ${expectedV} ("${nb.statements[0].text}")`
        );
      }
      if (!nb.isEncoding && nb.isFullMatch) {
        k1Fm++;
        k1Rw += nb.rewrittenCount;
      }
      const line = nb.statements[0].text;
      if (/\bin Tamponade\b/.test(line)) {
        assert.ok(
          /\b(is in Tamponade|finds [A-Z][a-z]+ in Tamponade)\b/.test(line),
          `Ungrammatical Tamponade phrasing on K=1: "${line}"`
        );
      }
    }
  }
  assert.ok(k1Prim / k1Total >= 0.70, `Expected >= 70% primary 80-type realization on K=1, got ${(100 * k1Prim / k1Total).toFixed(1)}%`);
  assert.ok(k1Part / k1PartTotal >= 0.45, `Expected >= 45% dual-type partner realization on K=1, got ${(100 * k1Part / k1PartTotal).toFixed(1)}%`);
  assert.ok(k1Rw / k1Fm >= 0.85, `Expected >= 85% rewrite rate on K=1 full matches, got ${(100 * k1Rw / k1Fm).toFixed(1)}%`);
  assert.ok(k1Gloss / k1Total >= 0.85, `Expected >= 85% clinical terminology coverage on K=1, got ${(100 * k1Gloss / k1Total).toFixed(1)}%`);

  // 3. K=6 N=4..6: coupling6 / causal-bicond6 active + calibrated clash balance (no 65%+ runaway)
  const k6Senary = new Set();
  for (let n = 4; n <= 6; n++) {
    const deck = mod.makeLadderNBackDeck(n, 6, makeRng(16600 + n * 73));
    const total = n + 20;
    let clashes = 0;
    for (let i = 0; i < total; i++) {
      const nb = deck.next().nback;
      if (!nb.isConsistent) clashes++;
      for (const s of nb.statements) {
        if (s.arity === 6) k6Senary.add(s.family);
      }
    }
    assert.ok(clashes / total <= 0.62, `K=6 N=${n}: clash rate runaway (${clashes}/${total})`);
  }
  assert.ok(
    k6Senary.has('coupling6') || k6Senary.has('causal-bicond6'),
    `Expected new senary families (coupling6 / causal-bicond6) on K=6 (seen: ${[...k6Senary].join(', ')})`
  );
});

test('17. Binary Match/No Match evaluator and customizable countdown / untimed timer clamping', () => {
  // Timer presets & clamping
  assert.ok(mod.LADDER_TIMER_PRESETS.includes(0), 'Presets must include No timer (0)');
  assert.equal(mod.clampLadderTimerSec(0), 0);
  assert.equal(mod.clampLadderTimerSec(-5), 0);
  assert.equal(mod.clampLadderTimerSec(1), mod.MIN_TIMER_SEC);
  assert.equal(mod.clampLadderTimerSec(12), 12);
  assert.equal(mod.clampLadderTimerSec(45.4), 45);
  assert.equal(mod.clampLadderTimerSec(999), mod.MAX_TIMER_SEC);
  assert.equal(mod.clampLadderTimerSec(NaN), mod.DEFAULT_TIMER_SEC);

  // Binary Match / No Match evaluator across K=1..6
  for (let k = mod.MIN_PREMISES; k <= mod.MAX_PREMISES; k++) {
    const deck = mod.makeLadderNBackDeck(1, k, makeRng(17000 + k * 37));
    deck.next(); // encoding
    let sawMatch = false;
    let sawNoMatch = false;
    for (let i = 0; i < 16; i++) {
      const trial = deck.next();
      const expected = Boolean(trial.nback.isFullMatch);
      if (expected) sawMatch = true;
      else sawNoMatch = true;

      const right = mod.evaluateLadderBinaryChoice(trial, expected);
      const wrong = mod.evaluateLadderBinaryChoice(trial, !expected);
      assert.equal(right.correct, true);
      assert.equal(right.expectedMatch, expected);
      assert.equal(wrong.correct, false);
    }
    assert.ok(sawMatch && sawNoMatch, `K=${k}: expected both Match and No Match scored trials`);
  }
});




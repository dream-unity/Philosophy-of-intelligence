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

  // Ref has 2 unary constraints (A Stable, B Stable) + 1 relation (A matches C)
  // Cur has [A Stable, B Stable, A opposes B] — symmetric between mapping A->A or A->B,
  // let's construct an explicit symmetric tie:
  // Ref: [Lab: Nadia is Stable., Lab: Caleb is Critical., Nadia says Priya is Stable.]
  // Cur: [Lab: Nadia is Stable., Lab: Caleb is Stable., Lab: Priya is Stable.]
  // Under any bijection, only 1 of the two "Lab: X is Stable." matches ref's single "Lab: X is Stable."
  // Wait: ref has 1 positive unary ("Nadia is Stable"), cur has 3 positive unaries.
  // Bijection mapping Ref Nadia -> Cur Priya gives lineMatches = [false, false, true] (earliest No at line 1, line 2!)
  // Bijection mapping Ref Nadia -> Cur Nadia gives [true, false, false].
  // No-first tie-breaking MUST pick [false, false, true]!
  const ref = [
    find('Lab: Nadia is Stable.'),
    find('Lab: Caleb is Critical.'),
    find('Nadia says Priya is Critical.'),
  ];
  const cur = [
    find('Lab: Nadia is Stable.'),
    find('Lab: Caleb is Stable.'),
    find('Lab: Priya is Stable.'),
  ];
  const align = mod.analyzeLadderAlignment(ref, cur, 3);
  assert.equal(align.matchedCount, 1);
  assert.deepEqual(align.lineMatches, [false, false, true]);
});

test('3. All N in [1..6] x K in [2..6] generate solver-certified trials within strict budgets', () => {
  const t0 = Date.now();
  for (let k = mod.MIN_PREMISES; k <= mod.MAX_PREMISES; k++) {
    const budget = mod.ladderBudgetForPremises(k);
    for (let n = mod.MIN_NBACK; n <= mod.MAX_NBACK; n++) {
      const deck = mod.makeLadderNBackDeck(n, k, makeRng(n * 1000 + k * 37));
      const trialsPerConfig = n + 8;

      for (let i = 0; i < trialsPerConfig; i++) {
        const trial = deck.next();
        const nb = trial.nback;
        const ev = trial.evidence;

        assert.equal(ev.mode, 'climb-the-ladder');
        assert.equal(ev.order, '', 'Climb the Ladder must have empty intro banner');
        assert.equal(ev.premiseCount, k);
        assert.equal(ev.nBack, n);
        assert.equal(ev.statements.length, k);
        assert.equal(nb.patients.length, k);

        // Encoding vs scored
        if (i < n) {
          assert.equal(nb.isEncoding, true);
          assert.equal(nb.expectedDecisions.length, 0);
        } else {
          assert.equal(nb.isEncoding, false);
          assert.equal(nb.expectedDecisions.length, k + 2);
          assert.equal(nb.refNumber, i + 1 - n);

          // Re-verify alignment independently
          const refTrial = deck.history[i - n];
          const recheck = mod.analyzeLadderAlignment(refTrial.nback.statements, nb.statements, k);
          assert.deepEqual(recheck.lineMatches, nb.alignment.lineMatches);
          assert.equal(recheck.isFullMatch, nb.isFullMatch);
        }

        // Strict solver certification (either minimal unique balanced world OR irreducible K-premise clash)
        const reSolved = mod.solveLadderCell(nb.patients, nb.statements, {
          requireIrreducibleClash: !nb.isConsistent,
        });
        assert.equal(reSolved.distinctMasks, true, `N=${n},K=${k},#${i + 1}: masks must be distinct`);
        if (nb.isConsistent) {
          assert.equal(reSolved.minimalConsistent, true, `N=${n},K=${k},#${i + 1}: must be strictly minimal consistent`);
          assert.equal(reSolved.uniqueWorldBalanced, true, `N=${n},K=${k},#${i + 1}: unique world must be balanced`);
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
  assert.ok(elapsedMs < 8000, `Expected fast synthesis across all 30 (N,K) configs, took ${elapsedMs}ms`);
});

test('4. Decision evaluator scores exact K+2 calls cleanly across K=2..6', () => {
  for (let k = mod.MIN_PREMISES; k <= mod.MAX_PREMISES; k++) {
    const deck = mod.makeLadderNBackDeck(1, k, makeRng(555 + k));
    deck.next(); // encoding
    const scored = deck.next();
    const expected = scored.nback.expectedDecisions;
    assert.equal(expected.length, k + 2);

    const perfectEval = mod.evaluateLadderDecisions(scored, expected);
    assert.equal(perfectEval.perfect, true);
    assert.equal(perfectEval.correctCount, k + 2);
    assert.equal(perfectEval.lineCorrectCount, k);

    const flipped = expected.slice();
    flipped[0] = !flipped[0];
    const missEval = mod.evaluateLadderDecisions(scored, flipped);
    assert.equal(missEval.perfect, false);
    assert.equal(missEval.correctCount, k + 1);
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

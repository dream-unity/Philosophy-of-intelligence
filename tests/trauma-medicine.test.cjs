const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function loadModules() {
  const taxUrl = pathToFileURL(path.resolve(__dirname, '../trauma-medicine/taxonomy.js')).href;
  const engUrl = pathToFileURL(path.resolve(__dirname, '../trauma-medicine/engine.js')).href;
  const taxonomy = await import(taxUrl);
  const engine = await import(engUrl);
  return { taxonomy, engine };
}

test('Coverage: all 80 reasoning types across 8 families × 2 distinct clinical cycles = 160 cases', async () => {
  const { taxonomy, engine } = await loadModules();
  assert.equal(taxonomy.FAMILIES.length, 8);
  assert.equal(taxonomy.REASONING_TYPES.length, 80);
  assert.equal(engine.ALL_CASES.length, 160);

  for (let n = 1; n <= 80; n++) {
    const c1 = engine.getCase(n, 1);
    const c2 = engine.getCase(n, 2);
    assert.ok(c1, `Missing Cycle 1 case for type #${n}`);
    assert.ok(c2, `Missing Cycle 2 case for type #${n}`);
    assert.notEqual(c1.title, c2.title, `Cycle 1 and Cycle 2 titles must differ for type #${n}`);
    assert.notEqual(c1.clues.join(' '), c2.clues.join(' '), `Cycle 1 and Cycle 2 clues must differ for type #${n}`);

    for (const c of [c1, c2]) {
      assert.ok(Array.isArray(c.clues) && c.clues.length >= 2 && c.clues.length <= 4, `${c.id}: clues count`);
      assert.ok(c.question && c.question.trim().length > 0, `${c.id}: missing question`);
      assert.ok(c.key, `${c.id}: missing authoring key`);
      for (const field of [
        'patientProblem',
        'medicalPremise',
        'primaryOperation',
        'necessaryRelationships',
        'nearestRival',
        'acceptedReasoning',
        'alternativeValidMoves',
        'plausibleConsequence',
        'inversionCheck',
      ]) {
        assert.ok(c.key[field], `${c.id}: missing key.${field}`);
      }
      assert.ok(
        Array.isArray(c.key.necessaryRelationships) && c.key.necessaryRelationships.length >= 2,
        `${c.id}: needs >= 2 necessaryRelationships`
      );
    }
  }
});

test('Interleaved rotation covers all 80 types before repeating and starts on Calibration Case 1 (#11 Jo & Sam)', async () => {
  const { engine } = await loadModules();
  assert.equal(engine.CYCLE1_ORDER.length, 80);
  assert.equal(engine.CYCLE2_ORDER.length, 80);
  assert.equal(engine.FULL_DECK.length, 160);

  // Opening case MUST be Calibration Case 1 (#11 Deductive — Jo & Sam)
  assert.equal(engine.CYCLE1_ORDER[0].id, 't11-c1');
  assert.match(engine.CYCLE1_ORDER[0].title, /Two head injuries, one change/i);

  // All 80 primary types appear once in Cycle 1 before any primary type repeats
  const c1Types = new Set(engine.CYCLE1_ORDER.map((c) => c.typeNumber));
  const c2Types = new Set(engine.CYCLE2_ORDER.map((c) => c.typeNumber));
  assert.equal(c1Types.size, 80);
  assert.equal(c2Types.size, 80);

  // First 8 cases span all 8 families
  const first8Fams = new Set(
    engine.CYCLE1_ORDER.slice(0, 8).map((c) => engine.getTypeMeta(c.typeNumber).familyId)
  );
  assert.equal(first8Fams.size, 8, 'First 8 cases should span all 8 reasoning families');
});

test('Calibration Case 1 (#11 Deductive — Jo & Sam) + 1-Clue Replay shifts answer to Both', async () => {
  const { engine } = await loadModules();
  const c = engine.getCase(11, 1);
  assert.equal(c.phase, 'Before arrival');
  assert.equal(engine.evaluateSingle(c, 'sam', false).isCorrect, true);
  assert.equal(engine.evaluateSingle(c, 'jo', false).isCorrect, false);
  assert.equal(engine.evaluateSingle(c, 'both', false).isCorrect, false);

  assert.ok(c.replay, 'Calibration Case 1 must have 1-clue replay');
  assert.equal(engine.evaluateSingle(c, 'both', true).isCorrect, true);
  assert.equal(engine.evaluateSingle(c, 'sam', true).isCorrect, false);
});

test('Calibration Case 2 (#04 Hypothetico-deductive — Lee double vision) branches cleanly & credits interpretation after uninformative check', async () => {
  const { engine } = await loadModules();
  const c = engine.getCase(4, 1);
  assert.equal(c.kind, 'two-step');
  assert.equal(c.hiddenTruths.length, 2);

  const truthMisaligned = engine.pickHiddenTruth(c, 0);
  const truthLeftEye = engine.pickHiddenTruth(c, 1);

  // Best check (left eye alone) separates both truths
  const checkLeft0 = engine.evaluateTwoStepCheck(c, 'left', truthMisaligned);
  assert.equal(checkLeft0.isStrongCheck, true);
  assert.match(checkLeft0.revealedText, /ONE/i);
  const resLeft0 = engine.evaluateTwoStepInterpretation(c, 'left', truthMisaligned, 'misaligned');
  assert.equal(resLeft0.isCheckStrong, true);
  assert.equal(resLeft0.isInterpretationCorrect, true);

  const checkLeft1 = engine.evaluateTwoStepCheck(c, 'left', truthLeftEye);
  assert.match(checkLeft1.revealedText, /TWO/i);
  const resLeft1 = engine.evaluateTwoStepInterpretation(c, 'left', truthLeftEye, 'left-eye');
  assert.equal(resLeft1.isCheckStrong, true);
  assert.equal(resLeft1.isInterpretationCorrect, true);

  // Uninformative check (right eye alone) reveals ONE under both truths,
  // and credibly rewards choosing "Leaves both possibilities open"!
  const checkRight0 = engine.evaluateTwoStepCheck(c, 'right', truthMisaligned);
  const checkRight1 = engine.evaluateTwoStepCheck(c, 'right', truthLeftEye);
  assert.equal(checkRight0.isStrongCheck, false);
  assert.equal(checkRight0.revealedText, checkRight1.revealedText);

  const resRightOpen = engine.evaluateTwoStepInterpretation(c, 'right', truthLeftEye, 'open');
  assert.equal(resRightOpen.isCheckStrong, false);
  assert.equal(resRightOpen.isInterpretationCorrect, true);
  assert.equal(resRightOpen.isCorrect, true);

  // Verify separate investigation vs interpretation progress accounting
  let p = engine.createInitialProgress();
  p = engine.recordAttempt(p, c, resRightOpen);
  assert.equal(p.investigation.total, 1);
  assert.equal(p.investigation.strong, 0);
  assert.equal(p.interpretation.total, 1);
  assert.equal(p.interpretation.correct, 1);
});

test('Calibration Case 3 (#08 Forensic — Mara’s son) teaches justified uncertainty + Replay shifts conclusion', async () => {
  const { engine } = await loadModules();
  const c = engine.getCase(8, 1);
  assert.equal(c.phase, 'After the emergency');
  assert.equal(engine.evaluateSingle(c, 'either', false).isCorrect, true);
  assert.equal(engine.evaluateSingle(c, 'before', false).isCorrect, false);
  assert.equal(engine.evaluateSingle(c, 'after', false).isCorrect, false);

  assert.ok(c.replay, 'Calibration Case 3 must have 1-clue replay');
  assert.equal(engine.evaluateSingle(c, 'before', true).isCorrect, true);
  assert.equal(engine.evaluateSingle(c, 'either', true).isCorrect, false);
});

test('Commit-then-test (#71 Metacognitive) grades Step 2 dynamically against player’s Step 1 lean', async () => {
  const { engine } = await loadModules();
  const c = engine.getCase(71, 1);
  assert.equal(c.kind, 'commit-then-test');

  const leanAlcoholHeadCt = engine.evaluateCommitThenTest(c, 'alcohol', 'head-ct');
  const leanAlcoholTox = engine.evaluateCommitThenTest(c, 'alcohol', 'blood-tox');
  assert.equal(leanAlcoholHeadCt.isCorrect, true);
  assert.equal(leanAlcoholTox.isCorrect, false);

  const leanBleedTox = engine.evaluateCommitThenTest(c, 'bleed', 'blood-tox');
  const leanBleedHeadCt = engine.evaluateCommitThenTest(c, 'bleed', 'head-ct');
  assert.equal(leanBleedTox.isCorrect, true);
  assert.equal(leanBleedHeadCt.isCorrect, false);
});

test('Multi-select cases (#46 Optimisation, #53 Divergent) accept multiple genuinely valid sets', async () => {
  const { engine } = await loadModules();
  const c53 = engine.getCase(53, 1);
  assert.equal(c53.kind, 'multi');
  assert.ok(c53.validSets.length >= 3);
  assert.equal(engine.evaluateMulti(c53, ['body-card', 'eye-scan']).isCorrect, true);
  assert.equal(engine.evaluateMulti(c53, ['left-write', 'eye-scan']).isCorrect, true);
  assert.equal(engine.evaluateMulti(c53, ['body-card', 'right-grip']).isCorrect, false);
});

test('Active screens hide taxonomy names & zero hospital-logistics-only puzzles exist', async () => {
  const { taxonomy, engine } = await loadModules();
  const bannedLogistics = /\b(flooded bridge|ambulance eta|delivery truck|route a|route b|traffic jam|stockroom|supply crate)\b/i;

  for (const c of engine.ALL_CASES) {
    const activeText = `${c.title} ${c.clues.join(' ')} ${c.question}`;
    assert.equal(bannedLogistics.test(activeText), false, `${c.id} looks like a hospital-logistics puzzle`);

    const typeName = taxonomy.TYPE_BY_NUMBER[c.typeNumber].name;
    assert.equal(
      activeText.toLowerCase().includes(typeName.toLowerCase()),
      false,
      `${c.id} leaks taxonomy name "${typeName}" on active question screen`
    );
  }
});

test('Bank audit metrics: word lengths, option balance, and 100% verified coverage', async () => {
  const { engine } = await loadModules();
  const audit = engine.auditCaseBank();
  console.log('AUDIT_SUMMARY', JSON.stringify(audit));

  assert.equal(audit.totalCases, 160);
  assert.equal(audit.verifiedCoveragePct, 100);
  assert.ok(audit.questionWords.max <= 14, `Max question length too long: ${audit.questionWords.max}`);
  assert.ok(audit.promptWords.median >= 30 && audit.promptWords.median <= 65, `Median prompt words: ${audit.promptWords.median}`);
  assert.ok(audit.replayCount >= 6, `Expected >= 6 1-clue replays, got ${audit.replayCount}`);
  assert.ok(audit.twoStepCount >= 6, `Expected >= 6 two-step cases, got ${audit.twoStepCount}`);
  assert.ok(audit.multiCount >= 6, `Expected >= 6 multi-select cases, got ${audit.multiCount}`);
});

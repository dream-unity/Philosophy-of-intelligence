const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function loadMedicalGames() {
  const base = path.resolve(__dirname, '../medical-games');
  const imp = (file) => import(pathToFileURL(path.join(base, file)).href);
  const [
    reasoningTypes,
    caseFamilies,
    caseLayout,
    caseLogic,
    clinicalFormsMod,
    clinicalTriads,
    clinicalBoard,
    wardDebrief,
    caseDecks,
    wingCoupled,
    nbackCoupled,
    nbackCases,
    clinicalRound,
    roster,
  ] = await Promise.all([
    imp('reasoning-types.js'),
    imp('case-families.js'),
    imp('case-layout.js'),
    imp('case-logic.js'),
    imp('clinical-forms.js'),
    imp('clinical-triads.js'),
    imp('clinical-board.js'),
    imp('ward-debrief.js'),
    imp('case-decks.js'),
    imp('wing-coupled.js'),
    imp('nback-coupled.js'),
    imp('nback-cases.js'),
    imp('clinical-round.js'),
    imp('roster.js'),
  ]);
  return {
    reasoningTypes,
    caseFamilies,
    caseLayout,
    caseLogic,
    clinicalFormsMod,
    clinicalTriads,
    clinicalBoard,
    wardDebrief,
    caseDecks,
    wingCoupled,
    nbackCoupled,
    nbackCases,
    clinicalRound,
    roster,
  };
}

function wordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function hasInlineGloss(text) {
  // Parenthetical explanation like "(lung collapse)" or inline algebraic definition like "MAP =" or "CPP ="
  return /\([^)]{3,}\)/.test(text) || /\b[A-Z]{2,5}\s*=/.test(text);
}

test('All 80 reasoning types × 2 forms (160 forms) pass triadDeck & drawTriad across levels 1–6', async () => {
  const { clinicalFormsMod, clinicalTriads, caseLayout } = await loadMedicalGames();
  const failures = [];
  let totalForms = 0;

  for (let n = 1; n <= 80; n++) {
    const forms = clinicalFormsMod.clinicalForms(n);
    assert.ok(forms && forms.length >= 2, `Type #${n} should have >= 2 forms`);
    for (const form of forms) {
      totalForms++;
      try {
        const deck = clinicalTriads.triadDeck(form);
        assert.ok(Array.isArray(deck) && deck.length > 0, `#${n}F${form.formIndex} empty triad deck`);
        const rng = caseLayout.createRng(1000 + n * 17 + (form.formIndex || 0));
        for (let level = 1; level <= 6; level++) {
          const triad = clinicalTriads.drawTriad(form, rng, level);
          assert.equal(triad.length, 3);
          assert.ok(triad[0].score > triad[1].score, `#${n}F${form.formIndex} L${level} winner must strictly beat rival 1`);
          assert.ok(triad[0].score > triad[2].score, `#${n}F${form.formIndex} L${level} winner must strictly beat rival 2`);
        }
      } catch (err) {
        failures.push(`#${n}F${form.formIndex || 0} (${form.title}): ${err.message}`);
      }
    }
  }
  assert.equal(totalForms, 160);
  assert.deepEqual(failures, [], `Triad failures:\n${failures.join('\n')}`);
});

test('All 160 forms pass reserveWardChart across ALL 6 tiers (T1 Intern – T6 Chief)', async () => {
  const { clinicalFormsMod, clinicalBoard, caseFamilies } = await loadMedicalGames();
  const failures = [];

  for (let n = 1; n <= 80; n++) {
    const forms = clinicalFormsMod.clinicalForms(n);
    for (const form of forms) {
      for (const tier of caseFamilies.DIFFICULTY_TIERS) {
        try {
          const chart = clinicalBoard.reserveWardChart(form, tier);
          assert.ok(chart && chart.records.length === 6);
          const disputedCount = chart.records.filter((r) => r.disputed).length;
          assert.equal(disputedCount, tier.disputed, `#${n}F${form.formIndex} ${tier.id} disputed count`);
        } catch (err) {
          failures.push(`#${n}F${form.formIndex || 0} (${form.title}) @ ${tier.label}: ${err.message}`);
        }
      }
    }
  }
  assert.deepEqual(failures, [], `Ward chart failures:\n${failures.join('\n')}`);
});

test('All 80 WING_COUPLED_MODELS span all 8 families & 3 phases, vary across seeds (0 static), and pass T3–T6 cross-checks & debrief contrasts', async () => {
  const { wingCoupled, caseFamilies, caseLayout, caseLogic, clinicalBoard, wardDebrief, reasoningTypes } = await loadMedicalGames();
  assert.equal(wingCoupled.WING_COUPLED_MODELS.length, 80);
  const familiesCovered = new Set();
  const phasesCovered = new Set();
  const tiers = caseFamilies.DIFFICULTY_TIERS.filter((t) => t.rank >= 3);
  const failures = [];
  const staticModels = [];

  for (const model of wingCoupled.WING_COUPLED_MODELS) {
    const family = caseFamilies.CASE_FAMILIES.find((f) => f.number === model.number);
    assert.ok(family, `Missing family for coupled model ${model.id} (#${model.number})`);
    const meta = reasoningTypes.getReasoningType(family.reasoningType);
    familiesCovered.add(meta.familyId);
    phasesCovered.add(meta.phase);

    const sigs = new Set();
    for (let s = 1; s <= 12; s++) {
      const rng = caseLayout.createRng(model.number * 1009 + s * 7919);
      sigs.add(JSON.stringify(model.buildWing(rng)));
    }
    if (sigs.size < 2) staticModels.push(`#${model.number}:${model.id}`);

    for (const tier of tiers) {
      for (let s = 1; s <= 3; s++) {
        const seed = 7000 + model.number * 101 + tier.rank * 31 + s * 7;
        const rng = caseLayout.createRng(seed);
        const trial = wingCoupled.generateCoupledWardCase(
          model,
          family,
          tier,
          rng,
          seed,
          clinicalBoard.formatWardCheck
        );
        if (!trial) {
          failures.push(`${model.id} (#${model.number}) @ ${tier.label} seed=${seed}: returned null`);
          continue;
        }
        if (trial.targets.length !== 2) {
          failures.push(`${model.id} @ ${tier.label}: expected 2 targets, got ${trial.targets.length}`);
          continue;
        }
        for (const cc of trial.crossChecks) {
          if (!caseLogic.evalClauseOnWorld(cc, trial.trueWorldMask)) {
            failures.push(`${model.id} @ ${tier.label}: check "${cc.text}" failed on trueWorldMask ${trial.trueWorldMask}`);
          }
        }
        if (tier.disputed > 0) {
          const fixed = trial.records.reduce((m, r) => (r.disputed ? m : m | (1 << r.index)), 0);
          const matchingWorlds = [];
          for (let w = 0; w < 64; w++) {
            if ((w & fixed) !== fixed) continue;
            if (!trial.crossChecks.every((cc) => caseLogic.evalClauseOnWorld(cc, w))) continue;
            const scored = wingCoupled.scoreCoupledRecords(model, trial.records, w);
            if (!scored) continue;
            const east = scored.filter((r) => r.wing === 0);
            const west = scored.filter((r) => r.wing === 1);
            if (east[0].score <= 0 || east[0].score === east[1].score) continue;
            if (west[0].score <= 0 || west[0].score === west[1].score) continue;
            matchingWorlds.push([east[0].id, west[0].id].sort().join(','));
          }
          const uniqueTargets = new Set(matchingWorlds);
          if (uniqueTargets.size !== 1 || !uniqueTargets.has(trial.targets.join(','))) {
            failures.push(`${model.id} @ ${tier.label}: ambiguous worlds ${[...uniqueTargets].join(' | ')}`);
          }
          const contrasts = wardDebrief.wardCheckContrasts(trial);
          if (contrasts.length !== trial.crossChecks.length) {
            failures.push(`${model.id} @ ${tier.label}: contrasts length mismatch`);
          }
        }
        const nonTarget = trial.records[0].shown.find((e) => !trial.targets.includes(e.id))?.id;
        const rival = clinicalBoard.wardRival(trial, nonTarget);
        if (!rival || !rival.reason) {
          failures.push(`${model.id} @ ${tier.label}: wardRival returned empty reason`);
        }
      }
    }
  }

  assert.equal(familiesCovered.size, 8, `Wing-coupled models must span all 8 families, got ${familiesCovered.size}`);
  assert.equal(phasesCovered.size, 3, `Wing-coupled models must span all 3 phases, got ${phasesCovered.size}`);
  assert.deepEqual(staticModels, [], `Static wing-coupled models found: ${staticModels.join(', ')}`);
  assert.deepEqual(failures, [], `Wing-coupled failures:\n${failures.join('\n')}`);
});

test('All 80 NBACK_COUPLED_MODELS span all 8 families & 3 phases, vary across seeds (0 static), and pass symmetric 3-patient generation + clashes + nbackRival', async () => {
  const { nbackCoupled, reasoningTypes, caseLayout, clinicalRound } = await loadMedicalGames();
  assert.equal(nbackCoupled.NBACK_COUPLED_MODELS.length, 80);
  const familiesCovered = new Set();
  const phasesCovered = new Set();
  const failures = [];
  const staticModels = [];
  const names = ['Avery', 'Blake', 'Casey'];

  for (const model of nbackCoupled.NBACK_COUPLED_MODELS) {
    const meta = reasoningTypes.REASONING_TYPE_LIST.find((r) => r.number === model.number);
    assert.ok(meta, `Missing reasoning meta for #${model.number}`);
    familiesCovered.add(meta.familyId);
    phasesCovered.add(meta.phase);

    const sigs = new Set();
    for (let s = 1; s <= 12; s++) {
      const rng = caseLayout.createRng(model.number * 2027 + s * 6131);
      const gen = nbackCoupled.generateCoupledNBackRound(model, {
        rng,
        names,
        winIdx: 0,
        domain: { id: model.domain },
        allowClash: false,
        useHandoff: false,
      });
      sigs.add(JSON.stringify(gen.lines));
    }
    if (sigs.size < 2) staticModels.push(`#${model.number}:${model.id}`);

    for (const winIdx of [0, 1, 2]) {
      for (const mode of [
        { useHandoff: false, allowClash: false },
        { useHandoff: true, allowClash: false },
        { useHandoff: true, allowClash: true },
      ]) {
        const rng = caseLayout.createRng(80000 + model.number * 97 + winIdx * 13 + (mode.allowClash ? 5 : 0));
        const gen = nbackCoupled.generateCoupledNBackRound(model, {
          rng,
          names,
          winIdx,
          domain: { id: model.domain },
          allowClash: mode.allowClash,
          useHandoff: mode.useHandoff,
        });
        if (gen.entries.length !== 3) {
          failures.push(`${model.id}: expected 3 entries`);
          continue;
        }
        const expectedVerdict = mode.allowClash ? 'clash' : winIdx;
        if (gen.verdict !== expectedVerdict) {
          failures.push(`${model.id} winIdx=${winIdx} clash=${mode.allowClash}: verdict ${gen.verdict} !== ${expectedVerdict}`);
        }
        const trialText = [gen.directive, gen.exclusionText || '', ...gen.fields, ...gen.lines].join(' ');
        if (wordCount(trialText) > 45) {
          failures.push(`${model.id} clash=${mode.allowClash}: rendered trial ${wordCount(trialText)}w > 45w`);
        }
        const mockTrial = {
          names,
          verdict: gen.verdict,
          isClash: gen.isClash,
          handoff: gen.handoff,
          excludedPatient: gen.excludedPatient,
          exclusionText: gen.exclusionText || null,
          nbackCoupledId: gen.nbackCoupledId,
          coupledBedsideWinner: gen.coupledBedsideWinner,
          rowReasons: gen.rowReasons,
          entries: gen.entries,
          reasoningMeta: meta,
          formIndex: 0,
          explanation: { rival: gen.rival },
        };
        for (const v of [0, 1, 2, 'clash']) {
          if (v === gen.verdict) continue;
          const rText = clinicalRound.nbackRival(mockTrial, v);
          if (typeof rText !== 'string' || rText.length < 15) {
            failures.push(`${model.id}: invalid nbackRival for verdict=${v}`);
          }
        }
      }
    }
  }

  assert.equal(familiesCovered.size, 8, `N-Back coupled models must span all 8 families, got ${familiesCovered.size}`);
  assert.equal(phasesCovered.size, 3, `N-Back coupled models must span all 3 phases, got ${phasesCovered.size}`);
  assert.deepEqual(staticModels, [], `Static N-Back coupled models found: ${staticModels.join(', ')}`);
  assert.deepEqual(failures, [], `N-Back coupled failures:\n${failures.join('\n')}`);
});

test('ClinicalDeckScheduler visits all 80 types with strict tier-load gating & calibrated T1–T6 wing-coupled rates', async () => {
  const { caseDecks, clinicalFormsMod } = await loadMedicalGames();

  for (const tierId of ['super-super-easy', 'super-easy', 'very-easy', 'medium', 'hard']) {
    const scheduler = new caseDecks.ClinicalDeckScheduler(123456);
    const seen = new Set();
    let prevType = null;
    let coupledCount = 0;
    let singleOrZeroCount = 0;
    let zeroOrCoupledCount = 0;

    for (let i = 0; i < 80; i++) {
      const trial = scheduler.nextTrial(tierId);
      assert.notEqual(trial.reasoningType, prevType, `Consecutive repeat on ${tierId} trial ${i}`);
      seen.add(trial.reasoningType);
      prevType = trial.reasoningType;
      if (trial.coupledId) {
        coupledCount++;
        zeroOrCoupledCount++;
      } else {
        const form = clinicalFormsMod.clinicalForm(trial.reasoningMeta.number, trial.formIndex);
        if (form.loadClass === 'single-step' || clinicalFormsMod.isZeroGrindForm(form)) singleOrZeroCount++;
        if (clinicalFormsMod.isZeroGrindForm(form) || form.loadClass === 'single-step') zeroOrCoupledCount++;
      }
    }
    console.log(`WARD_${tierId.toUpperCase()}_STATS`, JSON.stringify({
      seen: seen.size,
      coupledCount,
      coupledPct: Math.round((coupledCount / 80) * 1000) / 10,
      singleOrZeroPct: Math.round((singleOrZeroCount / 80) * 1000) / 10,
      zeroOrCoupledPct: Math.round((zeroOrCoupledCount / 80) * 1000) / 10,
    }));
    assert.equal(seen.size, 80, `${tierId} must visit all 80 reasoning types in 80 cases`);
    if (tierId === 'super-super-easy') {
      assert.equal(coupledCount, 0, 'T1 Intern should not emit dual-wing coupled boards');
      assert.ok(singleOrZeroCount >= 76, `T1 Intern should be >=95% single-step/zero-grind, got ${singleOrZeroCount}/80`);
    } else if (tierId === 'super-easy') {
      assert.equal(coupledCount, 0, 'T2 Resident stays single-target across both wings');
    } else if (tierId === 'medium' || tierId === 'hard') {
      assert.ok(coupledCount >= 64, `${tierId} should emit >=80% wing-coupled boards, got ${coupledCount}/80`);
      assert.ok(zeroOrCoupledCount >= 76, `${tierId} should be >=95% zero-grind/coupled, got ${zeroOrCoupledCount}/80`);
    } else {
      assert.ok(coupledCount >= 48, `${tierId} should emit >=60% wing-coupled boards, got ${coupledCount}/80`);
    }
  }
});

test('ClinicalNBackStream visits all 80 types across L1–L6 with balanced memory locks, active partner exclusions, high L5–L6 coupling, & <=45w budget', async () => {
  const { nbackCases, clinicalRound, clinicalFormsMod } = await loadMedicalGames();

  for (const level of [1, 2, 3, 4, 5, 6]) {
    const stream = new nbackCases.ClinicalNBackStream(level, 555000 + level * 19);
    const seen = new Set();
    let prevType = null;
    let clashCount = 0;
    let handoffCount = 0;
    let peerCoupledCount = 0;
    let lowGrindCount = 0;
    let maxTrialWords = 0;
    let scored = 0;
    let phaseMatch = 0;
    let targetMatch = 0;
    let domainMatch = 0;
    const exclusionFamilies = new Set();

    for (let i = 0; i < 160; i++) {
      const trial = stream.nextTrial();
      assert.notEqual(trial.reasoningType, prevType, `N-Back L${level} consecutive repeat at ${i}`);
      if (i < 80) seen.add(trial.reasoningType);
      prevType = trial.reasoningType;

      if (trial.isClash) clashCount++;
      if (trial.nbackCoupledId) {
        peerCoupledCount++;
        lowGrindCount++;
      } else {
        const form = clinicalFormsMod.clinicalForm(trial.reasoningMeta.number, trial.formIndex);
        if (clinicalFormsMod.isZeroGrindForm(form) || form.loadClass === 'single-step') lowGrindCount++;
      }
      if (trial.handoff) {
        handoffCount++;
        const joined = trial.entries.map((e) => e.report).join(' ');
        assert.equal(/\b(Page|Note)\b/.test(joined), false, `Found legacy Page/Note in handoff: ${joined}`);
      }
      if (trial.exclusionText) {
        exclusionFamilies.add(trial.exclusionText.split(' ').slice(0, 2).join(' '));
      }

      if (!trial.truth.isEncoding) {
        scored++;
        if (trial.truth.samePhase) phaseMatch++;
        if (trial.truth.sameTarget) targetMatch++;
        if (trial.truth.sameDomain) domainMatch++;
      }

      const trialText = [trial.directive, trial.exclusionText || '', ...trial.fields, ...trial.lines].join(' ');
      maxTrialWords = Math.max(maxTrialWords, wordCount(trialText));

      if (i < 80) {
        for (const v of [0, 1, 2, 'clash']) {
          if (v === trial.verdict) continue;
          const rivalText = clinicalRound.nbackRival(trial, v);
          assert.ok(typeof rivalText === 'string' && rivalText.length > 10, `Invalid nbackRival on L${level} trial ${i}`);
        }
      }
    }

    const phaseMatchPct = Math.round((phaseMatch / scored) * 1000) / 10;
    const targetMatchPct = Math.round((targetMatch / scored) * 1000) / 10;
    const domainMatchPct = Math.round((domainMatch / scored) * 1000) / 10;

    console.log(`NBACK_L${level}_STATS`, JSON.stringify({
      seen80: seen.size,
      peerCoupledPct: Math.round((peerCoupledCount / 160) * 1000) / 10,
      lowGrindPct: Math.round((lowGrindCount / 160) * 1000) / 10,
      phaseMatchPct,
      targetMatchPct,
      domainMatchPct,
      clashCount,
      handoffCount,
      exclusionFamilies: [...exclusionFamilies],
      maxTrialWords,
    }));

    assert.equal(seen.size, 80, `N-Back L${level} must visit all 80 reasoning types in first 80 rounds`);
    assert.ok(clashCount >= 10, `N-Back L${level} should include >=10 Clinical Clash rounds in 160, got ${clashCount}`);
    assert.ok(handoffCount >= 30, `N-Back L${level} should include >=30 handoff rounds in 160, got ${handoffCount}`);
    assert.ok(exclusionFamilies.size >= 3, `N-Back L${level} should emit active partner exclusion families, got ${[...exclusionFamilies].join(',')}`);
    assert.ok(maxTrialWords <= 45, `N-Back L${level} maxTrialWords ${maxTrialWords} exceeds 45 words`);
    assert.ok(phaseMatchPct >= 38 && phaseMatchPct <= 60, `L${level} phaseMatchPct ${phaseMatchPct}% out of 38–60% band`);
    assert.ok(targetMatchPct >= 38 && targetMatchPct <= 60, `L${level} targetMatchPct ${targetMatchPct}% out of 38–60% band`);
    assert.ok(domainMatchPct >= 38 && domainMatchPct <= 60, `L${level} domainMatchPct ${domainMatchPct}% out of 38–60% band`);
    if (level >= 5) {
      assert.ok(peerCoupledCount >= 128, `${level}-Back should have >=80% peer-coupled rounds, got ${peerCoupledCount}/160`);
      assert.ok(lowGrindCount >= 152, `${level}-Back should be >=95% zero-grind/peer-coupled, got ${lowGrindCount}/160`);
    }
  }
});

test('Prompt budgets (<= 20 words, <= 131 chars) & 100% inline medical-term gloss coverage across ALL 320 prompts', async () => {
  const { clinicalFormsMod, wingCoupled, nbackCoupled } = await loadMedicalGames();
  const allPrompts = [];

  for (let n = 1; n <= 80; n++) {
    for (const form of clinicalFormsMod.clinicalForms(n)) {
      allPrompts.push({
        id: `#${n}F${form.formIndex || 0} (${form.title})`,
        question: form.question,
        words: wordCount(form.question),
        chars: form.question.length,
        glossed: hasInlineGloss(form.question),
        loadClass: form.loadClass,
      });
    }
  }
  for (const m of wingCoupled.WING_COUPLED_MODELS) {
    allPrompts.push({
      id: `WING:${m.id} (#${m.number})`,
      question: m.question,
      words: wordCount(m.question),
      chars: m.question.length,
      glossed: hasInlineGloss(m.question),
      loadClass: 'wing-coupled',
    });
  }
  for (const m of nbackCoupled.NBACK_COUPLED_MODELS) {
    allPrompts.push({
      id: `NBACK:${m.id} (#${m.number})`,
      question: m.question,
      words: wordCount(m.question),
      chars: m.question.length,
      glossed: hasInlineGloss(m.question),
      loadClass: 'nback-coupled',
    });
  }

  const overWords = allPrompts.filter((p) => p.words > 20);
  const overChars = allPrompts.filter((p) => p.chars > 131);
  const unglossed = allPrompts.filter((p) => !p.glossed);
  const glossCount = allPrompts.length - unglossed.length;
  const glossPct = Math.round((glossCount / allPrompts.length) * 1000) / 10;
  const maxWords = Math.max(...allPrompts.map((p) => p.words));
  const maxChars = Math.max(...allPrompts.map((p) => p.chars));
  const meanWords = Math.round((allPrompts.reduce((s, p) => s + p.words, 0) / allPrompts.length) * 10) / 10;
  const loadDist = allPrompts.reduce((acc, p) => {
    acc[p.loadClass] = (acc[p.loadClass] || 0) + 1;
    return acc;
  }, {});

  console.log('PROMPT_BUDGET_AUDIT', JSON.stringify({
    totalPrompts: allPrompts.length,
    maxWords,
    meanWords,
    maxChars,
    glossCount,
    glossPct,
    loadDist,
    overWordsCount: overWords.length,
    overCharsCount: overChars.length,
  }));

  if (overWords.length) {
    console.log('OVER_WORDS:', overWords.map((p) => `${p.id} [${p.words}w/${p.chars}c]: ${p.question}`).join('\n'));
  }
  if (overChars.length) {
    console.log('OVER_CHARS:', overChars.map((p) => `${p.id} [${p.words}w/${p.chars}c]: ${p.question}`).join('\n'));
  }
  if (unglossed.length) {
    console.log('UNGLOSSED:', unglossed.map((p) => `${p.id}: ${p.question}`).join('\n'));
  }

  assert.equal(allPrompts.length, 320, `Expected 320 total prompts (160 base/transfer + 80 wing + 80 N-Back), got ${allPrompts.length}`);
  assert.equal(overWords.length, 0, `${overWords.length} prompts exceed 20 words`);
  assert.equal(overChars.length, 0, `${overChars.length} prompts exceed 131 chars`);
  assert.equal(unglossed.length, 0, `${unglossed.length} prompts lack inline medical-term gloss`);
});

test('Isolation & UI contract: no link to /medical-games on homepage or /games, exact ladder copy present', () => {
  const root = path.resolve(__dirname, '..');
  const homeHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const gamesHtml = fs.readFileSync(path.join(root, 'games/index.html'), 'utf8');
  const medHtml = fs.readFileSync(path.join(root, 'medical-games/index.html'), 'utf8');

  assert.equal(/medical-games/i.test(homeHtml), false, 'Front page must NOT link to /medical-games');
  assert.equal(/medical-games/i.test(gamesHtml), false, '/games/index.html must NOT link to /medical-games');

  for (const phrase of [
    'From Zero to Hero',
    'Climb the Ladder',
    'Tier 1 · Intern',
    'Tier 2 · Resident',
    'Tier 3 · Fellow',
    'Tier 4 · Attending',
    'Tier 5 · Trauma Lead',
    'Tier 6 · Chief',
    'Cases per shift',
    'Master speed',
    'Earliest bay 24 s',
    'Highlight candidate shortlist (Tiers 1–3)',
    'Start shift',
    'How it works',
    'All games',
  ]) {
    assert.ok(medHtml.includes(phrase), `medical-games/index.html missing expected label: "${phrase}"`);
  }
});

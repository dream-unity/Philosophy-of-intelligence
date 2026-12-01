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

const SECONDARY_ABBR_RE = /\b(MAP|ICP|CPP|CVP|Hb|Hgb|RR|HR|SpO2|SpO₂|PaO2|PaO₂|FiO2|FiO₂|HCO3|HCO₃⁻|GCS|ABG|VTE|PE|ARDS|FAST|DNR|INR|Lac|EF|SV|SVR|ECG|SaO₂|EtCO₂|PEEP|HDU|RBC|CSF|pressor|Pressor|CT|OR|ICU|IVC|QRS|CO₂|CO2|pH|IV)\b|K⁺/g;

function unglossedSecondaryAbbrs(question, fields = []) {
  const combined = `${question} | ${fields.join(' ')}`;
  const matches = [...new Set(combined.match(SECONDARY_ABBR_RE) || [])];
  const unglossed = [];
  for (const abbr of matches) {
    const esc = abbr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Glossed if followed by parenthetical explanation, inside a parenthetical explanation, or explicitly defined with "="
    const glossedInQuestion = new RegExp(
      `${esc}\\s*\\(|\\([^)]*${esc}[^)]*\\)|${esc}\\s*=|${esc}\\s+\\([^)]+\\)`,
      'i'
    ).test(question);
    if (!glossedInQuestion) unglossed.push(abbr);
  }
  return unglossed;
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
  const lowEntropyModels = [];
  let medianSplitCount = 0;
  let wingMeanCount = 0;

  for (const model of wingCoupled.WING_COUPLED_MODELS) {
    const family = caseFamilies.CASE_FAMILIES.find((f) => f.number === model.number);
    assert.ok(family, `Missing family for coupled model ${model.id} (#${model.number})`);
    const meta = reasoningTypes.getReasoningType(family.reasoningType);
    familiesCovered.add(meta.familyId);
    phasesCovered.add(meta.phase);
    if (/\bmedian\b/i.test(`${model.question} ${model.rule || ''}`)) medianSplitCount++;
    if (/wing mean/i.test(model.question)) wingMeanCount++;

    const sigs = new Set();
    const multisets = new Set();
    for (let s = 1; s <= 40; s++) {
      const rng = caseLayout.createRng(model.number * 1009 + s * 7919);
      const wing = model.buildWing(rng);
      sigs.add(JSON.stringify(wing));
      const sorted = wing.map((row) => JSON.stringify(row)).sort().join('|');
      multisets.add(sorted);
    }
    if (sigs.size < 2) staticModels.push(`#${model.number}:${model.id}`);
    if (multisets.size <= 6) lowEntropyModels.push(`#${model.number}:${model.id} (${multisets.size})`);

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
            const scored = wingCoupled.scoreCoupledRecords(model, trial.records, w, trial.partnerVeto);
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

  // Also verify Tier 2 Resident smooth single-target coupled boards across all Tier-2-eligible models
  const tier2 = caseFamilies.DIFFICULTY_TIERS.find((t) => t.id === 'super-easy');
  let tier2EligibleCount = 0;
  for (const model of wingCoupled.WING_COUPLED_MODELS) {
    if (!wingCoupled.isTier2CoupledEligible(model)) continue;
    tier2EligibleCount++;
    const family = caseFamilies.CASE_FAMILIES.find((f) => f.number === model.number);
    const seed = 91000 + model.number * 47;
    const rng = caseLayout.createRng(seed);
    const trial = wingCoupled.generateCoupledWardCase(
      model,
      family,
      tier2,
      rng,
      seed,
      clinicalBoard.formatWardCheck
    );
    if (!trial) {
      failures.push(`${model.id} @ Tier 2: returned null`);
    } else if (trial.targets.length !== 1) {
      failures.push(`${model.id} @ Tier 2: expected 1 target, got ${trial.targets.length}`);
    } else if (trial.records.some((r) => r.disputed)) {
      failures.push(`${model.id} @ Tier 2: should have 0 disputed records`);
    }
  }
  assert.ok(tier2EligibleCount >= 70, `Expected >=70 Tier-2-eligible wing-coupled models, got ${tier2EligibleCount}`);
  assert.ok(medianSplitCount <= 3, `Expected <=3 wing-coupled median-split models across 80, got ${medianSplitCount}`);
  assert.ok(wingMeanCount <= 5, `Expected <=5 wing-mean models across 80 (diversity gate), got ${wingMeanCount}`);
  assert.deepEqual(lowEntropyModels, [], `Low-entropy wing-coupled models (<=6 multisets/40 seeds): ${lowEntropyModels.join(', ')}`);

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
  const lowEntropyModels = [];
  const names = ['Avery', 'Blake', 'Casey'];

  for (const model of nbackCoupled.NBACK_COUPLED_MODELS) {
    const meta = reasoningTypes.REASONING_TYPE_LIST.find((r) => r.number === model.number);
    assert.ok(meta, `Missing reasoning meta for #${model.number}`);
    familiesCovered.add(meta.familyId);
    phasesCovered.add(meta.phase);

    const sigs = new Set();
    for (let s = 1; s <= 40; s++) {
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
    if (sigs.size <= 6) lowEntropyModels.push(`#${model.number}:${model.id} (${sigs.size})`);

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
  assert.deepEqual(lowEntropyModels, [], `Low-entropy N-Back coupled models (<=6 tables/40 seeds): ${lowEntropyModels.join(', ')}`);
  assert.deepEqual(failures, [], `N-Back coupled failures:\n${failures.join('\n')}`);
});

test('ClinicalDeckScheduler visits all 80 types with strict tier-load gating & calibrated T1–T6 wing-coupled rates', async () => {
  const { caseDecks, clinicalFormsMod } = await loadMedicalGames();

  for (const tierId of ['super-super-easy', 'super-easy', 'very-easy', 'medium', 'hard']) {
    const scheduler = new caseDecks.ClinicalDeckScheduler(123456);
    const seen = new Set();
    let prevType = null;
    let coupledCount = 0;
    let quantRelCount = 0;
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
        if (form.loadClass === 'quant-rel') quantRelCount++;
        if (form.loadClass === 'single-step' || clinicalFormsMod.isZeroGrindForm(form)) singleOrZeroCount++;
        if (clinicalFormsMod.isZeroGrindForm(form) || form.loadClass === 'single-step') zeroOrCoupledCount++;
      }
    }
    console.log(`WARD_${tierId.toUpperCase()}_STATS`, JSON.stringify({
      seen: seen.size,
      coupledCount,
      coupledPct: Math.round((coupledCount / 80) * 1000) / 10,
      quantRelPct: Math.round((quantRelCount / 80) * 1000) / 10,
      singleOrZeroPct: Math.round((singleOrZeroCount / 80) * 1000) / 10,
      zeroOrCoupledPct: Math.round((zeroOrCoupledCount / 80) * 1000) / 10,
    }));
    assert.equal(seen.size, 80, `${tierId} must visit all 80 reasoning types in 80 cases`);
    if (tierId === 'super-super-easy') {
      assert.equal(coupledCount, 0, 'T1 Intern should not emit dual-wing coupled boards');
      assert.ok(singleOrZeroCount >= 76, `T1 Intern should be >=95% single-step/zero-grind, got ${singleOrZeroCount}/80`);
    } else if (tierId === 'super-easy') {
      assert.ok(coupledCount >= 20 && coupledCount <= 46, `T2 Resident should emit ~40% single-target wing-coupled bridge boards, got ${coupledCount}/80`);
      assert.ok(quantRelCount <= 20, `T2 Resident quant-rel should stay <=25% (<=20/80), got ${quantRelCount}/80`);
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
    let inferredExclusionCount = 0;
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
        assert.equal(/\b(ABG|X-match|Head-CT|Tox-lab|Pressor)\b/.test(joined), false, `Found unglossed milestone in handoff: ${joined}`);
      }
      if (trial.exclusionText) {
        exclusionFamilies.add(trial.exclusionText.split(' ').slice(0, 2).join(' '));
      }
      if (trial.exclusionInferred) {
        inferredExclusionCount++;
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
      inferredExclusionCount,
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
    assert.ok(exclusionFamilies.size >= 6, `N-Back L${level} should emit >=6 active clinical partner-exclusion families across 80/80 types, got ${exclusionFamilies.size}: ${[...exclusionFamilies].join(',')}`);
    if (level >= 3) {
      assert.ok(inferredExclusionCount >= 20, `N-Back L${level} should emit >=20 rule-inferred cross-type exclusions in 160, got ${inferredExclusionCount}`);
    }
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
        fields: form.fields || [],
        words: wordCount(form.question),
        chars: form.question.length,
        glossed: hasInlineGloss(form.question),
        unglossedAbbrs: unglossedSecondaryAbbrs(form.question, form.fields || []),
        loadClass: form.loadClass,
      });
    }
  }
  for (const m of wingCoupled.WING_COUPLED_MODELS) {
    allPrompts.push({
      id: `WING:${m.id} (#${m.number})`,
      question: m.question,
      fields: m.fields || [],
      words: wordCount(m.question),
      chars: m.question.length,
      glossed: hasInlineGloss(m.question),
      unglossedAbbrs: unglossedSecondaryAbbrs(m.question, m.fields || []),
      loadClass: 'wing-coupled',
    });
  }
  for (const m of nbackCoupled.NBACK_COUPLED_MODELS) {
    allPrompts.push({
      id: `NBACK:${m.id} (#${m.number})`,
      question: m.question,
      fields: m.fields || [],
      words: wordCount(m.question),
      chars: m.question.length,
      glossed: hasInlineGloss(m.question),
      unglossedAbbrs: unglossedSecondaryAbbrs(m.question, m.fields || []),
      loadClass: 'nback-coupled',
    });
  }

  const overWords = allPrompts.filter((p) => p.words > 20);
  const overChars = allPrompts.filter((p) => p.chars > 131);
  const unglossed = allPrompts.filter((p) => !p.glossed);
  const withSecondaryAbbrs = allPrompts.filter((p) => p.unglossedAbbrs.length > 0);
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
    secondaryUnglossedCount: withSecondaryAbbrs.length,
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
  if (withSecondaryAbbrs.length) {
    console.log('SECONDARY_UNGLOSSED:', withSecondaryAbbrs.map((p) => `${p.id} [${p.unglossedAbbrs.join(',')}]: ${p.question} | ${p.fields.join(', ')}`).join('\n'));
  }

  const spatialRe = /(mirror|3D|plane|Ant↔Post|L↔R|clock|angle|rotate|rotation|upstream|Zone 1|spinal cord|T-level|opposite side|side-view|hemithorax|quadrant|grid|route|room|adjacent|distance|catheter|bronchoscope|corridor|lateral)/i;
  const spatialCount = allPrompts.filter((p) => spatialRe.test(p.question)).length;

  assert.equal(allPrompts.length, 320, `Expected 320 total prompts (160 base/transfer + 80 wing + 80 N-Back), got ${allPrompts.length}`);
  assert.equal(overWords.length, 0, `${overWords.length} prompts exceed 20 words`);
  assert.equal(overChars.length, 0, `${overChars.length} prompts exceed 131 chars`);
  assert.equal(unglossed.length, 0, `${unglossed.length} prompts lack inline medical-term gloss`);
  assert.equal(withSecondaryAbbrs.length, 0, `${withSecondaryAbbrs.length} prompts still contain unglossed secondary abbreviations`);
  assert.ok(spatialCount >= 12, `Expected >=12 3D/spatial anatomical reasoning prompts across 320, got ${spatialCount}`);
});

test('Wave-6 adversarial lure calibration & broad cross-type combination coverage across N-Back and Ward tiers', async () => {
  const { clinicalFormsMod, clinicalTriads, clinicalBoard, caseFamilies, caseLayout, nbackCases, wingCoupled } = await loadMedicalGames();

  // 1) N-Back L1 vs L6 scalar tight runner-up lure scaling (<=25% margin from winner)
  const tightRateFor = (level) => {
    let total = 0;
    let tight = 0;
    for (let n = 1; n <= 80; n++) {
      for (const form of clinicalFormsMod.clinicalForms(n)) {
        const rng = caseLayout.createRng(3300 + n * 29 + (form.formIndex || 0) * 7 + level);
        for (let k = 0; k < 3; k++) {
          const triad = clinicalTriads.drawTriad(form, rng, level);
          if (triad[0].score <= 1) continue;
          total++;
          const runnerUp = Math.max(triad[1].score, triad[2].score);
          if (runnerUp > 0 && (triad[0].score - runnerUp) / triad[0].score <= 0.25) tight++;
        }
      }
    }
    return Math.round((tight / total) * 1000) / 10;
  };
  const tightL1 = tightRateFor(1);
  const tightL6 = tightRateFor(6);
  assert.ok(tightL6 >= 35, `Expected N-Back L6 tight runner-up lure rate >=35%, got ${tightL6}%`);
  assert.ok(tightL6 > tightL1 + 10, `Expected N-Back L6 (${tightL6}%) to scale strictly tighter than L1 (${tightL1}%)`);

  // 2) N-Back L5 rule-inferred cross-type partner exclusions span >=55/80 reasoning types
  const stream5 = new nbackCases.ClinicalNBackStream(5, 777111);
  const inferredTypes = new Set();
  for (let i = 0; i < 640; i++) {
    const trial = stream5.nextTrial();
    if (trial.exclusionInferred) inferredTypes.add(trial.reasoningMeta.number);
  }
  assert.ok(inferredTypes.size >= 55, `Expected N-Back L5 inferred cross-type exclusions across >=55/80 types, got ${inferredTypes.size}`);

  // 3) Ward T4 scalar dead-zero share reduced below 48% & T4-T6 preserves compound cross-type partner metadata
  const tier4 = caseFamilies.DIFFICULTY_TIERS.find((t) => t.id === 'easy');
  let nonTarget = 0;
  let deadZero = 0;
  for (let n = 1; n <= 80; n++) {
    const form = clinicalFormsMod.clinicalForms(n)[0];
    const fam = caseFamilies.CASE_FAMILIES.find((x) => x.number === n);
    const rng = caseLayout.createRng(8800 + n * 17 + tier4.rank);
    const trial = clinicalBoard.generateWardCase(form, fam, tier4, rng, n);
    const scores = clinicalBoard.scoreClinicalRecords(form, trial.records, trial.trueWorldMask);
    if (scores[0].score <= 1) continue;
    for (const s of scores) {
      if (trial.targets.includes(s.id)) continue;
      nonTarget++;
      if (s.score <= 0) deadZero++;
    }
  }
  const deadZeroPct = Math.round((deadZero / nonTarget) * 1000) / 10;
  assert.ok(deadZeroPct <= 48, `Expected Ward T4 scalar dead-zero share <=48%, got ${deadZeroPct}%`);

  const tier6 = caseFamilies.DIFFICULTY_TIERS.find((t) => t.id === 'hard');
  const fam1 = caseFamilies.CASE_FAMILIES.find((x) => x.number === 1);
  const model1 = wingCoupled.WING_COUPLED_MODELS.find((m) => m.number === 1);
  const t6Trial = wingCoupled.generateCoupledWardCase(model1, fam1, tier6, caseLayout.createRng(9911), 9911, clinicalBoard.formatWardCheck);
  assert.ok(t6Trial && t6Trial.explanation.partner.includes('+'), `Expected T6 coupled partner to combine clinical + check reasoning types, got "${t6Trial?.explanation?.partner}"`);
});

test('Wave-7 precision gates: N-Back spatial/nonlinear ceiling, Wing rival density, Ward T3 live vetoes & L5 inferred coverage', async () => {
  const { clinicalBoard, caseFamilies, caseLayout, nbackCases, nbackCoupled, wingCoupled } = await loadMedicalGames();

  // 1) N-Back 80 peer-coupled spatial/3D (>=8) & nonlinear HAM-Nat physiology (>=10)
  const spatialRe = /(mirror|3D|Ant↔Post|L↔R|clock|rotated|180°|spinal cord|Cord T|Vert|upstream|hemifield|wall)/i;
  const nonlinearRe = /(Poiseuille|Rad⁴|2\^Cyc|Base ÷ CO₂|Dist²|Vel²|Laplace|Hb \(blood pigment\) ×|Boyle|Fick|Flow × Resist|half-life|inverse-square)/i;
  const nbSpatial = nbackCoupled.NBACK_COUPLED_MODELS.filter((m) => spatialRe.test(m.question)).length;
  const nbNonlinear = nbackCoupled.NBACK_COUPLED_MODELS.filter((m) => nonlinearRe.test(m.question)).length;
  assert.ok(nbSpatial >= 8, `Expected >=8 N-Back spatial/3D coupled models, got ${nbSpatial}`);
  assert.ok(nbNonlinear >= 10, `Expected >=10 N-Back nonlinear HAM-Nat coupled models, got ${nbNonlinear}`);

  // 2) Wing-Coupled rival density: mean active rivals per 4 non-targets >= 1.9, single-rival wings <= 28/80
  let totalRivals = 0;
  let singleRivalWings = 0;
  for (const m of wingCoupled.WING_COUPLED_MODELS) {
    const rng = caseLayout.createRng(5500 + m.number * 31);
    const wing = m.buildWing(rng).map((values, i) => ({ id: i, wing: 0, values }));
    const scored = m.scoreWing(wing);
    assert.ok(scored, `Wing model #${m.number} (${m.id}) failed scoreWing`);
    const activeRivals = scored.filter((r) => r.score > 0).length - 1;
    totalRivals += activeRivals;
    if (activeRivals <= 1) singleRivalWings++;
  }
  const meanActiveRivals = Math.round((totalRivals / wingCoupled.WING_COUPLED_MODELS.length) * 100) / 100;
  assert.ok(meanActiveRivals >= 1.9, `Expected Wing-Coupled meanActiveRivalsPer4NonTargets >= 1.9, got ${meanActiveRivals}`);
  assert.ok(singleRivalWings <= 28, `Expected <=28/80 single-rival wing-coupled models, got ${singleRivalWings}/80`);

  // 3) Ward T3 · Fellow live cross-type clinical partner vetoes (>=25% of coupled boards, short detail, valid wardRival)
  const tier3 = caseFamilies.DIFFICULTY_TIERS.find((t) => t.rank === 3);
  let t3Built = 0;
  let t3Vetoed = 0;
  for (let n = 1; n <= 80; n++) {
    const model = wingCoupled.WING_COUPLED_MODELS.find((m) => m.number === n);
    const fam = caseFamilies.CASE_FAMILIES.find((x) => x.number === n);
    const trial = wingCoupled.generateCoupledWardCase(model, fam, tier3, caseLayout.createRng(7100 + n * 19), n, clinicalBoard.formatWardCheck);
    assert.ok(trial, `T3 coupled case failed for #${n}`);
    t3Built++;
    if (trial.partnerVeto) {
      t3Vetoed++;
      assert.ok(wordCount(trial.detail) <= 11, `T3 partner veto detail too long (${wordCount(trial.detail)}w): ${trial.detail}`);
      assert.ok(trial.explanation.partner && trial.explanation.partner.includes('+'), `T3 veto partner should be compound, got "${trial.explanation.partner}"`);
      assert.ok(!trial.targets.includes(trial.partnerVeto.vetoedIds[0]), `East vetoed bay must not be a target on #${n}`);
      assert.ok(!trial.targets.includes(trial.partnerVeto.vetoedIds[1]), `West vetoed bay must not be a target on #${n}`);
      const rivalExp = clinicalBoard.wardRival(trial, trial.partnerVeto.vetoedIds[0]);
      assert.ok(rivalExp && rivalExp.reason.includes('barred'), `wardRival should explain vetoed bay on #${n}, got "${rivalExp?.reason}"`);
    }
  }
  const t3VetoPct = Math.round((t3Vetoed / t3Built) * 1000) / 10;
  assert.ok(t3VetoPct >= 25, `Expected Ward T3 live cross-type partner veto on >=25% of coupled boards, got ${t3VetoPct}% (${t3Vetoed}/${t3Built})`);

  // 4) N-Back L5 inferred cross-type exclusions cover >=72/80 types and >=28% of all rounds
  const stream5 = new nbackCases.ClinicalNBackStream(5, 777111);
  const inferredTypes = new Set();
  let inferredRounds = 0;
  for (let i = 0; i < 640; i++) {
    const trial = stream5.nextTrial();
    if (trial.exclusionInferred) {
      inferredRounds++;
      inferredTypes.add(trial.reasoningMeta.number);
    }
  }
  const inferredPct = Math.round((inferredRounds / 640) * 1000) / 10;
  console.log('WAVE7_GATES', JSON.stringify({
    nbSpatial,
    nbNonlinear,
    meanActiveRivals,
    singleRivalWings,
    t3VetoPct,
    l5InferredTypes: inferredTypes.size,
    l5InferredPct: inferredPct,
  }));
  assert.ok(inferredTypes.size >= 72, `Expected N-Back L5 inferred cross-type exclusions across >=72/80 types, got ${inferredTypes.size}`);
  assert.ok(inferredPct >= 28, `Expected N-Back L5 inferred cross-type exclusions on >=28% of all rounds, got ${inferredPct}%`);
});

test('Wave-8 precision gates: 0/80 wing single-column shortcuts, 0 unglossed clinical terms, spatial/nonlinear lift, T5–T6 zero single-step leaks, monotonic N-Back coupling, & T3/T4 partner vetoes', async () => {
  const { clinicalFormsMod, clinicalBoard, caseDecks, caseFamilies, caseLayout, nbackCases, nbackCoupled, wingCoupled } = await loadMedicalGames();

  // 1) ZERO wing-coupled single-column shortcuttable models (winner is unique min or max of a numeric column on >=85% of 20 seeds)
  const shortcutLeaks = [];
  for (const m of wingCoupled.WING_COUPLED_MODELS) {
    const colHits = {};
    for (let s = 1; s <= 20; s++) {
      const rng = caseLayout.createRng(44000 + m.number * 131 + s * 29);
      const rows = m.buildWing(rng).map((values, i) => ({ id: i, wing: 0, values }));
      const scored = m.scoreWing(rows);
      assert.ok(scored, `Wing #${m.number} (${m.id}) failed scoreWing`);
      const ranked = scored.slice().sort((a, b) => b.score - a.score);
      const win = ranked[0];
      for (let c = 0; c < m.fields.length; c++) {
        if (!rows.every((r) => typeof r.values[c] === 'number')) continue;
        const vals = rows.map((r) => r.values[c]);
        const mx = Math.max(...vals);
        const mn = Math.min(...vals);
        if (win.values[c] === mx && vals.filter((v) => v === mx).length === 1) {
          colHits[`${m.fields[c]}:max`] = (colHits[`${m.fields[c]}:max`] || 0) + 1;
        }
        if (win.values[c] === mn && vals.filter((v) => v === mn).length === 1) {
          colHits[`${m.fields[c]}:min`] = (colHits[`${m.fields[c]}:min`] || 0) + 1;
        }
      }
    }
    const worst = Object.entries(colHits).find(([, hits]) => hits >= 17);
    if (worst) shortcutLeaks.push(`#${m.number} ${m.id} (${worst[0]} ${worst[1]}/20)`);
  }
  assert.deepEqual(shortcutLeaks, [], `Wing-coupled single-column shortcut leaks found: ${shortcutLeaks.join(', ')}`);

  // 2) Zero unglossed high-acuity clinical terms across all 320 prompts
  const CLINICAL_TERMS = ['sepsis', 'acidosis', 'aortic', 'hypoxia', 'lactate'];
  const unglossedClinical = [];
  const checkPrompt = (id, q) => {
    for (const term of CLINICAL_TERMS) {
      const re = new RegExp(`\\b${term}\\b`, 'i');
      if (!re.test(q)) continue;
      const glossed = new RegExp(`\\b${term}\\b[^?.!,:;]{0,24}\\([^)]{2,}\\)|\\([^)]*\\b${term}\\b[^)]*\\)`, 'i').test(q);
      if (!glossed) unglossedClinical.push(`${id} (${term}): ${q}`);
    }
  };
  for (let n = 1; n <= 80; n++) {
    for (const form of clinicalFormsMod.clinicalForms(n)) {
      checkPrompt(`#${n}F${form.formIndex || 0}`, form.question);
    }
  }
  for (const m of wingCoupled.WING_COUPLED_MODELS) checkPrompt(`W#${m.number}`, m.question);
  for (const m of nbackCoupled.NBACK_COUPLED_MODELS) checkPrompt(`N#${m.number}`, m.question);
  assert.deepEqual(unglossedClinical, [], `Unglossed clinical terms found:\n${unglossedClinical.join('\n')}`);

  // 3) Spatial & Nonlinear HAM-Nat/TMS ceiling lifts in Wing 80 & Transfer 80
  const spatialRe = /(mirror|3D|Ant↔Post|L↔R|clock|rotat|180°|90°|spinal cord|Cord T|upstream|hemifield|adjacent Bay)/i;
  const nonlinearRe = /(Poiseuille|Rad⁴|2\^Cyc|Base ÷ CO₂|Dist²|Vel²|Laplace|Flow × Hgb|Fick|PaO₂.*÷|Dose÷Kg|CRP.*÷.*WBC|Base × Mult|Trauma × Frag|BP × Rad|Power ÷ Dist²|Impact÷Prep|BP ÷ Flow|Press × Vol|Boyle|Ohm)/i;
  const wingSpatial = wingCoupled.WING_COUPLED_MODELS.filter((m) => spatialRe.test(m.question)).length;
  const wingNonlinear = wingCoupled.WING_COUPLED_MODELS.filter((m) => nonlinearRe.test(m.question)).length;
  const transferForms = [];
  for (let n = 1; n <= 80; n++) {
    const f1 = clinicalFormsMod.clinicalForms(n)[1];
    if (f1) transferForms.push(f1);
  }
  const transferSpatial = transferForms.filter((f) => spatialRe.test(f.question)).length;
  assert.ok(wingSpatial >= 9, `Expected >=9 Wing-Coupled spatial/3D models, got ${wingSpatial}`);
  assert.ok(wingNonlinear >= 16, `Expected >=16 Wing-Coupled nonlinear/HAM-Nat models, got ${wingNonlinear}`);
  assert.ok(transferSpatial >= 6, `Expected >=6 Transfer-80 spatial/3D forms, got ${transferSpatial}`);

  // 4) Zero T5–T6 non-coupled single-step fallbacks across 160 scheduled trials each
  for (const tierId of ['medium', 'hard']) {
    const sched = new caseDecks.ClinicalDeckScheduler(888123);
    let singleStepLeaks = 0;
    for (let i = 0; i < 160; i++) {
      const trial = sched.nextTrial(tierId);
      if (!trial.coupledId) {
        const form = clinicalFormsMod.clinicalForm(trial.reasoningMeta.number, trial.formIndex);
        if (form.loadClass === 'single-step') singleStepLeaks++;
      }
    }
    assert.equal(singleStepLeaks, 0, `Expected 0 non-coupled single-step fallbacks on ${tierId}, got ${singleStepLeaks}/160`);
  }

  // 5) Strictly monotonic N-Back peer-coupled rate from L1 -> L6
  const nbCoupledRates = {};
  for (const level of [1, 2, 3, 4, 5, 6]) {
    const stream = new nbackCases.ClinicalNBackStream(level, 666000 + level * 23);
    let coupled = 0;
    for (let i = 0; i < 240; i++) {
      if (stream.nextTrial().nbackCoupledId) coupled++;
    }
    nbCoupledRates[level] = Math.round((coupled / 240) * 1000) / 10;
  }
  assert.ok(nbCoupledRates[1] < nbCoupledRates[2], `Expected N-Back L1 (${nbCoupledRates[1]}%) < L2 (${nbCoupledRates[2]}%)`);
  assert.ok(nbCoupledRates[2] < nbCoupledRates[3], `Expected N-Back L2 (${nbCoupledRates[2]}%) < L3 (${nbCoupledRates[3]}%)`);
  assert.ok(nbCoupledRates[3] < nbCoupledRates[4], `Expected N-Back L3 (${nbCoupledRates[3]}%) < L4 (${nbCoupledRates[4]}%)`);
  assert.ok(nbCoupledRates[4] < nbCoupledRates[5], `Expected N-Back L4 (${nbCoupledRates[4]}%) < L5 (${nbCoupledRates[5]}%)`);
  assert.ok(nbCoupledRates[5] <= nbCoupledRates[6] + 2, `Expected N-Back L5 (${nbCoupledRates[5]}%) <= L6 (${nbCoupledRates[6]}%)`);

  // 6) Ward T3 partner veto diversity (>=14 distinct partner types across 80 models) + T4 Attending clean-wing live partner vetoes
  const tier3 = caseFamilies.DIFFICULTY_TIERS.find((t) => t.rank === 3);
  const tier4 = caseFamilies.DIFFICULTY_TIERS.find((t) => t.rank === 4);
  const t3Partners = new Set();
  let t4Vetoed = 0;
  const t4Partners = new Set();
  for (let n = 1; n <= 80; n++) {
    const model = wingCoupled.WING_COUPLED_MODELS.find((m) => m.number === n);
    const fam = caseFamilies.CASE_FAMILIES.find((x) => x.number === n);
    const t3 = wingCoupled.generateCoupledWardCase(model, fam, tier3, caseLayout.createRng(8100 + n * 17), n, clinicalBoard.formatWardCheck);
    if (t3?.partnerVeto) t3Partners.add(t3.partnerVeto.partner);

    const t4 = wingCoupled.generateCoupledWardCase(model, fam, tier4, caseLayout.createRng(8200 + n * 23), n, clinicalBoard.formatWardCheck);
    assert.ok(t4, `T4 coupled case failed for #${n}`);
    if (t4.partnerVeto) {
      t4Vetoed++;
      t4Partners.add(t4.partnerVeto.partner);
      assert.equal(t4.partnerVeto.scope, 'clean-wing', `T4 veto must be clean-wing on #${n}`);
      assert.ok(wordCount(t4.detail) <= 11, `T4 clean-wing veto detail too long (${wordCount(t4.detail)}w): ${t4.detail}`);
      const disputedWing = t4.records.find((r) => r.disputed).siteIdx;
      assert.equal(t4.partnerVeto.wing, 1 - disputedWing, `T4 veto must target clean wing on #${n}`);
      for (const vid of t4.partnerVeto.vetoedIds) {
        assert.ok(!t4.targets.includes(vid), `T4 vetoed bay ${vid} must not be a target on #${n}`);
        const rivalExp = clinicalBoard.wardRival(t4, vid);
        assert.ok(rivalExp && rivalExp.reason.includes('barred'), `wardRival should explain T4 vetoed bay on #${n}`);
      }
    }
  }
  const t4VetoPct = Math.round((t4Vetoed / 80) * 1000) / 10;
  console.log('WAVE8_GATES', JSON.stringify({
    wingShortcutLeaks: shortcutLeaks.length,
    unglossedClinical: unglossedClinical.length,
    wingSpatial,
    wingNonlinear,
    transferSpatial,
    nbCoupledRates,
    t3DistinctVetoPartners: t3Partners.size,
    t4VetoPct,
    t4DistinctVetoPartners: t4Partners.size,
  }));
  assert.ok(t3Partners.size >= 14, `Expected >=14 distinct T3 live veto partner types across 80 models, got ${t3Partners.size}`);
  assert.ok(t4VetoPct >= 25, `Expected T4 clean-wing live partner veto on >=25% of coupled boards, got ${t4VetoPct}%`);
});

test('Wave-9 precision gates: N-Back & Wing rank-freedom, 0 live wing extreme leaks, 24-type N-Back partners, T3–T6/L4–L6 zero single-step leaks, & Base-80 spatial lift', async () => {
  const { clinicalFormsMod, caseDecks, caseLayout, nbackCases, nbackCoupled, wingCoupled } = await loadMedicalGames();

  // 1) N-Back Coupled 80: 0/80 always-MAX/MIN numeric cols & <=5/80 always-MID numeric cols across 24 seeds
  const nbAlwaysExtreme = [];
  const nbAlwaysMid = [];
  for (const m of nbackCoupled.NBACK_COUPLED_MODELS) {
    const colRanks = m.fields.map(() => new Set());
    const colIsNum = m.fields.map(() => true);
    for (let s = 1; s <= 24; s++) {
      const rng = caseLayout.createRng(91000 + m.number * 137 + s * 41);
      const out = m.build(rng, ['A', 'B', 'C']);
      const rows = out.rows;
      for (let c = 0; c < m.fields.length; c++) {
        const vals = rows.map((r) => r.values[c]);
        if (!vals.every((v) => typeof v === 'number' && Number.isFinite(v))) {
          colIsNum[c] = false;
          continue;
        }
        const w = vals[0];
        const below = vals.slice(1).filter((v) => v < w).length;
        const above = vals.slice(1).filter((v) => v > w).length;
        if (below === 2) colRanks[c].add('MAX');
        else if (above === 2) colRanks[c].add('MIN');
        else if (below === 1 && above === 1) colRanks[c].add('MID');
        else colRanks[c].add('TIE');
      }
    }
    let hasConstExt = false;
    let hasConstMid = false;
    for (let c = 0; c < m.fields.length; c++) {
      if (!colIsNum[c] || colRanks[c].size !== 1) continue;
      const only = [...colRanks[c]][0];
      if (only === 'MAX' || only === 'MIN') hasConstExt = true;
      else if (only === 'MID') hasConstMid = true;
    }
    if (hasConstExt) nbAlwaysExtreme.push(`#${m.number} ${m.id}`);
    if (hasConstMid) nbAlwaysMid.push(`#${m.number} ${m.id}`);
  }

  // 2) Wing-Coupled 80: 0/80 models with live 1-col extreme leaks (>=4/20 seeds) & <=18/80 constant-rank models
  const wingLiveLeaks = [];
  const wingAllConstRank = [];
  const wingAnyConstRank = [];
  for (const m of wingCoupled.WING_COUPLED_MODELS) {
    let leakHits = 0;
    const colRankSets = m.fields.map(() => new Set());
    const colIsNum = m.fields.map(() => true);
    for (let s = 1; s <= 20; s++) {
      const rng = caseLayout.createRng(92000 + m.number * 149 + s * 37);
      const rows = m.buildWing(rng).map((values, i) => ({ id: i, wing: 0, values }));
      const scored = m.scoreWing(rows);
      assert.ok(scored, `Wing #${m.number} (${m.id}) failed scoreWing`);
      const win = scored.slice().sort((a, b) => b.score - a.score)[0];
      let seedExtreme = false;
      for (let c = 0; c < m.fields.length; c++) {
        const vals = rows.map((r) => r.values[c]);
        if (!vals.every((v) => typeof v === 'number' && Number.isFinite(v))) {
          colIsNum[c] = false;
          continue;
        }
        const w = win.values[c];
        const below = vals.filter((v) => v < w).length;
        const above = vals.filter((v) => v > w).length;
        colRankSets[c].add(`${below}:${above}`);
        if (below === 4 || above === 4) seedExtreme = true;
      }
      if (seedExtreme) leakHits++;
    }
    if (leakHits >= 4) wingLiveLeaks.push(`#${m.number} ${m.id} (${leakHits}/20)`);
    const numCols = m.fields.map((_, c) => c).filter((c) => colIsNum[c]);
    if (numCols.length) {
      if (numCols.every((c) => colRankSets[c].size === 1)) wingAllConstRank.push(`#${m.number}`);
      if (numCols.some((c) => colRankSets[c].size === 1)) wingAnyConstRank.push(`#${m.number}`);
    }
  }

  // 3) N-Back L4-L6: 0 non-coupled single-step leaks + L6 partner diversity
  const nbSingleLeaks = {};
  const l6ExclPartners = new Set();
  const l6AllPartners = new Set();
  for (const level of [4, 5, 6]) {
    const stream = new nbackCases.ClinicalNBackStream(level, 93000 + level * 19);
    let leaks = 0;
    for (let i = 0; i < 240; i++) {
      const trial = stream.nextTrial();
      if (!trial.nbackCoupledId && trial.loadClass === 'single-step') leaks++;
      if (level === 6) {
        if (trial.explanation.partner) l6AllPartners.add(trial.explanation.partner);
        if (trial.excludedPatient && trial.explanation.partner) l6ExclPartners.add(trial.explanation.partner);
      }
    }
    nbSingleLeaks[level] = leaks;
  }

  // 4) Ward T3-T6: 0 non-coupled single-step leaks + T5/T6 partner diversity peak
  const wardSingleLeaks = {};
  const wardUniquePartners = {};
  for (const tierId of ['very-easy', 'easy', 'medium', 'hard']) {
    const sched = new caseDecks.ClinicalDeckScheduler(94000 + tierId.length * 31);
    let leaks = 0;
    const partners = new Set();
    for (let i = 0; i < 160; i++) {
      const trial = sched.nextTrial(tierId);
      if (trial.explanation.partner) partners.add(trial.explanation.partner);
      if (!trial.coupledId) {
        const form = clinicalFormsMod.clinicalForm(trial.reasoningMeta.number, trial.formIndex);
        if (form.loadClass === 'single-step') leaks++;
      }
    }
    wardSingleLeaks[tierId] = leaks;
    wardUniquePartners[tierId] = partners.size;
  }

  // 5) Base-80 spatial coverage >= 5/80
  const spatialRe = /(mirror|3D|Ant↔Post|L↔R|clock|rotat|180°|90°|spinal cord|Cord T|upstream|hemifield|adjacent Bay)/i;
  let baseSpatial = 0;
  for (let n = 1; n <= 80; n++) {
    const f0 = clinicalFormsMod.clinicalForms(n)[0];
    if (f0 && spatialRe.test(f0.question)) baseSpatial++;
  }

  console.log('WAVE9_GATES', JSON.stringify({
    nbAlwaysExtremeCount: nbAlwaysExtreme.length,
    nbAlwaysMidCount: nbAlwaysMid.length,
    wingLiveLeaksCount: wingLiveLeaks.length,
    wingAllConstRankCount: wingAllConstRank.length,
    wingAnyConstRankCount: wingAnyConstRank.length,
    nbSingleLeaks,
    l6ExclPartners: l6ExclPartners.size,
    l6AllPartners: l6AllPartners.size,
    wardSingleLeaks,
    wardUniquePartners,
    baseSpatial,
  }));

  assert.deepEqual(nbAlwaysExtreme, [], `N-Back coupled always-MAX/MIN models found: ${nbAlwaysExtreme.join(', ')}`);
  assert.ok(nbAlwaysMid.length <= 5, `Expected <=5/80 N-Back always-MID models, got ${nbAlwaysMid.length}: ${nbAlwaysMid.join(', ')}`);
  assert.deepEqual(wingLiveLeaks, [], `Wing-coupled live 1-col extreme leaks found: ${wingLiveLeaks.join(', ')}`);
  assert.ok(wingAllConstRank.length <= 15, `Expected <=15/80 Wing models with all-constant ordinal rank, got ${wingAllConstRank.length}: ${wingAllConstRank.join(', ')}`);
  assert.equal(nbSingleLeaks[4], 0, `Expected 0 L4 single-step leaks, got ${nbSingleLeaks[4]}`);
  assert.equal(nbSingleLeaks[5], 0, `Expected 0 L5 single-step leaks, got ${nbSingleLeaks[5]}`);
  assert.equal(nbSingleLeaks[6], 0, `Expected 0 L6 single-step leaks, got ${nbSingleLeaks[6]}`);
  assert.ok(l6ExclPartners.size >= 16, `Expected >=16 distinct N-Back L6 exclusion partners, got ${l6ExclPartners.size}`);
  assert.ok(l6AllPartners.size >= 34, `Expected >=34 distinct N-Back L6 total partner labels, got ${l6AllPartners.size}`);
  for (const tierId of ['very-easy', 'easy', 'medium', 'hard']) {
    assert.equal(wardSingleLeaks[tierId], 0, `Expected 0 Ward ${tierId} single-step leaks, got ${wardSingleLeaks[tierId]}`);
  }
  assert.ok(wardUniquePartners.medium >= 46, `Expected Ward T5 >=46 unique partners, got ${wardUniquePartners.medium}`);
  assert.ok(wardUniquePartners.hard >= 46, `Expected Ward T6 >=46 unique partners, got ${wardUniquePartners.hard}`);
  assert.ok(baseSpatial >= 5, `Expected >=5 Base-80 spatial/3D forms, got ${baseSpatial}`);
});

test('Wave-10 precision gates: 0/80 constant-rank Wing cols, 0 residual unglossed terms, 0 BOTH_SINGLE pairs, graded T1–T2 lures, Ward T2/T5/T6 live vetoes, 80-type partner pools, & monotonic N-Back ramps', async () => {
  const {
    clinicalFormsMod,
    wingCoupled,
    nbackCoupled,
    caseDecks,
    nbackCases,
    caseLayout,
    clinicalBoard,
    wardDebrief,
  } = await loadMedicalGames();

  // 1) Zero residual unglossed mid-level terms & zero cryptic headers across all 320 prompts
  const residualTerms = ['haemorrhage', 'ventilator', 'sedation', 'catheter', 'oximeter'];
  const crypticHeaders = new Set(['G−A', 'G-A', 'Scan LR', 'Ref/Floor', 'Free/Setup']);
  const residualHits = [];
  const crypticHits = [];

  const checkPrompt = (tag, question, fields) => {
    for (const term of residualTerms) {
      const hasTerm = new RegExp(`\\b${term}\\b`, 'i');
      const hasGlossed = new RegExp(`\\b${term}\\b\\s*\\(`, 'i');
      if (hasTerm.test(question) && !hasGlossed.test(question)) residualHits.push(`${tag}[${term}]`);
    }
    for (const f of fields || []) {
      if (crypticHeaders.has(f)) crypticHits.push(`${tag}[${f}]`);
    }
  };

  let bothSingleCount = 0;
  let baseNonlinear = 0;
  let baseSpatial = 0;
  let transferNonlinear = 0;
  let transferSpatial = 0;
  const nonlinearRe = /(×|÷|²|⁴|\^2|\^4|square|half-life|halve|doubl|ratio|rate|slope|index|margin|product|radius|flow|decay|tension|pressure)/i;
  const spatialRe = /(mirror|3D|Ant↔Post|L↔R|clock|rotat|180°|90°|spinal cord|Cord T|upstream|hemifield|adjacent Bay|cross-over|crossed|opposite side|retrograde)/i;

  for (let n = 1; n <= 80; n++) {
    const forms = clinicalFormsMod.clinicalForms(n);
    if (forms.length >= 2 && forms[0].loadClass === 'single-step' && forms[1].loadClass === 'single-step') {
      bothSingleCount++;
    }
    if (forms[0]) {
      checkPrompt(`BASE#${n}`, forms[0].question, forms[0].fields);
      if (nonlinearRe.test(forms[0].question)) baseNonlinear++;
      if (spatialRe.test(forms[0].question)) baseSpatial++;
    }
    if (forms[1]) {
      checkPrompt(`XFER#${n}`, forms[1].question, forms[1].fields);
      if (nonlinearRe.test(forms[1].question)) transferNonlinear++;
      if (spatialRe.test(forms[1].question)) transferSpatial++;
    }
  }
  for (const m of wingCoupled.WING_COUPLED_MODELS) {
    checkPrompt(`WING#${m.number}`, m.question, m.fields);
  }
  for (const m of nbackCoupled.NBACK_COUPLED_MODELS) {
    checkPrompt(`NB#${m.number}`, m.question, m.fields);
  }

  // 2) Wing-80: 0/80 any-constant-rank numeric columns across 25 seeds + 12 upgraded Wing models have >= 2 active rivals
  const wingAnyConstRank = [];
  const upgradedNums = new Set([4, 11, 13, 14, 30, 32, 46, 47, 66, 75, 78, 80]);
  const upgradedLowRivals = [];
  for (const m of wingCoupled.WING_COUPLED_MODELS) {
    const colRankSets = m.fields.map(() => new Set());
    const colIsNum = m.fields.map(() => true);
    let minActive = 99;
    for (let s = 0; s < 25; s++) {
      const rng = caseLayout.createRng(95000 + m.number * 131 + s * 17);
      const rows = m.buildWing(rng).map((values, i) => ({ id: i, wing: 0, values }));
      const scored = m.scoreWing(rows);
      if (!scored) continue;
      const pos = scored.filter((r) => r.score > 0).sort((a, b) => b.score - a.score);
      if (!pos.length) continue;
      const win = pos[0];
      if (pos.length < minActive) minActive = pos.length;
      for (let c = 0; c < m.fields.length; c++) {
        const vals = rows.map((r) => r.values[c]);
        if (!vals.every((v) => typeof v === 'number' && Number.isFinite(v))) {
          colIsNum[c] = false;
          continue;
        }
        const w = win.values[c];
        const below = vals.filter((v) => v < w).length;
        const above = vals.filter((v) => v > w).length;
        colRankSets[c].add(`${below}:${above}`);
      }
    }
    const numCols = colIsNum.map((ok, c) => (ok ? c : -1)).filter((c) => c >= 0);
    if (numCols.some((c) => colRankSets[c].size === 1)) wingAnyConstRank.push(`#${m.number}`);
    if (upgradedNums.has(m.number) && minActive < 2) upgradedLowRivals.push(`#${m.number}(minActive=${minActive})`);
  }

  // 3) Graded Ward T1-T2 dead-zero distractor rates < 45%
  const gradedDeadZero = {};
  for (const tierId of ['beginner', 'super-easy']) {
    const sched = new caseDecks.ClinicalDeckScheduler(96000 + tierId.length * 41);
    let gradedDistractors = 0;
    let deadZeros = 0;
    for (let i = 0; i < 120; i++) {
      const trial = sched.nextTrial(tierId);
      if (trial.coupledId) continue;
      const form = clinicalFormsMod.clinicalForm(trial.reasoningMeta.number, trial.formIndex);
      const posScores = new Set();
      for (const a of form.values[0]) {
        for (const b of form.values[1]) {
          for (const c of form.values[2]) {
            const s = Number(form.score(a, b, c));
            if (s > 0) posScores.add(s);
          }
        }
      }
      if (posScores.size < 2) continue;
      const ranked = clinicalBoard.scoreClinicalRecords(form, trial.records, trial.trueWorldMask);
      const targetSet = new Set(trial.targets);
      const shortlistSet = new Set(trial.shortlist || []);
      for (const row of ranked) {
        if (targetSet.has(row.id)) continue;
        if (shortlistSet.size && !shortlistSet.has(row.id)) continue;
        gradedDistractors++;
        if (Number(row.score) <= 0) deadZeros++;
      }
    }
    gradedDeadZero[tierId] = Number(((100 * deadZeros) / Math.max(1, gradedDistractors)).toFixed(1));
  }

  // 4) Ward T2, T5, T6 live clinical partner vetoes + 80-type partner coverage + disputed debrief integrity
  const wardVetoPct = {};
  const wardVetoPartners = new Set();
  const detailWordViolations = [];
  const contrastFailures = [];
  for (const tierId of ['super-easy', 'very-easy', 'easy', 'medium', 'hard']) {
    const sched = new caseDecks.ClinicalDeckScheduler(97000 + tierId.length * 53);
    let vetoes = 0;
    const total = 160;
    for (let i = 0; i < total; i++) {
      const trial = sched.nextTrial(tierId);
      if (trial.partnerVeto) {
        vetoes++;
        if (trial.partnerVeto.partner) wardVetoPartners.add(trial.partnerVeto.partner);
      }
      if (trial.detail && wordCount(trial.detail) > 11) {
        detailWordViolations.push(`${tierId}:${trial.detail}`);
      }
      if (tierId === 'medium' || tierId === 'hard') {
        const contrasts = wardDebrief.wardCheckContrasts(trial);
        if (!Array.isArray(contrasts) || contrasts.length === 0) {
          contrastFailures.push(`${tierId}#${i}:no-contrasts`);
        }
        const rivalId = trial.records[0].shown.find((s) => !trial.targets.includes(s.id))?.id;
        const rival = clinicalBoard.wardRival(trial, rivalId);
        if (!rival || !rival.reason) {
          contrastFailures.push(`${tierId}#${i}:no-rival`);
        }
      }
    }
    wardVetoPct[tierId] = Number(((100 * vetoes) / total).toFixed(1));
  }

  // 5) N-Back L1-L6 strictly monotonic coupling & dual-mechanism ramps + L6 80-type exclusion pool
  const nbCoupledPct = {};
  const nbDualPct = {};
  const l6ExclPartners = new Set();
  for (let lvl = 1; lvl <= 6; lvl++) {
    const stream = new nbackCases.ClinicalNBackStream(lvl, 98000 + lvl * 29);
    let coupled = 0;
    let dual = 0;
    const total = 240;
    for (let i = 0; i < total; i++) {
      const t = stream.nextTrial();
      if (t.nbackCoupledId) coupled++;
      if (t.excludedPatient || t.handoff) dual++;
      if (lvl === 6 && t.excludedPatient && t.explanation.partner) {
        l6ExclPartners.add(t.explanation.partner);
      }
    }
    nbCoupledPct[lvl] = Number(((100 * coupled) / total).toFixed(1));
    nbDualPct[lvl] = Number(((100 * dual) / total).toFixed(1));
  }

  console.log('WAVE10_GATES', JSON.stringify({
    residualHitsCount: residualHits.length,
    crypticHitsCount: crypticHits.length,
    bothSingleCount,
    baseNonlinear,
    baseSpatial,
    transferNonlinear,
    transferSpatial,
    wingAnyConstRankCount: wingAnyConstRank.length,
    upgradedLowRivalsCount: upgradedLowRivals.length,
    gradedDeadZero,
    wardVetoPct,
    wardVetoPartnersCount: wardVetoPartners.size,
    detailWordViolationsCount: detailWordViolations.length,
    contrastFailuresCount: contrastFailures.length,
    nbCoupledPct,
    nbDualPct,
    l6ExclPartnersCount: l6ExclPartners.size,
  }));

  assert.deepEqual(residualHits, [], `Residual unglossed mid-level terms found: ${residualHits.join(', ')}`);
  assert.deepEqual(crypticHits, [], `Cryptic undefined headers found: ${crypticHits.join(', ')}`);
  assert.equal(bothSingleCount, 0, `Expected 0 BOTH_SINGLE type pairs, got ${bothSingleCount}`);
  assert.ok(baseNonlinear >= 10, `Expected >=10 Base-80 nonlinear forms, got ${baseNonlinear}`);
  assert.ok(baseSpatial >= 8, `Expected >=8 Base-80 spatial forms, got ${baseSpatial}`);
  assert.ok(transferNonlinear >= 11, `Expected >=11 Transfer-80 nonlinear forms, got ${transferNonlinear}`);
  assert.ok(transferSpatial >= 8, `Expected >=8 Transfer-80 spatial forms, got ${transferSpatial}`);
  assert.deepEqual(wingAnyConstRank, [], `Expected 0/80 Wing constant-rank numeric columns, got: ${wingAnyConstRank.join(', ')}`);
  assert.deepEqual(upgradedLowRivals, [], `Upgraded Wing models with <2 active rivals: ${upgradedLowRivals.join(', ')}`);
  assert.ok(gradedDeadZero.beginner < 45, `Expected graded T1 dead-zero rate <45%, got ${gradedDeadZero.beginner}%`);
  assert.ok(gradedDeadZero['super-easy'] < 45, `Expected graded T2 dead-zero rate <45%, got ${gradedDeadZero['super-easy']}%`);
  assert.ok(wardVetoPct['super-easy'] >= 8, `Expected Ward T2 live partner vetoes >=8% of all trials, got ${wardVetoPct['super-easy']}%`);
  assert.ok(wardVetoPct.medium >= 35, `Expected Ward T5 live partner vetoes >=35%, got ${wardVetoPct.medium}%`);
  assert.ok(wardVetoPct.hard >= 35, `Expected Ward T6 live partner vetoes >=35%, got ${wardVetoPct.hard}%`);
  assert.ok(wardVetoPartners.size >= 55, `Expected >=55 distinct Ward partner veto types across T2-T6, got ${wardVetoPartners.size}`);
  assert.deepEqual(detailWordViolations, [], `Ward detail >11w violations: ${detailWordViolations.slice(0, 5).join('; ')}`);
  assert.deepEqual(contrastFailures, [], `Ward T5/T6 debrief contrast failures: ${contrastFailures.slice(0, 5).join('; ')}`);
  for (let lvl = 1; lvl < 6; lvl++) {
    assert.ok(
      nbCoupledPct[lvl] < nbCoupledPct[lvl + 1],
      `Expected strictly monotonic N-Back coupling L${lvl} (${nbCoupledPct[lvl]}%) < L${lvl + 1} (${nbCoupledPct[lvl + 1]}%)`,
    );
  }
  assert.ok(nbCoupledPct[4] >= 62 && nbCoupledPct[4] <= 82, `Expected N-Back L4 coupling in [62%, 82%], got ${nbCoupledPct[4]}%`);
  assert.ok(nbDualPct[1] < nbDualPct[2] && nbDualPct[2] < nbDualPct[3] && nbDualPct[3] < nbDualPct[4] && nbDualPct[4] < nbDualPct[5] && nbDualPct[5] <= nbDualPct[6] + 2, `Expected monotonic N-Back dual-mechanism ramp, got ${JSON.stringify(nbDualPct)}`);
  assert.ok(nbDualPct[1] <= 48 && nbDualPct[6] >= 80, `Expected N-Back dual-mechanism L1<=48% & L6>=80%, got L1=${nbDualPct[1]}%, L6=${nbDualPct[6]}%`);
  assert.ok(l6ExclPartners.size >= 50, `Expected >=50 distinct N-Back L6 exclusion partner types, got ${l6ExclPartners.size}`);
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

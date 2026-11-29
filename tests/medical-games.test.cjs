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

test('All 12 WING_COUPLED_MODELS generate verified T3–T6 boards with valid cross-checks and debrief contrasts', async () => {
  const { wingCoupled, caseFamilies, caseLayout, caseLogic, clinicalBoard, wardDebrief } = await loadMedicalGames();
  assert.equal(wingCoupled.WING_COUPLED_MODELS.length, 12);
  const tiers = caseFamilies.DIFFICULTY_TIERS.filter((t) => t.rank >= 3);
  const failures = [];

  for (const model of wingCoupled.WING_COUPLED_MODELS) {
    const family = caseFamilies.CASE_FAMILIES.find((f) => f.number === model.number);
    assert.ok(family, `Missing family for coupled model ${model.id} (#${model.number})`);
    for (const tier of tiers) {
      for (let s = 1; s <= 4; s++) {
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
          failures.push(`${model.id} @ ${tier.label} seed=${seed}: returned null`);
          continue;
        }
        if (trial.targets.length !== 2) {
          failures.push(`${model.id} @ ${tier.label}: expected 2 targets, got ${trial.targets.length}`);
          continue;
        }
        // Every cross-check must hold on trueWorldMask
        for (const cc of trial.crossChecks) {
          if (!caseLogic.evalClauseOnWorld(cc, trial.trueWorldMask)) {
            failures.push(`${model.id} @ ${tier.label}: check "${cc.text}" failed on trueWorldMask ${trial.trueWorldMask}`);
          }
        }
        // Cross-checks must uniquely determine the winning pair among valid worlds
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
        // Verify wardRival returns valid reason for a non-target patient
        const nonTarget = trial.records[0].shown.find((e) => !trial.targets.includes(e.id))?.id;
        const rival = clinicalBoard.wardRival(trial, nonTarget);
        if (!rival || !rival.reason) {
          failures.push(`${model.id} @ ${tier.label}: wardRival returned empty reason`);
        }
      }
    }
  }

  assert.deepEqual(failures, [], `Wing-coupled failures:\n${failures.join('\n')}`);
});

test('ClinicalDeckScheduler visits all 80 reasoning types with zero consecutive repeats and includes coupled boards at T3–T6', async () => {
  const { caseDecks } = await loadMedicalGames();

  for (const tierId of ['super-super-easy', 'very-easy', 'medium', 'hard']) {
    const scheduler = new caseDecks.ClinicalDeckScheduler(123456);
    const seen = new Set();
    let prevType = null;
    let coupledCount = 0;

    for (let i = 0; i < 80; i++) {
      const trial = scheduler.nextTrial(tierId);
      assert.notEqual(trial.reasoningType, prevType, `Consecutive repeat on ${tierId} trial ${i}`);
      seen.add(trial.reasoningType);
      prevType = trial.reasoningType;
      if (trial.coupledId) coupledCount++;
    }
    assert.equal(seen.size, 80, `${tierId} must visit all 80 reasoning types in 80 cases`);
    if (tierId === 'super-super-easy') {
      assert.equal(coupledCount, 0, 'T1 Intern should not emit coupled boards');
    } else {
      assert.ok(coupledCount >= 4, `${tierId} should emit wing-coupled boards, got ${coupledCount}`);
    }
  }
});

test('ClinicalNBackStream visits all 80 types across 1-Back and 5-Back with domain-authentic milestones (no Page/Note) & valid clashes', async () => {
  const { nbackCases, clinicalRound } = await loadMedicalGames();

  for (const level of [1, 5]) {
    const stream = new nbackCases.ClinicalNBackStream(level, 555000 + level * 19);
    const seen = new Set();
    let prevType = null;
    let clashCount = 0;
    let handoffCount = 0;
    let maxTrialWords = 0;

    for (let i = 0; i < 80; i++) {
      const trial = stream.nextTrial();
      assert.notEqual(trial.reasoningType, prevType, `N-Back L${level} consecutive repeat at ${i}`);
      seen.add(trial.reasoningType);
      prevType = trial.reasoningType;

      if (trial.isClash) clashCount++;
      if (trial.handoff) {
        handoffCount++;
        const joined = trial.entries.map((e) => e.report).join(' ');
        assert.equal(/\b(Page|Note)\b/.test(joined), false, `Found legacy Page/Note in handoff: ${joined}`);
      }

      // Check total displayed N-Back trial word count stays compact
      const trialText = [trial.directive, ...trial.fields, ...trial.lines].join(' ');
      maxTrialWords = Math.max(maxTrialWords, wordCount(trialText));

      // Verify nbackRival handles every wrong verdict cleanly
      for (const v of [0, 1, 2, 'clash']) {
        if (v === trial.verdict) continue;
        const rivalText = clinicalRound.nbackRival(trial, v);
        assert.ok(typeof rivalText === 'string' && rivalText.length > 10, `Invalid nbackRival on L${level} trial ${i}`);
      }
    }

    assert.equal(seen.size, 80, `N-Back L${level} must visit all 80 reasoning types in 80 rounds`);
    assert.ok(clashCount >= 2, `N-Back L${level} should include Clinical Clash rounds, got ${clashCount}`);
    assert.ok(handoffCount >= 4, `N-Back L${level} should include handoff rounds, got ${handoffCount}`);
    console.log(`NBACK_L${level}_STATS`, JSON.stringify({ seen: seen.size, clashCount, handoffCount, maxTrialWords }));
  }
});

test('Prompt budgets (<= 20 words, <= 131 chars) & inline medical-term gloss coverage (>= 65%)', async () => {
  const { clinicalFormsMod, wingCoupled } = await loadMedicalGames();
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
      id: `COUPLED:${m.id} (#${m.number})`,
      question: m.question,
      words: wordCount(m.question),
      chars: m.question.length,
      glossed: hasInlineGloss(m.question),
      loadClass: 'coupled',
    });
  }

  const overWords = allPrompts.filter((p) => p.words > 20);
  const overChars = allPrompts.filter((p) => p.chars > 131);
  const forms160 = allPrompts.slice(0, 160);
  const glossCount = forms160.filter((p) => p.glossed).length;
  const glossPct = Math.round((glossCount / forms160.length) * 1000) / 10;
  const maxWords = Math.max(...allPrompts.map((p) => p.words));
  const maxChars = Math.max(...allPrompts.map((p) => p.chars));
  const meanWords = Math.round((allPrompts.reduce((s, p) => s + p.words, 0) / allPrompts.length) * 10) / 10;
  const loadDist = forms160.reduce((acc, p) => {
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

  assert.equal(overWords.length, 0, `${overWords.length} prompts exceed 20 words`);
  assert.equal(overChars.length, 0, `${overChars.length} prompts exceed 131 chars`);
  assert.ok(glossPct >= 65, `Inline medical-term gloss coverage ${glossPct}% is below 65% target`);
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

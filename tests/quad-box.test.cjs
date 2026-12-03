const test = require('node:test');
const assert = require('node:assert/strict');

const enginePromise = import('../quad-box/engine.mjs');

test('default settings provide all 7 Quad Box modes with exact defaults', async () => {
  const { createDefaultSettings, ALL_MODES, getHighlightDurationMs } = await enginePromise;
  const def = createDefaultSettings();
  assert.equal(def.mode, 'quad');
  assert.equal(def.rotationSpeed, 35);
  assert.equal(def.gameSettings.quad.nBack, 2);
  assert.equal(def.gameSettings.quad.numTrials, 35);
  assert.equal(def.gameSettings.quad.trialTime, 2500);
  assert.equal(def.gameSettings.quad.matchChance, 25);
  assert.equal(def.gameSettings.quad.interference, 20);
  assert.equal(def.gameSettings.dual.matchChance, 30);
  assert.equal(getHighlightDurationMs(2500), 2000);
  assert.equal(getHighlightDurationMs(1200), 850);
  for (const m of ALL_MODES) {
    assert.ok(def.gameSettings[m], `Missing mode ${m}`);
  }
});

test('3D grid provides 27 distinct coordinates and 2D grid provides 9 coordinates', async () => {
  const { getPositionPool } = await enginePromise;
  const pos3 = getPositionPool('rotate3D');
  const pos2 = getPositionPool('static2D');
  assert.equal(pos3.length, 27);
  assert.equal(new Set(pos3).size, 27);
  assert.equal(pos2.length, 9);
  assert.equal(new Set(pos2).size, 9);
});

test('TrialGenerator respects exact N-back match flags and never creates accidental matches on non-match trials', async () => {
  const { createDefaultSettings, generateGameForMode, createLehmerRng } = await enginePromise;
  const def = createDefaultSettings();
  const gs = { ...def.gameSettings.quad, nBack: 3, numTrials: 50, matchChance: 35, interference: 25 };
  const { trials, meta } = generateGameForMode(gs, 'quad', createLehmerRng(4242));

  assert.equal(trials.length, 50);
  assert.equal(meta.title, 'quad');
  assert.deepEqual(meta.tags, ['position', 'audio', 'shape', 'color']);

  for (let i = 0; i < trials.length; i++) {
    if (i < 3) {
      assert.equal(trials[i].matches.length, 0);
      continue;
    }
    for (const tag of meta.tags) {
      const actuallyMatches = trials[i][tag] === trials[i - 3][tag];
      const flagged = trials[i].matches.includes(tag);
      assert.equal(actuallyMatches, flagged, `Trial ${i} ${tag} mismatch`);
    }
  }
});

test('variable N-back sets per-trial variableNBack in [1..nBack] and matches against that depth', async () => {
  const { createDefaultSettings, generateGameForMode, createLehmerRng } = await enginePromise;
  const def = createDefaultSettings();
  const gs = { ...def.gameSettings.quad, nBack: 4, numTrials: 40, rules: 'variable' };
  const { trials, meta } = generateGameForMode(gs, 'quad', createLehmerRng(991));

  const seenN = new Set();
  for (let i = 0; i < trials.length; i++) {
    if (i < 4) {
      assert.equal(trials[i].variableNBack, undefined);
      continue;
    }
    const vn = trials[i].variableNBack;
    assert.ok(vn >= 1 && vn <= 4, `variableNBack ${vn} out of range`);
    seenN.add(vn);
    for (const tag of meta.tags) {
      const actual = trials[i][tag] === trials[i - vn][tag];
      assert.equal(actual, trials[i].matches.includes(tag), `Variable N trial ${i} ${tag}`);
    }
  }
  assert.ok(seenN.size >= 2, 'Variable N-back should vary across depths');
});

test('interference produces N-1 / N+1 lure trials when enabled', async () => {
  const { createDefaultSettings, generateGameForMode, createLehmerRng } = await enginePromise;
  const def = createDefaultSettings();
  const gs = { ...def.gameSettings.dual, nBack: 2, numTrials: 80, matchChance: 15, interference: 75 };
  const { trials } = generateGameForMode(gs, 'dual', createLehmerRng(777));

  let lures = 0;
  for (let i = 3; i < trials.length; i++) {
    if (!trials[i].matches.includes('position')) {
      const val = trials[i].position;
      if (val === trials[i - 1].position || val === trials[i - 3].position) {
        lures++;
      }
    }
  }
  assert.ok(lures >= 20, `Expected strong lure presence, got ${lures}`);
});

test('tally mode generates non-colliding multi-position cues per trial and scores accurately', async () => {
  const { createDefaultSettings, generateGameForMode, scoreTallySession, createLehmerRng } = await enginePromise;
  const def = createDefaultSettings();
  const gs = { ...def.gameSettings.tally, nBack: 2, numTrials: 30, positionWidth: 2 };
  const { trials, meta } = generateGameForMode(gs, 'tally', createLehmerRng(303));

  assert.equal(meta.mode, 'tally');
  assert.ok(meta.tags.includes('position0') && meta.tags.includes('position1'));
  for (const tr of trials) {
    assert.notEqual(tr.position0, tr.position1, 'Simultaneous tally cubes must occupy distinct cells');
  }

  const responses = trials.map((tr, i) => (i < 2 ? {} : { success: i % 2 === 0, count: tr.matches.length }));
  const rec = scoreTallySession(meta, responses, 'completed', { start: 1000, timestamp: 31000 });
  assert.ok(rec.total.possible >= 0);
  assert.ok(rec.total.averageTrialTime > 0);
});

test('standard session scoring and tombstone-based auto-progression match Quad Box rules', async () => {
  const { createDefaultSettings, scoreStandardSession, evaluateAutoProgression } = await enginePromise;
  const settings = createDefaultSettings();
  const meta = { nBack: 2, title: 'quad', tags: ['position', 'audio'] };

  const responses = [
    {},
    {},
    { position: true, audio: false },
    { position: true },
    { audio: true }
  ];
  const rec = scoreStandardSession(meta, responses, 'completed', { start: 0, timestamp: 10000 });
  assert.equal(rec.scores.position.hits, 2);
  assert.equal(rec.scores.position.misses, 0);
  assert.equal(rec.scores.audio.hits, 1);
  assert.equal(rec.scores.audio.misses, 1);
  assert.equal(rec.total.hits, 3);
  assert.equal(rec.total.possible, 4);
  assert.equal(rec.total.percent, 0.75);

  // Win 1 in a row at >= 80% advances N from 2 to 3
  const histWin = [{ nBack: 2, title: 'quad', status: 'completed', total: { percent: 0.85 } }];
  const up = evaluateAutoProgression(settings, meta, histWin);
  assert.equal(up.action, 'advance');
  assert.equal(up.nextN, 3);

  // Lose 3 in a row < 50% drops N from 2 to 1, but a tombstone stops the streak
  const histLoseWithTomb = [
    { nBack: 2, title: 'quad', status: 'completed', total: { percent: 0.3 } },
    { nBack: 2, title: 'quad', status: 'completed', total: { percent: 0.2 } },
    { nBack: 2, title: 'quad', status: 'tombstone' },
    { nBack: 2, title: 'quad', status: 'completed', total: { percent: 0.1 } }
  ];
  assert.equal(evaluateAutoProgression(settings, meta, histLoseWithTomb).action, 'none');

  const histLose3 = [
    { nBack: 2, title: 'quad', status: 'completed', total: { percent: 0.3 } },
    { nBack: 2, title: 'quad', status: 'completed', total: { percent: 0.2 } },
    { nBack: 2, title: 'quad', status: 'completed', total: { percent: 0.4 } }
  ];
  const down = evaluateAutoProgression(settings, meta, histLose3);
  assert.equal(down.action, 'fallback');
  assert.equal(down.nextN, 1);
});

test('all curated morphing topologies keep 27 cells cleanly separated and bounded', async () => {
  const { CURATED_SHAPES, computeGridPlayabilityMetrics } = await import('../quad-box/morph.mjs');
  assert.ok(CURATED_SHAPES.length >= 8, 'Expected at least 8 curated morph topologies');

  for (const shape of CURATED_SHAPES) {
    const metrics = computeGridPlayabilityMetrics(shape, shape, 0, 1.5);
    assert.equal(metrics.cellCount, 27);
    assert.equal(metrics.allFinite, true, `${shape.id} produced non-finite coordinates`);
    assert.ok(
      metrics.minPairwiseDist >= 0.42,
      `${shape.id} cell separation too small: ${metrics.minPairwiseDist.toFixed(3)}`
    );
    assert.ok(
      metrics.maxRadius <= 2.4,
      `${shape.id} radius out of bounds: ${metrics.maxRadius.toFixed(3)}`
    );
  }
});

test('procedural unknown manifolds continuously synthesize unique playable bijective shapes', async () => {
  const {
    createProceduralShape,
    computeGridPlayabilityMetrics,
    getMorphCycleState,
    evaluateMorphPoint
  } = await import('../quad-box/morph.mjs');

  const names = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const shape = createProceduralShape(seed);
    names.add(shape.name);
    const metrics = computeGridPlayabilityMetrics(shape, shape, 0, seed * 0.7);
    assert.equal(metrics.allFinite, true, `Procedural #${seed} has NaN/Inf`);
    assert.ok(
      metrics.minPairwiseDist >= 0.36,
      `Procedural #${seed} (${shape.name}) collapsed cells: ${metrics.minPairwiseDist.toFixed(3)}`
    );
    assert.ok(
      metrics.maxRadius <= 2.6,
      `Procedural #${seed} (${shape.name}) radius too large: ${metrics.maxRadius.toFixed(3)}`
    );
  }
  assert.equal(names.size, 40, 'Every procedural seed should yield a uniquely numbered form');

  // Verify continuous cycle transitions cleanly through iconic + procedural forms
  const seenLabels = new Set();
  const out = [0, 0, 0];
  for (let t = 0; t < 120; t += 2.5) {
    const state = getMorphCycleState(t, 50);
    seenLabels.add(state.label);
    evaluateMorphPoint(0.667, -0.667, 0, state.shapeA, state.shapeB, state.blend, t, out);
    assert.ok(Number.isFinite(out[0]) && Number.isFinite(out[1]) && Number.isFinite(out[2]));
  }
  assert.ok(seenLabels.size >= 8, `Expected continuous progression across many shapes, saw ${seenLabels.size}`);
  assert.ok(seenLabels.has('Glass Sphere'), 'Expected Glass Sphere in cycle');
  assert.ok(seenLabels.has('Crystal Pyramid'), 'Expected Crystal Pyramid in cycle');
  assert.ok(seenLabels.has('Origami Fold'), 'Expected Origami Fold in cycle');
});


'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const enginePromise = import('../quad-box/engine.mjs');

test('active modalities match each Quad Box mode and custom configurations', async () => {
  const { createDefaultSettings, getActiveModalities } = await enginePromise;
  const base = createDefaultSettings();
  assert.deepEqual(getActiveModalities({ ...base, mode: 'QUAD' }), ['position', 'color', 'shape', 'audio']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'TRI' }), ['position', 'color', 'audio']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'DUAL' }), ['position', 'audio']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'CUSTOM B' }), ['position', 'shape', 'audio']);
});

test('3D grid provides 27 distinct coordinates and 2D grid provides 9 coordinates', async () => {
  const { getGridPositions } = await enginePromise;
  const grid3d = getGridPositions('3D');
  const grid2d = getGridPositions('2D');
  assert.equal(grid3d.length, 27);
  assert.equal(grid2d.length, 9);
  const unique3d = new Set(grid3d.map((p) => `${p.x},${p.y},${p.z}`));
  const unique2d = new Set(grid2d.map((p) => `${p.x},${p.y},${p.z}`));
  assert.equal(unique3d.size, 27);
  assert.equal(unique2d.size, 9);
});

test('sequence generator respects N-back match flags and never creates accidental matches on non-match trials', async () => {
  const { createDefaultSettings, generateSequence, createSeededRng } = await enginePromise;
  const settings = {
    ...createDefaultSettings(),
    mode: 'QUAD',
    nBack: 2,
    numTrials: 80,
    matchChance: 30,
    interference: 25
  };
  const seq = generateSequence(settings, createSeededRng(42));
  assert.equal(seq.length, 80);

  for (let i = 0; i < seq.length; i++) {
    for (const m of ['position', 'color', 'shape', 'audio']) {
      if (i < 2) {
        assert.equal(seq[i].targets[m], false, `trial ${i} cannot be a 2-back match`);
      } else if (seq[i].targets[m]) {
        assert.equal(seq[i][m], seq[i - 2][m], `flagged match at trial ${i} (${m}) must equal N-back item`);
      } else {
        assert.notEqual(seq[i][m], seq[i - 2][m], `non-match at trial ${i} (${m}) must not equal N-back item`);
      }
    }
  }
});

test('variable N-back uses independent N depths per modality', async () => {
  const { createDefaultSettings, generateSequence, createSeededRng } = await enginePromise;
  const settings = {
    ...createDefaultSettings(),
    mode: 'QUAD',
    variableN: true,
    perModalityN: { position: 1, color: 2, shape: 3, audio: 4 },
    numTrials: 40,
    matchChance: 50,
    interference: 0
  };
  const seq = generateSequence(settings, createSeededRng(99));
  for (let i = 0; i < seq.length; i++) {
    for (const [m, n] of Object.entries(settings.perModalityN)) {
      if (i < n) {
        assert.equal(seq[i].targets[m], false);
      } else if (seq[i].targets[m]) {
        assert.equal(seq[i][m], seq[i - n][m]);
      } else {
        assert.notEqual(seq[i][m], seq[i - n][m]);
      }
    }
  }
});

test('interference generates N-1 / N+1 lure trials when enabled', async () => {
  const { createDefaultSettings, generateSequence, createSeededRng } = await enginePromise;
  const settings = {
    ...createDefaultSettings(),
    mode: 'QUAD',
    nBack: 2,
    numTrials: 120,
    matchChance: 20,
    interference: 75
  };
  const seq = generateSequence(settings, createSeededRng(7));
  let lureCount = 0;
  for (let i = 3; i < seq.length; i++) {
    for (const m of ['position', 'color', 'shape', 'audio']) {
      if (seq[i].lures[m]) {
        lureCount++;
        const matchesNeighbor = seq[i][m] === seq[i - 1][m] || seq[i][m] === seq[i - 3][m];
        assert.equal(matchesNeighbor, true);
        assert.notEqual(seq[i][m], seq[i - 2][m]);
      }
    }
  }
  assert.ok(lureCount > 20, `expected substantial interference lures, got ${lureCount}`);
});

test('session summary computes exact hits, misses, false alarms, and accuracy', async () => {
  const { createDefaultSettings, generateSequence, summarizeSession, createSeededRng } = await enginePromise;
  const settings = { ...createDefaultSettings(), mode: 'DUAL', nBack: 2, numTrials: 20, matchChance: 35 };
  const seq = generateSequence(settings, createSeededRng(1234));

  // Perfect responses
  const perfectLog = seq.map((t) => ({ position: t.targets.position, audio: t.targets.audio }));
  const perfect = summarizeSession(seq, perfectLog, settings, { cancelled: false, elapsedMs: 50000 });
  assert.equal(perfect.total.accuracy, 100);
  assert.equal(perfect.total.misses, 0);
  assert.equal(perfect.total.falseAlarms, 0);
  assert.equal(perfect.perModality.color.active, false);
  assert.equal(perfect.perModality.color.accuracy, null);

  // All-false responses (misses every target)
  const emptyLog = seq.map(() => ({}));
  const empty = summarizeSession(seq, emptyLog, settings, { cancelled: false, elapsedMs: 50000 });
  assert.equal(empty.total.hits, 0);
  assert.ok(empty.total.misses > 0);
  assert.equal(empty.total.accuracy, 0);

  // One false alarm + all hits lowers accuracy strictly below 100
  const withFa = perfectLog.map((r) => ({ ...r }));
  const nonTargetIdx = seq.findIndex((t, idx) => idx >= 2 && !t.targets.position);
  withFa[nonTargetIdx].position = true;
  const faSummary = summarizeSession(seq, withFa, settings, { cancelled: false, elapsedMs: 50000 });
  assert.equal(faSummary.total.falseAlarms, 1);
  assert.ok(faSummary.total.accuracy < 100 && faSummary.total.accuracy > 50);
});

test('auto progression advances N on win streak and drops N on lose streak', async () => {
  const { createDefaultSettings, applyAutoProgression } = await enginePromise;
  const settings = {
    ...createDefaultSettings(),
    nBack: 2,
    autoProgression: true,
    winThreshold: 80,
    winAfter: 2,
    loseThreshold: 50,
    loseAfter: 3
  };

  // First win increments streak without advancing
  let res = applyAutoProgression(settings, { winStreak: 0, loseStreak: 0 }, 85, false);
  assert.equal(res.outcome, 'win-progress');
  assert.equal(res.nextN, 2);
  assert.equal(res.progressState.winStreak, 1);

  // Second consecutive win advances N to 3 and resets streak
  res = applyAutoProgression(settings, res.progressState, 90, false);
  assert.equal(res.outcome, 'level-up');
  assert.equal(res.nextN, 3);
  assert.equal(res.progressState.winStreak, 0);

  // Cancelled games never change N or streaks
  const cancelled = applyAutoProgression({ ...settings, nBack: 3 }, { winStreak: 1, loseStreak: 0 }, 10, true);
  assert.equal(cancelled.outcome, 'none');
  assert.equal(cancelled.nextN, 3);
  assert.equal(cancelled.progressState.winStreak, 1);

  // Three consecutive losses drop N from 3 to 2
  let loseState = { winStreak: 0, loseStreak: 0 };
  for (let i = 0; i < 2; i++) {
    const step = applyAutoProgression({ ...settings, nBack: 3 }, loseState, 40, false);
    assert.equal(step.outcome, 'lose-progress');
    assert.equal(step.nextN, 3);
    loseState = step.progressState;
  }
  const dropped = applyAutoProgression({ ...settings, nBack: 3 }, loseState, 35, false);
  assert.equal(dropped.outcome, 'level-down');
  assert.equal(dropped.nextN, 2);
  assert.equal(dropped.progressState.loseStreak, 0);
});

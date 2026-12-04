const test = require('node:test');
const assert = require('node:assert/strict');
const nback = import('../cognivision/nback.mjs');
const ntropy = import('../N-tropy/engine.mjs');
const patterns = import('../cognivision/relational.mjs');

const verdictKey = { hit: 'hits', miss: 'misses', falseAlarm: 'falseAlarms', correctRejection: 'correctRejections' };

function routeDirections(maze) {
  return maze.solution.slice(0, -1).map((cell, index) => {
    const difference = maze.solution[index + 1] - cell;
    return difference === -maze.size ? 'N' : difference === maze.size ? 'S' : difference === 1 ? 'E' : 'W';
  }).join('');
}

function assertDetachedCopy(copy, original) {
  assert.deepEqual(copy, original);
  if (!original || typeof original !== 'object') return;
  assert.notEqual(copy, original, 'Saved pattern objects must not share mutable references');
  for (const key of Object.keys(original)) assertDetachedCopy(copy[key], original[key]);
}

test('four response and omission outcomes and accuracy match N-tropy exactly', async () => {
  const { evaluateResponses, computeAccuracy } = await nback;
  const original = await ntropy;
  for (const isTarget of [false, true]) {
    for (const pressed of [false, true]) {
      const expected = original.evaluateTrial({ targets: { position: isTarget } }, { position: pressed }, ['position']).position;
      assert.equal(evaluateResponses([isTarget], [pressed])[0], expected);
    }
  }
  assert.deepEqual(evaluateResponses([true, true, false, false], [true, false, true, false]),
    ['hit', 'miss', 'falseAlarm', 'correctRejection']);
  assert.deepEqual(evaluateResponses([true, false]), ['miss', 'correctRejection']);
  for (let hits = 0; hits <= 6; hits += 1) {
    for (let misses = 0; misses <= 6; misses += 1) {
      for (let falseAlarms = 0; falseAlarms <= 6; falseAlarms += 1) {
        assert.equal(computeAccuracy(hits, misses, falseAlarms), original.computeAccuracy(hits, misses, falseAlarms));
      }
    }
  }
  assert.equal(computeAccuracy(0, 0, 0), 100);
  assert.equal(computeAccuracy(1, 1, 1), 33);
});

test('timed settings retain one whole-pattern key, valid timing, and bounded levels', async () => {
  const { sanitizeSettings, DEFAULT_KEYS } = await nback;
  assert.deepEqual(sanitizeSettings(), {
    level: 1, n: 1, trialTime: 20000, countdownMs: 3000, numTrials: 35,
    feedback: 'show', keybindings: ['a'],
  });
  const settings = sanitizeSettings({
    level: 99, n: 0, trialTime: 999999, countdownMs: -8, numTrials: 3,
    feedback: 'hide', keybindings: [' F ', 'j', 'l'],
  });
  assert.equal(settings.level, 6);
  assert.equal(settings.n, 1);
  assert.equal(settings.trialTime, 300000);
  assert.equal(settings.countdownMs, 0);
  assert.equal(settings.numTrials, 10);
  assert.equal(settings.feedback, 'hide');
  assert.deepEqual(settings.keybindings, ['f'], 'Old per-choice bindings must not create hidden response channels');
  assert.deepEqual(sanitizeSettings({ keybindings: ['Shift'] }).keybindings, ['a']);
  assert.deepEqual(sanitizeSettings({ keybindings: ['3'] }).keybindings, ['3']);
  assert.deepEqual(DEFAULT_KEYS, ['a']);
  assert.equal(sanitizeSettings({ trialTime: 14235 }).trialTime, 14200);
  assert.equal(sanitizeSettings({ trialTime: 0 }).trialTime, 1000);
  assert.equal(sanitizeSettings({ trialTime: NaN }).trialTime, 20000);
  assert.equal(sanitizeSettings({ numTrials: Infinity }).numTrials, 35);
  assert.equal(sanitizeSettings(null).n, 1);
});

test('one whole-pattern response latches immediately; extra channels and late responses are rejected', async () => {
  const { createSession, recordResponse } = await nback;
  const session = createSession({ settings: { level: 3, trialTime: 1000 }, seed: 'responses-v4' });
  const before = JSON.stringify(session);
  const changed = recordResponse(session, 0, 235);
  assert.notEqual(changed, session);
  assert.deepEqual(changed.responses, [true]);
  assert.deepEqual(changed.responseTimes, [235]);
  assert.equal(JSON.stringify(session), before);
  assert.equal(changed.trialIndex, 0);
  assert.equal(changed.history.length, 0);
  assert.equal(recordResponse(changed, 0, 500), changed, 'Repeated press cannot replace the first response');
  assert.equal(recordResponse(session, -1, 500), session);
  assert.equal(recordResponse(session, 1, 500), session);
  assert.equal(recordResponse(session, 0.5, 500), session);
  assert.equal(recordResponse(session, 0, -1), session);
  assert.equal(recordResponse(session, 0, NaN), session);
  assert.equal(recordResponse(session, 0, 1000), session);
  assert.equal(recordResponse(session, 0, 1500), session);
  assert.equal(recordResponse(session, 0, 999).responses[0], true);
});

test('warm-up has no matching pattern; presses are false alarms and silence is a correct rejection', async () => {
  const { createSession, recordResponse, finishTrial } = await nback;
  let session = createSession({ settings: { level: 2, n: 3 }, seed: 'warmup-v4' });
  for (let trialIndex = 0; trialIndex < 3; trialIndex += 1) {
    assert.deepEqual(session.targets, [false]);
    assert.equal(session.targetTrialIndex, null);
    if (trialIndex !== 1) session = recordResponse(session, 0, 100);
    session = finishTrial(session);
    assert.equal(session.lastResult.warmup, true);
    assert.deepEqual(session.lastResult.verdicts, [trialIndex === 1 ? 'correctRejection' : 'falseAlarm']);
  }
  assert.equal(session.history.length, 3);
  assert.deepEqual(session.score, { hits: 0, misses: 0, falseAlarms: 2, correctRejections: 1, accuracy: 0 });
  assert.equal(session.targetTrialIndex, 0);
});

test('all levels and lags compare the complete level pattern of the exact earlier presented maze', async () => {
  const { createSession, finishTrial, recordResponse } = await nback;
  const { extractPattern, patternsMatch, getLevelRule } = await patterns;
  let directionChangedOnMatch = false;
  let partialPatternRejected = false;
  for (let level = 1; level <= 6; level += 1) {
    for (let n = 1; n <= 5; n += 1) {
      let session = createSession({ settings: { level, n, numTrials: 10 }, seed: `structure-lag-${level}-${n}` });
      assert.equal(session.version, 4);
      const counts = { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0 };
      let matches = 0;
      for (let trialIndex = 0; trialIndex < 10; trialIndex += 1) {
        const earlier = trialIndex >= n ? session.history[trialIndex - n] : null;
        const observed = extractPattern(session.maze);
        assert.deepEqual(session.maze.pattern, observed, 'Pattern is extracted from the displayed passages');
        assert.equal(observed.features.length, getLevelRule(level).parts.length, 'Every taught part belongs to the complete comparison');
        const expected = Boolean(earlier && patternsMatch(observed, earlier.pattern));
        assert.deepEqual(session.targets, [expected]);
        assert.equal(session.targetTrialIndex, trialIndex >= n ? trialIndex - n : null);
        if (expected) {
          matches += 1;
          if (routeDirections(session.maze) !== routeDirections(earlier.maze)) directionChangedOnMatch = true;
          assert.notDeepEqual(session.maze.cells, earlier.maze.cells, 'A matching structure is redrawn as a different maze');
        } else if (earlier && observed.features.some((feature, index) => JSON.stringify(feature) === JSON.stringify(earlier.pattern.features[index]))) {
          partialPatternRejected = true;
        }
        // Alternate true-target responses, retaining both hits and omissions.
        if (expected && trialIndex % 2) session = recordResponse(session, 0, 100);
        const pattern = structuredClone(session.maze.pattern);
        const before = JSON.stringify(session);
        const next = finishTrial(session, { solved: false, expectedTrialIndex: trialIndex });
        assert.equal(JSON.stringify(session), before, 'Closing and constructing the next trial do not mutate its source');
        assert.equal(next.history.length, trialIndex + 1);
        assert.deepEqual(next.history[trialIndex].pattern, pattern);
        assert.deepEqual(extractPattern(next.history[trialIndex].maze), pattern);
        assert.equal(next.history[trialIndex].solved, false);
        assert.equal(next.trialIndex, trialIndex + 1);
        assert.equal(next.lastResult.verdicts.length, 1);
        counts[verdictKey[next.lastResult.verdicts[0]]] += 1;
        session = next;
      }
      assert.equal(matches, Math.max(1, Math.round((10 - n) * 0.3)), `The planned mixture is present at level ${level}, n=${n}`);
      assert.equal(session.complete, true);
      assert.equal(session.maze, null);
      assert.equal(session.history.length, 10, 'Configured total includes warm-up');
      for (const [key, value] of Object.entries(counts)) assert.equal(session.score[key], value);
      assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), 10, 'One scored comparison per presented maze');
      assert.equal(session.perFeature.length, 1);
      assert.deepEqual(session.perFeature[0], session.score);
      assert.equal(finishTrial(session), session);
      assert.equal(recordResponse(session, 0, 10), session);
    }
  }
  assert.ok(directionChangedOnMatch, 'Different drawings can preserve the same whole pattern');
  assert.ok(partialPatternRejected, 'Sharing some features must not be mistaken for a complete match');
});

test('advanced streams vary the actual decisive layer and retain close nonmatches across a full session', async () => {
  const { createSession, finishTrial } = await nback;
  const { extractPattern } = await patterns;
  const decisiveLayers = new Set();
  let expectedLayers;
  let nonmatches = 0;
  let closeNonmatches = 0;
  // The final seed also exercises a region replacement after multiple changes
  // of destination and map connections, beyond a short ten-trial smoke check.
  for (const seed of ['layer-variety', 'layer-variety-2', 'layer-variety-3']) {
    let session = createSession({ settings: { level: 6, n: 2, numTrials: 35 }, seed });
    expectedLayers = session.maze.pattern.features.map(feature => feature.id);
    let targets = 0;
    while (!session.complete) {
      const earlier = session.targetTrialIndex === null ? null : session.history[session.targetTrialIndex];
      if (session.targets[0]) targets += 1;
      else if (earlier) {
        nonmatches += 1;
        const observed = extractPattern(session.maze);
        const differences = observed.features.filter((feature, index) =>
          JSON.stringify(feature.value) !== JSON.stringify(earlier.pattern.features[index].value));
        assert.ok(differences.length > 0, 'A nonmatch must differ in the displayed maze, not merely in its intended label');
        assert.deepEqual(session.maze.generation.actualDifferences, differences.map(feature => feature.id));
        decisiveLayers.add(differences[0].id);
        if (differences.length < observed.features.length) closeNonmatches += 1;
      }
      session = finishTrial(session);
    }
    assert.equal(targets, 10, 'Thirty-three comparisons after warm-up keep the planned target mixture');
  }
  assert.deepEqual([...decisiveLayers].sort(), expectedLayers.sort(), 'Each learned layer can be the first reason a whole pattern does not match');
  assert.ok(closeNonmatches / nonmatches >= 0.8, 'Most nonmatches preserve part of the earlier pattern instead of changing everything');
});

test('target scheduling and maze generation are deterministic and independent of player responses', async () => {
  const { createSession, finishTrial, recordResponse } = await nback;
  let responding = createSession({ settings: { level: 3, n: 2, numTrials: 10 }, seed: 'same-stream' });
  let silent = createSession({ settings: { level: 3, n: 2, numTrials: 10 }, seed: 'same-stream' });
  for (let index = 0; index < 10; index += 1) {
    assert.deepEqual(responding.maze, silent.maze);
    assert.deepEqual(responding.targets, silent.targets);
    responding = finishTrial(recordResponse(responding, 0, 100), { solved: true });
    silent = finishTrial(silent, { solved: false });
  }
  assert.deepEqual(responding.history.map(result => result.targets), silent.history.map(result => result.targets));
  assert.notDeepEqual(responding.score, silent.score);
});

test('level patterns are deep-copied, and saved state continues through the same deterministic maze stream', async () => {
  const { createSession, recordResponse, finishTrial } = await nback;
  let session = createSession({ settings: { level: 4, n: 2 }, seed: 'restored-v4' });
  session = recordResponse(session, 0, 1200);
  session = finishTrial(session, { solved: true, expectedTrialIndex: 0 });
  assert.equal(finishTrial(session, { expectedTrialIndex: 0 }), session);
  assertDetachedCopy(session.history[0].pattern, session.history[0].maze.pattern);
  session = recordResponse(session, 0, 1700);
  const restored = JSON.parse(JSON.stringify(session));
  assert.deepEqual(finishTrial(restored, { solved: false }), finishTrial(session, { solved: false }));
  assert.deepEqual(restored.responses, [true]);
  assert.deepEqual(restored.responseTimes, [1700]);
});

test('deadline clocks preserve elapsed time across pause, resume, serialization and zero countdown', async () => {
  const { createClock, clockStep, pauseClock, resumeClock } = await nback;
  const initial = createClock(20000, 100);
  const ticking = clockStep(initial, 4100);
  assert.equal(initial.remainingMs, 20000);
  assert.equal(ticking.remainingMs, 16000);
  assert.equal(ticking.elapsedMs, 4000);
  assert.equal(ticking.expired, false);
  const paused = pauseClock(ticking, 5100);
  assert.equal(paused.remainingMs, 15000);
  assert.equal(paused.elapsedMs, 5000);
  assert.equal(paused.deadlineMs, null);
  assert.equal(clockStep(paused, 999999).remainingMs, 15000);
  const resumed = resumeClock(JSON.parse(JSON.stringify(paused)), 999999);
  assert.equal(resumed.deadlineMs, 1014999);
  assert.equal(resumeClock(resumed, 1000000), resumed, 'resuming an active clock cannot refresh its deadline');
  assert.equal(clockStep(resumed, 1014998).remainingMs, 1);
  const expired = clockStep(resumed, 1014999);
  assert.equal(expired.remainingMs, 0);
  assert.equal(expired.elapsedMs, 20000);
  assert.equal(expired.expired, true);
  assert.equal(clockStep(expired, 2014999).remainingMs, 0);
  const zero = createClock(0, 30);
  assert.equal(zero.expired, true);
  assert.equal(clockStep(zero, 30).remainingMs, 0);
  assert.throws(() => createClock(-1, 1), RangeError);
  assert.throws(() => createClock(10, NaN), RangeError);
  assert.throws(() => clockStep(initial, Infinity), RangeError);
});

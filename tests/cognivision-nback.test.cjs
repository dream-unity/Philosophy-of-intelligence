const test = require('node:test');
const assert = require('node:assert/strict');
const nback = import('../cognivision/nback.mjs');
const ntropy = import('../N-tropy/engine.mjs');
const mazeEngine = import('../cognivision/engine.mjs');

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

test('timed settings retain valid controls, clamp invalid ranges and guarantee unique shortcuts', async () => {
  const { sanitizeSettings, DEFAULT_KEYS } = await nback;
  assert.deepEqual(sanitizeSettings(), {
    level: 1, n: 1, trialTime: 20000, countdownMs: 3000, numTrials: 35,
    feedback: 'show', keybindings: ['a', 'f', 'j', 'l', 's', 'k'],
  });
  const settings = sanitizeSettings({
    level: 99, n: 0, trialTime: 999999, countdownMs: -8, numTrials: 3,
    feedback: 'hide', keybindings: [' F ', 'f', 'Shift', 'é', '3', '3'],
  });
  assert.equal(settings.level, 6);
  assert.equal(settings.n, 1);
  assert.equal(settings.trialTime, 300000);
  assert.equal(settings.countdownMs, 0);
  assert.equal(settings.numTrials, 10);
  assert.equal(settings.feedback, 'hide');
  assert.equal(settings.keybindings[0], 'f');
  assert.equal(settings.keybindings[4], '3');
  assert.equal(new Set(settings.keybindings).size, 6);
  assert.ok(settings.keybindings.every(key => /^[a-z0-9]$/.test(key)));
  assert.deepEqual(DEFAULT_KEYS, ['a', 'f', 'j', 'l', 's', 'k']);
  assert.equal(sanitizeSettings({ trialTime: 14235 }).trialTime, 14200);
  assert.equal(sanitizeSettings({ trialTime: 0 }).trialTime, 1000);
  assert.equal(sanitizeSettings({ trialTime: NaN }).trialTime, 20000);
  assert.equal(sanitizeSettings({ numTrials: Infinity }).numTrials, 35);
  assert.equal(sanitizeSettings(null).n, 1);
});

test('responses latch once immediately and are rejected at or after the deadline', async () => {
  const { createSession, recordResponse } = await nback;
  const session = createSession({ settings: { level: 3, trialTime: 1000 }, seed: 'responses' });
  const before = JSON.stringify(session);
  const changed = recordResponse(session, 1, 235);
  assert.notEqual(changed, session);
  assert.deepEqual(changed.responses, [false, true, false]);
  assert.deepEqual(changed.responseTimes, [null, 235, null]);
  assert.equal(JSON.stringify(session), before);
  assert.equal(changed.trialIndex, 0);
  assert.equal(changed.history.length, 0);
  assert.equal(recordResponse(changed, 1, 500), changed, 'repeated press cannot replace original response');
  assert.equal(recordResponse(changed, -1, 500), changed);
  assert.equal(recordResponse(changed, 3, 500), changed);
  assert.equal(recordResponse(changed, 0.5, 500), changed);
  assert.equal(recordResponse(changed, 0, -1), changed);
  assert.equal(recordResponse(changed, 0, NaN), changed);
  assert.equal(recordResponse(changed, 0, 1000), changed);
  assert.equal(recordResponse(changed, 0, 1500), changed);
  assert.equal(recordResponse(changed, 0, 999).responses[0], true);
});

test('warm-up presses are false alarms and silence is a correct rejection like N-tropy', async () => {
  const { createSession, recordResponse, finishTrial } = await nback;
  let session = createSession({ settings: { level: 2, n: 3 }, seed: 'warmup' });
  for (let trialIndex = 0; trialIndex < 3; trialIndex += 1) {
    assert.deepEqual(session.targets, [false, false]);
    assert.equal(session.targetTrialIndex, null);
    session = recordResponse(session, 0, 100);
    session = finishTrial(session);
    assert.equal(session.lastResult.warmup, true);
    assert.deepEqual(session.lastResult.verdicts, ['falseAlarm', 'correctRejection']);
  }
  assert.equal(session.history.length, 3);
  assert.deepEqual(session.score, { hits: 0, misses: 0, falseAlarms: 3, correctRejections: 3, accuracy: 0 });
  assert.equal(session.targetTrialIndex, 0);
});

test('every presented maze enters exact-lag history even with no solved route or response', async () => {
  const { createSession, finishTrial, recordResponse } = await nback;
  const { createMaze } = await mazeEngine;
  for (let level = 1; level <= 6; level += 1) {
    for (let n = 1; n <= 5; n += 1) {
      let session = createSession({ settings: { level, n, numTrials: 10 }, seed: `lag-${level}-${n}` });
      const counts = { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0 };
      for (let trialIndex = 0; trialIndex < 10; trialIndex += 1) {
        assert.deepEqual(session.maze, createMaze({ level, seed: `lag-${level}-${n}|maze:${trialIndex}` }), 'maze generator must remain identical');
        const earlier = trialIndex >= n ? session.history[trialIndex - n] : null;
        const expected = session.maze.pattern.features.map((direction, index) => Boolean(earlier && direction === earlier.pattern.features[index]));
        assert.deepEqual(session.targets, expected);
        assert.equal(session.targetTrialIndex, trialIndex >= n ? trialIndex - n : null);
        // Only respond on alternating targets; all other channels test silence.
        for (let feature = 0; feature < level; feature += 1) {
          if (expected[feature] && trialIndex % 2) session = recordResponse(session, feature, 100);
        }
        const pattern = structuredClone(session.maze.pattern);
        const before = JSON.stringify(session);
        const next = finishTrial(session, { solved: false, expectedTrialIndex: trialIndex });
        assert.equal(JSON.stringify(session), before, 'closing a trial is immutable');
        assert.equal(next.history.length, trialIndex + 1);
        assert.deepEqual(next.history[trialIndex].pattern, pattern);
        assert.equal(next.history[trialIndex].solved, false);
        assert.equal(next.trialIndex, trialIndex + 1);
        for (const verdict of next.lastResult.verdicts) counts[({ hit: 'hits', miss: 'misses', falseAlarm: 'falseAlarms', correctRejection: 'correctRejections' })[verdict]] += 1;
        session = next;
      }
      assert.equal(session.complete, true);
      assert.equal(session.maze, null);
      assert.equal(session.history.length, 10, 'configured total includes warm-up');
      for (const [key, value] of Object.entries(counts)) assert.equal(session.score[key], value);
      assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), level * 10);
      assert.equal(session.perFeature.length, level);
      assert.equal(session.perFeature.reduce((sum, score) => sum + score.misses, 0), session.score.misses);
      assert.equal(finishTrial(session), session);
      assert.equal(recordResponse(session, 0, 10), session);
    }
  }
});

test('stale boundary callbacks cannot finish the next trial and saved state continues exactly', async () => {
  const { createSession, recordResponse, finishTrial } = await nback;
  let session = createSession({ settings: { level: 4, n: 2 }, seed: 'restored' });
  session = recordResponse(session, 1, 1200);
  session = finishTrial(session, { solved: true, expectedTrialIndex: 0 });
  assert.equal(finishTrial(session, { expectedTrialIndex: 0 }), session);
  session = recordResponse(session, 3, 1700);
  const restored = JSON.parse(JSON.stringify(session));
  assert.deepEqual(finishTrial(restored, { solved: false }), finishTrial(session, { solved: false }));
  assert.deepEqual(restored.responses, [false, false, false, true]);
  assert.deepEqual(restored.responseTimes, [null, null, null, 1700]);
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

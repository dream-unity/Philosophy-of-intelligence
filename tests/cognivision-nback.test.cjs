const test = require('node:test');
const assert = require('node:assert/strict');
const nback = import('../cognivision/nback.mjs');
const ntropy = import('../N-tropy/engine.mjs');
const patterns = import('../cognivision/relational.mjs');

const verdictKey = { hit: 'hits', miss: 'misses', falseAlarm: 'falseAlarms', correctRejection: 'correctRejections' };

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
  assert.deepEqual(
    evaluateResponses([true, true, false, false], [true, false, true, false]),
    ['hit', 'miss', 'falseAlarm', 'correctRejection'],
  );
  assert.equal(computeAccuracy(0, 0, 0), 100);
  assert.equal(computeAccuracy(1, 1, 1), 33);
});

test('v5 settings retain one pattern key, morphMode, sound, valid timing, and levels 1–12', async () => {
  const { sanitizeSettings, DEFAULT_KEYS } = await nback;
  assert.deepEqual(sanitizeSettings(), {
    level: 1, n: 1, trialTime: 20000, countdownMs: 3000, numTrials: 35,
    feedback: 'show', keybindings: ['a'], morphMode: 'living', sound: 'on',
  });
  const settings = sanitizeSettings({
    level: 99, n: 0, trialTime: 999999, countdownMs: -8, numTrials: 3,
    feedback: 'hide', keybindings: [' F ', 'j', 'l'], morphMode: 'calm', sound: 'off',
  });
  assert.equal(settings.level, 12);
  assert.equal(settings.n, 1);
  assert.equal(settings.trialTime, 300000);
  assert.equal(settings.countdownMs, 0);
  assert.equal(settings.numTrials, 10);
  assert.equal(settings.feedback, 'hide');
  assert.equal(settings.morphMode, 'calm');
  assert.equal(settings.sound, 'off');
  assert.deepEqual(settings.keybindings, ['f']);
  assert.deepEqual(DEFAULT_KEYS, ['a']);
});

test('one whole-pattern response latches immediately; extra channels and late responses are rejected', async () => {
  const { createSession, recordResponse } = await nback;
  const session = createSession({ settings: { level: 4, trialTime: 1000 }, seed: 'responses-v5' });
  const before = JSON.stringify(session);
  const changed = recordResponse(session, 0, 235);
  assert.notEqual(changed, session);
  assert.deepEqual(changed.responses, [true]);
  assert.deepEqual(changed.responseTimes, [235]);
  assert.equal(JSON.stringify(session), before);
  assert.equal(recordResponse(changed, 0, 500), changed);
  assert.equal(recordResponse(session, -1, 500), session);
  assert.equal(recordResponse(session, 1, 500), session);
  assert.equal(recordResponse(session, 0, 1000), session);
  assert.equal(recordResponse(session, 0, 999).responses[0], true);
});

test('warm-up has no matching pattern; presses are false alarms and silence is a correct rejection', async () => {
  const { createSession, recordResponse, finishTrial } = await nback;
  let session = createSession({ settings: { level: 3, n: 3 }, seed: 'warmup-v5' });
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

test('all 12 levels and lags 1–5 compare complete strategic-relational patterns with anti-repeat novelty', async () => {
  const { createSession, finishTrial, recordResponse } = await nback;
  const { extractPattern, patternsMatch, getLevelRule, patternKey } = await patterns;

  for (let level = 1; level <= 12; level += 1) {
    for (const n of [1, 2, 3]) {
      let session = createSession({ settings: { level, n, numTrials: 10 }, seed: `mv5-lag-${level}-${n}` });
      assert.equal(session.version, 5);
      const counts = { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0 };
      const nonMatchKeys = new Set();
      let matches = 0;
      for (let trialIndex = 0; trialIndex < 10; trialIndex += 1) {
        const earlier = trialIndex >= n ? session.history[trialIndex - n] : null;
        const observed = extractPattern(session.maze);
        assert.deepEqual(session.maze.pattern, observed);
        assert.equal(observed.features.length, getLevelRule(level).parts.length);
        const expected = Boolean(earlier && patternsMatch(observed, earlier.pattern));
        assert.deepEqual(session.targets, [expected]);
        assert.equal(session.targetTrialIndex, trialIndex >= n ? trialIndex - n : null);
        if (expected) {
          matches += 1;
        } else {
          nonMatchKeys.add(patternKey(observed));
        }
        if (expected && trialIndex % 2) session = recordResponse(session, 0, 100);
        const next = finishTrial(session, { solved: false, expectedTrialIndex: trialIndex });
        counts[verdictKey[next.lastResult.verdicts[0]]] += 1;
        session = next;
      }
      assert.equal(matches, Math.max(1, Math.round((10 - n) * 0.3)), `Planned match count at L${level}, n=${n}`);
      assert.equal(nonMatchKeys.size, 10 - matches, `Zero duplicate non-match patterns at L${level}, n=${n}`);
      assert.equal(session.complete, true);
      assert.equal(session.maze, null);
      for (const [k, v] of Object.entries(counts)) assert.equal(session.score[k], v);
    }
  }
});

test('target scheduling and maze generation are deterministic and independent of player responses', async () => {
  const { createSession, finishTrial, recordResponse } = await nback;
  let responding = createSession({ settings: { level: 6, n: 2, numTrials: 10 }, seed: 'same-stream-v5' });
  let silent = createSession({ settings: { level: 6, n: 2, numTrials: 10 }, seed: 'same-stream-v5' });
  for (let index = 0; index < 10; index += 1) {
    assert.deepEqual(responding.maze, silent.maze);
    assert.deepEqual(responding.targets, silent.targets);
    responding = finishTrial(recordResponse(responding, 0, 100), { solved: true });
    silent = finishTrial(silent, { solved: false });
  }
  assert.notDeepEqual(responding.score, silent.score);
});

test('level patterns are deep-copied, and saved state continues through the same deterministic maze stream', async () => {
  const { createSession, recordResponse, finishTrial } = await nback;
  let session = createSession({ settings: { level: 9, n: 2 }, seed: 'restored-v5' });
  session = recordResponse(session, 0, 1200);
  session = finishTrial(session, { solved: true, expectedTrialIndex: 0 });
  assert.equal(finishTrial(session, { expectedTrialIndex: 0 }), session);
  assertDetachedCopy(session.history[0].pattern, session.history[0].maze.pattern);
  session = recordResponse(session, 0, 1700);
  const restored = JSON.parse(JSON.stringify(session));
  assert.deepEqual(finishTrial(restored, { solved: false }), finishTrial(session, { solved: false }));
});

test('deadline clocks preserve elapsed time across pause, resume, serialization and zero countdown', async () => {
  const { createClock, clockStep, pauseClock, resumeClock } = await nback;
  const initial = createClock(20000, 100);
  const ticking = clockStep(initial, 4100);
  assert.equal(ticking.remainingMs, 16000);
  const paused = pauseClock(ticking, 5100);
  assert.equal(paused.remainingMs, 15000);
  const resumed = resumeClock(JSON.parse(JSON.stringify(paused)), 999999);
  assert.equal(resumed.deadlineMs, 1014999);
  assert.equal(clockStep(resumed, 1014999).expired, true);
  assert.throws(() => createClock(-1, 1), RangeError);
});

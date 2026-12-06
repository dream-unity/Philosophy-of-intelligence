const test = require('node:test');
const assert = require('node:assert/strict');

const nback = import('../cognivision/nback.mjs');
const relational = import('../cognivision/relational.mjs');

test('v5 settings sanitize 12 levels, 1..5 lags, morphMode, sound, and keybindings', async () => {
  const { sanitizeSettings, DEFAULT_SETTINGS } = await nback;
  assert.equal(DEFAULT_SETTINGS.level, 1);
  assert.equal(DEFAULT_SETTINGS.morphMode, 'living');
  assert.equal(DEFAULT_SETTINGS.sound, 'on');

  const clampedHigh = sanitizeSettings({ level: 99, n: 9, morphMode: 'invalid', sound: false, keybindings: ['M'] });
  assert.equal(clampedHigh.level, 12);
  assert.equal(clampedHigh.n, 5);
  assert.equal(clampedHigh.morphMode, 'living');
  assert.equal(clampedHigh.sound, 'off');
  assert.deepEqual(clampedHigh.keybindings, ['m']);

  const clampedLow = sanitizeSettings({ level: 0, n: 0, morphMode: 'flat', numTrials: 3 });
  assert.equal(clampedLow.level, 1);
  assert.equal(clampedLow.n, 1);
  assert.equal(clampedLow.morphMode, 'flat');
  assert.equal(clampedLow.numTrials, 10);
});

test('N-back session replays deterministically across levels 1..12 with accurate verdicts and anti-repeat novelty', async () => {
  const { createSession, recordResponse, finishTrial } = await nback;
  const { patternsMatch, extractPattern } = await relational;

  for (const level of [1, 4, 6, 9, 12]) {
    let s1 = createSession({ settings: { level, n: 2, numTrials: 12 }, seed: `det-L${level}` });
    let s2 = createSession({ settings: { level, n: 2, numTrials: 12 }, seed: `det-L${level}` });
    assert.equal(s1.version, 5);

    let matchesSeen = 0;
    let nonMatchesSeen = 0;

    for (let i = 0; i < 12; i += 1) {
      assert.deepEqual(s1.maze.pattern, s2.maze.pattern);
      assert.equal(s1.maze.regions.length, 0);

      if (i < 2) {
        assert.equal(s1.targetTrialIndex, null);
        assert.equal(s1.targets[0], false);
      } else {
        const earlier = s1.history[i - 2];
        const actualMatch = patternsMatch(extractPattern(s1.maze), earlier.pattern);
        assert.equal(actualMatch, s1.targets[0]);
        if (actualMatch) {
          matchesSeen += 1;
          s1 = recordResponse(s1, 0, 1200);
          s2 = recordResponse(s2, 0, 1200);
        } else {
          nonMatchesSeen += 1;
        }
      }

      s1 = finishTrial(s1, { solved: true, expectedTrialIndex: i, elapsedMs: 4500 });
      s2 = finishTrial(s2, { solved: true, expectedTrialIndex: i, elapsedMs: 4500 });
    }

    assert.equal(s1.complete, true);
    assert.equal(s1.score.accuracy, 100);
    assert.equal(s1.score.hits, matchesSeen);
    assert.equal(s1.score.falseAlarms, 0);
    assert.equal(s1.score.misses, 0);
    assert.ok(matchesSeen >= 1 && nonMatchesSeen >= 1, `Level ${level} schedules both matches and lures`);
  }
});

test('deadline clocks step, pause, resume, and expire without drift', async () => {
  const { createClock, clockStep, pauseClock, resumeClock } = await nback;
  let clock = createClock(10000, 1000);
  clock = clockStep(clock, 3500);
  assert.equal(clock.remainingMs, 7500);
  assert.equal(clock.expired, false);

  clock = pauseClock(clock, 4000);
  assert.equal(clock.paused, true);
  assert.equal(clock.remainingMs, 7000);

  clock = clockStep(clock, 99999);
  assert.equal(clock.remainingMs, 7000, 'Paused clock does not advance');

  clock = resumeClock(clock, 10000);
  assert.equal(clock.paused, false);
  clock = clockStep(clock, 17500);
  assert.equal(clock.remainingMs, 0);
  assert.equal(clock.expired, true);
});

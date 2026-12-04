const test = require('node:test');
const assert = require('node:assert/strict');
const engine = import('../numbervision/engine.mjs');
const legacyEngine = import('../numbervision/legacy-engine-v1.mjs');
const nback = import('../numbervision/nback.mjs');

// Captured from the production generator before the expansion. This fixture
// protects saved answers from being replayed against a different set of rules.
const LEGACY_SEED = 'numbervision-legacy-variety-golden';
const LEGACY_SETTINGS = { level: 1, n: 2, numTrials: 14, trialTime: 20000 };
const LEGACY_TRIALS = [
  [[-46, -23, -30, -15, -22], 'divide:2|add:-7', false],
  [[1, -2, 5, 2, 9], 'add:-3|add:7', false],
  [[57, 50, 25, 18, 9], 'add:-7|divide:2', false],
  [[68, 61, 66, 59, 64], 'add:-7|add:5', false],
  [[81, 74, 37, 30, 15], 'add:-7|divide:2', true],
  [[77, 154, 158, 316, 320], 'multiply:2|add:4', false],
  [[-6, -3, -10, -5, -12], 'divide:2|add:-7', false],
  [[61, 56, 57, 52, 53], 'add:-5|add:1', false],
  [[57, 50, 25, 18, 9], 'add:-7|divide:2', false],
  [[-45, -50, -49, -54, -53], 'add:-5|add:1', true],
  [[26, 13, 6, 3, -4], 'divide:2|add:-7', false],
  [[48, 43, 44, 39, 40], 'add:-5|add:1', true],
  [[-3, -10, -5, -12, -6], 'add:-7|divide:2', false],
  [[-77, -82, -81, -86, -85], 'add:-5|add:1', true],
];

function legacyOperations() {
  return [
    ...Array.from({ length: 9 }, (_, index) => ({ kind: 'add', value: index + 1 })),
    ...Array.from({ length: 9 }, (_, index) => ({ kind: 'add', value: -index - 1 })),
    { kind: 'multiply', value: 2 }, { kind: 'multiply', value: 3 },
    { kind: 'divide', value: 2 }, { kind: 'divide', value: 3 },
  ];
}

function verifyVisibleSeries(series, expectedPattern, api) {
  assert.equal(series.level, 1);
  assert.equal(series.terms.length, 5, 'Level 1 remains two steps shown twice');
  assert.ok([...series.terms, series.nextValue].every(value => Number.isSafeInteger(value) && Math.abs(value) <= 9999));
  assert.deepEqual(api.extractPattern(series.terms, 2), expectedPattern);
  assert.equal(api.patternsMatch(series.pattern, expectedPattern), true);
}

test('Level 1 adds 1,408 distinct playable rules and every catalog entry has a different-number match', { timeout: 60000 }, async () => {
  const api = await engine;
  const legacy = await legacyEngine;
  const oldRules = new Set();
  for (const first of legacyOperations()) for (const second of legacyOperations()) {
    const candidate = { period: 2, operations: [first, second] };
    try {
      const series = legacy.createPatternSeries({ level: 1, seed: 'legacy-catalogue-count', matchPattern: candidate });
      oldRules.add(legacy.patternKey(series.pattern));
    } catch (error) {
      assert.ok(error instanceof TypeError, 'Only unplayable or degenerate rules may be omitted');
    }
  }
  assert.equal(oldRules.size, 438, 'The pre-expansion baseline counts rules, not changed starting values');
  assert.equal(api.LEVEL_ONE_PATTERNS.length, 1846);
  const newRules = new Set(api.LEVEL_ONE_PATTERNS.map(api.patternKey));
  assert.equal(newRules.size, 1846, 'Every catalog entry has a different complete rule identity');
  assert.equal([...oldRules].filter(key => newRules.has(key)).length, 438, 'Every original rule remains available');
  assert.equal([...newRules].filter(key => !oldRules.has(key)).length, 1408);
  assert.ok(Object.isFrozen(api.LEVEL_ONE_PATTERNS));

  for (let index = 0; index < api.LEVEL_ONE_PATTERNS.length; index += 1) {
    const pattern = api.LEVEL_ONE_PATTERNS[index];
    assert.equal(pattern.period, 2);
    assert.equal(pattern.operations.length, 2);
    assert.ok(Object.isFrozen(pattern) && Object.isFrozen(pattern.operations));
    assert.ok(pattern.operations.every(operation => Object.isFrozen(operation)
      && (operation.kind === 'add' ? Math.abs(operation.value) >= 1 && Math.abs(operation.value) <= 20
        : ['multiply', 'divide'].includes(operation.kind) && [2, 3].includes(operation.value))));
    const source = api.createPatternSeries({ level: 1, seed: `expanded-source:${index}`, matchPattern: pattern });
    const target = api.createPatternSeries({ level: 1, seed: `expanded-target:${index}`, matchPattern: pattern, sourceSeries: source });
    verifyVisibleSeries(source, pattern, api);
    verifyVisibleSeries(target, pattern, api);
    assert.notEqual(source.terms[0], target.terms[0]);
    assert.notDeepEqual(source.terms, target.terms);
  }
});

test('long Level 1 sessions mix fresh rules with deliberate lures while scoring only the exact n-back rule', { timeout: 60000 }, async () => {
  const api = await engine;
  const { createSession, finishTrial, recordResponse } = await nback;
  for (const n of [1, 3, 5]) {
    let session = createSession({ settings: { level: 1, n, numTrials: 999 }, seed: `expanded-long-session:${n}` });
    assert.equal(session.generatorVersion, 2);
    const seen = new Set();
    let targetCount = 0;
    let newRules = 0;
    let lureCount = 0;
    while (!session.complete) {
      const key = api.patternKey(session.series.pattern);
      const earlier = session.trialIndex >= n ? session.history[session.trialIndex - n] : null;
      const isMatch = Boolean(earlier && api.patternsMatch(session.series.pattern, earlier.pattern));
      assert.equal(session.targets[0], isMatch);
      if (isMatch) {
        targetCount += 1;
        assert.notEqual(session.series.terms[0], earlier.series.terms[0]);
        session = recordResponse(session, 0, 100);
      } else if (session.series.generation.method === 'wrong-distance-rule') {
        // Familiarity alone must not answer the task: this rule appeared before,
        // but its earlier occurrence is not the one at the chosen N-back lag.
        lureCount += 1;
        const sourceIndex = session.series.generation.sourceTrialIndex;
        assert.ok(Number.isInteger(sourceIndex) && sourceIndex >= 0 && sourceIndex < session.trialIndex);
        assert.notEqual(sourceIndex, session.trialIndex - n, 'A lure must come from a different memory distance');
        const source = session.history[sourceIndex];
        assert.equal(api.patternsMatch(session.series.pattern, source.pattern), true);
        assert.notEqual(session.series.terms[0], source.series.terms[0], 'A lure repeats the rule with fresh visible numbers');
        assert.ok(seen.has(key), 'The deliberate lure must actually be familiar');
        const recentWindow = Math.max(8, n + 3);
        assert.ok(sourceIndex >= Math.max(0, session.trialIndex - recentWindow), 'The source must be recent enough to compare');
        assert.equal(session.history.slice(-recentWindow).filter(trial => api.patternKey(trial.pattern) === key).length, 1,
          'A lure must avoid a rule that has already been recycled in recent memory');
        assert.equal(session.targets[0], false);
      } else {
        assert.ok(!seen.has(key), `Unscheduled non-target rule repeated at n=${n}, trial ${session.trialIndex}: ${key}`);
        newRules += 1;
      }
      seen.add(key);
      session = finishTrial(session);
    }
    assert.ok(targetCount >= 290 && targetCount <= 305, 'Novelty must preserve the useful scheduled match rate');
    assert.ok(newRules > 550, 'A long session must keep drawing mostly fresh rules from the expanded catalog');
    assert.ok(lureCount > 30 && lureCount < 180, 'Sparse familiar non-matches must require the selected N-back distance');
    assert.equal(seen.size, newRules);
    assert.deepEqual(session.score, {
      hits: targetCount, misses: 0, falseAlarms: 0, correctRejections: 999 - targetCount, accuracy: 100,
    });
  }
});

test('excluded near-miss reversals cannot force Level 1 to bounce between the same two rules', async () => {
  const api = await engine;
  const rule = api.extractPattern([2, 5, 10, 13, 26], 2);
  const reversed = { period: 2, operations: [...rule.operations].reverse() };
  const source = api.createPatternSeries({ seed: 'variety-near-source', matchPattern: rule });
  const excluded = [api.patternKey(rule), api.patternKey(reversed)];
  for (let sample = 0; sample < 24; sample += 1) {
    const near = api.createPatternSeries({
      level: 1, seed: `variety-near:${sample}`, avoidPattern: rule, sourceSeries: source,
      nearMiss: true, excludedPatternKeys: excluded,
    });
    assert.ok(!excluded.includes(api.patternKey(near.pattern)));
    assert.equal(api.patternsMatch(near.pattern, rule), false);
    verifyVisibleSeries(near, near.pattern, api);
    excluded.push(api.patternKey(near.pattern));
  }
});

test('legacy seed-only sessions preserve their exact displayed numbers, targets and scores', async () => {
  const { createSession, finishTrial, recordResponse } = await nback;
  const { patternKey } = await engine;
  let session = createSession({ settings: LEGACY_SETTINGS, seed: LEGACY_SEED, generatorVersion: 1 });
  for (let index = 0; index < LEGACY_TRIALS.length; index += 1) {
    const [terms, rule, target] = LEGACY_TRIALS[index];
    assert.deepEqual(session.series.terms, terms, `Legacy visible terms changed at trial ${index}`);
    assert.equal(patternKey(session.series.pattern), `numbervision:1:2:${rule}`);
    assert.equal(session.targets[0], target);
    if (index % 2) session = recordResponse(session, 0, 1500);
    if (index === 7) {
      session = JSON.parse(JSON.stringify(session));
      delete session.generatorVersion; // An in-memory snapshot from the original release.
    }
    session = finishTrial(session);
  }
  assert.equal(session.complete, true);
  assert.deepEqual(session.score, { hits: 3, misses: 1, falseAlarms: 4, correctRejections: 6, accuracy: 38 });
});

test('expanded streams replay deterministically after JSON restoration and independently of answers', { timeout: 15000 }, async () => {
  const { createSession, finishTrial, recordResponse } = await nback;
  const options = { settings: { level: 1, n: 3, numTrials: 80 }, seed: 'expanded-save-and-replay' };
  let answered = createSession(options);
  let silent = createSession(options);
  for (let index = 0; index < 80; index += 1) {
    assert.deepEqual(answered.series, silent.series);
    assert.deepEqual(answered.targets, silent.targets);
    if (index % 3 === 0) answered = recordResponse(answered, 0, 500);
    if (index === 37) answered = JSON.parse(JSON.stringify(answered));
    answered = finishTrial(answered);
    silent = finishTrial(silent);
  }
  assert.deepEqual(answered.history.map(trial => trial.series), silent.history.map(trial => trial.series));
  assert.notDeepEqual(answered.score, silent.score);
});

test('Levels 2–6 keep the same seeded stimuli and targets under both generator versions', { timeout: 15000 }, async () => {
  const { createSession, finishTrial } = await nback;
  for (let level = 2; level <= 6; level += 1) for (const n of [1, 5]) {
    const options = { settings: { level, n, numTrials: 20 }, seed: `unchanged-upper-level:${level}:${n}` };
    let oldSession = createSession({ ...options, generatorVersion: 1 });
    let newSession = createSession({ ...options, generatorVersion: 2 });
    while (!oldSession.complete) {
      assert.deepEqual(newSession.series, oldSession.series);
      assert.deepEqual(newSession.targets, oldSession.targets);
      oldSession = finishTrial(oldSession);
      newSession = finishTrial(newSession);
    }
    assert.deepEqual(newSession.score, oldSession.score);
  }
});

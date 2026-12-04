const test = require('node:test');
const assert = require('node:assert/strict');
const progression = import('../cognivision/progression.mjs');

const fullSession = (accuracy, n = 3) => ({
  complete: true, settings: { n, level: 2, numTrials: 10 },
  history: Array.from({ length: 10 }, () => ({})), score: { accuracy },
});

test('automatic memory distance uses exact displayed-score thresholds', async () => {
  const { getSessionProgression } = await progression;
  for (const [accuracy, nextN, reason] of [
    [0, 2, 'down'], [34, 2, 'down'], [35, 3, 'same'],
    [74, 3, 'same'], [75, 4, 'up'], [100, 4, 'up'],
  ]) {
    const session = fullSession(accuracy);
    const before = structuredClone(session);
    const result = getSessionProgression(session);
    assert.equal(result.nextN, nextN);
    assert.equal(result.reason, reason);
    assert.equal(result.previousN, 3);
    assert.equal(result.eligible, true);
    assert.deepEqual(session, before, 'completed-session settings and results are immutable');
    assert.deepEqual(getSessionProgression(session), result, 'the same result cannot apply a second increment');
  }
});

test('progression respects memory bounds and requires a completed valid session', async () => {
  const { getSessionProgression } = await progression;
  assert.equal(getSessionProgression(fullSession(0, 1)).reason, 'minimum');
  assert.equal(getSessionProgression(fullSession(100, 5)).reason, 'maximum');
  for (const session of [
    { ...fullSession(100), complete: false },
    { ...fullSession(100), history: [] },
    fullSession(NaN), fullSession(Infinity), fullSession(-1), fullSession(101),
  ]) {
    const result = getSessionProgression(session);
    assert.equal(result.eligible, false);
    assert.equal(result.nextN, 3);
  }
});

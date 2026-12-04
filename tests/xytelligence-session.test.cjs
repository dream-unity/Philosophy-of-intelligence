const test = require('node:test');
const assert = require('node:assert/strict');

const apiPromise = import('../xyintelligence/session.mjs');

function enterPlan(api, session) {
  while (session.phase === 'study') assert.equal(api.advance(session), true);
  assert.equal(session.phase, 'plan');
}

function answer(api, session, success = true, assisted = false) {
  enterPlan(api, session);
  session.assisted = assisted;
  if (success) {
    for (const node of api.currentMission(session).solution) assert.equal(api.queueAction(session, node), true);
  }
  assert.equal(api.submitPlan(session), true);
  assert.equal(session.lastResult.success, success);
  assert.equal(api.advance(session), true);
}

test('settings are bounded independently and manual/untimed modes survive normalization', async () => {
  const api = await apiPromise;
  assert.deepEqual(api.normalizeSettings(), api.DEFAULT_SETTINGS);
  const settings = api.normalizeSettings({ n: 9, level: -2, trials: 500, studySeconds: 0, planSeconds: 0,
    autoAdvance: false, sound: false, volume: 130, adaptive: false });
  assert.deepEqual(settings, { n: 5, level: 1, trials: 60, studySeconds: 6, planSeconds: 0,
    autoAdvance: false, sound: false, volume: 100, adaptive: false });
  assert.equal(api.normalizeSettings({ n: NaN }).n, 1);
  assert.equal(api.normalizeSettings({ autoAdvance: 'false' }).autoAdvance, true);
});

test('every lag retrieves the exact earlier briefing; warm-up never scores', async () => {
  const api = await apiPromise;
  for (let n = 1; n <= 5; n += 1) {
    const session = api.createSession({ n, trials: 6 }, 23014 + n);
    const briefings = [];
    for (let i = 0; i < n; i += 1) {
      assert.equal(session.index, i);
      assert.equal(api.currentMission(session), null);
      briefings.push(api.currentBriefing(session));
      assert.equal(api.advance(session), true);
      assert.equal(session.history.length, 0);
    }
    for (let trial = 0; trial < 6; trial += 1) {
      assert.equal(session.phase, 'study');
      briefings.push(api.currentBriefing(session));
      assert.equal(api.advance(session), true);
      assert.equal(session.phase, 'plan');
      assert.equal(api.currentMission(session), briefings[trial]);
      assert.equal(api.currentMission(session), api.missionAt(session, session.index - n));
      for (const node of api.currentMission(session).solution) api.queueAction(session, node);
      api.submitPlan(session);
      assert.equal(session.lastResult.briefingIndex, trial);
      assert.equal(session.lastResult.index, trial + n);
      assert.equal(session.lastResult.success, true);
      api.advance(session);
    }
    assert.equal(session.phase, 'results');
    assert.equal(session.index, n + 5);
    assert.equal(session.history.length, 6);
    assert.equal(session.completed, true);
  }
});

test('mission seeds are independent of access order and cache entries are stable', async () => {
  const api = await apiPromise;
  const a = api.createSession({ n: 3, level: 3 }, 0xffffffff);
  const b = api.createSession({ n: 3, level: 3 }, 0xffffffff);
  const later = api.missionAt(a, 5);
  api.missionAt(a, 0);
  api.missionAt(b, 0);
  assert.deepEqual(later, api.missionAt(b, 5));
  assert.equal(later, api.missionAt(a, 5));
  assert.equal(api.missionAt(a, -1), null);
  assert.equal(api.missionAt(a, 999), null);
});

test('plan editing does not reveal validity and cannot overfill or edit other phases', async () => {
  const api = await apiPromise;
  const session = api.createSession({}, 129);
  assert.equal(api.queueAction(session, 0), false);
  enterPlan(api, session);
  const mission = api.currentMission(session);
  const node = mission.nodes[0];
  assert.equal(api.queueAction(session, 99), false);
  for (let i = 0; i < mission.budget; i += 1) assert.equal(api.queueAction(session, node), true);
  assert.equal(api.queueAction(session, node), false);
  assert.equal(api.undo(session), true);
  assert.equal(session.plan.length, mission.budget - 1);
  assert.equal(api.clearPlan(session), true);
  assert.equal(api.clearPlan(session), false);
  api.pauseSession(session);
  assert.equal(api.queueAction(session, node), false);
  assert.equal(api.undo(session), false);
  assert.equal(api.submitPlan(session), false);
  api.resumeSession(session);
  api.submitPlan(session);
  assert.equal(api.queueAction(session, node), false);
});

test('clock freezes on pause and advances at most one phase after a long interval', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 2, studySeconds: 10 }, 554);
  assert.equal(api.tick(session, 1250), false);
  assert.equal(session.remainingMs, 8750);
  api.pauseSession(session);
  assert.equal(api.tick(session, 60000), false);
  assert.equal(session.remainingMs, 8750);
  assert.equal(api.advance(session), false);
  api.resumeSession(session);
  assert.equal(api.tick(session, 60000), true);
  assert.equal(session.index, 1);
  assert.equal(session.phase, 'study');
  assert.equal(session.remainingMs, 10000);
  assert.equal(session.history.length, 0);
});

test('planning deadline submits exactly once, and feedback advances automatically', async () => {
  const api = await apiPromise;
  const session = api.createSession({ planSeconds: 30 }, 5543);
  enterPlan(api, session);
  for (const node of api.currentMission(session).solution) api.queueAction(session, node);
  assert.equal(api.tick(session, 30000), true);
  assert.equal(session.phase, 'feedback');
  assert.equal(session.history.length, 1);
  assert.equal(session.lastResult.reason, 'timeout');
  assert.equal(session.lastResult.success, true);
  assert.equal(api.submitPlan(session), false);
  assert.equal(api.tick(session, 5999), false);
  assert.equal(session.history.length, 1);
  assert.equal(api.tick(session, 1), true);
  assert.equal(session.phase, 'study');
  assert.equal(session.history.length, 1);
});

test('self-paced sessions and untimed planning cannot expire', async () => {
  const api = await apiPromise;
  const manual = api.createSession({ autoAdvance: false }, 1);
  const remaining = manual.remainingMs;
  assert.equal(api.tick(manual, 1e8), false);
  assert.equal(manual.index, 0);
  assert.equal(manual.remainingMs, remaining);
  enterPlan(api, manual);
  assert.equal(api.tick(manual, 1e8), false);
  assert.equal(manual.phase, 'plan');
  const untimed = api.createSession({ planSeconds: 0 }, 2);
  enterPlan(api, untimed);
  assert.equal(untimed.remainingMs, null);
  assert.equal(api.tick(untimed, 1e8), false);
  assert.equal(untimed.phase, 'plan');
});

test('assistance is recorded separately and cannot earn an unassisted hit', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 2 }, 453);
  answer(api, session, true, true);
  const summary = api.summarize(session);
  assert.equal(summary.total, 1);
  assert.equal(summary.valid, 1);
  assert.equal(summary.hits, 0);
  assert.equal(summary.assisted, 1);
  assert.equal(summary.assistedSuccess, 1);
  assert.equal(summary.accuracy, 0);
  assert.equal(summary.nextN, 2);
});

test('75% promotes, 35% holds, below 35% demotes, with boundary clipping', async () => {
  const api = await apiPromise;
  for (const example of [
    { n: 2, trials: 8, hits: 6, nextN: 3, adjustment: 'up' },
    { n: 3, trials: 20, hits: 7, nextN: 3, adjustment: 'same' },
    { n: 3, trials: 20, hits: 6, nextN: 2, adjustment: 'down' },
    { n: 5, trials: 6, hits: 6, nextN: 5, adjustment: 'same' },
    { n: 1, trials: 6, hits: 0, nextN: 1, adjustment: 'same' },
  ]) {
    const session = api.createSession({ n: example.n, trials: example.trials }, 2989);
    for (let i = 0; i < example.trials; i += 1) answer(api, session, i < example.hits);
    const summary = api.summarize(session);
    assert.equal(summary.nextN, example.nextN);
    assert.equal(summary.adjustment, example.adjustment);
    assert.equal(summary.completed, true);
    assert.equal(summary.hits, example.hits);
    assert.equal(session.settings.n, example.n, 'the completed session keeps its original lag');
  }
});

test('ending early preserves graded work but does not grade pending work or change n', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 3, trials: 6 }, 929);
  answer(api, session);
  enterPlan(api, session);
  for (const node of api.currentMission(session).solution) api.queueAction(session, node);
  api.endSession(session);
  assert.equal(session.history.length, 1);
  assert.equal(session.completed, false);
  assert.equal(session.phase, 'results');
  assert.equal(api.summarize(session).accuracy, 100);
  assert.equal(api.summarize(session).nextN, 3);
  assert.equal(api.summarize(session).adjustment, 'incomplete');
  assert.equal(api.endSession(session), false);
});

test('restoration rebuilds exact missions and outcomes, retaining the plan and remaining time paused', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 3, level: 3 }, 99394);
  answer(api, session, true);
  answer(api, session, false);
  enterPlan(api, session);
  api.queueAction(session, api.currentMission(session).solution[0]);
  api.tick(session, 2750);
  const before = api.serializeSession(session);
  const restored = api.restoreSession(before);
  assert.ok(restored);
  assert.equal(restored.paused, true);
  assert.equal(restored.phase, 'plan');
  assert.equal(restored.index, session.index);
  assert.equal(restored.remainingMs, session.remainingMs);
  assert.deepEqual(restored.plan, session.plan);
  assert.deepEqual(restored.history, session.history);
  assert.deepEqual(api.currentMission(restored), api.currentMission(session));
  assert.deepEqual(api.summarize(restored), api.summarize(session));
  assert.equal(api.tick(restored, 50000), false);
  api.resumeSession(restored);
  for (const node of api.currentMission(restored).solution.slice(1)) api.queueAction(restored, node);
  api.submitPlan(restored);
  assert.equal(restored.lastResult.success, true);
});

test('results restoration is idempotent and does not promote a second time', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 2, trials: 6 }, 734);
  for (let i = 0; i < 6; i += 1) answer(api, session);
  const restored = api.restoreSession(api.serializeSession(session));
  const again = api.restoreSession(api.serializeSession(restored));
  assert.ok(again);
  assert.equal(again.paused, false);
  assert.equal(again.settings.n, 2);
  assert.equal(api.summarize(again).nextN, 3);
  assert.deepEqual(api.summarize(again), api.summarize(session));
});

test('tampered scores are ignored and inconsistent temporal/storage data is rejected', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 2, trials: 6 }, 7648);
  answer(api, session, false);
  const saved = JSON.parse(api.serializeSession(session));
  saved.history[0].success = true;
  saved.history[0].result = { success: true, optimal: true };
  saved.score = 100;
  const regraded = api.restoreSession(saved);
  assert.ok(regraded);
  assert.equal(api.summarize(regraded).hits, 0);
  for (const change of [
    value => { value.settings.n = 4; },
    value => { value.index = 400; },
    value => { value.history[0].index += 1; },
    value => { value.history[0].plan = [99]; },
    value => { value.remainingMs = -4; },
    value => { value.remainingMs = Infinity; },
    value => { value.seed = -1; },
  ]) {
    const corrupted = structuredClone(saved);
    change(corrupted);
    assert.equal(api.restoreSession(corrupted), null);
  }
  assert.equal(api.restoreSession('{broken'), null);
  assert.equal(api.restoreSession(null), null);
  assert.equal(api.restoreSession({}), null);
});

test('warm-up, feedback, untimed and prematurely ended saves all restore without invented trials', async () => {
  const api = await apiPromise;
  const warmup = api.createSession({ n: 4 }, 478);
  api.advance(warmup);
  assert.ok(api.restoreSession(api.serializeSession(warmup)));
  api.endSession(warmup);
  assert.equal(api.restoreSession(api.serializeSession(warmup)).history.length, 0);
  const feedback = api.createSession({ planSeconds: 0 }, 49);
  enterPlan(api, feedback);
  assert.equal(api.restoreSession(api.serializeSession(feedback)).remainingMs, null);
  api.submitPlan(feedback);
  const restored = api.restoreSession(api.serializeSession(feedback));
  assert.equal(restored.phase, 'feedback');
  assert.equal(restored.lastResult.success, false);
  assert.equal(restored.history.length, 1);
});

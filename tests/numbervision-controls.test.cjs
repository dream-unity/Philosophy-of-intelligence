const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const gamePath = path.join(__dirname, '../numbervision/game.mjs');
const gameSource = fs.readFileSync(gamePath, 'utf8');
const bindingsStart = gameSource.indexOf('// Event bindings');
assert.ok(bindingsStart > 0, 'Find the controller before its DOM event bindings');
const controllerSource = gameSource.slice(0, bindingsStart)
  .replace(/^import\s+\{[\s\S]*?\}\s+from\s+['"][^'"]+['"];\s*/gm, '');
const imports = import('../numbervision/nback.mjs');
const progressionImports = import('../cognivision/progression.mjs');
const STORAGE_KEY = 'poi.numbervision.session.v1';
const SETTINGS = { level: 2, n: 2, trialTime: 1000, countdownMs: 0, numTrials: 10 };

/**
 * Run the actual application controller with its real engine and storage replay.
 * Rendering is replaced with no-ops so these tests can control deadline ordering
 * without depending on layout or wall-clock delays. No lifecycle logic is copied.
 */
async function controller({ stored = new Map(), now = 0 } = {}) {
  const [nback, progression] = await Promise.all([imports, progressionImports]);
  let time = now;
  let nextFrameId = 0;
  const frames = new Map();
  const elements = new Map();
  const world = vm.createContext({
    ...progression,
    ...nback,
    performance: { now: () => time },
    crypto: { randomUUID: () => 'controller-regression' },
    localStorage: {
      getItem: key => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value),
      removeItem: key => stored.delete(key),
    },
    document: {
      hidden: false,
      querySelector: () => null,
      getElementById: id => {
        if (!elements.has(id)) elements.set(id, { textContent: '' });
        return elements.get(id);
      },
    },
    requestAnimationFrame: callback => {
      const id = ++nextFrameId;
      frames.set(id, callback);
      return id;
    },
    cancelAnimationFrame: id => frames.delete(id),
  });
  vm.runInContext(`${controllerSource}\nrender = () => {}; renderDock = () => {}; paintClock = () => {}; fillSetup = () => {}; revealBoard = () => {};`, world, { filename: gamePath });
  const run = expression => vm.runInContext(expression, world);
  return {
    stored,
    run,
    at(value) { time = value; },
    start(settings = SETTINGS) { run(`startSession(${JSON.stringify(settings)})`); },
    state() { return JSON.parse(run('JSON.stringify({ phase, pausedPhase, stopped, session, settings, clock })')); },
    pendingFrames() { return frames.size; },
    frame(value) {
      time = value;
      const next = frames.entries().next().value;
      assert.ok(next, 'An active session must have a scheduled frame');
      const [id, callback] = next;
      frames.delete(id);
      callback(value);
    },
  };
}

test('Stop includes only the presented series at its exact deadline, including existing responses', async () => {
  const game = await controller();
  game.start();
  game.at(250);
  game.run('respond(0)');
  game.at(1000);
  game.run('stopSession()');
  const state = game.state();
  assert.equal(state.phase, 'summary');
  assert.equal(state.stopped, true);
  assert.equal(state.session.history.length, 1, 'Stop cannot create and score an unseen extra series');
  assert.equal(state.session.history[0].elapsedMs, 1000);
  assert.deepEqual(state.session.history[0].responses, [true]);
  assert.deepEqual(state.session.score, { hits: 0, misses: 0, falseAlarms: 1, correctRejections: 0, accuracy: 0 });
  assert.equal(game.pendingFrames(), 0);
  game.run('stopSession()');
  assert.equal(game.state().session.history.length, 1, 'Repeated Stop cannot score again');
});

test('Stop at the exact countdown deadline cancels without presenting or scoring a series', async () => {
  const game = await controller();
  game.start({ ...SETTINGS, countdownMs: 1000 });
  assert.equal(game.state().phase, 'countdown');
  game.at(1000);
  game.run('stopSession()');
  const state = game.state();
  assert.equal(state.phase, 'ready');
  assert.equal(state.session, null);
  assert.equal(state.clock, null);
  assert.equal(game.stored.has(STORAGE_KEY), false);
  assert.equal(game.pendingFrames(), 0);
});

test('a response latches immediately once and a late response cannot reach the replacement series', async () => {
  const game = await controller();
  game.start();
  game.at(120);
  game.run('respond(0)');
  assert.deepEqual(game.state().session.responses, [true]);
  assert.equal(game.state().session.history.length, 0, 'A response needs no confirmation and does not advance time');
  game.at(600);
  game.run('respond(0)');
  assert.deepEqual(game.state().session.responseTimes, [120]);
  game.at(1000);
  game.run('respond(0)');
  const state = game.state();
  assert.equal(state.session.history.length, 1);
  assert.deepEqual(state.session.history[0].responses, [true]);
  assert.deepEqual(state.session.responses, [false], 'The expired-series press is discarded');
  assert.equal(state.session.trialIndex, 1);
  game.at(1100);
  game.run('respond(0)');
  assert.deepEqual(game.state().session.responseTimes, [100], 'A later deliberate press belongs to the new series');
});

test('active and paused saves reload paused with exact remaining time, responses, and replayed scores', async () => {
  for (const savePaused of [false, true]) {
    const game = await controller();
    game.start();
    game.at(100);
    game.run('respond(0)');
    game.frame(1000);
    game.at(1400);
    game.run('respond(0)');
    if (savePaused) game.run('pause()');
    else game.run('save()');
    const prior = game.state();
    const saved = JSON.parse(game.stored.get(STORAGE_KEY));
    assert.equal(saved.clock.remainingMs, 600);
    assert.equal(saved.phase, savePaused ? 'paused' : 'playing');

    const reloaded = await controller({ stored: game.stored, now: 10000 });
    assert.equal(reloaded.run('restore()'), true);
    const restored = reloaded.state();
    assert.equal(restored.phase, 'paused');
    assert.equal(restored.pausedPhase, 'playing');
    assert.equal(restored.clock.remainingMs, 600);
    assert.equal(restored.clock.elapsedMs, 400);
    assert.equal(restored.clock.deadlineMs, null);
    assert.deepEqual(restored.session.history, prior.session.history);
    assert.deepEqual(restored.session.score, prior.session.score);
    assert.deepEqual(restored.session.perFeature, prior.session.perFeature);
    assert.deepEqual(restored.session.responses, [true]);
    assert.deepEqual(restored.session.responseTimes, [400]);
    assert.equal(reloaded.pendingFrames(), 0);

    reloaded.run('resume()');
    assert.equal(reloaded.state().clock.deadlineMs, 10600);
    reloaded.frame(10599);
    assert.equal(reloaded.state().session.history.length, 1);
    reloaded.frame(10600);
    const finished = reloaded.state();
    assert.equal(finished.session.history.length, 2);
    assert.deepEqual(finished.session.score, { hits: 0, misses: 0, falseAlarms: 2, correctRejections: 0, accuracy: 0 });
  }
});

test('pause at an expired deadline retains the presented series until Resume or Stop settles it', async () => {
  for (const action of ['resume()', 'stopSession()']) {
    const game = await controller();
    game.start();
    const seriesSeed = game.state().session.series.seed;
    game.at(1000);
    game.run('pause()');
    const paused = game.state();
    assert.equal(paused.phase, 'paused');
    assert.equal(paused.session.history.length, 0);
    assert.equal(paused.session.series.seed, seriesSeed);
    assert.equal(paused.clock.remainingMs, 0);
    assert.equal(paused.clock.expired, true);
    assert.equal(game.pendingFrames(), 0);

    game.at(20000);
    game.run(action);
    const settled = game.state();
    assert.equal(settled.session.history.length, 1, 'Only the presented trial is settled');
    assert.equal(settled.session.history[0].elapsedMs, 1000);
    assert.equal(settled.phase, action === 'resume()' ? 'playing' : 'summary');
    if (action === 'resume()') assert.equal(settled.clock.deadlineMs, 21000);
  }
});

test('automatic deadlines complete the configured session and score every omission', async () => {
  const game = await controller();
  game.start();
  for (let index = 1; index <= SETTINGS.numTrials; index += 1) game.frame(index * 1000);
  const state = game.state();
  assert.equal(state.phase, 'summary');
  assert.equal(state.stopped, false);
  assert.equal(state.session.complete, true);
  assert.equal(state.session.history.length, SETTINGS.numTrials);
  assert.ok(state.session.history.every(result => result.responses.every(response => !response)));
  assert.equal(state.session.score.hits, 0);
  assert.equal(state.session.score.falseAlarms, 0);
  assert.equal(state.session.score.misses + state.session.score.correctRejections, SETTINGS.numTrials);
  assert.equal(game.pendingFrames(), 0);
});

test('stopped sessions restore their exact history and recomputed score without scoring an unseen series', async () => {
  const game = await controller();
  game.start();
  game.frame(1000);
  game.at(1300);
  game.run('respond(0)');
  game.run('stopSession()');
  const original = game.state();
  assert.equal(original.session.history.length, 2);
  const saved = JSON.parse(game.stored.get(STORAGE_KEY));
  saved.score = { hits: 9999, accuracy: 100 };
  saved.series = { terms: [1, 1, 1] };
  game.stored.set(STORAGE_KEY, JSON.stringify(saved));
  const reloaded = await controller({ stored: game.stored, now: 50000 });
  assert.equal(reloaded.run('restore()'), true);
  const restored = reloaded.state();
  assert.equal(restored.phase, 'summary');
  assert.equal(restored.stopped, true);
  assert.deepEqual(restored.session.history, original.session.history);
  assert.deepEqual(restored.session.score, original.session.score);
  assert.equal(reloaded.pendingFrames(), 0);
});

test('corrupt response times or remaining time cannot become a playable restored session', async () => {
  const game = await controller();
  game.start();
  game.at(300);
  game.run('respond(0)');
  game.run('pause()');
  const valid = JSON.parse(game.stored.get(STORAGE_KEY));
  for (const change of [
    saved => { saved.responseTimes[0] = -1; },
    saved => { saved.responseTimes[0] = 1000; },
    saved => { saved.clock.remainingMs = 1001; },
    saved => { saved.clock.durationMs = 1001; },
    saved => { saved.version = 3; },
    saved => { saved.generatorVersion = 999; },
  ]) {
    const saved = structuredClone(valid);
    change(saved);
    const stored = new Map([[STORAGE_KEY, JSON.stringify(saved)]]);
    const reloaded = await controller({ stored });
    assert.equal(reloaded.run('restore()'), false);
    assert.equal(reloaded.pendingFrames(), 0);
  }
});

test('pre-expansion Level 1 saves retain their actual questions, answers and time on restore', async () => {
  // These visible values were captured before the catalogue expansion. An old
  // save has no generatorVersion and must never replay through new questions.
  const saved = {
    version: 1,
    settings: { level: 1, n: 2, numTrials: 14, trialTime: 20000, countdownMs: 0 },
    seed: 'numbervision-legacy-variety-golden', phase: 'paused', pausedPhase: 'playing', stopped: false,
    history: Array.from({ length: 4 }, () => ({ responses: [false], responseTimes: [null], elapsedMs: 20000 })),
    responses: [true], responseTimes: [2500], clock: { durationMs: 20000, remainingMs: 17500 },
  };
  const stored = new Map([[STORAGE_KEY, JSON.stringify(saved)]]);
  const game = await controller({ stored, now: 50000 });
  assert.equal(game.run('restore()'), true);
  const restored = game.state();
  assert.equal(restored.session.generatorVersion, 1);
  assert.equal(restored.phase, 'paused');
  assert.equal(restored.clock.remainingMs, 17500);
  assert.deepEqual(restored.session.history[0].series.terms, [-46, -23, -30, -15, -22]);
  assert.deepEqual(restored.session.series.terms, [81, 74, 37, 30, 15]);
  assert.deepEqual(restored.session.targets, [true]);
  assert.deepEqual(restored.session.responses, [true]);
  assert.deepEqual(restored.session.score, { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 4, accuracy: 100 });
  game.run('save()');
  assert.equal(JSON.parse(stored.get(STORAGE_KEY)).generatorVersion, 1, 'An old session keeps its replay version when re-saved');
  game.run('stopSession()');
  assert.equal(game.state().session.score.hits, 1, 'The saved response is scored against its original matching rule');
});

test('v3 relational sessions save generatorVersion 3 and restore the same varied stream', async () => {
  const game = await controller();
  game.start({ ...SETTINGS, level: 1 });
  game.frame(1000);
  game.frame(2000);
  game.at(2350);
  game.run('respond(0)');
  game.run('pause()');
  const original = game.state();
  assert.equal(JSON.parse(game.stored.get(STORAGE_KEY)).generatorVersion, 3);
  const reloaded = await controller({ stored: game.stored, now: 50000 });
  assert.equal(reloaded.run('restore()'), true);
  const restored = reloaded.state();
  assert.equal(restored.session.generatorVersion, 3);
  assert.equal(restored.clock.remainingMs, 650);
  assert.deepEqual(restored.session.series, original.session.series);
  assert.deepEqual(restored.session.history, original.session.history);
  assert.deepEqual(restored.session.score, original.session.score);
  assert.deepEqual(restored.session.responses, original.session.responses);
});

test('self-paced untimed sessions advance manually and restore paused with exact elapsed time', async () => {
  const game = await controller();
  game.start({ ...SETTINGS, level: 1, pacing: 'untimed', numTrials: 12 });
  game.at(3200);
  game.run('respond(0)');
  game.run('pause()');
  const saved = JSON.parse(game.stored.get(STORAGE_KEY));
  assert.equal(saved.clock.untimed, true);
  assert.equal(saved.clock.elapsedMs, 3200);
  const reloaded = await controller({ stored: game.stored, now: 9000 });
  assert.equal(reloaded.run('restore()'), true);
  assert.equal(reloaded.state().clock.elapsedMs, 3200);
  reloaded.run('resume()');
  reloaded.at(10000);
  reloaded.run('advanceUntimedTrial()');
  assert.equal(reloaded.state().session.history.length, 1);
  assert.equal(reloaded.state().session.history[0].elapsedMs, 4200);
});

function finishWithResponses(game, { targetPresses = Infinity, nonTargetPresses = 0 } = {}) {
  const { numTrials, trialTime } = game.state().settings;
  for (let trial = 0; trial < numTrials; trial += 1) {
    const target = game.state().session.targets[0];
    game.at(trial * trialTime + 100);
    if (target && targetPresses > 0) {
      game.run('respond(0)');
      targetPresses -= 1;
    } else if (!target && nonTargetPresses > 0) {
      game.run('respond(0)');
      nonTargetPresses -= 1;
    }
    game.frame((trial + 1) * trialTime);
  }
}

test('completed sessions automatically apply 75% promotion, below-35% demotion, and the unchanged middle band', async () => {
  const cases = [
    { trials: 12, responses: { nonTargetPresses: 1 }, minAcc: 75, maxAcc: 100, nextN: 3 },
    { trials: 12, responses: {}, minAcc: 100, maxAcc: 100, nextN: 3 },
    { trials: 12, responses: { targetPresses: 0 }, minAcc: 0, maxAcc: 0, nextN: 1 },
    { trials: 12, responses: { targetPresses: 2 }, minAcc: 50, maxAcc: 74, nextN: 2 },
  ];
  for (const example of cases) {
    const game = await controller();
    game.start({ ...SETTINGS, numTrials: example.trials });
    finishWithResponses(game, example.responses);
    const result = game.state();
    assert.equal(result.phase, 'summary');
    assert.ok(result.session.score.accuracy >= example.minAcc && result.session.score.accuracy <= example.maxAcc,
      `Accuracy ${result.session.score.accuracy}% in [${example.minAcc}, ${example.maxAcc}]`);
    assert.equal(result.settings.n, example.nextN, `${result.session.score.accuracy}% sets the next session's distance`);
    assert.equal(result.session.settings.n, 2, 'completed results retain the distance actually played');
    assert.equal(result.settings.level, SETTINGS.level, 'pattern difficulty is separate');
    assert.equal(JSON.parse(game.stored.get('poi.numbervision.settings.v1')).n, example.nextN);
    assert.equal(JSON.parse(game.stored.get(STORAGE_KEY)).settings.n, 2);
    assert.equal(game.pendingFrames(), 0, 'a changed distance does not start another session automatically');
    game.run('startSession()');
    assert.equal(game.state().session.settings.n, example.nextN, 'the normal next-session action uses the adjusted distance');
    assert.equal(game.state().session.settings.level, SETTINGS.level);
    assert.equal(game.state().session.history.length, 0);
  }
});

test('completed-session reloads restore one automatic n-level adjustment without repeating it', async () => {
  for (const responses of [{}, { targetPresses: 0 }]) {
    const game = await controller();
    game.start({ ...SETTINGS, numTrials: 12 });
    finishWithResponses(game, responses);
    const expectedN = responses.targetPresses === 0 ? 1 : 3;
    for (let reload = 0; reload < 3; reload += 1) {
      const restored = await controller({ stored: game.stored, now: 50000 + reload * 1000 });
      assert.equal(restored.run('restore()'), true);
      assert.equal(restored.state().phase, 'summary');
      assert.equal(restored.state().settings.n, expectedN);
      assert.equal(restored.state().session.settings.n, 2);
      restored.run('save()');
      assert.equal(JSON.parse(game.stored.get('poi.numbervision.settings.v1')).n, expectedN);
    }
  }
});

test('automatic distance stays at the supported 1-12 boundaries and never changes after an incomplete stop', async () => {
  for (const example of [{ n: 1, responses: { targetPresses: 0 } }, { n: 12, responses: {} }]) {
    const game = await controller();
    game.start({ ...SETTINGS, n: example.n, numTrials: 18 });
    finishWithResponses(game, example.responses);
    assert.equal(game.state().settings.n, example.n);
  }
  for (const press of [false, true]) {
    const game = await controller();
    game.start();
    game.at(100);
    if (press) game.run('respond(0)');
    game.run('stopSession()');
    assert.equal(game.state().session.complete, false);
    assert.equal(game.state().settings.n, SETTINGS.n);
    const restored = await controller({ stored: game.stored, now: 10000 });
    assert.equal(restored.run('restore()'), true);
    assert.equal(restored.state().settings.n, SETTINGS.n);
  }
});


test('completed legacy sessions keep their original questions while receiving one automatic n-level adjustment', async () => {
  const { createSession, recordResponse, finishTrial } = await imports;
  let legacy = createSession({ settings: { ...SETTINGS, level: 1, numTrials: 14 }, seed: 'numbervision-legacy-variety-golden', generatorVersion: 1 });
  while (!legacy.complete) {
    if (legacy.targets[0]) legacy = recordResponse(legacy, 0, 100);
    legacy = finishTrial(legacy);
  }
  const saved = { version: 1, settings: legacy.settings, seed: legacy.seed, phase: 'summary', stopped: false,
    history: legacy.history.map(result => ({ responses: result.responses, responseTimes: result.responseTimes, elapsedMs: result.elapsedMs })),
    responses: legacy.responses, responseTimes: legacy.responseTimes, clock: null };
  const stored = new Map([[STORAGE_KEY, JSON.stringify(saved)]]);
  for (let reload = 0; reload < 2; reload += 1) {
    const restored = await controller({ stored });
    assert.equal(restored.run('restore()'), true);
    const state = restored.state();
    assert.equal(state.session.generatorVersion, 1);
    assert.deepEqual(state.session.history.map(result => result.series.terms), legacy.history.map(result => result.series.terms));
    assert.equal(state.session.score.accuracy, 100);
    assert.equal(state.session.settings.n, 2);
    assert.equal(state.settings.n, 3);
    restored.run('save()');
  }
});

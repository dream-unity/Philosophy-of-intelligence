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
const STORAGE_KEY = 'poi.numbervision.session.v1';
const SETTINGS = { level: 2, n: 2, trialTime: 1000, countdownMs: 0, numTrials: 10 };

/**
 * Run the actual application controller with its real engine and storage replay.
 * Rendering is replaced with no-ops so these tests can control deadline ordering
 * without depending on layout or wall-clock delays. No lifecycle logic is copied.
 */
async function controller({ stored = new Map(), now = 0 } = {}) {
  const nback = await imports;
  let time = now;
  let nextFrameId = 0;
  const frames = new Map();
  const elements = new Map();
  const world = vm.createContext({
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
    state() { return JSON.parse(run('JSON.stringify({ phase, pausedPhase, stopped, session, clock })')); },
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
  ]) {
    const saved = structuredClone(valid);
    change(saved);
    const stored = new Map([[STORAGE_KEY, JSON.stringify(saved)]]);
    const reloaded = await controller({ stored });
    assert.equal(reloaded.run('restore()'), false);
    assert.equal(reloaded.pendingFrames(), 0);
  }
});

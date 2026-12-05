const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const gamePath = path.join(__dirname, '../cognivision/game.mjs');
const gameSource = fs.readFileSync(gamePath, 'utf8');
const bindingsStart = gameSource.indexOf("for (const button of document.querySelectorAll('[data-move]')) button.addEventListener");
assert.ok(bindingsStart > 0, 'Find the controller before its DOM event bindings');
const controllerSource = gameSource.slice(0, bindingsStart)
  .replace(/^import\s+\{[\s\S]*?\}\s+from\s+['"][^'"]+['"];\s*/gm, '');
const imports = Promise.all([
  import('../cognivision/nback.mjs'),
  import('../cognivision/relational.mjs'),
  import('../cognivision/progression.mjs'),
  import('../cognivision/maze-worlds.mjs'),
]);
const STORAGE_KEY = 'poi.cognivision.session.v5';
const SETTINGS_KEY = 'poi.cognivision.settings.v5';
const SETTINGS = { level: 2, n: 2, trialTime: 1000, countdownMs: 0, numTrials: 10 };

async function controller({ stored = new Map(), now = 0 } = {}) {
  const [nback, relational, progression, worlds] = await imports;
  let time = now;
  let nextFrameId = 0;
  const frames = new Map();
  const elements = new Map();
  const world = vm.createContext({
    ...nback,
    ...relational,
    ...progression,
    ...worlds,
    MazeStage: null,
    MazeSound: null,
    renderWorkedExamples: () => {},
    performance: { now: () => time },
    crypto: { randomUUID: () => 'controller-regression-v5' },
    localStorage: {
      getItem: key => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value),
      removeItem: key => stored.delete(key),
    },
    window: { scrollTo: () => {} },
    document: {
      hidden: false,
      body: { dataset: {}, classList: { toggle: () => {} } },
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: id => {
        if (!elements.has(id)) elements.set(id, { textContent: '', hidden: false, disabled: false });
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
  vm.runInContext(
    `${controllerSource}\nrender = () => {}; renderDock = () => {}; paintClock = () => {}; fillSetup = () => {}; revealBoard = () => {}; renderMaze = () => {}; renderBoardState = () => {};`,
    world,
    { filename: gamePath },
  );
  const run = expression => vm.runInContext(expression, world);
  return {
    stored,
    run,
    at(value) { time = value; },
    start(settings = SETTINGS) { run(`startSession(${JSON.stringify(settings)})`); },
    state() { return JSON.parse(run('JSON.stringify({ phase, pausedPhase, stopped, session, clock, route, playState, settings })')); },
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

test('Stop includes only the presented maze at its exact deadline, including existing responses', async () => {
  const game = await controller();
  game.start();
  game.at(250);
  game.run('respond(0)');
  game.at(1000);
  game.run('stopSession()');
  const state = game.state();
  assert.equal(state.phase, 'summary');
  assert.equal(state.stopped, true);
  assert.equal(state.session.history.length, 1);
  assert.equal(state.session.history[0].elapsedMs, 1000);
  assert.deepEqual(state.session.history[0].responses, [true]);
  assert.deepEqual(state.session.score, { hits: 0, misses: 0, falseAlarms: 1, correctRejections: 0, accuracy: 0 });
  assert.equal(game.pendingFrames(), 0);
  game.run('stopSession()');
  assert.equal(game.state().session.history.length, 1);
});

test('Stop at the exact countdown deadline cancels without presenting or scoring a maze', async () => {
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

test('a response latches immediately once and a late response cannot reach the replacement maze', async () => {
  const game = await controller();
  game.start();
  game.at(120);
  game.run('respond(0)');
  assert.deepEqual(game.state().session.responses, [true]);
  game.at(600);
  game.run('respond(0)');
  assert.deepEqual(game.state().session.responseTimes, [120]);
  game.at(1000);
  game.run('respond(0)');
  const state = game.state();
  assert.equal(state.session.history.length, 1);
  assert.deepEqual(state.session.responses, [false]);
  assert.equal(state.session.trialIndex, 1);
  game.at(1100);
  game.run('respond(0)');
  assert.deepEqual(game.state().session.responseTimes, [100]);
});

test('active and paused v5 saves reload paused with exact remaining time and replayed scores', async () => {
  for (const savePaused of [true, false]) {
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
    assert.equal(saved.version, 5);
    assert.equal(saved.clock.remainingMs, 600);

    const reloaded = await controller({ stored: game.stored, now: 10000 });
    assert.equal(reloaded.run('restore()'), true);
    const restored = reloaded.state();
    assert.equal(restored.phase, 'paused');
    assert.equal(restored.clock.remainingMs, 600);
    assert.deepEqual(restored.session.history, prior.session.history);
    assert.deepEqual(restored.session.responses, [true]);

    reloaded.run('resume()');
    reloaded.frame(10600);
    assert.equal(reloaded.state().session.history.length, 2);
  }
});

test('interactive move and undoRoute step cleanly through live strategic playState', async () => {
  const game = await controller();
  game.start({ level: 1, n: 1, trialTime: 5000, countdownMs: 0, numTrials: 10 });
  const initial = game.state();
  const maze = initial.session.maze;
  const firstStepCell = maze.solution[1];
  const dx = (firstStepCell % maze.size) - (maze.start % maze.size);
  const dy = Math.floor(firstStepCell / maze.size) - Math.floor(maze.start / maze.size);
  const dir = dx === 1 ? 'E' : dx === -1 ? 'W' : dy === 1 ? 'S' : 'N';
  game.at(200);
  assert.equal(game.run(`move('${dir}')`), true);
  assert.equal(game.state().playState.cell, firstStepCell);
  assert.equal(game.state().playState.step, 1);
  game.run('undoRoute()');
  assert.equal(game.state().playState.cell, maze.start);
  assert.equal(game.state().playState.step, 0);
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

test('completed sessions automatically apply 75% promotion, below-35% demotion, and unchanged middle band', async () => {
  const cases = [
    { trials: 12, responses: { nonTargetPresses: 1 }, accuracy: 75, nextN: 3 },
    { trials: 12, responses: {}, accuracy: 100, nextN: 3 },
    { trials: 12, responses: { targetPresses: 1 }, accuracy: 33, nextN: 1 },
    { trials: 12, responses: { targetPresses: 2 }, accuracy: 67, nextN: 2 },
  ];
  for (const example of cases) {
    const game = await controller();
    game.start({ ...SETTINGS, numTrials: example.trials });
    finishWithResponses(game, example.responses);
    const result = game.state();
    assert.equal(result.phase, 'summary');
    assert.equal(result.session.score.accuracy, example.accuracy);
    assert.equal(result.settings.n, example.nextN);
    assert.equal(JSON.parse(game.stored.get(SETTINGS_KEY)).n, example.nextN);
  }
});

test('warm-up trials never ask if a pattern matches, even after reaching the goal', async () => {
  const [nback, relational, progression, worlds] = await imports;
  let time = 0;
  const elements = new Map();
  const makeEl = () => ({
    textContent: '',
    hidden: false,
    disabled: false,
    dataset: {},
    value: 0,
    style: {},
    attrs: new Map(),
    classes: new Set(),
    setAttribute(k, v) { this.attrs.set(k, v); },
    classList: {
      toggle(name, on) { if (on) this.set?.add(name); else this.set?.delete(name); },
    },
    replaceChildren() {},
    append() {},
    querySelector() { return null; },
  });
  const dockButton = makeEl();
  const dockResult = makeEl();
  dockButton.querySelector = () => dockResult;
  const world = vm.createContext({
    ...nback,
    ...relational,
    ...progression,
    ...worlds,
    MazeStage: null,
    MazeSound: null,
    renderWorkedExamples: () => {},
    performance: { now: () => time },
    crypto: { randomUUID: () => 'warmup-ui-check' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    window: { scrollTo: () => {} },
    document: {
      hidden: false,
      body: { dataset: {}, classList: { toggle: () => {} } },
      createElement: () => makeEl(),
      createTextNode: text => ({ textContent: text }),
      querySelector: sel => (sel === '[data-feature="0"]' ? dockButton : null),
      querySelectorAll: () => [],
      getElementById: id => {
        if (!elements.has(id)) elements.set(id, makeEl());
        return elements.get(id);
      },
    },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
  });
  vm.runInContext(
    `${controllerSource}\nfillSetup = () => {}; revealBoard = () => {}; renderMaze = () => {};`,
    world,
    { filename: gamePath },
  );
  const run = expr => vm.runInContext(expr, world);
  run('startSession({ level: 1, n: 1, trialTime: 5000, countdownMs: 0, numTrials: 10 })');
  // Solve warm-up trial 1 directly
  run('playState = { ...playState, cell: session.maze.end }; renderBoardState(); renderDock();');
  assert.equal(elements.get('maze-heading').textContent, 'Goal reached! Remember this pattern.');
  assert.equal(dockButton.disabled, true);
  assert.equal(dockResult.textContent, 'Warm-up');

  // Advance to trial 2 (first 1-back comparison trial)
  time = 5000;
  run('closeTrial();');
  run('playState = { ...playState, cell: session.maze.end }; renderBoardState(); renderDock();');
  assert.equal(elements.get('maze-heading').textContent, 'Goal reached! Does the pattern match?');
  assert.equal(dockButton.disabled, false);
  assert.equal(dockResult.textContent, 'Match');
});

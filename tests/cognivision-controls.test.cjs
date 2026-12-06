const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const htmlPath = path.join(__dirname, '../cognivision/mazevision/index.html');
const gamePath = path.join(__dirname, '../cognivision/game.mjs');

const STORAGE_KEY = 'poi.cognivision.session.v5';
const SETTINGS_KEY = 'poi.cognivision.settings.v5';

function makeElement(id = '', tag = 'div') {
  const listeners = new Map();
  const children = [];
  const attributes = new Map();
  const classSet = new Set();
  const el = {
    id,
    tagName: tag.toUpperCase(),
    textContent: '',
    value: '',
    hidden: false,
    disabled: false,
    open: false,
    checked: false,
    dataset: {},
    style: {},
    children,
    classList: {
      add: (...cls) => cls.forEach(c => classSet.add(c)),
      remove: (...cls) => cls.forEach(c => classSet.delete(c)),
      contains: c => classSet.has(c),
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatch(type, event = {}) {
      const evt = {
        type,
        target: el,
        preventDefault() {},
        stopPropagation() {},
        ...event,
      };
      for (const fn of listeners.get(type) || []) fn(evt);
    },
    click() {
      if (!el.disabled) el.dispatch('click');
    },
    setAttribute(k, v) { attributes.set(k, String(v)); },
    getAttribute(k) { return attributes.get(k) ?? null; },
    removeAttribute(k) { attributes.delete(k); },
    replaceChildren(...nodes) { children.splice(0, children.length, ...nodes); },
    append(...nodes) { children.push(...nodes); },
    showModal() { el.open = true; },
    close() { el.open = false; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 480 }),
    getContext: () => null,
  };
  return el;
}

async function bootGame({ initialStorage = {}, search = '' } = {}) {
  const nback = await import('../cognivision/nback.mjs');
  const relational = await import('../cognivision/relational.mjs');
  const progression = await import('../cognivision/progression.mjs');
  const examples = await import('../cognivision/examples.mjs');
  const worlds = await import('../cognivision/maze-worlds.mjs');

  const html = fs.readFileSync(htmlPath, 'utf8');
  const idMatches = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const elements = new Map();
  for (const id of idMatches) {
    elements.set(id, makeElement(id));
  }
  // Defaults from setup controls
  elements.get('setup-level').value = '1';
  elements.get('setup-n').value = '1';
  elements.get('setup-morph').value = 'living';
  elements.get('setup-trial-time').value = '20';
  elements.get('setup-countdown').value = '0';
  elements.get('setup-trials').value = '10';
  elements.get('setup-feedback').value = 'show';
  elements.get('setup-key').value = 'A';

  const moveButtons = ['N', 'W', 'S', 'E'].map(dir => {
    const b = makeElement(`move-${dir}`, 'button');
    b.dataset.move = dir;
    return b;
  });

  const docListeners = new Map();
  const document = {
    readyState: 'complete',
    hidden: false,
    getElementById: id => elements.get(id) || null,
    querySelectorAll: selector => (selector === '[data-move]' ? moveButtons : []),
    createElement: tag => makeElement('', tag),
    createTextNode: text => ({ textContent: text }),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    dispatch(type, event = {}) {
      const evt = { type, target: { tagName: 'BODY' }, preventDefault() {}, ...event };
      for (const fn of docListeners.get(type) || []) fn(evt);
    },
  };

  let now = 1000;
  let rafId = 0;
  const rafQueue = new Map();
  const stored = new Map(Object.entries(initialStorage));
  const localStorage = {
    getItem: k => (stored.has(k) ? stored.get(k) : null),
    setItem: (k, v) => stored.set(k, String(v)),
    removeItem: k => stored.delete(k),
  };

  class StubStage {
    setState(s) { this.lastState = s; }
    triggerEvent() {}
    resize() {}
    start() {}
    screenToCell() { return null; }
  }

  class StubSound {
    setEnabled() {}
    play() {}
  }

  // Strip ES module imports and run inside an isolated VM harness
  const raw = fs.readFileSync(gamePath, 'utf8');
  const stripped = raw
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];\s*/gm, '')
    .concat('\n;globalThis.__expose = () => ({ settings, session, phase, playState, route, actionLog });');

  const sandbox = {
    document,
    localStorage,
    window: {
      location: { search },
      addEventListener() {},
      matchMedia: () => ({ matches: false }),
    },
    performance: { now: () => now },
    requestAnimationFrame: fn => {
      rafId += 1;
      rafQueue.set(rafId, fn);
      return rafId;
    },
    cancelAnimationFrame: id => rafQueue.delete(id),
    URLSearchParams,
    Math, Number, String, Boolean, Array, Object, Set, Map, JSON, Date,
    ...nback,
    ...relational,
    ...progression,
    ...examples,
    MazeStage: StubStage,
    MazeSound: StubSound,
    MANIFOLDS: worlds.MANIFOLDS,
    getWorld: worlds.getWorld,
    console,
  };
  sandbox.globalThis = sandbox;

  vm.runInNewContext(stripped, sandbox, { filename: 'game.mjs' });

  // Configure fast zero-countdown 10-trial setup defaults when starting fresh
  if (!initialStorage[STORAGE_KEY] && !initialStorage[SETTINGS_KEY]) {
    elements.get('setup-countdown').value = '0';
    elements.get('setup-countdown').dispatch('change');
    elements.get('setup-trials').value = '10';
    elements.get('setup-trials').dispatch('change');
  }

  const advanceTime = ms => {
    now += ms;
    const pending = [...rafQueue.entries()];
    rafQueue.clear();
    for (const [, fn] of pending) fn(now);
  };

  return {
    elements,
    document,
    stored,
    advanceTime,
    state: () => sandbox.__expose(),
    relational,
  };
}

const DIR_KEYS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];

test('warm-up Trial 1 NEVER asks "Does the pattern match?", disables Pattern button, and shows warm-up completion feedback on Trial 2', async () => {
  const game = await bootGame();
  game.elements.get('start-session').click();

  assert.equal(game.state().phase, 'playing');
  assert.equal(game.state().session.trialIndex, 0);

  // Solve Trial 1 completely via the optimal actions
  const maze = game.state().session.maze;
  const solved = game.relational.solveMazeStrategy(maze);
  assert.ok(solved && solved.dirs.length > 0);
  for (const dir of solved.dirs) {
    game.document.dispatch('keydown', { key: dir === -1 ? 'w' : DIR_KEYS[dir] });
  }

  // After reaching the goal on Trial 1 (warm-up):
  const heading = game.elements.get('maze-heading').textContent;
  assert.equal(heading, 'Goal reached! Remember this pattern.');
  assert.equal(heading.toLowerCase().includes('does the pattern match'), false);

  const matchBtn = game.elements.get('match-button');
  assert.equal(matchBtn.disabled, true, 'Pattern match button must be disabled during warm-up');
  assert.equal(game.elements.get('match-result').textContent, 'Warm-up');

  // Pressing A or Space during warm-up must be ignored
  game.document.dispatch('keydown', { key: 'a' });
  game.document.dispatch('keydown', { key: ' ' });
  assert.equal(game.state().session.responses[0], false, 'Warm-up must ignore pattern match keys');

  // Advance timer to Trial 2
  game.advanceTime(20500);
  assert.equal(game.state().session.trialIndex, 1);

  // Accuracy must still be "—" (no scored trial finished yet!)
  assert.equal(game.elements.get('metric-accuracy').textContent, '—');
  // Last feedback must say Warm-up complete, NOT Correct rejection
  assert.equal(game.elements.get('last-trial-feedback').textContent, 'Maze 1: Warm-up complete.');
  // Pattern button unlocks on Trial 2
  assert.equal(game.elements.get('match-button').disabled, false);
  assert.equal(game.elements.get('match-result').textContent, 'Match');
});

test('in-progress maze steps persist via actionLog and restore cleanly after reload', async () => {
  const game1 = await bootGame();
  game1.elements.get('start-session').click();

  const solved = game1.relational.solveMazeStrategy(game1.state().session.maze);
  const firstDir = solved.dirs[0];
  const expectedAction = firstDir === -1 ? 'WARP' : game1.relational.DIRS[firstDir];
  game1.document.dispatch('keydown', { key: firstDir === -1 ? 'w' : DIR_KEYS[firstDir] });

  assert.equal(game1.state().actionLog.length, 1);
  assert.equal(game1.elements.get('hud-steps').textContent, 'Steps: 1');

  const snapshot = Object.fromEntries(game1.stored.entries());
  const parsed = JSON.parse(snapshot[STORAGE_KEY]);
  assert.deepEqual(parsed.actionLog, [expectedAction]);

  // Reload into a fresh controller instance with the saved storage
  const game2 = await bootGame({ initialStorage: snapshot });
  assert.equal(game2.state().phase, 'paused');
  assert.deepEqual([...game2.state().actionLog], [expectedAction]);
  assert.equal(game2.elements.get('hud-steps').textContent, 'Steps: 1');
});

test('countdown cancel returns cleanly to ready and Stop ends early without changing n-back', async () => {
  const game = await bootGame();
  game.elements.get('setup-countdown').value = '3';
  game.elements.get('setup-countdown').dispatch('change');
  game.elements.get('start-session').click();
  assert.equal(game.state().phase, 'countdown');

  game.elements.get('countdown-cancel').click();
  assert.equal(game.state().phase, 'ready');
  assert.equal(game.state().session, null);

  // Start without countdown, then Stop during playing
  game.elements.get('setup-countdown').value = '0';
  game.elements.get('setup-countdown').dispatch('change');
  game.elements.get('start-session').click();
  assert.equal(game.state().phase, 'playing');

  game.elements.get('stop-session').click();
  assert.equal(game.state().phase, 'summary');
  assert.equal(game.elements.get('summary-heading').textContent, 'Session ended early');
});

test('automatic n-back progression updates saved settings after completing a full 10-trial session', async () => {
  const game = await bootGame();
  game.elements.get('setup-trials').value = '10';
  game.elements.get('setup-trials').dispatch('change');
  game.elements.get('start-session').click();

  for (let i = 0; i < 10; i += 1) {
    const s = game.state().session;
    if (i >= 1 && s.targets[0]) {
      game.elements.get('match-button').click();
    }
    game.advanceTime(20500);
  }

  assert.equal(game.state().phase, 'summary');
  assert.equal(game.state().session.score.accuracy, 100);
  const savedSettings = JSON.parse(game.stored.get(SETTINGS_KEY));
  assert.equal(savedSettings.n, 2, '100% full session promotes 1-back to 2-back automatically');
});

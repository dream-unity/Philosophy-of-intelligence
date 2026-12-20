'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { STAGES } = require('../src/shape-practice.js');
const archiveKey = 'form.progress.v1';

const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const html = read('index.html');
const appSource = read('src/app.js');

// Run the whole app adapter with the real shape and geometry modules.
// The training controller is a contract double: its exercises are covered
// separately, while these tests check mounting, routing and record isolation.
function harness({ hash = '#journey', archive = null, missingModule = null } = {}) {
  const elements = new Map(), events = new Map(), documentEvents = new Map();
  const calls = { mounts: [], stages: [], pauses: 0, drafts: false, reads: [], writes: [], scrolls: [], focuses: [] };
  const records = new Map([['unrelated-record', 'keep me']]);
  if (archive !== null) records.set(archiveKey, archive);
  const voidTags = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);

  function matches(node, selector) {
    if (selector.includes(',')) return selector.split(',').some(part => matches(node, part));
    const parts = selector.trim().split(/\s+/);
    const leaf = parts.pop();
    const attributes = [...leaf.matchAll(/\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]/g)];
    for (const [, name, value] of attributes) {
      if (!(name in node.attrs) || value !== undefined && node.attrs[name] !== value) return false;
    }
    const plain = leaf.replace(/\[[^\]]+\]/g, '');
    const id = plain.match(/#([\w-]+)/)?.[1];
    if (id && node.id !== id) return false;
    for (const [, name] of plain.matchAll(/\.([\w-]+)/g)) if (!node.classList.contains(name)) return false;
    const tag = plain.match(/^[a-z][\w-]*/i)?.[0];
    if (tag && node.tagName !== tag.toLowerCase()) return false;
    if (parts.length) {
      let parent = node.parentElement;
      while (parent && !matches(parent, parts.join(' '))) parent = parent.parentElement;
      if (!parent) return false;
    }
    return true;
  }
  function descendants(node) { return node.children.flatMap(child => [child, ...descendants(child)]); }
  function makeElement(tagName, attrs = {}) {
    const classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
    const listeners = new Map();
    let inner = '';
    const element = {
      id: attrs.id, tagName, attrs, children: [], parentElement: null,
      hidden: 'hidden' in attrs, open: 'open' in attrs, textContent: '',
      dataset: Object.fromEntries(Object.entries(attrs).filter(([key]) => key.startsWith('data-')).map(([key,value]) => [key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()),value])),
      classList: {
        toggle(name, enabled = !classes.has(name)) { if (enabled) classes.add(name); else classes.delete(name); return enabled; },
        contains(name) { return classes.has(name); },
        add(...names) { names.forEach(name => classes.add(name)); },
        remove(...names) { names.forEach(name => classes.delete(name)); }
      },
      addEventListener(type, handler) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(handler); },
      dispatch(type, event = {}) { if (!event.target) event.target=this; for (const handler of listeners.get(type) || []) handler(event); },
      setAttribute(name, value) { attrs[name] = String(value); },
      getAttribute(name) { return attrs[name] ?? null; },
      removeAttribute(name) { delete attrs[name]; },
      focus() { document.activeElement = this; calls.focuses.push(this); },
      scrollIntoView(options) { calls.scrolls.push({ element:this, options }); },
      querySelectorAll(selector) { return descendants(this).filter(node => matches(node, selector)); },
      querySelector(selector) { return this.querySelectorAll(selector)[0] || null; },
      closest(selector) { let node = this; while (node && !matches(node, selector)) node = node.parentElement; return node; },
      get innerHTML() { return inner; },
      set innerHTML(value) { inner = value; this.children = []; register(value, this); }
    };
    if (element.id) elements.set(element.id, element);
    return element;
  }
  function register(markup, host) {
    const stack = [host];
    for (const match of markup.matchAll(/<(\/?)([a-z][\w:-]*)\b([^>]*)>/gi)) {
      const tag = match[2].toLowerCase();
      if (match[1]) {
        const index = stack.findLastIndex(node => node.tagName === tag);
        if (index > 0) stack.length = index;
        continue;
      }
      const attrs = Object.fromEntries([...match[3].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(value => [value[1], value[2] ?? '']));
      const element = makeElement(tag, attrs), parent = stack.at(-1);
      element.parentElement = parent; parent.children.push(element);
      if (!voidTags.has(tag) && !/\/\s*$/.test(match[3])) stack.push(element);
    }
  }
  const documentRoot = makeElement('document');
  register(html, documentRoot);
  const body = descendants(documentRoot).find(node => node.tagName === 'body');
  const document = {
    body, hidden: false, activeElement: null,
    getElementById: id => elements.get(id) || null,
    querySelectorAll: selector => documentRoot.querySelectorAll(selector),
    querySelector: selector => documentRoot.querySelector(selector),
    addEventListener(type, handler) { documentEvents.set(type, handler); }
  };
  const location = { hash };
  function renderController() {
    elements.get('training-root').innerHTML = '<a class="back-link" href="#stage-path">Back to levels</a><select data-shape="" aria-label="Choose a shape"></select>';
  }
  let currentMode = hash.split('/')[2] || '';
  const controller = {
    level: 'beginner',
    routeMode() { return currentMode; },
    showRoute(mode) { currentMode = mode; },
    setStage(id, mode, level) { this.level = level; if (mode !== undefined) currentMode = mode; calls.stages.push(id); renderController(); },
    pause() { calls.pauses++; },
    hasDraft() { return calls.drafts; },
    destroy() { throw new Error('Selecting shapes must preserve the shared controller and its drafts'); }
  };
  const context = vm.createContext({
    document, location, console, Blob, URL, performance,
    setTimeout() { return 1; }, clearTimeout() {},
    requestAnimationFrame(callback) { callback(); return 1; },
    localStorage: {
      getItem(key) { calls.reads.push(key); return records.get(key) ?? null; },
      setItem(key, value) { calls.writes.push({ key, value }); records.set(key, value); },
      removeItem(key) { calls.writes.push({ key }); records.delete(key); },
      clear() { calls.writes.push({ clear:true }); records.clear(); }
    },
    matchMedia: () => ({ matches: false }), scrollTo(options) { calls.scrolls.push({ options }); },
    addEventListener(type, handler) { events.set(type, handler); },
    history: { replaceState(state, title, nextHash) { location.hash = nextHash; } },
    FormTraining: { mount(options) { controller.level=options.level; currentMode=options.initialExercise; calls.mounts.push(options); renderController(); return controller; } },
    FormLab: { mount() { throw new Error('The retired laboratory must not mount'); } },
    FormBreath: { BreathGuide: class { constructor() { throw new Error('The app must not create a second breath clock'); } } }
  });
  context.window = context;
  for (const name of ['relational-models', 'shape-practice', 'geometry']) {
    vm.runInContext(read('src/' + name + '.js'), context, { filename: name + '.js' });
  }
  if (missingModule) context[missingModule] = undefined;
  vm.runInContext(appSource, context, { filename: 'app.js' });
  return {
    calls, document, elements, records, location, controller,
    navigate(nextHash) { location.hash = nextHash; events.get('hashchange')(); },
    click(element) {
      const event = { target: element, button:0, preventDefault() { this.defaultPrevented = true; } };
      let node = element;
      while (node) { node.dispatch('click', event); node = node.parentElement; }
      documentEvents.get('click')?.(event);
      const href = element.closest('a[href]')?.getAttribute('href');
      if (!event.defaultPrevented && href?.startsWith('#') && location.hash !== href) {
        location.hash = href; events.get('hashchange')();
      }
    },
    fire(type, event = {}) { events.get(type)?.(event); },
    visibility(hidden) { document.hidden = hidden; documentEvents.get('visibilitychange')(); }
  };
}

// The retired archive is opaque. Its schema and parser are not dependencies.
const earlierArchive = '{  "journal": [ { "source": "private original" } ]  }';
function untouchedArchive(app, original = earlierArchive) {
  assert.equal(app.calls.reads.includes(archiveKey), false);
  assert.equal(app.calls.writes.some(change => change.key === archiveKey || change.clear), false);
  assert.equal(app.records.get(archiveKey), original);
  assert.equal(app.records.get('unrelated-record'), 'keep me');
}

test('the initial page offers three level choices and keeps tasks and shapes hidden', () => {
  for (const hash of ['', '#journey']) {
    const app = harness({ hash });
    assert.equal(app.document.body.dataset.view, 'journey');
    assert.equal(app.elements.get('view-journey').hidden, false);
    assert.equal(app.elements.get('view-practice').hidden, true);
    assert.equal(app.calls.mounts.length, 0, 'no practice clock or settings are mounted before choosing a level');
    assert.equal(app.document.querySelectorAll('#stage-path [data-stage]').length, 0);
    assert.deepEqual(app.document.querySelectorAll('#stage-path a').map(a=>a.dataset.level),['beginner','intermediate','advanced']);
  }
});

test('a missing app module exposes its warning without mounting or revealing practice', () => {
  for (const missingModule of ['FormShapePractice','FormGeometry']) {
    const app = harness({ missingModule });
    assert.equal(app.elements.get('module-warning').hidden, false);
    assert.match(app.elements.get('module-warning').textContent, /module could not load/);
    assert.equal(app.elements.get('view-journey').hidden, false);
    assert.equal(app.elements.get('view-practice').hidden, true);
    assert.equal(app.calls.mounts.length, 0);
  }
});

test('old theory and archive bookmarks land on the chooser without reading earlier records', () => {
  for (const hash of ['#philosophy', '#palace']) {
    const app = harness({ hash, archive:earlierArchive });
    assert.equal(app.elements.get('view-journey').hidden, false);
    assert.equal(app.elements.get('view-practice').hidden, true);
    assert.equal(app.elements.get('module-warning').hidden, true);
    assert.equal(app.calls.mounts.length, 0);
    assert.deepEqual(app.document.querySelectorAll('#stage-path a').map(a=>a.dataset.level),['beginner','intermediate','advanced']);
    untouchedArchive(app);
  }
});

test('all fourteen legacy selections hide the level chooser and share one training controller', () => {
  const app = harness({ archive: earlierArchive });
  const feature = app.elements.get('homepage-feature');
  assert.ok(feature);
  for (const stage of STAGES) {
    app.navigate('#practice/' + stage.id);
    assert.equal(app.document.body.dataset.view, 'journey');
    assert.equal(app.elements.get('view-practice').hidden, false);
    assert.equal(app.elements.get('view-journey').hidden, true, 'the chooser leaves the screen until the visitor returns');
    assert.equal(app.elements.get('homepage-feature'), feature, 'selection does not replace the homepage feature');
    assert.equal(app.controller.level,'beginner');
  }
  assert.equal(app.calls.mounts.length, 1);
  assert.equal(app.calls.mounts[0].root, app.elements.get('training-root'));
  assert.deepEqual([app.calls.mounts[0].stageId, ...app.calls.stages], STAGES.map(stage => stage.id));
  app.navigate('#philosophy');
  app.navigate('#palace');
  app.navigate('#journey');
  app.fire('pagehide');
  app.fire('beforeunload', { preventDefault() {} });
  untouchedArchive(app);
  assert.deepEqual(app.calls.writes, [], 'navigation must not migrate or rewrite the legacy archive');
});

test('shape selection keeps the active level and task and focuses the replacement selector', () => {
  const app = harness({ hash: '#practice/advanced/wave/circle' });
  assert.equal(app.elements.get('view-journey').hidden, true);
  assert.equal(app.elements.get('view-practice').hidden, false);
  app.calls.mounts[0].onStageChange('cube','wave');
  assert.equal(app.location.hash, '#practice/advanced/wave/cube');
  assert.deepEqual(app.calls.stages, ['cube']);
  assert.equal(app.document.activeElement, app.elements.get('training-root').querySelector('[data-shape]'));
  app.navigate('#philosophy');
  app.navigate('#studio');
  assert.equal(app.location.hash, '#practice/advanced/wave/cube');
  assert.equal(app.calls.mounts.length, 1);
  assert.deepEqual(app.calls.stages, ['cube'], 'returning to the same stage preserves its mounted state');
});

test('the three home choices each open Signal at Circle and keep subsequent exercises within the chosen level', () => {
  for (const level of ['beginner','intermediate','advanced']) {
    const app=harness();
    app.click(app.document.querySelector('#stage-path [data-level="'+level+'"]'));
    const controller=app.calls.mounts[0];
    assert.equal(controller.level, level);
    assert.equal(controller.stageId, 'circle');
    assert.equal(controller.initialExercise, '');
    assert.equal(app.elements.get('view-journey').hidden,true);
    assert.equal(app.elements.get('view-practice').hidden,false);
    for(const mode of ['','wave','frequency','heart','transmutation','oscillatory','open']){
      controller.onExerciseChange(mode);
      assert.ok(app.location.hash.startsWith('#practice/'+level+'/'+(mode||'signal')+'/'));
      for (const stage of STAGES) {
        controller.onStageChange(stage.id,mode);
        assert.equal(app.location.hash,'#practice/'+level+'/'+(mode||'signal')+'/'+stage.id);
        assert.equal(app.controller.level,level);
        assert.equal(app.controller.routeMode(),mode);
      }
    }
    assert.equal(app.calls.mounts.length,1);
  }
});

test('a beginner Wave session can return home and enter advanced Signal even at the same shape', () => {
  const app=harness({hash:'#practice/beginner/wave/circle'});
  assert.equal(app.controller.routeMode(),'wave');
  const link=app.elements.get('training-root').querySelector('.back-link');
  app.click(link);
  assert.equal(app.location.hash,'#stage-path');
  assert.equal(app.elements.get('view-journey').hidden,false);
  assert.equal(app.elements.get('view-practice').hidden,true);
  assert.equal(app.elements.has('practice-resources'),false);
  assert.ok(app.calls.pauses>0);
  assert.equal(app.document.activeElement,app.elements.get('stage-path'));
  app.click(app.document.querySelector('[data-level="advanced"]'));
  assert.equal(app.controller.level,'advanced');
  assert.equal(app.controller.routeMode(),'');
  assert.deepEqual(app.calls.stages,['circle']);
  assert.equal(app.calls.mounts.length,1);
});

test('old shape-first bookmarks select their original module at Beginner',()=>{
  for(const mode of ['wave','transmutation','oscillatory','open']){
    const app=harness({hash:'#practice/triangle/'+mode});
    assert.equal(app.controller.level,'beginner');
    assert.equal(app.controller.routeMode(),mode);
    assert.equal(app.calls.mounts[0].stageId,'triangle');
    app.calls.mounts[0].onStageChange('sphere',mode);
    assert.equal(app.location.hash,'#practice/beginner/'+mode+'/sphere');
  }
});

test('retired links pause active practice and return to the chooser without discarding the session', () => {
  for (const hash of ['#philosophy', '#palace']) {
    const app = harness({ hash:'#practice/advanced/wave/sphere', archive:earlierArchive });
    const feature = app.elements.get('homepage-feature');
    assert.ok(feature);
    const pauses = app.calls.pauses;
    app.navigate(hash);
    assert.equal(app.elements.get('view-journey').hidden, false);
    assert.equal(app.elements.get('view-practice').hidden, true);
    assert.equal(app.document.body.classList.contains('resource-link'),false);
    assert.ok(app.calls.pauses > pauses);
    assert.equal(app.elements.get('homepage-feature'), feature);
    app.navigate('#practice/advanced/wave/sphere');
    assert.equal(app.elements.get('view-practice').hidden, false);
    assert.equal(app.controller.level,'advanced');
    assert.equal(app.controller.routeMode(),'wave');
    assert.equal(app.calls.mounts.length, 1);
    assert.deepEqual(app.calls.stages, []);
    untouchedArchive(app);
  }
});

test('returning to the level chooser and hiding the page pause practice while preserving its draft guard', () => {
  const app = harness({ hash: '#practice/circle', archive: earlierArchive });
  app.navigate('#practice/triangle');
  const afterSelection = app.calls.pauses;
  app.navigate('#journey');
  assert.ok(app.calls.pauses > afterSelection, 'return to the shape list pauses active practice');
  const afterReturn = app.calls.pauses;
  app.visibility(false);
  assert.equal(app.calls.pauses, afterReturn);
  app.visibility(true);
  app.fire('pagehide');
  assert.equal(app.calls.pauses, afterReturn + 2);
  let prevented = 0;
  const event = { preventDefault() { prevented++; } };
  app.fire('beforeunload', event);
  assert.equal(prevented, 0);
  app.calls.drafts = true;
  app.fire('beforeunload', event);
  assert.equal(prevented, 1);
  assert.equal(event.returnValue, '');
  assert.deepEqual(app.calls.writes, []);
});

test('corrupt earlier records and legacy storage events have no effect on training', () => {
  const archive = '{"journal":[{"source":"preserve exactly"}], unfinished';
  const app = harness({ archive });
  app.navigate('#practice/hexagon');
  assert.equal(app.calls.mounts[0].stageId, 'hexagon');
  app.fire('storage',{key:archiveKey});
  app.fire('storage',{key:null});
  assert.equal(app.elements.get('module-warning').hidden, true);
  app.navigate('#palace');
  assert.equal(app.elements.get('view-journey').hidden, false);
  untouchedArchive(app,archive);
});

test('shared training loads without the retired resource pages, archive controls or storage module', () => {
  assert.doesNotMatch(appSource, /FormProgress|form\.progress\.v1/);
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  assert.ok(ids.has('training-root'));
  for (const id of ['practice-resources', 'archive-panel', 'philosophy-panel', 'philosophy-sphere',
    'palace-entries', 'palace-rooms', 'storage-warning', 'download-recovery', 'detail-dialog', 'confirm-dialog',
    'view-studio', 'studio-form', 'lesson-panel', 'mission-panel', 'session-result', 'practice-help', 'model-lab', 'open-pace', 'pace-dialog']) {
    assert.equal(ids.has(id), false, id + ' is retired');
  }
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(match => match[1].split('?')[0]);
  const trainingIndex = scripts.indexOf('src/training.js');
  assert.ok(trainingIndex >= 0);
  for (const dependency of ['src/relational-models.js', 'src/model-view.js', 'src/shape-practice.js', 'src/exercises.js', 'src/training-store.js']) {
    assert.ok(scripts.indexOf(dependency) >= 0 && scripts.indexOf(dependency) < trainingIndex, dependency + ' loads before shared training');
  }
  assert.ok(trainingIndex < scripts.indexOf('src/app.js'));
  for (const retired of ['src/lab.js','src/curriculum.js','src/session.js','src/progress.js']) assert.equal(scripts.includes(retired), false);
});

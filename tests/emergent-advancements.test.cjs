'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');

const Engine = require('../emergent-mathematics/engine.js');
const Curriculum = require('../emergent-mathematics/curriculum.js');
const Content = require('../emergent-mathematics/content.js');
require('../emergent-mathematics/content-pure.js');
require('../emergent-mathematics/content-applied.js');
require('../emergent-mathematics/content-further.js');

const CORE_20 = [
  'quadratic', 'intersections', 'functions', 'radians', 'trigonometry',
  'arithmetic', 'geometric', 'rates', 'integration', 'exponential',
  'iteration', 'vectors', 'differential', 'complex', 'forces',
  'momentum', 'energy', 'probability', 'binomial', 'normal'
];

test('diagnoseNumericError detects classic mathematical misconceptions without leaking answers', () => {
  const signCue = Engine.diagnoseNumericError(-14.5, 14.5, { label: 'Displacement', unit: 'm', precision: 2 });
  assert.match(signCue, /sign/i);
  assert.ok(!signCue.includes('14.5'), 'Must never leak expected value');

  const compCue = Engine.diagnoseNumericError(0.73, 0.27, { label: 'Tail probability', unit: '', precision: 3 });
  assert.match(compCue, /complement/i);
  assert.ok(!compCue.includes('0.27'));

  const radExpected = Math.PI / 3;
  const degCue = Engine.diagnoseNumericError(60, radExpected, { label: 'Angle', unit: 'rad', precision: 3 });
  assert.match(degCue, /degrees\/radians/i);

  const factorCue = Engine.diagnoseNumericError(24, 12, { label: 'Area', unit: 'm²', precision: 2 });
  assert.match(factorCue, /factor of 2/i);
  assert.ok(!factorCue.includes('12'));

  const nearCue = Engine.diagnoseNumericError(10.08, 10.0, { label: 'Value', unit: '', precision: 2 });
  assert.match(nearCue, /close|rounding/i);
  assert.ok(!nearCue.includes('10.0'));

  // Integrated into checkAnswers
  const problem = { answers: [{ label: 'Height', value: 18.4, precision: 2, unit: 'm' }] };
  const check = Engine.checkAnswers(problem, ['-18.4']);
  assert.equal(check.ok, false);
  assert.match(check.results[0].message, /sign/i);
  assert.ok(!check.results[0].message.includes('18.4'));
});

test('buildDependencyGraph produces valid topological layers and consistent directed edges for all 20 core families', () => {
  for (const id of CORE_20) {
    const problem = Content.generate(id, 2, 17);
    const graph = Engine.buildDependencyGraph(problem);
    assert.equal(graph.nodes.length, problem.steps.length, `${id} node count matches steps`);
    const nodeById = new Map(graph.nodes.map(n => [n.id, n]));
    for (const edge of graph.edges) {
      const from = nodeById.get(edge.from);
      const to = nodeById.get(edge.to);
      assert.ok(from && to, `${id} edge endpoints exist`);
      assert.ok(from.layer < to.layer, `${id} edge ${edge.from}->${edge.to} strictly increases layer`);
      assert.ok(from.dependents.includes(edge.to), `${id} parent records dependent`);
      assert.ok(to.requires.includes(edge.from), `${id} child records prerequisite`);
    }
    const flattened = graph.layers.flat();
    assert.equal(flattened.length, problem.steps.length, `${id} layers partition all nodes`);
  }
});

test('all 20 core families provide mathematically valid, finite interactive variation labs', () => {
  for (const id of CORE_20) {
    for (const level of [1, 2, 3]) {
      const problem = Content.generate(id, level, 29 + level);
      const v = problem.variation;
      assert.ok(v, `${id} (level ${level}) defines a variation lab`);
      assert.ok(typeof v.title === 'string' && v.title.length > 4);
      assert.ok(typeof v.prompt === 'string' && v.prompt.length > 10);
      const p = v.parameter;
      assert.ok(p && Number.isFinite(p.min) && Number.isFinite(p.max) && p.min < p.max, `${id} parameter bounds valid`);
      assert.ok(Number.isFinite(p.step) && p.step > 0, `${id} step positive`);
      assert.ok(p.base >= p.min - 1e-9 && p.base <= p.max + 1e-9, `${id} base within slider bounds`);
      assert.ok(p.test >= p.min - 1e-9 && p.test <= p.max + 1e-9, `${id} test within slider bounds`);
      assert.ok(Array.isArray(v.predictionOptions) && v.predictionOptions.length >= 2, `${id} has prediction options`);
      assert.ok(v.predictionOptions.some(o => o.id === v.correctPrediction), `${id} correctPrediction matches option`);

      for (const sampleVal of [p.base, p.test, p.min, p.max]) {
        const evalRes = v.evaluate(sampleVal);
        assert.ok(evalRes && Array.isArray(evalRes.metrics) && evalRes.metrics.length >= 1, `${id} evaluate returns metrics`);
        const explanation = v.explain(sampleVal);
        assert.ok(typeof explanation === 'string' && explanation.length > 15, `${id} explain returns prose`);
        if (Array.isArray(evalRes.curves)) {
          const midX = (problem.scene.xMin + problem.scene.xMax) / 2;
          for (const c of evalRes.curves) {
            assert.equal(typeof c.fn, 'function');
            const y = c.fn(midX);
            assert.ok(typeof y === 'number', `${id} perturbed curve returns number`);
          }
        }
      }
    }
  }
});

test('buildFallbackVariation synthesises valid interactive labs for non-core pack scenarios', () => {
  const packTopic = Content.TOPICS.find(t => !CORE_20.includes(t.id) && t.course === 'mathematics');
  assert.ok(packTopic, 'Found a non-core mathematics pack topic');
  const problem = Content.generate(packTopic.id, 2, 11, packTopic.variants[0]);
  const fallback = Engine.buildFallbackVariation(problem);
  assert.ok(fallback, 'Fallback variation generated for pack scenario');
  const res = fallback.evaluate(fallback.parameter.test);
  assert.ok(Array.isArray(res.curves) && res.curves.length >= 1);
  assert.ok(Array.isArray(res.metrics) && res.metrics.length >= 1);
  assert.ok(fallback.explain(fallback.parameter.test).length > 20);
});

test('spaced delayed-review scheduler expands intervals across separate days and resets on struggle', () => {
  const meta = { id: 'quadratic', label: 'Quadratic maxima', section: '9709-1.1', course: 'mathematics' };

  // Day 1 clean -> due in 1 day (2026-10-02)
  const stats1 = { records: [{ variant: 'original', mode: 'solve', outcome: 'clean', day: '2026-10-01', date: '2026-10-01T10:00:00Z' }] };
  const s1SameDay = Curriculum.reviewStatusFor(meta, stats1, '2026-10-01');
  assert.equal(s1SameDay.due, false);
  assert.equal(s1SameDay.intervalDays, 1);
  const s1NextDay = Curriculum.reviewStatusFor(meta, stats1, '2026-10-02');
  assert.equal(s1NextDay.due, true);
  assert.equal(s1NextDay.daysOverdue, 0);

  // Separate-day clean practices expand: 1 -> 3 -> 7 days
  const stats3Days = {
    records: [
      { variant: 'original', mode: 'solve', outcome: 'clean', day: '2026-10-01' },
      { variant: 'original', mode: 'solve', outcome: 'clean', day: '2026-10-02' },
      { variant: 'original', mode: 'solve', outcome: 'clean', day: '2026-10-05' }
    ]
  };
  const s3 = Curriculum.reviewStatusFor(meta, stats3Days, '2026-10-10');
  assert.equal(s3.intervalDays, 7);
  assert.equal(s3.dueDay, '2026-10-12');
  assert.equal(s3.due, false);
  assert.equal(Curriculum.reviewStatusFor(meta, stats3Days, '2026-10-12').due, true);

  // Struggle (revisit/assisted/reviewed) resets interval to 1 day and flags needsRevisit
  const statsStruggled = {
    records: [
      ...stats3Days.records,
      { variant: 'original', mode: 'solve', outcome: 'reviewed', day: '2026-10-12' }
    ]
  };
  const sReset = Curriculum.reviewStatusFor(meta, statsStruggled, '2026-10-13');
  assert.equal(sReset.intervalDays, 1);
  assert.equal(sReset.needsRevisit, true);
  assert.equal(sReset.due, true);
});

test('notebook sanitisation and Markdown portfolio export preserve reflections cleanly', () => {
  const entry = Curriculum.safeNotebookEntry({
    id: 'nb-quadratic-42',
    topicId: 'quadratic',
    sectionId: '9709-1.1',
    course: 'mathematics',
    title: 'Arc of a launch',
    question: 'Find the maximum height.',
    givens: ['h(t) = 2 + 20t - 5t^2'],
    working: 'dh/dt = 20 - 10t = 0 => t = 2s, h(2) = 22m',
    reflection: 'Doubling u quadrupled the height gain above h0.',
    insight: 'Completing the square exposes the vertex directly.',
    mode: 'solve',
    outcome: 'clean',
    date: '2026-10-15T12:00:00Z'
  });
  assert.ok(entry);
  assert.equal(entry.day, '2026-10-15');
  const md = Curriculum.formatNotebookMarkdown([entry]);
  assert.match(md, /# Emergent Mathematics/);
  assert.match(md, /Arc of a launch/);
  assert.match(md, /Doubling u quadrupled/);
  assert.match(md, /dh\/dt = 20 - 10t/);
});

test('EMScene dual-trace comparison renders gold overlay without breaking clip-rect contract', () => {
  const drawn = { arcs: [], rectangles: [], strokes: [], text: [] };
  const state = { lineWidth: 1, globalAlpha: 1, strokeStyle: '', dash: [] };
  const stack = [];
  const methods = {
    clearRect() { for (const items of Object.values(drawn)) items.length = 0; },
    save() { stack.push({ ...state, dash: state.dash.slice() }); },
    restore() { Object.assign(state, stack.pop()); },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() { drawn.strokes.push({ ...state }); },
    arc(x, y, radius) { drawn.arcs.push({ x, y, radius }); },
    rect(x, y, w, h) { drawn.rectangles.push({ x, y, w, h }); },
    setLineDash(dash) { state.dash = dash.slice(); },
    fillText(value, x, y) { drawn.text.push({ value, x, y }); },
    measureText(value) { return { width: String(value).length * 7 }; }
  };
  const ctx = new Proxy(state, {
    get(target, key) { return methods[key] || (key in target ? target[key] : () => {}); },
    set(target, key, value) { target[key] = value; return true; }
  });
  const canvas = { getContext: () => ctx, getBoundingClientRect: () => ({ width: 820, height: 480 }) };
  const context = vm.createContext({
    module: { exports: {} },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    document: { addEventListener() {}, removeEventListener() {} }
  });
  vm.runInContext(readFileSync(resolve(__dirname, '../emergent-mathematics/scenes.js'), 'utf8'), context);
  const scene = context.module.exports.create(canvas, () => {});
  const problem = Content.generate('quadratic', 2, 7);
  scene.setProblem(problem);
  scene.setReveal(true);
  scene.seek(1);
  assert.equal(scene.getState().hasComparison, false);

  const comp = problem.variation.evaluate(problem.variation.parameter.test);
  scene.setComparison(comp);
  assert.equal(scene.getState().hasComparison, true);
  assert.ok(drawn.strokes.some(s => s.strokeStyle === '#e7bb74'), 'Gold perturbed trace is drawn');
  assert.ok(drawn.rectangles.length >= 1, 'Clip rectangle remains present');

  scene.setProblem(problem);
  assert.equal(scene.getState().hasComparison, false, 'Changing problem resets comparison overlay');
});

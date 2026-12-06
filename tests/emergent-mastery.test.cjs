'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');

const Content = require('../emergent-mathematics/content.js');
const Curriculum = require('../emergent-mathematics/curriculum.js');
const Engine = require('../emergent-mathematics/engine.js');
const K = require('../emergent-mathematics/content-kit.js');

function createHeadlessScene(width = 800, height = 500) {
  const drawn = { arcs: [], rectangles: [], strokes: [], text: [] };
  const state = { lineWidth: 1, globalAlpha: 1, strokeStyle: '', fillStyle: '', dash: [] };
  const stack = [];
  let path = [];
  const methods = {
    clearRect() { for (const items of Object.values(drawn)) items.length = 0; },
    save() { stack.push({ ...state, dash: state.dash.slice() }); },
    restore() { Object.assign(state, stack.pop()); },
    beginPath() { path = []; },
    moveTo(x, y) { path.push([x, y]); },
    lineTo(x, y) { path.push([x, y]); },
    stroke() { drawn.strokes.push({ ...state, points: path.map(p => p.slice()) }); },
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
  const listeners = new Map();
  const canvas = {
    style: {},
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type) { listeners.delete(type); },
    setPointerCapture() {}
  };
  let lastFrame = null;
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
  const scene = context.module.exports.create(canvas, frame => { lastFrame = frame; });
  return { scene, drawn, frame: () => lastFrame, canvas };
}

// =============================================================================
// Pillar 1: Direct Canvas Derivative Sketch Grader & Matrix Basis Manipulation
// =============================================================================
test('gradeDerivativeSketch passes an accurate derivative sketch across a turning point and rejects inverted or flat sketches', () => {
  const quadratic = {
    scene: K.graph(x => -(x - 2) * (x - 2) + 5, 0, 4, { yMin: 0, yMax: 6 })
  };
  // True f'(x) = -2(x - 2), positive on [0, 2), zero at x = 2 (u = 0.5), negative on (2, 4]
  const accurate = Array.from({ length: 17 }, (_, i) => {
    const u = i / 16;
    const x = 4 * u;
    const d = -2 * (x - 2);
    return { u, v: d / 4 };
  });
  const good = Engine.gradeDerivativeSketch(accurate, quadratic);
  assert.equal(good.ok, true);
  assert.equal(good.enoughData, true);
  assert.ok(good.score >= 85, `Expected high score, got ${good.score}`);
  assert.ok(good.signAccuracy >= 90, `Expected high sign accuracy, got ${good.signAccuracy}`);
  assert.match(good.message, /zero-crossing/i);

  // Inverted derivative sketch should fail clearly
  const inverted = accurate.map(p => ({ u: p.u, v: -p.v }));
  const badSign = Engine.gradeDerivativeSketch(inverted, quadratic);
  assert.equal(badSign.ok, false);
  assert.ok(badSign.signAccuracy < 35);

  // Flat constant sketch on a varying derivative should fail
  const flat = Array.from({ length: 12 }, (_, i) => ({ u: i / 11, v: 0.4 }));
  const badFlat = Engine.gradeDerivativeSketch(flat, quadratic);
  assert.equal(badFlat.ok, false);

  // Too-short stroke rejected with enoughData: false
  const tooShort = [{ u: 0.1, v: 0.5 }, { u: 0.15, v: 0.4 }, { u: 0.18, v: 0.3 }, { u: 0.2, v: 0.2 }];
  const shortRes = Engine.gradeDerivativeSketch(tooShort, quadratic);
  assert.equal(shortRes.ok, false);
  assert.equal(shortRes.enoughData, false);

  // Scale-invariant positive linear function (constant slope)
  const linear = { scene: K.graph(x => 3 * x + 1, 0, 5, { yMin: 0, yMax: 18 }) };
  const flatPos = Array.from({ length: 10 }, (_, i) => ({ u: i / 9, v: 0.35 }));
  const linRes = Engine.gradeDerivativeSketch(flatPos, linear);
  assert.equal(linRes.ok, true);
  assert.ok(linRes.score >= 80);
});

test('EMScene supports sketch-deriv freehand stroke + reveal overlay and direct matrix basis manipulation without breaking plot clip invariant', () => {
  const view = createHeadlessScene(800, 500);
  const quadId = Content.TOPICS.find(t => t.section === '9709-1.1').id;
  const quadProb = Content.generate(quadId, 1, 2);
  view.scene.setProblem(quadProb);

  // Activate sketch-deriv instrument
  view.scene.setInstrument('sketch-deriv');
  assert.equal(view.frame().instrument.mode, 'sketch-deriv');
  const pts = [{ u: 0.1, v: 0.6 }, { u: 0.3, v: 0.25 }, { u: 0.5, v: 0 }, { u: 0.7, v: -0.3 }, { u: 0.9, v: -0.6 }];
  view.scene.setSketchPoints(pts);
  assert.equal(view.scene.getSketchPoints().length, 5);
  assert.equal(view.frame().sketchCount, 5);
  assert.equal(view.frame().sketchRevealed, false);
  assert.equal(view.frame().instrumentReadout.metrics.points, 5);

  view.scene.revealSketch({ ok: true, score: 92, message: 'Strong geometric intuition' });
  assert.equal(view.frame().sketchRevealed, true);
  assert.equal(view.frame().instrumentReadout.metrics.revealed, true);
  // Ensure plot() clip rectangle invariant (only 1 rect for clip) holds
  assert.equal(view.drawn.rectangles.length, 1);

  view.scene.clearSketch();
  assert.equal(view.scene.getSketchPoints().length, 0);
  assert.equal(view.frame().sketchRevealed, false);

  // Matrix basis manipulation
  const vecProb = Content.generate('vectors', 1, 2);
  view.scene.setProblem(vecProb);
  view.scene.setInstrument('matrix');
  assert.equal(view.frame().instrument.mode, 'matrix');
  assert.equal(view.frame().hasCustomMatrix, false);

  // Flip orientation to negative determinant via basis vectors e1=(0,1), e2=(1,0)
  view.scene.setMatrixBasis([0, 1], [1, 0]);
  const flippedFrame = view.frame();
  assert.equal(flippedFrame.hasCustomMatrix, true);
  assert.ok(Math.abs(flippedFrame.instrumentReadout.metrics.det - (-1)) < 1e-6);
  assert.match(flippedFrame.instrumentReadout.summary, /Orientation reversed/i);
  assert.match(flippedFrame.instrumentReadout.summary, /λ = 1, -1/);
  assert.equal(view.drawn.rectangles.length, 1);

  view.scene.resetMatrixBasis();
  assert.equal(view.frame().hasCustomMatrix, false);
  view.scene.destroy();
});

// =============================================================================
// Pillar 2: Chained Multi-Step Algebraic Derivation Verifier
// =============================================================================
test('verifyDerivationChain validates multi-step algebraic & calculus chains and catches lost roots, extraneous roots, and broken algebra', () => {
  const quadId = Content.TOPICS.find(t => t.section === '9709-1.1').id;
  const problem = Content.generate(quadId, 1, 1);

  // Clean calculus & equation chain (quadratic expression -> derivative -> set = 0 -> rearrange -> solve)
  const cleanChain = Engine.verifyDerivationChain([
    'f(x) = x^2 - 6*x + 5',
    "f'(x) = 2*x - 6",
    '2*x - 6 = 0',
    '2*x = 6',
    'x = 3'
  ], problem);
  assert.equal(cleanChain.allValid, true);
  assert.equal(cleanChain.steps.length, 5);
  assert.equal(cleanChain.steps[1].badge, 'Differentiated');
  assert.equal(cleanChain.steps[2].badge, 'Set to zero');
  assert.equal(cleanChain.steps[3].badge, 'Equivalent equation');
  assert.equal(cleanChain.steps[4].badge, 'Equivalent equation');

  // Lost-root trap: dividing x^2 - 4x = 0 by x drops x = 0!
  const lostRoot = Engine.verifyDerivationChain([
    'x^2 - 4*x = 0',
    'x - 4 = 0'
  ], problem);
  assert.equal(lostRoot.allValid, false);
  assert.equal(lostRoot.steps[1].status, 'error');
  assert.equal(lostRoot.steps[1].errorCode, 'lost-root');
  assert.match(lostRoot.steps[1].message, /0/);

  // Extraneous-root caution: squaring x = 3 into x^2 = 9 adds x = -3
  const extraRoot = Engine.verifyDerivationChain([
    'x = 3',
    'x^2 = 9'
  ], problem);
  assert.equal(extraRoot.allValid, true);
  assert.equal(extraRoot.hasWarnings, true);
  assert.equal(extraRoot.steps[1].status, 'warn');
  assert.equal(extraRoot.steps[1].errorCode, 'extraneous-root');
  assert.match(extraRoot.steps[1].message, /-3/);

  // Broken algebraic manipulation
  const broken = Engine.verifyDerivationChain([
    '2*x + 4 = 10',
    '2*x = 14'
  ], problem);
  assert.equal(broken.allValid, false);
  assert.equal(broken.steps[1].status, 'error');
});

// =============================================================================
// Pillar 3: Counterexample Construction Mode
// =============================================================================
test('buildCounterexampleChallenge and verifyCounterexample cover Pure, Mechanics, Statistics, and Further Maths with coincidence & domain detection', () => {
  // Pure (Quadratics -> sqrt(a^2 + b^2) = a + b)
  const quadId = Content.TOPICS.find(t => t.section === '9709-1.1').id;
  const quadProblem = Content.generate(quadId, 1, 1);
  const pureCe = Engine.buildCounterexampleChallenge(quadProblem, 1);
  assert.equal(pureCe.id, 'ce-sqrt-add');

  const domainFail = Engine.verifyCounterexample(pureCe, { a: '-2', b: '3' });
  assert.equal(domainFail.ok, false);
  assert.equal(domainFail.kind, 'domain');
  assert.equal(domainFail.errorCode, 'counterexample-domain');

  const coincidence = Engine.verifyCounterexample(pureCe, { a: '0', b: '5' });
  assert.equal(coincidence.ok, false);
  assert.equal(coincidence.kind, 'coincidence');
  assert.equal(coincidence.errorCode, 'counterexample-coincidence');
  assert.match(coincidence.message, /2ab|strictly positive/i);

  const disproved = Engine.verifyCounterexample(pureCe, { a: '3', b: '4' });
  assert.equal(disproved.ok, true);
  assert.equal(disproved.kind, 'disproved');
  assert.ok(disproved.repairedTheorem.length > 20);

  // Statistics -> P(A U B) = p + q
  const statTopic = Content.TOPICS.find(t => t.group === 'Statistics');
  const statProb = Content.generate(statTopic.id, 1, 1);
  const statCe = Engine.buildCounterexampleChallenge(statProb, 1);
  assert.equal(statCe.id, 'ce-prob-union');
  assert.equal(Engine.verifyCounterexample(statCe, { p: '0', q: '0.4' }).kind, 'coincidence');
  assert.equal(Engine.verifyCounterexample(statCe, { p: '0.5', q: '0.5' }).ok, true);

  // Mechanics -> average speed
  const mechTopic = Content.TOPICS.find(t => t.group === 'Mechanics');
  const mechProb = Content.generate(mechTopic.id, 1, 1);
  const mechCe = Engine.buildCounterexampleChallenge(mechProb, 1);
  assert.equal(mechCe.id, 'ce-avg-speed');
  assert.equal(Engine.verifyCounterexample(mechCe, { v1: '40', v2: '40' }).kind, 'coincidence');
  assert.equal(Engine.verifyCounterexample(mechCe, { v1: '30', v2: '60' }).ok, true);

  // Further Maths matrices -> AB = BA
  const fmMatrix = Content.TOPICS.find(t => t.section === '9231-1.3');
  const fmProb = Content.generate(fmMatrix.id, 1, 1);
  const fmCe = Engine.buildCounterexampleChallenge(fmProb, 1);
  assert.equal(fmCe.id, 'ce-matrix-commute');
  assert.equal(Engine.verifyCounterexample(fmCe, { a: '0', b: '2' }).kind, 'coincidence');
  assert.equal(Engine.verifyCounterexample(fmCe, { a: '1', b: '2' }).ok, true);

  // Trig supports symbolic constant input like pi/2
  const trigTopic = Content.TOPICS.find(t => t.section === '9709-1.5');
  const trigProb = Content.generate(trigTopic.id, 1, 1);
  const trigCe = Engine.buildCounterexampleChallenge(trigProb, 1);
  assert.equal(trigCe.id, 'ce-sin-add');
  assert.equal(Engine.verifyCounterexample(trigCe, { a: 'pi/2', b: 'pi/2' }).ok, true);
});

// =============================================================================
// Pillar 4: Cross-Representation Synthesis Bridge
// =============================================================================
test('buildRepresentationBridge builds valid 4-point tables, accurate qualitative synthesis options, and in-range steepest highlightU across domains', () => {
  const sampleIds = [
    Content.TOPICS.find(t => t.section === '9709-1.1')?.id,
    Content.TOPICS.find(t => t.section === '9709-1.7')?.id,
    Content.TOPICS.find(t => t.group === 'Statistics')?.id,
    Content.TOPICS.find(t => t.group === 'Mechanics')?.id
  ].filter(Boolean);

  for (const id of sampleIds) {
    const prob = Content.generate(id, 1, 2);
    const bridge = Engine.buildRepresentationBridge(prob, 2);
    assert.ok(bridge, `Bridge should build for ${id}`);
    assert.ok(bridge.rows.length >= 3 && bridge.rows.length <= 4, `Expected 3-4 rows for ${id}`);
    assert.equal(bridge.options.length, 3);
    assert.ok(bridge.options.some(o => o.id === bridge.correctId));
    assert.ok(bridge.highlightU >= 0.05 && bridge.highlightU <= 0.95);
    assert.ok(bridge.explanation.length > 20);
  }
});

// =============================================================================
// Pillar 5: Interactive Prerequisite Concept Graph & Error-to-Foundation Bridge
// =============================================================================
test('buildConceptGraph and findFoundationBridge construct layered prerequisite DAGs and flag misconception-triggered foundation bridges', () => {
  // Find a topic whose section has a prerequisite inside 9709
  const targetSec = Content.SECTIONS.find(s => s.course === 'mathematics' && Array.isArray(s.prerequisites) && s.prerequisites.some(p => p.startsWith('9709-')));
  assert.ok(targetSec, 'Expected a 9709 section with an in-course prerequisite');
  const targetTopic = Content.TOPICS.find(t => t.section === targetSec.id);
  assert.ok(targetTopic);

  const prereqSecId = targetSec.prerequisites.find(p => p.startsWith('9709-'));
  const diagnostics = [
    { topicId: targetTopic.id, sectionId: targetSec.id, code: 'sign', day: '2026-12-05', date: '2026-12-05T10:00:00Z' },
    { topicId: targetTopic.id, sectionId: targetSec.id, code: 'sign', day: '2026-12-05', date: '2026-12-05T10:05:00Z' }
  ];

  const graph = Curriculum.buildConceptGraph(Content, {}, diagnostics, 'mathematics');
  assert.ok(graph.nodes.length >= 25);
  assert.ok(graph.edges.length >= 20);
  assert.ok(graph.layers.length >= 2);

  const targetNode = graph.nodes.find(n => n.id === targetSec.id);
  const prereqNode = graph.nodes.find(n => n.id === prereqSecId);
  assert.equal(targetNode.status, 'bridge');
  assert.equal(prereqNode.status, 'bridge');
  assert.ok(prereqNode.bridgeFor.includes(targetSec.id));
  assert.ok(prereqNode.layer < targetNode.layer);

  // Foundation bridge lookup
  const bridge = Curriculum.findFoundationBridge(Content, targetTopic.id, diagnostics);
  assert.ok(bridge);
  assert.equal(bridge.fromSection, targetSec.id);
  assert.equal(bridge.bridgeSection, targetSec.prerequisites[0]);
  assert.ok(bridge.bridgeTopicId);

  // Further maths graph also builds cleanly
  const fmGraph = Curriculum.buildConceptGraph(Content, {}, [], 'further');
  assert.ok(fmGraph.nodes.length >= 15);
  assert.ok(fmGraph.layers.length >= 1);

  // Diagnostic codes & new mode values accepted cleanly by safeRecord / safeDiagnosticEntry
  const rec = Curriculum.safeRecord({ mode: 'counterexample', outcome: 'clean', day: '2026-12-05' });
  assert.equal(rec.mode, 'counterexample');
  const diag = Curriculum.safeDiagnosticEntry({ topicId: targetTopic.id, code: 'lost-root', mode: 'solve', day: '2026-12-05' });
  assert.equal(diag.code, 'lost-root');
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');

const Content = require('../emergent-mathematics/content.js');
const Engine = require('../emergent-mathematics/engine.js');
const Curriculum = require('../emergent-mathematics/curriculum.js');

function createHeadlessScene(width = 860, height = 500) {
  const drawn = { arcs: [], rectangles: [], strokes: [], text: [] };
  const state = { lineWidth: 1, globalAlpha: 1, strokeStyle: '', dash: [] };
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
    fillText(value, x, y) { drawn.text.push({ value: String(value), x, y }); },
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
    removeEventListener(type) { listeners.delete(type); }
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
  const api = context.module.exports;
  const scene = api.create(canvas, frame => { lastFrame = frame; });
  return { api, scene, drawn, listeners, frame: () => lastFrame };
}

test('Inverse Modeling generates domain-appropriate challenges and verifies constraints across all 6 families', () => {
  // 1. Quadratic arch (Pure)
  const quadProb = Content.generate('quadratic', 2, 17);
  const quadCh = Engine.buildInverseChallenge(quadProb, 17);
  assert.equal(quadCh.id, 'inv-quadratic');
  assert.equal(quadCh.kind, 'curve-fit');
  const quadInitial = Object.fromEntries(quadCh.params.map(p => [p.id, p.initial]));
  const quadFail = Engine.verifyInverseModel(quadCh, quadInitial);
  assert.equal(quadFail.ok, false);
  assert.equal(quadFail.errorCode, 'constraint-miss');
  const pinPeak = quadCh.targetPins[1];
  const pinY0 = quadCh.targetPins[0];
  const aSolved = (pinY0.y - pinPeak.y) / (pinPeak.x * pinPeak.x);
  const quadPass = Engine.verifyInverseModel(quadCh, { a: aSolved, h: pinPeak.x, k: pinPeak.y });
  assert.equal(quadPass.ok, true);
  assert.equal(quadPass.metCount, quadPass.total);

  // 2. Mechanics force equilibrium
  const mechProb = { sectionId: '9709-4.1', group: 'Mechanics', scene: { kind: 'force', xMin: 0, xMax: 10, yMin: 0, yMax: 10, curves: [{ fn: x => x }] } };
  const mechCh = Engine.buildInverseChallenge(mechProb, 21);
  assert.equal(mechCh.id, 'inv-forces');
  assert.equal(mechCh.kind, 'force-equilibrium');
  const f0 = mechCh.evaluateForce({ f1: 10, a1: 30, f2: 10, a2: 30 });
  assert.ok(Number.isFinite(f0.weight) && f0.weight > 0);
  const symmetricF = f0.weight / (2 * Math.sin(45 * Math.PI / 180));
  const mechPass = Engine.verifyInverseModel(mechCh, { f1: symmetricF, a1: 45, f2: symmetricF, a2: 45 });
  assert.equal(mechPass.ok, true);

  // 3. Statistics Normal density
  const statProb = { sectionId: '9709-5.5', group: 'Statistics', scene: { kind: 'distribution', xMin: 0, xMax: 10, yMin: 0, yMax: 0.5, curves: [{ fn: x => Math.exp(-0.5 * (x - 5) ** 2) }] } };
  const statCh = Engine.buildInverseChallenge(statProb, 31);
  assert.equal(statCh.id, 'inv-normal');
  const muT = statCh.targetPins[0].x;
  const sigT = Number((statCh.targetPins[1].x - muT).toFixed(2));
  assert.equal(Engine.verifyInverseModel(statCh, { mu: muT, sigma: sigT }).ok, true);

  // 4. Matrix invariants
  const matProb = { sectionId: '9231-1.3', group: 'Pure', scene: { kind: 'vectors', xMin: -4, xMax: 4, yMin: -4, yMax: 4, curves: [{ fn: x => x }] } };
  const matCh = Engine.buildInverseChallenge(matProb, 41);
  assert.equal(matCh.id, 'inv-matrix');
  assert.equal(matCh.kind, 'matrix-fit');
  const targetDet = Number(matCh.constraints[0].evaluate({ a: 0, b: 0, d: 0 }).target);
  const targetTr = Number(matCh.constraints[1].evaluate({ a: 0, b: 0, d: 0 }).target);
  // Solve a = 2, d = targetTr - 2, b = a*d - targetDet
  const aM = 2, dM = targetTr - aM, bM = aM * dM - targetDet;
  assert.equal(Engine.verifyInverseModel(matCh, { a: aM, b: bM, d: dM }).ok, true);

  // 5. Trigonometry harmonic wave
  const trigProb = { sectionId: '9709-1.5', group: 'Pure', scene: { kind: 'orbit', xMin: 0, xMax: 6, yMin: -2, yMax: 6, curves: [{ fn: Math.sin }] } };
  const trigCh = Engine.buildInverseChallenge(trigProb, 51);
  assert.equal(trigCh.id, 'inv-trig');
  const cT = trigCh.targetPins[0].y;
  const aT = trigCh.targetPins[1].y - cT;
  const bT = Math.round(Math.PI / (2 * trigCh.targetPins[1].x));
  assert.equal(Engine.verifyInverseModel(trigCh, { A: aT, B: bT, C: cT }).ok, true);

  // 6. Calculus slope & stationary point
  const calcProb = { sectionId: '9709-1.7', group: 'Pure', scene: { kind: 'arc', xMin: 0, xMax: 6, yMin: -5, yMax: 12, curves: [{ fn: x => x * x }] } };
  const calcCh = Engine.buildInverseChallenge(calcProb, 61);
  assert.equal(calcCh.id, 'inv-calculus');
  const cC = calcCh.targetPins[0].y;
  const bC = Number(calcCh.constraints[1].evaluate({ a: 1, b: 0, c: 0 }).target);
  const xStar = calcCh.targetPins[1].x;
  const aC = -bC / (2 * xStar);
  assert.equal(Engine.verifyInverseModel(calcCh, { a: aC, b: bC, c: cC }).ok, true);
});

test('Structured Proof & Induction Builder catches circular-proof, base-case-skip, logic-gap, and verifies Q.E.D.', () => {
  const indProb = { sectionId: '9231-1.6', group: 'Pure' };
  const ch = Engine.buildProofChallenge(indProb, 7);
  assert.equal(ch.id, 'proof-induction-sum');
  assert.equal(ch.slots.length, 4);

  // Incomplete guard
  const inc = Engine.verifyProofBuilder(ch, { base: 'ok' });
  assert.equal(inc.ok, false);
  assert.equal(inc.kind, 'incomplete');

  // Base-case skip trap
  const skip = Engine.verifyProofBuilder(ch, { base: 'err-skip', hyp: 'ok', step: 'ok', close: 'ok' });
  assert.equal(skip.ok, false);
  assert.equal(skip.errorCode, 'base-case-skip');

  // Circular proof trap
  const circ = Engine.verifyProofBuilder(ch, { base: 'ok', hyp: 'err-circ', step: 'ok', close: 'ok' });
  assert.equal(circ.ok, false);
  assert.equal(circ.errorCode, 'circular-proof');

  // Logic gap trap
  const gap = Engine.verifyProofBuilder(ch, { base: 'ok', hyp: 'ok', step: 'err-gap2', close: 'ok' });
  assert.equal(gap.ok, false);
  assert.equal(gap.errorCode, 'logic-gap');

  // Airtight Q.E.D.
  const proved = Engine.verifyProofBuilder(ch, { base: 'ok', hyp: 'ok', step: 'ok', close: 'ok' });
  assert.equal(proved.ok, true);
  assert.equal(proved.kind, 'proved');
  assert.match(proved.message, /Q\.E\.D\./);

  // Domain mapping for Mechanics & Statistics & Contradiction
  assert.equal(Engine.buildProofChallenge({ sectionId: '9709-4.3', group: 'Mechanics' }, 3).id, 'proof-mechanics-work-energy');
  assert.equal(Engine.buildProofChallenge({ sectionId: '9709-5.2', group: 'Statistics' }, 3).id, 'proof-stats-variance');
  assert.equal(Engine.buildProofChallenge({ sectionId: '9709-3.1', group: 'Pure' }, 3).id, 'proof-contradiction-sqrt2');
});

test('extractStepVisualCue maps algebraic steps to stationary, tangent, area, intersection, and point cues', () => {
  const quadProb = Content.generate('quadratic', 2, 11);
  const statCue = Engine.extractStepVisualCue({ math: "h'(t) = 0 at stationary peak", explanation: 'Set the derivative to zero to locate the maximum height.' }, quadProb);
  assert.equal(statCue.kind, 'stationary');
  assert.equal(statCue.slope, 0);

  const tanCue = Engine.extractStepVisualCue({ math: "h'(t) = 20 - 4t", explanation: 'Differentiate to get the local gradient.' }, quadProb);
  assert.equal(tanCue.kind, 'tangent');
  assert.ok(Number.isFinite(tanCue.slope));

  const areaCue = Engine.extractStepVisualCue({ math: '∫ h(t) dt from 0 to 4', explanation: 'Find the area under the curve.' }, quadProb);
  assert.equal(areaCue.kind, 'area');
  assert.ok(areaCue.x2 > areaCue.x);

  const pinCue = Engine.extractStepVisualCue({ math: 't = 2', explanation: 'Evaluate height at this instant.' }, quadProb);
  assert.equal(pinCue.kind, 'point');
  assert.equal(pinCue.x, 2);

  const twoCurveProb = {
    scene: { xMin: 0, xMax: 6, yMin: 0, yMax: 12, curves: [{ fn: x => 2 * x }, { fn: x => 8 - 2 * x }] }
  };
  const interCue = Engine.extractStepVisualCue({ math: '2x = 8 - 2x', explanation: 'Find where the two lines intersect.' }, twoCurveProb);
  assert.equal(interCue.kind, 'intersection');
  assert.ok(Math.abs(interCue.x - 2) < 0.15);
});

test('Curriculum accepts synthesize & proof modes and new diagnostic codes', () => {
  for (const mode of ['synthesize', 'proof']) {
    const rec = Curriculum.safeRecord({ variant: 'standard', seed: 5, level: 2, mode, outcome: 'clean', date: '2026-12-05T10:00:00Z' });
    assert.equal(rec.mode, mode);
    const nb = Curriculum.safeNotebookEntry({ id: 'n-' + mode, topicId: 'quadratic', title: 'Test', question: 'Q', mode, outcome: 'clean', date: '2026-12-05T10:00:00Z' });
    assert.equal(nb.mode, mode);
  }
  for (const code of ['constraint-miss', 'circular-proof', 'base-case-skip', 'logic-gap']) {
    assert.ok(Curriculum.DIAGNOSTIC_META[code], `DIAGNOSTIC_META has ${code}`);
    const entry = Curriculum.safeDiagnosticEntry({ code, topicId: 'quadratic', course: 'mathematics', mode: 'proof', date: '2026-12-05T10:00:00Z' });
    assert.equal(entry.code, code);
  }
});

test('EMScene supports space3d, argand locus, stepFocus, and synthesisOverlay while preserving clip-rect invariant', () => {
  const { api, scene, drawn, listeners, frame } = createHeadlessScene();

  // 1. 3D Vector Space instrument on vectors section
  const vecProb = {
    sectionId: '9709-3.7',
    scene: { kind: 'vectors', xMin: -4, xMax: 4, yMin: -4, yMax: 4, curves: [{ label: 'v', fn: x => 0.5 * x }] }
  };
  const vecInst = api.availableInstruments(vecProb).map(i => i.id);
  assert.ok(vecInst.includes('space3d'));
  scene.setProblem(vecProb);
  scene.setInstrument({ mode: 'space3d', param: 0.6 });
  assert.equal(drawn.rectangles.length, 1, 'space3d keeps exact single clip rect');
  const beforeYaw = scene.getState().space3dView.yaw;
  scene.setSpace3dView(beforeYaw + 0.5, 0.45);
  assert.ok(Math.abs(scene.getState().space3dView.yaw - (beforeYaw + 0.5)) < 1e-6);
  assert.ok(Number.isFinite(frame().instrumentReadout.metrics.crossMag));
  assert.ok(drawn.text.some(t => t.value.includes('a × b')));

  // Keyboard arrow orbit on space3d
  let prevented = false;
  listeners.get('keydown')({ key: 'ArrowRight', preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.ok(scene.getState().space3dView.yaw > beforeYaw + 0.5);

  // 2. Argand locus instrument on complex numbers section
  const argProb = {
    sectionId: '9709-3.9',
    scene: { kind: 'vectors', xMin: -3, xMax: 3, yMin: -3, yMax: 3, params: { complex: true }, curves: [{ label: 'z', fn: x => x }] }
  };
  const argInst = api.availableInstruments(argProb).map(i => i.id);
  assert.ok(argInst.includes('argand'));
  scene.setProblem(argProb);
  scene.setInstrument({ mode: 'argand', param: 0.1 }); // Circle |z - (0.6+0.4i)| = 1.4
  scene.setArgandZ(2.0, 0.4); // exact distance 1.4 -> ON LOCUS!
  assert.equal(drawn.rectangles.length, 1, 'argand keeps exact single clip rect');
  assert.equal(frame().instrumentReadout.metrics.onLocus, true);
  scene.setInstrument({ mode: 'argand', param: 0.5 }); // Bisector Re(z) = 0
  scene.setArgandZ(0.0, 1.1);
  assert.equal(frame().instrumentReadout.metrics.locusKind, 'bisector');
  assert.equal(frame().instrumentReadout.metrics.onLocus, true);
  scene.setInstrument({ mode: 'argand', param: 0.9 }); // Half-line ray from (-0.5, -0.5) at pi/4
  scene.setArgandZ(0.5, 0.5);
  assert.equal(frame().instrumentReadout.metrics.locusKind, 'ray');
  assert.equal(frame().instrumentReadout.metrics.onLocus, true);

  // 3. Live Step-to-Canvas Focus + Synthesis Overlays keep single clip rect
  const quadProb = Content.generate('quadratic', 2, 13);
  scene.setProblem(quadProb);
  scene.setStepFocus({ kind: 'stationary', x: 2, y: 8, slope: 0, label: 'Stationary (2, 8)' });
  assert.equal(scene.getState().hasStepFocus, true);
  assert.equal(drawn.rectangles.length, 1, 'stepFocus keeps exact single clip rect');
  assert.ok(drawn.text.some(t => t.value.includes('Stationary')));

  scene.setStepFocus(null);
  scene.setSynthesisOverlay({
    kind: 'curve-fit',
    domain: { xMin: 0, xMax: 8, yMin: -2, yMax: 12 },
    fn: x => -0.5 * (x - 3) ** 2 + 8,
    targetPins: [{ x: 3, y: 8, label: 'Peak (3, 8)' }]
  });
  assert.equal(scene.getState().hasSynthesis, true);
  assert.equal(drawn.rectangles.length, 1, 'curve-fit synthesis keeps exact single clip rect');

  scene.setSynthesisOverlay({
    kind: 'force-equilibrium',
    force: { weight: 10, f1: [-5, 5], f2: [5, 5], resultant: [0, 0], mag: 0 }
  });
  assert.equal(drawn.rectangles.length, 1, 'force-equilibrium synthesis keeps exact single clip rect');
  assert.ok(drawn.text.some(t => t.value.includes('EQUILIBRIUM')));

  scene.setSynthesisOverlay({ kind: 'matrix-fit', matrix: [[2, 1], [1, 2]] });
  assert.equal(drawn.rectangles.length, 1, 'matrix-fit synthesis keeps exact single clip rect');
  scene.destroy();
});

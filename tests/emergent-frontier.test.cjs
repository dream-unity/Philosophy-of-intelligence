'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

globalThis.EMKit = require('../emergent-mathematics/content-kit.js');
const Content = require('../emergent-mathematics/content.js');
globalThis.EMContent = Content;
require('../emergent-mathematics/content-pure.js');
require('../emergent-mathematics/content-applied.js');
require('../emergent-mathematics/content-further.js');
const Engine = require('../emergent-mathematics/engine.js');
const Curriculum = require('../emergent-mathematics/curriculum.js');
const Scene = require('../emergent-mathematics/scenes.js');

function makeMockCanvas(width = 720, height = 460) {
  const drawn = { rectangles: [], texts: [], arcs: [], lines: [] };
  const ctx = {
    save() {}, restore() {},
    clearRect() {}, fillRect() {},
    beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arcTo() {},
    ellipse() {},
    arc(x, y, r) { drawn.arcs.push({ x, y, r }); },
    rect(x, y, w, h) { drawn.rectangles.push({ x, y, w, h }); },
    clip() {}, fill() {}, stroke() {},
    setLineDash() {}, setTransform() {}, translate() {}, rotate() {},
    measureText(s) { return { width: String(s).length * 7 }; },
    fillText(s, x, y) { drawn.texts.push({ s: String(s), x, y }); },
    globalAlpha: 1, lineWidth: 1, strokeStyle: '', fillStyle: '', font: '', textAlign: '', textBaseline: '', lineJoin: '', lineCap: ''
  };
  const canvas = {
    width, height,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
    addEventListener() {}, removeEventListener() {}
  };
  return { canvas, drawn };
}

test('Symbolic equivalence parser & alternative-method verifier handle algebra, derivatives, and equations safely', () => {
  const parsed = Engine.parseSymbolic('-2(t - 5)^2 + 55', ['t']);
  assert.equal(typeof parsed?.evaluate, 'function');
  assert.ok(Math.abs(parsed.evaluate({ t: 5 }) - 55) < 1e-9);
  assert.ok(Math.abs(parsed.evaluate({ t: 0 }) - 5) < 1e-9);

  // Reject unsafe tokens or unknown identifiers
  assert.equal(Engine.parseSymbolic('process.exit(1)', ['t']), null);
  assert.equal(Engine.parseSymbolic('window.alert(1)', ['x']), null);

  // Algebraic equivalence across different valid forms
  assert.equal(Engine.expressionsEquivalent('-2(t - 5)^2 + 55', '-2t^2 + 20t + 5', 't', [0, 10]), true);
  assert.equal(Engine.expressionsEquivalent('20 - 4t', '-4(t - 5)', 't', [0, 10]), true);
  assert.equal(Engine.expressionsEquivalent('-2(t - 5)^2 + 50', '-2t^2 + 20t + 5', 't', [0, 10]), false);

  // Verify working lines against a real generated quadratic problem
  const prob = Content.generate('quadratic', 2, 101, 'vertex');
  const curve = prob.scene.curves[0].fn;
  const h0 = curve(0);
  const h1 = curve(1);
  const h2 = curve(2);
  // Recover h(t) = a*t^2 + b*t + c from 3 points
  const c = h0;
  const a = (h2 - 2 * h1 + h0) / 2;
  const b = h1 - h0 - a;
  const peakT = -b / (2 * a);
  const peakH = a * peakT * peakT + b * peakT + c;

  // Completed-square equivalent form
  const completedSq = `${a}*(t - (${peakT}))^2 + (${peakH})`;
  const resForm = Engine.verifyWorkingLine(completedSq, prob);
  assert.equal(resForm.ok, true, resForm.message);

  // Derivative expression
  const deriv = `${2 * a}*t + (${b})`;
  const resDeriv = Engine.verifyWorkingLine(deriv, prob);
  assert.equal(resDeriv.ok, true, resDeriv.message);

  // Stationary-point equation
  const statEq = `${2 * a}*t + (${b}) = 0`;
  const resStat = Engine.verifyWorkingLine(statEq, prob);
  assert.equal(resStat.ok, true, resStat.message);

  // Wrong expression rejected without leaking the answer
  const resBad = Engine.verifyWorkingLine('999*t + 1234', prob);
  assert.equal(resBad.ok, false);
  assert.ok(!resBad.message.includes(String(peakH.toFixed(2))));
});

test('Spot the Flaw challenge generator & grader work across core and extended syllabus packs', () => {
  const sampleTopics = ['quadratic', 'intersection', 'derivative', 'integral', 'kinematics', 'binomial', 'normal', 'complex', 'matrices'];
  for (const topicId of sampleTopics) {
    const t = Content.TOPICS.find(x => x.id === topicId);
    if (!t) continue;
    const prob = Content.generate(topicId, 2, 404, t.variants[0]);
    const challenge = Engine.buildFlawChallenge(prob, 404);
    assert.ok(challenge, `Flaw challenge missing for ${topicId}`);
    assert.equal(challenge.lines.length, prob.steps.length);
    assert.ok(challenge.flawedIndex >= 0 && challenge.flawedIndex < challenge.lines.length);
    assert.ok(challenge.reasonOptions.length >= 3);
    assert.ok(challenge.reasonOptions.some(o => o.id === challenge.correctReasonId));

    // Wrong line selected
    const wrongIdx = (challenge.flawedIndex + 1) % challenge.lines.length;
    const wrongLineRes = Engine.checkFlawChoice(challenge, wrongIdx, challenge.correctReasonId);
    assert.equal(wrongLineRes.ok, false);
    assert.equal(wrongLineRes.errorCode, 'flaw-missed');

    // Right line, wrong reason
    const wrongReason = challenge.reasonOptions.find(o => o.id !== challenge.correctReasonId);
    const wrongReasonRes = Engine.checkFlawChoice(challenge, challenge.flawedIndex, wrongReason.id);
    assert.equal(wrongReasonRes.ok, false);
    assert.equal(wrongReasonRes.errorCode, 'flaw-missed');

    // Exact match passes
    const rightRes = Engine.checkFlawChoice(challenge, challenge.flawedIndex, challenge.correctReasonId);
    assert.equal(rightRes.ok, true);
  }
});

test('Deep domain perturbation labs build valid variations across every syllabus variant', () => {
  let tested = 0;
  for (const t of Content.TOPICS) {
    for (const v of t.variants) {
      const prob = Content.generate(t.id, 2, 777, v);
      const lab = prob.variation || Engine.buildDomainVariation(prob);
      assert.ok(lab, `Variation lab missing for ${t.id}/${v}`);
      assert.ok(lab.title && lab.prompt, `Lab copy missing for ${t.id}/${v}`);
      assert.ok(Array.isArray(lab.predictionOptions) && lab.predictionOptions.length >= 2);
      assert.ok(lab.predictionOptions.some(o => o.id === lab.correctPrediction));

      const evalTest = lab.evaluate(lab.parameter.test);
      assert.ok(evalTest && Array.isArray(evalTest.curves) && evalTest.curves.length >= 1, `No perturbed curves for ${t.id}/${v}`);
      assert.ok(Array.isArray(evalTest.metrics) && evalTest.metrics.length >= 1);
      const xLo = Number.isFinite(evalTest.xMin) ? evalTest.xMin : (Number.isFinite(prob.scene.xMin) ? prob.scene.xMin : 0);
      const xHi = Number.isFinite(evalTest.xMax) ? evalTest.xMax : (Number.isFinite(prob.scene.xMax) ? prob.scene.xMax : 1);
      const midX = (xLo + xHi) / 2;
      const sampleVal = evalTest.curves[0].fn(prob.scene.params?.discrete ? Math.round(midX) : midX);
      assert.ok(Number.isFinite(sampleVal), `Non-finite perturbed curve output for ${t.id}/${v}`);
      const explanation = lab.explain(lab.parameter.test);
      assert.equal(typeof explanation, 'string');
      assert.ok(explanation.length > 10);
      tested++;
    }
  }
  assert.ok(tested >= 350, `Expected full syllabus coverage, got ${tested}`);
});

test('Misconception classifier, diagnostic aggregator, and misconception-boosted due reviews work end to end', () => {
  // All numeric error classes
  assert.equal(Engine.classifyNumericError(-12, 12, { label: 'Height', unit: 'm' })?.code, 'sign');
  assert.equal(Engine.classifyNumericError(0.7, 0.3, { label: 'Probability', unit: '' })?.code, 'complement');
  assert.equal(Engine.classifyNumericError(0.25, 4, { label: 'Ratio', unit: '' })?.code, 'reciprocal');
  assert.equal(Engine.classifyNumericError(24, 12, { label: 'Area', unit: '' })?.code, 'factor-two');
  assert.equal(Engine.classifyNumericError(120, 12, { label: 'Scale', unit: '' })?.code, 'magnitude');
  assert.equal(Engine.classifyNumericError(90, Math.PI / 2, { label: 'Angle', unit: 'rad' })?.code, 'angle-units');

  // CheckAnswers attaches errorCode
  const prob = Content.generate('quadratic', 2, 101, 'vertex');
  const negInputs = prob.answers.map(a => String(-a.value));
  const checked = Engine.checkAnswers(prob, negInputs);
  assert.equal(checked.ok, false);
  assert.ok(checked.results.some(r => r.errorCode === 'sign'));

  // Diagnostic sanitization & summary
  const today = '2026-12-05';
  const rawEntries = [
    { code: 'sign', topicId: 'quadratic', sectionId: '9709-1.1', course: 'mathematics', mode: 'solve', date: '2026-12-05T10:00:00Z' },
    { code: 'sign', topicId: 'quadratic', sectionId: '9709-1.1', course: 'mathematics', mode: 'solve', date: '2026-12-05T10:05:00Z' },
    { code: 'complement', topicId: 'binomial', sectionId: '9709-5.4', course: 'mathematics', mode: 'solve', date: '2026-12-05T11:00:00Z' },
    { code: 'not-a-real-code', topicId: 'quadratic' }
  ];
  const safe = rawEntries.map(Curriculum.safeDiagnosticEntry).filter(Boolean);
  assert.equal(safe.length, 3);

  const summary = Curriculum.summarizeDiagnostics(safe, Content, 'mathematics');
  assert.equal(summary[0].code, 'sign');
  assert.equal(summary[0].count, 2);
  assert.equal(summary[0].topics[0].topicId, 'quadratic');

  // Due reviews prioritize recurring misconception habits even when freshly practised today
  const stats = {
    quadratic: {
      attempted: 1, clean: 1, assisted: 0, reviewed: 0, skipped: 0, written: 0,
      cleanByMode: { arrange: 0, select: 0, complete: 0, solve: 1 },
      records: [{ variant: 'vertex', seed: 1, level: 2, mode: 'solve', outcome: 'clean', date: '2026-12-05T09:00:00Z', day: today, objectives: [] }]
    }
  };
  const dueWithoutDiag = Curriculum.dueReviewsFor(Content, stats, 'mathematics', 'math-all', today, []);
  assert.equal(dueWithoutDiag.length, 0);
  const dueWithDiag = Curriculum.dueReviewsFor(Content, stats, 'mathematics', 'math-all', today, safe);
  assert.equal(dueWithDiag.length, 1);
  assert.equal(dueWithDiag[0].topicId, 'quadratic');
  assert.match(dueWithDiag[0].reason, /Recurring pattern/i);
});

test('Canvas visual discovery instruments render cleanly, preserve clip-rect contract, and respect concealed readouts', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  const { canvas, drawn } = makeMockCanvas(740, 460);
  let lastFrame = null;
  const controller = Scene.create(canvas, frame => { lastFrame = frame; });

  // 1. Quadratic: secant, riemann, slopefield
  const quad = Content.generate('quadratic', 2, 101, 'vertex');
  const quadInsts = Scene.availableInstruments(quad);
  assert.ok(quadInsts.some(i => i.id === 'secant'));
  assert.ok(quadInsts.some(i => i.id === 'riemann'));
  controller.setProblem(quad);
  controller.seek(0.4);
  const baseClip = drawn.rectangles.at(-1);

  for (const mode of ['secant', 'riemann', 'slopefield', 'matrix']) {
    drawn.rectangles.length = 0;
    controller.setInstrument({ mode, param: 0.35 });
    const st = controller.getState();
    assert.equal(st.instrument.mode, mode);
    assert.ok(st.instrumentReadout && st.instrumentReadout.summary.length > 5, `Missing readout for ${mode}`);
    // Clip rect remains the final ctx.rect call inside plot()
    const afterClip = drawn.rectangles.at(-1);
    assert.equal(afterClip.w, baseClip.w);
    assert.equal(afterClip.h, baseClip.h);
  }

  // 2. Discrete distribution: threshold instrument
  const bin = Content.generate('binomial', 2, 202, 'exact');
  const binInsts = Scene.availableInstruments(bin);
  assert.ok(binInsts.some(i => i.id === 'threshold'));
  controller.setProblem(bin);
  controller.setInstrument({ mode: 'threshold', param: 0.5 });
  assert.equal(controller.getState().instrumentReadout.mode, 'threshold');
  assert.ok(lastFrame && lastFrame.instrumentReadout);

  // 3. Concealed readouts never leak exact numerical sums before reveal
  const concealedProb = Content.generate('quadratic', 2, 101, 'vertex');
  concealedProb.scene.concealReadouts = true;
  controller.setProblem(concealedProb);
  controller.setInstrument({ mode: 'riemann', param: 0.5 });
  const hiddenSummary = controller.getState().instrumentReadout.summary;
  assert.match(hiddenSummary, /reveals after checking/i);
  controller.setReveal(true);
  const revealedSummary = controller.getState().instrumentReadout.summary;
  assert.match(revealedSummary, /Trapezium ≈/);

  controller.destroy();
});

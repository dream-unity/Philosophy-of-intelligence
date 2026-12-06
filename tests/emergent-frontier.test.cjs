const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../emergent-mathematics/engine.js');
const Curriculum = require('../emergent-mathematics/curriculum.js');
const EMScene = require('../emergent-mathematics/scenes.js');

function fakeCanvas(width = 720, height = 460) {
  const drawn = { rectangles: [], texts: [], arcs: 0 };
  const ctx = {
    clearRect() {},
    fillRect() {},
    setTransform() {},
    translate() {},
    rotate() {},
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arcTo() {},
    arc() { drawn.arcs++; },
    rect(x, y, w, h) { drawn.rectangles.push([x, y, w, h]); },
    clip() {},
    fill() {},
    stroke() {},
    setLineDash() {},
    measureText(s) { return { width: String(s).length * 7 }; },
    fillText(s) { drawn.texts.push(String(s)); }
  };
  return {
    drawn,
    canvas: {
      width,
      height,
      style: {},
      getContext: () => ctx,
      getBoundingClientRect: () => ({ width, height, left: 0, top: 0 }),
      addEventListener() {},
      removeEventListener() {}
    }
  };
}

test('Synoptic multi-part investigations cover all four domains with exact & ECF grading', () => {
  const domains = [
    { problem: { group: 'Mechanics', sectionId: '9709-4.1' }, expectedId: 'syn-mechanics' },
    { problem: { group: 'Statistics', sectionId: '9709-5.3' }, expectedId: 'syn-stats' },
    { problem: { group: 'Pure', sectionId: '9709-3.7', scene: { kind: 'vectors' } }, expectedId: 'syn-vectors' },
    { problem: { group: 'Pure', sectionId: '9709-1.7' }, expectedId: 'syn-calculus' }
  ];

  for (const { problem, expectedId } of domains) {
    const inv = Engine.buildSynopticInvestigation(problem, 17);
    assert.equal(inv.id, expectedId);
    assert.equal(inv.parts.length, 3);

    // Incomplete submission guard
    const inc = Engine.verifySynopticInvestigation(inv, { a: String(inv.parts[0].exactValue), b: '', c: '1' });
    assert.equal(inc.ok, false);
    assert.equal(inc.kind, 'incomplete');

    // Exact answers pass cleanly
    const exactSub = {};
    for (const p of inv.parts) exactSub[p.id] = String(p.exactValue);
    const exactRes = Engine.verifySynopticInvestigation(inv, exactSub);
    assert.equal(exactRes.ok, true);
    assert.equal(exactRes.exactCount, 3);
    assert.equal(exactRes.ecfCount, 0);

    // Deliberate Part (a) slip + method-consistent downstream Part (b) & (c) => ECF method marks!
    const wrongA = inv.parts[0].exactValue + (expectedId === 'syn-stats' ? 0.5 : 1);
    const prev = { a: wrongA };
    const ecfB = inv.parts[1].ecfEvaluate(prev);
    prev.b = ecfB;
    const ecfC = inv.parts[2].ecfEvaluate(prev);
    const ecfRes = Engine.verifySynopticInvestigation(inv, {
      a: String(wrongA),
      b: String(Number(ecfB.toFixed(4))),
      c: String(Number(ecfC.toFixed(4)))
    });
    assert.equal(ecfRes.ok, false);
    assert.equal(ecfRes.kind, 'ecf');
    assert.equal(ecfRes.parts[0].status, 'wrong');
    assert.equal(ecfRes.parts[1].status, 'ecf');
    assert.equal(ecfRes.parts[2].status, 'ecf');
    assert.equal(ecfRes.ecfCount, 2);
    assert.equal(ecfRes.errorCode, 'ecf-cascade');
  }
});

test('Mind’s Eye builds accurate shape/landmark/slope profiles and grades mental forecasts', () => {
  const archProblem = {
    scene: {
      xMin: 0,
      xMax: 6,
      xLabel: 'Time t (s)',
      curves: [{ fn: t => -t * t + 6 * t + 2 }]
    }
  };
  const ch = Engine.buildMindsEyeChallenge(archProblem, 11);
  assert.equal(ch.trueShape, 'arch-peak');
  assert.ok(Math.abs(ch.trueLandmarkX - 3) <= 0.15);
  assert.equal(ch.trueMidSign, 'flat');

  const inc = Engine.verifyMindsEye(ch, { shape: 'arch-peak', landmarkU: 0.5, midSign: null });
  assert.equal(inc.kind, 'incomplete');

  const hit = Engine.verifyMindsEye(ch, { shape: 'arch-peak', landmarkU: 0.5, midSign: 'flat' });
  assert.equal(hit.ok, true);
  assert.equal(hit.score, 3);
  assert.equal(hit.errorCode, null);

  const miss = Engine.verifyMindsEye(ch, { shape: 'falling', landmarkU: 0.1, midSign: 'rising' });
  assert.equal(miss.ok, false);
  assert.equal(miss.score, 0);
  assert.equal(miss.errorCode, 'mental-model-gap');

  // Monotone rising curve check
  const riseCh = Engine.buildMindsEyeChallenge({
    scene: { xMin: 0, xMax: 4, curves: [{ fn: x => Math.exp(0.5 * x) }] }
  }, 5);
  assert.equal(riseCh.trueShape, 'rising');
  assert.equal(riseCh.trueMidSign, 'rising');
});

test('Parameterised proof builder generates distinct verified proofs across seeds', () => {
  const claims = new Set();
  for (let seed = 0; seed < 12; seed++) {
    const p = Engine.buildProofChallenge({ sectionId: '9231-1.6', group: 'Pure' }, seed);
    assert.equal(p.id, 'proof-induction-sum');
    claims.add(p.claim);
    const allOk = {};
    for (const sl of p.slots) allOk[sl.id] = 'ok';
    const v = Engine.verifyProofBuilder(p, allOk);
    assert.equal(v.ok, true);
  }
  assert.ok(claims.size >= 2, 'Expected multiple parameterised induction proofs across seeds');

  const contraClaims = new Set();
  for (let seed = 0; seed < 12; seed++) {
    const p = Engine.buildProofChallenge({ sectionId: '9709-3.1', group: 'Pure' }, seed);
    contraClaims.add(p.claim);
  }
  assert.ok(contraClaims.size >= 2, 'Expected parameterised irrationality proofs (√2, √3, √5)');
});

test('formatMathHTML safely escapes XSS and typesets fractions, roots, powers, subscripts & symbols', () => {
  const xss = Engine.formatMathHTML('<script>alert(1)</script> x^2 + sqrt(3) + 1/2');
  assert.ok(!xss.includes('<script>'));
  assert.ok(xss.includes('&lt;script&gt;'));
  assert.ok(xss.includes('<sup class="m-sup">2</sup>'));
  assert.ok(xss.includes('class="m-sqrt"'));
  assert.ok(xss.includes('class="m-frac"'));

  const expr = Engine.formatMathHTML('dy/dx >= 0 => x_1 -> pi');
  assert.ok(expr.includes('class="m-frac"'));
  assert.ok(expr.includes('≥'));
  assert.ok(expr.includes('⇒'));
  assert.ok(expr.includes('<sub class="m-sub">1</sub>'));
  assert.ok(expr.includes('→'));
  assert.ok(expr.includes('π'));
});

test('EMScene binds 3D space and Argand plane to scenario givens and preserves clip-rect invariant under Mind’s Eye veil', () => {
  global.requestAnimationFrame = () => 1;
  global.cancelAnimationFrame = () => {};

  // 1. Scenario-bound 3D vectors
  const f1 = fakeCanvas();
  const s1 = EMScene.create(f1.canvas);
  s1.setProblem({
    sectionId: '9709-3.7',
    givens: ['Vector a = (3, 2, −1)', 'Vector b = (1, 2, 2)'],
    scene: {
      kind: 'vectors',
      xMin: 0, xMax: 4, yMin: -2, yMax: 4,
      curves: [{ label: 'Path', fn: x => x }]
    }
  });
  s1.setInstrument({ mode: 'space3d', param: 0.5 });
  const st1 = s1.getState();
  assert.equal(st1.space3dBound, true);
  assert.equal(st1.instrumentReadout.metrics.bound, true);
  assert.equal(st1.instrumentReadout.metrics.dot, 5); // 3*1 + 2*2 + (-1)*2 = 5
  assert.deepEqual(st1.instrumentReadout.metrics.a, [3, 2, -1]);
  assert.deepEqual(st1.instrumentReadout.metrics.b, [1, 2, 2]);
  s1.destroy();

  // 2. Scenario-bound Argand complex number
  const f2 = fakeCanvas();
  const s2 = EMScene.create(f2.canvas);
  s2.setProblem({
    sectionId: '9709-3.9',
    givens: ['z = -2 + (-4)i'],
    scene: {
      kind: 'vectors',
      params: { complex: true },
      xMin: -5, xMax: 5, yMin: -5, yMax: 5,
      curves: [{ label: 'Argand', fn: x => x }]
    }
  });
  s2.setInstrument({ mode: 'argand', param: 0.2 });
  const st2 = s2.getState();
  assert.equal(st2.argandBound, true);
  assert.equal(st2.argandZ.re, -2);
  assert.equal(st2.argandZ.im, -4);
  assert.equal(st2.instrumentReadout.metrics.bound, true);
  s2.destroy();

  // 3. Mind's Eye veil preserves exact single clip-rect invariant
  const f3 = fakeCanvas();
  const s3 = EMScene.create(f3.canvas);
  s3.setProblem({
    sectionId: '9709-1.1',
    givens: ['y = -x^2 + 4x'],
    scene: {
      kind: 'arc',
      xMin: 0, xMax: 4, yMin: 0, yMax: 5,
      curves: [{ label: 'Height', fn: x => -x * x + 4 * x }]
    }
  });
  f3.drawn.rectangles.length = 0;
  f3.drawn.texts.length = 0;
  s3.setVeil({ active: true, predU: 0.4, predText: 'Mental mark: x ≈ 1.60' });
  assert.equal(s3.getState().hasVeil, true);
  assert.equal(f3.drawn.rectangles.length, 1, 'Veil must not add extra ctx.rect() calls outside plot clip');
  assert.ok(f3.drawn.texts.some(t => t.includes('VISUALISATION VEIL')));
  s3.setVeil(null);
  assert.equal(s3.getState().hasVeil, false);
  s3.destroy();
});

test('Curriculum persists synoptic & mindseye modes and frontier diagnostic codes', () => {
  assert.ok(Curriculum.DIAGNOSTIC_META['ecf-cascade']);
  assert.ok(Curriculum.DIAGNOSTIC_META['mental-model-gap']);
  assert.equal(Curriculum.safeRecord({ mode: 'synoptic', outcome: 'clean', level: 2 })?.mode, 'synoptic');
  assert.equal(Curriculum.safeRecord({ mode: 'mindseye', outcome: 'clean', level: 2 })?.mode, 'mindseye');
  assert.equal(Curriculum.safeDiagnosticEntry({ code: 'ecf-cascade', topicId: 'quadratic', mode: 'synoptic' })?.code, 'ecf-cascade');
  assert.equal(Curriculum.safeDiagnosticEntry({ code: 'mental-model-gap', topicId: 'quadratic', mode: 'mindseye' })?.code, 'mental-model-gap');
});

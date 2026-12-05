const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let E, S;
test.before(async () => {
  E = await import('../xyintelligence/engine.mjs');
  S = await import('../xyintelligence/session.mjs');
});

const near = (actual, expected, eps = 1e-8) => assert.ok(Math.abs(actual - expected) <= eps, `${actual} != ${expected}`);
const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
function fixedField(rates = [2, 0, 0, 0, 0, 0], controls = {}) {
  return {
    kind: 'field', id: 'adv-fixture', level: 4,
    channels: pairs.map(([a, b], i) => ({ id: `${a}-${b}`, a, b, kind: 'flow', ...controls[i] })),
    knots: [{ at: 0, rates }, { at: 0.26, rates }, { at: 0.74, rates }, { at: 1, rates }],
    families: ['flow'],
  };
}

test('inhibitor smoothly suppresses flow as its controller rises and fades at boundaries', () => {
  const field = fixedField([2, 0, 0, 0, 0, 0], {
    0: { kind: 'inhibitor', controller: 2, threshold: 1.5, width: 0.5 },
  });
  const low = E.sampleField([1.5, 1.5, 1.0, 2.0], field, 0.5).links[0];
  const mid = E.sampleField([1.5, 1.5, 1.5, 1.5], field, 0.5).links[0];
  const high = E.sampleField([1.5, 1.5, 2.0, 1.0], field, 0.5).links[0];
  near(low.gate, 1);
  near(mid.gate, 0.5);
  near(high.gate, 0);
  assert.ok(low.flux > mid.flux && mid.flux > high.flux);
  // At trial boundaries (p = 0 and p = 1), controller influence fades to zero for continuous joins
  near(E.sampleField([1.5, 1.5, 2.0, 1.0], field, 0).links[0].signedStrength, 2);
  near(E.sampleField([1.5, 1.5, 2.0, 1.0], field, 1).links[0].signedStrength, 2);
});

test('higher-order meta-controller inverts or overrides a lower-order rule continuously', () => {
  const invertedGate = fixedField([2, 0, 0, 0, 0, 0], {
    0: {
      kind: 'gate', controller: 2, threshold: 1.5, width: 0.5,
      metaController: 3, metaThreshold: 1.5, metaWidth: 0.5, metaMode: 'invert',
    },
  });
  // Controller 2 is high (2.0), so base gate is fully open (1.0) when meta-controller 3 is low (1.0)
  const metaLow = E.sampleField([1.5, 1.5, 2.0, 1.0], invertedGate, 0.5).links[0];
  // When meta-controller 3 rises to 2.0, it inverts the gate into an inhibitor -> gain drops to 0.0!
  const metaHigh = E.sampleField([1.0, 1.0, 2.0, 2.0], invertedGate, 0.5).links[0];
  near(metaLow.controlStrength, 1);
  near(metaHigh.controlStrength, 0);

  const dampenedInhibitor = fixedField([2, 0, 0, 0, 0, 0], {
    0: {
      kind: 'inhibitor', controller: 2, threshold: 1.5, width: 0.5,
      metaController: 3, metaThreshold: 1.5, metaWidth: 0.5, metaMode: 'dampen',
    },
  });
  // Controller 2 is high (2.0), clamping the route closed when meta-controller 3 is low (1.0)
  const clamped = E.sampleField([1.5, 1.5, 2.0, 1.0], dampenedInhibitor, 0.5).links[0];
  // When meta-controller 3 rises to 2.0, it overrides the inhibitor back to full unobstructed flow (1.0)
  const overridden = E.sampleField([1.0, 1.0, 2.0, 2.0], dampenedInhibitor, 0.5).links[0];
  near(clamped.controlStrength, 0);
  near(overridden.controlStrength, 1);
});

test('generated streams include inhibitors at level 3+ and higher-order hierarchy rules at level 4', () => {
  const f3 = new Set(), f4 = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    for (let i = 0; i < 10; i++) {
      E.cardAt(seed, i, 3).families.forEach(f => f3.add(f));
      E.cardAt(seed, i, 4).families.forEach(f => f4.add(f));
    }
  }
  assert.ok(f3.has('inhibitor'), 'Level 3 generates inhibitor relationships');
  assert.ok(f4.has('inhibitor'), 'Level 4 generates inhibitor relationships');
  assert.ok(f4.has('hierarchy'), 'Level 4 generates higher-order hierarchy rules');
  assert.ok(f4.has('feedback'), 'Level 4 retains feedback loops');
});

test('six independent dimensions persist across serialize/restore and modulate generation independently', () => {
  const dims = S.normalizeDimensions({
    temporalMemory: 2,
    relationalBreadth: 4,
    relationalDepth: 4,
    planningHorizon: 3,
    strategicFlexibility: 3,
    uncertaintyManagement: 1,
  }, { n: 2, level: 4, horizon: 3 });

  const session = S.createSession({ n: 2, level: 4, horizon: 3, trials: 10 }, 777, { dimensions: dims });
  while (session.index < 2) S.advance(session);
  const forecast = S.getForecast(session, 3);
  // With uncertaintyManagement = 1, the immediate next live pulse (+1) is disclosed as definite
  assert.equal(forecast[1].liveCards.length, 1);
  assert.equal(forecast[1].liveVisibility, 'disclosed');

  const restored = S.restoreSession(S.serializeSession(session));
  assert.ok(restored);
  assert.deepEqual(restored.dimensions, session.dimensions);
  assert.deepEqual(S.getForecast(restored, 3), forecast);
});

test('decision diagnostics distinguish error causes and keep assisted/guided play separate', () => {
  const session = S.createSession({ n: 1, level: 4, horizon: 2, trials: 12 }, 321);
  S.advance(session); // warmup
  // Deliberately omit on trial 2
  S.advance(session);
  assert.deepEqual(session.lastResult.diagnosis.tags, ['omission']);

  // Make an assisted optimal choice on trial 3 — must NOT count in unassisted diagnostics
  const t3 = S.currentTrial(session, { analysis: true });
  S.revealMemory(session);
  S.chooseAction(session, t3.analysis.bestActions[0]);
  S.advance(session);
  assert.equal(session.lastResult.assisted, true);

  // Make suboptimal unassisted choices for remaining trials
  while (session.phase === 'running') {
    const t = S.currentTrial(session, { analysis: true });
    const worst = t.analysis.choices.filter(c => c.valid).sort((a, b) => b.cost - a.cost)[0];
    S.chooseAction(session, worst.action);
    S.advance(session);
  }
  const summary = S.summarize(session);
  assert.equal(summary.diagnostics.omission, 1);
  assert.ok(Object.values(summary.diagnostics).reduce((a, b) => a + b, 0) >= 2);

  // Recommend practice should only analyze completed unassisted sessions
  const guided = S.createSession({ n: 1, level: 4, horizon: 2, trials: 6 }, 555, { guided: true });
  while (guided.phase === 'running') S.advance(guided);
  const guidedSummary = S.summarize(guided);
  const rec = S.recommendPractice([guidedSummary, summary], session.settings, session.dimensions);
  assert.equal(rec.sessionsAnalyzed, 1);
  assert.ok(rec.totalScored === summary.total);
});

test('empirical audit confirms observation, n-back memory, and planning materially affect decisions', () => {
  let total = 0, memoryRel = 0, orderRel = 0, endpointDiff = 0, planDiff = 0, fixedHold = 0;
  for (let seed = 201; seed <= 206; seed++) {
    const s = S.createSession({ n: 1, level: 3, horizon: 2, trials: 10 }, seed);
    while (s.phase === 'running') {
      const tr = S.currentTrial(s, { analysis: true });
      if (!tr.warmup && tr.analysis) {
        total++;
        const best = tr.analysis.bestActions;
        if (best.includes(E.HOLD)) fixedHold++;
        const myopic = E.evaluateChoices(tr.world, tr.forecast.slice(0, 1), tr.goal);
        if (!myopic.bestActions.some(a => best.includes(a))) planDiff++;
        if (E.counterfactualAudit(tr.world, tr.forecast, tr.goal, tr.newCard).relevant) memoryRel++;
        if (E.counterfactualAudit(tr.world, tr.forecast, tr.goal, E.reversedInterior(tr.activeCard)).relevant) orderRel++;
        if (E.counterfactualAudit(tr.world, tr.forecast, tr.goal, E.endpointSnapshotCard(tr.activeCard)).relevant) endpointDiff++;
        S.chooseAction(s, best[0]);
      } else {
        S.chooseAction(s, E.HOLD);
      }
      S.advance(s);
    }
  }
  assert.ok(memoryRel / total >= 0.5, `Memory relevance too low: ${memoryRel}/${total}`);
  assert.ok(orderRel / total >= 0.4, `Temporal order relevance too low: ${orderRel}/${total}`);
  assert.ok(endpointDiff / total >= 0.4, `Endpoint resistance too low: ${endpointDiff}/${total}`);
  assert.ok(planDiff / total >= 0.25, `Non-myopic planning share too low: ${planDiff}/${total}`);
  assert.ok(fixedHold / total <= 0.45, `Fixed Hold policy too effective: ${fixedHold}/${total}`);
});

test('N-tropy 3D sanctuary UI is offline-clean, has no IQ mentions, and all app.mjs DOM IDs exist', () => {
  const root = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'xyintelligence/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'xyintelligence/style.css'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'xyintelligence/app.mjs'), 'utf8');
  const curriculum = fs.readFileSync(path.join(root, 'xyintelligence/curriculum.mjs'), 'utf8');

  const scene = fs.readFileSync(path.join(root, 'xyintelligence/scene.mjs'), 'utf8');

  // Unlisted & noindex constraints preserved
  assert.match(html, /<meta\s+name="robots"\s+content="noindex,nofollow">/i);

  // Strictly zero mentions of IQ in any game descriptions, HTML, or curriculum copy
  assert.ok(!/\bIQ\b/i.test(html), 'index.html must never mention IQ');
  assert.ok(!/\bIQ\b/i.test(curriculum), 'curriculum.mjs must never mention IQ');
  assert.ok(!/\bSun\b|\bMoon\b|\bLeaf\b|\bWave\b/.test(html), 'index.html must use abstract harmonic loci instead of Sun/Moon/Leaf/Wave');

  // Every static ID is unique, and every $('...') call in app.mjs resolves to index.html or dynamic DOM
  const staticIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(staticIds).size, staticIds.length, 'Duplicate IDs in xyintelligence/index.html');
  const staticSet = new Set(staticIds);
  const dynamicSet = new Set([...app.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const refs = [...app.matchAll(/\$\(\s*'([^']+)'\s*\)/g)].map(m => m[1]);
  for (const id of refs) {
    assert.ok(staticSet.has(id) || dynamicSet.has(id), `app.mjs references missing DOM element #${id}`);
  }

  // Offline-clean CSS with 100dvh full-viewport fit, zero backdrop-filter blur over WebGL, and zero external CDN URLs
  assert.ok(!/@import\b/i.test(css), 'style.css must not use external @import');
  assert.ok(!/url\(\s*['"]?https?:/i.test(css), 'style.css must not load external URLs');
  assert.ok(!/backdrop-filter\s*:/i.test(css), 'style.css must avoid backdrop-filter over WebGL');
  assert.match(css, /100dvh/, 'style.css must use 100dvh so bottom controls stay visible on tablet/mobile viewports');

  // Zero square WebGL PointsMaterial artifacts; sculpted 3D directional flow ribbons, send preview arc & unobstructed locus micro-tags
  assert.ok(!/\bPointsMaterial\b/.test(scene), 'scene.mjs must use circular GLSL shaders instead of square PointsMaterial');
  assert.match(scene, /buildRibbonGeometry/, 'scene.mjs must build sculpted 3D flow ribbon meshes instead of 1px lines');
  assert.match(scene, /createFlowRibbonMaterial/, 'scene.mjs must render animated GLSL directional current ribbons');
  assert.match(scene, /previewArc/, 'scene.mjs must render a golden 3D action transfer preview arc on hover/select');
  assert.match(scene, /animAvoidR/, 'scene.mjs must push perimeter micro-tags outside all animation disks');
  assert.ok(!/xy-locus-anchor/.test(scene) && !/xy-locus-anchor/.test(css), 'Bulky opaque .xy-locus-anchor cards must not cover animations');
  assert.match(scene, /xy-locus-micro/, 'scene.mjs must render compact perimeter micro-tags');

  // Explicit clockwise send labels on altar buttons so beginners immediately know what A/F/J/L do
  assert.match(html, /I &rarr; II/, 'Button A must explicitly show I → II clockwise transfer');
  assert.match(html, /II &rarr; III/, 'Button F must explicitly show II → III clockwise transfer');
  assert.match(html, /III &rarr; IV/, 'Button J must explicitly show III → IV clockwise transfer');
  assert.match(html, /IV &rarr; I/, 'Button L must explicitly show IV → I clockwise transfer');

  // Proper session.paused & record.correct integration in app.mjs
  assert.match(app, /session\.paused/, 'app.mjs must read session.paused for pause/resume state');
  assert.match(app, /record\.correct/, 'app.mjs must read record.correct for trial feedback');

  // Visible labeled Settings button, direct Tier switcher, drawer close, beginner primer/coach, live law row, altar meters, and Confirm/End controls
  assert.match(html, /id="drawer-toggle"[\s\S]*?Settings/, 'Settings button must be visibly labeled');
  for (const reqId of [
    'scene-mount', 'play-btn', 'dock-end-btn', 'action-commit', 'settings-drawer', 'drawer-close',
    'top-tier-prev', 'top-tier-open', 'top-tier-next',
    'tier-readout', 'tier-dots', 'form-name', 'trial-counter',
    'action-0', 'action-1', 'action-2', 'action-3', 'action-hold', 'action-stabilize',
    'val-locus-0', 'val-locus-1', 'val-locus-2', 'val-locus-3',
    'bar-locus-0', 'bar-locus-1', 'bar-locus-2', 'bar-locus-3',
    'ready-primer', 'coach-box', 'coach-toggle', 'set-coach',
    'active-rule', 'reserve-bar', 'next-goal', 'inspect-bar',
  ]) {
    assert.ok(staticSet.has(reqId), `index.html missing required sanctuary element #${reqId}`);
  }
});

test('10-tier curriculum enforces full Planning+Strategy+Relational triad on every tier and scales monotonically from beginner Tier 1', async () => {
  const C = await import('../xyintelligence/curriculum.mjs');
  assert.equal(C.DEFAULT_TIER_ID, 1, 'Game must start calmly at Tier 1 · Foundations');
  assert.equal(C.TIERS.length, 10);
  const t1 = C.getTier(1);
  assert.equal(t1.beginnerCoach, true, 'Tier 1 must enable Live Coach by default for beginners');
  assert.ok(t1.seconds >= 20, 'Tier 1 must give beginners an unhurried turn timer (>= 20s)');
  assert.ok(t1.manifold.morphSpeed <= 12, 'Tier 1 must keep 3D crystal motion calm and serene');
  assert.equal(t1.dimensions.relationalBreadth, 1, 'Tier 1 must keep visual flow breadth minimal');
  assert.ok(t1.dimensions.relationalDepth >= 3, 'Tier 1 must activate a real conditional relational rule');

  let prevScore = -Infinity;
  for (const tier of C.TIERS) {
    const score = C.tierComplexityScore(tier);
    assert.ok(score > prevScore, `Tier ${tier.id} complexity (${score}) must strictly exceed previous (${prevScore})`);
    prevScore = score;
    assert.ok(!/\bIQ\b/i.test(tier.name) && !/\bIQ\b/i.test(tier.subtitle));
    // Every single tier must enforce all three cognitive pillars simultaneously
    assert.equal(tier.overlapping, true, `Tier ${tier.id} must enforce overlapping commitments (planning)`);
    assert.equal(tier.constraints, true, `Tier ${tier.id} must enforce ongoing reserve constraints (strategy)`);
    assert.equal(tier.allowStabilize, true, `Tier ${tier.id} must enable Anchor intervention (strategy)`);
    assert.ok(tier.level >= 3, `Tier ${tier.id} must include conditional relational gates/inhibitors (relational reasoning)`);
    assert.ok(tier.manifold.operatorWorlds >= 2, `Tier ${tier.id} must embed simultaneous relational operator animation worlds`);
  }
  // Verify Tier 1 live session actually activates reserve constraint, Anchor readiness, and overlapping nextGoal
  const s1 = S.createSession(
    { n: t1.n, level: t1.level, horizon: t1.horizon, trials: t1.trials, seconds: t1.seconds },
    101,
    { dimensions: t1.dimensions, allowStabilize: t1.allowStabilize, overlapping: t1.overlapping, constraints: t1.constraints, strictObjective: true }
  );
  S.advance(s1);
  const tr2 = S.currentTrial(s1);
  assert.equal(tr2.allowStabilize, true);
  assert.equal(tr2.stabilizeReady, true);
  assert.ok(tr2.goal && tr2.goal.constraint, 'Tier 1 must include an active ongoing reserve constraint');
  S.chooseAction(s1, E.HOLD);
  S.advance(s1);
  const tr3 = S.currentTrial(s1);
  assert.ok(tr3.nextGoal, 'Tier 1 must disclose the overlapping next commitment before handoff');

  assert.equal(C.evaluateTierProgression(3, { scored: 10, accuracy: 88, goalsMet: 4, goals: 5 }).direction, 'up');
  assert.equal(C.evaluateTierProgression(3, { scored: 10, accuracy: 30, goalsMet: 0, goals: 4 }).direction, 'down');
  assert.equal(C.evaluateTierProgression(10, { scored: 10, accuracy: 95, goalsMet: 5, goals: 5 }).direction, 'stay');
});

test('painterly animation engine wraps N-tropy standalone worlds into 400 unique scenes across locus and operator roles', async () => {
  const A = await import('../xyintelligence/animations.mjs');
  assert.equal(A.ANIMATION_CATALOG_SIZE, 400, `Expected 400 painterly N-tropy worlds, got ${A.ANIMATION_CATALOG_SIZE}`);
  assert.equal(typeof A.drawOperatorAnimationFrame, 'function', 'animations.mjs must export drawOperatorAnimationFrame');
  const catalog = A.enumerateAnimationCatalog();
  assert.equal(catalog.length, A.ANIMATION_CATALOG_SIZE);
  const uniqueKeys = new Set(catalog.map(item => item.key));
  assert.equal(uniqueKeys.size, A.ANIMATION_CATALOG_SIZE);

  const d1 = A.resolveAnimationDescriptor({ seed: 42, trialIndex: 3, slot: 1, role: 'locus' });
  const d2 = A.resolveAnimationDescriptor({ seed: 42, trialIndex: 3, slot: 1, role: 'locus' });
  assert.deepEqual(d1, d2);
  assert.ok(d1.ntropyDesc && typeof d1.ntropyDesc.sceneType === 'string');
  assert.ok(d1.palette && typeof d1.palette.frame === 'string' && typeof d1.palette.glow === 'string');
  // Four locus slots + two simultaneous relational operator worlds in the same trial must display distinct worlds
  const four = [0, 1, 2, 3].map(slot => A.resolveAnimationDescriptor({ seed: 42, trialIndex: 3, slot, role: 'locus' }).worldId);
  assert.equal(new Set(four).size, 4, 'All 4 tetrahedral loci must show distinct animated worlds');
  const ops = [0, 1, 2, 3].map(slot => A.resolveAnimationDescriptor({ seed: 42, trialIndex: 3, slot, role: 'conduit', operatorKind: slot % 2 ? 'gate' : 'inhibitor' }).worldId);
  assert.equal(new Set(ops).size, 4, 'Simultaneous relational operator worlds must show distinct animated worlds');
});

test('3D morphing relational manifold preserves finite non-degenerate tetrahedral loci across forms', async () => {
  const M = await import('../xyintelligence/manifold.mjs');
  const bounds = M.TETRAHEDRAL_CELLS.map(M.cellIndexToBounds);
  const centers = bounds.map(b => M.cellBoundsCenter(b));
  for (const t of [0, 3.2, 6.8, 12.5, 22.1, 48.0, 95.3]) {
    const metrics = M.sampleManifoldMetrics(t);
    assert.ok(typeof metrics.formLabel === 'string' && metrics.formLabel.length > 2);
    assert.ok(Number.isFinite(metrics.curvature) && Number.isFinite(metrics.twist));
    const morphed = centers.map(c => M.evaluateMorphPoint(c[0], c[1], c[2], t, [0, 0, 0]));
    for (let i = 0; i < morphed.length; i += 1) {
      assert.ok(morphed[i].every(Number.isFinite), `Non-finite locus coord at t=${t}`);
      for (let j = i + 1; j < morphed.length; j += 1) {
        const dist = Math.hypot(
          morphed[i][0] - morphed[j][0],
          morphed[i][1] - morphed[j][1],
          morphed[i][2] - morphed[j][2]
        );
        assert.ok(dist > 0.35, `Tetrahedral loci collapsed too closely (${dist}) at t=${t}`);
      }
    }
  }
});

test('within-trial control migration (handoffTo) smoothly shifts authority from controller A to B', () => {
  const field = fixedField([2, 0, 0, 0, 0, 0], {
    0: { kind: 'gate', controller: 2, handoffTo: 3, threshold: 1.5, width: 0.5 },
  });
  // Node 2 is high (2.5 -> open), Node 3 is low (0.5 -> closed).
  // Compare symmetric envelope instants p=0.30 and p=0.70 (identical sin²(πp) envelope):
  // early on Node 2 governs (high gain); late on authority has migrated to Node 3 (low gain)!
  const world = [1.5, 1.5, 2.5, 0.5];
  const early = E.sampleField(world, field, 0.3).links[0];
  const mid = E.sampleField(world, field, 0.5).links[0];
  const late = E.sampleField(world, field, 0.7).links[0];
  assert.ok(early.handoffWeight < 0.15 && mid.handoffWeight > 0.45 && mid.handoffWeight < 0.55 && late.handoffWeight > 0.85);
  assert.ok(early.controlStrength > 0.9 && late.controlStrength < 0.45);
  assert.ok(early.flux > late.flux * 1.8);
});

test('within-trial polarity morph (morphToKind) transitions smoothly between gate and inhibitor', () => {
  const field = fixedField([2, 0, 0, 0, 0, 0], {
    0: { kind: 'gate', morphToKind: 'inhibitor', controller: 2, threshold: 1.5, width: 0.5 },
  });
  // Controller 2 is high (2.5): at symmetric p=0.30 vs p=0.70, gate opens early and clamps late!
  const world = [1.5, 1.5, 2.5, 0.5];
  const early = E.sampleField(world, field, 0.3).links[0];
  const late = E.sampleField(world, field, 0.7).links[0];
  assert.ok(early.morphWeight < 0.15 && late.morphWeight > 0.85);
  assert.ok(early.controlStrength > 0.9 && late.controlStrength < 0.45);
  assert.ok(early.flux > late.flux * 1.8);
});

test('Anchor (STABILIZE) dampens harsh echoes, enforces 1-trial cooldown, and serializes canonically', () => {
  const field = fixedField([3.2, -1.2, 0, 0, 0, 0]);
  const start = [2.5, 0.5, 2.0, 1.0];
  const normalDouble = E.stepWorld(start, E.HOLD, field, { type: 'double' });
  const anchored = E.stepWorld(start, E.STABILIZE, field, { type: 'double' }, { canStabilize: true });
  assert.equal(anchored.stabilized, true);
  assert.equal(anchored.effectiveModifier.type, 'stabilized');
  // Anchored echo causes far less total charge movement than a double surge
  const l1 = w => w.reduce((sum, v, i) => sum + Math.abs(v - start[i]), 0);
  assert.ok(l1(anchored.world) < l1(normalDouble.world) * 0.45);

  const session = S.createSession({ n: 1, level: 3, horizon: 2, trials: 10 }, 404, {
    allowStabilize: true, overlapping: true, constraints: true, strictObjective: true,
  });
  S.advance(session); // warmup
  assert.equal(S.currentTrial(session).stabilizeReady, true);
  assert.equal(S.chooseAction(session, E.STABILIZE), true);
  S.advance(session);
  assert.equal(session.lastResult.stabilized, true);
  // Immediately on 1-trial cooldown!
  assert.equal(S.currentTrial(session).stabilizeReady, false);
  assert.equal(S.chooseAction(session, E.STABILIZE), false);

  // Restore preserves allowStabilize and exact cooldown state!
  const restored = S.restoreSession(S.serializeSession(session));
  assert.ok(restored);
  assert.equal(restored.allowStabilize, true);
  assert.equal(restored.stabilizeReady, false);
  assert.equal(S.chooseAction(restored, E.STABILIZE), false);

  // After one non-stabilize pulse, cooldown clears
  S.chooseAction(session, E.HOLD);
  S.advance(session);
  assert.equal(S.currentTrial(session).stabilizeReady, true);
  assert.equal(S.chooseAction(session, E.STABILIZE), true);
});

test('overlapping commitments disclose nextGoal early and promote it unchanged without regenerating around poor play', () => {
  const session = S.createSession({ n: 1, level: 3, horizon: 2, trials: 10 }, 818, {
    overlapping: true, constraints: true, allowStabilize: true, strictObjective: true,
  });
  S.advance(session); // pulse 1 (warmup) -> pulse 2 (goalStart=1, goalEnd=2)
  assert.ok(session.goal);
  // Play pulse 2 deliberately poorly
  const t2 = S.currentTrial(session, { analysis: true });
  const worst = t2.analysis.choices.filter(c => c.valid).sort((a, b) => b.cost - a.cost)[0];
  S.chooseAction(session, worst.action);
  S.advance(session); // now on pulse 3 (index=2 === goalEnd), nextGoal MUST be disclosed!

  const t3 = S.currentTrial(session);
  assert.ok(t3.nextGoal, 'Approaching commitment must be disclosed before current commitment ends');
  const disclosedSnapshot = JSON.stringify(t3.nextGoal);
  const disclosedEnd = t3.nextGoalEnd;

  // Deliberately sabotage pulse 3 as well before handoff
  S.chooseAction(session, E.HOLD);
  S.advance(session); // now on pulse 4 (index=3): nextGoal MUST have promoted unchanged!
  assert.equal(JSON.stringify(session.goal), disclosedSnapshot, 'Binding overlapping commitment must promote unchanged');
  assert.equal(session.goalEnd, disclosedEnd);
});

test('ongoing constraints, inferElementRoles, and explainContrast work coherently', () => {
  const world = [2.2, 1.4, 1.6, 0.8];
  const goal = {
    conditions: [{ node: 0, op: 'band', low: 2.0, high: 2.6, value: 2.3 }],
    constraint: { node: 3, op: 'min', value: 1.2 },
    horizon: 2,
    tolerance: E.GOAL_TOLERANCE,
  };
  assert.equal(E.scoreConstraint(world, goal).met, false);
  assert.equal(E.scoreConstraint([1.8, 1.4, 1.4, 1.4], goal).met, true);
  assert.match(E.describeConstraint(goal.constraint), /Wave ≥ 1\.2/);

  const field = fixedField([2, 0, 0, 0, 0, 0], {
    0: { kind: 'gate', controller: 2, threshold: 1.5, width: 0.5, metaController: 1, metaThreshold: 1.5, metaWidth: 0.5, metaMode: 'invert' },
  });
  const sample = E.sampleField([1.8, 1.4, 1.4, 1.4], field, 0.5);
  const roles = E.inferElementRoles(sample, { goal });
  assert.equal(roles[1], 'Meta-rule');
  assert.equal(roles[2], 'Controller');
  assert.equal(roles[3], 'Reserve');
  assert.equal(roles[0], 'Receiver');

  const s = S.createSession({ n: 1, level: 2, horizon: 2, trials: 8 }, 909, { guided: true, overlapping: true });
  S.advance(s);
  const tr = S.currentTrial(s, { analysis: true });
  const contrast = S.explainContrast(tr.world, tr.forecast, tr.goal, tr.analysis);
  assert.ok(contrast && typeof contrast.text === 'string' && contrast.text.length > 15);
});


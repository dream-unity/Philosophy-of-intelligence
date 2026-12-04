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

test('opening screen is unobstructed, style.css is offline-clean, and all app.mjs DOM IDs exist', () => {
  const root = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'xyintelligence/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'xyintelligence/style.css'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'xyintelligence/app.mjs'), 'utf8');

  // Unlisted & noindex constraints preserved
  assert.match(html, /<meta\s+name="robots"\s+content="noindex,nofollow">/i);

  // Welcome-overlay clutter completely removed
  for (const removedId of ['welcome-overlay', 'start-btn', 'tutorial-btn', 'quick-n', 'quick-level', 'quick-horizon']) {
    assert.ok(!html.includes(`id="${removedId}"`), `index.html must not contain removed #${removedId}`);
    assert.ok(!app.includes(`'${removedId}'`), `app.mjs must not reference removed #${removedId}`);
  }

  // Every static ID is unique, and every $('...') call in app.mjs resolves to index.html or dynamic help DOM
  const staticIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(staticIds).size, staticIds.length, 'Duplicate IDs in xyintelligence/index.html');
  const staticSet = new Set(staticIds);
  const dynamicSet = new Set([...app.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const refs = [...app.matchAll(/\$\(\s*'([^']+)'\s*\)/g)].map(m => m[1]);
  for (const id of refs) {
    assert.ok(staticSet.has(id) || dynamicSet.has(id), `app.mjs references missing DOM element #${id}`);
  }

  // CSS exists, has no external imports/urls, and hides active HUD in idle state
  assert.ok(!/@import\b/i.test(css), 'style.css must not use external @import');
  assert.ok(!/url\(\s*['"]?https?:/i.test(css), 'style.css must not load external URLs');
  assert.match(css, /body\[data-phase="idle"\][\s\S]*\.observation-hud/);
  assert.match(css, /body\[data-phase="idle"\][\s\S]*\.dock-primary/);
});

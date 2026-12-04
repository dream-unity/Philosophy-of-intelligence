const test = require('node:test');
const assert = require('node:assert/strict');
const apiPromise = import('../xyintelligence/session.mjs');
const enginePromise = import('../xyintelligence/engine.mjs');

function enterScored(api, session) {
  while (session.index < session.settings.n) api.advance(session);
  assert.equal(session.phase, 'running');
  assert.equal(api.currentTrial(session).warmup, false);
}
function complete(api, session, correctCount = Infinity) {
  let answered = 0;
  while (session.phase === 'running') {
    const trial = api.currentTrial(session);
    if (!trial.warmup && answered < correctCount) {
      assert.equal(api.chooseAction(session, trial.analysis.bestActions[0]), true);
      answered += 1;
    }
    assert.equal(api.advance(session), true);
  }
}

test('memory, reasoning, planning horizon and cadence are independently bounded', async () => {
  const api = await apiPromise;
  assert.deepEqual(api.normalizeSettings(), api.DEFAULT_SETTINGS);
  assert.deepEqual(api.normalizeSettings({ n: 9, level: -1, horizon: 10, seconds: 0, trials: 500, sound: false,
    volume: 130, motion: false, adaptive: false, practice: false }), {
    n: 5, level: 1, horizon: 4, seconds: 6, trials: 120, sound: false,
    volume: 100, motion: false, adaptive: false, practice: false,
  });
  assert.equal(api.normalizeSettings({ seconds: 7.5 }).seconds, 7.5);
  assert.equal(api.normalizeSettings({ n: NaN, sound: 'false' }).sound, true);
  assert.equal(api.createSession({ n: 1, horizon: 4 }).settings.horizon, 4);
});

test('every interval is one trial: encoding and exact n-back action share one running state', async () => {
  const api = await apiPromise;
  for (let n = 1; n <= 5; n++) {
    const session = api.createSession({ n, trials: 12, horizon: 2 }, 913 + n);
    const announced = [];
    for (let index = 0; index < 12; index++) {
      const trial = api.currentTrial(session);
      assert.equal(trial.index, index);
      assert.equal(trial.pulse, index + 1);
      assert.equal(session.phase, 'running');
      announced.push(trial.newCard);
      if (index < n) {
        assert.equal(trial.warmup, true);
        assert.equal(trial.activeCard, null);
        assert.equal(trial.analysis, null);
      } else {
        assert.equal(trial.warmup, false);
        assert.equal(trial.activeCard, announced[index - n]);
        assert.equal(trial.sourceIndex, index - n);
        assert.equal(api.chooseAction(session, trial.analysis.bestActions[0]), true);
      }
      assert.equal(api.tick(session, session.settings.seconds * 1000), true);
      assert.equal(session.history.length, index + 1);
      assert.equal(session.index, index + 1);
    }
    assert.equal(session.phase, 'results');
    assert.equal(session.history.filter(r => !r.warmup).length, 12 - n);
    assert.equal(api.summarize(session).accuracy, 100);
  }
});

test('live programme, one intervention and remembered echo carry into the next trial', async () => {
  const api = await apiPromise, engine = await enginePromise;
  const session = api.createSession({ n: 1, level: 4, horizon: 4, trials: 12 }, 91241);
  while (session.phase === 'running') {
    const trial = api.currentTrial(session);
    const live = engine.applyProgramme(trial.world, trial.newCard);
    const action = engine.ACTIONS.find(a => engine.legalAction(live.world, a));
    api.chooseAction(session, action);
    const expected = engine.stepWorld(live.world, action, trial.activeCard, trial.modifier);
    api.advance(session);
    assert.deepEqual(session.world, expected.world);
    assert.deepEqual(session.lastResult.liveBefore, trial.world);
    assert.deepEqual(session.lastResult.liveAfter, live.world);
    assert.deepEqual(session.lastResult.before, live.world);
    assert.deepEqual(session.lastResult.after, expected.world);
    assert.deepEqual(session.lastResult.flows, expected.flows);
    assert.equal(session.world.reduce((a, b) => a + b, 0), 6);
    if (session.phase === 'running') assert.deepEqual(api.currentTrial(session).world, expected.world);
  }
});

test('selection changes until the deadline without executing or revealing the remembered flow', async () => {
  const api = await apiPromise, engine = await enginePromise;
  const session = api.createSession({ n: 1 }, 51);
  enterScored(api, session);
  const before = [...session.world];
  const legal = engine.ACTIONS.filter(a => engine.legalAction(before, a));
  assert.equal(api.chooseAction(session, legal[0]), true);
  assert.equal(api.chooseAction(session, legal.at(-1)), true);
  assert.equal(session.selected, legal.at(-1));
  assert.deepEqual(session.world, before);
  assert.equal(session.history.length, 1);
  assert.equal(api.chooseAction(session, 99), false);
  assert.equal(api.clearAction(session), true);
  assert.equal(session.selected, null);
  assert.equal(api.clearAction(session), false);
});

test('paused clocks and long gaps cannot create phantom missed trials or duplicate settlements', async () => {
  const api = await apiPromise;
  const session = api.createSession({ seconds: 6 }, 810);
  assert.equal(api.tick(session, 1200), false);
  assert.equal(session.remainingMs, 4800);
  api.pauseSession(session);
  assert.equal(api.tick(session, 600000), false);
  assert.equal(api.advance(session), false);
  assert.equal(api.chooseAction(session, -1), false);
  assert.equal(session.remainingMs, 4800);
  api.resumeSession(session);
  assert.equal(api.tick(session, 600000), true);
  assert.equal(session.index, 1);
  assert.equal(session.remainingMs, 6000);
  assert.equal(session.history.length, 1);
  assert.equal(api.tick(session, 0), false);
  assert.equal(api.tick(session, NaN), false);
  assert.equal(session.history.length, 1);
});

test('deadline submission opens the next response window immediately, retaining feedback as data only', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 1, seconds: 6, trials: 8 }, 88);
  enterScored(api, session);
  const index = session.index;
  api.chooseAction(session, api.currentTrial(session).analysis.bestActions[0]);
  assert.equal(api.tick(session, 5999), false);
  assert.equal(api.tick(session, 1), true);
  assert.equal(session.lastResult.correct, true);
  assert.equal(session.lastResult.reason, 'timer');
  assert.equal(session.index, index + 1);
  assert.equal(session.phase, 'running');
  assert.equal(session.selected, null);
  assert.equal(session.remainingMs, 6000);
  assert.notEqual(api.currentTrial(session).newCard, session.lastResult.newCard);
});

test('forecasts correlate live appearances and later echoes by programme identity', async () => {
  const api = await apiPromise, engine = await enginePromise;
  const session = api.createSession({ n: 1, level: 3, horizon: 4 }, 6789);
  enterScored(api, session);
  const index = session.index;
  const forecast = api.getForecast(session, 4);
  assert.equal(forecast[0].sourceIndex, index - 1);
  assert.equal(forecast[0].liveId, index);
  assert.equal(forecast[0].echoId, index - 1);
  assert.equal(forecast[0].liveCards.length, 1);
  assert.equal(forecast[0].liveCards[0].stages.length, 3);
  assert.equal(forecast[1].liveCards.length, 2);
  assert.equal(forecast[2].echoId, forecast[1].liveId);
  assert.deepEqual(forecast[2].cards, forecast[1].liveCards);
  assert.equal(forecast[0].visibility, 'remembered');
  assert.equal(forecast[1].visibility, 'current');
  for (let j = 2; j < 4; j++) {
    assert.equal(forecast[j].known, false);
    assert.equal(forecast[j].visibility, 'possible');
    assert.equal(forecast[j].cards.length, 2);
    assert.equal(forecast[j].revealAt, j - 1);
    const actual = api.relationAt(session, forecast[j].sourceIndex);
    assert.ok(forecast[j].cards.some(card => engine.cardFingerprint(card) === engine.cardFingerprint(actual)));
  }
  api.advance(session);
  const next = api.getForecast(session, 3);
  assert.equal(next[1].sourceIndex, forecast[2].sourceIndex);
  assert.equal(next[1].cards.length, 1);
  assert.equal(next[1].visibility, 'current');
  assert.ok(forecast[2].cards.some(card => engine.cardFingerprint(card) === engine.cardFingerprint(next[1].cards[0])));
});

test('an omission physically holds but never earns a strong decision, including when Hold is optimal', async () => {
  const api = await apiPromise;
  let omittedOptimalHold = false;
  for (let seed = 1; seed <= 20 && !omittedOptimalHold; seed++) {
    const session = api.createSession({ n: 1, trials: 8 }, seed);
    enterScored(api, session);
    while (session.phase === 'running') {
      const trial = api.currentTrial(session);
      const holdOptimal = trial.analysis.bestActions.includes(-1);
      api.advance(session);
      assert.equal(session.lastResult.action, null);
      assert.equal(session.lastResult.appliedAction, -1);
      assert.equal(session.lastResult.omission, true);
      assert.equal(session.lastResult.correct, false);
      if (holdOptimal) { omittedOptimalHold = true; break; }
    }
  }
  assert.equal(omittedOptimalHold, true);
});

test('all equally best legal actions are accepted without imposing an arbitrary answer', async () => {
  const api = await apiPromise;
  let found = false;
  for (let seed = 1; seed <= 30 && !found; seed++) {
    const session = api.createSession({ n: 1, trials: 10, horizon: 3 }, seed * 61);
    enterScored(api, session);
    while (session.phase === 'running') {
      const trial = api.currentTrial(session);
      if (trial.analysis.bestActions.length > 1) {
        found = true;
        const saved = api.serializeSession(session);
        for (const action of trial.analysis.bestActions) {
          const branch = api.restoreSession(saved);
          assert.ok(branch);
          api.resumeSession(branch);
          assert.equal(api.chooseAction(branch, action), true);
          api.advance(branch);
          assert.equal(branch.lastResult.correct, true);
        }
        break;
      }
      api.advance(session);
    }
  }
  assert.equal(found, true, 'The natural generated stream contains tied optimal decisions.');
});

test('goals persist to their deadline and a mistake never resets either the goal or the carried world', async () => {
  const api = await apiPromise;
  let found = false;
  for (let seed = 1; seed <= 40 && !found; seed++) {
    const session = api.createSession({ n: 1, level: 3, horizon: 4, trials: 12 }, seed * 47);
    enterScored(api, session);
    const trial = api.currentTrial(session);
    const bad = trial.analysis.choices.find(c => c.valid && c.terminalCost > 0);
    if (!bad || trial.goalRemaining < 2) continue;
    const goal = session.goal;
    const deadline = session.goalEnd;
    api.chooseAction(session, bad.action);
    api.advance(session);
    assert.equal(session.goal, goal);
    assert.equal(session.goalEnd, deadline);
    assert.deepEqual(session.world, session.lastResult.after);
    const repair = api.currentTrial(session);
    // A formerly uncertain order can turn out favourably. Only an actually
    // unreachable carried state establishes the repair case below.
    if (repair.analysis.reachable) continue;
    found = true;
    assert.equal(repair.analysis.reachable, false);
    assert.ok(repair.analysis.bestActions.length > 0);
    api.chooseAction(session, repair.analysis.bestActions[0]);
    api.advance(session);
    assert.equal(session.lastResult.correct, true);
    assert.equal(session.lastResult.reachableBefore, false);
  }
  assert.equal(found, true);
});

test('new goals are solvable from the actual carried state, including after earlier misses', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 1, level: 4, horizon: 4, trials: 20 }, 9149);
  let goalsSeen = 0;
  while (session.phase === 'running') {
    const trial = api.currentTrial(session);
    if (!trial.warmup && session.index === session.goalStart) {
      assert.equal(trial.analysis.reachable, true);
      assert.equal(session.goalEnd, session.goalStart + session.goal.horizon - 1);
      assert.ok(session.goalEnd < session.settings.trials);
      goalsSeen++;
    }
    api.advance(session);
  }
  assert.ok(goalsSeen >= 4);
  assert.equal(session.goals.length, goalsSeen);
});

test('assistance and guided play are separate from independent scoring and progression', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 1, trials: 6 }, 91);
  enterScored(api, session);
  assert.equal(api.revealMemory(session), true);
  api.chooseAction(session, api.currentTrial(session).analysis.bestActions[0]);
  api.advance(session);
  assert.equal(session.lastResult.correct, true);
  assert.equal(session.lastResult.independent, false);
  assert.equal(session.lastResult.assisted, true);
  assert.equal(session.assisted, false);
  assert.equal(api.summarize(session).hits, 0);
  const guided = api.createSession({ n: 2, trials: 8 }, 12, { guided: true });
  complete(api, guided);
  const summary = api.summarize(guided);
  assert.equal(summary.correct, 6);
  assert.equal(summary.hits, 0);
  assert.equal(summary.guided, true);
  assert.equal(summary.nextN, 2);
});

test('75% promotes, 35% holds, below35% demotes; ending early never changes N', async () => {
  const api = await apiPromise;
  for (const [hits, nextN] of [[15, 3], [7, 2], [6, 1]]) {
    const session = api.createSession({ n: 2, trials: 22, horizon: 2 }, 213 + hits);
    complete(api, session, hits);
    assert.equal(api.summarize(session).hits, hits);
    assert.equal(api.summarize(session).nextN, nextN);
  }
  const early = api.createSession({ n: 3 }, 987);
  enterScored(api, early);
  api.chooseAction(early, api.currentTrial(early).analysis.bestActions[0]);
  api.advance(early);
  const world = [...early.world], count = early.history.length;
  api.chooseAction(early, api.currentTrial(early).analysis.bestActions[0]);
  api.endSession(early);
  assert.equal(early.history.length, count);
  assert.deepEqual(early.world, world);
  assert.equal(api.summarize(early).nextN, 3);
  assert.equal(early.completed, false);
});

test('restoration replays exact cards, worlds, objectives and scores; an active save resumes paused', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 2, level: 4, horizon: 4, trials: 16, seconds: 7.5 }, 1648);
  while (session.index < 9) {
    const trial = api.currentTrial(session);
    if (trial.analysis) api.chooseAction(session, trial.analysis.bestActions[0]);
    api.advance(session);
  }
  api.revealMemory(session);
  api.chooseAction(session, api.currentTrial(session).analysis.bestActions[0]);
  api.tick(session, 4567);
  const restored = api.restoreSession(api.serializeSession(session));
  assert.ok(restored);
  assert.equal(restored.paused, true);
  assert.equal(restored.remainingMs, session.remainingMs);
  assert.equal(restored.selected, session.selected);
  assert.equal(restored.assisted, true);
  assert.deepEqual(restored.world, session.world);
  assert.deepEqual(restored.goal, session.goal);
  assert.equal(restored.goalEnd, session.goalEnd);
  assert.deepEqual(restored.history, session.history);
  assert.deepEqual(api.currentTrial(restored).forecast, api.currentTrial(session).forecast);
  api.resumeSession(restored);
  api.advance(restored);
  api.advance(session);
  assert.deepEqual(restored.world, session.world);
  assert.deepEqual(restored.lastResult, session.lastResult);
});

test('canonical saves ignore forged scores and reject inconsistent temporal or action input', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 1, trials: 8 }, 45);
  for (let i = 0; i < 4; i++) api.advance(session);
  const valid = JSON.parse(api.serializeSession(session));
  const forged = structuredClone(valid);
  forged.world = [4, 4, 4, 4];
  forged.accuracy = 100;
  forged.history.forEach(r => { r.correct = true; r.independent = true; });
  const restored = api.restoreSession(forged);
  assert.ok(restored);
  assert.equal(api.summarize(restored).accuracy, 0);
  assert.deepEqual(restored.world, session.world);
  for (const alter of [
    r => { r.version = 1; }, r => { r.index++; }, r => { r.remainingMs = -1; },
    r => { r.settings.n = 999; }, r => { r.selected = 9; },
    r => { r.history[0].action = '0'; }, r => { r.phase = 'feedback'; },
  ]) {
    const bad = structuredClone(valid); alter(bad);
    assert.equal(api.restoreSession(bad), null);
  }
});

test('completed and aborted sessions restore without replaying progression or inventing pending actions', async () => {
  const api = await apiPromise;
  const completeSession = api.createSession({ n: 1, trials: 6 }, 987);
  complete(api, completeSession);
  const a = api.restoreSession(api.serializeSession(completeSession));
  assert.ok(a);
  assert.equal(a.phase, 'results');
  assert.equal(a.completed, true);
  assert.deepEqual(api.summarize(a), api.summarize(completeSession));
  assert.equal(api.tick(a, 9000), false);
  assert.equal(api.advance(a), false);
  const stopped = api.createSession({ n: 3 }, 1928);
  api.advance(stopped); api.endSession(stopped);
  const b = api.restoreSession(api.serializeSession(stopped));
  assert.ok(b);
  assert.equal(b.completed, false);
  assert.equal(b.history.length, 1);
  assert.equal(api.summarize(b).total, 0);
});

test('family evidence counts only explicit unassisted decisions, not omissions or reminders', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 1, level: 1, trials: 6 }, 83);
  enterScored(api, session);
  api.chooseAction(session, api.currentTrial(session).analysis.bestActions[0]); api.advance(session);
  api.revealMemory(session);
  api.chooseAction(session, api.currentTrial(session).analysis.bestActions[0]); api.advance(session);
  api.advance(session);
  const family = api.summarize(session).families.transfer;
  assert.equal(family.total, 3);
  assert.equal(family.attempted, 1);
  assert.equal(family.attemptedCorrect, 1);
  assert.equal(family.assisted, 1);
  assert.equal(family.omissions, 1);
});

test('the same response window contains three changing causal phases and real charge evolution', async () => {
  const api = await apiPromise, engine = await enginePromise;
  let sawPhysicalFlow = false;
  for (let seed = 10; seed < 25; seed++) {
    const session = api.createSession({ seconds: 10, level: 3 }, seed);
    const start = api.currentTrial(session);
    const snapshots = [];
    for (const target of [0.10, 0.45, 0.85]) {
      const elapsed = session.settings.seconds * 1000 - session.remainingMs;
      assert.equal(api.tick(session, target * 10000 - elapsed), false);
      const trial = api.currentTrial(session);
      snapshots.push(trial);
      assert.equal(trial.index, start.index);
      assert.equal(session.history.length, 0);
      assert.equal(session.phase, 'running');
      assert.equal(api.chooseAction(session, engine.HOLD), true);
      assert.ok(engine.isValidWorld(session.world));
    }
    assert.deepEqual(snapshots.map(t => t.livePhase), [0, 1, 2]);
    assert.deepEqual(snapshots.map(t => t.liveExecuted), [0, 1, 2]);
    assert.equal(new Set(snapshots.map(t => engine.cardFingerprint(t.liveCard))).size, 3);
    const firstTwo = { ...start.newCard, stages: start.newCard.stages.slice(0, 2) };
    assert.deepEqual(session.world, engine.applyProgramme(start.world, firstTwo).world);
    assert.equal(snapshots[2].liveObservationComplete, false);
    sawPhysicalFlow ||= session.liveFlows.length > 0;
    api.tick(session, 400);
    assert.equal(api.currentTrial(session).liveObservationComplete, true);
    assert.equal(session.liveExecuted, 3);
    assert.equal(session.history.length, 0);
    assert.equal(api.currentTrial(session).forecast.length, 0);
  }
  assert.equal(sawPhysicalFlow, true, 'At least one carried world changes before any trial boundary.');
});

test('each live stage executes exactly once and its before-state remains available for causal rendering', async () => {
  const api = await apiPromise, engine = await enginePromise;
  const session = api.createSession({ seconds: 10, level: 4 }, 741);
  const initial = [...session.world];
  const programme = api.currentTrial(session).newCard;
  api.tick(session, 2400);
  assert.equal(session.liveExecuted, 1);
  assert.equal(session.lastLiveEvents.length, 1);
  assert.deepEqual(api.currentTrial(session).liveBefore, initial);
  const afterFirst = [...session.world];
  api.tick(session, 100);
  assert.deepEqual(session.world, afterFirst);
  assert.equal(session.lastLiveEvents.length, 0);
  assert.equal(session.liveEvents.length, 1);
  api.pauseSession(session);
  api.tick(session, 60000);
  assert.equal(session.liveExecuted, 1);
  assert.deepEqual(session.world, afterFirst);
  api.resumeSession(session);
  api.tick(session, 700);
  assert.equal(session.livePhase, 1);
  assert.deepEqual(api.currentTrial(session).liveBefore, afterFirst);
  api.tick(session, 5900);
  assert.equal(session.index, 0);
  assert.equal(session.liveExecuted, 3);
  assert.equal(session.lastLiveEvents.length, 2);
  assert.deepEqual(session.world, engine.applyProgramme(initial, programme).world);
  assert.equal(new Set(session.liveEvents.map(e => e.stage)).size, 3);
  api.tick(session, 10000);
  assert.equal(session.index, 1);
  assert.equal(session.history.length, 1);
  assert.equal(session.lastResult.liveEvents.length, 3);
  assert.equal(session.liveExecuted, 0);
  assert.equal(session.remainingMs, 10000);
});

test('remaining-live forecasts do not replay observed stages or change the end-of-trial decision objective', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 1, level: 3, horizon: 3, seconds: 10 }, 1062);
  enterScored(api, session);
  const initial = api.currentTrial(session);
  const best = initial.analysis.bestActions;
  const bestCost = initial.analysis.bestCost;
  for (const target of [0.25, 0.60, 0.90]) {
    const elapsed = 10000 - session.remainingMs;
    api.tick(session, target * 10000 - elapsed);
    const trial = api.currentTrial(session);
    assert.equal(trial.forecast[0].liveCards[0].stages.length, 3 - session.liveExecuted);
    assert.deepEqual(trial.analysis.bestActions, best);
    assert.equal(trial.analysis.bestCost, bestCost);
    assert.equal(session.goal, initial.goal);
  }
});

test('a currently blocked reservoir can be selected prospectively and become legal before commitment', async () => {
  const api = await apiPromise, engine = await enginePromise;
  let found = false;
  for (let seed = 1; seed < 200 && !found; seed++) {
    const session = api.createSession({ level: 3, seconds: 10 }, seed);
    const programme = api.currentTrial(session).newCard;
    const endLive = engine.applyProgramme(session.world, programme).world;
    const action = [0, 1, 2, 3].find(a => !engine.legalAction(session.world, a) && engine.legalAction(endLive, a));
    if (action === undefined) continue;
    found = true;
    assert.equal(api.chooseAction(session, action), true);
    assert.equal(api.currentTrial(session).selectedBlockedNow, true);
    api.tick(session, 9000);
    assert.equal(session.selected, action);
    assert.equal(api.currentTrial(session).selectedBlockedNow, false);
    api.tick(session, 1000);
    assert.equal(session.lastResult.valid, true);
    assert.equal(session.lastResult.blocked, false);
    assert.equal(session.lastResult.omission, false);
  }
  assert.equal(found, true);
});

test('a selected send blocked at commitment is distinct from Hold and omission and cannot score', async () => {
  const api = await apiPromise, engine = await enginePromise;
  let found = false;
  for (let seed = 1; seed < 100 && !found; seed++) {
    const session = api.createSession({ n: 1, level: 3, seconds: 10 }, seed);
    enterScored(api, session);
    const trial = api.currentTrial(session);
    const endLive = engine.applyProgramme(session.world, trial.newCard).world;
    const action = [0, 1, 2, 3].find(a => !engine.legalAction(endLive, a));
    if (action === undefined) continue;
    found = true;
    assert.equal(api.chooseAction(session, action), true);
    api.advance(session);
    assert.equal(session.lastResult.action, action);
    assert.equal(session.lastResult.appliedAction, action);
    assert.equal(session.lastResult.blocked, true);
    assert.equal(session.lastResult.omission, false);
    assert.equal(session.lastResult.correct, false);
    assert.equal(session.lastResult.valid, false);
  }
  assert.equal(found, true);
});

test('partial live evolution restores canonically and resumes without replaying completed stages', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 1, level: 4, seconds: 10, horizon: 3 }, 441);
  enterScored(api, session);
  api.chooseAction(session, 2);
  api.tick(session, 6100);
  assert.equal(session.liveExecuted, 2);
  const restored = api.restoreSession(api.serializeSession(session));
  assert.ok(restored);
  assert.equal(restored.paused, true);
  assert.equal(restored.liveExecuted, 2);
  assert.equal(restored.livePhase, session.livePhase);
  assert.deepEqual(restored.world, session.world);
  assert.deepEqual(restored.liveEvents, session.liveEvents);
  assert.equal(restored.lastLiveEvents.length, 0);
  assert.deepEqual(api.currentTrial(restored).liveBefore, api.currentTrial(session).liveBefore);
  api.resumeSession(restored);
  api.tick(restored, 2800); api.tick(session, 2800);
  assert.equal(restored.lastLiveEvents.length, 1);
  assert.deepEqual(restored.world, session.world);
  api.tick(restored, 1100); api.tick(session, 1100);
  assert.deepEqual(restored.lastResult, session.lastResult);
});

test('ending during a live trial retains its physical changes without recording a response', async () => {
  const api = await apiPromise;
  const session = api.createSession({ n: 1, level: 3, seconds: 10 }, 782);
  enterScored(api, session);
  api.tick(session, 6000);
  const world = [...session.world], history = [...session.history];
  api.endSession(session);
  assert.equal(session.endedRemainingMs, 4000);
  assert.deepEqual(session.world, world);
  assert.deepEqual(session.history, history);
  const restored = api.restoreSession(api.serializeSession(session));
  assert.ok(restored);
  assert.equal(restored.phase, 'results');
  assert.equal(restored.completed, false);
  assert.deepEqual(restored.world, world);
  assert.deepEqual(restored.history, history);
  assert.equal(restored.liveExecuted, 2);
});

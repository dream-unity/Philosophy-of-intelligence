const { test } = require('node:test');
const assert = require('node:assert/strict');
const engine = import('../xyintelligence/engine.mjs');

test('the worked example requires recalling the destructive side effect and changing order', async () => {
  const { tutorialMission, simulatePlan, solveSystem } = await engine;
  const mission = tutorialMission();
  assert.deepEqual(mission.basePlan, [0, 2, 4]);
  assert.deepEqual(mission.solution, [0, 3, 2, 4]);
  assert.equal(simulatePlan(mission, mission.basePlan, { original: true }).success, true);
  assert.equal(simulatePlan(mission, mission.basePlan).success, false);
  const wrongOrder = simulatePlan(mission, [0, 2, 3, 4]);
  assert.equal(wrongOrder.success, false);
  assert.match(wrongOrder.error, /Leaf/);
  assert.equal(wrongOrder.steps[2].after & (1 << 2), 0);
  assert.deepEqual(solveSystem({ ...mission, rules: mission.changedRules }), mission.solution);
  assert.equal(simulatePlan(mission, mission.solution).success, true);
});

test('activation checks old-state prerequisites, alternatives, exclusions and simultaneous side effects', async () => {
  const { activateNode, isGoal } = await engine;
  const system = { rules: [{ node: 4, requires: [0], any: [1, 2], blockedBy: [3], switchesOff: [0, 2] }] };
  assert.equal(activateNode(system, 0, 4).ok, false);
  assert.equal(activateNode(system, 1, 4).ok, false);
  assert.equal(activateNode(system, 1 | 4 | 8, 4).ok, false);
  const result = activateNode(system, 1 | 4, 4);
  assert.equal(result.ok, true);
  assert.equal(result.state, 16);
  assert.equal(isGoal(result.state, { on: [4], off: [0, 2] }), true);
  assert.equal(activateNode(system, result.state, 4).ok, false);
});

test('the solver finds a shortest sequence, supports relighting, and rejects unreachable goals', async () => {
  const { solveSystem } = await engine;
  const rule = (node, requires = [], switchesOff = [], blockedBy = []) => ({ node, requires, any: [], switchesOff, blockedBy });
  const system = { nodes: [0, 1, 2], initial: 0, goal: { on: [0, 2], off: [] }, rules: [rule(0), rule(1, [0], [0]), rule(2, [1])] };
  const solution = solveSystem(system);
  assert.equal(solution.length, 4);
  assert.equal(solution.filter(id => id === 0).length, 2);
  assert.equal(solveSystem(system, 3), null);
  assert.equal(solveSystem({ ...system, rules: [rule(0, [1]), rule(1, [0]), rule(2, [1])] }), null);
});

test('generation is deterministic and does not mutate caller-visible records', async () => {
  const { generateMission, simulatePlan } = await engine;
  for (const seed of [0, 1, 4294967295, 2147483648, 'example seed']) {
    const first = generateMission(seed, 3);
    assert.deepEqual(first, generateMission(seed, 3));
    const snapshot = JSON.stringify(first);
    simulatePlan(first, first.solution);
    simulatePlan(first, first.basePlan, { original: true });
    assert.equal(JSON.stringify(first), snapshot);
  }
});

test('hundreds of missions are solvable, change exactly one rule, and invalidate the earlier best plan', async () => {
  const { generateMission, simulatePlan, solveSystem } = await engine;
  for (let level = 1; level <= 4; level++) {
    for (let seed = 0; seed < 180; seed++) {
      const mission = generateMission(Math.imul(seed + 1, 2654435761) >>> 0, level);
      const label = `level ${level}, seed ${seed}`;
      assert.equal(mission.nodes.length, level + 3, label);
      assert.equal(simulatePlan(mission, mission.basePlan, { original: true }).success, true, label);
      assert.equal(simulatePlan(mission, mission.solution).success, true, label);
      assert.equal(simulatePlan(mission, mission.basePlan).success, false, label);
      assert.equal(mission.rules.filter((rule, i) => JSON.stringify(rule) !== JSON.stringify(mission.changedRules[i])).length, 1, label);
      assert.ok(mission.solution.includes(mission.change.node), label);
      assert.ok(mission.memoryRelevantNodes.length >= 1, label);
      assert.equal(solveSystem({ ...mission, rules: mission.changedRules }, mission.solution.length - 1), null, label);
      assert.equal(mission.budget, mission.solution.length, label);
      for (const rule of [...mission.rules, ...mission.changedRules]) {
        for (const field of ['requires', 'any', 'blockedBy', 'switchesOff']) {
          assert.ok(rule[field].every(id => mission.nodes.includes(id) && id !== rule.node), `${label}: ${field}`);
        }
      }
    }
  }
});

test('advanced pools contain different structures, alternative requirements, exclusions and side effects', async () => {
  const { generateMission } = await engine;
  const structural = new Set();
  const features = { any: 0, blockedBy: 0, switchesOff: 0, jointGoal: 0, goalOff: 0 };
  let generated = 0;
  for (let seed = 0; seed < 200; seed++) {
    const mission = generateMission(seed * 8317, 4);
    generated += mission.generation === 'generated';
    structural.add(JSON.stringify(mission.changedRules.map(rule => [rule.requires.length, rule.any.length, rule.blockedBy.length, rule.switchesOff.length]).sort()));
    for (const field of ['any', 'blockedBy', 'switchesOff']) features[field] += mission.changedRules.some(rule => rule[field].length > 0);
    features.jointGoal += mission.goal.on.length > 1;
    features.goalOff += mission.goal.off.length > 0;
  }
  assert.ok(structural.size > 40, `Only ${structural.size} structural signatures`);
  assert.ok(generated > 180, `Only ${generated} random constructions`);
  for (const [feature, count] of Object.entries(features)) assert.ok(count > 5, `${feature}: ${count}`);
});

test('invalid plans fail explicitly without silently executing their remaining actions', async () => {
  const { tutorialMission, simulatePlan } = await engine;
  const mission = tutorialMission();
  assert.equal(simulatePlan(mission, []).success, false);
  assert.equal(simulatePlan(mission, [99]).steps.length, 1);
  const stopped = simulatePlan(mission, [4, 0, 3, 2, 4]);
  assert.equal(stopped.success, false);
  assert.equal(stopped.steps.length, 1);
  assert.equal(stopped.final, 0);
  assert.match(simulatePlan(mission, [...mission.solution, 0]).error, /too many/);
  assert.equal(simulatePlan(mission, null).success, false);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const engine = import('../cognivision/engine.mjs');

test('maze generation is reproducible and does not reuse a repeating n-back cycle', async () => {
  const { createMaze, makeRng } = await engine;
  assert.deepEqual(createMaze({ level: 4, seed: 'repeatable' }), createMaze({ level: 4, seed: 'repeatable' }));
  const first = makeRng('repeatable');
  const second = makeRng('repeatable');
  for (let i = 0; i < 100; i += 1) {
    const value = first();
    assert.equal(value, second());
    assert.ok(value >= 0 && value < 1);
  }
  const patterns = Array.from({ length: 48 }, (_, seed) => createMaze({ level: 1, seed: `variety-${seed}` }).pattern.features.join(''));
  assert.equal(new Set(patterns).size, 4, 'all compass directions should occur');
  assert.ok(patterns.some((pattern, index) => index >= 3 && pattern !== patterns[index - 3]));
  assert.ok(patterns.some((pattern, index) => index > 0 && pattern === patterns[index - 1]), 'independent generation must allow repeats');
});

test('all levels produce connected trees with exactly the advertised solution forks', async () => {
  const { createMaze, DIRECTIONS, neighbor } = await engine;
  for (let level = 1; level <= 7; level += 1) {
    const startPositions = new Set();
    const endPositions = new Set();
    for (let seed = 0; seed < 100; seed += 1) {
      const maze = createMaze({ level, seed: `invariants-${level}-${seed}` });
      const { size, cells, solution } = maze;
      const label = `level ${level}, seed ${seed}`;
      assert.equal(cells.length, size * size, label);
      assert.equal(solution[0], maze.start, label);
      assert.equal(solution.at(-1), maze.end, label);
      assert.equal(new Set(solution).size, solution.length, label);
      assert.ok(solution.length >= size + level * 2, `${label}: a meaningful minimum route length`);
      startPositions.add(maze.start);
      endPositions.add(maze.end);

      let passageCount = 0;
      const degrees = cells.map((cell, index) => {
        assert.equal(cell.walls.length, 4, label);
        for (let direction = 0; direction < 4; direction += 1) {
          assert.equal(typeof cell.walls[direction], 'boolean', label);
          const adjacent = neighbor(maze, index, DIRECTIONS[direction]);
          if (cell.walls[direction]) assert.equal(adjacent, null, label);
          else {
            assert.ok(adjacent !== null && adjacent >= 0 && adjacent < cells.length, label);
            assert.equal(neighbor(maze, adjacent, DIRECTIONS[(direction + 2) % 4]), index, label);
            passageCount += 1;
          }
        }
        return cell.walls.filter(wall => !wall).length;
      });
      assert.equal(passageCount / 2, cells.length - 1, label);
      assert.equal(degrees[maze.start], 1, label);
      assert.equal(degrees[maze.end], 1, label);
      const visited = new Set([maze.start]);
      const queue = [maze.start];
      for (let cursor = 0; cursor < queue.length; cursor += 1) {
        for (const direction of DIRECTIONS) {
          const adjacent = neighbor(maze, queue[cursor], direction);
          if (adjacent !== null && !visited.has(adjacent)) {
            visited.add(adjacent);
            queue.push(adjacent);
          }
        }
      }
      assert.equal(visited.size, cells.length, label);
      assert.deepEqual(maze.junctions, degrees.flatMap((degree, cell) => degree >= 3 ? [cell] : []), label);
      assert.deepEqual(maze.decisionCells, solution.filter(cell => degrees[cell] >= 3), label);
      assert.equal(maze.decisionCells.length, level, label);
      let substantialBranches = 0;
      for (let step = 1; step < solution.length - 1; step += 1) {
        const junction = solution[step];
        if (degrees[junction] < 3) continue;
        let largestBranch = 0;
        for (const direction of DIRECTIONS) {
          const first = neighbor(maze, junction, direction);
          if (first === null || first === solution[step - 1] || first === solution[step + 1]) continue;
          const branch = [first];
          const seen = new Set([junction, first]);
          for (let cursor = 0; cursor < branch.length; cursor += 1) {
            for (const candidateDirection of DIRECTIONS) {
              const next = neighbor(maze, branch[cursor], candidateDirection);
              if (next !== null && !seen.has(next)) {
                seen.add(next);
                branch.push(next);
              }
            }
          }
          largestBranch = Math.max(largestBranch, branch.length);
        }
        if (largestBranch >= 3) substantialBranches += 1;
      }
      assert.ok(substantialBranches >= Math.ceil(level / 2), `${label}: substantial wrong branches`);
      const observedFeatures = [];
      for (let step = 0; step < solution.length - 1; step += 1) {
        const direction = DIRECTIONS.find(candidate => neighbor(maze, solution[step], candidate) === solution[step + 1]);
        assert.ok(direction, label);
        if (degrees[solution[step]] >= 3) observedFeatures.push(direction);
      }
      assert.deepEqual(maze.pattern, { kind: 'route', features: observedFeatures }, label);
      assert.equal(maze.pattern.features.length, level, label);
      assert.equal(neighbor(maze, -1, 'N'), null);
      assert.equal(neighbor(maze, cells.length, 'S'), null);
      assert.equal(neighbor(maze, maze.start, 'INVALID'), null);
    }
    assert.ok(startPositions.size > 8, `level ${level} start locations vary`);
    assert.ok(endPositions.size > 8, `level ${level} end locations vary`);
  }
});

test('a high-scoring short route cannot displace the qualifying route', async () => {
  const { createMaze } = await engine;
  // This seed previously returned four cells (three moves), despite a later
  // candidate satisfying the generator's intended minimum planning challenge.
  const maze = createMaze({ level: 1, seed: 'short-path-3' });
  assert.ok(maze.solution.length >= maze.size + 2);
  assert.equal(maze.decisionCells.length, 1);
});

test('recall uses exactly n completed mazes ago and grades feature order', async () => {
  const { getRecallTarget, gradeRecall } = await engine;
  const history = [{ id: 'first' }, { id: 'second' }, { id: 'third' }];
  assert.equal(getRecallTarget([], 1), null);
  assert.equal(getRecallTarget(history, 4), null);
  assert.equal(getRecallTarget(history, 1), history[2]);
  assert.equal(getRecallTarget(history, 2), history[1]);
  assert.equal(getRecallTarget(history, 3), history[0]);
  const pattern = { kind: 'route', features: ['N', 'E', 'S'] };
  assert.deepEqual(gradeRecall(pattern, ['N', 'E', 'S']), { correct: true, matches: 3, total: 3 });
  assert.deepEqual(gradeRecall(pattern, ['N', 'S', 'E']), { correct: false, matches: 1, total: 3 });
  assert.deepEqual(gradeRecall(pattern, ['N']), { correct: false, matches: 1, total: 3 });
  assert.deepEqual(gradeRecall(pattern, ['N', 'E', 'S', 'W']), { correct: false, matches: 3, total: 3 });
  assert.throws(() => getRecallTarget(history, 0), RangeError);
});

test('every lag warms up, scores eight recalls, and preserves immutable serializable state', async () => {
  const { createSession, advanceSession, getRecallTarget } = await engine;
  for (let n = 1; n <= 5; n += 1) {
    let session = createSession({ level: 3, n, seed: `session-${n}` });
    for (let index = 0; index < n + 8; index += 1) {
      const before = JSON.stringify(session);
      const currentPattern = structuredClone(session.maze.pattern);
      const target = getRecallTarget(session.history, n);
      const next = advanceSession(session, target ? target.pattern.features : null);
      assert.equal(JSON.stringify(session), before, 'advancing must not mutate prior state');
      assert.equal(next.roundIndex, index + 1);
      assert.equal(next.history.length, index + 1);
      assert.deepEqual(next.history[index].pattern, currentPattern);
      assert.equal(next.lastResult.warmup, index < n);
      assert.equal(next.lastResult.targetRoundIndex, index < n ? null : index - n);
      assert.equal(next.lastResult.correct, index < n ? null : true);
      assert.equal(next.score.total, Math.max(0, index + 1 - n));
      assert.equal(next.complete, index === n + 7);
      session = JSON.parse(JSON.stringify(next));
    }
    assert.equal(session.maze, null);
    assert.deepEqual(session.score, { correct: 8, total: 8, featureMatches: 24, featureTotal: 24 });
    assert.equal(advanceSession(session, ['N', 'N', 'N']), session, 'completed sessions are idempotent');
  }
});

test('wrong recall advances once without corrupting history; incomplete recall does not advance', async () => {
  const { createSession, advanceSession, DIRECTIONS } = await engine;
  let session = createSession({ level: 2, n: 1, seed: 'mistakes', rounds: 2 });
  session = advanceSession(session);
  const before = JSON.stringify(session);
  assert.throws(() => advanceSession(session, ['N']), RangeError);
  assert.throws(() => advanceSession(session, ['N', 'bad']), RangeError);
  assert.equal(JSON.stringify(session), before);
  const correct = session.history[0].pattern.features;
  const wrong = correct.map(direction => DIRECTIONS[(DIRECTIONS.indexOf(direction) + 1) % 4]);
  const next = advanceSession(session, wrong);
  assert.equal(next.lastResult.correct, false);
  assert.equal(next.history.length, 2);
  assert.equal(next.score.total, 1);
  assert.equal(next.score.correct, 0);
  assert.equal(next.score.featureMatches, 0);
  assert.deepEqual(next.history[1].pattern, session.maze.pattern, 'store the solved current pattern, not the recall response');
  assert.deepEqual(next.lastResult.targetPattern.features, correct);
  const restored = JSON.parse(JSON.stringify(session));
  assert.deepEqual(advanceSession(restored, wrong), next, 'reload continues the deterministic stream');
});

test('invalid level, lag, and round count cannot create incoherent sessions', async () => {
  const { createSession, createMaze } = await engine;
  for (const level of [0, 8, 1.5, NaN]) assert.throws(() => createMaze({ level }), RangeError);
  assert.throws(() => createSession({ level: 7 }), RangeError, 'Legacy recall sessions retain their original level range');
  for (const n of [0, 6, 1.5]) assert.throws(() => createSession({ n }), RangeError);
  for (const rounds of [0, 101, 1.5]) assert.throws(() => createSession({ rounds }), RangeError);
});

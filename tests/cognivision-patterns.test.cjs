const test = require('node:test');
const assert = require('node:assert/strict');

const modules = Promise.all([import('../cognivision/patterns.mjs'), import('../cognivision/engine.mjs')]);

function fixture(edges, start = 14, end = 18, size = 7) {
  const cells = Array.from({ length: size * size }, () => ({ walls: [true, true, true, true] }));
  for (const [first, second] of edges) {
    const direction = [-size, 1, size, -1].indexOf(second - first);
    assert.notEqual(direction, -1);
    cells[first].walls[direction] = false;
    cells[second].walls[(direction + 2) % 4] = false;
  }
  return { size, cells, start, end, seed: 'explicit-branch-structure' };
}
const MAIN = [[14, 15], [15, 16], [16, 17], [17, 18]];
const FIRST_SIMPLE_SECOND_SPLIT = [...MAIN, [15, 8], [8, 1], [17, 10], [10, 3], [10, 11], [11, 12]];
const boardKey = maze => JSON.stringify([maze.start, maze.end, maze.cells]);

function assertTree(maze, forks) {
  const { size, cells } = maze;
  const offsets = [-size, 1, size, -1];
  const graph = cells.map((cell, index) => cell.walls.flatMap((wall, direction) => {
    if (wall) return [];
    const next = index + offsets[direction];
    assert.ok(next >= 0 && next < cells.length);
    assert.ok(direction !== 1 || index % size !== size - 1);
    assert.ok(direction !== 3 || index % size !== 0);
    assert.equal(cells[next].walls[(direction + 2) % 4], false, 'Every open passage is reciprocal');
    return [next];
  }));
  assert.equal(graph.reduce((sum, neighbors) => sum + neighbors.length, 0) / 2, cells.length - 1);
  const visited = new Set([maze.start]);
  const queue = [maze.start];
  for (let index = 0; index < queue.length; index += 1) for (const next of graph[queue[index]]) {
    if (!visited.has(next)) { visited.add(next); queue.push(next); }
  }
  assert.equal(visited.size, cells.length, 'Every cell remains connected');
  assert.equal(graph[maze.start].length, 1);
  assert.equal(graph[maze.end].length, 1);
  assert.equal(maze.solution[0], maze.start);
  assert.equal(maze.solution.at(-1), maze.end);
  assert.equal(new Set(maze.solution).size, maze.solution.length);
  for (let index = 1; index < maze.solution.length; index += 1) assert.ok(graph[maze.solution[index - 1]].includes(maze.solution[index]));
  assert.equal(maze.decisionCells.length, forks);
  assert.equal(maze.pattern.features.length, forks);
  assert.ok(maze.solution.length >= size + forks * 2, 'The original minimum route length remains a gate');
  let substantial = 0;
  for (let index = 1; index < maze.solution.length - 1; index += 1) {
    const cell = maze.solution[index];
    if (graph[cell].length < 3) continue;
    const branches = graph[cell].filter(next => next !== maze.solution[index - 1] && next !== maze.solution[index + 1]);
    let hasSubstantial = false;
    for (const branch of branches) {
      let count = 0;
      const stack = [[branch, cell]];
      while (stack.length) {
        const [node, parent] = stack.pop();
        count += 1;
        for (const next of graph[node]) if (next !== parent) stack.push([next, node]);
      }
      if (count >= 3) hasSubstantial = true;
    }
    if (hasSubstantial) substantial += 1;
  }
  assert.ok(substantial >= Math.ceil(forks / 2), 'Substantial misleading arms remain present');
}

test('whole patterns preserve nested branching and route order while ignoring compass direction, bends and corridor length', async () => {
  const [{ extractPattern, patternsMatch, transformMaze }] = await modules;
  const base = fixture(FIRST_SIMPLE_SECOND_SPLIT);
  const pattern = extractPattern(base);
  assert.deepEqual(pattern.features, [{ options: 2, branches: ['D'] }, { options: 2, branches: ['(DD)'] }]);
  for (let turns = 0; turns < 4; turns += 1) for (const reflect of [false, true]) {
    assert.equal(patternsMatch(pattern, extractPattern(transformMaze(base, { turns, reflect }))), true);
  }
  const longerBentArm = fixture([...FIRST_SIMPLE_SECOND_SPLIT, [1, 2]]);
  assert.equal(patternsMatch(pattern, extractPattern(longerBentArm)), true, 'Stretching/bending a dead-end corridor changes no branching relation');
  assert.equal(patternsMatch(pattern, extractPattern({ ...base, start: base.end, end: base.start })), false,
    'D then split differs from split then D');
});

test('identical solution directions and equal dead-end counts do not match different nested planning structures', async () => {
  const [{ extractPattern, patternsMatch, patternDistance }] = await modules;
  const threeTogether = fixture([...MAIN, [15, 8], [8, 1], [8, 7], [8, 9], [17, 24], [24, 31]]);
  const nestedTwoThenOne = fixture([...MAIN, [15, 8], [8, 1], [1, 0], [1, 2], [8, 9], [17, 24], [24, 31]]);
  const first = extractPattern(threeTogether);
  const second = extractPattern(nestedTwoThenOne);
  assert.deepEqual(first.features[0], { options: 2, branches: ['(DDD)'] });
  assert.deepEqual(second.features[0], { options: 2, branches: ['((DD)D)'] });
  assert.equal((first.features[0].branches[0].match(/D/g) || []).length, 3);
  assert.equal((second.features[0].branches[0].match(/D/g) || []).length, 3);
  assert.equal(patternsMatch(first, second), false, 'Three dead ends at one split differs from one arm which splits again');
  assert.equal(patternDistance(first, second), 1);
  assert.equal(patternsMatch({ ...first, signature: 'fabricated' }, second), false, 'A cached label cannot override the actual pattern');
  assert.equal(patternsMatch(null, first), false);
});

test('every level creates two through seven meaningful ordered decisions and real, different-layout matches', { timeout: 20000 }, async () => {
  const [{ createPatternMaze, extractPattern, patternsMatch, transformMaze }] = await modules;
  for (let level = 1; level <= 6; level += 1) for (let sample = 0; sample < 6; sample += 1) {
    const source = createPatternMaze({ level, seed: `structural-source:${level}:${sample}` });
    const sourceBefore = JSON.stringify(source);
    const target = createPatternMaze({ level, seed: `structural-target:${level}:${sample}`, matchPattern: source.pattern, sourceMaze: source });
    assertTree(source, level + 1);
    assertTree(target, level + 1);
    assert.equal(patternsMatch(source.pattern, target.pattern), true);
    assert.deepEqual(target.pattern, extractPattern(target), 'Targets are extracted from the actual passages');
    assert.equal(JSON.stringify(source), sourceBefore, 'Redrawing cannot mutate an earlier trial');
    assert.equal(target.generation.method, 'structure-preserving-redraw');
    assert.ok(target.generation.wallChanges >= 8);
    assert.equal(typeof target.generation.routeChanged, 'boolean');
    const sourceSymmetries = new Set();
    for (let turns = 0; turns < 4; turns += 1) for (const reflect of [false, true]) {
      sourceSymmetries.add(boardKey(transformMaze(source, { turns, reflect })));
    }
    assert.equal(sourceSymmetries.has(boardKey(target)), false, 'The target is not merely an old board rotated/reflected');
  }
});

test('near misses preserve counts or change one fork context; other nontargets cannot equal the n-back pattern', { timeout: 20000 }, async () => {
  const [{ createPatternMaze, patternsMatch, patternDistance }] = await modules;
  let countPreserving = 0;
  for (let level = 1; level <= 6; level += 1) for (let sample = 0; sample < 5; sample += 1) {
    const source = createPatternMaze({ level, seed: `near-source:${level}:${sample}` });
    const lure = createPatternMaze({ level, seed: `near-lure:${level}:${sample}`, avoidPattern: source.pattern, sourceMaze: source, nearMiss: true });
    const different = createPatternMaze({ level, seed: `other:${level}:${sample}`, avoidPattern: source.pattern });
    assertTree(lure, level + 1);
    assertTree(different, level + 1);
    assert.equal(patternsMatch(lure.pattern, source.pattern), false);
    if (lure.generation.countsPreserved) {
      countPreserving += 1;
      const counts = pattern => {
        const branches = pattern.features.flatMap(feature => feature.branches).join('');
        return [(branches.match(/D/g) || []).length, (branches.match(/\(/g) || []).length];
      };
      assert.deepEqual(counts(lure.pattern), counts(source.pattern), 'A different pattern can have equal total dead ends and splits');
    } else assert.equal(patternDistance(lure.pattern, source.pattern), 1);
    assert.equal(patternsMatch(different.pattern, source.pattern), false);
  }
  assert.ok(countPreserving >= 12, 'A meaningful fraction requires comparing relationships, not merely totals');
});

test('seeded structural boards and redrawn targets replay exactly, with explicit invalid-level and source checks', async () => {
  const [{ createPatternMaze }] = await modules;
  for (let level = 1; level <= 6; level += 1) {
    const settings = { level, seed: `replay-source:${level}` };
    const source = createPatternMaze(settings);
    assert.deepEqual(createPatternMaze(settings), source);
    const targetSettings = { level, seed: `replay-target:${level}`, sourceMaze: source, matchPattern: source.pattern };
    assert.deepEqual(createPatternMaze(targetSettings), createPatternMaze(JSON.parse(JSON.stringify(targetSettings))));
  }
  for (const level of [0, 7, 1.5, NaN]) assert.throws(() => createPatternMaze({ level }), RangeError);
  assert.throws(() => createPatternMaze({ matchPattern: { kind: 'structure', version: 1, features: [] } }), TypeError);
});

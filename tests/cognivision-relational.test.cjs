const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const modulePromise = import(pathToFileURL(path.join(__dirname, '../cognivision/relational.mjs')).href);

function graphOf(maze) {
  const active = new Set(maze.activeCells);
  const neighbors = maze.cells.map(() => []);
  const offsets = [-maze.size, 1, maze.size, -1];
  maze.cells.forEach((cell, index) => cell.walls.forEach((wall, direction) => {
    if (wall) return;
    const next = index + offsets[direction];
    assert.ok(active.has(index) && active.has(next), 'open passages only join walkable squares');
    assert.equal(maze.cells[next].walls[(direction + 2) % 4], false, 'passage walls are reciprocal');
    if (direction === 1 || direction === 3) assert.equal(Math.floor(index / maze.size), Math.floor(next / maze.size));
    neighbors[index].push(next);
  }));
  return neighbors;
}
function assertMaze(maze) {
  const graph = graphOf(maze);
  const reached = new Set([maze.start]); const queue = [maze.start];
  for (let index = 0; index < queue.length; index += 1) for (const next of graph[queue[index]]) if (!reached.has(next)) { reached.add(next); queue.push(next); }
  assert.equal(reached.size, maze.activeCells.length, 'all walkable squares are connected');
  assert.equal(maze.activeCells.reduce((count, cell) => count + graph[cell].length, 0) / 2, maze.activeCells.length - 1, 'one connected tree gives one solution');
  assert.equal(graph[maze.start].length, 1, 'IN is a passage end');
  assert.equal(graph[maze.end].length, 1, 'OUT is a passage end');
  assert.equal(maze.solution[0], maze.start); assert.equal(maze.solution.at(-1), maze.end);
  assert.equal(new Set(maze.solution).size, maze.solution.length);
  for (let index = 1; index < maze.solution.length; index += 1) assert.ok(graph[maze.solution[index - 1]].includes(maze.solution[index]));
  const membership = new Map();
  for (const [areaIndex, region] of maze.regions.entries()) {
    assert.ok(region.cells.length > 0);
    const own = new Set(region.cells); const seen = new Set([region.cells[0]]); const pending = [...seen];
    for (let index = 0; index < pending.length; index += 1) for (const next of graph[pending[index]]) if (own.has(next) && !seen.has(next)) { seen.add(next); pending.push(next); }
    assert.equal(seen.size, own.size, 'each outlined area is connected inside its outline');
    for (const cell of region.cells) {
      assert.equal(membership.has(cell), false, 'each square belongs to exactly one visible area');
      membership.set(cell, areaIndex);
      const { x, y, width, height } = region.bounds;
      assert.ok(cell % maze.size >= x && cell % maze.size < x + width);
      assert.ok(Math.floor(cell / maze.size) >= y && Math.floor(cell / maze.size) < y + height);
    }
  }
  assert.equal(membership.size, maze.activeCells.length);
  if (maze.level === 6) {
    assert.ok(reached.has(maze.alternateEnd)); assert.notEqual(maze.alternateEnd, maze.start); assert.notEqual(maze.alternateEnd, maze.end);
    assert.equal(graph[maze.alternateEnd].length, 1);
    assert.equal(maze.alternateSolution[0], maze.start); assert.equal(maze.alternateSolution.at(-1), maze.alternateEnd);
  }
  return graph;
}

test('beginner mazes have exactly the four taught simple shapes, at most two bends and one short side path', async () => {
  const { createPatternMaze, patternsMatch } = await modulePromise;
  const shapes = new Set();
  for (let seed = 0; seed < 80; seed += 1) {
    const maze = createPatternMaze({ level: 1, seed: `easy-budget-${seed}` });
    const target = createPatternMaze({ level: 1, seed: `easy-redraw-${seed}`, sourceMaze: maze, matchPattern: maze.pattern });
    for (const candidate of [maze, target]) {
      const graph = assertMaze(candidate);
      assert.equal(candidate.regions.length, 1); assert.equal(candidate.pattern.features.length, 1);
      assert.ok(['', 'L', 'LL', 'LR'].includes(candidate.pattern.features[0].value));
      assert.ok(candidate.activeCells.length <= 12, 'beginner mazes cannot hide an enormous unused region');
      assert.ok(candidate.activeCells.filter(cell => graph[cell].length >= 3).length <= 1);
    }
    shapes.add(maze.pattern.features[0].value); assert.ok(patternsMatch(maze.pattern, target.pattern));
  }
  assert.deepEqual([...shapes].sort(), ['', 'L', 'LL', 'LR']);
});

test('all six levels produce connected actual mazes, visible area partitions and exact extracted patterns', async () => {
  const { createPatternMaze, extractPattern, inspectMaze, getLevelRule } = await modulePromise;
  const expectedCounts = [1, 2, 4, 5, 6, 7];
  for (let level = 1; level <= 6; level += 1) for (let seed = 0; seed < 20; seed += 1) {
    const maze = createPatternMaze({ level, seed: `real-maze-${level}-${seed}` });
    assertMaze(maze);
    assert.equal(maze.regions.length, expectedCounts[level - 1]);
    assert.equal(maze.pattern.features.length, level); assert.equal(getLevelRule(level).parts.length, level);
    assert.deepEqual(extractPattern(maze), maze.pattern);
    const inspection = inspectMaze(maze);
    if (level >= 2) assert.ok(inspection.routeAreas.length >= 2);
    if (level >= 3) assert.ok(inspection.routeAreas.length < maze.regions.length, 'whole-map levels include areas outside the successful route');
  }
});

test('matches preserve every selected relation across different drawings, stretching, rotation and reflection', async () => {
  const { createPatternMaze, extractPattern, patternsMatch, transformMaze } = await modulePromise;
  for (let level = 1; level <= 6; level += 1) for (let seed = 0; seed < 6; seed += 1) {
    const maze = createPatternMaze({ level, seed: `drawing-${level}-${seed}` });
    const before = JSON.stringify(maze);
    const target = createPatternMaze({ level, seed: `other-drawing-${level}-${seed}`, sourceMaze: maze, matchPattern: maze.pattern });
    assertMaze(target); assert.ok(patternsMatch(extractPattern(maze), extractPattern(target)));
    assert.notDeepEqual(maze.cells, target.cells, 'a match is shown using a new wall drawing');
    assert.notEqual(maze.size, target.size, 'corridor stretching makes this more than an orientation copy');
    for (let turns = 0; turns < 4; turns += 1) for (const reflect of [false, true]) assert.ok(patternsMatch(maze.pattern, transformMaze(maze, { turns, reflect }).pattern));
    assert.equal(JSON.stringify(maze), before, 'generation leaves earlier memory stimuli untouched');
  }
});

test('each added layer has a real witness which changes that layer while all earlier layers stay identical', async () => {
  const { createPatternMaze, comparePatterns, inspectMaze } = await modulePromise;
  const indices = { 2: 0, 3: 0, 4: 44, 5: 9, 6: 0 };
  for (let level = 2; level <= 6; level += 1) {
    const index = indices[level];
    const first = createPatternMaze({ level, seed: `layer-witness-${level}-${index}` });
    const current = createPatternMaze({ level, seed: `layer-change-${level}-${index}`, sourceMaze: first, avoidPattern: first.pattern, nearMiss: true, differenceIndex: level - 1 });
    assertMaze(first); assertMaze(current);
    const differences = comparePatterns(first.pattern, current.pattern);
    assert.deepEqual(differences.map(difference => difference.index), [level - 1]);
    if (level >= 4) assert.deepEqual(inspectMaze(first).areas.map(area => area.shape).sort(), inspectMaze(current).areas.map(area => area.shape).sort(), 'advanced examples preserve the complete inventory of small structures');
    if (level === 5) assert.deepEqual(first.pattern.features.slice(0, 4), current.pattern.features.slice(0, 4), 'same path ingredients and map can have a different correspondence');
    if (level === 6) assert.deepEqual(first.pattern.features.slice(0, 5), current.pattern.features.slice(0, 5), 'moving the second destination alone changes the new relationship');
  }
});

test('matching targets vary ignored details, so an identical-looking underlying maze is not required', async () => {
  const { createPatternMaze, extractPattern, inspectMaze, patternsMatch } = await modulePromise;
  for (let level = 1; level <= 6; level += 1) {
    let changedBasePassages = 0; let changedIgnoredContents = 0;
    for (let seed = 0; seed < 20; seed += 1) {
      const source = createPatternMaze({ level, seed: `variety-source-${level}-${seed}` });
      const target = createPatternMaze({ level, seed: `variety-target-${level}-${seed}`, sourceMaze: source, matchPattern: source.pattern });
      assertMaze(target);
      assert.ok(patternsMatch(extractPattern(source), extractPattern(target)));
      assert.ok(patternsMatch(extractPattern(target.template), target.pattern), 'the saved base is the actual varied target, so replay can continue from it');
      const changed = JSON.stringify(source.template.cells) !== JSON.stringify(target.template.cells);
      if (changed) changedBasePassages += 1;
      assert.equal(target.generation.variedBasePassages, changed);
      const first = inspectMaze(source.template); const second = inspectMaze(target.template);
      const contentsChanged = first.areas.some((area, index) => area.shape !== second.areas[index].shape);
      if (contentsChanged) changedIgnoredContents += 1;
      if (level === 1) {
        assert.deepEqual(first.solution, second.solution, 'the beginner route stays simple while its harmless side path moves');
        assert.ok(target.activeCells.length <= 12);
      }
    }
    assert.ok(changedBasePassages >= 10, `level ${level} must commonly redraw passages before any rotation or stretching`);
    if (level === 2 || level === 3) assert.ok(changedIgnoredContents >= 5, `level ${level} must allow genuinely different unscored internal structures in matching targets`);
  }
});

test('near misses are checked from the passages and report their actual differences', async () => {
  const { createPatternMaze, extractPattern, patternsMatch, comparePatterns } = await modulePromise;
  for (let level = 1; level <= 6; level += 1) for (let preferred = 0; preferred < level; preferred += 1) {
    const source = createPatternMaze({ level, seed: `close-source-${level}-${preferred}` });
    const changed = createPatternMaze({ level, seed: `close-change-${level}-${preferred}`, sourceMaze: source, avoidPattern: source.pattern, nearMiss: true, differenceIndex: preferred });
    assertMaze(changed); const extracted = extractPattern(changed);
    assert.equal(patternsMatch(source.pattern, extracted), false);
    const actual = comparePatterns(source.pattern, extracted).map(difference => difference.id);
    assert.deepEqual(changed.generation.actualDifferences, actual);
    assert.equal(extracted.features.length, level);
  }
});

test('the exact maze stream replays and comparison does not trust a supplied signature or source label', async () => {
  const { createPatternMaze, extractPattern, patternsMatch, patternDistance, getLevelRule, describePattern } = await modulePromise;
  for (let level = 1; level <= 6; level += 1) {
    const first = createPatternMaze({ level, seed: `replay-${level}` });
    assert.deepEqual(createPatternMaze({ level, seed: `replay-${level}` }), first);
    assert.deepEqual(extractPattern({ ...first, pattern: { signature: 'invented', level: 1 }, generation: { intendedMatch: true } }), first.pattern);
    const changed = structuredClone(first.pattern); changed.features[0].value += 'L'; changed.signature = first.pattern.signature;
    assert.equal(patternsMatch(first.pattern, changed), false); assert.equal(patternDistance(first.pattern, changed), 1);
    assert.equal(/fork/i.test(JSON.stringify(getLevelRule(level)) + describePattern(first.pattern).join(' ')), false);
    assert.throws(() => createPatternMaze({ level, sourceMaze: first, matchPattern: changed }), /matching source/);
  }
  assert.throws(() => getLevelRule(0), /1 to 6/); assert.throws(() => createPatternMaze({ level: 7 }), /1 to 6/);
  assert.equal(patternsMatch(null, null), false); assert.equal(patternDistance(null, null), Infinity);
});

test('Levels 2–12 matching trials always rotate or reflect away from identical source layouts', async () => {
  const { createPatternMaze, extractPattern, patternsMatch } = await relationalPromise;
  for (let level = 2; level <= 12; level += 1) {
    for (let i = 0; i < 12; i += 1) {
      const first = createPatternMaze({ level, seed: `match-diff-a-${level}-${i}` });
      const pat = extractPattern(first);
      const second = createPatternMaze({ level, seed: `match-diff-b-${level}-${i}`, sourceMaze: first, matchPattern: pat });
      assert.equal(patternsMatch(pat, extractPattern(second)), true);
      const identicalLayout = first.start === second.start
        && first.end === second.end
        && JSON.stringify(first.cells) === JSON.stringify(second.cells);
      assert.equal(identicalLayout, false, `Level ${level} trial ${i} matched with identical cell layout`);
    }
  }
});

const test = require('node:test');
const assert = require('node:assert/strict');

const modules = Promise.all([
  import('../cognivision/examples.mjs'),
  import('../cognivision/relational.mjs'),
  import('../cognivision/drawing.mjs'),
  import('../cognivision/engine.mjs'),
]);

function checkRoute(maze, { DIRECTIONS, neighbor }) {
  assert.equal(maze.solution[0], maze.start);
  assert.equal(maze.solution.at(-1), maze.end);
  assert.equal(new Set(maze.solution).size, maze.solution.length);
  for (let index = 1; index < maze.solution.length; index += 1) {
    assert.ok(DIRECTIONS.some(direction => neighbor(maze, maze.solution[index - 1], direction) === maze.solution[index]));
  }
  const active = new Set(maze.activeCells);
  assert.ok(maze.solution.every(cell => active.has(cell)));
}

test('eighteen real paired examples cover every level, with actual matches and actual differences', async () => {
  const [{ createWorkedExamples }, { extractPattern, patternsMatch }, , engine] = await modules;
  const examples = createWorkedExamples();
  assert.equal(examples.length, 18);
  assert.equal(new Set(examples.map(example => example.id)).size, 18);
  for (let level = 1; level <= 6; level += 1) {
    const selected = examples.filter(example => example.level === level);
    assert.equal(selected.length, 3);
    assert.deepEqual(selected.map(example => example.isMatch), [true, false, false]);
    for (const example of selected) {
      checkRoute(example.earlier, engine);
      checkRoute(example.current, engine);
      assert.deepEqual(example.earlierPattern, extractPattern(example.earlier));
      assert.deepEqual(example.currentPattern, extractPattern(example.current));
      assert.equal(patternsMatch(extractPattern(example.earlier), extractPattern(example.current)), example.isMatch);
      assert.equal(example.parts.length, example.earlierPattern.features.length);
      assert.equal(example.differences.length === 0, example.isMatch);
      assert.ok(example.parts.every(part => typeof part.earlier === 'string' && part.earlier && typeof part.current === 'string' && part.current));
      assert.doesNotMatch(JSON.stringify([example.rule, example.title, example.verdict, example.explanation, example.parts.map(part => [part.label, part.earlier, part.current])]), /\bforks?\b/i);
    }
  }
});

test('worked comparisons replay deterministically and are independent of tutorial callers', async () => {
  const [{ createWorkedExamples }] = await modules;
  const first = createWorkedExamples({ level: 2 });
  const original = structuredClone(first);
  assert.deepEqual(createWorkedExamples(2), original);
  first[0].earlier.solution.pop();
  first[0].earlier.cells[0].walls[0] = !first[0].earlier.cells[0].walls[0];
  first[0].earlierPattern.features[0].value = 'changed';
  assert.deepEqual(createWorkedExamples({ level: 2 }), original);
  assert.throws(() => createWorkedExamples({ level: 0 }), RangeError);
  assert.throws(() => createWorkedExamples({ level: 7 }), RangeError);
});

test('live drawings hide answers, teaching drawings show exact routes and the second destination', async () => {
  const [{ createWorkedExamples, exampleMazeSvg }, , { mazeDrawing }] = await modules;
  for (const level of [1, 3, 6]) {
    const example = createWorkedExamples({ level })[0];
    const { earlier: maze } = example;
    const live = mazeDrawing(maze, { route: [maze.start], showSolution: false });
    assert.doesNotMatch(live.content, /class="maze-route/);
    assert.doesNotMatch(live.content, /class="maze-alternate-route"/);
    assert.doesNotMatch(live.content, /<title|<desc/);
    assert.equal((live.content.match(/class="maze-floor"/g) || []).length, maze.activeCells.length);
    assert.match(live.content, /class="maze-wall"/);
    const solved = exampleMazeSvg(maze, `test-${level}`);
    assert.match(solved, new RegExp(`example-maze-test-${level}-title`));
    assert.match(solved, /class="maze-route maze-example-solution"/);
    assert.doesNotMatch(solved, /\bforks?\b/i);
    if (level > 1) assert.match(solved, /class="maze-region-outline"/);
    if (level === 6) {
      assert.match(live.content, />OUT2<\/text>/);
      assert.match(solved, /class="maze-alternate-route"/);
    } else assert.doesNotMatch(solved, /class="maze-alternate-exit"/);
  }
});

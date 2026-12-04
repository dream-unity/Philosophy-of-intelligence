const test = require('node:test');
const assert = require('node:assert/strict');

const modules = Promise.all([
  import('../cognivision/examples.mjs'),
  import('../cognivision/patterns.mjs'),
  import('../cognivision/engine.mjs'),
]);

test('the four worked mazes teach actual whole-pattern matches and the ordered near miss', async () => {
  const [{ createWorkedExamples }, { extractPattern, patternsMatch }, { DIRECTIONS, neighbor }] = await modules;
  const examples = createWorkedExamples();
  assert.equal(examples.length, 4);
  assert.deepEqual(examples.map(example => example.isMatch), [null, true, false, true]);
  assert.deepEqual(examples.map(example => example.compareWith), [null, 1, 2, 3]);
  const expectedBranches = [['D', '(DD)'], ['D', '(DD)'], ['(DD)', 'D'], ['(DD)', 'D']];
  for (const [index, example] of examples.entries()) {
    const { maze } = example;
    assert.equal(maze.solution[0], maze.start);
    assert.equal(maze.solution.at(-1), maze.end);
    assert.equal(maze.decisionCells.length, 2);
    assert.equal(new Set(maze.solution).size, maze.solution.length);
    for (let step = 1; step < maze.solution.length; step += 1) {
      assert.ok(DIRECTIONS.some(direction => neighbor(maze, maze.solution[step - 1], direction) === maze.solution[step]));
    }
    const actual = extractPattern(maze);
    assert.deepEqual(example.pattern, actual, 'The illustrated pattern is computed from the real maze');
    assert.deepEqual(actual.features, expectedBranches[index].map(branch => ({ options: 2, branches: [branch] })));
    if (index) assert.equal(patternsMatch(actual, extractPattern(examples[index - 1].maze)), example.isMatch);
  }
  assert.notDeepEqual(examples[0].maze.cells, examples[1].maze.cells, 'A match is illustrated with a genuinely different maze');
  assert.notDeepEqual(examples[2].maze.cells, examples[3].maze.cells, 'The second match also uses a different maze');
  assert.notDeepEqual(examples[0].maze.pattern.features, examples[1].maze.pattern.features, 'Different compass decisions still form a match');
  assert.deepEqual(examples[0].pattern.features, [...examples[2].pattern.features].reverse(), 'Reversing the same two structures creates the demonstrated near miss');
  assert.equal(patternsMatch(examples[0].pattern, examples[2].pattern), false);
});

test('worked examples are reproducible without changing live-session data', async () => {
  const [{ createWorkedExamples, exampleMazeSvg }] = await modules;
  const first = createWorkedExamples();
  const second = createWorkedExamples();
  assert.deepEqual(second, first);
  first[0].maze.solution.pop();
  first[0].pattern.features[0].branches.push('D');
  assert.deepEqual(createWorkedExamples(), second, 'Callers cannot mutate the next tutorial rendering');
  for (const example of second) {
    const svg = exampleMazeSvg(example.maze, example.number);
    assert.match(svg, new RegExp(`example-maze-${example.number}-title`));
    assert.match(svg, /class="maze-route"/);
    assert.match(svg, /class="example-branch example-branch-1"/);
    assert.match(svg, /class="example-branch example-branch-2"/);
    assert.match(svg, /class="maze-wall"/);
  }
});

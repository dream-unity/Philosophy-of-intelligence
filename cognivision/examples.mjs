import { createMaze, DIRECTIONS, neighbor } from './engine.mjs?v=cv3';
import { extractPattern, patternsMatch } from './patterns.mjs?v=cv3';

const CELL = 44;
const PAD = 14;
const SEEDS = ['pattern-tutorial-0', 'pattern-tutorial-20', 'pattern-tutorial-25', 'pattern-tutorial-29'];
const EXPECTED_MATCHES = [null, true, false, true];
const SHORT = 'Reject one path that ends without another fork.';
const SPLIT = 'Reject one path that splits into two dead ends.';

/** Deterministic real mazes, checked by exactly the live game's pattern rule. */
export function createWorkedExamples() {
  const examples = SEEDS.map((seed, index) => {
    // The unchanged raw generator's level 2 provides the two route forks used
    // by structural-pattern Level 1. These are full mazes, not schematic walls.
    const maze = createMaze({ level: 2, seed });
    const pattern = extractPattern(maze);
    const reversed = index >= 2;
    const expectedFeatures = (reversed ? ['(DD)', 'D'] : ['D', '(DD)'])
      .map(branch => ({ options: 2, branches: [branch] }));
    if (JSON.stringify(pattern.features) !== JSON.stringify(expectedFeatures)) {
      throw new Error(`Worked maze ${index + 1} no longer has its documented branching structure.`);
    }
    return {
      number: index + 1,
      maze,
      pattern,
      compareWith: index ? index : null,
      isMatch: null,
      steps: reversed ? [SPLIT, SHORT] : [SHORT, SPLIT],
      verdict: index === 0 ? 'Remember' : index === 2 ? 'No match' : 'Match',
      explanation: [
        'Remember the order: a single dead end first, then a path that splits into two dead ends. There is no earlier maze to compare yet.',
        'Match with maze 1. The corridors are drawn differently, but the single dead end still comes first and the split comes second.',
        'No match with maze 2. The split now comes first and the single dead end comes second. Reversing their order changes the pattern.',
        'Match with maze 3. Both have the split first and the single dead end second, despite their different layouts.',
      ][index],
    };
  });
  for (let index = 1; index < examples.length; index += 1) {
    examples[index].isMatch = patternsMatch(examples[index].pattern, examples[index - 1].pattern);
    if (examples[index].isMatch !== EXPECTED_MATCHES[index]) {
      throw new Error(`Worked maze ${index + 1} no longer illustrates its stated n-back outcome.`);
    }
  }
  return examples;
}

function center(cell, size) {
  return [PAD + (cell % size + 0.5) * CELL, PAD + (Math.floor(cell / size) + 0.5) * CELL];
}

function rejectedEdges(maze, fork) {
  const onRoute = new Set(maze.solution);
  const edges = [];
  const pending = DIRECTIONS.map(direction => neighbor(maze, fork, direction))
    .filter(cell => cell !== null && !onRoute.has(cell)).map(cell => [fork, cell]);
  const visited = new Set(onRoute);
  while (pending.length) {
    const [parent, cell] = pending.pop();
    if (visited.has(cell)) continue;
    visited.add(cell);
    edges.push([parent, cell]);
    for (const direction of DIRECTIONS) {
      const next = neighbor(maze, cell, direction);
      if (next !== null && !visited.has(next)) pending.push([cell, next]);
    }
  }
  return edges;
}

/** Exact SVG of the supplied maze, useful both in help and exported examples. */
export function exampleMazeSvg(maze, number = 1) {
  const extent = maze.size * CELL + PAD * 2;
  const layers = [];
  for (let index = 1; index < maze.size; index += 1) {
    const coordinate = PAD + index * CELL;
    layers.push(`<path class="maze-grid" d="M${coordinate} ${PAD}V${extent - PAD}M${PAD} ${coordinate}H${extent - PAD}"/>`);
  }
  maze.decisionCells.forEach((fork, index) => {
    const branches = rejectedEdges(maze, fork).map(([from, to]) => {
      const [fx, fy] = center(from, maze.size);
      const [tx, ty] = center(to, maze.size);
      return `M${fx} ${fy}L${tx} ${ty}`;
    }).join('');
    layers.push(`<path class="example-branch example-branch-${index + 1}" d="${branches}"/>`);
  });
  layers.push(`<polyline class="maze-route" points="${maze.solution.map(cell => center(cell, maze.size).join(',')).join(' ')}"/>`);
  for (let cell = 0; cell < maze.cells.length; cell += 1) {
    const x = PAD + cell % maze.size * CELL;
    const y = PAD + Math.floor(cell / maze.size) * CELL;
    const walls = maze.cells[cell].walls;
    let d = '';
    if (walls[0]) d += `M${x} ${y}h${CELL}`;
    if (walls[3]) d += `M${x} ${y}v${CELL}`;
    if (cell % maze.size === maze.size - 1 && walls[1]) d += `M${x + CELL} ${y}v${CELL}`;
    if (Math.floor(cell / maze.size) === maze.size - 1 && walls[2]) d += `M${x} ${y + CELL}h${CELL}`;
    if (d) layers.push(`<path class="maze-wall" d="${d}"/>`);
  }
  for (const cell of maze.junctions) {
    const [cx, cy] = center(cell, maze.size);
    const index = maze.decisionCells.indexOf(cell);
    if (index < 0) layers.push(`<circle class="maze-fork" cx="${cx}" cy="${cy}" r="4.5"/>`);
    else {
      layers.push(`<circle class="example-fork example-fork-${index + 1}" cx="${cx}" cy="${cy}" r="11"/>`);
      layers.push(`<text class="maze-decision-label" x="${cx}" y="${cy}">${index + 1}</text>`);
    }
  }
  const [sx, sy] = center(maze.start, maze.size);
  const [ex, ey] = center(maze.end, maze.size);
  layers.push(`<circle class="maze-start" cx="${sx}" cy="${sy}" r="14"/><text class="maze-start-label" x="${sx}" y="${sy}">IN</text>`);
  layers.push(`<rect class="maze-exit" x="${ex - 14}" y="${ey - 14}" width="28" height="28" rx="5"/><text class="maze-exit-label" x="${ex}" y="${ey}">OUT</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${extent} ${extent}" role="img" aria-labelledby="example-maze-${number}-title example-maze-${number}-description"><title id="example-maze-${number}-title">Maze ${number}: solved ${maze.size} by ${maze.size} maze</title><desc id="example-maze-${number}-description">The green route connects IN to OUT. Numbered forks are read in route order. Gold shows the rejected path at fork 1; violet shows the rejected path at fork 2. Corridor walls and branching paths are drawn from the real maze.</desc>${layers.join('')}</svg>`;
}

/** Render once on demand. Showing examples does not read or change live history. */
export function renderWorkedExamples(container) {
  if (!container || container.dataset.examplesReady === 'true') return;
  const document = container.ownerDocument;
  const cards = createWorkedExamples().map(example => {
    const article = document.createElement('article');
    article.className = 'worked-maze';
    const heading = document.createElement('div');
    heading.className = 'worked-maze-heading';
    const title = document.createElement('h4');
    title.textContent = `Maze ${example.number}`;
    const verdict = document.createElement('span');
    verdict.className = `example-verdict ${example.isMatch === null ? 'remember' : example.isMatch ? 'match' : 'different'}`;
    verdict.textContent = example.verdict;
    heading.append(title, verdict);
    const comparison = document.createElement('p');
    comparison.className = 'example-comparison';
    comparison.textContent = example.compareWith ? `Compare with maze ${example.compareWith}` : 'First maze: build a memory';
    const board = document.createElement('div');
    board.className = 'example-board';
    board.innerHTML = exampleMazeSvg(example.maze, example.number);
    const steps = document.createElement('ol');
    steps.className = 'example-steps';
    for (const [index, instruction] of example.steps.entries()) {
      const step = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = `Fork ${index + 1}`;
      const detail = document.createElement('span');
      detail.textContent = instruction;
      step.append(label, detail);
      steps.append(step);
    }
    const explanation = document.createElement('p');
    explanation.className = 'example-explanation';
    explanation.textContent = example.explanation;
    article.append(heading, comparison, board, steps, explanation);
    return article;
  });
  container.replaceChildren(...cards);
  container.dataset.examplesReady = 'true';
}

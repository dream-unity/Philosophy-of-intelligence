import { createMaze, makeRng } from './engine.mjs?v=cv3';

const OFFSETS = size => [-size, 1, size, -1];
const copyCells = cells => cells.map(cell => ({ walls: [...cell.walls] }));

function graphFor(maze) {
  const offsets = OFFSETS(maze.size);
  return maze.cells.map((cell, index) => cell.walls.flatMap((wall, direction) => wall ? [] : [index + offsets[direction]]));
}

function pathBetween(graph, start, end) {
  const parents = new Int16Array(graph.length).fill(-1);
  const queue = [start];
  parents[start] = start;
  for (let cursor = 0; cursor < queue.length && parents[end] < 0; cursor += 1) {
    for (const next of graph[queue[cursor]]) {
      if (parents[next] >= 0) continue;
      parents[next] = queue[cursor];
      queue.push(next);
    }
  }
  if (parents[end] < 0) throw new Error('Maze exit is unreachable.');
  const path = [end];
  while (path.at(-1) !== start) path.push(parents[path.at(-1)]);
  return path.reverse();
}

function signatureFor(features) {
  return features.map(feature => `${feature.options}:${[...feature.branches].sort().join('+')}`).join('|');
}

function analyze(maze) {
  const graph = graphFor(maze);
  const solution = pathBetween(graph, maze.start, maze.end);
  const features = [];
  const decisionCells = [];
  let substantialBranches = 0;
  // A corridor may bend or stretch without changing the branching relation.
  // Every actual split remains, including splits nested inside a rejected arm.
  function branchAt(cell, parent) {
    const children = graph[cell].filter(next => next !== parent).map(next => branchAt(next, cell));
    const count = 1 + children.reduce((sum, child) => sum + child.count, 0);
    const shape = children.length === 0 ? 'D' : children.length === 1 ? children[0].shape
      : `(${children.map(child => child.shape).sort().join('')})`;
    return { shape, count };
  }
  for (let index = 1; index < solution.length - 1; index += 1) {
    const cell = solution[index];
    if (graph[cell].length < 3) continue;
    const discarded = graph[cell].filter(next => next !== solution[index - 1] && next !== solution[index + 1])
      .map(next => branchAt(next, cell));
    features.push({ options: graph[cell].length - 1, branches: discarded.map(branch => branch.shape).sort() });
    decisionCells.push(cell);
    if (discarded.some(branch => branch.count >= 3)) substantialBranches += 1;
  }
  return {
    graph, solution, decisionCells, substantialBranches,
    pattern: { kind: 'structure', version: 1, features, signature: signatureFor(features) },
  };
}

/** Extract the entire ordered branching pattern from the real maze passages. */
export function extractPattern(maze) {
  return analyze(maze).pattern;
}

function validPattern(pattern) {
  return pattern?.kind === 'structure' && pattern.version === 1 && Array.isArray(pattern.features)
    && pattern.features.every(feature => [2, 3].includes(feature.options)
      && Array.isArray(feature.branches) && feature.branches.length === feature.options - 1
      && feature.branches.every(branch => typeof branch === 'string'));
}

/** Every fork and every nested rejected branch must agree, in route order. */
export function patternsMatch(first, second) {
  return Boolean(validPattern(first) && validPattern(second)
    && first.features.length === second.features.length
    && signatureFor(first.features) === signatureFor(second.features));
}

/** Number of ordered fork contexts which differ; useful for honest near misses. */
export function patternDistance(first, second) {
  if (!validPattern(first) || !validPattern(second)) return Infinity;
  const length = Math.max(first.features.length, second.features.length);
  let differences = 0;
  for (let index = 0; index < length; index += 1) {
    if (!first.features[index] || !second.features[index]
        || signatureFor([first.features[index]]) !== signatureFor([second.features[index]])) differences += 1;
  }
  return differences;
}

function quality(maze, info, forks) {
  return info.graph[maze.start].length === 1 && info.graph[maze.end].length === 1
    && info.decisionCells.length === forks
    && info.solution.length >= maze.size + forks * 2
    && info.substantialBranches >= Math.ceil(forks / 2);
}

function finishMaze(maze, seed, info = analyze(maze), generation = {}) {
  return {
    size: maze.size, cells: maze.cells, start: maze.start, end: maze.end,
    solution: info.solution,
    junctions: info.graph.flatMap((edges, cell) => edges.length >= 3 ? [cell] : []),
    decisionCells: info.decisionCells,
    pattern: info.pattern, seed: String(seed), generation,
  };
}

function setPassage(maze, first, second, open) {
  const direction = OFFSETS(maze.size).indexOf(second - first);
  maze.cells[first].walls[direction] = !open;
  maze.cells[second].walls[(direction + 2) % 4] = !open;
}

// Opening a wall creates exactly one cycle in a tree. Closing another edge of
// that cycle preserves connectivity and the unique start-to-exit solution.
function swapEdge(maze, rng) {
  const closed = [];
  for (let cell = 0; cell < maze.cells.length; cell += 1) {
    if (cell % maze.size < maze.size - 1 && maze.cells[cell].walls[1]) closed.push([cell, cell + 1]);
    if (cell < maze.cells.length - maze.size && maze.cells[cell].walls[2]) closed.push([cell, cell + maze.size]);
  }
  const [first, second] = closed[Math.floor(rng() * closed.length)];
  const cycle = pathBetween(graphFor(maze), first, second);
  const cut = Math.floor(rng() * (cycle.length - 1));
  setPassage(maze, first, second, true);
  setPassage(maze, cycle[cut], cycle[cut + 1], false);
}

function wallDifference(first, second) {
  let changes = 0;
  for (let cell = 0; cell < first.cells.length; cell += 1) {
    for (let direction = 0; direction < 4; direction += 1) {
      if (first.cells[cell].walls[direction] !== second.cells[cell].walls[direction]) changes += 1;
    }
  }
  return changes / 2;
}

function samePath(first, second) {
  return first.length === second.length && first.every((cell, index) => cell === second[index]);
}

function patternCounts(pattern) {
  const branches = pattern.features.flatMap(feature => feature.branches).join('');
  return `${(branches.match(/D/g) || []).length}:${(branches.match(/\(/g) || []).length}:${pattern.features.map(feature => feature.options).sort().join('')}`;
}

/** A geometric transform only changes presentation, never the extracted rule. */
export function transformMaze(maze, { turns = 0, reflect = false } = {}) {
  const size = maze.size;
  const rotate = ((Math.trunc(turns) % 4) + 4) % 4;
  const mapping = maze.cells.map((_, cell) => {
    let x = cell % size;
    let y = Math.floor(cell / size);
    if (reflect) x = size - 1 - x;
    for (let turn = 0; turn < rotate; turn += 1) [x, y] = [size - 1 - y, x];
    return y * size + x;
  });
  const changed = { size, cells: maze.cells.map(() => ({ walls: [true, true, true, true] })),
    start: mapping[maze.start], end: mapping[maze.end] };
  for (let cell = 0; cell < maze.cells.length; cell += 1) {
    if (cell % size < size - 1 && !maze.cells[cell].walls[1]) setPassage(changed, mapping[cell], mapping[cell + 1], true);
    if (cell < maze.cells.length - size && !maze.cells[cell].walls[2]) setPassage(changed, mapping[cell], mapping[cell + size], true);
  }
  return finishMaze(changed, maze.seed, undefined, maze.generation || {});
}

function mutatePattern(source, wanted, forks, seed, nearMiss) {
  const rng = makeRng(`${seed}|mutations`);
  const initial = analyze(source);
  let current = { size: source.size, cells: copyCells(source.cells), start: source.start, end: source.end };
  let best = null;
  let bestValue = -Infinity;
  let bestCountPreserving = null;
  let bestCountValue = -Infinity;
  const preferCounts = nearMiss && wanted.features.some(feature => (feature.branches.join('').match(/D/g) || []).length >= 4);
  const minimumChanges = Math.max(8, Math.floor(source.cells.length * 0.18));
  const attempts = nearMiss ? 600 : 1000;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate = { ...current, cells: copyCells(current.cells) };
    // Paired swaps let the walk escape a local arrangement without requiring
    // the intermediate board to have the target topology.
    swapEdge(candidate, rng);
    if (attempt % 5 === 0) swapEdge(candidate, rng);
    const info = analyze(candidate);
    if (!quality(candidate, info, forks)) continue;
    const distance = patternDistance(info.pattern, wanted);
    if (nearMiss ? distance > 1 : distance !== 0) continue;
    current = candidate;
    if (nearMiss && distance !== 1) continue;
    const changes = wallDifference(source, candidate);
    const routeChanged = !samePath(initial.solution, info.solution);
    if (changes === 0 && !routeChanged) continue;
    const value = changes + (routeChanged ? source.cells.length * 4 : 0);
    if (value > bestValue) {
      bestValue = value;
      best = finishMaze(candidate, seed, info, {
        method: nearMiss ? 'one-fork-variation' : 'structure-preserving-redraw',
        sourceSeed: source.seed, wallChanges: changes, routeChanged,
      });
    }
    const countsPreserved = patternCounts(info.pattern) === patternCounts(wanted);
    if (nearMiss && countsPreserved && value > bestCountValue) {
      bestCountValue = value;
      bestCountPreserving = finishMaze(candidate, seed, info, {
        method: 'nested-structure-variation', sourceSeed: source.seed,
        wallChanges: changes, routeChanged, countsPreserved: true,
      });
    }
    if (routeChanged && changes >= minimumChanges && (!preferCounts || countsPreserved)) break;
  }
  return bestCountPreserving || best;
}

function freshMaze(level, seed) {
  const maze = createMaze({ level: level + 1, seed });
  return finishMaze(maze, seed, undefined, { method: 'new-maze' });
}

/**
 * Level 1 begins with two related decisions; every next level adds one.
 * Requested targets are redrawn from an actual earlier maze and then verified
 * by extraction. Nontargets are likewise accepted only after a real mismatch.
 */
export function createPatternMaze({ level = 1, seed = 'cognivision-pattern', matchPattern = null,
  sourceMaze = null, avoidPattern = null, nearMiss = false } = {}) {
  if (!Number.isInteger(level) || level < 1 || level > 6) throw new RangeError('Pattern level must be from 1 to 6.');
  const sessionSeed = String(seed);
  const forks = level + 1;
  if (matchPattern) {
    if (!sourceMaze || !patternsMatch(extractPattern(sourceMaze), matchPattern)
        || matchPattern.features.length !== forks) throw new TypeError('A matching source maze is required to redraw this pattern.');
    let maze = mutatePattern(sourceMaze, matchPattern, forks, sessionSeed, false);
    // Degenerate geometry may resist bounded edge swaps. The fallback remains
    // a genuine pattern match, visibly transformed; it is never mislabeled as
    // a different branching structure or allowed to block the timed game.
    if (!maze) maze = finishMaze({ ...sourceMaze, cells: copyCells(sourceMaze.cells) }, sessionSeed, undefined,
      { method: 'transformed-source-fallback', sourceSeed: sourceMaze.seed, wallChanges: 0, routeChanged: false });
    const rng = makeRng(`${sessionSeed}|presentation`);
    maze = transformMaze(maze, { turns: 1 + Math.floor(rng() * 3), reflect: rng() < 0.5 });
    maze.seed = sessionSeed;
    if (!patternsMatch(maze.pattern, matchPattern)) throw new Error('Redrawn maze does not preserve its requested pattern.');
    return maze;
  }
  if (nearMiss && sourceMaze && avoidPattern && patternsMatch(extractPattern(sourceMaze), avoidPattern)) {
    // Reversing a non-palindromic route changes its ORDER without changing any
    // component, leaf count, split count, or multiset of fork contexts. Redraw
    // that reordered structure so recognizing an old board is insufficient.
    const reordered = finishMaze({ ...sourceMaze, cells: copyCells(sourceMaze.cells),
      start: sourceMaze.end, end: sourceMaze.start }, `${sessionSeed}|reordered`);
    const distance = patternDistance(reordered.pattern, avoidPattern);
    const orderRng = makeRng(`${sessionSeed}|lure-choice`);
    if (distance > 0 && (distance <= 2 || orderRng() < 0.65)) {
      let maze = mutatePattern(reordered, reordered.pattern, forks, sessionSeed, false) || reordered;
      maze.generation = { ...maze.generation, method: 'reordered-structure', sourceSeed: sourceMaze.seed,
        countsPreserved: true, differentForks: distance };
      const rng = makeRng(`${sessionSeed}|presentation`);
      maze = transformMaze(maze, { turns: Math.floor(rng() * 4), reflect: rng() < 0.5 });
      maze.seed = sessionSeed;
      if (!patternsMatch(maze.pattern, avoidPattern)) return maze;
    }
    let maze = mutatePattern(sourceMaze, avoidPattern, forks, sessionSeed, true);
    if (maze && !patternsMatch(maze.pattern, avoidPattern)) {
      const rng = makeRng(`${sessionSeed}|presentation`);
      maze = transformMaze(maze, { turns: Math.floor(rng() * 4), reflect: rng() < 0.5 });
      maze.seed = sessionSeed;
      return maze;
    }
  }
  for (let attempt = 0; attempt < 128; attempt += 1) {
    const maze = freshMaze(level, `${sessionSeed}|fresh:${attempt}`);
    maze.seed = sessionSeed;
    if (!avoidPattern || !patternsMatch(maze.pattern, avoidPattern)) return maze;
  }
  throw new Error('Unable to construct a different branching pattern.');
}

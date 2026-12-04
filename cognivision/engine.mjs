/**
 * Cognivision's deterministic maze and rolling recall engine.
 *
 * A feature is the compass direction chosen when leaving a genuine junction
 * on the unique solution. Corridor bends are deliberately not features.
 */
export const DIRECTIONS = Object.freeze(['N', 'E', 'S', 'W']);
const DELTAS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const SIZES = [5, 5, 6, 7, 8, 9, 10];

function integerInRange(value, minimum, maximum, name) {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${name} must be an integer from ${minimum} to ${maximum}.`);
  }
  return value;
}

/** A portable seeded PRNG. Strings and numbers are supported as seeds. */
export function makeRng(seed = 'cognivision') {
  const input = String(seed);
  let state = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    state = Math.imul(state ^ input.charCodeAt(i), 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let result = Math.imul(state ^ (state >>> 15), state | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function freshSeed() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function gridNeighbor(size, cell, direction) {
  const x = cell % size;
  const y = Math.floor(cell / size);
  const [dx, dy] = DELTAS[direction];
  const nx = x + dx;
  const ny = y + dy;
  return nx >= 0 && nx < size && ny >= 0 && ny < size ? ny * size + nx : null;
}

/** Return the adjacent cell only when a passage exists. */
export function neighbor(maze, cell, direction) {
  const index = DIRECTIONS.indexOf(direction);
  if (!maze || index < 0 || !Number.isInteger(cell) || cell < 0 || cell >= maze.cells.length) return null;
  if (maze.cells[cell].walls[index]) return null;
  return gridNeighbor(maze.size, cell, index);
}

function carve(cells, first, second, direction) {
  cells[first].walls[direction] = false;
  cells[second].walls[(direction + 2) % 4] = false;
}

function emptyCells(size) {
  return Array.from({ length: size * size }, () => ({ walls: [true, true, true, true] }));
}

// Growing-tree generation mixes winding corridors and plausible side branches.
// Every carve joins an unvisited cell: connectivity and acyclicity are built in.
function growingTree(size, rng) {
  const cells = emptyCells(size);
  const initial = Math.floor(rng() * cells.length);
  const visited = new Uint8Array(cells.length);
  const active = [initial];
  visited[initial] = 1;
  const corridorPreference = 0.5 + rng() * 0.35;

  while (active.length) {
    const activeIndex = rng() < corridorPreference ? active.length - 1 : Math.floor(rng() * active.length);
    const current = active[activeIndex];
    const options = [];
    for (let direction = 0; direction < 4; direction += 1) {
      const next = gridNeighbor(size, current, direction);
      if (next !== null && !visited[next]) options.push([next, direction]);
    }
    if (!options.length) {
      active.splice(activeIndex, 1);
      continue;
    }
    const [next, direction] = options[Math.floor(rng() * options.length)];
    carve(cells, current, next, direction);
    visited[next] = 1;
    active.push(next);
  }
  return cells;
}

function adjacency(size, cells) {
  return cells.map((cell, index) => cell.walls.flatMap((wall, direction) => (
    wall ? [] : [gridNeighbor(size, index, direction)]
  )));
}

function sideBranchSize(graph, root, excluded) {
  const stack = [[root, excluded]];
  let count = 0;
  while (stack.length) {
    const [cell, parent] = stack.pop();
    count += 1;
    for (const next of graph[cell]) if (next !== parent) stack.push([next, cell]);
  }
  return count;
}

function candidatesFor(size, cells, features, rng) {
  const graph = adjacency(size, cells);
  const leaves = graph.flatMap((edges, cell) => edges.length === 1 ? [cell] : []);
  const candidates = [];
  for (let startIndex = 0; startIndex < leaves.length; startIndex += 1) {
    const start = leaves[startIndex];
    const parents = new Int16Array(cells.length).fill(-1);
    const queue = [start];
    parents[start] = start;
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const cell = queue[cursor];
      for (const next of graph[cell]) {
        if (parents[next] !== -1) continue;
        parents[next] = cell;
        queue.push(next);
      }
    }
    for (let endIndex = startIndex + 1; endIndex < leaves.length; endIndex += 1) {
      const end = leaves[endIndex];
      const path = [end];
      let current = end;
      let forkCount = 0;
      while (current !== start) {
        current = parents[current];
        if (graph[current].length >= 3) forkCount += 1;
        path.push(current);
      }
      if (forkCount !== features) continue;
      path.reverse();
      let substantialBranches = 0;
      let branchScore = 0;
      for (let step = 1; step < path.length - 1; step += 1) {
        if (graph[path[step]].length < 3) continue;
        let largestBranch = 0;
        for (const next of graph[path[step]]) {
          if (next === path[step - 1] || next === path[step + 1]) continue;
          largestBranch = Math.max(largestBranch, sideBranchSize(graph, next, path[step]));
        }
        if (largestBranch >= 3) substantialBranches += 1;
        branchScore += Math.log2(largestBranch + 1);
      }
      const separation = Math.abs((start % size) - (end % size))
        + Math.abs(Math.floor(start / size) - Math.floor(end / size));
      candidates.push({
        path,
        substantialBranches,
        score: path.length + separation * 0.5 + branchScore * 1.5 + rng() * 9,
      });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return { graph, candidates };
}

// This spanning comb guarantees an exact-feature candidate if rejection runs
// out. Normal boards use growingTree; the bounded fallback never hangs a UI.
function fallbackTree(size, rng) {
  const cells = emptyCells(size);
  const rotate = Math.floor(rng() * 4);
  const reflect = rng() < 0.5;
  const transform = (x, y) => {
    let tx = reflect ? size - 1 - x : x;
    let ty = y;
    for (let i = 0; i < rotate; i += 1) [tx, ty] = [size - 1 - ty, tx];
    return ty * size + tx;
  };
  const connect = (ax, ay, bx, by) => {
    const first = transform(ax, ay);
    const second = transform(bx, by);
    const direction = [first - size, first + 1, first + size, first - 1].indexOf(second);
    carve(cells, first, second, direction);
  };
  for (let x = 0; x < size; x += 1) {
    if (x + 1 < size) connect(x, 0, x + 1, 0);
    for (let y = 0; y + 1 < size; y += 1) connect(x, y, x, y + 1);
  }
  return cells;
}

function directionBetween(size, first, second) {
  if (second === first - size) return 'N';
  if (second === first + size) return 'S';
  return second > first ? 'E' : 'W';
}

export function createMaze({ level = 1, seed = freshSeed() } = {}) {
  integerInRange(level, 1, 7, 'Level');
  const size = SIZES[level - 1];
  const rng = makeRng(seed);
  const meetsPlanningMinimum = candidate => candidate.path.length >= size + level * 2
    && candidate.substantialBranches >= Math.ceil(level / 2);
  let selected = null;

  for (let attempt = 0; attempt < 32; attempt += 1) {
    const cells = growingTree(size, rng);
    const { graph, candidates } = candidatesFor(size, cells, level, rng);
    const eligible = candidates.filter(meetsPlanningMinimum);
    if (!eligible.length) continue;
    // Quality requirements are gates, not score bonuses. A short route with a
    // large unused subtree must never displace a qualifying planning challenge.
    // Sampling among strong eligible candidates still varies route lengths.
    const chosen = eligible[Math.floor(rng() * Math.min(4, eligible.length))];
    selected = { cells, graph, chosen };
    break;
  }

  if (!selected) {
    const cells = fallbackTree(size, rng);
    const { graph, candidates } = candidatesFor(size, cells, level, rng);
    const eligible = candidates.filter(meetsPlanningMinimum);
    if (!eligible.length) throw new Error('Unable to construct a maze with the requested features.');
    selected = { cells, graph, chosen: eligible[Math.floor(rng() * Math.min(4, eligible.length))] };
  }

  const { cells, graph, chosen } = selected;
  const solution = rng() < 0.5 ? [...chosen.path].reverse() : [...chosen.path];
  const decisionCells = solution.filter(cell => graph[cell].length >= 3);
  const features = [];
  for (let step = 0; step < solution.length - 1; step += 1) {
    if (graph[solution[step]].length >= 3) {
      features.push(directionBetween(size, solution[step], solution[step + 1]));
    }
  }

  return {
    size,
    cells,
    start: solution[0],
    end: solution[solution.length - 1],
    solution,
    junctions: graph.flatMap((edges, cell) => edges.length >= 3 ? [cell] : []),
    decisionCells,
    pattern: { kind: 'route', features },
    seed: String(seed),
  };
}

/** History contains only completed mazes, ordered oldest to newest. */
export function getRecallTarget(history, n) {
  integerInRange(n, 1, 5, 'N-back');
  if (!Array.isArray(history)) throw new TypeError('History must be an array.');
  return history.length >= n ? history[history.length - n] : null;
}

function patternFeatures(pattern) {
  if (!pattern || pattern.kind !== 'route' || !Array.isArray(pattern.features)
      || !pattern.features.every(feature => DIRECTIONS.includes(feature))) {
    throw new TypeError('Expected a route pattern containing compass directions.');
  }
  return pattern.features;
}

export function gradeRecall(pattern, answer) {
  const features = patternFeatures(pattern);
  const response = Array.isArray(answer) ? answer : [];
  const matches = features.reduce((count, feature, index) => count + Number(response[index] === feature), 0);
  return { correct: response.length === features.length && matches === features.length, matches, total: features.length };
}

function copyPattern(pattern) {
  return { kind: pattern.kind, features: [...pattern.features] };
}

export function createSession({ level = 1, n = 1, seed = freshSeed(), rounds = 8 } = {}) {
  integerInRange(level, 1, 6, 'Level');
  integerInRange(n, 1, 5, 'N-back');
  integerInRange(rounds, 1, 100, 'Scored rounds');
  const sessionSeed = String(seed);
  return {
    version: 1,
    level,
    n,
    seed: sessionSeed,
    rounds,
    roundIndex: 0,
    history: [],
    maze: createMaze({ level, seed: `${sessionSeed}|maze:0` }),
    complete: false,
    score: { correct: 0, total: 0, featureMatches: 0, featureTotal: 0 },
    lastResult: null,
  };
}

/**
 * Commit one SOLVED maze and generate the next. The UI checks route completion;
 * this pure engine owns lag, answer validation, scoring and history indexing.
 * Completed sessions are idempotent. Warm-up answers are ignored.
 */
export function advanceSession(session, answer = null) {
  if (session.complete) return session;
  const target = getRecallTarget(session.history, session.n);
  const warmup = target === null;
  const currentPattern = copyPattern(session.maze.pattern);
  let grading = { correct: null, matches: 0, total: 0 };
  let response = [];
  if (!warmup) {
    if (!Array.isArray(answer) || answer.length !== target.pattern.features.length
        || !answer.every(direction => DIRECTIONS.includes(direction))) {
      throw new RangeError('Complete every recall position before submitting.');
    }
    response = [...answer];
    grading = gradeRecall(target.pattern, response);
  }
  const result = {
    roundIndex: session.roundIndex,
    currentPattern,
    targetPattern: target ? copyPattern(target.pattern) : null,
    targetRoundIndex: target ? target.roundIndex : null,
    answer: response,
    warmup,
    ...grading,
  };
  const record = {
    roundIndex: session.roundIndex,
    pattern: copyPattern(currentPattern),
    answer: [...response],
    warmup,
    correct: grading.correct,
    targetRoundIndex: result.targetRoundIndex,
  };
  const roundIndex = session.roundIndex + 1;
  const complete = roundIndex >= session.n + session.rounds;
  const score = {
    correct: session.score.correct + Number(grading.correct === true),
    total: session.score.total + Number(!warmup),
    featureMatches: session.score.featureMatches + grading.matches,
    featureTotal: session.score.featureTotal + grading.total,
  };
  return {
    ...session,
    roundIndex,
    history: [...session.history, record],
    maze: complete ? null : createMaze({ level: session.level, seed: `${session.seed}|maze:${roundIndex}` }),
    complete,
    score,
    lastResult: result,
  };
}

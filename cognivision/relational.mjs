import { makeRng } from './engine.mjs?v=cv5';

const TILE = 4;
const COUNTS = [1, 2, 4, 5, 6, 7];
const IDS = ['first-path', 'path-order', 'whole-map', 'area-contents', 'route-role', 'other-exit'];
const PARTS = [
  'The shape of the path; use the first outlined area when there are several.',
  'The shapes of the way through the other areas, in order.',
  'How all the outlined areas connect, including areas the solution does not use.',
  'How the passages join inside each area, and where that kind of area belongs in the map.',
  'Where the successful journey starts, passes through and finishes in that map.',
  'Where the way to the second exit stays with the first route and separates into other areas.',
];
export const LEVELS = Object.freeze([
  { id: 'easy-path', name: 'A small path', short: 'One simple path shape', description: 'Find IN and OUT. Remember whether the way is straight, bends once, bends around, or zigzags. Turning or flipping the drawing, or making a straight passage longer, does not change its shape.' },
  { id: 'ordered-paths', name: 'Put the parts in order', short: 'Path shapes in order', description: 'The faint outlines divide the maze into small areas. Find the way to OUT and remember the shape of its path inside each area, starting at IN.' },
  { id: 'whole-map', name: 'See the whole map', short: 'Paths and area connections', description: 'Remember the path shapes and how all the areas connect. Include areas the successful route does not visit. The same number of areas can be connected differently.' },
  { id: 'area-contents', name: 'Put each part in its place', short: 'Paths, connections and contents', description: 'Also remember how the passages join inside each area and where that kind of area belongs in the map. For these internal connections, ignore bends and lengths; keep comparing the successful path shapes as before. The same collection of small mazes can belong to different places.' },
  { id: 'route-role', name: 'Fit the journey to the map', short: 'How the route uses the map', description: 'Also compare where the successful journey starts, passes through and finishes within the whole arrangement. A familiar map can be used in a different way.' },
  { id: 'other-exit', name: 'Imagine another destination', short: 'Two plans in the same map', description: 'OUT is the normal exit. OUT 2 is a second possible destination. Also remember which areas the two routes share, and where they go their separate ways.' },
].map((rule, index) => Object.freeze({ ...rule, level: index + 1, parts: Object.freeze(PARTS.slice(0, index + 1)) })));

export function getLevelRule(level = 1) {
  if (!Number.isInteger(level) || level < 1 || level > LEVELS.length) throw new RangeError('Choose a level from 1 to 6.');
  return LEVELS[level - 1];
}

const copy = value => JSON.parse(JSON.stringify(value));
const offsets = size => [-size, 1, size, -1];
const randomItem = (items, rng) => items[Math.floor(rng() * items.length)];
function gridNext(size, cell, direction) {
  const x = cell % size; const y = Math.floor(cell / size);
  if (direction === 0) return y ? cell - size : null;
  if (direction === 1) return x + 1 < size ? cell + 1 : null;
  if (direction === 2) return y + 1 < size ? cell + size : null;
  return x ? cell - 1 : null;
}
function blank(size) { return Array.from({ length: size * size }, () => ({ walls: [true, true, true, true] })); }
function connect(maze, a, b, open = true) {
  const direction = offsets(maze.size).indexOf(b - a);
  if (direction < 0 || gridNext(maze.size, a, direction) !== b) throw new Error('A passage must join neighbouring squares.');
  maze.cells[a].walls[direction] = !open;
  maze.cells[b].walls[(direction + 2) % 4] = !open;
}
function graphFor(maze) {
  const active = new Set(maze.activeCells || maze.cells.map((_, i) => i));
  return maze.cells.map((cell, index) => !active.has(index) ? [] : cell.walls.flatMap((wall, direction) => {
    const next = gridNext(maze.size, index, direction);
    if (wall) return [];
    if (next === null || !active.has(next) || maze.cells[next].walls[(direction + 2) % 4]) throw new Error('An open passage must be reciprocal and walkable.');
    return [next];
  }));
}
function pathBetween(graph, start, end) {
  const parents = new Map([[start, null]]); const queue = [start];
  for (let i = 0; i < queue.length && !parents.has(end); i += 1) for (const next of graph[queue[i]]) {
    if (!parents.has(next)) { parents.set(next, queue[i]); queue.push(next); }
  }
  if (!parents.has(end)) throw new Error('The destination must be reachable.');
  const result = [];
  for (let at = end; at !== null; at = parents.get(at)) result.push(at);
  return result.reverse();
}
function turnShape(path, size) {
  const directions = path.slice(1).map((cell, index) => offsets(size).indexOf(cell - path[index]));
  let result = '';
  for (let i = 1; i < directions.length; i += 1) {
    const difference = (directions[i] - directions[i - 1] + 4) % 4;
    if (difference === 1) result += 'R';
    else if (difference === 3) result += 'L';
    else if (difference === 2) result += 'B';
  }
  const mirrored = result.replace(/[LR]/g, value => value === 'L' ? 'R' : 'L');
  return result < mirrored ? result : mirrored;
}

// Suppress unmarked corridor squares, then canonically encode the tree from
// every possible root. Names, coordinates and drawing orientation never enter.
function treeCode(graph, nodes, labels = new Map(), compress = false) {
  if (!nodes.length) return '';
  const included = new Set(nodes);
  const local = new Map(nodes.map(node => [node, graph[node].filter(next => included.has(next))]));
  if (compress && !labels.size && nodes.every(node => local.get(node).length <= 2)) return 'path';
  let kept = nodes;
  if (compress) kept = nodes.filter(node => local.get(node).length !== 2 || labels.has(node));
  if (!kept.length) throw new Error('Area passages must form a tree.');
  const keptSet = new Set(kept);
  const reduced = new Map(kept.map(node => [node, local.get(node).map(next => {
    let parent = node; let at = next;
    while (!keptSet.has(at)) { const onwards = local.get(at).find(value => value !== parent); parent = at; at = onwards; }
    return at;
  })]));
  const encode = (node, parent) => `${JSON.stringify(labels.get(node) ?? '')}[${reduced.get(node).filter(next => next !== parent).map(next => encode(next, node)).sort().join('')}]`;
  return kept.map(node => encode(node, null)).sort()[0];
}
function analyze(maze) {
  const level = maze.level || maze.pattern?.level || 1; getLevelRule(level);
  const graph = graphFor(maze);
  const solution = pathBetween(graph, maze.start, maze.end);
  const owner = new Map();
  const regionNodes = maze.regions.map((region, index) => {
    const cells = region.cells.filter(cell => (maze.activeCells || region.cells).includes(cell));
    for (const cell of cells) {
      if (owner.has(cell)) throw new Error('Areas must not overlap.');
      owner.set(cell, index);
    }
    return cells;
  });
  if ((maze.activeCells || []).some(cell => !owner.has(cell))) throw new Error('Every walkable square must belong to a visible area.');
  const map = maze.regions.map(() => []);
  for (const cell of maze.activeCells) for (const next of graph[cell]) {
    const a = owner.get(cell); const b = owner.get(next);
    if (a !== b && !map[a].includes(b)) map[a].push(b);
  }
  const visitsFor = path => path.map(cell => owner.get(cell)).filter((area, index, all) => !index || area !== all[index - 1]);
  const visits = visitsFor(solution);
  if (new Set(visits).size !== visits.length) throw new Error('Each outlined area must be connected by a single tree of doorways.');
  const shapes = visits.map(area => turnShape(solution.filter(cell => owner.get(cell) === area), maze.size));
  const areaShapes = regionNodes.map(nodes => treeCode(graph, nodes, new Map(), true));
  const mapNodes = map.map((_, i) => i);
  const worldLabels = new Map(mapNodes.map(i => [i, areaShapes[i]]));
  const roleLabels = new Map(mapNodes.map(i => [i, [areaShapes[i], visits.indexOf(i)]]));
  const values = [shapes[0], shapes.slice(1), treeCode(map, mapNodes), treeCode(map, mapNodes, worldLabels), treeCode(map, mapNodes, roleLabels)];
  let alternateSolution = null; let alternateVisits = null; let sharedAreas = null;
  if (level >= 6) {
    if (!Number.isInteger(maze.alternateEnd)) throw new Error('This level needs a visible second exit.');
    alternateSolution = pathBetween(graph, maze.start, maze.alternateEnd);
    alternateVisits = visitsFor(alternateSolution);
    sharedAreas = 0;
    while (visits[sharedAreas] !== undefined && visits[sharedAreas] === alternateVisits[sharedAreas]) sharedAreas += 1;
    const dualLabels = new Map(mapNodes.map(i => [i, [areaShapes[i], visits.indexOf(i), alternateVisits.indexOf(i)]]));
    values.push({ map: treeCode(map, mapNodes, dualLabels), sharedAreas });
  }
  const features = values.slice(0, level).map((value, index) => ({ id: IDS[index], value }));
  const pattern = { kind: 'layered', version: 1, level, features, signature: JSON.stringify(features) };
  return { graph, owner, map, solution, visits, shapes, areaShapes, alternateSolution, alternateVisits, sharedAreas, pattern };
}
export function extractPattern(maze) { return analyze(maze).pattern; }
function validPattern(pattern) {
  return pattern?.kind === 'layered' && pattern.version === 1 && Number.isInteger(pattern.level)
    && pattern.level >= 1 && pattern.level <= 6 && Array.isArray(pattern.features)
    && pattern.features.length === pattern.level && pattern.features.every((feature, i) => feature?.id === IDS[i] && Object.hasOwn(feature, 'value'));
}
export function patternsMatch(first, second) {
  return Boolean(validPattern(first) && validPattern(second) && first.level === second.level
    && JSON.stringify(first.features) === JSON.stringify(second.features));
}
export function patternDistance(first, second) {
  if (!validPattern(first) || !validPattern(second) || first.level !== second.level) return Infinity;
  return first.features.reduce((sum, feature, index) => sum + (JSON.stringify(feature.value) !== JSON.stringify(second.features[index].value)), 0);
}
export function shapeName(value) {
  if (value === '') return 'straight';
  if (value === 'L') return 'one bend';
  if (value === 'LL') return 'around two corners the same way';
  if (value === 'LR') return 'a zigzag';
  if (value === 'LLL') return 'three corners around the same way';
  if (value === 'LLR') return 'two corners around, then one back the other way';
  if (value === 'LRL') return 'three corners zigzagging back and forth';
  if (value === 'LRR') return 'one corner, then two back the other way';
  const groups = [];
  for (const turn of value) {
    if (groups.at(-1)?.turn === turn) groups.at(-1).count += 1;
    else groups.push({ turn, count: 1 });
  }
  return `${value.length} bends: ${groups.map((group, i) => `${group.count} ${i ? 'back the other way' : 'the same way'}`).join(', then ')}`;
}
export function describePattern(pattern) {
  if (!validPattern(pattern)) return [];
  return pattern.features.map((feature, index) => index === 0 ? `First area: ${shapeName(feature.value)}.`
    : index === 1 ? `Then: ${feature.value.length ? feature.value.map(shapeName).join('; then ') : 'no other area'}.`
      : index === 2 ? 'The whole arrangement of connections between areas.'
        : index === 3 ? 'The arrangement of passages inside each area, in its place in the map.'
          : index === 4 ? 'The places the main journey uses within that arrangement.'
            : `The routes to the two exits share their first ${feature.value.sharedAreas} ${feature.value.sharedAreas === 1 ? 'area' : 'areas'}, with the same roles in the map.`);
}
export function comparePatterns(earlier, current) {
  if (!validPattern(earlier) || !validPattern(current)) return [];
  const earlierDescriptions = describePattern(earlier); const currentDescriptions = describePattern(current);
  return current.features.flatMap((feature, index) => JSON.stringify(feature.value) === JSON.stringify(earlier.features[index]?.value) ? [] : [{
    id: feature.id, index, label: PARTS[index], earlier: earlierDescriptions[index], current: currentDescriptions[index],
  }]);
}

/** Plain descriptions and drawing references derived from the visible walls.
 * Area numbers are teaching references only; they never enter the matcher. */
export function inspectMaze(maze) {
  const info = analyze(maze);
  const areas = maze.regions.map((region, index) => {
    const local = new Set(region.cells);
    const degrees = region.cells.map(cell => info.graph[cell].filter(next => local.has(next)).length);
    const meetings = degrees.filter(degree => degree >= 3);
    const ends = degrees.filter(degree => degree <= 1).length;
    const description = meetings.length === 0 ? 'one continuous passage without a split'
      : meetings.length === 1 ? `${meetings[0]} passage ends joined at one place`
        : `${meetings.length} joined meeting places and ${ends} passage ends`;
    return { id: region.id, index, shape: info.areaShapes[index], description,
      neighbors: [...info.map[index]], routePosition: info.visits.indexOf(index),
      alternatePosition: info.alternateVisits ? info.alternateVisits.indexOf(index) : -1,
      routeShape: info.visits.includes(index) ? shapeName(info.shapes[info.visits.indexOf(index)]) : null,
      passageEnds: ends, meetingPlaces: meetings.length };
  });
  const hubs = info.map.map((edges, index) => ({ index, count: edges.length })).filter(item => item.count >= 3);
  const mapDescription = !hubs.length ? `${areas.length} areas connected in a single chain`
    : `${areas.length} areas, including ${hubs.map(hub => `Area ${hub.index + 1} connected to ${hub.count} other areas`).join('; ')}`;
  return { areas, routeAreas: [...info.visits], alternateAreas: info.alternateVisits ? [...info.alternateVisits] : [],
    sharedAreas: info.sharedAreas, routeShapes: info.shapes.map(shapeName), mapDescription,
    solution: [...info.solution], alternateSolution: info.alternateSolution ? [...info.alternateSolution] : [] };
}

function rawMaze(level, size) { return { level, size, cells: blank(size), activeCells: [], regions: [], start: 0, end: 0 }; }
function refresh(maze, seed, generation = {}, template = null) {
  const info = analyze(maze);
  return { ...maze, seed: String(seed), solution: info.solution, alternateSolution: info.alternateSolution,
    junctions: maze.activeCells.filter(cell => info.graph[cell].length >= 3),
    decisionCells: info.solution.filter(cell => info.graph[cell].length >= 3), pattern: info.pattern,
    generation, ...(template ? { template } : {}) };
}
function localTree(rng) {
  const result = Array.from({ length: TILE * TILE }, () => []);
  const seen = new Set([Math.floor(rng() * TILE * TILE)]); const stack = [...seen];
  while (stack.length) {
    const at = stack.at(-1);
    const next = [0, 1, 2, 3].map(d => gridNext(TILE, at, d)).filter(cell => cell !== null && !seen.has(cell));
    if (!next.length) { stack.pop(); continue; }
    const chosen = randomItem(next, rng); result[at].push(chosen); result[chosen].push(at); seen.add(chosen); stack.push(chosen);
  }
  return result;
}
function regionFor(bounds, size, activeCells, id) {
  return { id, bounds: { ...bounds }, cells: activeCells.filter(cell => cell % size >= bounds.x && cell % size < bounds.x + bounds.width
    && Math.floor(cell / size) >= bounds.y && Math.floor(cell / size) < bounds.y + bounds.height) };
}
function rebuildRegions(maze) { maze.regions = maze.regions.map(region => regionFor(region.bounds, maze.size, maze.activeCells, region.id)); }
function easyMaze(seed) {
  const rng = makeRng(`${seed}|easy`); const maze = rawMaze(1, TILE);
  const shape = Math.floor(rng() * 4);
  const routes = [[4, 5, 6, 7], [0, 4, 8, 9, 10], [0, 4, 8, 9, 10, 6, 2], [0, 4, 5, 6, 10, 14]];
  const route = routes[shape]; const active = new Set(route);
  for (let i = 1; i < route.length; i += 1) connect(maze, route[i - 1], route[i]);
  // One short, harmless side path makes this an actual maze while keeping the
  // beginner's entire picture small. It never branches again.
  const choices = route.slice(1, -1).flatMap(cell => [0, 1, 2, 3].map(direction => [cell, gridNext(TILE, cell, direction)]))
    .filter(([, next]) => next !== null && !active.has(next));
  if (choices.length) { const [at, next] = randomItem(choices, rng); connect(maze, at, next); active.add(next); }
  maze.activeCells = [...active].sort((a, b) => a - b); maze.start = route[0]; maze.end = route.at(-1);
  maze.regions = [regionFor({ x: 0, y: 0, width: TILE, height: TILE }, TILE, maze.activeCells, 0)];
  return maze;
}
function makeLocal(terminals, endpoints, travel, level, rng) {
  let best = null; let bestScore = Infinity;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    const full = localTree(rng);
    if (endpoints.some(cell => full[cell].length !== 1)) continue;
    const keep = new Set([terminals[0]]);
    for (const terminal of terminals.slice(1)) for (const cell of pathBetween(full, terminals[0], terminal)) keep.add(cell);
    const route = travel ? pathBetween(full, travel[0], travel[1]) : [];
    const bends = turnShape(route, TILE).length;
    const extra = Math.floor(rng() * (level >= 4 ? 4 : 2));
    for (let i = 0; i < extra; i += 1) {
      const candidates = [...keep].flatMap(at => full[at].filter(next => !keep.has(next)).map(next => [at, next]));
      if (!candidates.length) break;
      keep.add(randomItem(candidates, rng)[1]);
    }
    const decisions = [...keep].filter(at => full[at].filter(next => keep.has(next)).length >= 3).length;
    const score = Math.max(0, bends - 3) * 30 + Math.max(0, route.length - 10) * 10 + decisions + keep.size * 0.05;
    if (score < bestScore) { best = { full, keep }; bestScore = score; }
    if (bends <= 3 && route.length <= 10 && decisions <= (level < 3 ? 2 : 4)) return { full, keep };
  }
  if (!best) {
    const error = new Error('Unable to build a small area with reachable endpoints.');
    error.code = 'MAZE_AREA_UNAVAILABLE'; throw error;
  }
  return best;
}
function freshMaze(level, seed) {
  if (level === 1) return easyMaze(seed);
  const rng = makeRng(`${seed}|areas`); const count = COUNTS[level - 1]; const span = level === 2 ? 2 : 3;
  const tiles = [{ x: level === 2 ? 0 : 1, y: level === 2 ? 0 : 1 }]; const edges = [];
  const occupied = new Set([`${tiles[0].x},${tiles[0].y}`]);
  while (tiles.length < count) {
    const choices = tiles.flatMap((tile, index) => [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => ({ parent: index, x: tile.x + dx, y: tile.y + dy })))
      .filter(tile => tile.x >= 0 && tile.y >= 0 && tile.x < span && tile.y < span && !occupied.has(`${tile.x},${tile.y}`));
    const choice = randomItem(choices, rng); const index = tiles.length;
    tiles.push({ x: choice.x, y: choice.y }); occupied.add(`${choice.x},${choice.y}`); edges.push([choice.parent, index]);
  }
  const map = tiles.map(() => []); for (const [a, b] of edges) { map[a].push(b); map[b].push(a); }
  const leaves = map.map((neighbors, index) => neighbors.length === 1 ? index : -1).filter(index => index >= 0);
  const endpointAreas = level >= 3 ? map.map((_, i) => i) : leaves;
  const pairs = endpointAreas.flatMap(a => endpointAreas.filter(b => b !== a).map(b => [a, b]))
    .filter(([a, b]) => pathBetween(map, a, b).length <= Math.min(level >= 3 ? count - 1 : count, 5));
  const [firstArea, lastArea] = randomItem(pairs.length ? pairs : [[leaves[0], leaves.at(-1)]], rng);
  const visits = pathBetween(map, firstArea, lastArea);
  const alternateAreas = level >= 6 ? leaves.filter(area => area !== firstArea && area !== lastArea && !visits.includes(area)) : [];
  const otherArea = level >= 6 ? randomItem(alternateAreas.length ? alternateAreas : tiles.map((_, i) => i).filter(i => i !== firstArea && i !== lastArea), rng) : null;
  const maze = rawMaze(level, span * TILE); const terminals = tiles.map(() => []); const doors = [];
  for (const [a, b] of edges) {
    const t1 = tiles[a]; const t2 = tiles[b]; const offset = 1 + Math.floor(rng() * 2);
    let localA; let localB;
    if (t2.x > t1.x) { localA = offset * TILE + TILE - 1; localB = offset * TILE; }
    else if (t2.x < t1.x) { localA = offset * TILE; localB = offset * TILE + TILE - 1; }
    else if (t2.y > t1.y) { localA = (TILE - 1) * TILE + offset; localB = offset; }
    else { localA = offset; localB = (TILE - 1) * TILE + offset; }
    terminals[a].push(localA); terminals[b].push(localB); doors.push({ a, b, localA, localB });
  }
  const endpoints = tiles.map(() => []);
  const corner = () => randomItem([0, TILE - 1, TILE * (TILE - 1), TILE * TILE - 1], rng);
  const localStart = corner(); const localEnd = corner(); const localOther = corner();
  terminals[firstArea].push(localStart); endpoints[firstArea].push(localStart);
  terminals[lastArea].push(localEnd); endpoints[lastArea].push(localEnd);
  if (otherArea !== null) { terminals[otherArea].push(localOther); endpoints[otherArea].push(localOther); }
  const global = (area, cell) => (tiles[area].y * TILE + Math.floor(cell / TILE)) * maze.size + tiles[area].x * TILE + cell % TILE;
  const localDoor = (area, other) => { const door = doors.find(item => item.a === area && item.b === other || item.b === area && item.a === other); return door.a === area ? door.localA : door.localB; };
  const active = new Set();
  for (let area = 0; area < tiles.length; area += 1) {
    const position = visits.indexOf(area);
    const travel = position < 0 ? null : [position === 0 ? localStart : localDoor(area, visits[position - 1]), position === visits.length - 1 ? localEnd : localDoor(area, visits[position + 1])];
    const { full, keep } = makeLocal([...new Set(terminals[area])], endpoints[area], travel, level, rng);
    for (const cell of keep) { active.add(global(area, cell)); for (const next of full[cell]) if (keep.has(next) && next > cell) connect(maze, global(area, cell), global(area, next)); }
  }
  for (const door of doors) connect(maze, global(door.a, door.localA), global(door.b, door.localB));
  maze.activeCells = [...active].sort((a, b) => a - b);
  maze.start = global(firstArea, localStart); maze.end = global(lastArea, localEnd);
  if (otherArea !== null) maze.alternateEnd = global(otherArea, localOther);
  maze.regions = tiles.map((tile, id) => regionFor({ x: tile.x * TILE, y: tile.y * TILE, width: TILE, height: TILE }, maze.size, maze.activeCells, id));
  return maze;
}

function transformRaw(source, turns, reflect) {
  const maze = rawMaze(source.level, source.size); const size = source.size;
  const mapCell = cell => {
    let x = cell % size; let y = Math.floor(cell / size);
    if (reflect) x = size - 1 - x;
    for (let i = 0; i < turns; i += 1) [x, y] = [size - 1 - y, x];
    return y * size + x;
  };
  const graph = graphFor(source);
  for (const cell of source.activeCells) for (const next of graph[cell]) if (next > cell) connect(maze, mapCell(cell), mapCell(next));
  maze.activeCells = source.activeCells.map(mapCell).sort((a, b) => a - b);
  maze.start = mapCell(source.start); maze.end = mapCell(source.end);
  if (Number.isInteger(source.alternateEnd)) maze.alternateEnd = mapCell(source.alternateEnd);
  maze.regions = source.regions.map(region => {
    const b = region.bounds;
    const corners = [[b.x, b.y], [b.x + b.width - 1, b.y], [b.x, b.y + b.height - 1], [b.x + b.width - 1, b.y + b.height - 1]].map(([x, y]) => mapCell(y * size + x));
    const xs = corners.map(cell => cell % size); const ys = corners.map(cell => Math.floor(cell / size));
    return regionFor({ x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs) + 1, height: Math.max(...ys) - Math.min(...ys) + 1 }, size, maze.activeCells, region.id);
  });
  return maze;
}
export function transformMaze(maze, { turns = 0, reflect = false } = {}) {
  const raw = transformRaw(maze, ((Math.trunc(turns) % 4) + 4) % 4, reflect);
  return refresh(raw, maze.seed || '', maze.generation || {}, maze.template || null);
}
function stretch(source, rng, amount = 1) {
  if (!amount) return copy(source);
  const span = source.size / TILE; const tile = TILE + amount;
  const columns = Array.from({ length: span }, () => 1 + Math.floor(rng() * (TILE - 1)));
  const rows = Array.from({ length: span }, () => 1 + Math.floor(rng() * (TILE - 1)));
  const position = (value, inserts) => Math.floor(value / TILE) * tile + value % TILE + (value % TILE >= inserts[Math.floor(value / TILE)] ? amount : 0);
  const mapCell = cell => position(Math.floor(cell / source.size), rows) * span * tile + position(cell % source.size, columns);
  const maze = rawMaze(source.level, span * tile); const active = new Set(source.activeCells.map(mapCell));
  const graph = graphFor(source);
  for (const cell of source.activeCells) for (const next of graph[cell]) if (next > cell) {
    const a = mapCell(cell); const b = mapCell(next); const step = a % maze.size === b % maze.size ? Math.sign(b - a) * maze.size : Math.sign(b - a);
    for (let at = a; at !== b; at += step) { connect(maze, at, at + step); active.add(at); active.add(at + step); }
  }
  maze.activeCells = [...active].sort((a, b) => a - b); maze.start = mapCell(source.start); maze.end = mapCell(source.end);
  if (Number.isInteger(source.alternateEnd)) maze.alternateEnd = mapCell(source.alternateEnd);
  maze.regions = source.regions.map(region => regionFor({ x: region.bounds.x / TILE * tile, y: region.bounds.y / TILE * tile, width: tile, height: tile }, maze.size, maze.activeCells, region.id));
  return maze;
}
function sameBoard(a, b) { return a.size === b.size && JSON.stringify(a.cells) === JSON.stringify(b.cells); }
function present(base, seed, source = null, generation = {}) {
  const rng = makeRng(`${seed}|drawing`);
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const amount = source ? (source.size === base.size ? 1 : 0) : 0;
    const stretched = stretch(base, rng, amount);
    const raw = transformRaw(stretched, Math.floor(rng() * 4), rng() < 0.5);
    if (source && sameBoard(raw, source)) continue;
    return refresh(raw, seed, generation, copy(base));
  }
  return refresh(stretch(base, rng, 1), seed, generation, copy(base));
}

function replaceArea(source, area, rng, varyUnscoredContents = false) {
  const maze = copy(source); const region = maze.regions[area]; const b = region.bounds; const info = analyze(maze);
  const local = cell => (Math.floor(cell / maze.size) - b.y) * TILE + cell % maze.size - b.x;
  const global = cell => (b.y + Math.floor(cell / TILE)) * maze.size + b.x + cell % TILE;
  const doors = region.cells.flatMap(cell => info.graph[cell].filter(next => info.owner.get(next) !== area).map(next => [cell, next]));
  const terminals = doors.map(([cell]) => local(cell)); const endpointGlobals = [maze.start, maze.end, maze.alternateEnd].filter(cell => Number.isInteger(cell) && info.owner.get(cell) === area);
  // A one-square terminal area may end at the doorway itself. Adding an
  // internal passage there would turn the marked destination into a junction.
  if (endpointGlobals.some(cell => doors.some(([door]) => door === cell))) return maze;
  const endpoints = endpointGlobals.map(local); terminals.push(...endpoints);
  const inAreaPath = info.solution.filter(cell => info.owner.get(cell) === area);
  const travel = inAreaPath.length ? [local(inAreaPath[0]), local(inAreaPath.at(-1))] : null;
  // At Level 2 these side passages are unscored for either answer. Use the
  // same budget in matching and nonmatching replacements so added clutter
  // cannot become a cue for the correct response.
  const replacement = makeLocal([...new Set(terminals)], endpoints, travel,
    varyUnscoredContents || maze.level === 2 ? Math.max(4, maze.level) : maze.level, rng);
  for (const cell of region.cells) for (const next of info.graph[cell]) connect(maze, cell, next, false);
  const old = new Set(region.cells); const active = new Set(maze.activeCells.filter(cell => !old.has(cell)));
  for (const cell of replacement.keep) { active.add(global(cell)); for (const next of replacement.full[cell]) if (replacement.keep.has(next) && next > cell) connect(maze, global(cell), global(next)); }
  for (const [cell, next] of doors) connect(maze, cell, next);
  maze.activeCells = [...active].sort((a, b) => a - b); rebuildRegions(maze);
  return maze;
}
function swapUnusedContents(source, rng) {
  const info = analyze(source);
  const available = source.regions.map((_, index) => index).filter(index => !info.visits.includes(index)
    && info.owner.get(source.alternateEnd) !== index && info.map[index].length === 1);
  const pairs = available.flatMap(a => available.filter(b => b > a && info.areaShapes[a] !== info.areaShapes[b]).map(b => [a, b]));
  if (!pairs.length) return null;
  const pair = randomItem(pairs, rng); const maze = copy(source);
  const doorsFor = area => source.regions[area].cells.flatMap(cell => info.graph[cell].filter(next => info.owner.get(next) !== area).map(next => [cell, next]));
  const doors = pair.map(doorsFor);
  const drawings = pair.map((area, i) => {
    const destination = pair[1 - i]; const from = source.regions[area].bounds; const to = source.regions[destination].bounds;
    const local = cell => [cell % source.size - from.x, Math.floor(cell / source.size) - from.y];
    const [sx, sy] = local(doors[i][0][0]);
    const targetPort = doors[1 - i][0][0]; const tx = targetPort % source.size - to.x; const ty = Math.floor(targetPort / source.size) - to.y;
    const transforms = [];
    for (let turns = 0; turns < 4; turns += 1) for (const reflect of [false, true]) {
      const transform = (x, y) => { if (reflect) x = TILE - 1 - x; for (let turn = 0; turn < turns; turn += 1) [x, y] = [TILE - 1 - y, x]; return [x, y]; };
      const [x, y] = transform(sx, sy); if (x === tx && y === ty) transforms.push(transform);
    }
    if (!transforms.length) return null;
    const transform = randomItem(transforms, rng);
    const map = cell => { const [x, y] = transform(...local(cell)); return (to.y + y) * source.size + to.x + x; };
    const cells = source.regions[area].cells;
    return { cells: cells.map(map), edges: cells.flatMap(cell => info.graph[cell].filter(next => info.owner.get(next) === area && next > cell).map(next => [map(cell), map(next)])) };
  });
  if (drawings.some(item => !item)) return null;
  const replaced = new Set(pair.flatMap(area => source.regions[area].cells));
  for (const cell of replaced) for (const next of info.graph[cell]) connect(maze, cell, next, false);
  const active = new Set(source.activeCells.filter(cell => !replaced.has(cell)));
  for (const drawing of drawings) {
    for (const cell of drawing.cells) active.add(cell);
    for (const [a, b] of drawing.edges) connect(maze, a, b);
  }
  for (const passages of doors) for (const [a, b] of passages) connect(maze, a, b);
  maze.activeCells = [...active].sort((a, b) => a - b); rebuildRegions(maze);
  return maze;
}
function ensurePort(maze, area, port) {
  const region = maze.regions[area]; const b = region.bounds; const active = new Set(maze.activeCells);
  const endpoints = new Set([maze.start, maze.end, maze.alternateEnd].filter(Number.isInteger));
  const unavailable = () => { const error = new Error('This area has no spare route to that doorway.'); error.code = 'MAZE_AREA_UNAVAILABLE'; return error; };
  if (endpoints.has(port)) throw unavailable();
  if (active.has(port)) return;
  const parents = new Map([[port, null]]); const queue = [port]; let destination = null;
  for (let i = 0; i < queue.length && destination === null; i += 1) {
    const at = queue[i];
    for (let d = 0; d < 4; d += 1) {
      const next = gridNext(maze.size, at, d);
      if (next === null || endpoints.has(next) || next % maze.size < b.x || next % maze.size >= b.x + b.width || Math.floor(next / maze.size) < b.y || Math.floor(next / maze.size) >= b.y + b.height || parents.has(next)) continue;
      parents.set(next, at);
      if (active.has(next)) { destination = next; break; }
      queue.push(next);
    }
  }
  if (destination === null) throw unavailable();
  for (let at = destination; parents.get(at) !== null; at = parents.get(at)) { const next = parents.get(at); connect(maze, at, next); active.add(at); active.add(next); }
  maze.activeCells = [...active].sort((a, b) => a - b); rebuildRegions(maze);
}
function joinAreas(maze, a, b, rng) {
  const first = maze.regions[a].bounds; const second = maze.regions[b].bounds; const offset = 1 + Math.floor(rng() * 2);
  let p; let q;
  if (second.x > first.x) { p = (first.y + offset) * maze.size + first.x + TILE - 1; q = p + 1; }
  else if (second.x < first.x) { p = (first.y + offset) * maze.size + first.x; q = p - 1; }
  else if (second.y > first.y) { p = (first.y + TILE - 1) * maze.size + first.x + offset; q = p + maze.size; }
  else { p = first.y * maze.size + first.x + offset; q = p - maze.size; }
  ensurePort(maze, a, p); ensurePort(maze, b, q); connect(maze, p, q);
}
function reattachUnusedArea(source, rng) {
  const info = analyze(source); const leaves = info.map.map((edges, i) => edges.length === 1 && !info.visits.includes(i) && info.owner.get(source.alternateEnd) !== i ? i : -1).filter(i => i >= 0);
  if (!leaves.length) return null;
  const area = randomItem(leaves, rng); const old = source.regions[area].bounds; const span = source.size / TILE;
  const occupied = new Set(source.regions.filter((_, i) => i !== area).map(region => `${region.bounds.x / TILE},${region.bounds.y / TILE}`));
  const positions = source.regions.flatMap((region, parent) => parent === area ? [] : [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => ({ parent, x: region.bounds.x / TILE + dx, y: region.bounds.y / TILE + dy })))
    .filter(item => item.parent !== info.map[area][0] && item.x >= 0 && item.y >= 0 && item.x < span && item.y < span && !occupied.has(`${item.x},${item.y}`));
  if (!positions.length) return null;
  const target = randomItem(positions, rng); const maze = copy(source); const region = maze.regions[area];
  const shift = (target.y * TILE - old.y) * maze.size + target.x * TILE - old.x;
  const inside = new Set(region.cells); const internal = region.cells.flatMap(cell => info.graph[cell].filter(next => inside.has(next) && next > cell).map(next => [cell, next]));
  for (const cell of region.cells) for (const next of info.graph[cell]) connect(maze, cell, next, false);
  maze.activeCells = maze.activeCells.filter(cell => !inside.has(cell)).concat(region.cells.map(cell => cell + shift)).sort((a, b) => a - b);
  for (const [a, b] of internal) connect(maze, a + shift, b + shift);
  region.bounds = { ...old, x: target.x * TILE, y: target.y * TILE }; rebuildRegions(maze); joinAreas(maze, target.parent, area, rng);
  return maze;
}
function mutation(source, index, rng, attempt) {
  if (source.level === 1) return easyMaze(`${rng()}|${attempt}`);
  const info = analyze(source);
  if (index === 0) return replaceArea(source, info.visits[0], rng);
  if (index === 1) return info.visits.length > 1 ? replaceArea(source, randomItem(info.visits.slice(1), rng), rng) : null;
  if (index === 2) return reattachUnusedArea(source, rng);
  if (index === 3) {
    if (attempt % 2 === 0) {
      const swapped = swapUnusedContents(source, rng); if (swapped) return swapped;
    }
    const candidates = source.regions.map((_, i) => i).filter(i => !info.visits.includes(i));
    return candidates.length ? replaceArea(source, randomItem(candidates, rng), rng) : null;
  }
  if (index === 4) {
    const maze = copy(source);
    if (!attempt) [maze.start, maze.end] = [maze.end, maze.start];
    else {
      const leaves = source.activeCells.filter(cell => info.graph[cell].length === 1 && cell !== source.alternateEnd);
      maze.start = randomItem(leaves, rng);
      const destinations = leaves.filter(cell => info.owner.get(cell) !== info.owner.get(maze.start)
        && pathBetween(info.map, info.owner.get(maze.start), info.owner.get(cell)).length <= Math.min(source.regions.length - 1, 5));
      if (!destinations.length) return null;
      maze.end = randomItem(destinations, rng);
    }
    return maze;
  }
  const candidates = source.activeCells.filter(cell => info.graph[cell].length === 1 && cell !== source.start && cell !== source.end && cell !== source.alternateEnd);
  if (!candidates.length) return null;
  return { ...copy(source), alternateEnd: randomItem(candidates, rng) };
}

// A match may change details the selected level does not ask the player to
// remember. Reusing the whole drawing as the matching stimulus would teach an
// unintended picture-recognition shortcut, especially at the first levels.
function diversifyTarget(source, wanted, seed) {
  const rng = makeRng(`${seed}|matching-variation`); const initial = analyze(source);
  const unused = source.regions.map((_, i) => i).filter(i => !initial.visits.includes(i));
  const attempts = source.level === 1 ? 48 : source.level === 2 ? 32 : 20;
  let best = source; let bestValue = -1; let changedContents = [];
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let candidate;
    try {
      if (source.level === 1) candidate = easyMaze(`${seed}|matching-side-path:${attempt}`);
      else {
        const pool = unused.length && attempt % 3 !== 2 ? unused : source.regions.map((_, i) => i);
        candidate = replaceArea(source, randomItem(pool, rng), rng, source.level <= 3);
      }
    } catch (error) { if (error.code === 'MAZE_AREA_UNAVAILABLE') continue; throw error; }
    if (sameBoard(candidate, source)) continue;
    const info = analyze(candidate);
    if (!patternsMatch(info.pattern, wanted)) continue;
    const contents = info.areaShapes.flatMap((shape, index) => shape === initial.areaShapes[index] ? [] : [index]);
    const wallsChanged = candidate.cells.reduce((total, cell, index) => total + cell.walls.filter((wall, direction) => wall !== source.cells[index].walls[direction]).length, 0);
    const value = wallsChanged + (source.level <= 3 ? contents.length * 100 : 0);
    if (value > bestValue) { best = candidate; bestValue = value; changedContents = contents; }
    if (source.level === 1 || source.level >= 4 || contents.length) break;
  }
  return { base: best, metadata: {
    variedBasePassages: bestValue >= 0,
    ignoredAreaContentsChanged: changedContents.length,
    diversification: bestValue < 0 ? 'bounded-presentation-fallback'
      : source.level === 1 ? 'different-harmless-side-path'
        : changedContents.length ? 'different-unscored-area-contents' : 'different-passages-same-selected-relations',
  } };
}
export function createPatternMaze({ level = 1, seed = 'mazevision', matchPattern = null, sourceMaze = null,
  avoidPattern = null, nearMiss = false, differenceIndex = 0 } = {}) {
  getLevelRule(level); const sessionSeed = String(seed);
  if (matchPattern) {
    if (!sourceMaze || sourceMaze.level !== level || !patternsMatch(extractPattern(sourceMaze), matchPattern)) throw new TypeError('A real matching source maze is needed.');
    const base = copy(sourceMaze.template || sourceMaze);
    if (!patternsMatch(extractPattern(base), matchPattern)) throw new Error('The source drawing no longer represents its base pattern.');
    const varied = diversifyTarget(base, matchPattern, sessionSeed);
    const maze = present(varied.base, sessionSeed, sourceMaze, { method: 'same-relations-new-drawing', actualDifferences: [], ...varied.metadata });
    if (!patternsMatch(extractPattern(maze), matchPattern)) throw new Error('The new drawing changed its intended pattern.');
    return maze;
  }
  if (nearMiss && sourceMaze && avoidPattern && sourceMaze.level === level && patternsMatch(extractPattern(sourceMaze), avoidPattern)) {
    const base = copy(sourceMaze.template || sourceMaze); const rng = makeRng(`${sessionSeed}|difference`);
    const preferred = ((Math.trunc(differenceIndex) % level) + level) % level;
    let best = null; let bestScore = Infinity; let bestDifferences = null;
    const attempts = preferred === 4 ? 180 : 35;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      let candidate;
      try { candidate = mutation(base, preferred, rng, attempt); }
      catch (error) { if (error.code === 'MAZE_AREA_UNAVAILABLE') continue; throw error; }
      if (!candidate) continue;
      const pattern = extractPattern(candidate); const differences = comparePatterns(avoidPattern, pattern);
      if (!differences.length) continue;
      const prior = differences.filter(item => item.index < preferred).length;
      const includesPreferred = differences.some(item => item.index === preferred);
      const score = prior * 1000 + (includesPreferred ? 0 : 100) + differences.length;
      if (score < bestScore) { best = candidate; bestScore = score; bestDifferences = differences; }
      if (prior === 0 && includesPreferred && differences.length === 1) break;
    }
    if (best) {
      const metadata = { method: bestScore < 1000 ? 'change-one-layer' : 'closest-layer-variation', differenceIndex: preferred,
        requestedDifference: IDS[preferred], actualDifferences: bestDifferences.map(item => item.id), preservesEarlier: bestDifferences.every(item => item.index >= preferred) };
      const maze = present(best, sessionSeed, sourceMaze, metadata);
      if (!patternsMatch(extractPattern(maze), avoidPattern)) return maze;
    }
  }
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let raw;
    try { raw = freshMaze(level, `${sessionSeed}|fresh:${attempt}`); }
    catch (error) { if (error.code === 'MAZE_AREA_UNAVAILABLE') continue; throw error; }
    const pattern = extractPattern(raw);
    if (avoidPattern && patternsMatch(pattern, avoidPattern)) continue;
    return present(raw, sessionSeed, sourceMaze, { method: avoidPattern ? 'new-different-pattern' : 'new-pattern',
      actualDifferences: avoidPattern ? comparePatterns(avoidPattern, pattern).map(item => item.id) : [] });
  }
  throw new Error('Unable to make a different pattern.');
}

const CELL = 44;
const PAD = 14;

const xml = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function cellCenter(cell, size) {
  return [PAD + (cell % size + 0.5) * CELL, PAD + (Math.floor(cell / size) + 0.5) * CELL];
}

function pathTo(maze, destination) {
  const parents = new Map([[maze.start, null]]);
  const pending = [maze.start];
  const steps = [-maze.size, 1, maze.size, -1];
  for (let index = 0; index < pending.length && !parents.has(destination); index += 1) {
    const cell = pending[index];
    for (let direction = 0; direction < 4; direction += 1) {
      if (maze.cells[cell].walls[direction]) continue;
      const next = cell + steps[direction];
      if (!parents.has(next)) { parents.set(next, cell); pending.push(next); }
    }
  }
  if (!parents.has(destination)) return [];
  const path = [];
  for (let cell = destination; cell !== null; cell = parents.get(cell)) path.unshift(cell);
  return path;
}

/** Recover the visible area map from actual open passages, not generator labels. */
export function areaOverview(maze) {
  const regions = maze.regions || [];
  const owner = new Map(regions.flatMap((region, index) => region.cells.map(cell => [cell, index])));
  const steps = [-maze.size, 1, maze.size, -1];
  const sequenceFor = path => {
    const sequence = [];
    for (const cell of path) {
      const region = owner.get(cell);
      if (region !== undefined && sequence.at(-1) !== region) sequence.push(region);
    }
    return sequence;
  };
  const sequence = sequenceFor(maze.solution);
  const alternateSequence = Number.isInteger(maze.alternateEnd) ? sequenceFor(pathTo(maze, maze.alternateEnd)) : [];
  const labels = new Map(regions.map((_, index) => [index, index + 1]));
  const edges = new Set();
  regions.forEach((region, index) => {
    const pending = [...region.cells];
    const visited = new Set(pending);
    for (let cursor = 0; cursor < pending.length; cursor += 1) {
      const cell = pending[cursor];
      for (let direction = 0; direction < 4; direction += 1) {
        if (maze.cells[cell].walls[direction]) continue;
        const next = cell + steps[direction];
        const other = owner.get(next);
        if (other !== undefined && other !== index) { edges.add([Math.min(index, other), Math.max(index, other)].join(':')); continue; }
        if (!visited.has(next)) { visited.add(next); pending.push(next); }
      }
    }
  });
  return { regions, labels, sequence, alternateSequence, edges: [...edges].map(edge => edge.split(':').map(Number)) };
}

/** A teaching-only summary of how the outlined areas connect. */
export function areaMapSvg(maze, { idPrefix = 'area-map', showSolution = true, highlightRegions = [] } = {}) {
  const map = areaOverview(maze);
  if (map.regions.length < 2) return '';
  const centers = map.regions.map(region => [region.bounds.x + region.bounds.width / 2, region.bounds.y + region.bounds.height / 2]);
  const xs = centers.map(point => point[0]), ys = centers.map(point => point[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const position = index => [x1 === x0 ? 180 : 40 + (centers[index][0] - x0) / (x1 - x0) * 280, y1 === y0 ? 100 : 32 + (centers[index][1] - y0) / (y1 - y0) * 136];
  const pathEdges = sequence => new Set(sequence.slice(1).map((region, index) => [Math.min(sequence[index], region), Math.max(sequence[index], region)].join(':')));
  const main = pathEdges(map.sequence), alternate = pathEdges(map.alternateSequence);
  const layers = [];
  for (const [first, second] of map.edges) {
    const [fx, fy] = position(first), [sx, sy] = position(second), key = [first, second].join(':');
    layers.push(`<path class="area-map-link" d="M${fx} ${fy}L${sx} ${sy}"/>`);
    if (showSolution && alternate.has(key)) layers.push(`<path class="area-map-alternate" d="M${fx} ${fy}L${sx} ${sy}"/>`);
    if (showSolution && main.has(key)) layers.push(`<path class="area-map-route" d="M${fx} ${fy}L${sx} ${sy}"/>`);
  }
  map.regions.forEach((_, index) => {
    const [x, y] = position(index);
    layers.push(`<circle class="area-map-node${highlightRegions.includes(index) ? ' is-changed' : ''}" cx="${x}" cy="${y}" r="18"/><text class="area-map-label" x="${x}" y="${y}">${map.labels.get(index)}</text>`);
  });
  const connections = map.edges.map(([first, second]) => `${map.labels.get(first)} with ${map.labels.get(second)}`).join('; ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" role="img" aria-labelledby="${xml(idPrefix)}-title ${xml(idPrefix)}-description"><title id="${xml(idPrefix)}-title">How the numbered areas connect</title><desc id="${xml(idPrefix)}-description">Connections: ${xml(connections)}.${showSolution ? ' Green connections follow the main route.' : ''}</desc>${layers.join('')}</svg>`;
}

/** Shared, exact drawing for live play and teaching. No answer is shown unless requested. */
export function mazeDrawing(maze, {
  route = [], idPrefix = 'maze', showSolution = false, showRegions = true, explain = false, highlightRegions = [],
} = {}) {
  const extent = maze.size * CELL + PAD * 2;
  const active = new Set(maze.activeCells || maze.cells.map((_, index) => index));
  const regions = maze.regions || [];
  const layers = [];
  const traced = showSolution ? maze.solution : route;
  const points = path => path.map(cell => cellCenter(cell, maze.size).join(',')).join(' ');
  const titleId = `${idPrefix}-title`;
  const descriptionId = `${idPrefix}-description`;
  const description = `${maze.size} by ${maze.size} maze. IN is the starting point; OUT is the destination.${regions.length > 1 ? ` Dashed outlines separate ${regions.length} areas; gaps in the solid walls connect their passages.` : ''}${Number.isInteger(maze.alternateEnd) ? ' The purple OUT2 marks a second possible destination. The main task still follows the route to OUT.' : ''}${showSolution ? ' The green line shows the way from IN to OUT.' : ' Find the way through the open passages, in your mind or by tracing it.'}${showSolution && explain && Number.isInteger(maze.alternateEnd) ? ' The dashed purple line shows the alternative route to OUT2.' : ''}`;

  if (showRegions && regions.length > 1) for (const region of regions) {
    const { x, y, width, height } = region.bounds;
    layers.push(`<rect class="maze-region-fill" x="${PAD + x * CELL - 5}" y="${PAD + y * CELL - 5}" width="${width * CELL + 10}" height="${height * CELL + 10}" rx="10"/>`);
  }
  for (const cell of active) {
    const x = PAD + cell % maze.size * CELL;
    const y = PAD + Math.floor(cell / maze.size) * CELL;
    layers.push(`<rect class="maze-floor" x="${x}" y="${y}" width="${CELL}" height="${CELL}"/>`);
  }
  if (showRegions && regions.length > 1) for (const [index, region] of regions.entries()) {
    const { x, y, width, height } = region.bounds;
    layers.push(`<rect class="maze-region-outline${explain && highlightRegions.includes(index) ? ' maze-region-difference' : ''}" x="${PAD + x * CELL - 5}" y="${PAD + y * CELL - 5}" width="${width * CELL + 10}" height="${height * CELL + 10}" rx="10"/>`);
  }
  if (showSolution && explain && Number.isInteger(maze.alternateEnd)) {
    const alternate = maze.alternateSolution || pathTo(maze, maze.alternateEnd);
    layers.push(`<polyline class="maze-alternate-route" points="${points(alternate)}"/>`);
  }
  if (traced.length > 1) layers.push(`<polyline class="maze-route${showSolution ? ' maze-example-solution' : ''}" points="${points(traced)}"/>`);

  const edges = new Set();
  for (const cell of active) {
    const x = PAD + cell % maze.size * CELL;
    const y = PAD + Math.floor(cell / maze.size) * CELL;
    const segments = [[x, y, 'h', CELL], [x + CELL, y, 'v', CELL], [x, y + CELL, 'h', CELL], [x, y, 'v', CELL]];
    for (let direction = 0; direction < 4; direction += 1) {
      if (!maze.cells[cell].walls[direction]) continue;
      const segment = segments[direction];
      const key = segment.join(':');
      if (edges.has(key)) continue;
      edges.add(key);
      layers.push(`<path class="maze-wall" d="M${segment[0]} ${segment[1]}${segment[2]}${segment[3]}"/>`);
    }
  }

  if (showRegions && explain && regions.length > 1) {
    const overview = areaOverview(maze);
    regions.forEach((region, index) => {
      layers.push(`<text class="maze-area-label" x="${PAD + region.bounds.x * CELL + 8}" y="${PAD + region.bounds.y * CELL - 8}">Area ${overview.labels.get(index)}</text>`);
    });
  }

  const [sx, sy] = cellCenter(maze.start, maze.size);
  const [ex, ey] = cellCenter(maze.end, maze.size);
  layers.push(`<circle class="maze-start" cx="${sx}" cy="${sy}" r="14"/><text class="maze-start-label" x="${sx}" y="${sy}">IN</text>`);
  layers.push(`<rect class="maze-exit" x="${ex - 14}" y="${ey - 14}" width="28" height="28" rx="5"/><text class="maze-exit-label" x="${ex}" y="${ey}">OUT</text>`);
  if (Number.isInteger(maze.alternateEnd)) {
    const [ax, ay] = cellCenter(maze.alternateEnd, maze.size);
    layers.push(`<path class="maze-alternate-exit" d="M${ax} ${ay - 18}L${ax + 18} ${ay}L${ax} ${ay + 18}L${ax - 18} ${ay}Z"/><text class="maze-alternate-label" x="${ax}" y="${ay}">OUT2</text>`);
  }
  const current = traced.at(-1);
  if (!showSolution && Number.isInteger(current) && current !== maze.start && current !== maze.end && current !== maze.alternateEnd) {
    const [cx, cy] = cellCenter(current, maze.size);
    layers.push(`<circle class="maze-player" cx="${cx}" cy="${cy}" r="8"/>`);
  }
  return { viewBox: `0 0 ${extent} ${extent}`, content: layers.join(''), description, titleId, descriptionId };
}

export function mazeSvg(maze, options = {}) {
  const drawing = mazeDrawing(maze, options);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${drawing.viewBox}" role="img" aria-labelledby="${xml(drawing.titleId)} ${xml(drawing.descriptionId)}"><title id="${xml(drawing.titleId)}">${options.showSolution ? 'Worked maze with the solution shown' : 'Maze from IN to OUT'}</title><desc id="${xml(drawing.descriptionId)}">${xml(drawing.description)}</desc>${drawing.content}</svg>`;
}

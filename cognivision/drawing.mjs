/**
 * MazeVision v5 — Area-Free SVG Diagram Renderer for Worked Examples & Accessibility.
 * Renders all 12 levels of living strategic mechanics crisply without arbitrary dashed area boxes.
 */

const CELL = 44;
const PAD = 14;

const xml = value => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[ch]);

export function cellCenter(cell, size) {
  return [PAD + (cell % size + 0.5) * CELL, PAD + (Math.floor(cell / size) + 0.5) * CELL];
}

/** Kept for API compatibility; returns empty overview for area-free v5 boards. */
export function areaOverview(maze) {
  const regions = maze?.regions || [];
  return { regions, labels: new Map(), sequence: [], alternateSequence: [], edges: [] };
}

export function areaMapSvg() {
  return '';
}

function renderPolylineSegments(path, size, className) {
  if (!path || path.length < 2) return '';
  const parts = [];
  let seg = [path[0]];
  const flush = () => {
    if (seg.length > 1) {
      const pts = seg.map(c => cellCenter(c, size).join(',')).join(' ');
      parts.push(`<polyline class="${className}" points="${pts}"/>`);
    }
  };
  for (let i = 1; i < path.length; i += 1) {
    const prev = path[i - 1];
    const curr = path[i];
    const dist = Math.abs((curr % size) - (prev % size)) + Math.abs(Math.floor(curr / size) - Math.floor(prev / size));
    if (dist === 1) {
      seg.push(curr);
    } else if (dist === 0) {
      // Stall step: stay in place
    } else {
      flush();
      const [x1, y1] = cellCenter(prev, size);
      const [x2, y2] = cellCenter(curr, size);
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2 - 26;
      parts.push(`<path class="maze-warp-jump" d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}"/>`);
      seg = [curr];
    }
  }
  flush();
  return parts.join('');
}

const DIR_GLYPHS = ['↑', '→', '↓', '←'];

export function mazeDrawing(maze, {
  route = [], idPrefix = 'maze', showSolution = false, explain = false,
} = {}) {
  const size = maze.size;
  const extent = size * CELL + PAD * 2;
  const active = new Set(maze.activeCells || maze.cells.map((_, index) => index));
  const m = maze.mechanics || {};
  const layers = [];
  const traced = showSolution ? (maze.solution || []) : route;
  const partnerTraced = showSolution ? (maze.partnerSolution || []) : [];

  const titleId = `${idPrefix}-title`;
  const descriptionId = `${idPrefix}-description`;
  const description = `${size} by ${size} strategic maze (Level ${maze.level || 1}). IN is the starting point; OUT is the goal.${showSolution ? ' The glowing green route shows the optimal winning strategy.' : ''}`;

  // 1. Floor cells
  for (const cell of active) {
    const x = PAD + (cell % size) * CELL;
    const y = PAD + Math.floor(cell / size) * CELL;
    layers.push(`<rect class="maze-floor" x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2"/>`);
  }

  // 2. Switch -> Gate conduit lines
  if (m.switches) {
    for (const sw of m.switches) {
      const [sx, sy] = cellCenter(sw.cell, size);
      for (const gc of (sw.gateCells || [])) {
        const [gx, gy] = cellCenter(gc, size);
        layers.push(`<line class="svg-conduit" x1="${sx}" y1="${sy}" x2="${gx}" y2="${gy}"/>`);
      }
    }
  }

  // 3. Sentinel rail
  if (m.sentinel?.rail?.length > 1) {
    const pts = m.sentinel.rail.map(c => cellCenter(c, size).join(',')).join(' ');
    layers.push(`<polyline class="svg-sentinel-rail" points="${pts}"/>`);
  }

  // 4. Portal Bezier arcs
  if (m.portals) {
    for (const p of m.portals) {
      const [x1, y1] = cellCenter(p.a, size);
      const [x2, y2] = cellCenter(p.b, size);
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2 - 28;
      layers.push(`<path class="svg-portal-arc" d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}"/>`);
    }
  }

  // 5. Solution / traced routes
  if (partnerTraced.length > 1) {
    layers.push(renderPolylineSegments(partnerTraced, size, 'maze-alternate-route'));
  }
  if (traced.length > 1) {
    layers.push(renderPolylineSegments(traced, size, `maze-route${showSolution ? ' maze-example-solution' : ''}`));
  }

  // 6. Corridor Currents
  if (m.currents) {
    for (const cur of m.currents) {
      const [cx, cy] = cellCenter(cur.cell, size);
      layers.push(`<text class="svg-current" x="${cx}" y="${cy}">${DIR_GLYPHS[cur.dir] || '→'}</text>`);
    }
  }

  // 7. Walls
  const edges = new Set();
  for (const cell of active) {
    const x = PAD + (cell % size) * CELL;
    const y = PAD + Math.floor(cell / size) * CELL;
    const segments = [
      [x, y, 'h', CELL],
      [x + CELL, y, 'v', CELL],
      [x, y + CELL, 'h', CELL],
      [x, y, 'v', CELL],
    ];
    for (let d = 0; d < 4; d += 1) {
      if (!maze.cells[cell].walls[d]) continue;
      const seg = segments[d];
      const key = seg.join(':');
      if (edges.has(key)) continue;
      edges.add(key);
      layers.push(`<path class="maze-wall" d="M${seg[0]} ${seg[1]}${seg[2]}${seg[3]}"/>`);
    }
  }

  // 8. Polarity Barriers
  if (m.polarityBarriers) {
    for (const pb of m.polarityBarriers) {
      const [cx, cy] = cellCenter(pb.cell, size);
      const cls = pb.blocksPolarity === 0 ? 'svg-pol-blue' : 'svg-pol-amber';
      layers.push(`<rect class="${cls}" x="${cx - 13}" y="${cy - 13}" width="26" height="26" rx="5"/>`);
    }
  }

  // 9. Hazards & Pulsing Rivals
  if (m.hazards) {
    for (const h of m.hazards) {
      const [cx, cy] = cellCenter(h.cell, size);
      const isRival = Boolean(h.period && h.period > 1);
      layers.push(`<circle class="${isRival ? 'svg-rival' : 'svg-ember'}" cx="${cx}" cy="${cy}" r="11"/><text class="svg-badge" x="${cx}" y="${cy}">${isRival ? 'R' : '!'}</text>`);
    }
  }

  // 10. Gates
  if (m.gates) {
    for (const g of m.gates) {
      const [cx, cy] = cellCenter(g.cell, size);
      const label = Number.isInteger(g.openOnSwitch)
        ? `G${g.openOnSwitch + 1}`
        : (g.period === 2 ? (g.openPhases[0] === 0 ? 'EV' : 'OD') : `B${g.openPhases[0]}`);
      const cls = Number.isInteger(g.openOnSwitch) ? 'svg-gate' : 'svg-tide-gate';
      layers.push(`<rect class="${cls}" x="${cx - 13}" y="${cy - 13}" width="26" height="26" rx="5"/><text class="svg-badge" x="${cx}" y="${cy}">${label}</text>`);
    }
  }

  // 11. Switches
  if (m.switches) {
    for (let i = 0; i < m.switches.length; i += 1) {
      const sw = m.switches[i];
      const [cx, cy] = cellCenter(sw.cell, size);
      const label = sw.kind === 'invert-current' ? '⇄' : `S${i + 1}`;
      layers.push(`<circle class="svg-switch" cx="${cx}" cy="${cy}" r="12"/><text class="svg-badge-dark" x="${cx}" y="${cy}">${label}</text>`);
    }
  }

  // 12. Energy Wells & Drains
  if (m.energy) {
    for (const e of m.energy) {
      const [cx, cy] = cellCenter(e.cell, size);
      const cls = e.delta > 0 ? 'svg-well' : 'svg-drain';
      layers.push(`<circle class="${cls}" cx="${cx}" cy="${cy}" r="12"/><text class="${e.delta > 0 ? 'svg-badge-dark' : 'svg-badge'}" x="${cx}" y="${cy}">${e.delta > 0 ? `+${e.delta}` : e.delta}</text>`);
    }
  }

  // 13. Portals
  if (m.portals) {
    for (const p of m.portals) {
      for (const cell of [p.a, p.b]) {
        const [cx, cy] = cellCenter(cell, size);
        layers.push(`<circle class="svg-portal" cx="${cx}" cy="${cy}" r="11"/><text class="svg-badge" x="${cx}" y="${cy}">P</text>`);
      }
    }
  }

  // 14. Prisms
  if (m.prisms) {
    for (const pr of m.prisms) {
      const [cx, cy] = cellCenter(pr.cell, size);
      layers.push(`<polygon class="svg-prism" points="${cx},${cy - 13} ${cx + 12},${cy} ${cx},${cy + 13} ${cx - 12},${cy}"/>`);
    }
  }

  // 15. Stars (Level 1)
  if (m.stars) {
    for (const st of m.stars) {
      const [cx, cy] = cellCenter(st.cell, size);
      layers.push(`<circle class="svg-star" cx="${cx}" cy="${cy}" r="11"/><text class="svg-badge-dark" x="${cx}" y="${cy}">★</text>`);
    }
  }

  // 16. Sentinel Nodes
  if (m.sentinel) {
    const s = m.sentinel;
    if (s.rail?.length) {
      const [sx, sy] = cellCenter(s.rail[0], size);
      layers.push(`<circle class="svg-sentinel" cx="${sx}" cy="${sy}" r="11"/><text class="svg-badge" x="${sx}" y="${sy}">S</text>`);
    }
    if (Number.isInteger(s.baitCell)) {
      const [bx, by] = cellCenter(s.baitCell, size);
      layers.push(`<circle class="svg-bait" cx="${bx}" cy="${by}" r="11"/><text class="svg-badge-dark" x="${bx}" y="${by}">B</text>`);
    }
    if (Number.isInteger(s.cutSwitchCell)) {
      const [kx, ky] = cellCenter(s.cutSwitchCell, size);
      layers.push(`<rect class="svg-cut" x="${kx - 11}" y="${ky - 11}" width="22" height="22" rx="4"/><text class="svg-badge-dark" x="${kx}" y="${ky}">×</text>`);
    }
  }

  // 17. Start & Goals (Primary + Dual Partner)
  const [sx, sy] = cellCenter(maze.start, size);
  const [ex, ey] = cellCenter(maze.end, size);
  layers.push(`<circle class="maze-start" cx="${sx}" cy="${sy}" r="13"/><text class="maze-start-label" x="${sx}" y="${sy}">${m.partner ? 'α' : 'IN'}</text>`);
  layers.push(`<rect class="maze-exit" x="${ex - 13}" y="${ey - 13}" width="26" height="26" rx="5"/><text class="maze-exit-label" x="${ex}" y="${ey}">${m.partner ? 'α★' : 'OUT'}</text>`);

  if (m.partner) {
    const [psx, psy] = cellCenter(m.partner.start, size);
    const [pex, pey] = cellCenter(m.partner.end, size);
    layers.push(`<circle class="svg-partner-start" cx="${psx}" cy="${psy}" r="12"/><text class="svg-badge" x="${psx}" y="${psy}">β</text>`);
    layers.push(`<rect class="svg-partner-exit" x="${pex - 12}" y="${pey - 12}" width="24" height="24" rx="5"/><text class="svg-badge" x="${pex}" y="${pey}">β★</text>`);
  }

  void explain;
  return { viewBox: `0 0 ${extent} ${extent}`, content: layers.join(''), description, titleId, descriptionId };
}

export function mazeSvg(maze, options = {}) {
  const drawing = mazeDrawing(maze, options);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${drawing.viewBox}" role="img" aria-labelledby="${xml(drawing.titleId)} ${xml(drawing.descriptionId)}"><title id="${xml(drawing.titleId)}">${options.showSolution ? 'Worked strategic maze with optimal route' : 'MazeVision strategic maze'}</title><desc id="${xml(drawing.descriptionId)}">${xml(drawing.description)}</desc>${drawing.content}</svg>`;
}

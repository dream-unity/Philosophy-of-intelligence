/**
 * MazeVision v5 — Area-Free 12-Level Strategic-Relational Core & Levels 1–6.
 *
 * Every level enforces the simultaneous triad without trivial "area box" busywork:
 *   1. Planning (multi-step trajectory synthesis across cyclic boards)
 *   2. Strategic Thinking (competing loops, hazards, cascading circuits, rhythmic
 *      tides, energy economics, 3D warp portals, rival pulses, currents, polarity
 *      inversions, coupled dual agents, reactive sentinels, and cross-mechanic laws)
 *   3. Relational Reasoning (exact zero-trust extraction from the displayed board)
 *
 * Every level exposes >= 1,600 mathematically distinct, zero-trust-verifiable patterns.
 * Never mentions IQ anywhere in any player-facing copy.
 */

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 12;

export const DIRS = Object.freeze(['N', 'E', 'S', 'W']);
export const DX = Object.freeze([0, 1, 0, -1]);
export const DY = Object.freeze([-1, 0, 1, 0]);
export const OPP = Object.freeze([2, 3, 0, 1]);

export function hashSeed(input) {
  const text = String(input);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function makeRng(seed = 'mazevision') {
  let a = hashSeed(seed) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (list, rng) => list[Math.floor(rng() * list.length)];
export const pickInt = (min, max, rng) => min + Math.floor(rng() * (max - min + 1));

export function gridNext(size, cell, dir) {
  const x = cell % size;
  const y = Math.floor(cell / size);
  const nx = x + DX[dir];
  const ny = y + DY[dir];
  if (nx < 0 || ny < 0 || nx >= size || ny >= size) return null;
  return ny * size + nx;
}

export function dirBetween(size, a, b) {
  const ax = a % size;
  const ay = Math.floor(a / size);
  const bx = b % size;
  const by = Math.floor(b / size);
  const dx = bx - ax;
  const dy = by - ay;
  if (dx === 0 && dy === -1) return 0;
  if (dx === 1 && dy === 0) return 1;
  if (dx === 0 && dy === 1) return 2;
  if (dx === -1 && dy === 0) return 3;
  return -1;
}

export function manhattan(size, a, b) {
  return Math.abs((a % size) - (b % size)) + Math.abs(Math.floor(a / size) - Math.floor(b / size));
}

export function blankCells(size) {
  return Array.from({ length: size * size }, () => ({ walls: [true, true, true, true] }));
}

export function openEdge(cells, size, a, b) {
  const d = dirBetween(size, a, b);
  if (d < 0) return false;
  cells[a].walls[d] = false;
  cells[b].walls[OPP[d]] = false;
  return true;
}

export function closeEdge(cells, size, a, b) {
  const d = dirBetween(size, a, b);
  if (d < 0) return false;
  cells[a].walls[d] = true;
  cells[b].walls[OPP[d]] = true;
  return true;
}

export function carvePath(cells, size, path) {
  for (let i = 1; i < path.length; i += 1) {
    openEdge(cells, size, path[i - 1], path[i]);
  }
}

/**
 * Upright concrete direction string (used for Age 5+ Level 1).
 * No rotation or mirror invariance — what a child sees upright is what matches.
 */
export function compassWord(path, size) {
  if (!path || path.length < 2) return '';
  let out = '';
  for (let i = 1; i < path.length; i += 1) {
    const d = dirBetween(size, path[i - 1], path[i]);
    out += d >= 0 ? DIRS[d] : 'W';
  }
  return out;
}

/**
 * Dihedral-invariant (rotation + mirror invariant) step-turn signature.
 */
export function dihedralStepShape(path, size) {
  if (!path || path.length < 2) return '';
  const dirs = [];
  for (let i = 1; i < path.length; i += 1) {
    dirs.push(dirBetween(size, path[i - 1], path[i]));
  }
  let raw = '';
  for (let i = 1; i < dirs.length; i += 1) {
    const prev = dirs[i - 1];
    const curr = dirs[i];
    if (curr < 0 || prev < 0) {
      raw += 'P';
      continue;
    }
    const diff = (curr - prev + 4) % 4;
    if (diff === 0) raw += 'F';
    else if (diff === 1) raw += 'R';
    else if (diff === 3) raw += 'L';
    else raw += 'B';
  }
  const mirrored = raw.replace(/[LR]/g, c => (c === 'L' ? 'R' : 'L'));
  return raw <= mirrored ? raw : mirrored;
}

export function transformCoord(x, y, size, turns = 0, reflect = false) {
  let nx = reflect ? size - 1 - x : x;
  let ny = y;
  const t = ((turns % 4) + 4) % 4;
  for (let i = 0; i < t; i += 1) {
    const rx = size - 1 - ny;
    const ry = nx;
    nx = rx;
    ny = ry;
  }
  return [nx, ny];
}

export function transformCell(cell, size, turns = 0, reflect = false) {
  if (!Number.isInteger(cell) || cell < 0) return cell;
  const [nx, ny] = transformCoord(cell % size, Math.floor(cell / size), size, turns, reflect);
  return ny * size + nx;
}

export function transformDir(dir, turns = 0, reflect = false) {
  let d = dir;
  if (reflect && (d === 1 || d === 3)) d = OPP[d];
  return (d + ((turns % 4) + 4)) % 4;
}

function transformCoupling(coupling, turns) {
  if (coupling === 'mirrorX' && (turns % 2 === 1)) return 'mirrorY';
  if (coupling === 'mirrorY' && (turns % 2 === 1)) return 'mirrorX';
  return coupling;
}

export function transformMaze(maze, { turns = 0, reflect = false } = {}) {
  const size = maze.size;
  const tc = c => transformCell(c, size, turns, reflect);
  const td = d => transformDir(d, turns, reflect);
  const cells = blankCells(size);
  for (let c = 0; c < size * size; c += 1) {
    const nc = tc(c);
    for (let d = 0; d < 4; d += 1) {
      cells[nc].walls[td(d)] = maze.cells[c].walls[d];
    }
  }
  const activeCells = (maze.activeCells || cells.map((_, i) => i)).map(tc).sort((a, b) => a - b);
  const m = maze.mechanics || {};
  const mechanics = {
    ...m,
    hazards: (m.hazards || []).map(h => ({ ...h, cell: tc(h.cell) })),
    switches: (m.switches || []).map(s => ({ ...s, cell: tc(s.cell), gateCells: (s.gateCells || []).map(tc) })),
    gates: (m.gates || []).map(g => ({ ...g, cell: tc(g.cell) })),
    stars: (m.stars || []).map(st => ({ ...st, cell: tc(st.cell) })),
    energy: (m.energy || []).map(e => ({ ...e, cell: tc(e.cell) })),
    portals: (m.portals || []).map(p => ({ ...p, a: tc(p.a), b: tc(p.b) })),
    currents: (m.currents || []).map(cu => ({ ...cu, cell: tc(cu.cell), dir: td(cu.dir) })),
    prisms: (m.prisms || []).map(pr => ({ ...pr, cell: tc(pr.cell) })),
    polarityBarriers: (m.polarityBarriers || []).map(pb => ({ ...pb, cell: tc(pb.cell) })),
    partner: m.partner ? {
      ...m.partner,
      start: tc(m.partner.start),
      end: tc(m.partner.end),
      coupling: transformCoupling(m.partner.coupling, turns),
    } : null,
    sentinel: m.sentinel ? {
      ...m.sentinel,
      start: tc(m.sentinel.start),
      rail: (m.sentinel.rail || []).map(tc),
      triggerCells: (m.sentinel.triggerCells || []).map(tc),
      lockCell: Number.isInteger(m.sentinel.lockCell) ? tc(m.sentinel.lockCell) : null,
      baitCell: Number.isInteger(m.sentinel.baitCell) ? tc(m.sentinel.baitCell) : null,
      cutSwitchCell: Number.isInteger(m.sentinel.cutSwitchCell) ? tc(m.sentinel.cutSwitchCell) : null,
    } : null,
  };
  return {
    ...maze,
    cells,
    activeCells,
    regions: [],
    start: tc(maze.start),
    end: tc(maze.end),
    alternateEnd: null,
    mechanics,
    solution: (maze.solution || []).map(tc),
    partnerSolution: maze.partnerSolution ? maze.partnerSolution.map(tc) : null,
  };
}

/**
 * Purely aesthetic N-tropy world & morphing manifold skin. Never enters pattern matching.
 */
export function buildWorldPresentation(level, seed, avoidTheme = null) {
  const rng = makeRng(`${seed}|world-skin`);
  const kidWorlds = [0, 1, 5, 9, 13];
  const kidManifolds = [0, 6];
  const worldPool = level === 1 ? kidWorlds : Array.from({ length: 16 }, (_, i) => i);
  const manifoldPool = level === 1 ? kidManifolds : Array.from({ length: 12 }, (_, i) => i);
  let worldId = pick(worldPool, rng);
  let manifoldId = pick(manifoldPool, rng);
  if (avoidTheme && worldPool.length > 1 && worldId === avoidTheme.worldId) {
    worldId = worldPool[(worldPool.indexOf(worldId) + 1 + Math.floor(rng() * (worldPool.length - 1))) % worldPool.length];
  }
  if (avoidTheme && manifoldPool.length > 1 && manifoldId === avoidTheme.manifoldId) {
    manifoldId = manifoldPool[(manifoldPool.indexOf(manifoldId) + 1 + Math.floor(rng() * (manifoldPool.length - 1))) % manifoldPool.length];
  }
  return {
    worldId,
    manifoldId,
    wallStyle: level === 1 ? pick([0, 4, 8], rng) : Math.floor(rng() * 12),
    animVariant: Math.floor(rng() * 8),
    paletteShift: Math.round((rng() - 0.5) * 28),
    morphAmplitude: level === 1 ? 0.14 : Math.min(0.95, 0.36 + level * 0.052),
    proceduralSeed: hashSeed(`${seed}|proc-manifold`),
  };
}

/**
 * 12-Level Area-Free Strategic-Relational Ladder.
 * Calibrated smoothly from age-5 playability (Level 1) to genius-level pure isomorphism (Level 12).
 * Zero mentions of IQ, zero artificial dashed area boxes.
 */
export const LEVEL_RULES = Object.freeze([
  Object.freeze({
    level: 1,
    id: 'bright-path',
    name: 'Bright Path',
    short: 'Guide the Orb around the Ember. Compare the upright steps and winning trick.',
    kidFriendly: true,
    description: 'Guide the glowing Orb safely around the Ember to reach the Rainbow Goal! Remember the exact upright steps (up, down, left, right) and whether you used the Star Shortcut or Color Switch.',
    parts: Object.freeze([
      'The exact upright steps of the safe Orb path (up, down, left, right).',
      'Whether the winning path uses the Star Shortcut or the Color Switch.',
    ]),
  }),
  Object.freeze({
    level: 2,
    id: 'switch-shortcut',
    name: 'Switch & Shortcut',
    short: 'Decide if the Switch unlocks a faster route than the open Bypass loop.',
    kidFriendly: false,
    description: 'Two routes compete on a living cyclic grid: a glowing Switch-to-Gate shortcut or an open Bypass loop. Plan the fastest route and compare its turn shape (rotations and flips still match) plus which strategy won.',
    parts: Object.freeze([
      'The dihedral turn shape of the optimal winning route (rotation/mirror invariant).',
      'Whether the Switch Circuit or the Open Bypass wins.',
    ]),
  }),
  Object.freeze({
    level: 3,
    id: 'shifting-tides',
    name: 'Shifting Tides',
    short: 'Time 2-beat pulsing Tide Gates and compare route shape plus beat strategy.',
    kidFriendly: false,
    description: 'Tide Gates pulse open on alternating steps (Even vs Odd beats). Plan a route that arrives in phase or beats the gate via bypass, and compare both the winning turn shape and the tide strategy.',
    parts: Object.freeze([
      'The dihedral turn shape of the optimal phase-legal route.',
      'Whether you cross an Even Tide, an Odd Tide, or Bypass the Tide Gate.',
    ]),
  }),
  Object.freeze({
    level: 4,
    id: 'cascading-circuits',
    name: 'Cascading Circuits',
    short: 'Trace glowing Switch→Gate conduits to solve multi-switch causal chains.',
    kidFriendly: false,
    description: 'Two glowing switches and gates form live causal circuits. Follow the energy conduits to see whether you must chain both switches in order (S1→G1→S2→G2), trigger a direct single-switch shortcut, or bypass a decoy circuit.',
    parts: Object.freeze([
      'The dihedral turn shape of the optimal circuit route.',
      'The winning causal strategy (Chain Unlock, Single Short-Circuit, or Circuit Bypass).',
    ]),
  }),
  Object.freeze({
    level: 5,
    id: 'energy-budget',
    name: 'Energy Budget',
    short: 'Balance Golden Wells (+) and Drain Fields (−) so your charge survives to the Goal.',
    kidFriendly: false,
    description: 'The shortest path can drain your charge to zero! Detour through Golden Energy Wells (+) when needed, and compare the optimal surviving turn shape plus the exact sequence of energy shifts collected.',
    parts: Object.freeze([
      'The dihedral turn shape of the optimal energy-legal route.',
      'The ordered sequence of Energy Wells (+) and Drains (−) along that route.',
    ]),
  }),
  Object.freeze({
    level: 6,
    id: 'portal-relay',
    name: 'Portal Relay',
    short: 'Fold space across 3D Bezier Warp Portals when warping beats walking.',
    kidFriendly: false,
    description: 'Paired Warp Portals arch above the morphing manifold to fold distant tiles together. Decide whether warping beats walking around the hazards, and compare the warp strategy plus pre-warp and post-warp leg shapes.',
    parts: Object.freeze([
      'The dihedral turn shape of the optimal trajectory (split across the Warp jump if used).',
      'Whether a Warp Shortcut wins or Walking beats the trap Portal.',
    ]),
  }),
  Object.freeze({
    level: 7,
    id: 'rival-interception',
    name: 'Rival Interception',
    short: 'Outmaneuver a pulsing Rival contesting the central choke-hub.',
    kidFriendly: false,
    description: 'An active Rival Pulse contests the core choke point on a live beat. Plan whether to race through on the Rival’s open beat, flank around its corridor, or trip a Lock-Out Switch to open the shielded bypass.',
    parts: Object.freeze([
      'The dihedral turn shape of the optimal interception maneuver.',
      'Your winning counter to the Rival Pulse (Beat-Rival, Flank-Around, or Lock-Out).',
    ]),
  }),
  Object.freeze({
    level: 8,
    id: 'phase-currents',
    name: 'Phase Lock & Currents',
    short: 'Synchronize 3-beat Tide Gates with invertible directional Corridor Currents.',
    kidFriendly: false,
    description: 'Three-beat Tide Gates cycle alongside flowing Corridor Currents that you cannot swim upstream against—unless you hit an Inverter Switch to flip the flow. Compare the trajectory shape, the 3-beat lock, and current strategy.',
    parts: Object.freeze([
      'The dihedral turn shape of the optimal coupled trajectory.',
      'The exact 3-beat phase lock (Beat 0, 1, or 2) crossed at the gate.',
      'Whether you Ride the Current forward or hit the Inverter Switch to reverse it.',
    ]),
  }),
  Object.freeze({
    level: 9,
    id: 'polarity-prism',
    name: 'Polarity Prism',
    short: 'Trigger Cyan/Amber Prisms to invert walkable bridges and barriers globally.',
    kidFriendly: false,
    description: 'Every time you touch a rotating Polarity Prism, a chromatic shockwave flips all Cyan and Amber barriers across the entire manifold. Plan the exact flip plan (Single Flip, Double Flip, or Stay Blue) and compare the route shape.',
    parts: Object.freeze([
      'The dihedral turn shape of the optimal polarity-legal route.',
      'The global inversion strategy (Single Flip, Double Flip, or Stay Blue).',
    ]),
  }),
  Object.freeze({
    level: 10,
    id: 'dual-agents',
    name: 'Dual Agents',
    short: 'Guide Alpha and Beta simultaneously under a live coupled movement law.',
    kidFriendly: false,
    description: 'Alpha and Beta move together under a Harmonic Coupling Law (Parallel, Mirror, or Inverse). Use wall-stalls and relay switches strategically so both reach their Beacons, and compare the coupling law, coordination strategy, and joint command shape.',
    parts: Object.freeze([
      'The dihedral turn shape of the joint command trajectory.',
      'The movement coupling law linking Alpha and Beta (Parallel, Mirror, or Inverse).',
      'The coordination strategy (Direct Sync, Wall-Stall Align, or Relay Handoff).',
    ]),
  }),
  Object.freeze({
    level: 11,
    id: 'adversarial-sentinel',
    name: 'Adversarial Sentinel',
    short: 'Read a reactive gliding Sentinel and execute a winning counter-play.',
    kidFriendly: false,
    description: 'A reactive Sentinel glides down its rail to seal the bridge as you approach. Strategize whether to Tempo-Rush past the bridge first, trigger the Bait Sensor to reset it, or hit the Cut-Off Breaker to disable its rail.',
    parts: Object.freeze([
      'The dihedral turn shape of the winning counter-play maneuver.',
      'Your adversarial counter-play (Tempo-Rush, Feint & Bait, or Cut-Off Breaker).',
    ]),
  }),
  Object.freeze({
    level: 12,
    id: 'pure-isomorphism',
    name: 'Pure Isomorphism',
    short: 'Recognize identical deep strategic structures across completely different physical worlds.',
    kidFriendly: false,
    description: 'Surface physics morph radically between trials—Cascading Switches, Energy Wells, Polarity Prisms, Invertible Currents, 3-Beat Tides, Warp Portals, and Reactive Sentinels—while instantiating the exact same abstract Constraint-Symmetry Class and macro turn skeleton.',
    parts: Object.freeze([
      'The abstract Constraint-Symmetry Class (Sequential Prerequisite, Global Inversion, Space-Time Synchrony, or Reactive Counter-Play).',
      'The reduced dihedral macro-turn skeleton across the morphing manifold.',
    ]),
  }),
]);

export function getLevelRule(level = 1) {
  if (!Number.isInteger(level) || level < MIN_LEVEL || level > MAX_LEVEL) {
    throw new RangeError(`Choose a level from ${MIN_LEVEL} to ${MAX_LEVEL}.`);
  }
  return LEVEL_RULES[level - 1];
}

// ============================================================================
// SHARED INTERACTIVE + ZERO-TRUST OPTIMAL STRATEGIC SOLVER
// ============================================================================

export function createInitialPlayState(maze) {
  const m = maze.mechanics || {};
  return {
    cell: maze.start,
    partnerCell: m.partner ? m.partner.start : null,
    step: 0,
    switchMask: 0,
    polarity: 0,
    energy: Number.isInteger(m.initialEnergy) ? m.initialEnergy : 99,
    collectedMask: 0,
    sentinelPos: m.sentinel ? 0 : -1,
    sentinelDisabled: false,
    baited: false,
    usedPortal: false,
    usedSwitch: false,
    usedCurrent: false,
    invertedCurrent: false,
    energyLog: [],
    polarityFlips: 0,
    stallCount: 0,
    crossedTideParity: null,
    crossedTideBeat: null,
    passedRivalWindow: false,
  };
}

function coupledDir(dir, coupling) {
  if (coupling === 'parallel') return dir;
  if (coupling === 'inverse') return OPP[dir];
  if (coupling === 'mirrorX') return (dir === 1 || dir === 3) ? OPP[dir] : dir;
  if (coupling === 'mirrorY') return (dir === 0 || dir === 2) ? OPP[dir] : dir;
  return dir;
}

export function isCellPassable(maze, state, targetCell, arrivalStep) {
  const m = maze.mechanics || {};

  if (m.hazards) {
    for (const h of m.hazards) {
      if (h.cell !== targetCell) continue;
      if (h.period && h.period > 1) {
        if ((arrivalStep % h.period) === (h.phase || 0)) return false;
      } else {
        return false;
      }
    }
  }

  if (m.gates) {
    for (const g of m.gates) {
      if (g.cell !== targetCell) continue;
      if (Number.isInteger(g.openOnSwitch)) {
        if ((state.switchMask & (1 << g.openOnSwitch)) === 0) return false;
      } else if (g.period && g.period > 1) {
        const beat = arrivalStep % g.period;
        if (!g.openPhases.includes(beat)) return false;
      }
    }
  }

  if (m.polarityBarriers) {
    for (const pb of m.polarityBarriers) {
      if (pb.cell === targetCell && pb.blocksPolarity === state.polarity) return false;
    }
  }

  if (m.sentinel && !state.sentinelDisabled && !state.baited) {
    const s = m.sentinel;
    const railLen = (s.rail || []).length;
    if (railLen > 0 && targetCell === s.lockCell && state.sentinelPos >= railLen - 1) {
      return false;
    }
  }

  return true;
}

function finalizeCellEntry(maze, state, nextCell, nextPartnerCell, nextStep, warped, stalled) {
  const m = maze.mechanics || {};
  let {
    switchMask, polarity, energy, collectedMask, sentinelPos, sentinelDisabled,
    baited, usedSwitch, usedCurrent, invertedCurrent, energyLog, polarityFlips,
    stallCount, crossedTideParity, crossedTideBeat, passedRivalWindow,
  } = state;
  const usedPortal = state.usedPortal || warped;
  if (stalled) stallCount += 1;

  const landedCells = nextPartnerCell !== null ? [nextCell, nextPartnerCell] : [nextCell];

  // Switches
  if (m.switches) {
    for (let i = 0; i < m.switches.length; i += 1) {
      const sw = m.switches[i];
      if (landedCells.includes(sw.cell) && (switchMask & (1 << i)) === 0) {
        switchMask |= (1 << i);
        usedSwitch = true;
        if (sw.kind === 'invert-current') invertedCurrent = !invertedCurrent;
      }
    }
  }

  // Pulsing rival hazard passed on safe window
  if (m.hazards) {
    for (const h of m.hazards) {
      if (h.period && h.period > 1 && landedCells.includes(h.cell)) {
        passedRivalWindow = true;
      }
    }
  }

  // Tide gates crossed
  if (m.gates) {
    for (const g of m.gates) {
      if (g.period && g.period > 1 && landedCells.includes(g.cell)) {
        if (g.period === 2) crossedTideParity = nextStep % 2 === 0 ? 'even' : 'odd';
        else crossedTideBeat = nextStep % g.period;
      }
    }
  }

  // Directional currents
  if (m.currents && m.currents.some(c => landedCells.includes(c.cell))) {
    usedCurrent = true;
  }

  // Energy wells & drains
  if (Number.isInteger(m.initialEnergy) && m.initialEnergy < 50) {
    if (m.energy) {
      for (let i = 0; i < m.energy.length; i += 1) {
        const e = m.energy[i];
        if (!landedCells.includes(e.cell)) continue;
        if (e.delta > 0) {
          if ((collectedMask & (1 << i)) === 0) {
            collectedMask |= (1 << i);
            energy += e.delta;
            energyLog = [...energyLog, `+${e.delta}`];
          }
        } else {
          energy += e.delta;
          energyLog = [...energyLog, `${e.delta}`];
        }
      }
    }
    if (energy <= 0) return null;
  }

  // Polarity prisms
  if (m.prisms && m.prisms.some(pr => landedCells.includes(pr.cell))) {
    polarity = polarity === 0 ? 1 : 0;
    polarityFlips += 1;
  }

  // Reactive Sentinel updates
  if (m.sentinel && !sentinelDisabled) {
    const s = m.sentinel;
    if (Number.isInteger(s.cutSwitchCell) && landedCells.includes(s.cutSwitchCell)) {
      sentinelDisabled = true;
    } else if (Number.isInteger(s.baitCell) && landedCells.includes(s.baitCell)) {
      baited = true;
      sentinelPos = 0;
    } else if (!baited && (s.triggerCells || []).includes(nextCell)) {
      const maxPos = Math.max(0, (s.rail || []).length - 1);
      sentinelPos = Math.min(maxPos, sentinelPos + 1);
    }
  }

  return {
    cell: nextCell,
    partnerCell: nextPartnerCell,
    step: nextStep,
    switchMask,
    polarity,
    energy,
    collectedMask,
    sentinelPos,
    sentinelDisabled,
    baited,
    usedPortal,
    usedSwitch,
    usedCurrent,
    invertedCurrent,
    energyLog,
    polarityFlips,
    stallCount,
    crossedTideParity,
    crossedTideBeat,
    passedRivalWindow,
  };
}

export function applyPlayStep(maze, state, dir, usePortal = false) {
  const { size, cells } = maze;
  const m = maze.mechanics || {};
  const nextStep = state.step + 1;

  if (usePortal && m.portals && m.portals.length) {
    const portal = m.portals.find(p => p.a === state.cell || p.b === state.cell);
    if (!portal) return null;
    const dest = portal.a === state.cell ? portal.b : portal.a;
    if (!isCellPassable(maze, state, dest, nextStep)) return null;
    return finalizeCellEntry(maze, state, dest, state.partnerCell, nextStep, true, false);
  }

  if (m.partner) {
    const nextA = !cells[state.cell].walls[dir] ? gridNext(size, state.cell, dir) : null;
    const pDir = coupledDir(dir, m.partner.coupling);
    const rawNextB = !cells[state.partnerCell].walls[pDir] ? gridNext(size, state.partnerCell, pDir) : null;
    const aCan = nextA !== null && isCellPassable(maze, state, nextA, nextStep);
    const bCan = rawNextB !== null && isCellPassable(maze, state, rawNextB, nextStep);
    if (!aCan && !bCan) return null;
    const finalA = aCan ? nextA : state.cell;
    const finalB = bCan ? rawNextB : state.partnerCell;
    return finalizeCellEntry(maze, state, finalA, finalB, nextStep, false, !aCan || !bCan);
  }

  if (cells[state.cell].walls[dir]) return null;
  const nextCell = gridNext(size, state.cell, dir);
  if (nextCell === null || cells[nextCell].walls[OPP[dir]]) return null;

  if (m.currents && m.currents.length) {
    const cur = m.currents.find(c => c.cell === state.cell);
    if (cur) {
      const effectiveDir = state.invertedCurrent ? OPP[cur.dir] : cur.dir;
      if (dir === OPP[effectiveDir]) return null;
    }
  }

  if (!isCellPassable(maze, state, nextCell, nextStep)) return null;
  return finalizeCellEntry(maze, state, nextCell, null, nextStep, false, false);
}

export function isGoalState(maze, state) {
  if (!state) return false;
  if (maze.mechanics?.partner) {
    return state.cell === maze.end && state.partnerCell === maze.mechanics.partner.end;
  }
  return state.cell === maze.end;
}

/**
 * Exact minimum-step state-space BFS solver shared by all 12 levels.
 */
export function solveMazeStrategy(maze, maxStates = 14000) {
  const m = maze.mechanics || {};
  const init = createInitialPlayState(maze);
  const maxPeriod = Math.max(
    1,
    ...(m.gates || []).map(g => g.period || 1),
    ...(m.hazards || []).map(h => h.period || 1),
  );
  const trackEnergy = Number.isInteger(m.initialEnergy) && m.initialEnergy < 50;

  const stateKey = s => `${s.cell}|${s.partnerCell ?? -1}|${s.switchMask}|${s.polarity}|${trackEnergy ? s.energy : 0}|${s.collectedMask}|${s.sentinelPos}|${s.sentinelDisabled ? 1 : 0}|${s.baited ? 1 : 0}|${s.invertedCurrent ? 1 : 0}|${maxPeriod > 1 ? s.step % maxPeriod : 0}`;

  const visited = new Set([stateKey(init)]);
  const queue = [{ state: init, path: [init.cell], partnerPath: init.partnerCell !== null ? [init.partnerCell] : null, dirs: [] }];
  let head = 0;

  while (head < queue.length && visited.size < maxStates) {
    const node = queue[head];
    head += 1;
    const { state, path, partnerPath, dirs } = node;

    if (isGoalState(maze, state)) {
      return {
        steps: state.step,
        path,
        partnerPath,
        dirs,
        finalState: state,
      };
    }
    if (state.step >= 32) continue;

    // 4 compass directions
    for (let d = 0; d < 4; d += 1) {
      const next = applyPlayStep(maze, state, d, false);
      if (!next) continue;
      const k = stateKey(next);
      if (visited.has(k)) continue;
      visited.add(k);
      queue.push({
        state: next,
        path: [...path, next.cell],
        partnerPath: partnerPath ? [...partnerPath, next.partnerCell] : null,
        dirs: [...dirs, d],
      });
    }

    // Optional warp jump if standing on a portal
    if (m.portals && m.portals.some(p => p.a === state.cell || p.b === state.cell)) {
      const next = applyPlayStep(maze, state, 0, true);
      if (next) {
        const k = stateKey(next);
        if (!visited.has(k)) {
          visited.add(k);
          queue.push({
            state: next,
            path: [...path, next.cell],
            partnerPath: partnerPath ? [...partnerPath, next.partnerCell] : null,
            dirs: [...dirs, -1],
          });
        }
      }
    }
  }
  return null;
}

// ============================================================================
// PATH ENUMERATION HELPERS (Fast deterministic generation of >1,600+ per level)
// ============================================================================

export function enumerateUprightPaths5x5(minLen = 4, maxLen = 6, cap = 1200) {
  const size = 5;
  const byCompass = new Map();
  // Try multiple starting cells so every upright shape that fits in 5x5 is found
  const starts = [12, 6, 8, 16, 18, 0, 4, 20, 24, 2, 10, 14, 22];
  for (const start of starts) {
    if (byCompass.size >= cap) break;
    const used = new Uint8Array(size * size);
    const stack = [start];
    used[start] = 1;
    const dfs = (cell, depth, word) => {
      if (byCompass.size >= cap) return;
      if (depth >= minLen && !byCompass.has(word)) {
        byCompass.set(word, [...stack]);
      }
      if (depth === maxLen) return;
      for (let d = 0; d < 4; d += 1) {
        const nxt = gridNext(size, cell, d);
        if (nxt === null || used[nxt]) continue;
        used[nxt] = 1;
        stack.push(nxt);
        dfs(nxt, depth + 1, word + DIRS[d]);
        stack.pop();
        used[nxt] = 0;
        if (byCompass.size >= cap) return;
      }
    };
    dfs(start, 0, '');
  }
  return [...byCompass.entries()].map(([compass, path]) => ({ compass, path }));
}

export function enumerateDihedralPaths(size, minLen, maxLen, cap = 900) {
  const byShape = new Map();
  const rng = makeRng(`dihedral-enum-${size}-${minLen}-${maxLen}`);
  const starts = [0, 1, size + 1, Math.floor(size / 2) * size + Math.floor(size / 2), size - 1];

  for (const start of starts) {
    if (byShape.size >= cap) break;
    const used = new Uint8Array(size * size);
    const stack = [start];
    used[start] = 1;
    const dfs = (cell, depth) => {
      if (byShape.size >= cap) return;
      if (depth >= minLen) {
        const shape = dihedralStepShape(stack, size);
        if (shape && !byShape.has(shape)) {
          byShape.set(shape, [...stack]);
        }
      }
      if (depth === maxLen) return;
      const order = [0, 1, 2, 3];
      // Deterministic light shuffle for rich geometric diversity
      const shift = Math.floor(rng() * 4);
      for (let k = 0; k < 4; k += 1) {
        const d = order[(k + shift) % 4];
        const nxt = gridNext(size, cell, d);
        if (nxt === null || used[nxt]) continue;
        used[nxt] = 1;
        stack.push(nxt);
        dfs(nxt, depth + 1);
        stack.pop();
        used[nxt] = 0;
        if (byShape.size >= cap) return;
      }
    };
    dfs(start, 0);
  }
  return [...byShape.entries()].map(([shape, path]) => ({ shape, path }));
}

/**
 * Carve scenic non-shortcut decoy branches & optional longer competing loop
 * strictly using unused cells so the primary optimal path is NEVER shortened!
 */
export function addScenicContext(cells, size, mainPath, rng, {
  avoidCells = new Set(),
  wantBypassLoop = false,
  hazardCount = 1,
} = {}) {
  const used = new Set([...mainPath, ...avoidCells]);
  const allCells = Array.from({ length: size * size }, (_, i) => i);
  const unused = allCells.filter(c => !used.has(c));
  const hazards = [];

  // Place visible Ember / Hazard cells attached to the main path as dead-end danger branches
  for (let h = 0; h < hazardCount; h += 1) {
    const candidates = [];
    for (let i = 1; i < mainPath.length - 1; i += 1) {
      const c = mainPath[i];
      for (let d = 0; d < 4; d += 1) {
        const nb = gridNext(size, c, d);
        if (nb !== null && !used.has(nb)) candidates.push([c, nb]);
      }
    }
    if (candidates.length) {
      const [anchor, hCell] = pick(candidates, rng);
      openEdge(cells, size, anchor, hCell);
      used.add(hCell);
      hazards.push({ cell: hCell, kind: 'ember' });
    }
  }

  // Optionally attach a longer scenic side corridor (dead-end or non-shortcut)
  if (wantBypassLoop) {
    const remaining = allCells.filter(c => !used.has(c));
    for (let tries = 0; tries < 8 && remaining.length; tries += 1) {
      const anchor = mainPath[pickInt(0, mainPath.length - 2, rng)];
      const nbs = [0, 1, 2, 3].map(d => gridNext(size, anchor, d)).filter(n => n !== null && !used.has(n));
      if (!nbs.length) continue;
      let cur = pick(nbs, rng);
      openEdge(cells, size, anchor, cur);
      used.add(cur);
      for (let step = 0; step < 3; step += 1) {
        const nexts = [0, 1, 2, 3].map(d => gridNext(size, cur, d)).filter(n => n !== null && !used.has(n));
        if (!nexts.length) break;
        const nxt = pick(nexts, rng);
        openEdge(cells, size, cur, nxt);
        used.add(nxt);
        cur = nxt;
      }
    }
  }

  // Connect remaining unused tiles as harmless dead-end scenery off already-open non-goal cells
  let progress = true;
  while (progress) {
    progress = false;
    const pool = allCells.filter(c => !used.has(c));
    for (const u of pool) {
      const adjUsed = [0, 1, 2, 3]
        .map(d => gridNext(size, u, d))
        .filter(n => n !== null && used.has(n) && n !== mainPath[mainPath.length - 1] && !hazards.some(h => h.cell === n));
      if (adjUsed.length) {
        openEdge(cells, size, pick(adjUsed, rng), u);
        used.add(u);
        progress = true;
      }
    }
  }

  return { hazards, activeCells: [...used].sort((a, b) => a - b) };
}

export function applyRandomDihedral(maze, rng, allowTransform = true) {
  if (!allowTransform) return maze;
  const turns = Math.floor(rng() * 4);
  const reflect = rng() < 0.5;
  return transformMaze(maze, { turns, reflect });
}

// ============================================================================
// LEVEL 1–6 CATALOGS, BUILDERS & ZERO-TRUST EXTRACTORS
// ============================================================================

const RAW_L1_PATHS = enumerateUprightPaths5x5(4, 6, 1050);
export const L1_PATTERNS = Object.freeze(
  RAW_L1_PATHS.flatMap(entry => [
    Object.freeze({ level: 1, compass: entry.compass, path: entry.path, strategy: 'star-shortcut' }),
    Object.freeze({ level: 1, compass: entry.compass, path: entry.path, strategy: 'switch-unlock' }),
  ]),
);

const RAW_6X6_PATHS = enumerateDihedralPaths(6, 6, 9, 820);

export const L2_PATTERNS = Object.freeze(
  RAW_6X6_PATHS.flatMap(entry => [
    Object.freeze({ level: 2, shape: entry.shape, path: entry.path, strategy: 'switch' }),
    Object.freeze({ level: 2, shape: entry.shape, path: entry.path, strategy: 'bypass' }),
  ]),
);

export const L3_PATTERNS = Object.freeze(
  RAW_6X6_PATHS.slice(0, 620).flatMap(entry => [
    Object.freeze({ level: 3, shape: entry.shape, path: entry.path, tideStrategy: 'even-gate' }),
    Object.freeze({ level: 3, shape: entry.shape, path: entry.path, tideStrategy: 'odd-gate' }),
    Object.freeze({ level: 3, shape: entry.shape, path: entry.path, tideStrategy: 'bypass-tide' }),
  ]),
);

// Level 4: Cascading Circuits (2 switches + 2 gates — ZERO arbitrary areas!)
export const L4_PATTERNS = Object.freeze(
  RAW_6X6_PATHS.slice(0, 650).flatMap(entry => [
    Object.freeze({ level: 4, shape: entry.shape, path: entry.path, circuitStrategy: 'chain-unlock' }),
    Object.freeze({ level: 4, shape: entry.shape, path: entry.path, circuitStrategy: 'short-circuit' }),
    Object.freeze({ level: 4, shape: entry.shape, path: entry.path, circuitStrategy: 'bypass-circuit' }),
  ]),
);

// Level 5: Energy Budget
const L5_BUDGETS = Object.freeze(['+2,-2', '+2,+2,-2', '+2,-2,+2']);
export const L5_PATTERNS = Object.freeze(
  RAW_6X6_PATHS.slice(0, 620).flatMap(entry => L5_BUDGETS.map(budget => (
    Object.freeze({ level: 5, shape: entry.shape, path: entry.path, budget })
  ))),
);

// Level 6: Portal Relay (Genuine non-adjacent warp portals with 3D Bezier plasma arcs!)
function buildL6Catalog() {
  const size = 6;
  const legs = enumerateDihedralPaths(size, 2, 5, 72);
  const out = [];
  const seen = new Set();

  // Portal-shortcut patterns: 2 disjoint non-adjacent legs joined by a warp portal
  for (let i = 0; i < legs.length && out.length < 1100; i += 1) {
    for (let j = 0; j < legs.length && out.length < 1100; j += 1) {
      const a = legs[i];
      const b = legs[j];
      // Shift leg2 into opposite corner of 6x6 so legs are strictly disjoint & portal endpoints >= 2 apart
      const shiftedB = b.path.map(c => (size - 1 - Math.floor(c / size)) * size + (size - 1 - (c % size)));
      const setA = new Set(a.path);
      if (shiftedB.some(c => setA.has(c))) continue;
      const pA = a.path[a.path.length - 1];
      const pB = shiftedB[0];
      if (manhattan(size, pA, pB) < 2) continue;
      const shape = `${a.shape}>>${b.shape}`;
      if (seen.has(`p:${shape}`)) continue;
      seen.add(`p:${shape}`);
      out.push(Object.freeze({
        level: 6,
        shape,
        leg1: a.path,
        leg2: shiftedB,
        warpStrategy: 'portal-shortcut',
      }));
    }
  }

  // Walk-beats-portal patterns: walking directly beats a trap portal
  for (const entry of RAW_6X6_PATHS.slice(0, 650)) {
    if (seen.has(`w:${entry.shape}`)) continue;
    seen.add(`w:${entry.shape}`);
    out.push(Object.freeze({
      level: 6,
      shape: entry.shape,
      path: entry.path,
      warpStrategy: 'walk-beats-portal',
    }));
  }
  return Object.freeze(out);
}
export const L6_PATTERNS = buildL6Catalog();

// --- LEVEL 1 BUILDER & EXTRACTOR (Age 5+ strictly upright) ---

export function buildLevel1Maze(spec, seed, sourceMaze = null) {
  const size = 5;
  const rng = makeRng(`${seed}|L1`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: false,
    hazardCount: 1,
  });

  const mechanics = { hazards, switches: [], gates: [], stars: [] };
  if (spec.strategy === 'star-shortcut') {
    const mid = spec.path[Math.floor(spec.path.length / 2)];
    mechanics.stars.push({ cell: mid });
  } else {
    const swCell = spec.path[1];
    const gateCell = spec.path[spec.path.length - 2];
    mechanics.switches.push({ cell: swCell, gateCells: [gateCell] });
    mechanics.gates.push({ cell: gateCell, openOnSwitch: 0 });
  }

  return {
    level: 1,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics,
    world: buildWorldPresentation(1, seed, sourceMaze?.world),
  };
}

export function extractLevel1(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const compass = compassWord(solved.path, maze.size);
  const strategy = solved.finalState.usedSwitch ? 'switch-unlock' : 'star-shortcut';
  return {
    level: 1,
    solved,
    features: [
      { id: 'upright-path', value: compass },
      { id: 'kid-strategy', value: strategy },
    ],
    signature: `mv5:1:${compass}|${strategy}`,
  };
}

// --- LEVEL 2 BUILDER & EXTRACTOR (Switch & Shortcut) ---

export function buildLevel2Maze(spec, seed, sourceMaze = null) {
  const size = 6;
  const rng = makeRng(`${seed}|L2`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  const mechanics = { hazards, switches: [], gates: [] };
  if (spec.strategy === 'switch') {
    const swCell = spec.path[1];
    const gateCell = spec.path[spec.path.length - 2];
    mechanics.switches.push({ cell: swCell, gateCells: [gateCell] });
    mechanics.gates.push({ cell: gateCell, openOnSwitch: 0 });
  } else {
    // Place decoy switch/gate off the optimal route so Bypass wins cleanly
    const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));
    if (offCells.length >= 2) {
      mechanics.switches.push({ cell: offCells[0], gateCells: [offCells[1]] });
      mechanics.gates.push({ cell: offCells[1], openOnSwitch: 0 });
    }
  }

  const base = {
    level: 2,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics,
    world: buildWorldPresentation(2, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel2(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const strategy = solved.finalState.usedSwitch ? 'switch' : 'bypass';
  return {
    level: 2,
    solved,
    features: [
      { id: 'route-shape', value: shape },
      { id: 'switch-strategy', value: strategy },
    ],
    signature: `mv5:2:${shape}|${strategy}`,
  };
}

// --- LEVEL 3 BUILDER & EXTRACTOR (Shifting Tides) ---

export function buildLevel3Maze(spec, seed, sourceMaze = null) {
  const size = 6;
  const rng = makeRng(`${seed}|L3`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  const mechanics = { hazards, switches: [], gates: [] };
  if (spec.tideStrategy === 'even-gate') {
    const idx = 2; // step 2 is even
    mechanics.gates.push({ cell: spec.path[idx], period: 2, openPhases: [0] });
  } else if (spec.tideStrategy === 'odd-gate') {
    const idx = 3; // step 3 is odd
    mechanics.gates.push({ cell: spec.path[idx], period: 2, openPhases: [1] });
  } else {
    const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));
    if (offCells.length) {
      mechanics.gates.push({ cell: offCells[0], period: 2, openPhases: [0] });
    }
  }

  const base = {
    level: 3,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics,
    world: buildWorldPresentation(3, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel3(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const p = solved.finalState.crossedTideParity;
  const tideStrategy = p === 'even' ? 'even-gate' : p === 'odd' ? 'odd-gate' : 'bypass-tide';
  return {
    level: 3,
    solved,
    features: [
      { id: 'route-shape', value: shape },
      { id: 'tide-strategy', value: tideStrategy },
    ],
    signature: `mv5:3:${shape}|${tideStrategy}`,
  };
}

// --- LEVEL 4 BUILDER & EXTRACTOR (Cascading Circuits — ZERO arbitrary areas!) ---

export function buildLevel4Maze(spec, seed, sourceMaze = null) {
  const size = 6;
  const rng = makeRng(`${seed}|L4`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  const mechanics = { hazards, switches: [], gates: [] };
  const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));

  if (spec.circuitStrategy === 'chain-unlock') {
    // Strict causal chain: S1 -> G1 -> S2 -> G2 along optimal path!
    const s1 = spec.path[1];
    const g1 = spec.path[2];
    const s2 = spec.path[3];
    const g2 = spec.path[spec.path.length - 2];
    mechanics.switches.push(
      { cell: s1, gateCells: [g1] },
      { cell: s2, gateCells: [g2] },
    );
    mechanics.gates.push(
      { cell: g1, openOnSwitch: 0 },
      { cell: g2, openOnSwitch: 1 },
    );
  } else if (spec.circuitStrategy === 'short-circuit') {
    // S1 directly opens G1 on the winning path; S2->G2 sits on a decoy branch
    const s1 = spec.path[1];
    const g1 = spec.path[spec.path.length - 2];
    mechanics.switches.push({ cell: s1, gateCells: [g1] });
    mechanics.gates.push({ cell: g1, openOnSwitch: 0 });
    if (offCells.length >= 2) {
      mechanics.switches.push({ cell: offCells[0], gateCells: [offCells[1]] });
      mechanics.gates.push({ cell: offCells[1], openOnSwitch: 1 });
    }
  } else {
    // Bypass circuit: both glowing circuits sit off the optimal open bypass route
    if (offCells.length >= 4) {
      mechanics.switches.push(
        { cell: offCells[0], gateCells: [offCells[1]] },
        { cell: offCells[2], gateCells: [offCells[3]] },
      );
      mechanics.gates.push(
        { cell: offCells[1], openOnSwitch: 0 },
        { cell: offCells[3], openOnSwitch: 1 },
      );
    } else if (offCells.length >= 2) {
      mechanics.switches.push({ cell: offCells[0], gateCells: [offCells[1]] });
      mechanics.gates.push({ cell: offCells[1], openOnSwitch: 0 });
    }
  }

  const base = {
    level: 4,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics,
    world: buildWorldPresentation(4, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

function popcount(n) {
  let c = 0;
  let v = n;
  while (v > 0) { c += v & 1; v >>= 1; }
  return c;
}

export function extractLevel4(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const swCount = popcount(solved.finalState.switchMask);
  const circuitStrategy = swCount >= 2 ? 'chain-unlock' : swCount === 1 ? 'short-circuit' : 'bypass-circuit';
  return {
    level: 4,
    solved,
    features: [
      { id: 'route-shape', value: shape },
      { id: 'circuit-strategy', value: circuitStrategy },
    ],
    signature: `mv5:4:${shape}|${circuitStrategy}`,
  };
}

// --- LEVEL 5 BUILDER & EXTRACTOR (Energy Budget) ---

export function buildLevel5Maze(spec, seed, sourceMaze = null) {
  const size = 6;
  const rng = makeRng(`${seed}|L5`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  const deltas = spec.budget.split(',').map(Number);
  const energy = [];
  const stepPositions = deltas.length === 2
    ? [1, spec.path.length - 2]
    : [1, Math.floor(spec.path.length / 2), spec.path.length - 2];

  deltas.forEach((delta, idx) => {
    energy.push({ cell: spec.path[stepPositions[idx]], delta });
  });

  // Add a decoy drain off the path to heighten visual strategic tension
  const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));
  if (offCells.length) {
    energy.push({ cell: offCells[0], delta: -2 });
  }

  const base = {
    level: 5,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics: {
      initialEnergy: 2,
      hazards,
      energy,
      switches: [],
      gates: [],
    },
    world: buildWorldPresentation(5, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel5(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const budget = solved.finalState.energyLog.join(',') || 'none';
  return {
    level: 5,
    solved,
    features: [
      { id: 'route-shape', value: shape },
      { id: 'energy-profile', value: budget },
    ],
    signature: `mv5:5:${shape}|${budget}`,
  };
}

// --- LEVEL 6 BUILDER & EXTRACTOR (Portal Relay — Non-adjacent 3D Bezier Warps) ---

export function buildLevel6Maze(spec, seed, sourceMaze = null) {
  const size = 6;
  const rng = makeRng(`${seed}|L6`);
  const cells = blankCells(size);

  if (spec.warpStrategy === 'portal-shortcut') {
    carvePath(cells, size, spec.leg1);
    carvePath(cells, size, spec.leg2);
    const pA = spec.leg1[spec.leg1.length - 1];
    const pB = spec.leg2[0];
    // Keep leg1 and leg2 disconnected by walls so warping pA->pB is strictly required!
    const combined = [...spec.leg1, ...spec.leg2];
    const used = new Set(combined);
    const hazards = [];
    // Attach a scenic Ember hazard off leg1[1] if free
    for (let d = 0; d < 4; d += 1) {
      const nb = gridNext(size, spec.leg1[1], d);
      if (nb !== null && !used.has(nb)) {
        openEdge(cells, size, spec.leg1[1], nb);
        used.add(nb);
        hazards.push({ cell: nb, kind: 'ember' });
        break;
      }
    }
    const base = {
      level: 6,
      size,
      cells,
      activeCells: [...used].sort((a, b) => a - b),
      regions: [],
      start: spec.leg1[0],
      end: spec.leg2[spec.leg2.length - 1],
      alternateEnd: null,
      mechanics: {
        hazards,
        portals: [{ a: pA, b: pB }],
        switches: [],
        gates: [],
      },
      world: buildWorldPresentation(6, seed, sourceMaze?.world),
    };
    return applyRandomDihedral(base, rng, true);
  }

  // walk-beats-portal: walking directly wins while a trap portal sits off-route
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });
  const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));
  const portals = [];
  for (let i = 0; i < offCells.length && !portals.length; i += 1) {
    for (let j = i + 1; j < offCells.length; j += 1) {
      if (manhattan(size, offCells[i], offCells[j]) >= 2) {
        portals.push({ a: offCells[i], b: offCells[j] });
        break;
      }
    }
  }

  const base = {
    level: 6,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics: {
      hazards,
      portals,
      switches: [],
      gates: [],
    },
    world: buildWorldPresentation(6, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel6(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const warpStrategy = solved.finalState.usedPortal ? 'portal-shortcut' : 'walk-beats-portal';
  let shape = '';
  if (solved.finalState.usedPortal) {
    const jumpIdx = solved.path.findIndex((c, i) => i > 0 && manhattan(maze.size, solved.path[i - 1], c) > 1);
    if (jumpIdx > 0) {
      const leg1 = solved.path.slice(0, jumpIdx);
      const leg2 = solved.path.slice(jumpIdx);
      shape = `${dihedralStepShape(leg1, maze.size)}>>${dihedralStepShape(leg2, maze.size)}`;
    } else {
      shape = dihedralStepShape(solved.path, maze.size);
    }
  } else {
    shape = dihedralStepShape(solved.path, maze.size);
  }
  return {
    level: 6,
    solved,
    features: [
      { id: 'warp-route-shape', value: shape },
      { id: 'warp-strategy', value: warpStrategy },
    ],
    signature: `mv5:6:${shape}|${warpStrategy}`,
  };
}

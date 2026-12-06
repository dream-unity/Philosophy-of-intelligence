/**
 * MazeVision v5 — Area-Free High-Order Strategic-Relational Levels 7–12.
 *
 * Zero artificial area boxes or zone partitions: every single level scales
 * genuine cognitive depth through living animated strategic mechanics:
 *   - Level 7: Rival Interception (pulsing Rival choke-hub: Beat / Flank / Lock)
 *   - Level 8: Phase Lock & Currents (3-beat Tide Gates + invertible Corridor Currents)
 *   - Level 9: Polarity Prism (global Cyan/Amber barrier inversion)
 *   - Level 10: Dual Agents (Alpha & Beta harmonic lockstep: Parallel / Mirror / Inverse)
 *   - Level 11: Adversarial Sentinel (reactive rail automaton: Rush / Bait / Cut-Off)
 *   - Level 12: Pure Isomorphism (cross-mechanic structural isomorphism across physics)
 */

import {
  OPP, makeRng, pick, gridNext, dirBetween, blankCells, openEdge, carvePath,
  dihedralStepShape, buildWorldPresentation, applyRandomDihedral,
  solveMazeStrategy, enumerateDihedralPaths, addScenicContext,
} from './relational-core.mjs?v=cv6';

function dihedralDirSeq(dirs) {
  if (!dirs || dirs.length < 2) return '';
  let raw = '';
  for (let i = 1; i < dirs.length; i += 1) {
    const prev = dirs[i - 1];
    const curr = dirs[i];
    if (prev < 0 || curr < 0) { raw += 'P'; continue; }
    const diff = (curr - prev + 4) % 4;
    if (diff === 0) raw += 'F';
    else if (diff === 1) raw += 'R';
    else if (diff === 3) raw += 'L';
    else raw += 'B';
  }
  const mirrored = raw.replace(/[LR]/g, c => (c === 'L' ? 'R' : 'L'));
  return raw <= mirrored ? raw : mirrored;
}

const RAW_7X7_PATHS = enumerateDihedralPaths(7, 7, 10, 760);

// ============================================================================
// LEVEL 7: RIVAL INTERCEPTION (700 x 3 = 2,100 distinct verified patterns)
// ============================================================================

export const L7_PATTERNS = Object.freeze(
  RAW_7X7_PATHS.slice(0, 700).flatMap(entry => [
    Object.freeze({ level: 7, shape: entry.shape, path: entry.path, rivalStrategy: 'beat-rival' }),
    Object.freeze({ level: 7, shape: entry.shape, path: entry.path, rivalStrategy: 'flank-around' }),
    Object.freeze({ level: 7, shape: entry.shape, path: entry.path, rivalStrategy: 'lock-rival' }),
  ]),
);

export function buildLevel7Maze(spec, seed, sourceMaze = null) {
  const size = 7;
  const rng = makeRng(`${seed}|L7`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));
  const switches = [];
  const gates = [];

  if (spec.rivalStrategy === 'beat-rival') {
    const midIdx = Math.floor(spec.path.length / 2);
    // Safe on arrival step midIdx, lethal on opposite beat!
    hazards.push({ cell: spec.path[midIdx], kind: 'rival', period: 2, phase: (midIdx + 1) % 2 });
  } else if (spec.rivalStrategy === 'lock-rival') {
    const swCell = spec.path[1];
    const gateCell = spec.path[spec.path.length - 2];
    switches.push({ cell: swCell, gateCells: [gateCell] });
    gates.push({ cell: gateCell, openOnSwitch: 0 });
    if (offCells.length) hazards.push({ cell: offCells[0], kind: 'rival', period: 2, phase: 0 });
  } else {
    // flank-around: Rival pulses off the main flanking route
    if (offCells.length) hazards.push({ cell: offCells[0], kind: 'rival', period: 2, phase: 0 });
  }

  const base = {
    level: 7,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics: { hazards, switches, gates },
    world: buildWorldPresentation(7, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel7(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const rivalStrategy = solved.finalState.passedRivalWindow
    ? 'beat-rival'
    : solved.finalState.usedSwitch
      ? 'lock-rival'
      : 'flank-around';
  return {
    level: 7,
    solved,
    features: [
      { id: 'rival-route-shape', value: shape },
      { id: 'rival-strategy', value: rivalStrategy },
    ],
    signature: `mv5:7:${shape}|${rivalStrategy}`,
  };
}

// ============================================================================
// LEVEL 8: PHASE LOCK & CURRENTS (450 x 3 beats x 2 currents = 2,700 patterns)
// ============================================================================

export const L8_PATTERNS = Object.freeze(
  RAW_7X7_PATHS.slice(0, 450).flatMap(entry => [0, 1, 2].flatMap(beat => [
    Object.freeze({ level: 8, shape: entry.shape, path: entry.path, beat, currentMode: 'ride-forward' }),
    Object.freeze({ level: 8, shape: entry.shape, path: entry.path, beat, currentMode: 'invert-current' }),
  ])),
);

export function buildLevel8Maze(spec, seed, sourceMaze = null) {
  const size = 7;
  const rng = makeRng(`${seed}|L8`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  // Choose gate index along path whose step % 3 === spec.beat
  const gateIdx = spec.beat === 0 ? 3 : spec.beat === 1 ? 4 : 5;
  const gateCell = spec.path[gateIdx];
  const gates = [{ cell: gateCell, period: 3, openPhases: [spec.beat] }];

  // Flowing corridor current on path[2] -> path[3]
  const curCell = spec.path[2];
  const forwardDir = dirBetween(size, spec.path[2], spec.path[3]);
  const currents = [];
  const switches = [];

  if (spec.currentMode === 'ride-forward') {
    currents.push({ cell: curCell, dir: forwardDir });
  } else {
    // Current flows upstream against path[2]->path[3]; Inverter Switch on path[1] flips it!
    currents.push({ cell: curCell, dir: OPP[forwardDir] });
    switches.push({ cell: spec.path[1], kind: 'invert-current', gateCells: [curCell] });
  }

  const base = {
    level: 8,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics: { hazards, switches, gates, currents },
    world: buildWorldPresentation(8, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel8(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const beat = solved.finalState.crossedTideBeat ?? 0;
  const currentMode = solved.finalState.invertedCurrent ? 'invert-current' : 'ride-forward';
  return {
    level: 8,
    solved,
    features: [
      { id: 'coupled-shape', value: shape },
      { id: 'phase-beat', value: `beat-${beat}` },
      { id: 'current-strategy', value: currentMode },
    ],
    signature: `mv5:8:${shape}|${beat}|${currentMode}`,
  };
}

// ============================================================================
// LEVEL 9: POLARITY PRISM (700 x 3 = 2,100 distinct verified patterns)
// ============================================================================

export const L9_PATTERNS = Object.freeze(
  RAW_7X7_PATHS.slice(0, 700).flatMap(entry => [
    Object.freeze({ level: 9, shape: entry.shape, path: entry.path, polarityPlan: 'single-flip' }),
    Object.freeze({ level: 9, shape: entry.shape, path: entry.path, polarityPlan: 'double-flip' }),
    Object.freeze({ level: 9, shape: entry.shape, path: entry.path, polarityPlan: 'stay-blue' }),
  ]),
);

export function buildLevel9Maze(spec, seed, sourceMaze = null) {
  const size = 7;
  const rng = makeRng(`${seed}|L9`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));
  const prisms = [];
  const polarityBarriers = [];

  if (spec.polarityPlan === 'single-flip') {
    prisms.push({ cell: spec.path[1] });
    polarityBarriers.push({ cell: spec.path[spec.path.length - 2], blocksPolarity: 0 });
  } else if (spec.polarityPlan === 'double-flip') {
    prisms.push({ cell: spec.path[1] }, { cell: spec.path[4] });
    polarityBarriers.push(
      { cell: spec.path[3], blocksPolarity: 0 },
      { cell: spec.path[spec.path.length - 2], blocksPolarity: 1 },
    );
  } else {
    // stay-blue: Amber barrier is passable while Blue; tempting decoy prism sits off-route
    polarityBarriers.push({ cell: spec.path[spec.path.length - 2], blocksPolarity: 1 });
    if (offCells.length) prisms.push({ cell: offCells[0] });
  }

  const base = {
    level: 9,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics: { hazards, prisms, polarityBarriers, switches: [], gates: [] },
    world: buildWorldPresentation(9, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel9(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const flips = solved.finalState.polarityFlips;
  const polarityPlan = flips >= 2 ? 'double-flip' : flips === 1 ? 'single-flip' : 'stay-blue';
  return {
    level: 9,
    solved,
    features: [
      { id: 'prism-route-shape', value: shape },
      { id: 'polarity-plan', value: polarityPlan },
    ],
    signature: `mv5:9:${shape}|${polarityPlan}`,
  };
}

// ============================================================================
// LEVEL 10: DUAL AGENTS (Alpha + Beta lockstep: 240 x 3 x 3 = 2,160 patterns)
// ============================================================================

function enumerateStripPaths(cap = 260) {
  const size = 7;
  const byShape = new Map();
  const starts = [0, 7, 14, 3, 10, 17, 6, 13];
  for (const start of starts) {
    if (byShape.size >= cap) break;
    const used = new Uint8Array(size * 3);
    const stack = [start];
    used[start] = 1;
    const dfs = (cell, depth) => {
      if (byShape.size >= cap) return;
      if (depth >= 6) {
        const dirs = [];
        for (let i = 1; i < stack.length; i += 1) dirs.push(dirBetween(size, stack[i - 1], stack[i]));
        const shape = dihedralDirSeq(dirs);
        if (shape && !byShape.has(shape)) {
          byShape.set(shape, { path: [...stack], dirs });
        }
      }
      if (depth === 8) return;
      for (let d = 0; d < 4; d += 1) {
        const nxt = gridNext(size, cell, d);
        if (nxt === null || nxt >= size * 3 || used[nxt]) continue;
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
  return [...byShape.entries()].map(([shape, data]) => ({ shape, path: data.path, dirs: data.dirs }));
}

const RAW_STRIP_PATHS = enumerateStripPaths(250);
const L10_COUPLINGS = Object.freeze(['parallel', 'mirror', 'inverse']);
const L10_STRATS = Object.freeze(['direct-sync', 'stall-align', 'relay-handoff']);

export const L10_PATTERNS = Object.freeze(
  RAW_STRIP_PATHS.flatMap(entry => L10_COUPLINGS.flatMap(canonicalCoupling => L10_STRATS.map(syncStrategy => (
    Object.freeze({
      level: 10,
      shape: entry.shape,
      path: entry.path,
      dirs: entry.dirs,
      canonicalCoupling,
      syncStrategy,
    })
  )))),
);

function buildPartnerTrack(alphaDirs, coupling) {
  const size = 7;
  const DX = [0, 1, 0, -1];
  const DY = [-1, 0, 1, 0];
  const pts = [[0, 0]];
  let x = 0;
  let y = 0;
  for (const d of alphaDirs) {
    const pd = coupling === 'parallel' ? d
      : coupling === 'inverse' ? OPP[d]
        : (d === 1 || d === 3) ? OPP[d] : d; // mirrorX
    x += DX[pd];
    y += DY[pd];
    pts.push([x, y]);
  }
  const minX = Math.min(...pts.map(p => p[0]));
  const minY = Math.min(...pts.map(p => p[1]));
  // Place Beta cleanly in bottom 7x3 strip (rows 4..6)
  return pts.map(([px, py]) => (py - minY + 4) * size + (px - minX));
}

export function buildLevel10Maze(spec, seed, sourceMaze = null) {
  const size = 7;
  const rng = makeRng(`${seed}|L10`);
  const cells = blankCells(size);
  const actualCoupling = spec.canonicalCoupling === 'mirror' ? 'mirrorX' : spec.canonicalCoupling;

  const alphaPath = spec.path;
  const fullBetaPath = buildPartnerTrack(spec.dirs, actualCoupling);
  const betaPath = spec.syncStrategy === 'stall-align'
    ? fullBetaPath.slice(0, fullBetaPath.length - 1)
    : fullBetaPath;

  carvePath(cells, size, alphaPath);
  carvePath(cells, size, betaPath);

  const switches = [];
  const gates = [];
  if (spec.syncStrategy === 'relay-handoff') {
    const swCell = alphaPath[1];
    const gateCell = betaPath[betaPath.length - 2];
    switches.push({ cell: swCell, gateCells: [gateCell] });
    gates.push({ cell: gateCell, openOnSwitch: 0 });
  }

  const activeCells = [...new Set([...alphaPath, ...betaPath])].sort((a, b) => a - b);

  const base = {
    level: 10,
    size,
    cells,
    activeCells,
    regions: [],
    start: alphaPath[0],
    end: alphaPath[alphaPath.length - 1],
    alternateEnd: null,
    mechanics: {
      hazards: [],
      switches,
      gates,
      partner: {
        start: betaPath[0],
        end: betaPath[betaPath.length - 1],
        coupling: actualCoupling,
      },
    },
    world: buildWorldPresentation(10, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel10(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralDirSeq(solved.dirs);
  const rawC = maze.mechanics?.partner?.coupling || 'parallel';
  const canonicalCoupling = (rawC === 'mirrorX' || rawC === 'mirrorY') ? 'mirror' : rawC;
  const syncStrategy = solved.finalState.usedSwitch
    ? 'relay-handoff'
    : solved.finalState.stallCount > 0
      ? 'stall-align'
      : 'direct-sync';
  return {
    level: 10,
    solved,
    features: [
      { id: 'joint-shape', value: shape },
      { id: 'coupling-law', value: canonicalCoupling },
      { id: 'sync-strategy', value: syncStrategy },
    ],
    signature: `mv5:10:${shape}|${canonicalCoupling}|${syncStrategy}`,
  };
}

// ============================================================================
// LEVEL 11: ADVERSARIAL SENTINEL (700 x 3 = 2,100 distinct verified patterns)
// ============================================================================

export const L11_PATTERNS = Object.freeze(
  RAW_7X7_PATHS.slice(0, 700).flatMap(entry => [
    Object.freeze({ level: 11, shape: entry.shape, path: entry.path, counterStrategy: 'tempo-rush' }),
    Object.freeze({ level: 11, shape: entry.shape, path: entry.path, counterStrategy: 'feint-bait' }),
    Object.freeze({ level: 11, shape: entry.shape, path: entry.path, counterStrategy: 'cut-off' }),
  ]),
);

export function buildLevel11Maze(spec, seed, sourceMaze = null) {
  const size = 7;
  const rng = makeRng(`${seed}|L11`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));
  const rail = offCells.slice(0, 3);
  const lockCell = spec.path[spec.path.length - 2];

  const sentinel = {
    start: rail[0] ?? spec.path[0],
    rail: rail.length >= 3 ? rail : [offCells[0] ?? 0, offCells[1] ?? 1, offCells[2] ?? 2],
    lockCell,
    triggerCells: spec.counterStrategy === 'tempo-rush'
      ? [spec.path[1]]
      : [spec.path[1], spec.path[2]],
    baitCell: spec.counterStrategy === 'feint-bait'
      ? spec.path[3]
      : (offCells[3] ?? null),
    cutSwitchCell: spec.counterStrategy === 'cut-off'
      ? spec.path[3]
      : (offCells[4] ?? null),
  };

  const base = {
    level: 11,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    mechanics: { hazards, switches: [], gates: [], sentinel },
    world: buildWorldPresentation(11, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel11(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const counterStrategy = solved.finalState.sentinelDisabled
    ? 'cut-off'
    : solved.finalState.baited
      ? 'feint-bait'
      : 'tempo-rush';
  return {
    level: 11,
    solved,
    features: [
      { id: 'counter-shape', value: shape },
      { id: 'counter-strategy', value: counterStrategy },
    ],
    signature: `mv5:11:${shape}|${counterStrategy}`,
  };
}

// ============================================================================
// LEVEL 12: PURE ISOMORPHISM (600 x 4 = 2,400 cross-mechanic patterns!)
// ============================================================================

const L12_CLASSES = Object.freeze([
  'sequential-gate',
  'cyclic-inversion',
  'coupled-synchrony',
  'reactive-counter',
]);

export const L12_PATTERNS = Object.freeze(
  RAW_7X7_PATHS.slice(0, 600).flatMap(entry => L12_CLASSES.map(symmetryClass => (
    Object.freeze({ level: 12, shape: entry.shape, path: entry.path, symmetryClass })
  ))),
);

export function buildLevel12Maze(spec, seed, sourceMaze = null) {
  const size = 7;
  const rng = makeRng(`${seed}|L12`);
  const cells = blankCells(size);
  carvePath(cells, size, spec.path);
  const { hazards, activeCells } = addScenicContext(cells, size, spec.path, rng, {
    wantBypassLoop: true,
    hazardCount: 1,
  });

  // Deliberately flip the surface physics variant relative to sourceMaze on matches!
  const prevVariant = sourceMaze?.surfaceVariant;
  const variant = Number.isInteger(prevVariant) ? (prevVariant === 0 ? 1 : 0) : (rng() < 0.5 ? 0 : 1);
  const offCells = activeCells.filter(c => !spec.path.includes(c) && !hazards.some(h => h.cell === c));
  const mechanics = { hazards, switches: [], gates: [] };

  if (spec.symmetryClass === 'sequential-gate') {
    if (variant === 0) {
      // Realization A: Cascading Switch -> Gate
      const s1 = spec.path[1];
      const g1 = spec.path[spec.path.length - 2];
      mechanics.switches.push({ cell: s1, gateCells: [g1] });
      mechanics.gates.push({ cell: g1, openOnSwitch: 0 });
    } else {
      // Realization B: Energy Well (+2) -> Drain (-2)
      mechanics.initialEnergy = 2;
      mechanics.energy = [
        { cell: spec.path[1], delta: 2 },
        { cell: spec.path[spec.path.length - 2], delta: -2 },
      ];
    }
  } else if (spec.symmetryClass === 'cyclic-inversion') {
    if (variant === 0) {
      // Realization A: Polarity Prism + Blue Barrier
      mechanics.prisms = [{ cell: spec.path[1] }];
      mechanics.polarityBarriers = [{ cell: spec.path[spec.path.length - 2], blocksPolarity: 0 }];
    } else {
      // Realization B: Inverter Switch + Opposing Corridor Current
      const fwd = dirBetween(size, spec.path[2], spec.path[3]);
      mechanics.currents = [{ cell: spec.path[2], dir: OPP[fwd] }];
      mechanics.switches.push({ cell: spec.path[1], kind: 'invert-current', gateCells: [spec.path[2]] });
    }
  } else if (spec.symmetryClass === 'coupled-synchrony') {
    if (variant === 0) {
      // Realization A: 3-Beat Tide Gate on step 3
      mechanics.gates.push({ cell: spec.path[3], period: 3, openPhases: [0] });
    } else {
      // Realization B: Pulsing Rival Window on step 3 + Forward Current on step 2
      const fwd = dirBetween(size, spec.path[2], spec.path[3]);
      mechanics.currents = [{ cell: spec.path[2], dir: fwd }];
      mechanics.hazards.push({ cell: spec.path[3], kind: 'rival', period: 2, phase: 0 }); // safe on odd step 3
    }
  } else {
    // reactive-counter: Sentinel Feint-Bait (A) vs Sentinel Cut-Off Breaker (B)
    const rail = offCells.length >= 3 ? offCells.slice(0, 3) : [offCells[0] ?? 0, offCells[1] ?? 1, offCells[2] ?? 2];
    mechanics.sentinel = {
      start: rail[0],
      rail,
      lockCell: spec.path[spec.path.length - 2],
      triggerCells: [spec.path[1], spec.path[2]],
      baitCell: variant === 0 ? spec.path[3] : (offCells[3] ?? null),
      cutSwitchCell: variant === 1 ? spec.path[3] : (offCells[4] ?? null),
    };
  }

  const base = {
    level: 12,
    size,
    cells,
    activeCells,
    regions: [],
    start: spec.path[0],
    end: spec.path[spec.path.length - 1],
    alternateEnd: null,
    surfaceVariant: variant,
    mechanics,
    world: buildWorldPresentation(12, seed, sourceMaze?.world),
  };
  return applyRandomDihedral(base, rng, true);
}

export function extractLevel12(maze) {
  const solved = solveMazeStrategy(maze);
  if (!solved) return null;
  const shape = dihedralStepShape(solved.path, maze.size);
  const st = solved.finalState;
  let symmetryClass = 'sequential-gate';
  if (maze.mechanics?.sentinel) symmetryClass = 'reactive-counter';
  else if (st.polarityFlips > 0 || st.invertedCurrent) symmetryClass = 'cyclic-inversion';
  else if (st.crossedTideBeat !== null || st.passedRivalWindow) symmetryClass = 'coupled-synchrony';
  return {
    level: 12,
    solved,
    features: [
      { id: 'constraint-symmetry', value: symmetryClass },
      { id: 'macro-skeleton', value: shape },
    ],
    signature: `mv5:12:${symmetryClass}|${shape}`,
  };
}

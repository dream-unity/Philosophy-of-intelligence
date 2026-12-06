/**
 * MazeVision v5 — Unified Area-Free 12-Level Strategic-Relational Orchestrator.
 */

import {
  MIN_LEVEL, MAX_LEVEL, LEVEL_RULES, getLevelRule, makeRng, pick,
  DIRS, transformMaze as rawTransformMaze,
  createInitialPlayState, applyPlayStep, isGoalState, solveMazeStrategy,
  L1_PATTERNS, L2_PATTERNS, L3_PATTERNS, L4_PATTERNS, L5_PATTERNS, L6_PATTERNS,
  buildLevel1Maze, buildLevel2Maze, buildLevel3Maze, buildLevel4Maze, buildLevel5Maze, buildLevel6Maze,
  extractLevel1, extractLevel2, extractLevel3, extractLevel4, extractLevel5, extractLevel6,
} from './relational-core.mjs?v=cv6';

import {
  L7_PATTERNS, L8_PATTERNS, L9_PATTERNS, L10_PATTERNS, L11_PATTERNS, L12_PATTERNS,
  buildLevel7Maze, buildLevel8Maze, buildLevel9Maze, buildLevel10Maze, buildLevel11Maze, buildLevel12Maze,
  extractLevel7, extractLevel8, extractLevel9, extractLevel10, extractLevel11, extractLevel12,
} from './relational-high.mjs?v=cv6';

export {
  MIN_LEVEL, MAX_LEVEL, LEVEL_RULES as LEVELS, getLevelRule,
  DIRS, createInitialPlayState, applyPlayStep, isGoalState, solveMazeStrategy,
};

const CATALOGS = Object.freeze({
  1: L1_PATTERNS, 2: L2_PATTERNS, 3: L3_PATTERNS, 4: L4_PATTERNS, 5: L5_PATTERNS, 6: L6_PATTERNS,
  7: L7_PATTERNS, 8: L8_PATTERNS, 9: L9_PATTERNS, 10: L10_PATTERNS, 11: L11_PATTERNS, 12: L12_PATTERNS,
});

const BUILDERS = Object.freeze({
  1: buildLevel1Maze, 2: buildLevel2Maze, 3: buildLevel3Maze, 4: buildLevel4Maze, 5: buildLevel5Maze, 6: buildLevel6Maze,
  7: buildLevel7Maze, 8: buildLevel8Maze, 9: buildLevel9Maze, 10: buildLevel10Maze, 11: buildLevel11Maze, 12: buildLevel12Maze,
});

const EXTRACTORS = Object.freeze({
  1: extractLevel1, 2: extractLevel2, 3: extractLevel3, 4: extractLevel4, 5: extractLevel5, 6: extractLevel6,
  7: extractLevel7, 8: extractLevel8, 9: extractLevel9, 10: extractLevel10, 11: extractLevel11, 12: extractLevel12,
});

function specSignature(spec) {
  const lv = spec.level;
  if (lv === 1) return `mv5:1:${spec.compass}|${spec.strategy}`;
  if (lv === 2) return `mv5:2:${spec.shape}|${spec.strategy}`;
  if (lv === 3) return `mv5:3:${spec.shape}|${spec.tideStrategy}`;
  if (lv === 4) return `mv5:4:${spec.shape}|${spec.circuitStrategy}`;
  if (lv === 5) return `mv5:5:${spec.shape}|${spec.budget}`;
  if (lv === 6) return `mv5:6:${spec.shape}|${spec.warpStrategy}`;
  if (lv === 7) return `mv5:7:${spec.shape}|${spec.rivalStrategy}`;
  if (lv === 8) return `mv5:8:${spec.shape}|${spec.beat}|${spec.currentMode}`;
  if (lv === 9) return `mv5:9:${spec.shape}|${spec.polarityPlan}`;
  if (lv === 10) return `mv5:10:${spec.shape}|${spec.canonicalCoupling}|${spec.syncStrategy}`;
  if (lv === 11) return `mv5:11:${spec.shape}|${spec.counterStrategy}`;
  return `mv5:12:${spec.symmetryClass}|${spec.shape}`;
}

function specFeatures(spec) {
  const lv = spec.level;
  if (lv === 1) return [{ id: 'upright-path', value: spec.compass }, { id: 'kid-strategy', value: spec.strategy }];
  if (lv === 2) return [{ id: 'route-shape', value: spec.shape }, { id: 'switch-strategy', value: spec.strategy }];
  if (lv === 3) return [{ id: 'route-shape', value: spec.shape }, { id: 'tide-strategy', value: spec.tideStrategy }];
  if (lv === 4) return [{ id: 'route-shape', value: spec.shape }, { id: 'circuit-strategy', value: spec.circuitStrategy }];
  if (lv === 5) return [{ id: 'route-shape', value: spec.shape }, { id: 'energy-profile', value: spec.budget }];
  if (lv === 6) return [{ id: 'warp-route-shape', value: spec.shape }, { id: 'warp-strategy', value: spec.warpStrategy }];
  if (lv === 7) return [{ id: 'rival-route-shape', value: spec.shape }, { id: 'rival-strategy', value: spec.rivalStrategy }];
  if (lv === 8) return [{ id: 'coupled-shape', value: spec.shape }, { id: 'phase-beat', value: `beat-${spec.beat}` }, { id: 'current-strategy', value: spec.currentMode }];
  if (lv === 9) return [{ id: 'prism-route-shape', value: spec.shape }, { id: 'polarity-plan', value: spec.polarityPlan }];
  if (lv === 10) return [{ id: 'joint-shape', value: spec.shape }, { id: 'coupling-law', value: spec.canonicalCoupling }, { id: 'sync-strategy', value: spec.syncStrategy }];
  if (lv === 11) return [{ id: 'counter-shape', value: spec.shape }, { id: 'counter-strategy', value: spec.counterStrategy }];
  return [{ id: 'constraint-symmetry', value: spec.symmetryClass }, { id: 'macro-skeleton', value: spec.shape }];
}

const CATALOG_MAPS = new Map();
function getCatalogMap(level) {
  if (!CATALOG_MAPS.has(level)) {
    const map = new Map();
    for (const spec of CATALOGS[level]) {
      const sig = specSignature(spec);
      if (!map.has(sig)) map.set(sig, spec);
    }
    CATALOG_MAPS.set(level, map);
  }
  return CATALOG_MAPS.get(level);
}

export function getLevelCatalogueCount(level = 1) {
  getLevelRule(level);
  return getCatalogMap(level).size;
}

export function getLevelCatalogueSample(level = 1) {
  getLevelRule(level);
  return [...getCatalogMap(level).values()].map(spec => ({
    level: spec.level,
    features: specFeatures(spec),
    signature: specSignature(spec),
  }));
}

export function patternKey(pattern) {
  if (!pattern || !Number.isInteger(pattern.level) || !Array.isArray(pattern.features)) {
    throw new TypeError('Pattern must declare a valid level and features array.');
  }
  getLevelRule(pattern.level);
  return `mv5:${pattern.level}:${pattern.features.map(f => `${f.id}=${JSON.stringify(f.value)}`).join('|')}`;
}

export function patternsMatch(first, second) {
  if (!first || !second || first.level !== second.level) return false;
  if (!Array.isArray(first.features) || !Array.isArray(second.features)) return false;
  if (first.features.length !== second.features.length) return false;
  for (let i = 0; i < first.features.length; i += 1) {
    if (first.features[i].id !== second.features[i].id) return false;
    if (JSON.stringify(first.features[i].value) !== JSON.stringify(second.features[i].value)) return false;
  }
  return true;
}

export function comparePatterns(first, second) {
  if (!first || !second || first.level !== second.level) return [];
  const diffs = [];
  const len = Math.max(first.features.length, second.features.length);
  for (let i = 0; i < len; i += 1) {
    const a = first.features[i];
    const b = second.features[i];
    if (!a || !b || a.id !== b.id || JSON.stringify(a.value) !== JSON.stringify(b.value)) {
      diffs.push({ index: i, id: a?.id || b?.id || `part-${i}`, first: a?.value, second: b?.value });
    }
  }
  return diffs;
}

export function patternDistance(first, second) {
  if (!first || !second || first.level !== second.level) return Infinity;
  return comparePatterns(first, second).length;
}

export function extractPattern(maze) {
  if (!maze || !Number.isInteger(maze.level)) throw new TypeError('Maze must declare a valid level.');
  getLevelRule(maze.level);
  const res = EXTRACTORS[maze.level](maze);
  if (!res) throw new Error(`Level ${maze.level} maze is unsolvable.`);
  return {
    level: res.level,
    features: res.features.map(f => ({ id: f.id, value: f.value })),
    signature: res.signature,
  };
}

export function transformMaze(maze, options = {}) {
  const transformed = rawTransformMaze(maze, options);
  const extracted = EXTRACTORS[transformed.level](transformed);
  if (!extracted) return transformed;
  return {
    ...transformed,
    solution: extracted.solved.path,
    partnerSolution: extracted.solved.partnerPath || null,
    pattern: {
      level: extracted.level,
      features: extracted.features,
      signature: extracted.signature,
    },
  };
}

function compassContrast(a, b) {
  const minLen = Math.min(a.length, b.length);
  let diff = Math.abs(a.length - b.length);
  for (let i = 0; i < minLen; i += 1) if (a[i] !== b[i]) diff += 1;
  return diff;
}

function buildVerifiedFromSpec(level, spec, seed, sourceMaze = null) {
  const builder = BUILDERS[level];
  const expected = { level, features: specFeatures(spec), signature: specSignature(spec) };
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const trialSeed = attempt === 0 ? seed : `${seed}|retry:${attempt}`;
    const built = builder(spec, trialSeed, sourceMaze);
    const extracted = EXTRACTORS[level](built);
    if (!extracted) continue;
    const pat = { level: extracted.level, features: extracted.features, signature: extracted.signature };
    if (patternsMatch(pat, expected)) {
      return {
        ...built,
        seed: String(seed),
        solution: extracted.solved.path,
        partnerSolution: extracted.solved.partnerPath || null,
        optimalSteps: extracted.solved.steps,
        pattern: pat,
      };
    }
  }
  const built = builder(spec, `${seed}|clean`, sourceMaze);
  const extracted = EXTRACTORS[level](built);
  if (!extracted) throw new Error(`Failed to synthesize valid Level ${level} maze.`);
  return {
    ...built,
    seed: String(seed),
    solution: extracted.solved.path,
    partnerSolution: extracted.solved.partnerPath || null,
    optimalSteps: extracted.solved.steps,
    pattern: { level: extracted.level, features: extracted.features, signature: extracted.signature },
  };
}

function findSpecForPattern(level, pattern) {
  if (!pattern || pattern.level !== level) return null;
  const map = getCatalogMap(level);
  if (pattern.signature && map.has(pattern.signature)) return map.get(pattern.signature);
  for (const spec of CATALOGS[level]) {
    const candidate = { level, features: specFeatures(spec), signature: specSignature(spec) };
    if (patternsMatch(candidate, pattern)) return spec;
  }
  return null;
}

export function createPatternMaze({
  level = 1,
  seed = 'mazevision',
  sourceMaze = null,
  matchPattern = null,
  avoidPattern = null,
  nearMiss = false,
  differenceIndex = null,
  excludedPatternKeys = null,
} = {}) {
  getLevelRule(level);
  const rng = makeRng(`${seed}|select:L${level}`);
  const catalog = CATALOGS[level];
  const excluded = excludedPatternKeys instanceof Set
    ? excludedPatternKeys
    : Array.isArray(excludedPatternKeys)
      ? new Set(excludedPatternKeys)
      : new Set();

  if (matchPattern) {
    if (matchPattern.level !== level) throw new Error('Match pattern level does not match requested level.');
    if (sourceMaze && !patternsMatch(extractPattern(sourceMaze), matchPattern)) {
      throw new Error('Supplied sourceMaze does not match matchPattern.');
    }
    const spec = findSpecForPattern(level, matchPattern);
    if (!spec) throw new Error('No matching source pattern found in level catalog.');
    let maze = buildVerifiedFromSpec(level, spec, seed, sourceMaze);
    if (level >= 2 && sourceMaze && maze.start === sourceMaze.start && maze.end === sourceMaze.end
        && JSON.stringify(maze.cells) === JSON.stringify(sourceMaze.cells)) {
      const variants = [
        { turns: 1, reflect: false },
        { turns: 2, reflect: false },
        { turns: 3, reflect: false },
        { turns: 0, reflect: true },
        { turns: 1, reflect: true },
        { turns: 2, reflect: true },
        { turns: 3, reflect: true },
      ];
      const offset = Math.floor(rng() * variants.length);
      for (let i = 0; i < variants.length; i += 1) {
        const candidate = transformMaze(maze, variants[(offset + i) % variants.length]);
        if ((candidate.start !== sourceMaze.start || candidate.end !== sourceMaze.end
            || JSON.stringify(candidate.cells) !== JSON.stringify(sourceMaze.cells))
            && patternsMatch(extractPattern(candidate), matchPattern)) {
          maze = candidate;
          break;
        }
      }
    }
    if (!patternsMatch(extractPattern(maze), matchPattern)) {
      throw new Error('Constructed match maze failed zero-trust pattern verification.');
    }
    return {
      ...maze,
      generation: { method: 'match', intendedMatch: true, actualDifferences: [] },
    };
  }

  if (avoidPattern) {
    const avoidKey = patternKey(avoidPattern);
    const avoidFeatures = avoidPattern.features || [];
    const targetDiffIdx = Number.isInteger(differenceIndex) ? differenceIndex % avoidFeatures.length : null;
    const isFresh = spec => {
      const k = patternKey({ level, features: specFeatures(spec), signature: specSignature(spec) });
      return k !== avoidKey && !excluded.has(k);
    };

    let chosenSpec = null;
    if (level === 1) {
      const avoidCompass = avoidFeatures[0]?.value || '';
      const avoidStrat = avoidFeatures[1]?.value || '';
      const highContrast = [];
      for (let probe = 0; probe < 120; probe += 1) {
        const cand = catalog[Math.floor(rng() * catalog.length)];
        if (!isFresh(cand)) continue;
        const cDist = compassContrast(avoidCompass, cand.compass);
        if (targetDiffIdx === 1 && cand.strategy !== avoidStrat && cDist >= 2) {
          chosenSpec = cand;
          break;
        }
        if (cDist >= 3) highContrast.push(cand);
      }
      if (!chosenSpec && highContrast.length) chosenSpec = pick(highContrast, rng);
    } else if (nearMiss && targetDiffIdx !== null) {
      const matches = [];
      for (let i = 0; i < catalog.length; i += 1) {
        const cand = catalog[i];
        const cf = specFeatures(cand);
        let diffs = 0;
        let diffAt = -1;
        for (let j = 0; j < cf.length; j += 1) {
          if (JSON.stringify(cf[j].value) !== JSON.stringify(avoidFeatures[j]?.value)) {
            diffs += 1;
            diffAt = j;
          }
        }
        if (diffs === 1 && diffAt === targetDiffIdx && isFresh(cand)) {
          matches.push(cand);
          if (matches.length >= 24) break;
        }
      }
      if (matches.length) chosenSpec = pick(matches, rng);
    }

    if (!chosenSpec) {
      for (let probe = 0; probe < 200; probe += 1) {
        const cand = catalog[Math.floor(rng() * catalog.length)];
        if (isFresh(cand)) { chosenSpec = cand; break; }
      }
    }
    if (!chosenSpec) {
      chosenSpec = catalog.find(spec => patternKey({ level, features: specFeatures(spec), signature: specSignature(spec) }) !== avoidKey) || catalog[0];
    }

    const maze = buildVerifiedFromSpec(level, chosenSpec, seed, sourceMaze);
    const extracted = extractPattern(maze);
    if (patternsMatch(extracted, avoidPattern)) {
      throw new Error('Avoided pattern collided during generation.');
    }
    return {
      ...maze,
      generation: {
        method: nearMiss ? 'near-miss' : 'fresh-nonmatch',
        intendedMatch: false,
        actualDifferences: comparePatterns(avoidPattern, extracted).map(d => d.id),
      },
    };
  }

  let chosenSpec = null;
  for (let probe = 0; probe < 250; probe += 1) {
    const cand = catalog[Math.floor(rng() * catalog.length)];
    const k = patternKey({ level, features: specFeatures(cand), signature: specSignature(cand) });
    if (!excluded.has(k)) { chosenSpec = cand; break; }
  }
  if (!chosenSpec) chosenSpec = pick(catalog, rng);
  const maze = buildVerifiedFromSpec(level, chosenSpec, seed, sourceMaze);
  return {
    ...maze,
    generation: { method: 'fresh', intendedMatch: false, actualDifferences: [] },
  };
}

const STRATEGY_LABELS = Object.freeze({
  'star-shortcut': 'Star Shortcut (safe path around the Ember)',
  'switch-unlock': 'Color Switch (opens the glowing gate)',
  switch: 'Switch Circuit wins (faster than open bypass)',
  bypass: 'Open Bypass wins (faster than taking the switch)',
  'even-gate': 'Even-beat Tide Gate',
  'odd-gate': 'Odd-beat Tide Gate',
  'bypass-tide': 'Bypass around the Tide Gate',
  'chain-unlock': 'Causal Chain Unlock (S1 → G1 → S2 → G2)',
  'short-circuit': 'Single Short-Circuit (direct Switch → Goal Gate)',
  'bypass-circuit': 'Circuit Bypass (open corridor beats decoy switches)',
  'portal-shortcut': 'Warp Portal Shortcut beats walking',
  'walk-beats-portal': 'Walking beats the trap Portal',
  'beat-rival': 'Beat the Rival Pulse on its open window',
  'flank-around': 'Flank around the Rival Pulse',
  'lock-rival': 'Lock-Out Switch opens shielded bypass',
  'ride-forward': 'Ride the Corridor Current forward',
  'invert-current': 'Hit the Inverter Switch to reverse the Current',
  'single-flip': 'Single Polarity Flip (Blue → Amber)',
  'double-flip': 'Double Polarity Flip (Blue → Amber → Blue)',
  'stay-blue': 'Stay Blue (skip the tempting Prism)',
  parallel: 'Parallel lockstep (same direction)',
  mirror: 'Mirror lockstep (flipped across axis)',
  inverse: 'Inverse lockstep (opposite directions)',
  'relay-handoff': 'Relay Handoff (Alpha unlocks Beta’s gate)',
  'stall-align': 'Wall-Stall Alignment (Beta holds on a wall)',
  'direct-sync': 'Direct Synchronized Arrival',
  'tempo-rush': 'Tempo-Rush (beat the Sentinel to the bridge)',
  'feint-bait': 'Feint & Bait (reset the Sentinel via sensor)',
  'cut-off': 'Cut-Off Breaker (disable the Sentinel rail)',
  'sequential-gate': 'Sequential Prerequisite (Switch/Gate or Well/Drain)',
  'cyclic-inversion': 'Global Inversion (Polarity Prism or Current Flip)',
  'coupled-synchrony': 'Space-Time Synchrony (3-Beat Lock or Rival-Current)',
  'reactive-counter': 'Reactive Counter-Play (Sentinel Feint or Cut-Off)',
});

function formatCompassArrows(word) {
  const map = { N: '↑', E: '→', S: '↓', W: '←' };
  return [...String(word || '')].map(c => map[c] || c).join(' ');
}

function formatTurnTokens(shape) {
  if (!shape) return 'straight';
  return String(shape)
    .replace(/>>/g, ' ⟶ [Warp] ⟶ ')
    .replace(/F/g, '↑')
    .replace(/L/g, '↰')
    .replace(/R/g, '↱')
    .replace(/B/g, '↺');
}

export function describePattern(pattern) {
  if (!pattern || !Array.isArray(pattern.features)) return [];
  return pattern.features.map(f => {
    if (f.id === 'upright-path') return `Upright steps: ${formatCompassArrows(f.value)}`;
    if (f.id === 'energy-profile') return `Energy sequence: ${f.value}`;
    if (f.id === 'phase-beat') return `3-Beat Gate Lock: ${String(f.value).replace('beat-', 'Beat ')}`;
    if (STRATEGY_LABELS[f.value]) return STRATEGY_LABELS[f.value];
    return `Turn signature: ${formatTurnTokens(f.value)}`;
  });
}

export function inspectMaze(maze) {
  const solved = solveMazeStrategy(maze);
  const pattern = extractPattern(maze);
  return {
    level: maze.level,
    size: maze.size,
    optimalSteps: solved ? solved.steps : 0,
    solution: solved ? solved.path : [],
    partnerSolution: solved?.partnerPath || null,
    pattern,
    descriptions: describePattern(pattern),
    mechanicsSummary: {
      hazards: (maze.mechanics?.hazards || []).length,
      switches: (maze.mechanics?.switches || []).length,
      gates: (maze.mechanics?.gates || []).length,
      energy: (maze.mechanics?.energy || []).length,
      portals: (maze.mechanics?.portals || []).length,
      currents: (maze.mechanics?.currents || []).length,
      prisms: (maze.mechanics?.prisms || []).length,
      hasPartner: Boolean(maze.mechanics?.partner),
      hasSentinel: Boolean(maze.mechanics?.sentinel),
    },
  };
}

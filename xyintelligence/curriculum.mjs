/**
 * Progressive 10-Tier Relational Reasoning & Strategic Planning Curriculum.
 *
 * Scales cognitive load systematically across ten distinct tiers — advancing
 * simultaneously in relational depth, channel breadth, temporal memory distance,
 * contingent planning horizon, uncertainty, strategic flexibility, and 3D
 * manifold dynamics. Every tier is paired with clean abstract harmonic loci
 * and rich simultaneous procedural animations.
 */

export const LOCUS_IDENTITIES = Object.freeze([
  Object.freeze({
    id: 0,
    numeral: 'I',
    name: 'Aurum',
    shortName: 'I · Aurum',
    key: 'A',
    color: '#b48234',
    accent: '#d9a44a',
    glow: '#e8b962',
    darkColor: '#e4b86a',
    ink: '#54390f',
    motif: '◈',
  }),
  Object.freeze({
    id: 1,
    numeral: 'II',
    name: 'Indigo',
    shortName: 'II · Indigo',
    key: 'F',
    color: '#5b63b8',
    accent: '#7a82d8',
    glow: '#929af0',
    darkColor: '#98a0f2',
    ink: '#23275e',
    motif: '⬡',
  }),
  Object.freeze({
    id: 2,
    numeral: 'III',
    name: 'Viridian',
    shortName: 'III · Viridian',
    key: 'J',
    color: '#2e856e',
    accent: '#44a88e',
    glow: '#5ec9ad',
    darkColor: '#66d1b5',
    ink: '#104034',
    motif: '△',
  }),
  Object.freeze({
    id: 3,
    numeral: 'IV',
    name: 'Cerulean',
    shortName: 'IV · Cerulean',
    key: 'L',
    color: '#2c7ea8',
    accent: '#45a1cf',
    glow: '#63beeb',
    darkColor: '#6ec7f2',
    ink: '#103c54',
    motif: '◎',
  }),
]);

export const LOCUS_NAMES = Object.freeze(LOCUS_IDENTITIES.map(l => l.shortName));
export const LOCUS_SHORT_NAMES = Object.freeze(LOCUS_IDENTITIES.map(l => l.name));

/**
 * Ten finely graduated progression tiers.
 * Each step raises structural complexity monotonically across relational,
 * temporal, strategic, and spatial-manifold dimensions.
 */
export const TIERS = Object.freeze([
  Object.freeze({
    id: 1,
    roman: 'I',
    name: 'Currents',
    subtitle: 'Foundational coupled currents inside a gentle morphing lattice.',
    complexityIndex: 1,
    n: 1,
    level: 1,
    horizon: 2,
    seconds: 15,
    trials: 24,
    dimensions: Object.freeze({
      temporalMemory: 1,
      relationalBreadth: 1,
      relationalDepth: 1,
      planningHorizon: 2,
      strategicFlexibility: 1,
      uncertaintyManagement: 1,
    }),
    manifold: Object.freeze({
      morphSpeed: 24,
      rotationSpeed: 22,
      rotationChaos: 35,
      coupling: 0,
      satelliteCount: 4,
    }),
    overlapping: false,
    allowStabilize: false,
  }),
  Object.freeze({
    id: 2,
    roman: 'II',
    name: 'Counterflows',
    subtitle: 'Competing streams and mid-trial polarity reversals across paired loci.',
    complexityIndex: 2,
    n: 1,
    level: 2,
    horizon: 2,
    seconds: 14,
    trials: 28,
    dimensions: Object.freeze({
      temporalMemory: 1,
      relationalBreadth: 2,
      relationalDepth: 2,
      planningHorizon: 2,
      strategicFlexibility: 1,
      uncertaintyManagement: 1,
    }),
    manifold: Object.freeze({
      morphSpeed: 32,
      rotationSpeed: 30,
      rotationChaos: 45,
      coupling: 0.12,
      satelliteCount: 5,
    }),
    overlapping: false,
    allowStabilize: false,
  }),
  Object.freeze({
    id: 3,
    roman: 'III',
    name: 'Thresholds',
    subtitle: 'Conditional gates, inhibitors, switches, and Anchor stabilization.',
    complexityIndex: 3,
    n: 1,
    level: 3,
    horizon: 2,
    seconds: 13,
    trials: 32,
    dimensions: Object.freeze({
      temporalMemory: 1,
      relationalBreadth: 2,
      relationalDepth: 3,
      planningHorizon: 2,
      strategicFlexibility: 2,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 40,
      rotationSpeed: 38,
      rotationChaos: 55,
      coupling: 0.25,
      satelliteCount: 6,
    }),
    overlapping: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 4,
    roman: 'IV',
    name: 'Migrations',
    subtitle: 'Two-back returning echoes with mid-trial authority migration and morphing gates.',
    complexityIndex: 4,
    n: 2,
    level: 3,
    horizon: 2,
    seconds: 12.5,
    trials: 35,
    dimensions: Object.freeze({
      temporalMemory: 2,
      relationalBreadth: 3,
      relationalDepth: 3,
      planningHorizon: 2,
      strategicFlexibility: 2,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 48,
      rotationSpeed: 46,
      rotationChaos: 62,
      coupling: 0.38,
      satelliteCount: 6,
    }),
    overlapping: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 5,
    roman: 'V',
    name: 'Polarities',
    subtitle: 'Three-step contingent planning under shifting gates and overlapping targets.',
    complexityIndex: 5,
    n: 2,
    level: 3,
    horizon: 3,
    seconds: 12,
    trials: 36,
    dimensions: Object.freeze({
      temporalMemory: 2,
      relationalBreadth: 3,
      relationalDepth: 3,
      planningHorizon: 3,
      strategicFlexibility: 3,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 56,
      rotationSpeed: 54,
      rotationChaos: 70,
      coupling: 0.5,
      satelliteCount: 6,
    }),
    overlapping: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 6,
    roman: 'VI',
    name: 'Cascades',
    subtitle: 'Self-limiting feedback loops across six dense simultaneous channels.',
    complexityIndex: 6,
    n: 2,
    level: 4,
    horizon: 3,
    seconds: 11.5,
    trials: 40,
    dimensions: Object.freeze({
      temporalMemory: 2,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 3,
      strategicFlexibility: 2,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 64,
      rotationSpeed: 62,
      rotationChaos: 76,
      coupling: 0.65,
      satelliteCount: 6,
    }),
    overlapping: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 7,
    roman: 'VII',
    name: 'Hierarchies',
    subtitle: 'Higher-order meta-rules inverting controllers across a three-back stream.',
    complexityIndex: 7,
    n: 3,
    level: 4,
    horizon: 3,
    seconds: 11,
    trials: 42,
    dimensions: Object.freeze({
      temporalMemory: 3,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 3,
      strategicFlexibility: 3,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 72,
      rotationSpeed: 70,
      rotationChaos: 82,
      coupling: 0.78,
      satelliteCount: 6,
    }),
    overlapping: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 8,
    roman: 'VIII',
    name: 'Bifurcations',
    subtitle: 'Four-step minimax contingency planning under dual-constraint uncertainty.',
    complexityIndex: 8,
    n: 3,
    level: 4,
    horizon: 4,
    seconds: 10.5,
    trials: 45,
    dimensions: Object.freeze({
      temporalMemory: 3,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 4,
      strategicFlexibility: 3,
      uncertaintyManagement: 3,
    }),
    manifold: Object.freeze({
      morphSpeed: 80,
      rotationSpeed: 80,
      rotationChaos: 88,
      coupling: 0.9,
      satelliteCount: 6,
    }),
    overlapping: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 9,
    roman: 'IX',
    name: 'Manifolds',
    subtitle: 'Four-back returning echoes coupled with high-tempo 3D topological drift.',
    complexityIndex: 9,
    n: 4,
    level: 4,
    horizon: 4,
    seconds: 10,
    trials: 48,
    dimensions: Object.freeze({
      temporalMemory: 4,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 4,
      strategicFlexibility: 3,
      uncertaintyManagement: 3,
    }),
    manifold: Object.freeze({
      morphSpeed: 90,
      rotationSpeed: 92,
      rotationChaos: 94,
      coupling: 1.0,
      satelliteCount: 6,
    }),
    overlapping: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 10,
    roman: 'X',
    name: 'Synthesis',
    subtitle: 'Five-back relational synthesis, nested meta-rules, and full manifold coupling.',
    complexityIndex: 10,
    n: 5,
    level: 4,
    horizon: 4,
    seconds: 9.5,
    trials: 52,
    dimensions: Object.freeze({
      temporalMemory: 5,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 4,
      strategicFlexibility: 3,
      uncertaintyManagement: 3,
    }),
    manifold: Object.freeze({
      morphSpeed: 100,
      rotationSpeed: 106,
      rotationChaos: 100,
      coupling: 1.0,
      satelliteCount: 6,
    }),
    overlapping: true,
    allowStabilize: true,
  }),
]);

export const DEFAULT_TIER_ID = 3;

export function getTier(id = DEFAULT_TIER_ID) {
  const num = Number(id);
  const clamped = Number.isFinite(num) ? Math.max(1, Math.min(TIERS.length, Math.round(num))) : DEFAULT_TIER_ID;
  return TIERS[clamped - 1];
}

export function tierToSettings(tierId, base = {}) {
  const tier = getTier(tierId);
  return {
    ...base,
    n: tier.n,
    level: tier.level,
    horizon: tier.horizon,
    seconds: tier.seconds,
    trials: tier.trials,
  };
}

export function tierToDimensions(tierId) {
  const tier = getTier(tierId);
  return { ...tier.dimensions };
}

export function tierToManifoldPrefs(tierId, base = {}) {
  const tier = getTier(tierId);
  return {
    morphSpeed: tier.manifold.morphSpeed,
    rotationSpeed: tier.manifold.rotationSpeed,
    rotationChaos: tier.manifold.rotationChaos,
    morphFx: base.morphFx || 'full',
  };
}

/**
 * Evaluates whether a completed session qualifies for stepping up or down
 * on the 10-tier progression ladder.
 */
export function evaluateTierProgression(currentTierId, summary) {
  const current = getTier(currentTierId);
  if (!summary || (summary.scored ?? 0) < 4) {
    return {
      direction: 'stay',
      currentTier: current,
      nextTier: current,
      reason: 'Complete more scored pulses to calibrate tier progression.',
    };
  }
  const accuracy = summary.accuracy ?? 0;
  const metRate = summary.goalCycles > 0 ? summary.goalsMet / summary.goalCycles : 1;
  if (accuracy >= 80 && metRate >= 0.65 && current.id < TIERS.length) {
    const next = getTier(current.id + 1);
    return {
      direction: 'up',
      currentTier: current,
      nextTier: next,
      reason: `Strong relational & strategic control (${accuracy}% accuracy). Ready for Tier ${next.roman} · ${next.name}.`,
    };
  }
  if (accuracy < 45 && current.id > 1) {
    const prev = getTier(current.id - 1);
    return {
      direction: 'down',
      currentTier: current,
      nextTier: prev,
      reason: `Stabilize core relational flow at Tier ${prev.roman} · ${prev.name} before climbing back.`,
    };
  }
  return {
    direction: 'stay',
    currentTier: current,
    nextTier: current,
    reason: `Consolidate mastery at Tier ${current.roman} · ${current.name} (reach 80%+ to advance).`,
  };
}

/**
 * Monotonic scalar complexity score for automated verification & telemetry.
 */
export function tierComplexityScore(tier) {
  const d = tier.dimensions;
  return (
    d.temporalMemory * 18
    + d.relationalBreadth * 12
    + d.relationalDepth * 16
    + d.planningHorizon * 14
    + d.strategicFlexibility * 10
    + d.uncertaintyManagement * 10
    + Math.round(tier.manifold.coupling * 15)
    + (tier.overlapping ? 6 : 0)
  );
}

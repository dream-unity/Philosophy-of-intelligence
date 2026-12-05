/**
 * Progressive 10-Tier Relational Reasoning, Planning & Strategic Thinking Curriculum.
 *
 * Every single tier — from Tier 1 through Tier 10 — engages ALL THREE cognitive
 * pillars simultaneously at all times:
 *   1. Relational Reasoning: evolving conditional gates, inhibitors, switches,
 *      control migrations, polarity morphs, feedback loops, and higher-order meta-rules.
 *   2. Planning: continuous overlapping binding commitments where the approaching
 *      obligation is already visible while solving the current one.
 *   3. Strategic Thinking: ongoing reserve constraints ("deliver while preserving")
 *      plus the full action vocabulary (locus redirection, deliberate Hold, and
 *      Anchor echo-stabilization with cooldown).
 *
 * Complexity scales strictly monotonically from accessible entry mastery (Tier 1)
 * through extreme multi-layer synthesis (Tier 10).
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
 * Every tier activates relational rules, overlapping planning commitments,
 * ongoing reserve constraints, and Anchor strategic trade-offs simultaneously.
 */
export const TIERS = Object.freeze([
  Object.freeze({
    id: 1,
    roman: 'I',
    name: 'Foundations',
    subtitle: 'Unhurried beginner level with Live Coach: one clear conditional rule, reserve safety, Anchor, and next-turn preview.',
    complexityIndex: 1,
    n: 1,
    level: 3,
    horizon: 2,
    seconds: 24,
    trials: 16,
    beginnerCoach: true,
    dimensions: Object.freeze({
      temporalMemory: 1,
      relationalBreadth: 1,
      relationalDepth: 3,
      planningHorizon: 2,
      strategicFlexibility: 1,
      uncertaintyManagement: 1,
    }),
    manifold: Object.freeze({
      morphSpeed: 8,
      rotationSpeed: 6,
      rotationChaos: 8,
      coupling: 0.08,
      operatorWorlds: 2,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 2,
    roman: 'II',
    name: 'Counterflows',
    subtitle: 'Competing conditional streams, inhibitors, and dual-step strategic trade-offs under overlapping reserves.',
    complexityIndex: 2,
    n: 1,
    level: 3,
    horizon: 2,
    seconds: 20,
    trials: 20,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 1,
      relationalBreadth: 2,
      relationalDepth: 3,
      planningHorizon: 2,
      strategicFlexibility: 2,
      uncertaintyManagement: 1,
    }),
    manifold: Object.freeze({
      morphSpeed: 16,
      rotationSpeed: 12,
      rotationChaos: 18,
      coupling: 0.18,
      operatorWorlds: 3,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 3,
    roman: 'III',
    name: 'Thresholds',
    subtitle: 'Full conditional gates, inhibitors, switches, and mid-trial authority migrations under uncertainty.',
    complexityIndex: 3,
    n: 1,
    level: 3,
    horizon: 2,
    seconds: 17,
    trials: 24,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 1,
      relationalBreadth: 3,
      relationalDepth: 3,
      planningHorizon: 2,
      strategicFlexibility: 2,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 24,
      rotationSpeed: 18,
      rotationChaos: 28,
      coupling: 0.30,
      operatorWorlds: 3,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 4,
    roman: 'IV',
    name: 'Migrations',
    subtitle: 'Two-back returning echoes with mid-trial authority handoffs and morphing gate-inhibitor polarities.',
    complexityIndex: 4,
    n: 2,
    level: 3,
    horizon: 2,
    seconds: 15,
    trials: 28,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 2,
      relationalBreadth: 3,
      relationalDepth: 3,
      planningHorizon: 2,
      strategicFlexibility: 2,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 32,
      rotationSpeed: 24,
      rotationChaos: 38,
      coupling: 0.42,
      operatorWorlds: 4,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 5,
    roman: 'V',
    name: 'Polarities',
    subtitle: 'Three-step contingent planning under shifting gates, polarity inversions, and overlapping targets.',
    complexityIndex: 5,
    n: 2,
    level: 3,
    horizon: 3,
    seconds: 13.5,
    trials: 32,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 2,
      relationalBreadth: 3,
      relationalDepth: 3,
      planningHorizon: 3,
      strategicFlexibility: 3,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 40,
      rotationSpeed: 32,
      rotationChaos: 48,
      coupling: 0.54,
      operatorWorlds: 4,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 6,
    roman: 'VI',
    name: 'Cascades',
    subtitle: 'Self-limiting feedback loops and higher-order meta-rules across dense coupled channels.',
    complexityIndex: 6,
    n: 2,
    level: 4,
    horizon: 3,
    seconds: 12.5,
    trials: 36,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 2,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 3,
      strategicFlexibility: 2,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 48,
      rotationSpeed: 38,
      rotationChaos: 56,
      coupling: 0.66,
      operatorWorlds: 4,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 7,
    roman: 'VII',
    name: 'Hierarchies',
    subtitle: 'Higher-order meta-rules inverting controllers across a three-back relational stream.',
    complexityIndex: 7,
    n: 3,
    level: 4,
    horizon: 3,
    seconds: 11.5,
    trials: 40,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 3,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 3,
      strategicFlexibility: 3,
      uncertaintyManagement: 2,
    }),
    manifold: Object.freeze({
      morphSpeed: 54,
      rotationSpeed: 44,
      rotationChaos: 62,
      coupling: 0.78,
      operatorWorlds: 4,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 8,
    roman: 'VIII',
    name: 'Bifurcations',
    subtitle: 'Four-step minimax contingency planning under dual-constraint uncertainty and nested rules.',
    complexityIndex: 8,
    n: 3,
    level: 4,
    horizon: 4,
    seconds: 11,
    trials: 44,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 3,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 4,
      strategicFlexibility: 3,
      uncertaintyManagement: 3,
    }),
    manifold: Object.freeze({
      morphSpeed: 60,
      rotationSpeed: 50,
      rotationChaos: 68,
      coupling: 0.88,
      operatorWorlds: 5,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 9,
    roman: 'IX',
    name: 'Manifolds',
    subtitle: 'Four-back returning echoes coupled with continuous 3D topological drift and meta-inversions.',
    complexityIndex: 9,
    n: 4,
    level: 4,
    horizon: 4,
    seconds: 10,
    trials: 48,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 4,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 4,
      strategicFlexibility: 3,
      uncertaintyManagement: 3,
    }),
    manifold: Object.freeze({
      morphSpeed: 68,
      rotationSpeed: 56,
      rotationChaos: 74,
      coupling: 0.95,
      operatorWorlds: 5,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
  Object.freeze({
    id: 10,
    roman: 'X',
    name: 'Synthesis',
    subtitle: 'Five-back relational synthesis, nested higher-order rules, four-step contingency, and full manifold coupling.',
    complexityIndex: 10,
    n: 5,
    level: 4,
    horizon: 4,
    seconds: 9.5,
    trials: 52,
    beginnerCoach: false,
    dimensions: Object.freeze({
      temporalMemory: 5,
      relationalBreadth: 4,
      relationalDepth: 4,
      planningHorizon: 4,
      strategicFlexibility: 3,
      uncertaintyManagement: 3,
    }),
    manifold: Object.freeze({
      morphSpeed: 76,
      rotationSpeed: 64,
      rotationChaos: 80,
      coupling: 1.0,
      operatorWorlds: 6,
    }),
    overlapping: true,
    constraints: true,
    allowStabilize: true,
  }),
]);

export const DEFAULT_TIER_ID = 1;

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
      reason: 'Complete more scored turns to calibrate tier progression.',
    };
  }
  const accuracy = summary.accuracy ?? 0;
  const totalCycles = summary.goalCycles ?? summary.goals ?? 0;
  const metRate = totalCycles > 0 ? (summary.goalsMet ?? 0) / totalCycles : 1;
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
    + Math.round(tier.manifold.coupling * 20)
    + (tier.manifold.operatorWorlds || 2) * 3
    + (tier.overlapping ? 6 : 0)
    + (tier.constraints ? 6 : 0)
  );
}

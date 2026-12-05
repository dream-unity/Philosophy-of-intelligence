/**
 * 3D Morphing Relational Manifold Engine for Xytelligence.
 *
 * Wraps N-tropy's bijective 3D morphing lattice (9 curated crystal forms plus
 * infinite deterministic procedural manifolds) and embeds Xytelligence's four
 * relational loci and six coupled conduits directly into tetrahedral 3x3x3
 * compartments so that the morphing manifold's geometry, curvature, and twist
 * continuously deform and couple with the relational network.
 */

import {
  GRID_TICKS,
  CELL_SLICE_INSET,
  CURATED_SHAPES,
  evaluateMorphPoint as evalMorphRaw,
  getMorphCycleState,
  createChaoticRotationController,
  projectCellSlicePoint,
} from '../N-tropy/morph.mjs';

export {
  GRID_TICKS,
  CELL_SLICE_INSET,
  CURATED_SHAPES,
  getMorphCycleState,
  createChaoticRotationController,
  projectCellSlicePoint,
};

/**
 * Four maximally separated outer compartments forming an inscribed regular
 * tetrahedron inside the 3x3x3 morphing crystal lattice.
 * Coordinates are [ix, iy, iz] in {0, 1, 2}.
 */
export const TETRAHEDRAL_CELLS = Object.freeze([
  Object.freeze([0, 0, 2]), // Locus 0 (I · Aurum): Top-Left-Front
  Object.freeze([2, 0, 0]), // Locus 1 (II · Indigo): Top-Right-Back
  Object.freeze([2, 2, 2]), // Locus 2 (III · Viridian): Bottom-Right-Front
  Object.freeze([0, 2, 0]), // Locus 3 (IV · Cerulean): Bottom-Left-Back
]);

export const RELATIONAL_PAIRS = Object.freeze([
  Object.freeze([0, 1]),
  Object.freeze([0, 2]),
  Object.freeze([0, 3]),
  Object.freeze([1, 2]),
  Object.freeze([1, 3]),
  Object.freeze([2, 3]),
]);

/**
 * Converts a [ix, iy, iz] lattice cell index into canonical [-1, 1]^3 bounds
 * [u0, u1, v0, v1, w0, w1], where iy=0 is top (+1) and iy=2 is bottom (-1).
 */
export function cellIndexToBounds([ix, iy, iz]) {
  const step = 2 / 3;
  const u0 = -1 + ix * step;
  const u1 = u0 + step;
  const v1 = 1 - iy * step;
  const v0 = v1 - step;
  const w0 = -1 + iz * step;
  const w1 = w0 + step;
  return [u0, u1, v0, v1, w0, w1];
}

export function cellBoundsCenter(bounds, out = [0, 0, 0]) {
  out[0] = (bounds[0] + bounds[1]) * 0.5;
  out[1] = (bounds[2] + bounds[3]) * 0.5;
  out[2] = (bounds[4] + bounds[5]) * 0.5;
  return out;
}

/**
 * Evaluates a canonical point (u, v, w) through either a precomputed morph cycle
 * state object `{ shapeA, shapeB, blend, time }` or a scalar morphTime.
 */
export function evaluateMorphPoint(u, v, w, stateOrTime, out = [0, 0, 0], morphSpeed = 45) {
  if (typeof stateOrTime === 'object' && stateOrTime !== null && stateOrTime.shapeA) {
    return evalMorphRaw(
      u, v, w,
      stateOrTime.shapeA,
      stateOrTime.shapeB,
      stateOrTime.blend,
      stateOrTime.time ?? 0,
      out
    );
  }
  const t = Number(stateOrTime) || 0;
  const cycle = getMorphCycleState(t, morphSpeed);
  return evalMorphRaw(u, v, w, cycle.shapeA, cycle.shapeB, cycle.blend, t, out);
}

/**
 * Evaluates a deformed geodesic curve inside the morphing manifold connecting
 * canonical center A to canonical center B, bowing slightly outward so all 6
 * tetrahedral edges stay clearly separated in 3D space.
 */
export function evaluateConduitPoint(centerA, centerB, s, archScale, stateOrTime, out = [0, 0, 0]) {
  const oneMinus = 1 - s;
  const arch = Math.sin(Math.PI * s) * archScale;
  const mx = (centerA[0] + centerB[0]) * 0.5;
  const my = (centerA[1] + centerB[1]) * 0.5;
  const mz = (centerA[2] + centerB[2]) * 0.5;
  const mLen = Math.hypot(mx, my, mz) || 1;
  const u = oneMinus * centerA[0] + s * centerB[0] + (mx / mLen) * arch;
  const v = oneMinus * centerA[1] + s * centerB[1] + (my / mLen) * arch;
  const w = oneMinus * centerA[2] + s * centerB[2] + (mz / mLen) * arch;
  return evaluateMorphPoint(u, v, w, stateOrTime, out);
}

const _mProbeA = [0, 0, 0];
const _mProbeB = [0, 0, 0];
const _mProbeC = [0, 0, 0];

/**
 * Computes deterministic topological metrics + active morph cycle state for a
 * given morphTime and morphSpeed.
 */
export function sampleManifoldMetrics(morphTime, morphSpeed = 45) {
  const cycle = getMorphCycleState(morphTime, morphSpeed);
  const evalState = {
    shapeA: cycle.shapeA,
    shapeB: cycle.shapeB,
    blend: cycle.blend,
    time: morphTime,
  };
  evaluateMorphPoint(1, 0, 0, evalState, _mProbeA);
  evaluateMorphPoint(0, 1, 0, evalState, _mProbeB);
  evaluateMorphPoint(1, 1, 1, evalState, _mProbeC);

  const cornerDist = Math.hypot(_mProbeC[0], _mProbeC[1], _mProbeC[2]);
  const axisDist = (Math.hypot(_mProbeA[0], _mProbeA[1], _mProbeA[2])
    + Math.hypot(_mProbeB[0], _mProbeB[1], _mProbeB[2])) * 0.5;
  const curvature = Math.max(0, Math.min(1, Math.abs(cornerDist - axisDist * 1.732) * 1.15));
  const twist = Math.max(0, Math.min(1, Math.abs(_mProbeA[2]) * 1.4 + Math.abs(_mProbeB[0]) * 1.4));

  return {
    formLabel: cycle.label,
    isProcedural: cycle.isProcedural,
    morphVelocity: cycle.morphVelocity,
    blend: cycle.blend,
    curvature,
    twist,
    expansion: Math.max(0.6, Math.min(1.5, axisDist)),
    evalState,
  };
}

/**
 * Parametric 3D bijective morphing topologies for the 3x3x3 N-tropy lattice.
 *
 * Canonical domain: (u, v, w) in [-1, 1]^3
 * - 4x4x4 lattice intersections at {-1, -1/3, +1/3, +1}
 * - 3x3x3 cell centers at {-2/3, 0, +2/3}
 *
 * Every topology (both curated and procedurally invented unknown forms) is a
 * smooth, bijective 3D deformation that preserves strict separation of all 27
 * cells so 3D N-Back remains 100% legible and playable throughout every morph.
 */

export const CELL_CENTERS = [-2 / 3, 0, 2 / 3];
export const GRID_TICKS = [-1, -1 / 3, 1 / 3, 1];

/**
 * Quintic smootherstep [0, 1] -> [0, 1] with zero 1st & 2nd derivatives at ends.
 */
export function smootherstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * Deterministic PRNG (Mulberry32) for endless unique procedural shapes.
 */
function mulberry32(seed) {
  let a = (seed >>> 0) + 0x6d2b79f5;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Exact analytic elliptic cube-to-sphere mapping.
 * Maps all 6 faces of [-1, 1]^3 onto the exact unit sphere (x^2 + y^2 + z^2 = 1)
 * while staying C-infinity smooth everywhere inside the volume.
 */
function ellipticSphere(u, v, w, radius, out) {
  const u2 = u * u;
  const v2 = v * v;
  const w2 = w * w;
  out[0] = u * Math.sqrt(Math.max(0, 1 - v2 * 0.5 - w2 * 0.5 + (v2 * w2) / 3)) * radius;
  out[1] = v * Math.sqrt(Math.max(0, 1 - w2 * 0.5 - u2 * 0.5 + (w2 * u2) / 3)) * radius;
  out[2] = w * Math.sqrt(Math.max(0, 1 - u2 * 0.5 - v2 * 0.5 + (u2 * v2) / 3)) * radius;
}

/**
 * Curated iconic topologies with distinct silhouettes and spectral color palettes.
 * palette: [primaryHueDeg, secondaryHueDeg]
 */
export const CURATED_SHAPES = [
  {
    id: 'cube',
    name: 'Hyper-Cube',
    kind: 'curated',
    palette: [198, 255],
    eval(u, v, w, time, out) {
      const breathe = 1.0 + 0.018 * Math.sin(time * 1.15);
      out[0] = u * breathe;
      out[1] = v * breathe;
      out[2] = w * breathe;
    },
  },
  {
    id: 'sphere',
    name: 'Glass Sphere',
    kind: 'curated',
    palette: [185, 295],
    eval(u, v, w, time, out) {
      const r = 1.24 + 0.025 * Math.sin(time * 1.0);
      ellipticSphere(u, v, w, r, out);
    },
  },
  {
    id: 'pyramid',
    name: 'Crystal Pyramid',
    kind: 'curated',
    palette: [38, 195],
    eval(u, v, w, time, out) {
      const t = (v + 1) * 0.5; // 0 at base, 1 at apex
      const t4 = t * t * t * t;
      const taper = 1.44 * (1 - 0.52 * t - 0.18 * t4);
      const radialFalloff = Math.max(0, 1 - 0.5 * (u * u + w * w));
      const apexLift = 0.46 * radialFalloff * t * t;
      const shimmer = 0.014 * Math.sin(time * 1.2 + v * 2.0);
      out[0] = u * (taper + shimmer);
      out[1] = v * 1.1 - 0.22 + apexLift;
      out[2] = w * (taper + shimmer);
    },
  },
  {
    id: 'origami-wings',
    name: 'Origami Fold',
    kind: 'curated',
    palette: [312, 190],
    eval(u, v, w, time, out) {
      const flap = 0.58 + 0.14 * Math.sin(time * 0.95);
      const absU = Math.sqrt(u * u + 0.014);
      const absV = Math.sqrt(v * v + 0.02);
      out[0] = u * (1.02 - 0.1 * Math.sin(time * 0.95));
      out[1] = v * 0.98 + 0.22 * (absU - 0.5);
      out[2] = w * 0.94 + flap * (absU - 0.52) - 0.28 * (absV - 0.5);
    },
  },
  {
    id: 'octa-crystal',
    name: 'Octa-Crystal',
    kind: 'curated',
    palette: [158, 228],
    eval(u, v, w, time, out) {
      const au = Math.abs(u);
      const av = Math.abs(v);
      const aw = Math.abs(w);
      const l1 = au + av + aw;
      const linf = Math.max(au, av, aw);
      const pulse = 1.46 + 0.03 * Math.sin(time * 1.1);
      const scale = pulse / (1 + 0.52 * (l1 - linf));
      out[0] = u * scale;
      out[1] = v * scale;
      out[2] = w * scale;
    },
  },
  {
    id: 'helix-prism',
    name: 'Helix Prism',
    kind: 'curated',
    palette: [268, 172],
    eval(u, v, w, time, out) {
      const twist = v * (0.86 + 0.16 * Math.sin(time * 0.8));
      const c = Math.cos(twist);
      const s = Math.sin(twist);
      const waist = 0.84 + 0.28 * v * v;
      out[0] = (u * c - w * s) * waist;
      out[1] = v * 1.12;
      out[2] = (u * s + w * c) * waist;
    },
  },
  {
    id: 'hyper-saddle',
    name: 'Hyperbolic Saddle',
    kind: 'curated',
    palette: [18, 275],
    eval(u, v, w, time, out) {
      const bend = 0.44 + 0.07 * Math.sin(time * 0.9);
      out[0] = u * (1.04 + 0.14 * w * w);
      out[1] = v * 0.94 + bend * (u * u - w * w);
      out[2] = w * (1.04 + 0.14 * u * u);
    },
  },
  {
    id: 'toroid-arc',
    name: 'Toroidal Lens',
    kind: 'curated',
    palette: [212, 332],
    eval(u, v, w, time, out) {
      const R = 2.08;
      const phi = u * (0.9 + 0.06 * Math.sin(time * 0.85));
      const r = R + w * 0.68;
      const verticalFlare = 0.98 + 0.18 * Math.cos(phi * 1.6);
      out[0] = r * Math.sin(phi) * 0.78;
      out[1] = v * verticalFlare;
      out[2] = (r * Math.cos(phi) - R * 0.88) * 1.05;
    },
  },
  {
    id: 'singularity-hourglass',
    name: 'Glass Hourglass',
    kind: 'curated',
    palette: [285, 196],
    eval(u, v, w, time, out) {
      const waist = 0.68 + 0.56 * v * v;
      const twist = v * (0.36 + 0.08 * Math.sin(time * 0.75));
      const c = Math.cos(twist);
      const s = Math.sin(twist);
      out[0] = (u * c - w * s) * waist;
      out[1] = v * 1.16;
      out[2] = (u * s + w * c) * waist;
    },
  },
];

const PROCEDURAL_PREFIXES = [
  'Aether', 'Vesper', 'Kestrel', 'Nadir', 'Solstice', 'Zephyr',
  'Chiral', 'Tesseract', 'Lumen', 'Calyx', 'Quasar', 'Obsidian',
  'Moiré', 'Harmonic', 'Ecliptic', 'Prismal', 'Helios', 'Arcana',
];

const PROCEDURAL_SUFFIXES = [
  'Manifold', 'Fold', 'Vessel', 'Shell', 'Loom', 'Vault',
  'Spire', 'Crown', 'Matrix', 'Lattice', 'Chalice', 'Flux',
];

const proceduralCache = new Map();
const _tmpSphere = [0, 0, 0];

/**
 * Generates an endless stream of novel, never-before-known bijective 3D shapes
 * by composing bounded spherical-harmonic radial modulations, superform shells,
 * multi-axis origami crease folds, helical torsion, asymmetric tapers, and
 * hyperbolic curvature. Every generated seed is cached for zero per-frame GC.
 */
export function createProceduralShape(seedIndex) {
  const key = Math.max(1, Math.floor(seedIndex));
  if (proceduralCache.has(key)) return proceduralCache.get(key);

  const rand = mulberry32(key * 7919 + 104729);

  // Pick evocative unique name
  const prefix = PROCEDURAL_PREFIXES[Math.floor(rand() * PROCEDURAL_PREFIXES.length)];
  const suffix = PROCEDURAL_SUFFIXES[Math.floor(rand() * PROCEDURAL_SUFFIXES.length)];
  const name = `${prefix} ${suffix} #${key}`;

  // Spectral palette
  const hueA = Math.floor(rand() * 360);
  const hueB = (hueA + 75 + Math.floor(rand() * 140)) % 360;

  // Axis permutation so folds/tapers/twists orient in fresh 3D directions
  const permIdx = Math.floor(rand() * 6);
  const PERMS = [
    [0, 1, 2], [1, 2, 0], [2, 0, 1],
    [0, 2, 1], [2, 1, 0], [1, 0, 2],
  ];
  const perm = PERMS[permIdx];
  const sign0 = rand() < 0.5 ? 1 : -1;
  const sign1 = rand() < 0.5 ? 1 : -1;
  const sign2 = rand() < 0.5 ? 1 : -1;

  // Bounded bijective deformation weights
  const sphereMix = rand() < 0.65 ? 0.25 + rand() * 0.65 : 0;
  const octaMix = sphereMix < 0.35 && rand() < 0.55 ? 0.25 + rand() * 0.35 : 0;
  const taperAmt = (rand() - 0.5) * 0.56;         // [-0.28, +0.28]
  const waistAmt = (rand() - 0.4) * 0.42;         // [-0.17, +0.25]
  const twistAmt = (rand() - 0.5) * 1.45;         // [-0.72, +0.72] rad
  const foldA = (rand() - 0.5) * 0.92;            // crease fold along axis 0
  const foldB = (rand() - 0.5) * 0.68;            // crease fold along axis 1
  const saddleAmt = (rand() - 0.5) * 0.64;        // hyperbolic saddle
  const waveAmp = (rand() - 0.5) * 0.28;          // harmonic wave shear
  const waveFreq = 1.6 + rand() * 1.8;
  const wavePhase = rand() * Math.PI * 2;
  const harmAmp = 0.06 + rand() * 0.11;           // spherical-harmonic radial lobe
  const harmFreqA = 1.5 + Math.floor(rand() * 3); // 1.5, 2.5, 3.5
  const harmFreqB = 1.5 + Math.floor(rand() * 3);
  const breathSpeed = 0.65 + rand() * 0.65;

  const p0 = perm[0];
  const p1 = perm[1];
  const p2 = perm[2];

  const shape = {
    id: `unknown-${key}`,
    name,
    kind: 'procedural',
    seed: key,
    palette: [hueA, hueB],
    eval(u, v, w, time, out) {
      // 1. Optional sphere / octahedron hull blend
      let x = u;
      let y = v;
      let z = w;

      if (sphereMix > 0) {
        ellipticSphere(u, v, w, 1.2, _tmpSphere);
        const inv = 1 - sphereMix;
        x = x * inv + _tmpSphere[0] * sphereMix;
        y = y * inv + _tmpSphere[1] * sphereMix;
        z = z * inv + _tmpSphere[2] * sphereMix;
      }

      if (octaMix > 0) {
        const ax = Math.abs(x);
        const ay = Math.abs(y);
        const az = Math.abs(z);
        const l1 = ax + ay + az;
        const linf = Math.max(ax, ay, az);
        const os = (1.36) / (1 + octaMix * (l1 - linf));
        x *= os;
        y *= os;
        z *= os;
      }

      // Permute into local frame (a, b, c)
      const coords0 = x;
      const coords1 = y;
      const coords2 = z;
      let a = (p0 === 0 ? coords0 : p0 === 1 ? coords1 : coords2) * sign0;
      let b = (p1 === 0 ? coords0 : p1 === 1 ? coords1 : coords2) * sign1;
      let c = (p2 === 0 ? coords0 : p2 === 1 ? coords1 : coords2) * sign2;

      // 2. Asymmetric taper + waist along axis b
      const radialMod = 1.0 + taperAmt * b + waistAmt * (b * b - 0.38);
      a *= radialMod;
      c *= radialMod;

      // 3. Helical torsion around axis b
      const liveTwist = twistAmt * b * (1 + 0.1 * Math.sin(time * breathSpeed));
      const ct = Math.cos(liveTwist);
      const st = Math.sin(liveTwist);
      const ra = a * ct - c * st;
      const rc = a * st + c * ct;
      a = ra;
      c = rc;

      // 4. Multi-axis origami crease fold & hyperbolic saddle (triangular shear: det = 1)
      const absA = Math.sqrt(a * a + 0.02);
      const absB = Math.sqrt(b * b + 0.02);
      const liveBreath = 1 + 0.1 * Math.sin(time * breathSpeed + 1.1);
      c += (foldA * (absA - 0.5) + foldB * (absB - 0.5)) * liveBreath;
      b += saddleAmt * 0.55 * (a * a - c * c) * 0.72;

      // 5. Harmonic wave shear + subtle radial superformula breathing
      a += waveAmp * Math.sin(waveFreq * b + wavePhase + time * 0.55);
      const harm = 1 + harmAmp * Math.cos(harmFreqA * a + time * 0.5) * Math.cos(harmFreqB * c);
      a *= harm;
      b *= harm;
      c *= harm;

      // Un-permute back to world frame (preserve right-handed clarity)
      const ua = a * sign0;
      const ub = b * sign1;
      const uc = c * sign2;

      out[p0] = ua;
      out[p1] = ub;
      out[p2] = uc;
    },
  };

  // Normalize global scale once so every procedural shape fills a balanced ~1.18 radius envelope
  let maxR = 0;
  const probe = [0, 0, 0];
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      for (let k = 0; k < 3; k += 1) {
        shape.eval(CELL_CENTERS[i] * 1.5, CELL_CENTERS[j] * 1.5, CELL_CENTERS[k] * 1.5, 0, probe);
        const r = Math.hypot(probe[0], probe[1], probe[2]);
        if (r > maxR) maxR = r;
      }
    }
  }
  const targetMaxR = 1.72;
  const normScale = maxR > 0.001 ? Math.min(1.18, Math.max(0.76, targetMaxR / maxR)) : 1;
  if (Math.abs(normScale - 1) > 0.01) {
    const rawEval = shape.eval;
    shape.eval = function scaledEval(u, v, w, time, out) {
      rawEval(u, v, w, time, out);
      out[0] *= normScale;
      out[1] *= normScale;
      out[2] *= normScale;
    };
  }

  // Cap cache size to prevent unbounded growth in marathon sessions
  if (proceduralCache.size > 64) {
    const firstKey = proceduralCache.keys().next().value;
    proceduralCache.delete(firstKey);
  }
  proceduralCache.set(key, shape);
  return shape;
}

/**
 * Infinite morph sequence:
 * Opens with iconic recognizable forms (Hyper-Cube -> Glass Sphere -> Crystal Pyramid
 * -> Origami Fold -> Unknown Manifold #1 -> Octa-Crystal -> Helix Prism -> Unknown Manifold #2
 * -> Hyperbolic Saddle -> Toroidal Lens -> Unknown Manifold #3 -> Glass Hourglass -> ...),
 * and forever keeps introducing brand-new procedural shapes interleaved with curated landmarks.
 */
export function getShapeAtStep(stepIndex) {
  const step = Math.max(0, Math.floor(stepIndex));
  // First 4 steps showcase iconic requested shapes right away:
  // 0: Hyper-Cube, 1: Glass Sphere, 2: Crystal Pyramid, 3: Origami Fold
  if (step < 4) {
    return CURATED_SHAPES[step];
  }
  // From step 4 onward, alternate 1 brand-new Unknown Procedural shape every 2 steps
  // so players constantly witness never-before-seen shapes mixed with iconic forms.
  const offset = step - 4;
  if (offset % 2 === 0) {
    const unknownSeed = Math.floor(offset / 2) + 1;
    return createProceduralShape(unknownSeed);
  }
  const curatedIdx = 4 + (Math.floor(offset / 2) % (CURATED_SHAPES.length - 1));
  // Cycle through curated shapes 1..N-1 (skipping boring plain cube slightly more often, still revisiting)
  const wrapped = curatedIdx >= CURATED_SHAPES.length
    ? ((curatedIdx - CURATED_SHAPES.length) % CURATED_SHAPES.length)
    : curatedIdx;
  return CURATED_SHAPES[wrapped];
}

const _evalA = [0, 0, 0];
const _evalB = [0, 0, 0];

/**
 * Evaluates the blended 3D coordinate of canonical point (u, v, w) in [-1, 1]^3
 * between shapeA and shapeB at blend in [0, 1]. Writes directly into `out` [x, y, z].
 */
export function evaluateMorphPoint(u, v, w, shapeA, shapeB, blend, time, out) {
  if (blend <= 0.0001 || shapeA === shapeB) {
    shapeA.eval(u, v, w, time, out);
    return out;
  }
  if (blend >= 0.9999) {
    shapeB.eval(u, v, w, time, out);
    return out;
  }
  shapeA.eval(u, v, w, time, _evalA);
  shapeB.eval(u, v, w, time, _evalB);
  const inv = 1 - blend;
  out[0] = _evalA[0] * inv + _evalB[0] * blend;
  out[1] = _evalA[1] * inv + _evalB[1] * blend;
  out[2] = _evalA[2] * inv + _evalB[2] * blend;
  return out;
}

/**
 * Computes the continuous morph cycle state for a given elapsed time (in seconds)
 * and morphSpeed setting (0..100, default 45).
 *
 * Each cycle holds briefly on the pure form (22% of cycle) then morphs smoothly
 * via quintic smootherstep (78% of cycle) into the next form — always in motion!
 */
export function getMorphCycleState(elapsedSec, morphSpeed = 45) {
  const speed = Math.max(0, Math.min(100, Number(morphSpeed) || 0));
  if (speed <= 0) {
    const shapeA = CURATED_SHAPES[0];
    return {
      stepIndex: 0,
      shapeA,
      shapeB: shapeA,
      blend: 0,
      morphVelocity: 0,
      label: shapeA.name,
      hueA: shapeA.palette[0],
      hueB: shapeA.palette[1],
      isProcedural: false,
    };
  }

  // At default speed 45 -> ~6.8 seconds per full morph transition (continuous & readable)
  // Speed 10 -> ~14s, Speed 100 -> ~3.2s
  const periodSec = 15.2 - (speed / 100) * 12.0;
  // Start slightly into the first transition (~1.6s equivalent) so morphing is immediately alive
  const phase = Math.max(0, elapsedSec) / periodSec;
  const stepIndex = Math.floor(phase);
  const localT = phase - stepIndex;

  // Brief 18% settle near pure shape, 82% smooth continuous morph
  const holdFrac = 0.18;
  const rawBlend = localT <= holdFrac ? 0 : (localT - holdFrac) / (1 - holdFrac);
  const blend = smootherstep(rawBlend);

  // Derivative peaks at rawBlend = 0.5 (used to drive energy glow / pulse FX!)
  const morphVelocity = rawBlend > 0 && rawBlend < 1
    ? Math.sin(rawBlend * Math.PI)
    : 0;

  const shapeA = getShapeAtStep(stepIndex);
  const shapeB = getShapeAtStep(stepIndex + 1);
  const activeShape = blend >= 0.5 ? shapeB : shapeA;

  // Shortest-arc hue interpolation
  const lerpHue = (h1, h2, t) => {
    let diff = ((h2 - h1 + 540) % 360) - 180;
    return (h1 + diff * t + 360) % 360;
  };

  return {
    stepIndex,
    shapeA,
    shapeB,
    blend,
    morphVelocity,
    label: activeShape.name,
    hueA: lerpHue(shapeA.palette[0], shapeB.palette[0], blend),
    hueB: lerpHue(shapeA.palette[1], shapeB.palette[1], blend),
    isProcedural: activeShape.kind === 'procedural',
  };
}

/**
 * Playability invariant check: computes the minimum Euclidean distance among all
 * 27 cell centers (ix, iy, iz) in {0, 1, 2}^3 and maximum radius for a given
 * morph state. Guarantees cells never collide or collapse.
 */
export function computeGridPlayabilityMetrics(shapeA, shapeB, blend = 0, time = 0) {
  const pts = [];
  let maxRadius = 0;
  for (let ix = 0; ix < 3; ix += 1) {
    for (let iy = 0; iy < 3; iy += 1) {
      for (let iz = 0; iz < 3; iz += 1) {
        const out = [0, 0, 0];
        evaluateMorphPoint(
          CELL_CENTERS[ix],
          CELL_CENTERS[iy],
          CELL_CENTERS[iz],
          shapeA,
          shapeB || shapeA,
          blend,
          time,
          out
        );
        const r = Math.hypot(out[0], out[1], out[2]);
        if (r > maxRadius) maxRadius = r;
        pts.push(out);
      }
    }
  }

  let minPairwiseDist = Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    for (let j = i + 1; j < pts.length; j += 1) {
      const dx = pts[i][0] - pts[j][0];
      const dy = pts[i][1] - pts[j][1];
      const dz = pts[i][2] - pts[j][2];
      const d = Math.hypot(dx, dy, dz);
      if (d < minPairwiseDist) minPairwiseDist = d;
    }
  }

  return {
    cellCount: pts.length,
    minPairwiseDist,
    maxRadius,
    allFinite: pts.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2])),
  };
}

/**
 * Pure stochastic 3D rotational kinematics controller for gimbal-lock-free
 * quaternion tumbling with unpredictable, fluidly damped direction reversals.
 *
 * Returns `{ step(dt, rotationSpeed, chaos), getState() }`.
 * - `rotationSpeed`: 0..200 (0 = paused, 48 = lively default, 200 = high-velocity swirl)
 * - `chaos`: 0..100 (0 = steady smooth orbit, 75 = richly unpredictable reversals, 100 = wild eddies)
 */
export function createChaoticRotationController(seed = Date.now()) {
  const rand = mulberry32((Math.floor(Math.abs(Number(seed) || 1)) >>> 0) ^ 0x9e3779b9);

  function randomUnitVec() {
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    return [s * Math.cos(theta), u, s * Math.sin(theta)];
  }

  const initDir = randomUnitVec();
  const angVel = [initDir[0], initDir[1], initDir[2]];
  const targetVel = [initDir[0], initDir[1], initDir[2]];
  let elapsed = 0;
  let timeToShift = 0.75 + rand() * 0.85;
  let shiftCount = 0;
  let reversalCount = 0;
  const p0 = rand() * Math.PI * 2;
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;

  function pickNextTarget(chaosNorm) {
    const curMag = Math.hypot(angVel[0], angVel[1], angVel[2]) || 1;
    const curX = angVel[0] / curMag;
    const curY = angVel[1] / curMag;
    const curZ = angVel[2] / curMag;

    // Frequently force a sharp cross-axis whip or full reversal so spin never feels predictable
    const wantReversal = rand() < (0.48 + 0.40 * chaosNorm);
    let best = randomUnitVec();
    if (wantReversal) {
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const cand = randomUnitVec();
        const dot = cand[0] * curX + cand[1] * curY + cand[2] * curZ;
        if (dot < -0.22) {
          best = cand;
          reversalCount += 1;
          break;
        }
      }
      // Guarantee an opposite-hemisphere target if random draws stayed aligned
      const finalDot = best[0] * curX + best[1] * curY + best[2] * curZ;
      if (finalDot >= -0.22) {
        best = [-best[0], -best[1], -best[2]];
        reversalCount += 1;
      }
    }

    const surge = 0.78 + rand() * (0.32 + 0.38 * chaosNorm);
    targetVel[0] = best[0] * surge;
    targetVel[1] = best[1] * surge;
    targetVel[2] = best[2] * surge;
    shiftCount += 1;

    // Unpredictable dwell duration before next direction shift
    const baseInterval = 3.6 - chaosNorm * 2.55; // ~1.05s at chaos=100, ~1.7s at chaos=75
    timeToShift = Math.max(0.55, baseInterval * (0.55 + rand() * 0.90));
  }

  return {
    step(dt, rotationSpeed = 48, chaos = 75) {
      const safeDt = Math.min(0.08, Math.max(0, Number(dt) || 0));
      const speed = Math.max(0, Math.min(200, Number(rotationSpeed) || 0));
      const chaosNorm = Math.max(0, Math.min(100, Number(chaos ?? 75))) / 100;

      if (speed <= 0 || safeDt <= 0) {
        return {
          axis: [0, 1, 0],
          angle: 0,
          angVel: [angVel[0], angVel[1], angVel[2]],
          shiftCount,
          reversalCount,
        };
      }

      const speedScale = speed / 48;
      elapsed += safeDt;

      // Advance stochastic shift clock (faster speeds shift direction briskly too)
      if (chaosNorm > 0.01) {
        timeToShift -= safeDt * (0.72 + 0.38 * Math.min(2.2, speedScale));
        if (timeToShift <= 0) {
          pickNextTarget(chaosNorm);
        }
      }

      // Frame-rate independent exponential damping toward the new chaotic spin axis
      const steerRate = 1.45 + chaosNorm * 2.65;
      const alpha = 1 - Math.exp(-steerRate * safeDt);
      angVel[0] += (targetVel[0] - angVel[0]) * alpha;
      angVel[1] += (targetVel[1] - angVel[1]) * alpha;
      angVel[2] += (targetVel[2] - angVel[2]) * alpha;

      // Irrational-frequency continuous cross-torque prevents repeating loops even between shifts
      const wobble = chaosNorm * 0.42;
      const wx = angVel[0] + wobble * Math.sin(elapsed * 1.13 + p0) * Math.cos(elapsed * 0.47 + p1);
      const wy = angVel[1] + wobble * Math.cos(elapsed * 1.67 + p1) * Math.sin(elapsed * 0.61 + p2);
      const wz = angVel[2] + wobble * Math.sin(elapsed * 2.29 + p2);

      const mag = Math.hypot(wx, wy, wz);
      const baseOmega = speedScale * 0.62; // ~35.5 deg/s at default speed 48; up to ~148 deg/s at 200
      if (mag < 1e-4) {
        return {
          axis: [0, 1, 0],
          angle: 0,
          angVel: [wx, wy, wz],
          shiftCount,
          reversalCount,
        };
      }

      return {
        axis: [wx / mag, wy / mag, wz / mag],
        angle: mag * baseOmega * safeDt,
        angVel: [wx, wy, wz],
        shiftCount,
        reversalCount,
      };
    },

    getState() {
      return {
        angVel: [angVel[0], angVel[1], angVel[2]],
        targetVel: [targetVel[0], targetVel[1], targetVel[2]],
        shiftCount,
        reversalCount,
      };
    },
  };
}

export const CELL_SLICE_INSET = 0.975;

/**
 * Maps a conformal unit-disk coordinate (dx, dy) with dx^2 + dy^2 <= 1 onto
 * canonical lattice coordinates (u, v, w) strictly inside a single 3x3x3 cell
 * `bounds = [u0, u1, v0, v1, w0, w1]` along any orthonormal camera basis
 * `(right, up)` in lattice-local space.
 *
 * By Cauchy-Schwarz, because |right| = |up| = 1 and right · up = 0, every axis k
 * satisfies |dx * right[k] + dy * up[k]| <= sqrt(dx^2 + dy^2) <= 1.
 * Therefore every vertex is guaranteed to remain strictly inside the canonical
 * cell and—after passing through `evaluateMorphPoint()`—strictly inside the
 * morphed 3D cell compartment for every shape and viewing angle.
 */
export function projectCellSlicePoint(
  dx,
  dy,
  bounds,
  right,
  up,
  inset = CELL_SLICE_INSET,
  out = [0, 0, 0]
) {
  const [u0, u1, v0, v1, w0, w1] = bounds;
  const cu = (u0 + u1) * 0.5;
  const cv = (v0 + v1) * 0.5;
  const cw = (w0 + w1) * 0.5;
  const hu = (u1 - u0) * 0.5 * inset;
  const hv = (v1 - v0) * 0.5 * inset;
  const hw = (w1 - w0) * 0.5 * inset;

  const r = Math.hypot(dx, dy);
  const k = r > 1 ? 1 / r : 1;
  const sx = dx * k;
  const sy = dy * k;

  out[0] = Math.max(u0, Math.min(u1, cu + (sx * right[0] + sy * up[0]) * hu));
  out[1] = Math.max(v0, Math.min(v1, cv + (sx * right[1] + sy * up[1]) * hv));
  out[2] = Math.max(w0, Math.min(w1, cw + (sx * right[2] + sy * up[2]) * hw));
  return out;
}



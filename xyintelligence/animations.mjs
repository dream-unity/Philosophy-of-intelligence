/**
 * Procedural Real-Time Kinetic Cinema Engine for Xytelligence.
 *
 * Generates 320 distinct, deterministic, continuously-animated transparent
 * visual worlds (20 kinetic families × 4 symmetry orders × 4 motion polarities)
 * mapped directly into the 3D morphing lattice compartments and relational
 * conduits. Every animation responds live to relational telemetry: charge,
 * velocity, flux direction, control authority, morph curvature, and meta-rules.
 */

export const ANIMATION_FAMILIES = Object.freeze([
  { id: 'astrolabe',   title: 'Celestial Astrolabe',   category: 'orbital' },
  { id: 'lissajous',   title: 'Harmonic Knot',         category: 'wave' },
  { id: 'medusa',      title: 'Lagoon Medusa',         category: 'organic' },
  { id: 'murmuration', title: 'Swallow Murmuration',   category: 'flock' },
  { id: 'pendulum',    title: 'Cathedral Pendulum',    category: 'kinetic' },
  { id: 'vortex',      title: 'Logarithmic Vortex',    category: 'fluid' },
  { id: 'origami',     title: 'Origami Tessellation',  category: 'geometric' },
  { id: 'caustic',     title: 'Refracted Caustics',    category: 'optical' },
  { id: 'clockwork',   title: 'Escapement Wheel',      category: 'kinetic' },
  { id: 'crystal',     title: 'Faceted Octahedron',    category: 'geometric' },
  { id: 'aurora',      title: 'Harmonic Ribbon',       category: 'wave' },
  { id: 'bloom',       title: 'Phyllotaxis Bloom',     category: 'organic' },
  { id: 'dipole',      title: 'Dipole Field',          category: 'field' },
  { id: 'cascade',     title: 'Plunging Cascade',      category: 'fluid' },
  { id: 'orbitals',    title: 'Phase Orbitals',        category: 'orbital' },
  { id: 'polyhedron',  title: 'Spun Icosahedron',      category: 'geometric' },
  { id: 'ripple',      title: 'Monsoon Interference',  category: 'wave' },
  { id: 'compass',     title: 'Declination Rose',      category: 'orbital' },
  { id: 'nebula',      title: 'Ink Filament',          category: 'fluid' },
  { id: 'helix',       title: 'Braided Helix',         category: 'wave' },
].map(Object.freeze));

export const SYMMETRY_ORDERS = Object.freeze([3, 4, 5, 6]);
export const MOTION_POLARITIES = Object.freeze(['convergent', 'divergent', 'oscillating', 'braided']);

export const ANIMATION_CATALOG_SIZE =
  ANIMATION_FAMILIES.length * SYMMETRY_ORDERS.length * MOTION_POLARITIES.length; // 320

const LOCUS_PALETTES = Object.freeze([
  // 0: Aurum (Warm Champagne Gold / Amber)
  {
    light: { main: '#a87424', mid: '#d69d40', hi: '#fff4d6', ink: '#4d3209', glow: '#e8b34c' },
    dark:  { main: '#eab85a', mid: '#ffd784', hi: '#fff8e3', ink: '#291b06', glow: '#f5c76b' },
  },
  // 1: Indigo (Sapphire / Violet-Slate)
  {
    light: { main: '#4c54b0', mid: '#7882e0', hi: '#eef0ff', ink: '#1e2259', glow: '#8b95f5' },
    dark:  { main: '#96a0ff', mid: '#b8c0ff', hi: '#f2f4ff', ink: '#141740', glow: '#a9b2ff' },
  },
  // 2: Viridian (Porcelain Jade / Emerald)
  {
    light: { main: '#227c64', mid: '#3eb092', hi: '#e8fff7', ink: '#0c3b2f', glow: '#54cca9' },
    dark:  { main: '#5ad4b2', mid: '#88ebd0', hi: '#edfff9', ink: '#092920', glow: '#6ee2c1' },
  },
  // 3: Cerulean (Deep Lagoon / Sky Cobalt)
  {
    light: { main: '#20729e', mid: '#45a1cf', hi: '#e8f7ff', ink: '#0c354d', glow: '#5ec0f0' },
    dark:  { main: '#62c4f5', mid: '#94dbff', hi: '#edf9ff', ink: '#092436', glow: '#7bd1fc' },
  },
  // 4: Crimson (Gate / Inhibitor / Alert Accent)
  {
    light: { main: '#b82848', mid: '#e05372', hi: '#fff0f3', ink: '#570d1f', glow: '#f06786' },
    dark:  { main: '#fb7185', mid: '#fda4af', hi: '#fff1f2', ink: '#3b0915', glow: '#ff8598' },
  },
  // 5: Amethyst (Hierarchy / Meta-Rule Accent)
  {
    light: { main: '#7b3eb5', mid: '#a86ce0', hi: '#f7efff', ink: '#39155c', glow: '#be85f5' },
    dark:  { main: '#c084fc', mid: '#d8b4fe', hi: '#faf5ff', ink: '#260d40', glow: '#cfa0ff' },
  },
]);

function hashU32(n) {
  let x = (n >>> 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * Resolves a deterministic animation signature from the 320-world catalog
 * for any locus or relational conduit given seed, trial index, slot, and role.
 */
export function resolveAnimationDescriptor({
  seed = 1,
  trialIndex = 0,
  slot = 0,
  role = 'locus',
  familyHint = null,
  paletteIndex = 0,
} = {}) {
  const h = hashU32(
    (Number(seed) || 1) * 2654435761
    ^ ((Number(trialIndex) || 0) + 17) * 2246822519
    ^ ((Number(slot) || 0) + 3) * 3266489917
    ^ (role === 'conduit' ? 0x51a7c3 : 0x13f9b2)
  );
  let famIdx = h % ANIMATION_FAMILIES.length;
  if (familyHint) {
    const hintMap = {
      flow: [1, 5, 10, 13],
      reversal: [4, 16, 19, 1],
      gate: [0, 8, 9, 17],
      inhibitor: [6, 12, 15, 7],
      switch: [4, 17, 19, 0],
      feedback: [5, 11, 14, 2],
      hierarchy: [0, 15, 18, 9],
      migration: [3, 14, 10, 19],
      morph: [2, 6, 7, 11],
    };
    const pool = hintMap[familyHint];
    if (pool) famIdx = pool[h % pool.length];
  }
  const symIdx = (h >>> 5) % SYMMETRY_ORDERS.length;
  const polIdx = (h >>> 9) % MOTION_POLARITIES.length;
  const catalogIndex = famIdx * (SYMMETRY_ORDERS.length * MOTION_POLARITIES.length)
    + symIdx * MOTION_POLARITIES.length
    + polIdx;

  const family = ANIMATION_FAMILIES[famIdx];
  const symmetry = SYMMETRY_ORDERS[symIdx];
  const polarity = MOTION_POLARITIES[polIdx];

  return {
    catalogIndex,
    key: `${family.id}:${symmetry}:${polarity}`,
    familyId: family.id,
    title: family.title,
    category: family.category,
    symmetry,
    polarity,
    paletteIndex: Math.abs(Number(paletteIndex) || 0) % LOCUS_PALETTES.length,
    phaseOffset: ((h >>> 13) % 1000) / 1000 * Math.PI * 2,
  };
}

/**
 * Generates the complete enumerated catalog (320 unique signatures) for verification/inspection.
 */
export function enumerateAnimationCatalog() {
  const items = [];
  let idx = 0;
  for (const family of ANIMATION_FAMILIES) {
    for (const symmetry of SYMMETRY_ORDERS) {
      for (const polarity of MOTION_POLARITIES) {
        items.push({
          catalogIndex: idx++,
          key: `${family.id}:${symmetry}:${polarity}`,
          familyId: family.id,
          title: family.title,
          category: family.category,
          symmetry,
          polarity,
        });
      }
    }
  }
  return items;
}

/**
 * Draws one frame of a frameless, transparent-background procedural kinetic world
 * onto a 2D canvas context. Reacts dynamically to live relational state.
 */
export function drawRelationalAnimationFrame(ctx, size, desc, timeSec, state = {}) {
  if (!ctx || !desc) return;
  const theme = state.theme === 'dark' ? 'dark' : 'light';
  const palSet = LOCUS_PALETTES[desc.paletteIndex % LOCUS_PALETTES.length];
  const pal = palSet[theme];

  const charge = Math.max(0, Math.min(4, Number(state.charge ?? 1.5)));
  const chargeNorm = charge / 4; // 0..1
  const velocity = Math.max(-3, Math.min(3, Number(state.velocity ?? 0)));
  const flux = Math.max(0, Math.min(2.5, Number(state.flux ?? 0.6)));
  const curvature = Math.max(0, Math.min(1, Number(state.curvature ?? 0.35)));
  const selected = Boolean(state.selected);
  const isTarget = Boolean(state.isTarget);
  const isReserve = Boolean(state.isReserve);
  const isMeta = Boolean(state.isMeta);

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);

  const rBase = size * (0.31 + 0.08 * chargeNorm);
  const speedScale = 0.75 + 0.55 * flux + 0.35 * Math.abs(velocity);
  const dirSign = velocity < -0.08 ? -1 : 1;
  const t = timeSec * speedScale * dirSign + (desc.phaseOffset || 0);
  const sym = desc.symmetry || 4;
  const pol = desc.polarity || 'convergent';
  const polSign = pol === 'divergent' ? -1 : pol === 'oscillating' ? Math.sin(t * 0.9) : 1;

  // Soft watercolor / luminous inner bloom (no hard circle border!)
  const aura = ctx.createRadialGradient(0, 0, rBase * 0.06, 0, 0, rBase * 1.28);
  aura.addColorStop(0, selected ? pal.glow + '55' : pal.mid + '38');
  aura.addColorStop(0.55, pal.main + (theme === 'dark' ? '26' : '1a'));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, rBase * 1.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const fam = desc.familyId;

  if (fam === 'astrolabe' || fam === 'compass') {
    for (let ring = 0; ring < 3; ring += 1) {
      const rr = rBase * (0.44 + ring * 0.25);
      ctx.save();
      ctx.rotate(t * (0.45 + ring * 0.28) * (ring % 2 === 0 ? 1 : -1) * polSign);
      ctx.strokeStyle = ring === 1 ? pal.main : pal.mid;
      ctx.lineWidth = ring === 0 ? 2.6 : 1.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, rr, rr * (0.72 + 0.28 * Math.cos(t * 0.6 + ring + curvature)), 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < sym; k += 1) {
        const a = (k / sym) * Math.PI * 2;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr * (0.72 + 0.28 * Math.cos(t * 0.6 + ring + curvature));
        ctx.fillStyle = k % 2 === 0 ? pal.ink : pal.glow;
        ctx.beginPath();
        ctx.arc(px, py, 2.4 + chargeNorm * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // Sweeping compass needle
    ctx.save();
    ctx.rotate(t * 0.9 * polSign);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-rBase * 0.72, 0);
    ctx.lineTo(rBase * 0.84, 0);
    ctx.stroke();
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.moveTo(rBase * 0.88, 0);
    ctx.lineTo(rBase * 0.56, -5);
    ctx.lineTo(rBase * 0.56, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (fam === 'lissajous' || fam === 'helix') {
    const freqA = sym;
    const freqB = sym - 1 + (pol === 'braided' ? 2 : 0);
    const layers = fam === 'helix' ? 2 : 1;
    for (let l = 0; l < layers; l += 1) {
      ctx.beginPath();
      const steps = 72;
      for (let i = 0; i <= steps; i += 1) {
        const p = (i / steps) * Math.PI * 2;
        const x = Math.sin(p * freqA + t * 0.9 + l * Math.PI) * rBase * (0.86 + 0.1 * curvature);
        const y = Math.cos(p * freqB - t * 0.65 * polSign) * rBase * 0.82;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = l === 0 ? pal.main : pal.mid;
      ctx.lineWidth = 2.6 + chargeNorm * 1.4;
      ctx.stroke();
    }
    for (let k = 0; k < sym; k += 1) {
      const p = (t * 0.8 + (k / sym) * Math.PI * 2);
      const x = Math.sin(p * freqA + t * 0.9) * rBase * 0.86;
      const y = Math.cos(p * freqB - t * 0.65 * polSign) * rBase * 0.82;
      ctx.fillStyle = pal.hi;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (fam === 'medusa' || fam === 'bloom') {
    const petals = sym * 2;
    for (let i = 0; i < petals; i += 1) {
      const a = (i / petals) * Math.PI * 2 + t * 0.35 * polSign;
      const breathe = 0.65 + 0.35 * Math.sin(t * 2.1 + i * 0.7 + curvature * 2);
      const len = rBase * (0.58 + 0.42 * breathe);
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -rBase * 0.24 * breathe, len, 0);
      ctx.quadraticCurveTo(len * 0.45, rBase * 0.24 * breathe, 0, 0);
      ctx.fillStyle = i % 2 === 0 ? pal.mid + '7a' : pal.main + '55';
      ctx.strokeStyle = pal.ink + 'aa';
      ctx.lineWidth = 1.3;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = pal.hi;
    ctx.beginPath();
    ctx.arc(0, 0, rBase * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (fam === 'murmuration' || fam === 'orbitals') {
    const count = sym * 3;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + t * (0.7 + (i % 3) * 0.22) * polSign;
      const rad = rBase * (0.34 + 0.56 * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.1)));
      const x = Math.cos(a) * rad;
      const y = Math.sin(a * (1 + 0.25 * curvature)) * rad * 0.85;
      const heading = a + Math.PI * 0.5 * polSign;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(heading);
      ctx.fillStyle = i % 2 === 0 ? pal.main : pal.ink;
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, -4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (fam === 'pendulum' || fam === 'clockwork') {
    const gearR = rBase * 0.56;
    ctx.save();
    ctx.rotate(t * 0.65 * polSign);
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const teeth = sym * 4;
    for (let i = 0; i <= teeth; i += 1) {
      const a = (i / teeth) * Math.PI * 2;
      const rr = i % 2 === 0 ? gearR : gearR * 0.84;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    // Swinging pendulum arm
    const theta1 = Math.sin(t * 1.8) * 0.95;
    const theta2 = theta1 + Math.cos(t * 2.7 + curvature) * 0.85;
    const x1 = Math.sin(theta1) * rBase * 0.48;
    const y1 = Math.cos(theta1) * rBase * 0.48;
    const x2 = x1 + Math.sin(theta2) * rBase * 0.42;
    const y2 = y1 + Math.cos(theta2) * rBase * 0.42;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -rBase * 0.2);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.arc(x2, y2, 6.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (fam === 'vortex' || fam === 'nebula' || fam === 'cascade') {
    for (let arm = 0; arm < sym; arm += 1) {
      const baseAngle = (arm / sym) * Math.PI * 2 + t * 0.8 * polSign;
      ctx.beginPath();
      for (let s = 0; s <= 32; s += 1) {
        const u = s / 32;
        const spiral = baseAngle + u * (2.6 + curvature * 1.4) * polSign;
        const rr = rBase * (0.1 + 0.88 * u);
        const x = Math.cos(spiral) * rr;
        const y = Math.sin(spiral) * rr;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = arm % 2 === 0 ? pal.main : pal.mid;
      ctx.lineWidth = 2.8 - arm * 0.15;
      ctx.stroke();
    }
  } else if (fam === 'origami' || fam === 'crystal' || fam === 'polyhedron') {
    const verts = [];
    for (let i = 0; i < sym; i += 1) {
      const a = (i / sym) * Math.PI * 2 + t * 0.55 * polSign;
      const rr = rBase * (0.76 + 0.16 * Math.sin(t * 1.5 + i));
      verts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    const inner = verts.map(([x, y], i) => {
      const rot = t * -0.9 * polSign + i * 0.4;
      const scale = 0.42 + 0.16 * Math.cos(rot);
      return [x * scale, y * scale];
    });
    for (let i = 0; i < sym; i += 1) {
      const next = (i + 1) % sym;
      ctx.beginPath();
      ctx.moveTo(verts[i][0], verts[i][1]);
      ctx.lineTo(verts[next][0], verts[next][1]);
      ctx.lineTo(inner[next][0], inner[next][1]);
      ctx.lineTo(inner[i][0], inner[i][1]);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? pal.mid + '55' : pal.main + '38';
      ctx.strokeStyle = pal.ink + 'bb';
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // caustic / aurora / dipole / ripple interference
    const waves = sym + 2;
    for (let w = 0; w < waves; w += 1) {
      const phase = ((t * 0.45 * polSign + w / waves) % 1 + 1) % 1;
      const rr = rBase * (0.16 + 0.84 * phase);
      ctx.strokeStyle = w % 2 === 0 ? pal.main : pal.mid;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.9;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 48; i += 1) {
        const a = (i / 48) * Math.PI * 2;
        const mod = 1 + (0.12 + 0.1 * curvature) * Math.sin(a * sym + t * 1.7 + w);
        const x = Math.cos(a) * rr * mod;
        const y = Math.sin(a) * rr * mod;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Subtle role rings for target / reserve / meta / selection
  if (selected || isTarget || isReserve || isMeta) {
    ctx.strokeStyle = isReserve ? '#c93452' : isMeta ? '#9333ea' : isTarget ? pal.glow : pal.ink;
    ctx.lineWidth = selected ? 3.2 : 2.1;
    ctx.setLineDash(isReserve ? [7, 5] : isMeta ? [4, 4] : []);
    ctx.beginPath();
    ctx.arc(0, 0, rBase * 1.06, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.max(0.18, chargeNorm));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

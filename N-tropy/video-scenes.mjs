/**
 * Procedural Real-Time Standalone Cinema Engine for N-tropy.
 *
 * Renders pure, standalone, 100%-transparent-background animated worlds (ZERO cube
 * casing, ZERO sphere/circle backdrop, ZERO orb halo!) that deform and morph directly
 * inside the exact space of their active outer-grid cell compartment.
 *
 * Spans a rich spectrum of luminous artistic aesthetics (Sunlit Watercolor, Porcelain
 * Botanical, Alabaster Fresco, Ukiyo-e Daylight, Coral Gouache, Origami Meadow,
 * Luminous Lagoon, Stained Sunburst, and Twilight Electric) with high-contrast
 * pigment harmony for both Cathedral White and Night Nave themes.
 */

import { createLehmerRng } from './engine.mjs';

/**
 * Multi-luminance art-direction palettes for each N-tropy color channel.
 * Every color carries bright sunlit pastels, rich painterly midtones, pure core
 * pigment, deep tinted ink (for crisp silhouettes on bright grounds), and a
 * luminous twilight pair for selective dramatic scenes.
 */
const SCENE_PALETTES = {
  red: {
    pastel0: '#fff5f6', pastel1: '#ffd0d8', mid0: '#ff7085', mid1: '#ff3b58',
    main: '#e6193c', ink: '#5e0819', dark0: '#2d0610', dark1: '#7c1028',
    hi: '#fff2f4', glow: '#ff2b4a', frame: '#e11d3f',
  },
  green: {
    pastel0: '#f2fff7', pastel1: '#bdf7d5', mid0: '#4ae088', mid1: '#15c45e',
    main: '#0ea34a', ink: '#064720', dark0: '#062614', dark1: '#0c6633',
    hi: '#eafff2', glow: '#14e065', frame: '#059649',
  },
  blue: {
    pastel0: '#f2f7ff', pastel1: '#c4dcff', mid0: '#5c96ff', mid1: '#2f6dff',
    main: '#1d4ed8', ink: '#0b2266', dark0: '#071236', dark1: '#153b9e',
    hi: '#edf4ff', glow: '#3870ff', frame: '#2558f5',
  },
  yellow: {
    pastel0: '#fffef2', pastel1: '#ffefad', mid0: '#ffdc4d', mid1: '#f5be0b',
    main: '#d99a00', ink: '#5e3c00', dark0: '#332203', dark1: '#855a08',
    hi: '#fffce8', glow: '#ffd426', frame: '#eab308',
  },
  purple: {
    pastel0: '#faf4ff', pastel1: '#e3c7ff', mid0: '#c073ff', mid1: '#9d3eff',
    main: '#7e22ce', ink: '#3b0b66', dark0: '#1f0838', dark1: '#5c1a9c',
    hi: '#f7ecff', glow: '#ba54ff', frame: '#9333ea',
  },
  cyan: {
    pastel0: '#f0feff', pastel1: '#b2f5fc', mid0: '#3ee0f0', mid1: '#0cc2d6',
    main: '#0891b2', ink: '#054657', dark0: '#062833', dark1: '#0b7087',
    hi: '#ebfeff', glow: '#1ae8f7', frame: '#0891b2',
  },
  orange: {
    pastel0: '#fff7f0', pastel1: '#ffd6b0', mid0: '#ff9d47', mid1: '#ff7314',
    main: '#df5505', ink: '#662103', dark0: '#331204', dark1: '#8f3709',
    hi: '#fff3e8', glow: '#ff8119', frame: '#ea580c',
  },
  pink: {
    pastel0: '#fff2f9', pastel1: '#ffc4e4', mid0: '#ff75c0', mid1: '#f53b9e',
    main: '#d41b7d', ink: '#630938', dark0: '#33071f', dark1: '#8c1557',
    hi: '#fff0f8', glow: '#ff52b3', frame: '#db2777',
  },
  inner: {
    pastel0: '#fbf8f2', pastel1: '#e5dccb', mid0: '#b8aa92', mid1: '#8f816a',
    main: '#5c5243', ink: '#241f19', dark0: '#1d222e', dark1: '#3d4558',
    hi: '#ffffff', glow: '#c9a660', frame: '#8f7140',
  },
};

const LIGHT_INNER_PALETTE = {
  pastel0: '#fffdf8', pastel1: '#ece2cf', mid0: '#c7b494', mid1: '#9e8965',
  main: '#594b36', ink: '#211c16', dark0: '#242220', dark1: '#4a4339',
  hi: '#ffffff', glow: '#c9a14e', frame: '#8a6b32',
};

/**
 * 9 Completely Original Signature Cinema Worlds — each with its own distinct
 * artistic medium & lighting mood (predominantly bright, airy, painterly,
 * porcelain, and luminous — with selective twilight drama for variety).
 */
export const BASIC_VIDEO_SCENES = {
  star:       { id: 'flock',     title: 'Swallow Murmuration',   aesthetic: 'sunlit-watercolor',  kind: 'cinema' },
  heart:      { id: 'jellyfish', title: 'Abyssal Medusae',       aesthetic: 'luminous-lagoon',    kind: 'cinema' },
  crescent:   { id: 'pendulum',  title: 'Cathedral Pendulum',    aesthetic: 'alabaster-fresco',   kind: 'cinema' },
  triangle:   { id: 'waterfall', title: 'Plunging Cascade',      aesthetic: 'ukiyoe-daylight',    kind: 'cinema' },
  diamond:    { id: 'whale',     title: 'Breaching Leviathan',   aesthetic: 'coral-gouache',      kind: 'cinema' },
  cross:      { id: 'windmill',  title: 'Kinetic Windmill',      aesthetic: 'origami-meadow',     kind: 'cinema' },
  octagon:    { id: 'koi',       title: 'Solar Koi Pond',        aesthetic: 'porcelain-botanical', kind: 'cinema' },
  hemicircle: { id: 'phoenix',   title: 'Rising Firebird',       aesthetic: 'stained-sunburst',   kind: 'cinema' },
  square:     { id: 'train',     title: 'Storm Viaduct Express', aesthetic: 'twilight-electric',  kind: 'cinema' },
};

/**
 * 16 Completely Original Kinetic Cabinet Worlds for Emblems A / B, spanning
 * bright watercolor, porcelain, paper-cut, gouache, sunlit lagoon, and twilight.
 */
export const KINETIC_CABINET_SCENES = [
  { id: 'butterfly', title: 'Monarch Flight',   aesthetic: 'sunlit-watercolor' },
  { id: 'planet',    title: 'Ringed World',     aesthetic: 'alabaster-fresco' },
  { id: 'balloon',   title: 'Solar Balloon',    aesthetic: 'origami-meadow' },
  { id: 'clockwork', title: 'Gilded Clockwork', aesthetic: 'porcelain-botanical' },
  { id: 'wave',      title: 'Breaking Surge',   aesthetic: 'ukiyoe-daylight' },
  { id: 'volcano',   title: 'Caldera Plume',    aesthetic: 'stained-sunburst' },
  { id: 'dolphin',   title: 'Leaping Dolphin',  aesthetic: 'coral-gouache' },
  { id: 'rocket',    title: 'Orbital Ascent',   aesthetic: 'twilight-electric' },
  { id: 'galleon',   title: 'Storm Galleon',    aesthetic: 'ukiyoe-daylight' },
  { id: 'crane',     title: 'Origami Crane',    aesthetic: 'porcelain-botanical' },
  { id: 'flame',     title: 'Sacred Hearth',    aesthetic: 'stained-sunburst' },
  { id: 'stag',      title: 'Bounding Stag',    aesthetic: 'origami-meadow' },
  { id: 'maelstrom', title: 'Vortex Tide',      aesthetic: 'luminous-lagoon' },
  { id: 'compass',   title: 'Astrolabe Needle', aesthetic: 'alabaster-fresco' },
  { id: 'rainpond',  title: 'Monsoon Ripples',  aesthetic: 'sunlit-watercolor' },
  { id: 'airship',   title: 'Cloud Airship',    aesthetic: 'coral-gouache' },
];

export const TETRIS_SHAPES_GRID = {
  tetris_i:      [[0, 1], [1, 1], [2, 1], [3, 1]],
  tetris_t:      [[1, 0], [0, 1], [1, 1], [2, 1]],
  tetris_z:      [[0, 0], [1, 0], [1, 1], [2, 1]],
  tetris_l:      [[0, 0], [0, 1], [1, 1], [2, 1]],
  tetris_u:      [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
  tetris_arrow:  [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
  tetris_cross:  [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
  tetris_zig:    [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]],
  tetris_corner: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]],
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hslToHex(h, s, l) {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0; let g = 0; let b = 0;
  if (hh < 60) { r = c; g = x; }
  else if (hh < 120) { r = x; g = c; }
  else if (hh < 180) { g = c; b = x; }
  else if (hh < 240) { g = x; b = c; }
  else if (hh < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Returns a multi-luminance art palette for any N-tropy color token.
 */
export function getSceneColorPalette(color, theme = 'light') {
  if (!color || color === 'inner') {
    return theme === 'light' ? LIGHT_INNER_PALETTE : SCENE_PALETTES.inner;
  }
  if (SCENE_PALETTES[color]) {
    return SCENE_PALETTES[color];
  }
  const seed = parseInt(String(color).replace(/^\D+/, ''), 10) || hashString(String(color));
  const rng = createLehmerRng(seed);
  const h0 = Math.floor((seed % 360) || rng() * 360);
  const h1 = (h0 + 95 + Math.floor(rng() * 110)) % 360;
  return {
    pastel0: hslToHex(h0, 72, 96),
    pastel1: hslToHex(h1, 78, 84),
    mid0: hslToHex(h0, 86, 66),
    mid1: hslToHex(h1, 88, 54),
    main: hslToHex(h0, 90, 48),
    ink: hslToHex(h0, 82, 20),
    dark0: hslToHex(h0, 68, 12),
    dark1: hslToHex(h1, 64, 28),
    hi: hslToHex(h1, 95, 92),
    glow: hslToHex(h0, 94, 56),
    frame: hslToHex(h0, 88, 48),
    isProceduralColor: true,
    colorSeed: seed,
    hue0: h0,
    hue1: h1,
  };
}

/**
 * Pure deterministic resolver mapping any N-tropy stimulus `{ shape, color, image, theme }`
 * to an un-boxed living cinema descriptor with explicit art-direction mood.
 */
export function resolveVideoSceneDescriptor({ shape, color, image, theme = 'light', svgId = '' } = {}) {
  const palette = getSceneColorPalette(color || (image ? image : 'inner'), theme);

  if (image) {
    const isVoronoi = image.startsWith('voronoi');
    const parts = image.split('_');
    const seed = parseInt(parts[1], 10) || hashString(image);
    const cellCount = isVoronoi ? Math.max(5, parseInt(parts[2], 10) || 7) : 7;
    return {
      key: `img|${image}|${theme}`,
      sceneType: isVoronoi ? 'living-voronoi' : 'living-generative',
      sceneId: image,
      title: isVoronoi ? 'Sunlit Rose Glass' : 'Kinetic Silk Ribbon',
      aesthetic: isVoronoi ? 'stained-sunburst' : 'sunlit-watercolor',
      seed,
      cellCount,
      palette,
      theme,
      svgId,
    };
  }

  if (shape && BASIC_VIDEO_SCENES[shape]) {
    const entry = BASIC_VIDEO_SCENES[shape];
    return {
      key: `basic|${entry.id}|${color || 'inner'}|${theme}`,
      sceneType: entry.id,
      sceneId: entry.id,
      title: entry.title,
      aesthetic: entry.aesthetic,
      seed: hashString(entry.id),
      palette,
      colorMode: color || 'inner',
      theme,
      svgId,
    };
  }

  if (shape && TETRIS_SHAPES_GRID[shape]) {
    return {
      key: `tetris|${shape}|${color || 'inner'}|${theme}`,
      sceneType: 'arcade-tetris',
      sceneId: shape,
      title: `Prism ${shape.replace('tetris_', '').toUpperCase()}`,
      aesthetic: 'origami-meadow',
      blocks: TETRIS_SHAPES_GRID[shape],
      seed: hashString(shape),
      palette,
      colorMode: color || 'inner',
      theme,
      svgId,
    };
  }

  if (shape) {
    const seed = hashString(shape);
    const cab = KINETIC_CABINET_SCENES[seed % KINETIC_CABINET_SCENES.length];
    return {
      key: `cabinet|${shape}|${color || 'inner'}|${theme}`,
      sceneType: 'kinetic-cabinet',
      cabinetId: cab.id,
      sceneId: `${cab.id}-${seed % 97}`,
      title: cab.title,
      aesthetic: cab.aesthetic,
      seed,
      palette,
      colorMode: color || 'inner',
      theme,
      svgId,
    };
  }

  if (color && color.startsWith('voronoi')) {
    const parts = color.split('_');
    return {
      key: `col-vor|${color}|${theme}`,
      sceneType: 'living-voronoi',
      sceneId: color,
      title: 'Sunlit Rose Glass',
      aesthetic: 'stained-sunburst',
      seed: parseInt(parts[1], 10) || hashString(color),
      cellCount: Math.max(5, parseInt(parts[2], 10) || 7),
      palette,
      theme,
      svgId,
    };
  }
  if (color && color.startsWith('generative')) {
    const parts = color.split('_');
    return {
      key: `col-gen|${color}|${theme}`,
      sceneType: 'living-generative',
      sceneId: color,
      title: 'Kinetic Silk Ribbon',
      aesthetic: 'sunlit-watercolor',
      seed: parseInt(parts[1], 10) || hashString(color),
      palette,
      theme,
      svgId,
    };
  }

  return {
    key: `aurora|${color || 'inner'}|${theme}`,
    sceneType: 'chromatic-nebula',
    sceneId: `nebula-${color || 'inner'}`,
    title: 'Prismatic Fluid',
    aesthetic: 'luminous-lagoon',
    seed: hashString(color || 'inner'),
    palette,
    colorMode: color || 'inner',
    theme,
    svgId,
  };
}

// ============================================================================
// 9 SIGNATURE STANDALONE ANIMATED WORLDS (ZERO CIRCLE OR BOX ENCLOSURE!)
// ============================================================================

// 1. SWALLOW MURMURATION — Sunlit Calligraphic Swallows & Sweeping Wind Ribbons
function renderFlock(ctx, s, pal, t) {
  // Flowing tapered wind ribbons floating freely in open space
  ctx.lineCap = 'round';
  for (let r = 0; r < 3; r += 1) {
    ctx.beginPath();
    const y0 = s * (0.30 + r * 0.20);
    for (let x = s * 0.16; x <= s * 0.84; x += 6) {
      const env = Math.sin(((x - s * 0.16) / (s * 0.68)) * Math.PI);
      const y = y0 + Math.sin(x * 0.052 - t * 11.0 + r * 1.9) * 16 * env;
      if (x === s * 0.16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = r % 2 === 0 ? pal.mid0 : pal.main;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = r % 2 === 0 ? 3.2 : 2.2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 9 vigorously banking, diving & wheeling swallows in crisp ink + pure pigment!
  const birds = [
    { ox: 0.0, oy: -0.05, sc: 1.24, ph: 0.0 },
    { ox: -0.19, oy: 0.05, sc: 1.05, ph: 0.65 },
    { ox: 0.19, oy: -0.14, sc: 0.98, ph: 1.3 },
    { ox: -0.13, oy: 0.17, sc: 0.90, ph: 1.95 },
    { ox: 0.16, oy: 0.12, sc: 0.98, ph: 2.6 },
    { ox: -0.24, oy: -0.10, sc: 0.80, ph: 3.25 },
    { ox: 0.23, oy: 0.02, sc: 0.82, ph: 3.9 },
    { ox: -0.04, oy: -0.20, sc: 0.78, ph: 4.55 },
    { ox: 0.05, oy: 0.20, sc: 0.76, ph: 5.2 },
  ];

  for (let idx = 0; idx < birds.length; idx += 1) {
    const b = birds[idx];
    const bx = s * (0.5 + b.ox * 0.64 + Math.sin(t * 4.4 + b.ph) * 0.20);
    const by = s * (0.5 + b.oy * 0.64 + Math.cos(t * 5.2 + b.ph * 1.2) * 0.16);
    const bank = Math.cos(t * 4.4 + b.ph) * 0.55;
    const flap = Math.sin(t * 22.0 + b.ph * 3.1);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(bank);
    ctx.scale(b.sc, b.sc);

    ctx.fillStyle = idx % 2 === 0 ? pal.ink : pal.main;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(-11, -21 * flap - 4, -24, -13 * flap);
    ctx.quadraticCurveTo(-12, 3, -4, 6);
    ctx.lineTo(-9, 17);
    ctx.lineTo(0, 10);
    ctx.lineTo(9, 17);
    ctx.lineTo(4, 6);
    ctx.quadraticCurveTo(12, 3, 24, -13 * flap);
    ctx.quadraticCurveTo(11, -21 * flap - 4, 0, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// 2. ABYSSAL MEDUSAE — Standalone Twin Luminous Pulsing Jellyfish & Rising Bubbles
function renderJellyfish(ctx, s, pal, t) {
  // Sparkling rising bubbles strictly inside the central floating zone
  for (let i = 0; i < 16; i += 1) {
    const p = (t * 1.35 + i * 0.062) % 1;
    const bx = s * (0.24 + ((i * 37) % 52) / 100) + Math.sin(t * 8 + i) * 8;
    const by = s * (0.84 - p * 0.68);
    ctx.fillStyle = pal.pastel0;
    ctx.strokeStyle = pal.main;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, 2.4 + (i % 3) * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const drawMedusa = (ox, oy, sc, phaseOffset) => {
    const pulse = Math.sin(t * 8.2 + phaseOffset);
    const swimY = oy - pulse * 14 * sc + Math.sin(t * 2.8 + phaseOffset) * 8;
    const swayX = ox + Math.sin(t * 3.8 + phaseOffset) * 18 * sc;
    const bellW = 44 * sc * (1 - pulse * 0.22);
    const bellH = 32 * sc * (1 + pulse * 0.24);

    // 7 rapidly whipping silk tentacles
    ctx.lineCap = 'round';
    for (let k = -3; k <= 3; k += 1) {
      const tx0 = swayX + k * (bellW * 0.24);
      const ty0 = swimY + bellH * 0.22;
      const len = (76 - Math.abs(k) * 8) * sc;
      ctx.beginPath();
      ctx.moveTo(tx0, ty0);
      for (let step = 1; step <= 12; step += 1) {
        const f = step / 12;
        const wave = Math.sin(f * 8.5 - t * 14.5 + k * 0.9 + phaseOffset) * (5 + f * 18) * sc;
        ctx.lineTo(tx0 + wave, ty0 + f * len);
      }
      ctx.strokeStyle = k % 2 === 0 ? pal.main : pal.ink;
      ctx.lineWidth = (k === 0 ? 3.4 : 2.2) * sc;
      ctx.globalAlpha = 0.92 - Math.abs(k) * 0.08;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Opalescent translucent bell with crisp contour
    ctx.save();
    ctx.translate(swayX, swimY);
    const bg = ctx.createRadialGradient(0, -bellH * 0.35, 2, 0, 0, bellW * 1.15);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.45, pal.mid0);
    bg.addColorStop(0.88, pal.main);
    bg.addColorStop(1, pal.ink);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-bellW, bellH * 0.25);
    ctx.bezierCurveTo(-bellW * 1.08, -bellH * 1.2, bellW * 1.08, -bellH * 1.2, bellW, bellH * 0.25);
    for (let j = 4; j >= -4; j -= 1) {
      ctx.lineTo((j / 4) * bellW, bellH * 0.25 + (j % 2 === 0 ? 7 * sc : -4 * sc));
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.4 * sc;
    ctx.stroke();
    // Inner luminous highlight arc
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0 * sc;
    ctx.beginPath();
    ctx.arc(0, -bellH * 0.05, bellW * 0.62, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  };

  drawMedusa(s * 0.36, s * 0.48, 0.56, 2.2);
  drawMedusa(s * 0.56, s * 0.38, 1.02, 0.0);
}

// 3. CATHEDRAL PENDULUM — Standalone Kinetic Brass Orrery & Twin Harmonic Pendulums
function renderPendulum(ctx, s, pal, t) {
  const pivotX = s * 0.5;
  const pivotY = s * 0.18;
  const armLen = s * 0.52;

  // Counter-spinning engraved open brass astrolabe filigree arcs (zero solid disc!)
  ctx.save();
  ctx.translate(s * 0.5, s * 0.52);
  ctx.rotate(t * 1.8);
  ctx.strokeStyle = pal.main;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.31, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let k = 0; k < 6; k += 1) {
    const ka = (k * Math.PI * 2) / 6;
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.arc(Math.cos(ka) * s * 0.31, Math.sin(ka) * s * 0.31, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(-t * 3.8);
  ctx.strokeStyle = pal.ink;
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 2.0;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  ctx.globalAlpha = 1;

  // Harmonic counter-swinging secondary brass bob
  const maxAng = 0.96;
  const angle = Math.sin(t * 6.2) * maxAng;
  const subAng = -Math.sin(t * 6.2 + 0.55) * 0.74;
  const subX = pivotX + Math.sin(subAng) * (armLen * 0.62);
  const subY = pivotY + Math.cos(subAng) * (armLen * 0.62);
  ctx.strokeStyle = pal.main;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(subX, subY);
  ctx.stroke();
  ctx.fillStyle = pal.mid0;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(subX, subY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sweeping chromatic calligraphy ribbon wake
  for (let k = 12; k >= 1; k -= 1) {
    const pastAng = Math.sin((t - k * 0.024) * 6.2) * maxAng;
    const bx = pivotX + Math.sin(pastAng) * armLen;
    const by = pivotY + Math.cos(pastAng) * armLen;
    ctx.fillStyle = k % 2 === 0 ? pal.mid1 : pal.main;
    ctx.globalAlpha = (1 - k / 13) * 0.68;
    ctx.beginPath();
    ctx.arc(bx, by, 20 - k * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const bobX = pivotX + Math.sin(angle) * armLen;
  const bobY = pivotY + Math.cos(angle) * armLen;

  // Bursting gilded sparks flung off pendulum bob
  for (let p = 0; p < 12; p += 1) {
    const ph = (t * 2.8 + p * 0.083) % 1;
    const spX = bobX + Math.cos(angle + p * 0.65) * ph * 32;
    const spY = bobY + Math.sin(angle + p * 0.65) * ph * 32;
    ctx.fillStyle = p % 2 === 0 ? pal.main : pal.ink;
    ctx.globalAlpha = (1 - ph) * 0.92;
    ctx.beginPath();
    ctx.arc(spX, spY, 3.2 * (1 - ph * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crisp ink pendulum rod & architectural rosette pivot
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(bobX, bobY);
  ctx.stroke();

  ctx.fillStyle = pal.main;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sculpted faceted jewel pendulum bob
  ctx.save();
  ctx.translate(bobX, bobY);
  const bg = ctx.createRadialGradient(-7, -7, 3, 0, 0, 24);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.35, pal.mid0);
  bg.addColorStop(0.85, pal.main);
  bg.addColorStop(1, pal.ink);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 6, -angle, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// 4. PLUNGING CASCADE — Standalone Ukiyo-e Waterfall Torrent & Exploding Foam Plume
function renderWaterfall(ctx, s, pal, t) {
  const topY = s * 0.14;
  const botY = s * 0.76;
  const colW = s * 0.34;
  const leftX = s * 0.5 - colW * 0.5;

  // Sculpted rounded crest lip where the standalone torrent pours over
  const wg = ctx.createLinearGradient(leftX, 0, leftX + colW, 0);
  wg.addColorStop(0, pal.ink);
  wg.addColorStop(0.24, pal.main);
  wg.addColorStop(0.5, '#ffffff');
  wg.addColorStop(0.76, pal.mid0);
  wg.addColorStop(1, pal.ink);
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(leftX + 10, topY);
  ctx.quadraticCurveTo(s * 0.5, topY - 10, leftX + colW - 10, topY);
  ctx.quadraticCurveTo(leftX + colW + 4, s * 0.45, leftX + colW, botY);
  ctx.lineTo(leftX, botY);
  ctx.quadraticCurveTo(leftX - 4, s * 0.45, leftX + 10, topY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // High-speed cascading torrent ribbons pouring furiously downward
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i += 1) {
    const fx = leftX + 8 + (i / 15) * (colW - 16);
    const speed = 340 + (i % 4) * 70;
    const span = botY - topY - 12;
    const fy = topY + ((t * speed + i * 29) % span);
    const len = Math.min(28 + (i % 3) * 14, botY - fy);
    ctx.strokeStyle = i % 3 === 0 ? pal.ink : (i % 2 === 0 ? '#ffffff' : pal.main);
    ctx.lineWidth = i % 2 === 0 ? 4.4 : 2.8;
    ctx.beginPath();
    ctx.moveTo(fx + Math.sin(t * 14 + i) * 2.5, fy);
    ctx.lineTo(fx, fy + len);
    ctx.stroke();
  }

  // Explosive leaping Hokusai foam clouds & sunlit spray droplets at the base
  for (let m = 0; m < 16; m += 1) {
    const phase = (t * 3.1 + m * 0.065) % 1;
    const dir = (m % 2 === 0 ? 1 : -1) * (0.10 + (m % 5) * 0.06);
    const mx = s * 0.5 + dir * s * phase * 1.25;
    const my = botY - Math.sin(phase * Math.PI) * 44;
    const rad = 9 + phase * 15;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.96;
    ctx.beginPath();
    ctx.arc(mx, my, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// 5. BREACHING LEVIATHAN — Standalone Leaping Whale, Sculpted Wave Crest & Spray Fountain
function renderWhale(ctx, s, pal, t) {
  const seaY = s * 0.64;

  // Dynamic fast parabolic whale breach!
  const cycle = (t * 1.15) % 1;
  const arcX = s * (0.24 + cycle * 0.52);
  const arcY = seaY - Math.sin(cycle * Math.PI) * s * 0.36 + 10;
  const pitch = (cycle - 0.5) * 2.15;

  // Bold sculpted whale bursting freely into open space
  ctx.save();
  ctx.translate(arcX, arcY);
  ctx.rotate(pitch);
  const tailKick = Math.sin(t * 20) * 7;

  ctx.fillStyle = pal.ink;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(46, -2);
  ctx.bezierCurveTo(32, -26, -12, -25, -34, -5);
  ctx.lineTo(-54, -18 + tailKick);
  ctx.lineTo(-42, 0);
  ctx.lineTo(-56, 16 + tailKick);
  ctx.lineTo(-32, 8);
  ctx.bezierCurveTo(-8, 22, 28, 18, 46, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bright cream-white pleated whale belly
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.quadraticCurveTo(10, 15, -22, 5);
  ctx.quadraticCurveTo(8, 7, 38, 0);
  ctx.closePath();
  ctx.fill();

  // Swept chromatic pectoral fin
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.moveTo(10, 5);
  ctx.quadraticCurveTo(2, 28, -14, 30);
  ctx.quadraticCurveTo(-2, 16, -2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Explosive leaping water-spray fountain
  for (let d = 0; d < 18; d += 1) {
    const dp = (t * 2.4 + d * 0.055) % 1;
    const ang = -Math.PI * (0.15 + (d / 18) * 0.70);
    const sx = s * 0.5 + Math.cos(ang) * dp * 78;
    const sy = seaY + Math.sin(ang) * dp * 72 + dp * dp * 46;
    ctx.fillStyle = d % 2 === 0 ? pal.mid0 : '#ffffff';
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = (1 - dp) * 0.96;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.0 + (d % 3) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Standalone tapered curling gouache wave ribbon (zero full-width box!)
  for (let layer = 0; layer < 2; layer += 1) {
    ctx.beginPath();
    const xStart = s * (0.16 + layer * 0.04);
    const xEnd = s * (0.84 - layer * 0.04);
    const baseY = seaY + layer * 14;
    for (let x = xStart; x <= xEnd; x += 6) {
      const f = (x - xStart) / (xEnd - xStart);
      const env = Math.sin(f * Math.PI);
      const y = baseY - env * (12 + Math.sin(x * 0.07 + t * (9.0 + layer * 2.2) + layer) * 10);
      if (x === xStart) ctx.moveTo(x, baseY + 6);
      ctx.lineTo(x, y);
    }
    ctx.quadraticCurveTo(s * 0.5, baseY + 24, xStart, baseY + 6);
    ctx.closePath();
    ctx.fillStyle = layer === 0 ? pal.main : pal.ink;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
}

// 6. KINETIC WINDMILL — Standalone Faceted Origami Windmill & Swirling Petals
function renderWindmill(ctx, s, pal, t) {
  const hubX = s * 0.5;
  const hubY = s * 0.44;

  // Crisp ivory-white & ink origami windmill tower standing freely (no full-width ground!)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(hubX - 16, hubY);
  ctx.lineTo(hubX + 16, hubY);
  ctx.lineTo(hubX + 30, s * 0.84);
  ctx.quadraticCurveTo(hubX, s * 0.88, hubX - 30, s * 0.84);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Arched chromatic mill doorway
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.arc(hubX, s * 0.70, 9, Math.PI, 0);
  ctx.lineTo(hubX + 9, s * 0.82);
  ctx.lineTo(hubX - 9, s * 0.82);
  ctx.closePath();
  ctx.fill();

  // Blazingly fast 4-blade kinetic origami sails with motion arcs!
  ctx.save();
  ctx.translate(hubX, hubY);
  ctx.strokeStyle = pal.mid0;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.30, t * 5.8, t * 5.8 + Math.PI * 1.6);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.rotate(t * 6.2);
  const bladeLen = s * 0.32;
  for (let b = 0; b < 4; b += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(bladeLen, 0);
    ctx.stroke();

    ctx.fillStyle = b % 2 === 0 ? pal.main : pal.mid1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.rect(12, 3, bladeLen - 14, 18);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    for (let x = 25; x < bladeLen - 5; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 3);
      ctx.lineTo(x, 21);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Swirling wind-blown chromatic petals whipping freely around the turbine
  for (let i = 0; i < 14; i += 1) {
    const ang = t * 2.8 + i * 0.45;
    const rad = s * (0.20 + (i % 4) * 0.065) + Math.sin(t * 6 + i) * 8;
    const px = hubX + Math.cos(ang) * rad;
    const py = hubY + Math.sin(ang) * rad;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(t * 9 + i);
    ctx.fillStyle = i % 2 === 0 ? pal.main : pal.ink;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// 7. SOLAR KOI POND — Standalone Articulated Calico Koi, Lily Pads & Ripples
function renderKoi(ctx, s, pal, t) {
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Expanding concentric chromatic water ripples (pure strokes — no filled disc!)
  for (let r = 0; r < 4; r += 1) {
    const p = (t * 1.35 + r * 0.25) % 1;
    ctx.strokeStyle = r % 2 === 0 ? pal.main : pal.mid0;
    ctx.globalAlpha = (1 - p) * 0.78;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, s * (0.06 + p * 0.36), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Gentle swaying botanical lily pads
  const pads = [[0.26, 0.27, 15, 0.4], [0.75, 0.72, 14, 2.5], [0.24, 0.74, 12, 1.2]];
  for (const [px, py, pr, ang] of pads) {
    ctx.save();
    ctx.translate(s * px + Math.sin(t * 3 + ang) * 4, s * py + Math.cos(t * 2.5 + ang) * 4);
    ctx.rotate(ang + Math.sin(t * 2.2) * 0.15);
    ctx.fillStyle = pal.mid0;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, pr, 0.35, Math.PI * 2 - 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Twin fast-swimming articulated calico koi chasing in a brisk yin-yang swirl!
  const orbitR = s * 0.22;
  for (let k = 0; k < 2; k += 1) {
    const baseAng = t * 3.9 + k * Math.PI;
    const isInk = k === 1;
    const segs = 10;
    const pts = [];
    for (let i = 0; i < segs; i += 1) {
      const a = baseAng - i * 0.145;
      const wiggle = Math.sin(t * 19 - i * 0.9 + k * Math.PI) * (i * 1.8);
      const rad = orbitR + wiggle;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }

    const tTail = pts[segs - 1];
    const tPrev = pts[segs - 2];
    const tailAng = Math.atan2(tTail[1] - tPrev[1], tTail[0] - tPrev[0]);
    ctx.fillStyle = isInk ? pal.ink : pal.main;
    ctx.beginPath();
    ctx.moveTo(tPrev[0], tPrev[1]);
    ctx.lineTo(tTail[0] + Math.cos(tailAng + 0.62) * 20, tTail[1] + Math.sin(tailAng + 0.62) * 20);
    ctx.lineTo(tTail[0] + Math.cos(tailAng) * 9, tTail[1] + Math.sin(tailAng) * 9);
    ctx.lineTo(tTail[0] + Math.cos(tailAng - 0.62) * 20, tTail[1] + Math.sin(tailAng - 0.62) * 20);
    ctx.closePath();
    ctx.fill();

    for (let i = segs - 1; i >= 0; i -= 1) {
      const r = i === 0 ? 12 : (i === 1 ? 13.5 : Math.max(3.2, 14 - i * 1.25));
      ctx.fillStyle = isInk
        ? (i % 3 === 1 ? '#ffffff' : pal.ink)
        : (i % 3 === 1 ? '#ffffff' : pal.main);
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], r, 0, Math.PI * 2);
      ctx.fill();
    }

    const headAng = Math.atan2(pts[0][1] - pts[2][1], pts[0][0] - pts[2][0]);
    const finSpread = 0.85 + Math.sin(t * 15 + k) * 0.28;
    ctx.fillStyle = isInk ? pal.main : pal.mid0;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(
        pts[1][0] + Math.cos(headAng + side * 1.45) * 13,
        pts[1][1] + Math.sin(headAng + side * 1.45) * 13,
        11.5, 5.2, headAng + side * finSpread, 0, Math.PI * 2
      );
      ctx.fill();
    }
  }
}

// 8. RISING FIREBIRD — Standalone Flapping Stained-Glass Firebird & Sunburst Spears
function renderPhoenix(ctx, s, pal, t) {
  const cx = s * 0.5;
  const cy = s * 0.46 + Math.sin(t * 9.0) * 10;

  // Tapered spinning stained-glass light spears radiating from the firebird
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 1.6);
  for (let i = 0; i < 10; i += 1) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.fillStyle = i % 2 === 0 ? pal.mid0 : pal.main;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-5, -48);
    ctx.lineTo(0, -86);
    ctx.lineTo(5, -48);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // Rising chromatic & white ember whirlwind
  for (let i = 0; i < 20; i += 1) {
    const p = (t * 1.75 + i * 0.05) % 1;
    const ex = cx + Math.sin(t * 6.5 + i * 1.7) * (12 + p * 64);
    const ey = s * (0.84 - p * 0.68);
    ctx.fillStyle = i % 2 === 0 ? pal.main : pal.ink;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    ctx.beginPath();
    ctx.arc(ex, ey, 2.4 + (i % 3) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Whipping twin streaming silk tail-plumes
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    for (let j = 1; j <= 10; j += 1) {
      const f = j / 10;
      const px = cx + side * (10 + f * 26) + Math.sin(f * 7.2 - t * 16 + side) * 15;
      const py = cy + 16 + f * s * 0.34;
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = side === 1 ? pal.main : pal.ink;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Huge, dramatically flapping stained-glass firebird wings!
  const flap = Math.sin(t * 14.5);
  const wingTipY = -38 * flap - 8;
  const midY = -30 * flap - 20;

  ctx.save();
  ctx.translate(cx, cy);
  for (const side of [-1, 1]) {
    const wg = ctx.createLinearGradient(0, 0, side * 86, wingTipY);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(0.45, pal.main);
    wg.addColorStop(1, pal.ink);
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(side * 42, midY, side * 84, wingTipY);
    ctx.lineTo(side * 62, wingTipY + 24);
    ctx.lineTo(side * 72, wingTipY + 36);
    ctx.lineTo(side * 42, 16 - flap * 10);
    ctx.lineTo(side * 22, 24 - flap * 6);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = pal.ink;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(10, -14);
  ctx.lineTo(0, 22);
  ctx.lineTo(-10, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// 9. STORM VIADUCT EXPRESS — Standalone Arched Viaduct Span, Speeding Train & Lightning
function renderTrain(ctx, s, pal, t) {
  const deckY = s * 0.62;
  const spanL = s * 0.14;
  const spanR = s * 0.86;
  const spanW = spanR - spanL;

  // Frequent crackling forked lightning striking above the standalone bridge
  const flashCycle = (t * 2.1) % 1;
  if (flashCycle < 0.42) {
    const lx = s * (0.34 + (Math.floor(t * 2.1) % 3) * 0.16);
    ctx.save();
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, s * 0.14);
    ctx.lineTo(lx - 13, s * 0.28);
    ctx.lineTo(lx + 10, s * 0.35);
    ctx.lineTo(lx - 14, s * 0.50);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  // Standalone floating 3-arch viaduct bridge span (zero full-width box!)
  ctx.fillStyle = pal.ink;
  ctx.strokeStyle = pal.mid0;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(spanL, deckY);
  ctx.lineTo(spanR, deckY);
  ctx.lineTo(spanR - 6, deckY + 42);
  const archW = (spanW - 12) / 3;
  for (let a = 2; a >= 0; a -= 1) {
    const axR = spanL + 6 + (a + 1) * archW;
    const axMid = axR - archW * 0.5;
    ctx.lineTo(axR - 4, deckY + 42);
    ctx.arc(axMid, deckY + 38, archW * 0.38, 0, Math.PI, true);
    ctx.lineTo(axR - archW + 4, deckY + 42);
  }
  ctx.lineTo(spanL + 6, deckY + 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Express train streaking cleanly across the bridge span (clipped to span width)
  ctx.save();
  ctx.beginPath();
  ctx.rect(spanL - 6, deckY - 50, spanW + 12, 54);
  ctx.clip();

  const trainX = spanL - 120 + ((t * 320) % (spanW + 240));
  const trainY = deckY - 26;

  // Volumetric headlight cone
  const beam = ctx.createLinearGradient(trainX + 108, trainY + 12, trainX + 185, trainY + 12);
  beam.addColorStop(0, pal.mid0);
  beam.addColorStop(1, `${pal.mid0}00`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(trainX + 106, trainY + 6);
  ctx.lineTo(trainX + 185, trainY - 12);
  ctx.lineTo(trainX + 185, trainY + 30);
  ctx.lineTo(trainX + 106, trainY + 18);
  ctx.closePath();
  ctx.fill();

  // Articulated sleek locomotive body
  ctx.fillStyle = pal.main;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(trainX, trainY + 24);
  ctx.lineTo(trainX, trainY + 2);
  ctx.lineTo(trainX + 92, trainY + 2);
  ctx.quadraticCurveTo(trainX + 114, trainY + 4, trainX + 118, trainY + 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  for (let w = 0; w < 5; w += 1) {
    ctx.fillRect(trainX + 8 + w * 17, trainY + 7, 11, 8);
  }

  // Billowing steam puffs trailing behind locomotive
  for (let p = 0; p < 5; p += 1) {
    const px = trainX - 10 - p * 16;
    const py = trainY - 4 - p * 5 + Math.sin(t * 14 + p) * 4;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.85 - p * 0.15;
    ctx.beginPath();
    ctx.arc(px, py, 6 + p * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// ============================================================================
// 10. KINETIC CABINET (16 Multi-Aesthetic Hyper-Animated Worlds for Emblems A/B)
// ============================================================================
function renderKineticCabinet(ctx, s, desc, t) {
  const pal = desc.palette;
  const cx = s * 0.5;
  const cy = s * 0.5;
  const fgInk = pal.ink;

  switch (desc.cabinetId) {
    case 'butterfly': {
      const bx = cx + Math.sin(t * 4.8) * 34;
      const by = cy + Math.cos(t * 6.4) * 26;
      const wing = 0.22 + 0.78 * Math.abs(Math.sin(t * 20));
      for (let i = 0; i < 14; i += 1) {
        const pt = t - i * 0.04;
        ctx.fillStyle = i % 2 === 0 ? pal.main : pal.mid0;
        ctx.globalAlpha = (1 - i / 14) * 0.85;
        ctx.beginPath();
        ctx.arc(cx + Math.sin(pt * 4.8) * 34, cy + Math.cos(pt * 6.4) * 26, 4.2 - i * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.cos(t * 4.8) * 0.45);
      for (const side of [-1, 1]) {
        ctx.fillStyle = pal.main;
        ctx.strokeStyle = fgInk;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(side * 25 * wing, -14, 28 * wing, 20, side * 0.4, 0, Math.PI * 2);
        ctx.ellipse(side * 19 * wing, 15, 20 * wing, 15, -side * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = fgInk;
      ctx.fillRect(-3.5, -24, 7, 48);
      ctx.restore();
      break;
    }

    case 'planet': {
      const tilt = -0.35 + Math.sin(t * 3.2) * 0.16;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.ellipse(0, 0, 76, 22, 0, Math.PI, Math.PI * 2); ctx.stroke();
      const pg = ctx.createRadialGradient(-14, -14, 4, 0, 0, 44);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.42, pal.mid0);
      pg.addColorStop(1, pal.ink);
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = pal.mid0;
      ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 76, 22, 0, 0, Math.PI); ctx.stroke();
      const ma = t * 6.4;
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(Math.cos(ma) * 78, Math.sin(ma) * 26, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'balloon': {
      const bx = cx + Math.sin(t * 3.8) * 16;
      const by = cy - 8 + Math.cos(t * 5.2) * 14;
      ctx.save();
      ctx.translate(bx, by);
      ctx.strokeStyle = fgInk; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-14, 32); ctx.lineTo(-10, 54); ctx.moveTo(14, 32); ctx.lineTo(10, 54); ctx.stroke();
      ctx.fillStyle = fgInk; ctx.fillRect(-13, 52, 26, 15);
      ctx.fillStyle = pal.mid0;
      ctx.beginPath(); ctx.arc(0, 42, 6 + Math.abs(Math.sin(t * 20)) * 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.main; ctx.strokeStyle = fgInk; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, -10, 42, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.lineTo(15, 34); ctx.lineTo(-15, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, -10, 16, 41, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'clockwork': {
      const drawGear = (gx, gy, r, teeth, rot, col) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i += 1) {
          const a = (i * Math.PI) / teeth;
          const rad = i % 2 === 0 ? r : r - 10;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawGear(cx - 24, cy - 16, 46, 10, t * 4.2, pal.main);
      drawGear(cx + 34, cy + 26, 36, 8, -t * 5.25 + 0.4, pal.mid0);
      drawGear(cx + 38, cy - 42, 24, 6, -t * 7.0, pal.ink);
      break;
    }

    case 'wave': {
      const shift = Math.sin(t * 7.2) * 14;
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(s * 0.16, s * 0.74);
      ctx.bezierCurveTo(s * 0.24, s * 0.18 + shift, s * 0.68, s * 0.16 + shift, s * 0.74, s * 0.48);
      ctx.bezierCurveTo(s * 0.62, s * 0.34, s * 0.46, s * 0.46, s * 0.56, s * 0.68);
      ctx.quadraticCurveTo(s * 0.72, s * 0.78, s * 0.84, s * 0.72);
      ctx.quadraticCurveTo(s * 0.50, s * 0.88, s * 0.16, s * 0.74);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      for (let i = 0; i < 16; i += 1) {
        const p = (t * 2.9 + i * 0.062) % 1;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = pal.main;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(s * 0.64 + p * 44 + Math.cos(i) * 10, s * 0.42 - Math.sin(p * Math.PI) * 34 + p * 34, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'volcano': {
      for (let i = 0; i < 18; i += 1) {
        const p = (t * 2.4 + i * 0.055) % 1;
        const vx = ((i % 2 === 0 ? 1 : -1) * (14 + (i % 5) * 14));
        ctx.fillStyle = i % 2 === 0 ? pal.mid0 : pal.main;
        ctx.globalAlpha = 1 - p * 0.85;
        ctx.beginPath();
        ctx.arc(cx + vx * p, s * 0.46 - Math.sin(p * Math.PI) * 76 + p * 36, 5.0 * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.ink; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(s * 0.20, s * 0.82); ctx.lineTo(cx - 20, s * 0.46); ctx.lineTo(cx + 20, s * 0.46); ctx.lineTo(s * 0.80, s * 0.82);
      ctx.quadraticCurveTo(cx, s * 0.88, s * 0.20, s * 0.82);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = pal.mid0; ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(cx - 6, s * 0.46); ctx.quadraticCurveTo(cx - 14 + Math.sin(t * 11) * 4, s * 0.64, cx - 22, s * 0.80);
      ctx.moveTo(cx + 8, s * 0.46); ctx.quadraticCurveTo(cx + 16, s * 0.66, cx + 26, s * 0.80);
      ctx.stroke();
      break;
    }

    case 'dolphin': {
      const a = t * 5.8;
      const dx = cx + Math.cos(a) * 52;
      const dy = cy + Math.sin(a) * 46;
      ctx.strokeStyle = pal.mid0; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.arc(cx, cy, 52, a - 1.4, a); ctx.stroke();
      ctx.save();
      ctx.translate(dx, dy); ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = pal.ink; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(32, 0); ctx.quadraticCurveTo(8, -17, -24, -4);
      ctx.lineTo(-36, -15); ctx.lineTo(-28, 0); ctx.lineTo(-36, 15); ctx.lineTo(-22, 6);
      ctx.quadraticCurveTo(8, 13, 32, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'rocket': {
      ctx.save();
      ctx.translate(cx + Math.sin(t * 22) * 3.5, cy - 6 + Math.sin(t * 6) * 14);
      const flameH = 44 + Math.sin(t * 36) * 18;
      ctx.fillStyle = pal.mid0;
      ctx.beginPath(); ctx.moveTo(-15, 32); ctx.lineTo(0, 32 + flameH); ctx.lineTo(15, 32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(0, -54); ctx.quadraticCurveTo(21, -22, 17, 32); ctx.lineTo(-17, 32); ctx.quadraticCurveTo(-21, -22, 0, -54); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.main; ctx.beginPath(); ctx.arc(0, -12, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    }

    case 'galleon': {
      const rock = Math.sin(t * 5.2) * 0.22;
      const bob = Math.cos(t * 5.2) * 9;
      ctx.save();
      ctx.translate(cx, cy + 12 + bob); ctx.rotate(rock);
      ctx.strokeStyle = fgInk; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -64); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = fgInk; ctx.lineWidth = 2.4;
      const billow = 22 + Math.sin(t * 9) * 8;
      ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(billow, -32, 4, -8); ctx.lineTo(-28, -10); ctx.quadraticCurveTo(-10, -34, 0, -60); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.main; ctx.beginPath(); ctx.moveTo(-44, 8); ctx.lineTo(48, 8); ctx.lineTo(34, 32); ctx.lineTo(-32, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'crane': {
      const flap = Math.sin(t * 14.0);
      ctx.save();
      ctx.translate(cx + Math.sin(t * 4.2) * 18, cy + Math.cos(t * 5.4) * 14);
      ctx.rotate(Math.sin(t * 4.2) * 0.22);
      ctx.fillStyle = pal.main; ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(54, -10); ctx.lineTo(14, 10); ctx.lineTo(-52, -22); ctx.lineTo(-18, 20); ctx.lineTo(26, 20);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(16, -54 * flap - 8); ctx.lineTo(32, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'flame': {
      for (let i = 0; i < 4; i += 1) {
        const sway = Math.sin(t * (12 + i * 2.5) + i) * 14;
        const h = s * (0.54 - i * 0.10) + Math.sin(t * 16 + i) * 14;
        ctx.fillStyle = i === 0 ? pal.ink : (i === 1 ? pal.main : (i === 2 ? pal.mid0 : '#ffffff'));
        ctx.beginPath();
        ctx.moveTo(cx - (44 - i * 9), s * 0.78);
        ctx.quadraticCurveTo(cx - 24 + sway * 0.5, s * 0.52, cx + sway, s * 0.78 - h);
        ctx.quadraticCurveTo(cx + 24 + sway * 0.5, s * 0.52, cx + (44 - i * 9), s * 0.78);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'stag': {
      const leap = Math.abs(Math.sin(t * 7.2));
      const stride = Math.sin(t * 14.4);
      ctx.save();
      ctx.translate(cx, cy + 14 - leap * 28);
      ctx.rotate(-0.22 + leap * 0.34);
      ctx.fillStyle = pal.ink; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 36, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, -6); ctx.lineTo(40, -30); ctx.lineTo(52, -24); ctx.lineTo(34, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = pal.main; ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(40, -30); ctx.lineTo(36, -54); ctx.moveTo(38, -42); ctx.lineTo(50, -52);
      ctx.stroke();
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 4.8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, 10); ctx.lineTo(32 + stride * 22, 42);
      ctx.moveTo(-22, 10); ctx.lineTo(-32 - stride * 22, 42);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'maelstrom': {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 4.4);
      for (let arm = 0; arm < 5; arm += 1) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        for (let r = 8; r < 86; r += 4) {
          const a = r * 0.068;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (r === 8) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = arm % 2 === 0 ? pal.main : pal.ink;
        ctx.lineWidth = 4.4;
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'compass': {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = pal.main; ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.rotate(Math.sin(t * 4.8) * 1.45 + t * 2.2);
      ctx.fillStyle = pal.main; ctx.strokeStyle = pal.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(15, 0); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.ink;
      ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(15, 0); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'rainpond': {
      for (let i = 0; i < 8; i += 1) {
        const p = (t * 1.85 + i * 0.125) % 1;
        const rx = s * (0.28 + ((i * 29) % 44) / 100);
        const ry = s * (0.30 + ((i * 41) % 40) / 100);
        ctx.strokeStyle = i % 2 === 0 ? pal.main : pal.ink;
        ctx.globalAlpha = (1 - p) * 0.95;
        ctx.lineWidth = 3.5 * (1 - p * 0.45);
        ctx.beginPath();
        ctx.ellipse(rx, ry, 8 + p * 48, 4 + p * 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    default: {
      const ax = cx + Math.sin(t * 3.2) * 32;
      const ay = cy - 6 + Math.cos(t * 4.8) * 16;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(0, 0, 50, 23, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.main; ctx.fillRect(-14, 23, 28, 11);
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 4;
      const prop = Math.sin(t * 36) * 18;
      ctx.beginPath(); ctx.moveTo(-54, -prop); ctx.lineTo(-54, prop); ctx.stroke();
      ctx.restore();
      break;
    }
  }
}

// 11. CASCADING PRISM ARCADE BLOCKS — Standalone Floating Faceted Polyomino
function renderArcadeTetris(ctx, s, desc, t) {
  const pal = desc.palette;
  const blocks = desc.blocks || TETRIS_SHAPES_GRID.tetris_t;
  let maxX = 0; let maxY = 0;
  for (const [bx, by] of blocks) {
    if (bx > maxX) maxX = bx;
    if (by > maxY) maxY = by;
  }
  const cell = s * 0.16;
  const totalW = (maxX + 1) * cell;
  const totalH = (maxY + 1) * cell;
  const ox = (s - totalW) * 0.5;
  const oy = (s - totalH) * 0.5 + Math.sin(t * 7.5) * 18;

  for (const [bx, by] of blocks) {
    const x = ox + bx * cell;
    const y = oy + by * cell;
    ctx.fillStyle = pal.main;
    ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 5, y + 5, cell - 10, 7);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
  }
}

// 12. SUNLIT ROSE WINDOW STAINED-GLASS VORONOI (Standalone Crystalline Star Cluster)
function renderLivingVoronoi(ctx, s, desc, t) {
  const rng = createLehmerRng(desc.seed || 42);
  const count = Math.min(8, Math.max(5, desc.cellCount || 7));
  const sites = [];
  for (let i = 0; i < count; i += 1) {
    const bx = 0.24 + rng() * 0.52;
    const by = 0.24 + rng() * 0.52;
    const fx = 2.4 + rng() * 2.8;
    const fy = 2.4 + rng() * 2.8;
    const ph = rng() * Math.PI * 2;
    const hue = Math.floor(rng() * 360);
    const sat = 82 + Math.floor(rng() * 16);
    const lit = 54 + Math.floor(rng() * 20);
    sites.push({
      x: (bx + 0.16 * Math.sin(t * fx + ph)) * s,
      y: (by + 0.16 * Math.cos(t * fy + ph * 1.3)) * s,
      col: hslToHex((hue + t * 44) % 360, sat, lit),
      hi: hslToHex((hue + t * 44) % 360, sat, Math.min(95, lit + 26)),
    });
  }

  const clipPoly = (poly, px, py, qx, qy) => {
    const mx = (px + qx) * 0.5;
    const my = (py + qy) * 0.5;
    const nx = qx - px;
    const ny = qy - py;
    const inside = (pt) => (pt[0] - mx) * nx + (pt[1] - my) * ny <= 0;
    const out = [];
    for (let i = 0; i < poly.length; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const aIn = inside(a);
      const bIn = inside(b);
      if (aIn && bIn) out.push(b);
      else if (aIn && !bIn) {
        const da = (a[0] - mx) * nx + (a[1] - my) * ny;
        const db = (b[0] - mx) * nx + (b[1] - my) * ny;
        const f = da / (da - db);
        out.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]);
      } else if (!aIn && bIn) {
        const da = (a[0] - mx) * nx + (a[1] - my) * ny;
        const db = (b[0] - mx) * nx + (b[1] - my) * ny;
        const f = da / (da - db);
        out.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]);
        out.push(b);
      }
    }
    return out;
  };

  // Clip facets to a rotating 14-point crystalline star silhouette (never a circle or box)
  const cx = s * 0.5;
  const cy = s * 0.5;
  ctx.save();
  ctx.beginPath();
  const points = 14;
  for (let i = 0; i < points; i += 1) {
    const ang = t * 0.85 + (i / points) * Math.PI * 2;
    const r = i % 2 === 0
      ? s * (0.41 + 0.03 * Math.sin(t * 4 + i))
      : s * (0.26 + 0.03 * Math.cos(t * 3.5 + i));
    const px = cx + Math.cos(ang) * r;
    const py = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.clip();

  for (let i = 0; i < sites.length; i += 1) {
    let poly = [[0, 0], [s, 0], [s, s], [0, s]];
    for (let j = 0; j < sites.length; j += 1) {
      if (i === j) continue;
      poly = clipPoly(poly, sites[i].x, sites[i].y, sites[j].x, sites[j].y);
      if (poly.length === 0) break;
    }
    if (poly.length >= 3) {
      const grad = ctx.createRadialGradient(sites[i].x, sites[i].y, 3, sites[i].x, sites[i].y, s * 0.36);
      grad.addColorStop(0, sites[i].hi);
      grad.addColorStop(1, sites[i].col);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let k = 1; k < poly.length; k += 1) ctx.lineTo(poly[k][0], poly[k][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 13. KINETIC SILK RIBBON FILM (Standalone Watercolor Silk Ribbons & Spinning Rose Curve)
function renderLivingGenerative(ctx, s, desc, t) {
  const rng = createLehmerRng(desc.seed || 101);
  const h0 = Math.floor(rng() * 360);
  const h1 = (h0 + 115 + Math.floor(rng() * 90)) % 360;
  const h2 = (h1 + 95 + Math.floor(rng() * 80)) % 360;
  const c1 = hslToHex(h1, 88, 46);
  const c2 = hslToHex(h2, 92, 52);
  const c3 = hslToHex(h0, 86, 56);

  // Flowing standalone tapered silk ribbons (zero background fill)
  ctx.lineCap = 'round';
  for (let w = 0; w < 4; w += 1) {
    const wy = s * (0.24 + w * 0.175);
    ctx.beginPath();
    const xStart = s * 0.14;
    const xEnd = s * 0.86;
    for (let x = xStart; x <= xEnd; x += 7) {
      const u = (x - xStart) / (xEnd - xStart);
      const env = Math.sin(u * Math.PI);
      const y = wy + Math.sin(x * 0.048 - t * (6.8 + w * 1.1) + w * 1.9) * (24 * env);
      if (x === xStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = w % 2 === 0 ? c1 : c2;
    ctx.lineWidth = 8.5;
    ctx.globalAlpha = 0.82;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const petals = 3 + Math.floor(rng() * 4);
  ctx.save();
  ctx.translate(s * 0.5, s * 0.5);
  ctx.rotate(t * 3.8);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = `${c3}dd`;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (let i = 0; i <= 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    const rad = s * (0.18 + 0.14 * Math.cos(petals * a + t * 6.5));
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// 14. PRISMATIC RIBBON CONSTELLATION (Standalone Color-Only / Dual-Channel Motion)
function renderChromaticNebula(ctx, s, desc, t) {
  const pal = desc.palette;
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Interlaced standalone Lissajous ribbons (no disc, no orb, no box)
  ctx.lineCap = 'round';
  for (let strand = 0; strand < 3; strand += 1) {
    const phase = strand * 2.094;
    ctx.beginPath();
    for (let i = 0; i <= 48; i += 1) {
      const u = (i / 48) * Math.PI * 2;
      const x = cx + Math.sin(2 * u + t * 3.2 + phase) * s * 0.30;
      const y = cy + Math.sin(3 * u - t * 2.6 + phase * 0.7) * s * 0.27;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = strand === 0 ? pal.main : strand === 1 ? pal.mid1 : pal.bright;
    ctx.lineWidth = strand === 0 ? 10 : 6.5;
    ctx.globalAlpha = strand === 0 ? 0.92 : 0.78;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Sculpted crystalline core diamond + orbiting sparks
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 2.4);
  const cr = s * (0.11 + 0.025 * Math.sin(t * 5.2));
  ctx.fillStyle = pal.main;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -cr * 1.35);
  ctx.lineTo(cr, 0);
  ctx.lineTo(0, cr * 1.35);
  ctx.lineTo(-cr, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 14; i += 1) {
    const a = t * 3.8 + (i * Math.PI * 2) / 14;
    const r = s * (0.16 + 0.18 * Math.sin(t * 4.5 + i * 1.1));
    ctx.fillStyle = i % 2 === 0 ? pal.ink : '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, i % 2 === 0 ? 3.8 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Renders one pure standalone transparent-background animation frame at `timeSec`.
 * Zero cube casing, zero circular disc, zero spherical orb/corona — the artwork lives
 * freely inside the morphed 3D cell compartment deformed in lockstep with the outer grid.
 */
export function drawVideoSceneFrame(ctx, size, descriptor, timeSec) {
  if (!ctx || !descriptor) return;
  const s = size;
  const half = s * 0.5;
  const pal = descriptor.palette || SCENE_PALETTES.inner;
  const t = Number(timeSec) || 0;

  ctx.save();
  ctx.clearRect(0, 0, s, s);

  // Fill the conformal cell slice generously while keeping the outer safety-guard fade intact
  ctx.save();
  ctx.translate(half, half);
  ctx.scale(1.16, 1.16);
  ctx.translate(-half, -half);

  switch (descriptor.sceneType) {
    case 'flock':
      renderFlock(ctx, s, pal, t);
      break;
    case 'jellyfish':
      renderJellyfish(ctx, s, pal, t);
      break;
    case 'pendulum':
      renderPendulum(ctx, s, pal, t);
      break;
    case 'waterfall':
      renderWaterfall(ctx, s, pal, t);
      break;
    case 'whale':
      renderWhale(ctx, s, pal, t);
      break;
    case 'windmill':
      renderWindmill(ctx, s, pal, t);
      break;
    case 'koi':
      renderKoi(ctx, s, pal, t);
      break;
    case 'phoenix':
      renderPhoenix(ctx, s, pal, t);
      break;
    case 'train':
      renderTrain(ctx, s, pal, t);
      break;
    case 'kinetic-cabinet':
      renderKineticCabinet(ctx, s, descriptor, t);
      break;
    case 'arcade-tetris':
      renderArcadeTetris(ctx, s, descriptor, t);
      break;
    case 'living-voronoi':
      renderLivingVoronoi(ctx, s, descriptor, t);
      break;
    case 'living-generative':
      renderLivingGenerative(ctx, s, descriptor, t);
      break;
    default:
      renderChromaticNebula(ctx, s, descriptor, t);
      break;
  }
  ctx.restore();

  // Ultra-soft outer safety-guard fade only near the UV rim (0.45s -> 0.498s)
  // so no stray tail/spark ever hard-clips at the conformal cell boundary.
  ctx.globalCompositeOperation = 'destination-in';
  const guard = ctx.createRadialGradient(half, half, s * 0.45, half, half, s * 0.498);
  guard.addColorStop(0, 'rgba(255,255,255,1)');
  guard.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = guard;
  ctx.fillRect(0, 0, s, s);
  ctx.restore();
}

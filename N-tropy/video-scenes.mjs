/**
 * Procedural Real-Time Frameless Cinema Engine for N-tropy.
 *
 * Renders un-boxed, alpha-feathered, hyper-animated 60fps miniature worlds
 * spanning a rich spectrum of visual aesthetics (Sunlit Watercolor, Porcelain
 * Botanical, Alabaster Fresco, Ukiyo-e Daylight, Coral Gouache, Origami Meadow,
 * Luminous Lagoon, Stained Sunburst, and Twilight Electric — never monotonous
 * dark-only boxes!).
 *
 * Every world floats freely in 3D space with zero cube walls and pairs its
 * unmistakable choreography with a vivid chromatic aura halo + color-coded
 * pigment harmony so Color (F) and Scene (J) remain 100% independently crisp
 * on both Cathedral White and Night Nave themes.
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
// FRAMELESS FLOATING PORTAL BACKDROPS & CHROMATIC AURA CORONA (NO CUBE WALLS!)
// ============================================================================

/**
 * Paints a vivid, soft chromatic radial aura behind the un-boxed floating scene
 * so Color (F) reads effortlessly at a glance without any square box border.
 */
function drawFloatingAuraBackdrop(ctx, s, pal, t, transparent) {
  const half = s * 0.5;
  const auraR = s * 0.495;
  const pulse = 1 + Math.sin(t * 6.5) * 0.025;

  // Soft outer radial color bloom fading cleanly to pure transparent alpha
  const bloom = ctx.createRadialGradient(half, half, s * 0.30, half, half, auraR * pulse);
  bloom.addColorStop(0, `${pal.frame}${transparent ? '99' : 'dd'}`);
  bloom.addColorStop(0.55, `${pal.glow}${transparent ? '44' : '77'}`);
  bloom.addColorStop(0.84, `${pal.pastel1}28`);
  bloom.addColorStop(1, `${pal.frame}00`);
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(half, half, auraR, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Paints mood-distinct interior atmosphere inside the circular floating portal.
 * Supports bright watercolor, porcelain ivory, alabaster marble, sunlit gouache,
 * vivid lagoon, sunburst gold, and selective twilight drama.
 */
function drawMoodGround(ctx, s, pal, t, mood = 'sunlit-watercolor') {
  const half = s * 0.5;

  if (mood === 'porcelain-botanical') {
    const g = ctx.createRadialGradient(half * 0.85, half * 0.78, 8, half, half, s * 0.48);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, pal.pastel0);
    g.addColorStop(1, pal.pastel1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return;
  }

  if (mood === 'alabaster-fresco') {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#fffef9');
    g.addColorStop(0.52, pal.pastel0);
    g.addColorStop(1, pal.pastel1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    // Warm cathedral zenith light halo
    const sun = ctx.createRadialGradient(half, s * 0.22, 6, half, s * 0.25, s * 0.52);
    sun.addColorStop(0, 'rgba(255, 250, 224, 0.92)');
    sun.addColorStop(1, 'rgba(255, 250, 224, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, s, s);
    return;
  }

  if (mood === 'sunlit-watercolor' || mood === 'origami-meadow') {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, pal.pastel0);
    g.addColorStop(0.52, pal.pastel1);
    g.addColorStop(1, pal.mid0);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    // Drifting sunlit watercolor bloom
    const bx = half + Math.sin(t * 2.6) * s * 0.16;
    const by = s * 0.32 + Math.cos(t * 2.1) * s * 0.08;
    const wash = ctx.createRadialGradient(bx, by, 6, bx, by, s * 0.45);
    wash.addColorStop(0, 'rgba(255,255,255,0.88)');
    wash.addColorStop(0.6, `${pal.pastel0}44`);
    wash.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, s, s);
    return;
  }

  if (mood === 'ukiyoe-daylight' || mood === 'coral-gouache') {
    const g = ctx.createLinearGradient(0, 0, s * 0.25, s);
    g.addColorStop(0, '#fffef7');
    g.addColorStop(0.38, pal.pastel1);
    g.addColorStop(0.78, pal.mid0);
    g.addColorStop(1, pal.mid1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return;
  }

  if (mood === 'luminous-lagoon') {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, pal.pastel1);
    g.addColorStop(0.42, pal.mid0);
    g.addColorStop(1, pal.main);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    // Shimmering sunlit caustic rays from surface above
    for (let i = 0; i < 5; i += 1) {
      const rx = s * (0.14 + i * 0.18) + Math.sin(t * 3.4 + i) * 16;
      const rg = ctx.createLinearGradient(rx, 0, rx - 30, s * 0.9);
      rg.addColorStop(0, 'rgba(255,255,255,0.68)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx - 10, 0); ctx.lineTo(rx + 14, 0);
      ctx.lineTo(rx - 18, s); ctx.lineTo(rx - 42, s);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  if (mood === 'stained-sunburst') {
    const g = ctx.createRadialGradient(half, half, 6, half, half, s * 0.5);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.32, pal.pastel1);
    g.addColorStop(0.72, pal.mid0);
    g.addColorStop(1, pal.main);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return;
  }

  // Selective dramatic mood ('twilight-electric'): luminous dusk, never pitch-black
  const g = ctx.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0, pal.dark0);
  g.addColorStop(0.55, pal.dark1);
  g.addColorStop(1, pal.main);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
}

/**
 * Draws an airy, un-boxed ethereal chromatic shimmer & drifting kinetic motes
 * floating freely around the alpha-feathered world (zero rigid cube or hard coin rim!).
 */
function drawFloatingCorona(ctx, s, pal, t, transparent) {
  const half = s * 0.5;
  const r = s * 0.425;

  ctx.save();
  // Soft breathing chromatic veil (no heavy closed sticker border!)
  const halo = ctx.createRadialGradient(half, half, r * 0.72, half, half, s * 0.495);
  halo.addColorStop(0, `${pal.frame}00`);
  halo.addColorStop(0.55, `${pal.frame}${transparent ? '24' : '44'}`);
  halo.addColorStop(0.78, `${pal.glow}${transparent ? '14' : '2c'}`);
  halo.addColorStop(1, `${pal.frame}00`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(half, half, s * 0.495, 0, Math.PI * 2);
  ctx.fill();

  // Twin graceful broken specular energy filaments gliding around the floating cloud
  const a0 = t * 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = pal.frame;
  ctx.globalAlpha = transparent ? 0.45 : 0.78;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(half, half, r, a0, a0 + 1.15);
  ctx.stroke();

  ctx.strokeStyle = pal.glow;
  ctx.globalAlpha = transparent ? 0.35 : 0.65;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(half, half, r + 3, a0 + Math.PI, a0 + Math.PI + 0.95);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(half, half, r - 2, -a0 * 0.85, -a0 * 0.85 + 0.65);
  ctx.stroke();

  // Dancing free-floating chromatic motes & diamond glints breaking into open 3D space!
  for (let i = 0; i < 10; i += 1) {
    const ang = t * (1.9 + (i % 3) * 0.55) + (i * Math.PI * 2) / 10;
    const dist = r + 3 + Math.sin(t * 7.8 + i * 1.9) * 7;
    const px = half + Math.cos(ang) * dist;
    const py = half + Math.sin(ang) * dist;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? pal.frame : pal.mid0;
    ctx.globalAlpha = 0.68 + 0.32 * Math.sin(t * 9.5 + i);
    ctx.beginPath();
    ctx.arc(px, py, i % 3 === 0 ? 2.8 : 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// 9 SIGNATURE LIVING CINEMA WORLDS (HYPER-ANIMATED & MULTI-AESTHETIC!)
// ============================================================================

// 1. SWALLOW MURMURATION — Sunlit Sky Watercolor (Bright & Sweeping)
function renderFlock(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'sunlit-watercolor');

  // Sweeping sunlit watercolor clouds racing horizontally
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let c = 0; c < 5; c += 1) {
    const cx = ((t * (110 + c * 28) + c * 68) % (s + 110)) - 55;
    const cy = s * (0.2 + c * 0.14) + Math.sin(t * 3 + c) * 6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 38 + (c % 2) * 14, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweeping luminous golden sun-ribbons & wind trails
  ctx.lineCap = 'round';
  for (let r = 0; r < 4; r += 1) {
    ctx.beginPath();
    const y0 = s * (0.24 + r * 0.18);
    for (let x = 16; x <= s - 16; x += 8) {
      const y = y0 + Math.sin(x * 0.048 - t * 10.5 + r * 1.9) * 18;
      if (x === 16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = r % 2 === 0 ? 'rgba(255,255,255,0.85)' : `${pal.main}66`;
    ctx.lineWidth = r % 2 === 0 ? 3.2 : 2.2;
    ctx.stroke();
  }

  // 9 vigorously banking, diving & wheeling swallows in crisp ink + pure pigment!
  const birds = [
    { ox: 0.0, oy: -0.06, sc: 1.32, ph: 0.0 },
    { ox: -0.22, oy: 0.06, sc: 1.12, ph: 0.65 },
    { ox: 0.22, oy: -0.16, sc: 1.05, ph: 1.3 },
    { ox: -0.14, oy: 0.20, sc: 0.95, ph: 1.95 },
    { ox: 0.18, oy: 0.14, sc: 1.06, ph: 2.6 },
    { ox: -0.30, oy: -0.12, sc: 0.85, ph: 3.25 },
    { ox: 0.28, oy: 0.02, sc: 0.88, ph: 3.9 },
    { ox: -0.04, oy: -0.24, sc: 0.82, ph: 4.55 },
    { ox: 0.06, oy: 0.24, sc: 0.80, ph: 5.2 },
  ];

  for (let idx = 0; idx < birds.length; idx += 1) {
    const b = birds[idx];
    const bx = s * (0.5 + b.ox * 0.68 + Math.sin(t * 4.4 + b.ph) * 0.30);
    const by = s * (0.5 + b.oy * 0.68 + Math.cos(t * 5.2 + b.ph * 1.2) * 0.22);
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
    ctx.quadraticCurveTo(-11, -21 * flap - 4, -25, -13 * flap);
    ctx.quadraticCurveTo(-12, 3, -4, 6);
    ctx.lineTo(-9, 17);
    ctx.lineTo(0, 10);
    ctx.lineTo(9, 17);
    ctx.lineTo(4, 6);
    ctx.quadraticCurveTo(12, 3, 25, -13 * flap);
    ctx.quadraticCurveTo(11, -21 * flap - 4, 0, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// 2. ABYSSAL MEDUSAE — Luminous Sunlit Reef Lagoon (Radiant Aqua/Chroma, Twin Pulsing Jellyfish)
function renderJellyfish(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'luminous-lagoon');

  // Rapid streams of sparkling rising bubbles
  for (let i = 0; i < 24; i += 1) {
    const p = (t * 1.35 + i * 0.043) % 1;
    const bx = s * (0.14 + ((i * 37) % 72) / 100) + Math.sin(t * 8 + i) * 10;
    const by = s * (1.02 - p * 1.08);
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, 2.2 + (i % 4) * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const drawMedusa = (ox, oy, sc, phaseOffset) => {
    const pulse = Math.sin(t * 8.2 + phaseOffset);
    const swimY = oy - pulse * 18 * sc + Math.sin(t * 2.8 + phaseOffset) * 10;
    const swayX = ox + Math.sin(t * 3.8 + phaseOffset) * 24 * sc;
    const bellW = 46 * sc * (1 - pulse * 0.22);
    const bellH = 34 * sc * (1 + pulse * 0.24);

    // 7 rapidly whipping silk tentacles
    for (let k = -3; k <= 3; k += 1) {
      const tx0 = swayX + k * (bellW * 0.24);
      const ty0 = swimY + bellH * 0.22;
      const len = (88 - Math.abs(k) * 9) * sc;
      ctx.beginPath();
      ctx.moveTo(tx0, ty0);
      for (let step = 1; step <= 14; step += 1) {
        const f = step / 14;
        const wave = Math.sin(f * 8.5 - t * 14.5 + k * 0.9 + phaseOffset) * (6 + f * 22) * sc;
        ctx.lineTo(tx0 + wave, ty0 + f * len);
      }
      ctx.strokeStyle = k % 2 === 0 ? '#ffffff' : pal.pastel0;
      ctx.lineWidth = (k === 0 ? 3.4 : 2.2) * sc;
      ctx.globalAlpha = 0.92 - Math.abs(k) * 0.08;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Opalescent sunlit translucent bell
    ctx.save();
    ctx.translate(swayX, swimY);
    const bg = ctx.createRadialGradient(0, -bellH * 0.35, 2, 0, 0, bellW * 1.15);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.5, pal.pastel1);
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
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6 * sc;
    ctx.stroke();
    ctx.restore();
  };

  drawMedusa(s * 0.34, s * 0.50, 0.56, 2.2);
  drawMedusa(s * 0.55, s * 0.40, 1.04, 0.0);
}

// 3. CATHEDRAL PENDULUM — Bright Alabaster & Gilded Marble Fresco (Rich Kinetic Orrery)
function renderPendulum(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'alabaster-fresco');
  const pivotX = s * 0.5;
  const pivotY = s * 0.17;
  const armLen = s * 0.55;

  // Radiant cathedral fresco fan-rays pulsing behind the astrolabe
  ctx.save();
  ctx.translate(s * 0.5, s * 0.50);
  for (let i = 0; i < 12; i += 1) {
    const ang = t * 0.55 + (i * Math.PI * 2) / 12;
    ctx.fillStyle = i % 2 === 0 ? `${pal.pastel1}aa` : `${pal.mid0}33`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, s * 0.44, ang, ang + 0.16);
    ctx.closePath();
    ctx.fill();
  }
  // Counter-spinning engraved brass astrolabe rings with cardinal jewel ticks
  ctx.rotate(t * 1.8);
  ctx.strokeStyle = `${pal.main}77`;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let k = 0; k < 6; k += 1) {
    const ka = (k * Math.PI * 2) / 6;
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.arc(Math.cos(ka) * s * 0.34, Math.sin(ka) * s * 0.34, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(-t * 3.8);
  ctx.strokeStyle = `${pal.ink}55`;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Harmonic counter-swinging secondary brass bob for vivid kinetic parallax
  const maxAng = 1.05;
  const angle = Math.sin(t * 6.2) * maxAng;
  const subAng = -Math.sin(t * 6.2 + 0.55) * 0.78;
  const subX = pivotX + Math.sin(subAng) * (armLen * 0.64);
  const subY = pivotY + Math.cos(subAng) * (armLen * 0.64);
  ctx.strokeStyle = `${pal.main}88`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(subX, subY);
  ctx.stroke();
  ctx.fillStyle = pal.mid0;
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 1.8;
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
    ctx.globalAlpha = (1 - k / 13) * 0.66;
    ctx.beginPath();
    ctx.arc(bx, by, 22 - k * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const bobX = pivotX + Math.sin(angle) * armLen;
  const bobY = pivotY + Math.cos(angle) * armLen;

  // Bursting gilded sparks flung off pendulum bob
  for (let p = 0; p < 12; p += 1) {
    const ph = (t * 2.8 + p * 0.083) % 1;
    const spX = bobX + Math.cos(angle + p * 0.65) * ph * 38;
    const spY = bobY + Math.sin(angle + p * 0.65) * ph * 38;
    ctx.fillStyle = p % 2 === 0 ? pal.main : pal.ink;
    ctx.globalAlpha = (1 - ph) * 0.9;
    ctx.beginPath();
    ctx.arc(spX, spY, 3.2 * (1 - ph * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crisp ink pendulum rod & architectural rosette pivot
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 4;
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
  const bg = ctx.createRadialGradient(-7, -7, 3, 0, 0, 26);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.35, pal.mid0);
  bg.addColorStop(0.85, pal.main);
  bg.addColorStop(1, pal.ink);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 6.5, -angle, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// 4. PLUNGING CASCADE — Bright Ukiyo-e Woodblock Daylight Waterfall
function renderWaterfall(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'ukiyoe-daylight');

  // Sunlit carved stylized canyon cliffs flanking the bright cascade
  ctx.fillStyle = pal.ink;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(s * 0.34, 0);
  ctx.lineTo(s * 0.27, s * 0.36); ctx.lineTo(s * 0.33, s * 0.72);
  ctx.lineTo(s * 0.22, s); ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(s, 0); ctx.lineTo(s * 0.66, 0);
  ctx.lineTo(s * 0.73, s * 0.40); ctx.lineTo(s * 0.67, s * 0.74);
  ctx.lineTo(s * 0.78, s); ctx.lineTo(s, s);
  ctx.closePath();
  ctx.fill();

  // Sunlit cliff strata lines
  ctx.strokeStyle = pal.pastel1;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(s * 0.34, 0); ctx.lineTo(s * 0.27, s * 0.36); ctx.lineTo(s * 0.33, s * 0.72);
  ctx.moveTo(s * 0.66, 0); ctx.lineTo(s * 0.73, s * 0.40); ctx.lineTo(s * 0.67, s * 0.74);
  ctx.stroke();

  // Brilliant white-and-chroma plunging waterfall column
  const wg = ctx.createLinearGradient(s * 0.30, 0, s * 0.70, 0);
  wg.addColorStop(0, pal.main);
  wg.addColorStop(0.32, '#ffffff');
  wg.addColorStop(0.68, pal.pastel0);
  wg.addColorStop(1, pal.main);
  ctx.fillStyle = wg;
  ctx.fillRect(s * 0.31, 0, s * 0.38, s * 0.84);

  // High-speed cascading torrent ribbons pouring furiously downward
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i += 1) {
    const fx = s * (0.33 + (i / 17) * 0.34);
    const speed = 380 + (i % 4) * 80;
    const fy = ((t * speed + i * 33) % (s * 0.94)) - 30;
    const len = 32 + (i % 3) * 18;
    ctx.strokeStyle = i % 3 === 0 ? pal.main : '#ffffff';
    ctx.lineWidth = i % 2 === 0 ? 5.2 : 3.0;
    ctx.beginPath();
    ctx.moveTo(fx + Math.sin(t * 14 + i) * 3, fy);
    ctx.lineTo(fx, fy + len);
    ctx.stroke();
  }

  // Explosive leaping Hokusai foam clouds & sunlit spray droplets
  for (let m = 0; m < 16; m += 1) {
    const phase = (t * 3.1 + m * 0.065) % 1;
    const dir = (m % 2 === 0 ? 1 : -1) * (0.14 + (m % 5) * 0.075);
    const mx = s * 0.5 + dir * s * phase * 1.45;
    const my = s * 0.80 - Math.sin(phase * Math.PI) * 58;
    const rad = 11 + phase * 19;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 2;
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.95;
    ctx.beginPath();
    ctx.arc(mx, my, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// 5. BREACHING LEVIATHAN — Vibrant Sunlit Gouache Day-Ocean
function renderWhale(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'coral-gouache');
  const seaY = s * 0.64;

  // Spinning bright sunlit sky sunburst behind ocean
  ctx.save();
  ctx.translate(s * 0.5, s * 0.34);
  ctx.rotate(t * 0.9);
  for (let r = 0; r < 10; r += 1) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-10, -140); ctx.lineTo(10, -140); ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Dynamic fast parabolic whale breach!
  const cycle = (t * 1.15) % 1;
  const arcX = s * (0.16 + cycle * 0.68);
  const arcY = seaY - Math.sin(cycle * Math.PI) * s * 0.44 + 14;
  const pitch = (cycle - 0.5) * 2.25;

  // Back painted sea swell
  ctx.beginPath();
  ctx.moveTo(0, s);
  for (let x = 0; x <= s; x += 8) {
    ctx.lineTo(x, seaY - 8 + Math.sin(x * 0.055 - t * 8.5) * 11);
  }
  ctx.lineTo(s, s);
  ctx.closePath();
  ctx.fillStyle = pal.mid1;
  ctx.fill();

  // Bold sculpted whale bursting through the sunlit sky
  ctx.save();
  ctx.translate(arcX, arcY);
  ctx.rotate(pitch);
  const tailKick = Math.sin(t * 20) * 8;

  ctx.fillStyle = pal.ink;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(50, -2);
  ctx.bezierCurveTo(34, -29, -14, -28, -36, -6);
  ctx.lineTo(-58, -20 + tailKick);
  ctx.lineTo(-46, 0);
  ctx.lineTo(-60, 17 + tailKick);
  ctx.lineTo(-34, 9);
  ctx.bezierCurveTo(-8, 24, 30, 20, 50, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bright cream-white pleated whale belly
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.quadraticCurveTo(12, 16, -24, 6);
  ctx.quadraticCurveTo(10, 8, 42, 0);
  ctx.closePath();
  ctx.fill();

  // Swept chromatic pectoral fin
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.moveTo(12, 6);
  ctx.quadraticCurveTo(3, 32, -16, 33);
  ctx.quadraticCurveTo(-2, 18, -2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Explosive leaping sunlit water-spray fountain
  for (let d = 0; d < 20; d += 1) {
    const dp = (t * 2.4 + d * 0.05) % 1;
    const ang = -Math.PI * (0.12 + (d / 20) * 0.76);
    const sx = s * 0.5 + Math.cos(ang) * dp * 96;
    const sy = seaY + Math.sin(ang) * dp * 88 + dp * dp * 58;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = (1 - dp) * 0.96;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.0 + (d % 3) * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Layered rolling gouache foreground waves
  for (let layer = 0; layer < 2; layer += 1) {
    ctx.beginPath();
    ctx.moveTo(0, s);
    for (let x = 0; x <= s; x += 8) {
      ctx.lineTo(x, seaY + layer * 20 + Math.sin(x * 0.055 + t * (9.0 + layer * 2.2) + layer) * 12);
    }
    ctx.lineTo(s, s);
    ctx.closePath();
    ctx.fillStyle = layer === 0 ? pal.main : pal.ink;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

// 6. KINETIC WINDMILL — Bright Pastel Origami Meadow & Swirling Petals
function renderWindmill(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'origami-meadow');

  // Fast drifting paper-cut sunlit clouds
  ctx.fillStyle = '#ffffff';
  for (let c = 0; c < 4; c += 1) {
    const cx = ((t * (125 + c * 30) + c * 74) % (s + 96)) - 48;
    const cy = s * (0.18 + c * 0.10);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling sunlit pastel meadow hills
  ctx.fillStyle = pal.mid0;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.76);
  ctx.quadraticCurveTo(s * 0.5, s * 0.58, s, s * 0.78);
  ctx.lineTo(s, s); ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fill();

  // Crisp bright white-ivory windmill tower with chromatic roof
  const hubX = s * 0.5;
  const hubY = s * 0.43;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(hubX - 17, hubY);
  ctx.lineTo(hubX + 17, hubY);
  ctx.lineTo(hubX + 32, s * 0.88);
  ctx.lineTo(hubX - 32, s * 0.88);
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

  // Blazingly fast 4-blade kinetic turbine sails with motion arcs!
  ctx.save();
  ctx.translate(hubX, hubY);
  // Subtle kinetic speed ring
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.33, t * 5.8, t * 5.8 + Math.PI * 1.8);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.rotate(t * 6.2);
  const bladeLen = s * 0.35;
  for (let b = 0; b < 4; b += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(bladeLen, 0);
    ctx.stroke();

    ctx.fillStyle = b % 2 === 0 ? pal.main : pal.mid1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.rect(14, 3, bladeLen - 16, 19);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    for (let x = 28; x < bladeLen - 6; x += 15) {
      ctx.beginPath();
      ctx.moveTo(x, 3);
      ctx.lineTo(x, 22);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Swirling wind-blown chromatic petals whipping diagonally across the meadow
  for (let i = 0; i < 16; i += 1) {
    const px = ((t * 210 + i * 43) % (s + 40)) - 20;
    const py = ((i * 39 + Math.sin(t * 7 + i) * 28 + t * 55) % s);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(t * 9 + i);
    ctx.fillStyle = i % 2 === 0 ? pal.main : '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// 7. SOLAR KOI POND — Bright Celadon Porcelain & Botanical Ink
function renderKoi(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'porcelain-botanical');
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Expanding concentric chromatic watercolor pond ripples
  for (let r = 0; r < 5; r += 1) {
    const p = (t * 1.35 + r * 0.2) % 1;
    ctx.strokeStyle = r % 2 === 0 ? pal.main : pal.mid0;
    ctx.globalAlpha = (1 - p) * 0.62;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, s * (0.06 + p * 0.42), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Gentle swaying lily pads on outer perimeter
  const pads = [[0.24, 0.25, 16, 0.4], [0.78, 0.74, 15, 2.5], [0.22, 0.76, 13, 1.2]];
  for (const [px, py, pr, ang] of pads) {
    ctx.save();
    ctx.translate(s * px + Math.sin(t * 3 + ang) * 4, s * py + Math.cos(t * 2.5 + ang) * 4);
    ctx.rotate(ang + Math.sin(t * 2.2) * 0.15);
    ctx.fillStyle = `${pal.mid0}88`;
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, pr, 0.35, Math.PI * 2 - 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Twin fast-swimming articulated calico koi chasing in a brisk yin-yang swirl!
  const orbitR = s * 0.23;
  for (let k = 0; k < 2; k += 1) {
    const baseAng = t * 3.9 + k * Math.PI;
    const isInk = k === 1;
    const segs = 10;
    const pts = [];
    for (let i = 0; i < segs; i += 1) {
      const a = baseAng - i * 0.145;
      const wiggle = Math.sin(t * 19 - i * 0.9 + k * Math.PI) * (i * 1.85);
      const rad = orbitR + wiggle;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }

    // Flowing tail fin
    const tTail = pts[segs - 1];
    const tPrev = pts[segs - 2];
    const tailAng = Math.atan2(tTail[1] - tPrev[1], tTail[0] - tPrev[0]);
    ctx.fillStyle = isInk ? pal.ink : pal.main;
    ctx.beginPath();
    ctx.moveTo(tPrev[0], tPrev[1]);
    ctx.lineTo(tTail[0] + Math.cos(tailAng + 0.62) * 21, tTail[1] + Math.sin(tailAng + 0.62) * 21);
    ctx.lineTo(tTail[0] + Math.cos(tailAng) * 9, tTail[1] + Math.sin(tailAng) * 9);
    ctx.lineTo(tTail[0] + Math.cos(tailAng - 0.62) * 21, tTail[1] + Math.sin(tailAng - 0.62) * 21);
    ctx.closePath();
    ctx.fill();

    // Articulated calico body segments
    for (let i = segs - 1; i >= 0; i -= 1) {
      const r = i === 0 ? 12.5 : (i === 1 ? 14 : Math.max(3.2, 14.5 - i * 1.3));
      ctx.fillStyle = isInk
        ? (i % 3 === 1 ? '#ffffff' : pal.ink)
        : (i % 3 === 1 ? '#ffffff' : pal.main);
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fluttering pectoral fins
    const headAng = Math.atan2(pts[0][1] - pts[2][1], pts[0][0] - pts[2][0]);
    const finSpread = 0.85 + Math.sin(t * 15 + k) * 0.28;
    ctx.fillStyle = isInk ? `${pal.main}cc` : `${pal.mid0}dd`;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(
        pts[1][0] + Math.cos(headAng + side * 1.45) * 14,
        pts[1][1] + Math.sin(headAng + side * 1.45) * 14,
        12, 5.5, headAng + side * finSpread, 0, Math.PI * 2
      );
      ctx.fill();
    }
  }
}

// 8. RISING FIREBIRD — Radiant Sunlit Cathedral Sunburst
function renderPhoenix(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'stained-sunburst');
  const cx = s * 0.5;
  const cy = s * 0.45 + Math.sin(t * 9.0) * 12;

  // Spinning bright radiant sunburst beams behind soaring firebird
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 1.4);
  for (let i = 0; i < 12; i += 1) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.52)' : `${pal.pastel1}55`;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-10, -140); ctx.lineTo(10, -140); ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Rising golden-white & chromatic ember whirlwind
  for (let i = 0; i < 28; i += 1) {
    const p = (t * 1.75 + i * 0.036) % 1;
    const ex = cx + Math.sin(t * 6.5 + i * 1.7) * (16 + p * 82);
    const ey = s * (0.96 - p * 0.96);
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : pal.ink;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    ctx.beginPath();
    ctx.arc(ex, ey, 2.2 + (i % 3) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Whipping twin streaming silk tail-plumes
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    for (let j = 1; j <= 10; j += 1) {
      const f = j / 10;
      const px = cx + side * (12 + f * 32) + Math.sin(f * 7.2 - t * 16 + side) * 18;
      const py = cy + 16 + f * s * 0.38;
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = side === 1 ? '#ffffff' : pal.ink;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Huge, dramatically flapping firebird wings!
  const flap = Math.sin(t * 14.5);
  const wingTipY = -42 * flap - 10;
  const midY = -34 * flap - 22;

  ctx.save();
  ctx.translate(cx, cy);
  for (const side of [-1, 1]) {
    const wg = ctx.createLinearGradient(0, 0, side * 96, wingTipY);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(0.45, pal.main);
    wg.addColorStop(1, pal.ink);
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;

    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(side * 46, midY, side * 94, wingTipY);
    ctx.lineTo(side * 70, wingTipY + 26);
    ctx.lineTo(side * 80, wingTipY + 40);
    ctx.lineTo(side * 46, 18 - flap * 12);
    ctx.lineTo(side * 24, 26 - flap * 7);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = pal.ink;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(11, -14);
  ctx.lineTo(0, 24);
  ctx.lineTo(-11, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// 9. STORM VIADUCT EXPRESS — Dramatic Twilight Electric Express (Contrast Mood!)
function renderTrain(ctx, s, pal, t) {
  drawMoodGround(ctx, s, pal, t, 'twilight-electric');

  // Frequent crackling forked lightning across the storm sky
  const flashCycle = (t * 2.1) % 1;
  if (flashCycle < 0.34) {
    const lx = s * (0.28 + (Math.floor(t * 2.1) % 3) * 0.22);
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(lx, 10);
    ctx.lineTo(lx - 15, 48);
    ctx.lineTo(lx + 11, 64);
    ctx.lineTo(lx - 19, 114);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(lx + 11, 64);
    ctx.lineTo(lx + 30, 96);
    ctx.stroke();
    ctx.restore();
  }

  // Grand stone arched viaduct spanning frame
  const deckY = s * 0.64;
  ctx.fillStyle = pal.dark0;
  ctx.fillRect(0, deckY, s, s - deckY);
  ctx.fillStyle = pal.mid0;
  for (let a = 0; a < 4; a += 1) {
    const ax = 32 + a * 64;
    ctx.beginPath();
    ctx.arc(ax, deckY + 34, 21, Math.PI, 0);
    ctx.lineTo(ax + 21, s);
    ctx.lineTo(ax - 21, s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, deckY); ctx.lineTo(s, deckY);
  ctx.stroke();

  // Blazingly fast streaking express train with sweeping volumetric headlight
  const trainX = ((t * 360) % (s + 210)) - 170;
  const trainY = deckY - 28;

  const beam = ctx.createLinearGradient(trainX + 132, trainY + 12, trainX + 235, trainY + 12);
  beam.addColorStop(0, '#ffffffea');
  beam.addColorStop(0.5, `${pal.pastel1}77`);
  beam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(trainX + 130, trainY + 6);
  ctx.lineTo(trainX + 235, trainY - 18);
  ctx.lineTo(trainX + 235, trainY + 36);
  ctx.lineTo(trainX + 130, trainY + 20);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.mid1;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(trainX, trainY + 26);
  ctx.lineTo(trainX, trainY + 2);
  ctx.lineTo(trainX + 114, trainY + 2);
  ctx.quadraticCurveTo(trainX + 138, trainY + 4, trainX + 142, trainY + 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  for (let w = 0; w < 6; w += 1) {
    ctx.fillRect(trainX + 10 + w * 18, trainY + 8, 12, 8);
  }

  // Torrential silver diagonal rain
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 28; i += 1) {
    const rx = ((i * 23 - t * 210) % s + s) % s;
    const ry = ((i * 37 + t * 380) % s);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 9, ry + 20);
    ctx.stroke();
  }
}

// ============================================================================
// 10. KINETIC CABINET (16 Multi-Aesthetic Hyper-Animated Worlds for Emblems A/B)
// ============================================================================
function renderKineticCabinet(ctx, s, desc, t) {
  const pal = desc.palette;
  const cx = s * 0.5;
  const cy = s * 0.5;
  const mood = desc.aesthetic || 'sunlit-watercolor';
  const isDarkMood = mood === 'twilight-electric';
  const fgInk = isDarkMood ? '#ffffff' : pal.ink;
  const fgStroke = isDarkMood ? pal.pastel1 : '#ffffff';

  drawMoodGround(ctx, s, pal, t, mood);

  switch (desc.cabinetId) {
    case 'butterfly': {
      const bx = cx + Math.sin(t * 4.8) * 38;
      const by = cy + Math.cos(t * 6.4) * 30;
      const wing = 0.22 + 0.78 * Math.abs(Math.sin(t * 20));
      for (let i = 0; i < 14; i += 1) {
        const pt = t - i * 0.04;
        ctx.fillStyle = i % 2 === 0 ? pal.main : '#ffffff';
        ctx.globalAlpha = (1 - i / 14) * 0.85;
        ctx.beginPath();
        ctx.arc(cx + Math.sin(pt * 4.8) * 38, cy + Math.cos(pt * 6.4) * 30, 4.2 - i * 0.24, 0, Math.PI * 2);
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
        ctx.ellipse(side * 26 * wing, -14, 30 * wing, 22, side * 0.4, 0, Math.PI * 2);
        ctx.ellipse(side * 20 * wing, 16, 22 * wing, 16, -side * 0.3, 0, Math.PI * 2);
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
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.ellipse(0, 0, 82, 24, 0, Math.PI, Math.PI * 2); ctx.stroke();
      const pg = ctx.createRadialGradient(-14, -14, 4, 0, 0, 46);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.42, pal.mid0);
      pg.addColorStop(1, pal.ink);
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(0, 0, 82, 24, 0, 0, Math.PI); ctx.stroke();
      const ma = t * 6.4;
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(Math.cos(ma) * 86, Math.sin(ma) * 28, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'balloon': {
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      for (let i = 0; i < 6; i += 1) {
        const y = ((t * 145 + i * 52) % (s + 40)) - 20;
        const x = 32 + ((i * 47) % (s - 64));
        ctx.beginPath(); ctx.ellipse(x, y, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
      }
      const bx = cx + Math.sin(t * 3.8) * 18;
      const by = cy - 8 + Math.cos(t * 5.2) * 14;
      ctx.save();
      ctx.translate(bx, by);
      ctx.strokeStyle = fgInk; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-14, 34); ctx.lineTo(-10, 58); ctx.moveTo(14, 34); ctx.lineTo(10, 58); ctx.stroke();
      ctx.fillStyle = fgInk; ctx.fillRect(-13, 56, 26, 16);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 44, 6 + Math.abs(Math.sin(t * 20)) * 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.main; ctx.strokeStyle = fgInk; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, -10, 46, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.lineTo(16, 36); ctx.lineTo(-16, 36); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, -10, 18, 45, 0, 0, Math.PI * 2); ctx.stroke();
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
          const rad = i % 2 === 0 ? r : r - 11;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawGear(cx - 26, cy - 18, 50, 10, t * 4.2, pal.main);
      drawGear(cx + 38, cy + 28, 38, 8, -t * 5.25 + 0.4, pal.mid0);
      drawGear(cx + 42, cy - 46, 26, 6, -t * 7.0, pal.ink);
      break;
    }

    case 'wave': {
      const shift = Math.sin(t * 7.2) * 18;
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.lineTo(0, s * 0.62);
      ctx.bezierCurveTo(s * 0.22, s * 0.10 + shift, s * 0.72, s * 0.08 + shift, s * 0.78, s * 0.44);
      ctx.bezierCurveTo(s * 0.64, s * 0.30, s * 0.44, s * 0.44, s * 0.56, s * 0.68);
      ctx.lineTo(s, s * 0.64); ctx.lineTo(s, s); ctx.closePath();
      ctx.fill(); ctx.stroke();
      for (let i = 0; i < 20; i += 1) {
        const p = (t * 2.9 + i * 0.05) % 1;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(s * 0.68 + p * 68 + Math.cos(i) * 14, s * 0.36 - Math.sin(p * Math.PI) * 42 + p * 48, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'volcano': {
      for (let i = 0; i < 22; i += 1) {
        const p = (t * 2.4 + i * 0.045) % 1;
        const vx = ((i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 18));
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : pal.main;
        ctx.globalAlpha = 1 - p * 0.85;
        ctx.beginPath();
        ctx.arc(cx + vx * p, s * 0.44 - Math.sin(p * Math.PI) * 92 + p * 48, 5.2 * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.ink; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(18, s); ctx.lineTo(cx - 24, s * 0.44); ctx.lineTo(cx + 24, s * 0.44); ctx.lineTo(s - 18, s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(cx - 8, s * 0.44); ctx.quadraticCurveTo(cx - 16 + Math.sin(t * 11) * 5, s * 0.68, cx - 28, s * 0.94);
      ctx.moveTo(cx + 10, s * 0.44); ctx.quadraticCurveTo(cx + 20, s * 0.72, cx + 32, s * 0.94);
      ctx.stroke();
      break;
    }

    case 'dolphin': {
      const a = t * 5.8;
      const dx = cx + Math.cos(a) * 58;
      const dy = cy + Math.sin(a) * 50;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 58, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.translate(dx, dy); ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = pal.ink; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(34, 0); ctx.quadraticCurveTo(8, -18, -26, -4);
      ctx.lineTo(-38, -16); ctx.lineTo(-30, 0); ctx.lineTo(-38, 16); ctx.lineTo(-24, 6);
      ctx.quadraticCurveTo(8, 14, 34, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'rocket': {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2;
      for (let i = 0; i < 22; i += 1) {
        const sx = 24 + ((i * 37) % (s - 48));
        const sy = ((t * 420 + i * 29) % s);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 26); ctx.stroke();
      }
      ctx.save();
      ctx.translate(cx + Math.sin(t * 22) * 4, cy + Math.sin(t * 6) * 16);
      const flameH = 48 + Math.sin(t * 36) * 22;
      ctx.fillStyle = pal.mid0;
      ctx.beginPath(); ctx.moveTo(-16, 34); ctx.lineTo(0, 34 + flameH); ctx.lineTo(16, 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = pal.main; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -58); ctx.quadraticCurveTo(22, -24, 18, 34); ctx.lineTo(-18, 34); ctx.quadraticCurveTo(-22, -24, 0, -58); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.main; ctx.beginPath(); ctx.arc(0, -14, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    }

    case 'galleon': {
      const rock = Math.sin(t * 5.2) * 0.24;
      const bob = Math.cos(t * 5.2) * 11;
      ctx.save();
      ctx.translate(cx, cy + 16 + bob); ctx.rotate(rock);
      ctx.strokeStyle = fgInk; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -68); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = fgInk; ctx.lineWidth = 2.4;
      const billow = 24 + Math.sin(t * 9) * 8;
      ctx.beginPath(); ctx.moveTo(0, -64); ctx.quadraticCurveTo(billow, -34, 4, -8); ctx.lineTo(-30, -10); ctx.quadraticCurveTo(-10, -36, 0, -64); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.main; ctx.beginPath(); ctx.moveTo(-48, 8); ctx.lineTo(52, 8); ctx.lineTo(36, 34); ctx.lineTo(-34, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(0, s);
      for (let x = 0; x <= s; x += 8) ctx.lineTo(x, s * 0.72 + Math.sin(x * 0.06 - t * 9.5) * 11);
      ctx.lineTo(s, s); ctx.closePath(); ctx.fillStyle = pal.ink; ctx.fill();
      break;
    }

    case 'crane': {
      const flap = Math.sin(t * 14.0);
      ctx.save();
      ctx.translate(cx + Math.sin(t * 4.2) * 20, cy + Math.cos(t * 5.4) * 16);
      ctx.rotate(Math.sin(t * 4.2) * 0.22);
      ctx.fillStyle = pal.main; ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(58, -10); ctx.lineTo(14, 10); ctx.lineTo(-56, -24); ctx.lineTo(-20, 22); ctx.lineTo(28, 22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(18, -58 * flap - 8); ctx.lineTo(34, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'flame': {
      for (let i = 0; i < 4; i += 1) {
        const sway = Math.sin(t * (12 + i * 2.5) + i) * 16;
        const h = s * (0.58 - i * 0.11) + Math.sin(t * 16 + i) * 16;
        ctx.fillStyle = i === 0 ? pal.ink : (i === 1 ? pal.main : (i === 2 ? pal.mid0 : '#ffffff'));
        ctx.beginPath();
        ctx.moveTo(cx - (48 - i * 10), s * 0.80);
        ctx.quadraticCurveTo(cx - 26 + sway * 0.5, s * 0.52, cx + sway, s * 0.80 - h);
        ctx.quadraticCurveTo(cx + 26 + sway * 0.5, s * 0.52, cx + (48 - i * 10), s * 0.80);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'stag': {
      const leap = Math.abs(Math.sin(t * 7.2));
      const stride = Math.sin(t * 14.4);
      ctx.save();
      ctx.translate(cx, cy + 16 - leap * 34);
      ctx.rotate(-0.22 + leap * 0.34);
      ctx.fillStyle = pal.ink; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 38, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22, -6); ctx.lineTo(42, -32); ctx.lineTo(56, -26); ctx.lineTo(36, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = pal.main; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(42, -32); ctx.lineTo(38, -58); ctx.moveTo(40, -45); ctx.lineTo(54, -56);
      ctx.stroke();
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(24, 10); ctx.lineTo(34 + stride * 24, 44);
      ctx.moveTo(-24, 10); ctx.lineTo(-34 - stride * 24, 44);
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
        for (let r = 8; r < 96; r += 4) {
          const a = r * 0.068;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (r === 8) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = arm % 2 === 0 ? '#ffffff' : pal.ink;
        ctx.lineWidth = 4.5;
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'compass': {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = pal.main; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
      ctx.rotate(Math.sin(t * 4.8) * 1.45 + t * 2.2);
      ctx.fillStyle = pal.main; ctx.strokeStyle = pal.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.ink;
      ctx.beginPath(); ctx.moveTo(0, 70); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'rainpond': {
      for (let i = 0; i < 9; i += 1) {
        const p = (t * 1.85 + i * 0.115) % 1;
        const rx = s * (0.24 + ((i * 29) % 52) / 100);
        const ry = s * (0.28 + ((i * 41) % 44) / 100);
        ctx.strokeStyle = i % 2 === 0 ? pal.main : pal.ink;
        ctx.globalAlpha = (1 - p) * 0.95;
        ctx.lineWidth = 3.5 * (1 - p * 0.45);
        ctx.beginPath();
        ctx.ellipse(rx, ry, 8 + p * 60, 4 + p * 28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    default: {
      const ax = ((t * 175) % (s + 140)) - 70;
      const ay = cy - 6 + Math.sin(t * 5.2) * 16;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(0, 0, 56, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.main; ctx.fillRect(-16, 26, 32, 12);
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 4;
      const prop = Math.sin(t * 36) * 20;
      ctx.beginPath(); ctx.moveTo(-60, -prop); ctx.lineTo(-60, prop); ctx.stroke();
      ctx.restore();
      break;
    }
  }
}

// 11. CASCADING PRISM ARCADE BLOCKS — Bright Sunlit Origami Geometry
function renderArcadeTetris(ctx, s, desc, t) {
  const pal = desc.palette;
  drawMoodGround(ctx, s, pal, t, 'origami-meadow');

  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1.4;
  const step = 24;
  const shift = (t * 96) % step;
  for (let x = 0; x <= s; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke();
  }
  for (let y = shift; y <= s; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke();
  }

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
  const oy = (s - totalH) * 0.5 + Math.sin(t * 7.5) * 22;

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

// 12. SUNLIT ROSE WINDOW STAINED-GLASS VORONOI (Bright Illuminated Facets)
function renderLivingVoronoi(ctx, s, desc, t) {
  const rng = createLehmerRng(desc.seed || 42);
  const count = Math.min(8, Math.max(5, desc.cellCount || 7));
  const sites = [];
  for (let i = 0; i < count; i += 1) {
    const bx = 0.2 + rng() * 0.6;
    const by = 0.2 + rng() * 0.6;
    const fx = 2.4 + rng() * 2.8;
    const fy = 2.4 + rng() * 2.8;
    const ph = rng() * Math.PI * 2;
    const hue = Math.floor(rng() * 360);
    const sat = 80 + Math.floor(rng() * 18);
    const lit = 58 + Math.floor(rng() * 22);
    sites.push({
      x: (bx + 0.19 * Math.sin(t * fx + ph)) * s,
      y: (by + 0.19 * Math.cos(t * fy + ph * 1.3)) * s,
      col: hslToHex((hue + t * 44) % 360, sat, lit),
      hi: hslToHex((hue + t * 44) % 360, sat, Math.min(96, lit + 26)),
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

  for (let i = 0; i < sites.length; i += 1) {
    let poly = [[0, 0], [s, 0], [s, s], [0, s]];
    for (let j = 0; j < sites.length; j += 1) {
      if (i === j) continue;
      poly = clipPoly(poly, sites[i].x, sites[i].y, sites[j].x, sites[j].y);
      if (poly.length === 0) break;
    }
    if (poly.length >= 3) {
      const grad = ctx.createRadialGradient(sites[i].x, sites[i].y, 3, sites[i].x, sites[i].y, s * 0.45);
      grad.addColorStop(0, sites[i].hi);
      grad.addColorStop(1, sites[i].col);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let k = 1; k < poly.length; k += 1) ctx.lineTo(poly[k][0], poly[k][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }
  }
}

// 13. KINETIC SILK RIBBON FILM (Bright Watercolor Silk & Spinning Rose Curve)
function renderLivingGenerative(ctx, s, desc, t) {
  const rng = createLehmerRng(desc.seed || 101);
  const h0 = Math.floor(rng() * 360);
  const h1 = (h0 + 115 + Math.floor(rng() * 90)) % 360;
  const h2 = (h1 + 95 + Math.floor(rng() * 80)) % 360;
  const bg0 = hslToHex(h0, 68, 95);
  const bg1 = hslToHex(h1, 72, 84);
  const c1 = hslToHex(h1, 88, 48);
  const c2 = hslToHex(h2, 92, 54);

  const bg = ctx.createLinearGradient(0, 0, s, s);
  bg.addColorStop(0, bg0);
  bg.addColorStop(1, bg1);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  for (let w = 0; w < 4; w += 1) {
    const wy = s * (0.2 + w * 0.2);
    ctx.beginPath();
    for (let x = 0; x <= s; x += 8) {
      const y = wy + Math.sin(x * 0.045 - t * (6.8 + w * 1.1) + w * 1.9) * 26;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = w % 2 === 0 ? c1 : c2;
    ctx.lineWidth = 9;
    ctx.globalAlpha = 0.78;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const petals = 3 + Math.floor(rng() * 4);
  ctx.save();
  ctx.translate(s * 0.5, s * 0.5);
  ctx.rotate(t * 3.8);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = `${c2}cc`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    const rad = s * (0.2 + 0.14 * Math.cos(petals * a + t * 6.5));
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// 14. PRISMATIC FLUID (Color-only / Dual-channel floating orb)
function renderChromaticNebula(ctx, s, desc, t) {
  const pal = desc.palette;
  drawMoodGround(ctx, s, pal, t, 'luminous-lagoon');
  const cx = s * 0.5;
  const cy = s * 0.5;

  for (let i = 0; i < 4; i += 1) {
    const ang = t * (3.4 + i * 0.7) + i * 1.57;
    const ox = cx + Math.cos(ang) * s * 0.22;
    const oy = cy + Math.sin(ang * 1.4) * s * 0.22;
    const rad = ctx.createRadialGradient(ox, oy, 4, ox, oy, s * 0.36);
    rad.addColorStop(0, '#ffffff');
    rad.addColorStop(0.45, pal.mid1);
    rad.addColorStop(1, `${pal.pastel1}00`);
    ctx.fillStyle = rad;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.arc(ox, oy, s * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 18; i += 1) {
    const a = t * 4.2 + (i * Math.PI * 2) / 18;
    const r = s * (0.14 + 0.22 * Math.sin(t * 4.8 + i));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Renders one un-boxed, alpha-feathered animated cinema frame at `timeSec`.
 * Zero rectangular corners, zero cube frames — pure floating kinetic artwork!
 */
export function drawVideoSceneFrame(ctx, size, descriptor, timeSec, { transparent = false } = {}) {
  if (!ctx || !descriptor) return;
  const s = size;
  const half = s * 0.5;
  const portalR = s * 0.445;
  const pal = descriptor.palette || SCENE_PALETTES.inner;
  const t = Number(timeSec) || 0;

  ctx.save();
  ctx.clearRect(0, 0, s, s);

  // 1. Render the full miniature living world inside a generous circular canvas region
  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, portalR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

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

  // 2. Soft radial alpha-feather mask so the world melts seamlessly into 3D space
  // with ZERO hard cube walls and ZERO rigid circular sticker border!
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const feather = ctx.createRadialGradient(half, half, s * 0.30, half, half, portalR);
  feather.addColorStop(0, 'rgba(255,255,255,1)');
  feather.addColorStop(0.76, 'rgba(255,255,255,0.96)');
  feather.addColorStop(0.92, 'rgba(255,255,255,0.42)');
  feather.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = feather;
  ctx.fillRect(0, 0, s, s);
  ctx.restore();

  // 3. Soft chromatic bloom behind the feathered world for effortless Color (F) legibility
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  drawFloatingAuraBackdrop(ctx, s, pal, t, transparent);
  ctx.restore();

  // 4. Ethereal broken specular arcs & dancing free-floating sparkles breaking into open air
  drawFloatingCorona(ctx, s, pal, t, transparent);
  ctx.restore();
}

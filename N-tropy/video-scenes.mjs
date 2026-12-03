/**
 * Procedural Real-Time Cinema Engine for N-tropy Cube Faces.
 *
 * Replaces static shapes and legacy sprites with completely original,
 * vigorously animated 60fps miniature video worlds:
 * - 9 Signature Living Cinema Worlds (Swallow Murmuration, Abyssal Medusae,
 *   Cathedral Pendulum, Plunging Cascade, Breaching Leviathan, Kinetic Windmill,
 *   Solar Koi Pond, Rising Firebird, Storm Viaduct Express).
 * - 16 Original Kinetic Cabinet Worlds for Emblems A / B (Butterfly, Ringed World,
 *   Hot-Air Balloon, Clockwork Gears, Breaking Wave, Erupting Volcano, Leaping
 *   Dolphin, Rocket Ascent, Tall Ship, Origami Crane, Ember Vortex, Bounding Stag,
 *   Ocean Maelstrom, Compass Rose, Raindrop Ripples, Sky Airship).
 * - Supercharged Living Stained-Glass Voronoi, Kinetic Silk Generative Film,
 *   Cascading Prism Blocks, and Chromatic Fluid Aurora.
 *
 * Every cube pairs its unmistakable motion world with a vivid chromatic
 * film-grade palette + crisp luminous frame so Color (F) and Scene (J) remain
 * 100% independently readable on both Cathedral White and Night Nave themes.
 */

import { createLehmerRng } from './engine.mjs';

/**
 * High-contrast jewel cinema palettes tuned to pop like illuminated stained glass
 * inside a Cathedral White sanctuary while staying crisp in Night Nave dark mode.
 */
const SCENE_PALETTES = {
  red:    { bg0: '#24050c', bg1: '#6e0d22', main: '#ff2b4a', hi: '#ffb3bf', glow: '#ff1f40', frame: '#e11d3f' },
  green:  { bg0: '#042111', bg1: '#0a5e2f', main: '#14e065', hi: '#b5ffd1', glow: '#10d960', frame: '#059649' },
  blue:   { bg0: '#050e2e', bg1: '#102f8c', main: '#3870ff', hi: '#b8d1ff', glow: '#2b64ff', frame: '#2558f5' },
  yellow: { bg0: '#291c02', bg1: '#704d06', main: '#ffd426', hi: '#fff7b8', glow: '#ffca0a', frame: '#eab308' },
  purple: { bg0: '#1b0730', bg1: '#53188c', main: '#ba54ff', hi: '#ecd1ff', glow: '#a938ff', frame: '#9333ea' },
  cyan:   { bg0: '#042129', bg1: '#0a647a', main: '#1ae8f7', hi: '#c2fcff', glow: '#06d6e6', frame: '#0891b2' },
  orange: { bg0: '#2b0f03', bg1: '#7d3008', main: '#ff8119', hi: '#ffd7ad', glow: '#ff7000', frame: '#ea580c' },
  pink:   { bg0: '#2b061a', bg1: '#7d124e', main: '#ff52b3', hi: '#ffc9e8', glow: '#ff38a8', frame: '#db2777' },
  inner:  { bg0: '#161b26', bg1: '#2d3748', main: '#e2e8f0', hi: '#ffffff', glow: '#cbd5e1', frame: '#64748b' },
};

const LIGHT_INNER_PALETTE = {
  bg0: '#1c2028',
  bg1: '#353b48',
  main: '#f5efe6',
  hi: '#ffffff',
  glow: '#d4af63',
  frame: '#2c3240',
};

/**
 * 9 Completely Original Signature Cinema Worlds mapped 1:1 to N-tropy's 9 Basic Tokens.
 */
export const BASIC_VIDEO_SCENES = {
  star:       { id: 'flock',     title: 'Swallow Murmuration',  kind: 'cinema' },
  heart:      { id: 'jellyfish', title: 'Abyssal Medusae',      kind: 'cinema' },
  crescent:   { id: 'pendulum',  title: 'Cathedral Pendulum',   kind: 'cinema' },
  triangle:   { id: 'waterfall', title: 'Plunging Cascade',     kind: 'cinema' },
  diamond:    { id: 'whale',     title: 'Breaching Leviathan',  kind: 'cinema' },
  cross:      { id: 'windmill',  title: 'Kinetic Windmill',     kind: 'cinema' },
  octagon:    { id: 'koi',       title: 'Solar Koi Pond',       kind: 'cinema' },
  hemicircle: { id: 'phoenix',   title: 'Rising Firebird',      kind: 'cinema' },
  square:     { id: 'train',     title: 'Storm Viaduct Express', kind: 'cinema' },
};

/**
 * 16 Completely Original Kinetic Cabinet Worlds for Emblems A / B.
 */
export const KINETIC_CABINET_SCENES = [
  { id: 'butterfly', title: 'Monarch Flight' },
  { id: 'planet',    title: 'Ringed World' },
  { id: 'balloon',   title: 'Solar Balloon' },
  { id: 'clockwork', title: 'Gilded Clockwork' },
  { id: 'wave',      title: 'Breaking Surge' },
  { id: 'volcano',   title: 'Caldera Plume' },
  { id: 'dolphin',   title: 'Leaping Dolphin' },
  { id: 'rocket',    title: 'Orbital Ascent' },
  { id: 'galleon',   title: 'Storm Galleon' },
  { id: 'crane',     title: 'Origami Crane' },
  { id: 'flame',     title: 'Sacred Hearth' },
  { id: 'stag',      title: 'Bounding Stag' },
  { id: 'maelstrom', title: 'Vortex Tide' },
  { id: 'compass',   title: 'Astrolabe Needle' },
  { id: 'rainpond',  title: 'Monsoon Ripples' },
  { id: 'airship',   title: 'Cloud Airship' },
];

/**
 * 9 Arcade Prism Block Patterns.
 */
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
 * Returns a jewel-grade cinema palette for any N-tropy color token.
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
  const h1 = (h0 + 105 + Math.floor(rng() * 100)) % 360;
  return {
    bg0: hslToHex(h0, 68, 9),
    bg1: hslToHex(h1, 64, 24),
    main: hslToHex(h0, 92, 56),
    hi: hslToHex(h1, 95, 82),
    glow: hslToHex(h1, 94, 56),
    frame: hslToHex(h0, 88, 52),
    isProceduralColor: true,
    colorSeed: seed,
    hue0: h0,
    hue1: h1,
  };
}

/**
 * Pure deterministic resolver mapping any N-tropy stimulus `{ shape, color, image, theme }`
 * to a living cinema descriptor.
 */
export function resolveVideoSceneDescriptor({ shape, color, image, theme = 'light', svgId = '' } = {}) {
  const palette = getSceneColorPalette(color || (image ? image : 'inner'), theme);

  // 1. Standalone Film mode (Voronoi or Generative kinetic cinema)
  if (image) {
    const isVoronoi = image.startsWith('voronoi');
    const parts = image.split('_');
    const seed = parseInt(parts[1], 10) || hashString(image);
    const cellCount = isVoronoi ? Math.max(5, parseInt(parts[2], 10) || 7) : 7;
    return {
      key: `img|${image}|${theme}`,
      sceneType: isVoronoi ? 'living-voronoi' : 'living-generative',
      sceneId: image,
      title: isVoronoi ? 'Rose Window Glass' : 'Kinetic Silk Film',
      seed,
      cellCount,
      palette,
      theme,
      svgId,
    };
  }

  // 2. Signature 9 -> 9 completely original miniature animated cinema worlds
  if (shape && BASIC_VIDEO_SCENES[shape]) {
    const entry = BASIC_VIDEO_SCENES[shape];
    return {
      key: `basic|${entry.id}|${color || 'inner'}|${theme}`,
      sceneType: entry.id,
      sceneId: entry.id,
      title: entry.title,
      seed: hashString(entry.id),
      palette,
      colorMode: color || 'inner',
      theme,
      svgId,
    };
  }

  // 3. Arcade Blocks -> 9 cascading prism-block cinema scenes
  if (shape && TETRIS_SHAPES_GRID[shape]) {
    return {
      key: `tetris|${shape}|${color || 'inner'}|${theme}`,
      sceneType: 'arcade-tetris',
      sceneId: shape,
      title: `Prism ${shape.replace('tetris_', '').toUpperCase()}`,
      blocks: TETRIS_SHAPES_GRID[shape],
      seed: hashString(shape),
      palette,
      colorMode: color || 'inner',
      theme,
      svgId,
    };
  }

  // 4. Emblems A / B -> 16 Completely Original Kinetic Cabinet animated worlds (no static sprites!)
  if (shape) {
    const seed = hashString(shape);
    const cab = KINETIC_CABINET_SCENES[seed % KINETIC_CABINET_SCENES.length];
    return {
      key: `cabinet|${shape}|${color || 'inner'}|${theme}`,
      sceneType: 'kinetic-cabinet',
      cabinetId: cab.id,
      sceneId: `${cab.id}-${seed % 97}`,
      title: cab.title,
      seed,
      palette,
      colorMode: color || 'inner',
      theme,
      svgId,
    };
  }

  // 5. Color-only / Dual-mode -> Living stained glass or chromatic fluid aurora
  if (color && color.startsWith('voronoi')) {
    const parts = color.split('_');
    return {
      key: `col-vor|${color}|${theme}`,
      sceneType: 'living-voronoi',
      sceneId: color,
      title: 'Rose Window Glass',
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
      title: 'Kinetic Silk Film',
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
    title: 'Chromatic Fluid',
    seed: hashString(color || 'inner'),
    palette,
    colorMode: color || 'inner',
    theme,
    svgId,
  };
}

// ============================================================================
// REAL-TIME CANVAS2D CINEMA RENDERERS (256x256 @ up to 60fps)
// Every scene moves dramatically across the entire frame within 1.2s–1.8s!
// ============================================================================

function drawBackdrop(ctx, s, pal, t, variant = 0) {
  const grad = ctx.createLinearGradient(0, 0, variant ? s : 0, s);
  grad.addColorStop(0, pal.bg0);
  grad.addColorStop(0.52, pal.bg1);
  grad.addColorStop(1, pal.bg0);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Moving volumetric atmospheric light bloom
  const bx = s * (0.5 + 0.22 * Math.sin(t * 2.1));
  const by = s * (0.42 + 0.16 * Math.cos(t * 1.7));
  const rad = ctx.createRadialGradient(bx, by, s * 0.03, bx, by, s * 0.62);
  rad.addColorStop(0, `${pal.glow}66`);
  rad.addColorStop(0.55, `${pal.main}22`);
  rad.addColorStop(1, `${pal.bg0}00`);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, s, s);
}

function drawCinemaFrame(ctx, s, pal, t, transparent = false) {
  ctx.save();
  // Diagonal glass specular sweep across the cube face
  const sweep = ((t * 190) % (s * 2.4)) - s * 0.7;
  const specGrad = ctx.createLinearGradient(sweep - 26, 0, sweep + 26, s);
  specGrad.addColorStop(0, 'rgba(255,255,255,0)');
  specGrad.addColorStop(0.5, 'rgba(255,255,255,0.09)');
  specGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = specGrad;
  ctx.fillRect(0, 0, s, s);

  // Vivid chromatic border so Color (F) is unmistakable on Cathedral White & Dark
  const bw = transparent ? 6 : 12;
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = bw;
  ctx.strokeRect(bw * 0.5, bw * 0.5, s - bw, s - bw);

  // Hairline luminous inner bezel + architectural corner ticks
  const m = bw + 4;
  ctx.strokeStyle = `${pal.hi}aa`;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(m, m, s - m * 2, s - m * 2);

  // Crisp bright corner filigree accents
  const cLen = 13;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(m, m + cLen); ctx.lineTo(m, m); ctx.lineTo(m + cLen, m);
  ctx.moveTo(s - m - cLen, m); ctx.lineTo(s - m, m); ctx.lineTo(s - m, m + cLen);
  ctx.moveTo(m, s - m - cLen); ctx.lineTo(m, s - m); ctx.lineTo(m + cLen, s - m);
  ctx.moveTo(s - m - cLen, s - m); ctx.lineTo(s - m, s - m); ctx.lineTo(s - m, s - m - cLen);
  ctx.stroke();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 1. SWALLOW MURMURATION (flock) — Sweeping flock banking through sunlit clouds
// ----------------------------------------------------------------------------
function renderFlock(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);

  // Diagonal sunlit god-rays drifting across sky
  ctx.save();
  for (let i = 0; i < 4; i += 1) {
    const rx = ((i * 74 + t * 38) % (s + 80)) - 40;
    const rg = ctx.createLinearGradient(rx, 0, rx - 60, s);
    rg.addColorStop(0, `${pal.hi}44`);
    rg.addColorStop(1, `${pal.hi}00`);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx + 28, 0);
    ctx.lineTo(rx - 44, s);
    ctx.lineTo(rx - 72, s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Fast sweeping wind ribbons
  ctx.strokeStyle = `${pal.hi}55`;
  ctx.lineWidth = 2;
  for (let r = 0; r < 3; r += 1) {
    ctx.beginPath();
    const y0 = s * (0.28 + r * 0.22);
    for (let x = 14; x <= s - 14; x += 10) {
      const y = y0 + Math.sin(x * 0.04 - t * 6.5 + r * 2.1) * 14;
      if (x === 14) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 7 banking swallows flying in a dynamic murmuration wave
  const birds = [
    { ox: 0.0, oy: -0.10, sc: 1.25, ph: 0.0 },
    { ox: -0.22, oy: 0.04, sc: 1.05, ph: 0.7 },
    { ox: 0.22, oy: -0.18, sc: 0.95, ph: 1.4 },
    { ox: -0.14, oy: 0.20, sc: 0.9, ph: 2.1 },
    { ox: 0.16, oy: 0.12, sc: 1.0, ph: 2.8 },
    { ox: -0.32, oy: -0.14, sc: 0.75, ph: 3.5 },
    { ox: 0.30, oy: 0.02, sc: 0.78, ph: 4.2 },
  ];

  for (const b of birds) {
    const u = ((t * 0.85 + b.ph * 0.15) % 1.4) - 0.2;
    const bx = s * (0.5 + b.ox * 0.8 + Math.sin(t * 2.8 + b.ph) * 0.26);
    const by = s * (0.5 + b.oy * 0.8 + Math.cos(t * 3.4 + b.ph) * 0.18 - Math.sin(u * Math.PI) * 0.06);
    const bank = Math.cos(t * 2.8 + b.ph) * 0.38;
    const flap = Math.sin(t * 16.5 + b.ph * 3.1);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(bank);
    ctx.scale(b.sc, b.sc);
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = 10;

    // Swept swallow wings + forked tail
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-11, -18 * flap - 4, -24, -10 * flap);
    ctx.quadraticCurveTo(-12, 2, -4, 5);
    ctx.lineTo(-8, 15);
    ctx.lineTo(0, 9);
    ctx.lineTo(8, 15);
    ctx.lineTo(4, 5);
    ctx.quadraticCurveTo(12, 2, 24, -10 * flap);
    ctx.quadraticCurveTo(11, -18 * flap - 4, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ----------------------------------------------------------------------------
// 2. ABYSSAL MEDUSAE (jellyfish) — Pulsing bioluminescent jellyfish & tentacles
// ----------------------------------------------------------------------------
function renderJellyfish(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;

  // Fast rising abyssal bubble streams
  for (let i = 0; i < 18; i += 1) {
    const p = (t * 0.85 + i * 0.059) % 1;
    const bx = s * (0.14 + ((i * 37) % 72) / 100) + Math.sin(t * 5 + i) * 7;
    const by = s * (1.05 - p * 1.1);
    ctx.strokeStyle = pal.hi;
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.78;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, 2 + (i % 4) * 1.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Rhythmic jet-propulsion cycle
  const pulse = Math.sin(t * 5.6);
  const swimY = s * (0.42 - pulse * 0.075);
  const swayX = cx + Math.sin(t * 2.4) * 18;
  const bellW = s * (0.24 - pulse * 0.045);
  const bellH = s * (0.17 + pulse * 0.032);

  // 7 long sinuous trailing tentacles whipping rapidly
  ctx.save();
  for (let k = -3; k <= 3; k += 1) {
    const tx0 = swayX + k * (bellW * 0.25);
    const ty0 = swimY + bellH * 0.22;
    const len = s * (0.42 - Math.abs(k) * 0.04);
    ctx.beginPath();
    ctx.moveTo(tx0, ty0);
    for (let step = 1; step <= 14; step += 1) {
      const f = step / 14;
      const wave = Math.sin(f * 7.5 - t * 9.5 + k * 0.9) * (6 + f * 18);
      ctx.lineTo(tx0 + wave, ty0 + f * len);
    }
    ctx.strokeStyle = k % 2 === 0 ? '#ffffff' : pal.hi;
    ctx.lineWidth = k === 0 ? 3.2 : 2.1;
    ctx.globalAlpha = 0.88 - Math.abs(k) * 0.1;
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // Translucent pulsing bell dome
  ctx.save();
  ctx.translate(swayX, swimY);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 22;
  const bg = ctx.createRadialGradient(0, -bellH * 0.3, 4, 0, 0, bellW * 1.1);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.42, pal.hi);
  bg.addColorStop(1, pal.main);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-bellW, bellH * 0.25);
  ctx.bezierCurveTo(-bellW * 1.05, -bellH * 1.15, bellW * 1.05, -bellH * 1.15, bellW, bellH * 0.25);
  // Scalloped translucent skirt rim
  for (let j = 4; j >= -4; j -= 1) {
    const rx = (j / 4) * bellW;
    const ry = bellH * 0.25 + (j % 2 === 0 ? 6 : -3);
    ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 3. CATHEDRAL PENDULUM (pendulum) — Grand swinging Foucault pendulum & arc
// ----------------------------------------------------------------------------
function renderPendulum(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const pivotX = s * 0.5;
  const pivotY = s * 0.13;
  const armLen = s * 0.62;

  // Gothic vaulted arch lines in background
  ctx.save();
  ctx.strokeStyle = `${pal.hi}35`;
  ctx.lineWidth = 2;
  for (let r = 0; r < 3; r += 1) {
    const rad = s * (0.28 + r * 0.12);
    ctx.beginPath();
    ctx.arc(pivotX, s * 0.62, rad, Math.PI, 0);
    ctx.stroke();
  }
  // Degree calibration arc at bottom
  ctx.strokeStyle = `${pal.hi}77`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, armLen + 14, Math.PI * 0.22, Math.PI * 0.78);
  ctx.stroke();
  ctx.restore();

  // Wide sweeping pendulum swing (full dramatic motion inside 1.4s!)
  const maxAng = 0.88;
  const angle = Math.sin(t * 4.2) * maxAng;

  // Glowing afterimage trail of the heavy bob
  for (let k = 8; k >= 1; k -= 1) {
    const pastAng = Math.sin((t - k * 0.032) * 4.2) * maxAng;
    const bx = pivotX + Math.sin(pastAng) * armLen;
    const by = pivotY + Math.cos(pastAng) * armLen;
    ctx.fillStyle = pal.hi;
    ctx.globalAlpha = (1 - k / 9) * 0.42;
    ctx.beginPath();
    ctx.arc(bx, by, 18 - k * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const bobX = pivotX + Math.sin(angle) * armLen;
  const bobY = pivotY + Math.cos(angle) * armLen;

  // Pivot rosette
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 6, 0, Math.PI * 2);
  ctx.fill();

  // Pendulum rod
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(bobX, bobY);
  ctx.stroke();

  // Gleaming weighted pendulum bob with radiating concentric ring
  ctx.save();
  ctx.translate(bobX, bobY);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 22;
  const bg = ctx.createRadialGradient(-6, -6, 3, 0, 0, 24);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.45, pal.hi);
  bg.addColorStop(1, pal.main);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Equatorial meridian band on bob
  ctx.strokeStyle = pal.bg0;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 6, -angle, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 4. PLUNGING CASCADE (waterfall) — Roaring stepped cliff waterfall & spray
// ----------------------------------------------------------------------------
function renderWaterfall(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);

  // Dark carved canyon cliffs flanking both sides
  ctx.fillStyle = pal.bg0;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(s * 0.34, 0);
  ctx.lineTo(s * 0.28, s * 0.38); ctx.lineTo(s * 0.33, s * 0.72);
  ctx.lineTo(s * 0.22, s); ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(s, 0); ctx.lineTo(s * 0.66, 0);
  ctx.lineTo(s * 0.72, s * 0.42); ctx.lineTo(s * 0.67, s * 0.76);
  ctx.lineTo(s * 0.78, s); ctx.lineTo(s, s);
  ctx.closePath();
  ctx.fill();

  // Cliff edge highlights
  ctx.strokeStyle = pal.main;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(s * 0.34, 0); ctx.lineTo(s * 0.28, s * 0.38); ctx.lineTo(s * 0.33, s * 0.72);
  ctx.moveTo(s * 0.66, 0); ctx.lineTo(s * 0.72, s * 0.42); ctx.lineTo(s * 0.67, s * 0.76);
  ctx.stroke();

  // Main plunging torrent column
  const wg = ctx.createLinearGradient(s * 0.3, 0, s * 0.7, 0);
  wg.addColorStop(0, pal.main);
  wg.addColorStop(0.5, pal.hi);
  wg.addColorStop(1, pal.main);
  ctx.fillStyle = wg;
  ctx.fillRect(s * 0.32, 0, s * 0.36, s * 0.84);

  // Rapid rushing vertical foam ribbons pouring downward!
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i += 1) {
    const fx = s * (0.35 + (i / 13) * 0.3);
    const speed = 260 + (i % 4) * 55;
    const fy = ((t * speed + i * 39) % (s * 0.92)) - 26;
    const len = 26 + (i % 3) * 16;
    ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : pal.hi;
    ctx.lineWidth = i % 3 === 0 ? 4.5 : 2.6;
    ctx.beginPath();
    ctx.moveTo(fx + Math.sin(t * 9 + i) * 2.5, fy);
    ctx.lineTo(fx, fy + len);
    ctx.stroke();
  }

  // Churning boiling mist & leaping spray plumes at plunge pool
  for (let m = 0; m < 10; m += 1) {
    const phase = (t * 2.4 + m * 0.1) % 1;
    const dir = (m % 2 === 0 ? 1 : -1) * (0.15 + (m % 5) * 0.06);
    const mx = s * 0.5 + dir * s * phase * 1.4;
    const my = s * 0.83 - Math.sin(phase * Math.PI) * 34;
    const rad = 12 + phase * 18;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.85;
    ctx.beginPath();
    ctx.arc(mx, my, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Turbulent plunge pool ripples
  for (let r = 0; r < 3; r += 1) {
    const p = (t * 1.6 + r / 3) % 1;
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = (1 - p) * 0.85;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(s * 0.5, s * 0.88, 28 + p * 74, 7 + p * 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ----------------------------------------------------------------------------
// 5. BREACHING LEVIATHAN (whale) — Whale leaping out of stormy rolling ocean
// ----------------------------------------------------------------------------
function renderWhale(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const seaY = s * 0.68;

  // Parabolic breach cycle (leaps dramatically out of ocean every 1.5s!)
  const cycle = (t * 0.82) % 1;
  const arcX = s * (0.18 + cycle * 0.64);
  const arcY = seaY - Math.sin(cycle * Math.PI) * s * 0.44 + 14;
  const pitch = (cycle - 0.5) * 2.15; // Nose up on ascent, diving down on descent

  // Back wave swell
  ctx.beginPath();
  ctx.moveTo(0, s);
  for (let x = 0; x <= s; x += 8) {
    ctx.lineTo(x, seaY - 6 + Math.sin(x * 0.045 - t * 5.5) * 9);
  }
  ctx.lineTo(s, s);
  ctx.closePath();
  ctx.fillStyle = pal.bg1;
  ctx.fill();

  // Breaching Whale Silhouette with luminous belly & articulated tail fluke
  ctx.save();
  ctx.translate(arcX, arcY);
  ctx.rotate(pitch);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 16;

  // Whale body
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = pal.main;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(46, -2); // Snout
  ctx.bezierCurveTo(32, -26, -12, -26, -34, -6); // Arched back
  ctx.lineTo(-54, -18 + Math.sin(t * 14) * 5); // Upper fluke
  ctx.lineTo(-44, 0);
  ctx.lineTo(-56, 15 + Math.sin(t * 14) * 5); // Lower fluke
  ctx.lineTo(-32, 8);
  ctx.bezierCurveTo(-8, 22, 28, 18, 46, -2); // Belly
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Swept pectoral fin
  ctx.fillStyle = pal.hi;
  ctx.beginPath();
  ctx.moveTo(10, 6);
  ctx.quadraticCurveTo(2, 28, -14, 30);
  ctx.quadraticCurveTo(-2, 16, -2, 6);
  ctx.closePath();
  ctx.fill();

  // Eye dot
  ctx.fillStyle = pal.bg0;
  ctx.beginPath();
  ctx.arc(28, -4, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Explosive water spray droplets bursting from breach
  for (let d = 0; d < 14; d += 1) {
    const dp = (t * 1.9 + d * 0.07) % 1;
    const ang = -Math.PI * (0.15 + (d / 14) * 0.7);
    const sx = s * 0.5 + Math.cos(ang) * dp * 88;
    const sy = seaY + Math.sin(ang) * dp * 78 + dp * dp * 52;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = (1 - dp) * 0.9;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5 + (d % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Foreground rolling ocean waves
  for (let layer = 0; layer < 2; layer += 1) {
    ctx.beginPath();
    ctx.moveTo(0, s);
    for (let x = 0; x <= s; x += 8) {
      const y = seaY + layer * 22 + Math.sin(x * 0.05 + t * (6.2 + layer * 1.6) + layer) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(s, s);
    ctx.closePath();
    ctx.fillStyle = layer === 0 ? `${pal.main}dd` : pal.bg0;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
}

// ----------------------------------------------------------------------------
// 6. KINETIC WINDMILL (windmill) — Rapidly spinning sails against racing clouds
// ----------------------------------------------------------------------------
function renderWindmill(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);

  // Fast racing sunlit clouds
  ctx.fillStyle = `${pal.hi}44`;
  for (let c = 0; c < 4; c += 1) {
    const cx = ((t * (78 + c * 22) + c * 85) % (s + 96)) - 48;
    const cy = s * (0.18 + c * 0.12);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hillside silhouette
  ctx.fillStyle = pal.bg0;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.8);
  ctx.quadraticCurveTo(s * 0.5, s * 0.64, s, s * 0.82);
  ctx.lineTo(s, s); ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.main;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Tall windmill tower
  const hubX = s * 0.5;
  const hubY = s * 0.43;
  ctx.fillStyle = pal.bg1;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(hubX - 16, hubY);
  ctx.lineTo(hubX + 16, hubY);
  ctx.lineTo(hubX + 30, s * 0.86);
  ctx.lineTo(hubX - 30, s * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing arched mill window
  ctx.fillStyle = pal.hi;
  ctx.beginPath();
  ctx.arc(hubX, s * 0.68, 7, Math.PI, 0);
  ctx.lineTo(hubX + 7, s * 0.77);
  ctx.lineTo(hubX - 7, s * 0.77);
  ctx.closePath();
  ctx.fill();

  // Rapidly spinning 4-blade lattice turbine sails!
  ctx.save();
  ctx.translate(hubX, hubY);
  ctx.rotate(t * 3.8);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 16;
  const bladeLen = s * 0.34;
  for (let b = 0; b < 4; b += 1) {
    ctx.rotate(Math.PI / 2);
    // Main spar
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(bladeLen, 0);
    ctx.stroke();
    // Lattice sail frame
    ctx.fillStyle = `${pal.hi}cc`;
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(14, 3, bladeLen - 16, 17);
    ctx.fill();
    ctx.stroke();
    // Cross ribs
    ctx.strokeStyle = pal.bg0;
    ctx.lineWidth = 1.4;
    for (let x = 28; x < bladeLen - 6; x += 15) {
      ctx.beginPath();
      ctx.moveTo(x, 3);
      ctx.lineTo(x, 20);
      ctx.stroke();
    }
  }
  // Hub medallion
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pal.main;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 7. SOLAR KOI POND (koi) — Twin articulated koi swimming in circling ripples
// ----------------------------------------------------------------------------
function renderKoi(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Expanding concentric pond ripples
  for (let r = 0; r < 4; r += 1) {
    const p = (t * 0.95 + r * 0.25) % 1;
    ctx.strokeStyle = pal.hi;
    ctx.globalAlpha = (1 - p) * 0.65;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, s * (0.08 + p * 0.42), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Draw twin swimming koi chasing each other in a brisk yin-yang orbit
  const orbitR = s * 0.25;
  for (let k = 0; k < 2; k += 1) {
    const baseAng = t * 2.55 + k * Math.PI;
    const isWhite = k === 0;

    // Articulated spine segments (head -> tail) for real fluid swimming!
    const segs = 9;
    const pts = [];
    for (let i = 0; i < segs; i += 1) {
      const a = baseAng - i * 0.145;
      const wiggle = Math.sin(t * 14 - i * 0.9 + k * Math.PI) * (i * 1.45);
      const rad = orbitR + wiggle;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }

    ctx.save();
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = 12;

    // Draw flowing tail fin
    const tTail = pts[segs - 1];
    const tPrev = pts[segs - 2];
    const tailAng = Math.atan2(tTail[1] - tPrev[1], tTail[0] - tPrev[0]);
    ctx.fillStyle = isWhite ? '#ffffff' : pal.hi;
    ctx.beginPath();
    ctx.moveTo(tPrev[0], tPrev[1]);
    ctx.lineTo(tTail[0] + Math.cos(tailAng + 0.55) * 18, tTail[1] + Math.sin(tailAng + 0.55) * 18);
    ctx.lineTo(tTail[0] + Math.cos(tailAng) * 8, tTail[1] + Math.sin(tailAng) * 8);
    ctx.lineTo(tTail[0] + Math.cos(tailAng - 0.55) * 18, tTail[1] + Math.sin(tailAng - 0.55) * 18);
    ctx.closePath();
    ctx.fill();

    // Draw tapering body circles along spine
    for (let i = segs - 1; i >= 0; i -= 1) {
      const r = i === 0 ? 11.5 : (i === 1 ? 13 : Math.max(3, 13.5 - i * 1.35));
      ctx.fillStyle = isWhite ? (i % 3 === 1 ? pal.main : '#ffffff') : (i % 3 === 1 ? '#ffffff' : pal.main);
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pectoral fins at segment 1
    const headAng = Math.atan2(pts[0][1] - pts[2][1], pts[0][0] - pts[2][0]);
    const finSpread = 0.85 + Math.sin(t * 11 + k) * 0.2;
    ctx.fillStyle = isWhite ? `${pal.hi}dd` : '#ffffffcc';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(
        pts[1][0] + Math.cos(headAng + side * 1.45) * 13,
        pts[1][1] + Math.sin(headAng + side * 1.45) * 13,
        11, 5, headAng + side * finSpread, 0, Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }
}

// ----------------------------------------------------------------------------
// 8. RISING FIREBIRD (phoenix) — Sweeping flapping wings & soaring ember storm
// ----------------------------------------------------------------------------
function renderPhoenix(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.46 + Math.sin(t * 6.5) * 10;

  // Intense rising ember vortex behind bird
  for (let i = 0; i < 26; i += 1) {
    const p = (t * 1.25 + i * 0.039) % 1;
    const ex = cx + Math.sin(t * 4.5 + i * 1.7) * (18 + p * 78);
    const ey = s * (0.96 - p * 0.96);
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : pal.hi;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    ctx.beginPath();
    ctx.arc(ex, ey, 1.8 + (i % 3) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Whipping twin streaming tail-plumes
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    for (let j = 1; j <= 10; j += 1) {
      const f = j / 10;
      const px = cx + side * (12 + f * 30) + Math.sin(f * 6.5 - t * 11 + side) * 14;
      const py = cy + 16 + f * s * 0.38;
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = side === 1 ? '#ffffff' : pal.hi;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Dramatic flapping phoenix wings
  const flap = Math.sin(t * 10.5);
  const wingTipY = -36 * flap - 10;
  const midY = -28 * flap - 22;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 22;

  for (const side of [-1, 1]) {
    const wg = ctx.createLinearGradient(0, 0, side * 90, wingTipY);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(0.5, pal.hi);
    wg.addColorStop(1, pal.main);
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;

    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(side * 44, midY, side * 92, wingTipY);
    ctx.lineTo(side * 68, wingTipY + 26);
    ctx.lineTo(side * 78, wingTipY + 38);
    ctx.lineTo(side * 46, 16 - flap * 10);
    ctx.lineTo(side * 24, 24 - flap * 6);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Swept crest & head
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(10, -14);
  ctx.lineTo(0, 22);
  ctx.lineTo(-10, -14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 9. STORM VIADUCT EXPRESS (train) — Streaking train + forked lightning + rain
// ----------------------------------------------------------------------------
function renderTrain(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);

  // Periodic bright forked lightning flash across upper storm sky!
  const flashCycle = (t * 1.35) % 1;
  if (flashCycle < 0.24) {
    const lx = s * (0.28 + (Math.floor(t * 1.35) % 3) * 0.22);
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = pal.hi;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(lx, 12);
    ctx.lineTo(lx - 14, 48);
    ctx.lineTo(lx + 10, 62);
    ctx.lineTo(lx - 18, 108);
    ctx.stroke();
    // Fork branch
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx + 10, 62);
    ctx.lineTo(lx + 28, 92);
    ctx.stroke();
    ctx.restore();
  }

  // Grand stone arched viaduct spanning frame
  const deckY = s * 0.64;
  ctx.fillStyle = pal.bg0;
  ctx.fillRect(0, deckY, s, s - deckY);
  // Carve out luminous viaduct arches
  ctx.fillStyle = pal.bg1;
  for (let a = 0; a < 4; a += 1) {
    const ax = 32 + a * 64;
    ctx.beginPath();
    ctx.arc(ax, deckY + 34, 21, Math.PI, 0);
    ctx.lineTo(ax + 21, s);
    ctx.lineTo(ax - 21, s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Illuminated deck rail
  ctx.strokeStyle = pal.hi;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, deckY); ctx.lineTo(s, deckY);
  ctx.stroke();

  // High-speed streaking express train with glowing headlight beam!
  const trainX = ((t * 280) % (s + 210)) - 170;
  const trainY = deckY - 27;

  // Volumetric headlight beam ahead of locomotive
  const beam = ctx.createLinearGradient(trainX + 132, trainY + 12, trainX + 225, trainY + 12);
  beam.addColorStop(0, '#ffffffcc');
  beam.addColorStop(0.5, `${pal.hi}55`);
  beam.addColorStop(1, `${pal.hi}00`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(trainX + 130, trainY + 6);
  ctx.lineTo(trainX + 230, trainY - 16);
  ctx.lineTo(trainX + 230, trainY + 34);
  ctx.lineTo(trainX + 130, trainY + 20);
  ctx.closePath();
  ctx.fill();

  // Sleek train cars
  ctx.save();
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 14;
  ctx.fillStyle = pal.main;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(trainX, trainY + 26);
  ctx.lineTo(trainX, trainY + 2);
  ctx.lineTo(trainX + 114, trainY + 2);
  ctx.quadraticCurveTo(trainX + 138, trainY + 4, trainX + 142, trainY + 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lit passenger windows
  ctx.fillStyle = '#ffffff';
  for (let w = 0; w < 6; w += 1) {
    ctx.fillRect(trainX + 10 + w * 18, trainY + 8, 12, 8);
  }
  ctx.restore();

  // Fast diagonal torrential rain streaks
  ctx.strokeStyle = `${pal.hi}99`;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 24; i += 1) {
    const rx = ((i * 23 - t * 140) % s + s) % s;
    const ry = ((i * 37 + t * 290) % s);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 18);
    ctx.stroke();
  }
}

// ----------------------------------------------------------------------------
// 10. KINETIC CABINET (16 Original Animated Worlds for Emblems A & B!)
// ----------------------------------------------------------------------------
function renderKineticCabinet(ctx, s, desc, t) {
  const pal = desc.palette;
  const cx = s * 0.5;
  const cy = s * 0.5;
  drawBackdrop(ctx, s, pal, t, desc.seed % 2);

  switch (desc.cabinetId) {
    case 'butterfly': {
      const bx = cx + Math.sin(t * 3.4) * 34;
      const by = cy + Math.cos(t * 4.8) * 26;
      const wing = 0.25 + 0.75 * Math.abs(Math.sin(t * 14));
      // Pollen trail
      for (let i = 0; i < 12; i += 1) {
        const pt = t - i * 0.05;
        ctx.fillStyle = pal.hi;
        ctx.globalAlpha = (1 - i / 12) * 0.75;
        ctx.beginPath();
        ctx.arc(cx + Math.sin(pt * 3.4) * 34, cy + Math.cos(pt * 4.8) * 26, 3.2 - i * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.cos(t * 3.4) * 0.35);
      for (const side of [-1, 1]) {
        ctx.fillStyle = pal.main;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(side * 24 * wing, -14, 28 * wing, 20, side * 0.4, 0, Math.PI * 2);
        ctx.ellipse(side * 18 * wing, 16, 20 * wing, 15, -side * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -24, 6, 48);
      ctx.restore();
      break;
    }

    case 'planet': {
      // Fast orbiting moons & tilted Saturnian rings
      const tilt = -0.35 + Math.sin(t * 1.8) * 0.1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      // Back ring arc
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 82, 24, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      // Planet sphere
      const pg = ctx.createRadialGradient(-14, -14, 4, 0, 0, 46);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.45, pal.hi);
      pg.addColorStop(1, pal.main);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      // Front ring arc
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, 82, 24, 0, 0, Math.PI);
      ctx.stroke();
      // Orbiting bright moon
      const ma = t * 4.2;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(Math.cos(ma) * 86, Math.sin(ma) * 28, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'balloon': {
      // Racing clouds passing downward to create strong upward ascent
      ctx.fillStyle = `${pal.hi}44`;
      for (let i = 0; i < 5; i += 1) {
        const y = ((t * 95 + i * 58) % (s + 40)) - 20;
        const x = 36 + ((i * 53) % (s - 72));
        ctx.beginPath();
        ctx.ellipse(x, y, 28, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const bx = cx + Math.sin(t * 2.6) * 16;
      const by = cy - 10 + Math.cos(t * 3.6) * 12;
      ctx.save();
      ctx.translate(bx, by);
      // Basket & ropes
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 34); ctx.lineTo(-10, 58);
      ctx.moveTo(14, 34); ctx.lineTo(10, 58);
      ctx.stroke();
      ctx.fillStyle = pal.hi;
      ctx.fillRect(-13, 56, 26, 16);
      // Pulsing burner flame
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 44, 5 + Math.abs(Math.sin(t * 15)) * 5, 0, Math.PI * 2);
      ctx.fill();
      // Balloon envelope
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -10, 46, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.lineTo(16, 36); ctx.lineTo(-16, 36); ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Vertical decorative gores
      ctx.beginPath();
      ctx.ellipse(0, -10, 18, 45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'clockwork': {
      const drawGear = (gx, gy, r, teeth, rot, col) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i += 1) {
          const a = (i * Math.PI) / teeth;
          const rad = i % 2 === 0 ? r : r - 11;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.bg0;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawGear(cx - 26, cy - 18, 50, 10, t * 2.6, pal.main);
      drawGear(cx + 38, cy + 28, 38, 8, -t * 3.25 + 0.4, pal.hi);
      drawGear(cx + 42, cy - 46, 26, 6, -t * 4.3, '#ffffff');
      break;
    }

    case 'wave': {
      // Curling barrel ocean wave & flying spray crest
      const shift = Math.sin(t * 4.5) * 14;
      ctx.fillStyle = pal.main;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.lineTo(0, s * 0.62);
      ctx.bezierCurveTo(s * 0.22, s * 0.14 + shift, s * 0.72, s * 0.1 + shift, s * 0.76, s * 0.44);
      ctx.bezierCurveTo(s * 0.64, s * 0.32, s * 0.44, s * 0.44, s * 0.56, s * 0.68);
      ctx.lineTo(s, s * 0.64);
      ctx.lineTo(s, s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 16; i += 1) {
        const p = (t * 2.1 + i * 0.062) % 1;
        const sx = s * 0.68 + p * 60 + Math.cos(i) * 12;
        const sy = s * 0.38 - Math.sin(p * Math.PI) * 34 + p * 44;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'volcano': {
      // Erupting glowing volcanic bombs & billowing ash
      for (let i = 0; i < 16; i += 1) {
        const p = (t * 1.65 + i * 0.063) % 1;
        const vx = ((i % 2 === 0 ? 1 : -1) * (16 + (i % 5) * 16));
        const px = cx + vx * p;
        const py = s * 0.44 - Math.sin(p * Math.PI) * 84 + p * 48;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : pal.hi;
        ctx.globalAlpha = 1 - p * 0.85;
        ctx.beginPath();
        ctx.arc(px, py, 4.5 * (1 - p * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Mountain cone
      ctx.fillStyle = pal.bg0;
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(22, s); ctx.lineTo(cx - 24, s * 0.44);
      ctx.lineTo(cx + 24, s * 0.44); ctx.lineTo(s - 22, s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing molten lava streams
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 8, s * 0.44);
      ctx.quadraticCurveTo(cx - 16 + Math.sin(t * 7) * 4, s * 0.68, cx - 28, s * 0.94);
      ctx.moveTo(cx + 10, s * 0.44);
      ctx.quadraticCurveTo(cx + 20, s * 0.72, cx + 32, s * 0.94);
      ctx.stroke();
      break;
    }

    case 'dolphin': {
      // Agile leaping dolphin vaulting in a glowing circle
      const a = t * 4.0;
      const dx = cx + Math.cos(a) * 56;
      const dy = cy + Math.sin(a) * 48;
      // Glowing splash ring
      ctx.strokeStyle = `${pal.hi}88`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.quadraticCurveTo(8, -16, -24, -4);
      ctx.lineTo(-34, -14); ctx.lineTo(-28, 0); ctx.lineTo(-34, 14);
      ctx.lineTo(-22, 6);
      ctx.quadraticCurveTo(8, 12, 30, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'rocket': {
      // Speeding star streaks downward
      ctx.strokeStyle = `${pal.hi}99`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 18; i += 1) {
        const sx = 24 + ((i * 37) % (s - 48));
        const sy = ((t * 320 + i * 29) % s);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 20); ctx.stroke();
      }
      const rx = cx + Math.sin(t * 14) * 3;
      const ry = cy + Math.sin(t * 4) * 14;
      ctx.save();
      ctx.translate(rx, ry);
      // Roaring exhaust plume
      const flameH = 44 + Math.sin(t * 28) * 18;
      ctx.fillStyle = pal.hi;
      ctx.beginPath();
      ctx.moveTo(-14, 34); ctx.lineTo(0, 34 + flameH); ctx.lineTo(14, 34); ctx.closePath();
      ctx.fill();
      // Rocket body & fins
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.quadraticCurveTo(22, -24, 18, 34);
      ctx.lineTo(-18, 34);
      ctx.quadraticCurveTo(-22, -24, 0, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.moveTo(-18, 12); ctx.lineTo(-36, 40); ctx.lineTo(-16, 34); ctx.closePath();
      ctx.moveTo(18, 12); ctx.lineTo(36, 40); ctx.lineTo(16, 34); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.bg1;
      ctx.beginPath(); ctx.arc(0, -10, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    }

    case 'galleon': {
      const rock = Math.sin(t * 4.4) * 0.22;
      const bob = Math.cos(t * 4.4) * 10;
      ctx.save();
      ctx.translate(cx, cy + 12 + bob);
      ctx.rotate(rock);
      // Tall masts & billowing sails
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, -68); ctx.quadraticCurveTo(38, -42, 4, -14); ctx.closePath();
      ctx.moveTo(-30, -50); ctx.quadraticCurveTo(2, -30, -24, -14); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Hull
      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.moveTo(-54, -8); ctx.lineTo(58, -8); ctx.lineTo(38, 22); ctx.lineTo(-42, 22); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
      // Steep animated waves
      ctx.beginPath();
      ctx.moveTo(0, s);
      for (let x = 0; x <= s; x += 8) {
        ctx.lineTo(x, s * 0.72 + Math.sin(x * 0.055 - t * 6.5) * 12);
      }
      ctx.lineTo(s, s); ctx.closePath();
      ctx.fillStyle = pal.bg0; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      break;
    }

    case 'crane': {
      // Gliding origami crane with crisp flapping faceted wings
      const flap = Math.sin(t * 11) * 34;
      ctx.save();
      ctx.translate(cx + Math.sin(t * 2.5) * 18, cy + Math.cos(t * 3.2) * 14);
      ctx.rotate(Math.sin(t * 2.5) * 0.16);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 2.6;
      // Back wing
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(14, -18 - flap); ctx.lineTo(28, 4); ctx.closePath();
      ctx.fillStyle = pal.hi; ctx.fill(); ctx.stroke();
      // Body & neck/head + tail
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-48, -24); ctx.lineTo(-34, -30); ctx.lineTo(-18, 6);
      ctx.lineTo(20, 12); ctx.lineTo(54, -22); ctx.lineTo(28, 22); ctx.lineTo(-26, 20);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Front wing
      ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-6, -24 + flap); ctx.lineTo(24, 10); ctx.closePath();
      ctx.fillStyle = pal.main; ctx.fill(); ctx.stroke();
      ctx.restore();
      break;
    }

    case 'flame': {
      // Dancing triple sacred flame tongues
      for (let i = 0; i < 3; i += 1) {
        const fx = cx + (i - 1) * 34;
        const h = (i === 1 ? 116 : 82) + Math.sin(t * 14 + i * 2) * 18;
        const sway = Math.sin(t * 9 + i * 1.7) * 18;
        ctx.fillStyle = i === 1 ? '#ffffff' : pal.main;
        ctx.strokeStyle = pal.hi;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(fx - 26, s * 0.82);
        ctx.quadraticCurveTo(fx - 32, s * 0.82 - h * 0.5, fx + sway, s * 0.82 - h);
        ctx.quadraticCurveTo(fx + 32, s * 0.82 - h * 0.5, fx + 26, s * 0.82);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      break;
    }

    case 'stag': {
      // Bounding celestial stag leaping across ridge
      const stride = Math.sin(t * 9.5);
      const jumpY = cy + 6 - Math.abs(stride) * 24;
      ctx.save();
      ctx.translate(cx, jumpY);
      ctx.rotate(-stride * 0.16);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 2.6;
      // Torso & neck & head
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 15, -0.1, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(22, -6); ctx.lineTo(44, -36); ctx.lineTo(62, -32); ctx.lineTo(48, -20); ctx.lineTo(34, 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Branching antlers
      ctx.strokeStyle = pal.hi; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(46, -36); ctx.lineTo(42, -66); ctx.moveTo(44, -50); ctx.lineTo(58, -60);
      ctx.moveTo(43, -56); ctx.lineTo(30, -64);
      ctx.stroke();
      // Galloping legs
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(24, 10); ctx.lineTo(36 + stride * 18, 42);
      ctx.moveTo(-24, 10); ctx.lineTo(-42 - stride * 18, 42);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'maelstrom': {
      // Rapidly spinning spiral ocean vortex
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 4.5);
      for (let arm = 0; arm < 5; arm += 1) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        for (let k = 0; k < 28; k += 1) {
          const f = k / 27;
          const a = f * 3.6;
          const r = 8 + f * 94;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.strokeStyle = arm % 2 === 0 ? '#ffffff' : pal.hi;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'compass': {
      // Briskly oscillating astrolabe compass needle inside rotating degree rings
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = pal.hi; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.rotate(-t * 1.4);
      for (let i = 0; i < 12; i += 1) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62);
        ctx.lineTo(Math.cos(a) * 74, Math.sin(a) * 74);
        ctx.stroke();
      }
      ctx.restore();
      ctx.rotate(Math.sin(t * 5.2) * 1.15 + t * 0.9);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(14, 0); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.main;
      ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(14, 0); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      break;
    }

    case 'rainpond': {
      // Rapid cascading monsoon drop ripples across water surface
      for (let i = 0; i < 6; i += 1) {
        const p = (t * 1.35 + i * 0.17) % 1;
        const rx = 46 + ((i * 61) % (s - 92));
        const ry = 54 + ((i * 47) % (s - 108));
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : pal.hi;
        ctx.globalAlpha = (1 - p) * 0.95;
        ctx.lineWidth = 3 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.ellipse(rx, ry, 8 + p * 54, 4 + p * 26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    default: {
      // Cloud Airship cruising across sunlit sky with spinning rear propeller
      const ax = ((t * 120) % (s + 140)) - 70;
      const ay = cy - 6 + Math.sin(t * 3.8) * 12;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = pal.main;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(0, 0, 56, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Gondola
      ctx.fillStyle = pal.hi;
      ctx.fillRect(-16, 26, 32, 12);
      // Spinning tail propeller
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
      const prop = Math.sin(t * 28) * 18;
      ctx.beginPath(); ctx.moveTo(-60, -prop); ctx.lineTo(-60, prop); ctx.stroke();
      ctx.restore();
      break;
    }
  }
}

// ----------------------------------------------------------------------------
// 11. CASCADING PRISM ARCADE BLOCKS (tetris_*)
// ----------------------------------------------------------------------------
function renderArcadeTetris(ctx, s, desc, t) {
  const pal = desc.palette;
  drawBackdrop(ctx, s, pal, t, 1);

  // Fast scrolling luminous grid
  ctx.strokeStyle = `${pal.hi}33`;
  ctx.lineWidth = 1.2;
  const step = 24;
  const shift = (t * 64) % step;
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
  const cell = s * 0.165;
  const totalW = (maxX + 1) * cell;
  const totalH = (maxY + 1) * cell;
  const dropOffset = Math.sin(t * 5.2) * 18;
  const ox = (s - totalW) * 0.5;
  const oy = (s - totalH) * 0.5 + dropOffset;

  ctx.save();
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 16;
  for (const [bx, by] of blocks) {
    const x = ox + bx * cell;
    const y = oy + by * cell;
    ctx.fillStyle = pal.main;
    ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
    ctx.fillStyle = pal.hi;
    ctx.fillRect(x + 4, y + 4, cell - 8, 7);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
  }
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 12. ROSE WINDOW STAINED-GLASS VORONOI (hyper-animated shifting facets!)
// ----------------------------------------------------------------------------
function renderLivingVoronoi(ctx, s, desc, t) {
  const rng = createLehmerRng(desc.seed || 42);
  const count = Math.min(8, Math.max(5, desc.cellCount || 7));
  const sites = [];
  for (let i = 0; i < count; i += 1) {
    const bx = 0.2 + rng() * 0.6;
    const by = 0.2 + rng() * 0.6;
    const fx = 1.6 + rng() * 2.2;
    const fy = 1.6 + rng() * 2.2;
    const ph = rng() * Math.PI * 2;
    const hue = Math.floor(rng() * 360);
    const sat = 78 + Math.floor(rng() * 20);
    const lit = 44 + Math.floor(rng() * 24);
    sites.push({
      x: (bx + 0.17 * Math.sin(t * fx + ph)) * s,
      y: (by + 0.17 * Math.cos(t * fy + ph * 1.3)) * s,
      col: hslToHex((hue + t * 28) % 360, sat, lit),
      hi: hslToHex((hue + t * 28) % 360, sat, Math.min(92, lit + 28)),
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
      ctx.strokeStyle = 'rgba(20, 18, 16, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
  }
}

// ----------------------------------------------------------------------------
// 13. KINETIC SILK GENERATIVE FILM (fast harmonic waves & orbiting spirograph)
// ----------------------------------------------------------------------------
function renderLivingGenerative(ctx, s, desc, t) {
  const rng = createLehmerRng(desc.seed || 101);
  const h0 = Math.floor(rng() * 360);
  const h1 = (h0 + 115 + Math.floor(rng() * 90)) % 360;
  const h2 = (h1 + 95 + Math.floor(rng() * 80)) % 360;
  const c0 = hslToHex(h0, 80, 14);
  const c1 = hslToHex(h1, 90, 56);
  const c2 = hslToHex(h2, 94, 68);

  const bg = ctx.createLinearGradient(0, 0, s, s);
  bg.addColorStop(0, c0);
  bg.addColorStop(1, hslToHex(h1, 60, 11));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  // Fast sweeping silk waves
  for (let w = 0; w < 4; w += 1) {
    const wy = s * (0.2 + w * 0.2);
    ctx.beginPath();
    for (let x = 0; x <= s; x += 8) {
      const y = wy + Math.sin(x * 0.042 - t * (4.4 + w * 0.8) + w * 1.9) * 24;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = w % 2 === 0 ? c1 : c2;
    ctx.lineWidth = 9;
    ctx.globalAlpha = 0.72;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Spinning luminous harmonic rose curve centerpiece
  const petals = 3 + Math.floor(rng() * 4);
  const cx = s * 0.5;
  const cy = s * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 2.4);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = `${c2}aa`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    const rad = s * (0.2 + 0.14 * Math.cos(petals * a + t * 4.5));
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 14. CHROMATIC FLUID AURORA (color-only / dual-channel cubes)
// ----------------------------------------------------------------------------
function renderChromaticNebula(ctx, s, desc, t) {
  const pal = desc.palette;
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.5;

  for (let i = 0; i < 4; i += 1) {
    const ang = t * (2.2 + i * 0.5) + i * 1.57;
    const ox = cx + Math.cos(ang) * s * 0.22;
    const oy = cy + Math.sin(ang * 1.4) * s * 0.22;
    const rad = ctx.createRadialGradient(ox, oy, 4, ox, oy, s * 0.38);
    rad.addColorStop(0, i % 2 === 0 ? '#ffffff' : pal.hi);
    rad.addColorStop(0.45, pal.main);
    rad.addColorStop(1, `${pal.bg0}00`);
    ctx.fillStyle = rad;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(ox, oy, s * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 18; i += 1) {
    const a = t * 2.8 + (i * Math.PI * 2) / 18;
    const r = s * (0.16 + 0.2 * Math.sin(t * 3.4 + i));
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Renders one live animated cinema frame onto a square Canvas2D context at `timeSec`.
 */
export function drawVideoSceneFrame(ctx, size, descriptor, timeSec, { transparent = false } = {}) {
  if (!ctx || !descriptor) return;
  const s = size;
  const pal = descriptor.palette || SCENE_PALETTES.inner;
  const t = Number(timeSec) || 0;

  ctx.save();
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

  drawCinemaFrame(ctx, s, pal, t, transparent);
  ctx.restore();
}

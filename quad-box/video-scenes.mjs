/**
 * Procedural Real-Time Video Scene Engine for Quad Box Cube Faces.
 *
 * Replaces static icons/pictures inside every stimulus cube with miniature
 * living 60fps animated cinema worlds. Each shape/image maps deterministically
 * to an unforgettable motion diorama while the trial's Color drives an
 * unmistakable chromatic film-grade palette + cinema frame so both Color (F)
 * and Scene/Shape (J) remain 100% independently readable in Quad N-Back.
 *
 * Pure descriptor resolution & palette math are zero-DOM for fast Node testing.
 */

import { COLORS_DARK, COLORS_LIGHT, createLehmerRng } from './engine.mjs';

/**
 * Curated cinema-grade palettes for every Quad Box color so each video scene
 * has a rich dark backdrop, luminous midtone, glowing accent, and crisp frame
 * that keeps all 8 colors immediately distinguishable at a glance.
 */
const SCENE_PALETTES = {
  red:    { bg0: '#1a0208', bg1: '#520618', main: '#ff2846', hi: '#ff9aad', glow: '#ff1e3c', frame: '#ff2947' },
  green:  { bg0: '#021a0b', bg1: '#074d22', main: '#16e865', hi: '#a3ffc4', glow: '#0fe35c', frame: '#19e666' },
  blue:   { bg0: '#030824', bg1: '#0c2378', main: '#3366ff', hi: '#a3c2ff', glow: '#295bff', frame: '#3b71ff' },
  yellow: { bg0: '#1c1402', bg1: '#593f04', main: '#ffe133', hi: '#fff6a6', glow: '#ffd60a', frame: '#ffe338' },
  purple: { bg0: '#150526', bg1: '#421275', main: '#b84dff', hi: '#e6b8ff', glow: '#a633ff', frame: '#bd59ff' },
  cyan:   { bg0: '#02191f', bg1: '#074f61', main: '#1cf2ff', hi: '#b5fbff', glow: '#00e5ff', frame: '#29f3ff' },
  orange: { bg0: '#1f0b02', bg1: '#632605', main: '#ff851b', hi: '#ffd09e', glow: '#ff7300', frame: '#ff8c24' },
  pink:   { bg0: '#210414', bg1: '#690f42', main: '#ff5cb8', hi: '#ffc2e5', glow: '#ff42ab', frame: '#ff66bd' },
  inner:  { bg0: '#0b0e18', bg1: '#1e2940', main: '#e2e8f0', hi: '#ffffff', glow: '#93c5fd', frame: '#f8fafc' },
};

const LIGHT_FRAME_OVERRIDE = {
  inner: { bg0: '#121826', bg1: '#27344d', main: '#f1f5f9', hi: '#ffffff', glow: '#60a5fa', frame: '#1e293b' },
};

/**
 * 9 Signature Living Cinema Scenes mapped 1:1 to Quad Box's 9 Basic Shapes.
 */
export const BASIC_VIDEO_SCENES = {
  star:       { id: 'supernova',  title: 'Supernova Orbit',     kind: 'cinema' },
  heart:      { id: 'heartbeat',  title: 'Bioluminescent Pulse', kind: 'cinema' },
  crescent:   { id: 'moon-ocean', title: 'Moonlit Ocean Tide',  kind: 'cinema' },
  triangle:   { id: 'aurora-peak', title: 'Alpine Aurora',      kind: 'cinema' },
  diamond:    { id: 'prism-vault', title: 'Prism Laser Vault',  kind: 'cinema' },
  cross:      { id: 'lighthouse', title: 'Storm Lighthouse',    kind: 'cinema' },
  octagon:    { id: 'warp-tunnel', title: 'Hyperspace Tunnel',  kind: 'cinema' },
  hemicircle: { id: 'sunrise-sea', title: 'Horizon Sunrise',    kind: 'cinema' },
  square:     { id: 'neon-city',  title: 'Rainy Neon Metro',    kind: 'cinema' },
};

/**
 * 9 Tetris Arcade Motion Scenes (animated falling blocks & kinetic grids).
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
 * Returns a cinema color palette for any Quad Box color key (basic color name,
 * gradient_*, voronoi_*, generative_*, or empty/inner).
 */
export function getSceneColorPalette(color, theme = 'dark') {
  if (!color || color === 'inner') {
    return theme === 'light' ? LIGHT_FRAME_OVERRIDE.inner : SCENE_PALETTES.inner;
  }
  if (SCENE_PALETTES[color]) {
    return SCENE_PALETTES[color];
  }
  // Seeded procedural palette for gradient_*, voronoi_*, generative_* color modes
  const seed = parseInt(String(color).replace(/^\D+/, ''), 10) || hashString(String(color));
  const rng = createLehmerRng(seed);
  const h0 = Math.floor((seed % 360) || rng() * 360);
  const h1 = (h0 + 95 + Math.floor(rng() * 110)) % 360;
  return {
    bg0: hslToHex(h0, 68, 8),
    bg1: hslToHex(h1, 62, 22),
    main: hslToHex(h0, 92, 58),
    hi: hslToHex(h1, 95, 80),
    glow: hslToHex(h1, 95, 56),
    frame: hslToHex(h0, 92, 62),
    isProceduralColor: true,
    colorSeed: seed,
    hue0: h0,
    hue1: h1,
  };
}

/**
 * Pure deterministic resolver mapping any Quad Box stimulus `{ shape, color, image, theme }`
 * to a living video-scene descriptor.
 */
export function resolveVideoSceneDescriptor({ shape, color, image, theme = 'dark', svgId = '' } = {}) {
  const palette = getSceneColorPalette(color || (image ? image : 'inner'), theme);

  // 1. Standalone Image mode (Voronoi or Generative kinetic cinema)
  if (image) {
    const isVoronoi = image.startsWith('voronoi');
    const parts = image.split('_');
    const seed = parseInt(parts[1], 10) || hashString(image);
    const cellCount = isVoronoi ? Math.max(4, parseInt(parts[2], 10) || 6) : 6;
    return {
      key: `img|${image}|${theme}`,
      sceneType: isVoronoi ? 'living-voronoi' : 'living-generative',
      sceneId: image,
      title: isVoronoi ? 'Living Stained Glass' : 'Generative Motion Film',
      seed,
      cellCount,
      palette,
      theme,
      svgId,
    };
  }

  // 2. Basic 9 shapes -> 9 signature miniature cinema worlds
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

  // 3. Tetris shapes -> 9 kinetic arcade fall video scenes
  if (shape && TETRIS_SHAPES_GRID[shape]) {
    return {
      key: `tetris|${shape}|${color || 'inner'}|${theme}`,
      sceneType: 'arcade-tetris',
      sceneId: shape,
      title: `Arcade ${shape.replace('tetris_', '').toUpperCase()}`,
      blocks: TETRIS_SHAPES_GRID[shape],
      seed: hashString(shape),
      palette,
      colorMode: color || 'inner',
      theme,
      svgId,
    };
  }

  // 4. Icons A / Icons B -> Living kinetic diorama framing the animated icon emblem
  if (shape) {
    return {
      key: `icon|${shape}|${color || 'inner'}|${theme}`,
      sceneType: 'living-emblem',
      sceneId: shape,
      title: shape.replace(/^(full_|big_)/, '').replace(/_/g, ' '),
      seed: hashString(shape),
      palette,
      colorMode: color || 'inner',
      theme,
      svgId,
    };
  }

  // 5. Color-only or Dual-mode (position + audio only) -> Living chromatic aurora / plasma reel
  if (color && color.startsWith('voronoi')) {
    const parts = color.split('_');
    return {
      key: `col-vor|${color}|${theme}`,
      sceneType: 'living-voronoi',
      sceneId: color,
      title: 'Living Stained Glass',
      seed: parseInt(parts[1], 10) || hashString(color),
      cellCount: Math.max(4, parseInt(parts[2], 10) || 6),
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
      title: 'Generative Motion Film',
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
    title: 'Chromatic Nebula',
    seed: hashString(color || 'inner'),
    palette,
    colorMode: color || 'inner',
    theme,
    svgId,
  };
}

// ============================================================================
// REAL-TIME CANVAS2D CINEMA RENDERERS (256x256 @ up to 60fps)
// ============================================================================

function drawBackdrop(ctx, s, pal, t, variant = 0) {
  const grad = ctx.createLinearGradient(0, 0, variant ? s : 0, s);
  grad.addColorStop(0, pal.bg0);
  grad.addColorStop(0.55, pal.bg1);
  grad.addColorStop(1, pal.bg0);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Subtle living atmospheric radial bloom
  const bx = s * (0.5 + 0.12 * Math.sin(t * 0.9));
  const by = s * (0.45 + 0.08 * Math.cos(t * 0.7));
  const rad = ctx.createRadialGradient(bx, by, s * 0.04, bx, by, s * 0.56);
  rad.addColorStop(0, `${pal.glow}55`);
  rad.addColorStop(1, `${pal.bg0}00`);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, s, s);
}

function drawCinemaFrame(ctx, s, pal, t, transparent = false) {
  // Subtle film-gate scanline shimmer
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  const scanY = ((t * 68) % (s + 40)) - 20;
  ctx.fillRect(0, scanY, s, 6);

  // Bold vivid color-keyed cinema border so Color (F) is unmistakable at a glance!
  const bw = transparent ? 5 : 10;
  ctx.strokeStyle = pal.frame;
  ctx.lineWidth = bw;
  ctx.strokeRect(bw * 0.5, bw * 0.5, s - bw, s - bw);

  // Crisp inner hairline & corner viewfinder brackets (subtle cinema lens feel)
  ctx.strokeStyle = `${pal.hi}88`;
  ctx.lineWidth = 1.5;
  const m = bw + 6;
  const len = 14;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
  // Top-right
  ctx.moveTo(s - m - len, m); ctx.lineTo(s - m, m); ctx.lineTo(s - m, m + len);
  // Bottom-left
  ctx.moveTo(m, s - m - len); ctx.lineTo(m, s - m); ctx.lineTo(m + len, s - m);
  // Bottom-right
  ctx.moveTo(s - m - len, s - m); ctx.lineTo(s - m, s - m); ctx.lineTo(s - m, s - m - len);
  ctx.stroke();
  ctx.restore();
}

// 1. SUPERNOVA ORBIT (star)
function renderSupernova(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Parallax twinkling starfield
  for (let i = 0; i < 24; i += 1) {
    const a = i * 2.39996;
    const dist = ((i * 19 + t * 28) % (s * 0.44)) + s * 0.06;
    const x = cx + Math.cos(a + t * 0.25) * dist;
    const y = cy + Math.sin(a + t * 0.25) * dist;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 3.5 + i));
    ctx.fillStyle = i % 3 === 0 ? pal.hi : '#ffffff';
    ctx.globalAlpha = tw * 0.85;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Twin streaking comets orbiting the supernova
  for (let c = 0; c < 2; c += 1) {
    const ang = t * (c === 0 ? 1.9 : -1.45) + c * Math.PI;
    const rx = s * (c === 0 ? 0.36 : 0.29);
    const ry = s * (c === 0 ? 0.16 : 0.33);
    const px = cx + Math.cos(ang) * rx;
    const py = cy + Math.sin(ang) * ry;
    const tx = cx + Math.cos(ang - 0.55) * rx;
    const ty = cy + Math.sin(ang - 0.55) * ry;
    const cg = ctx.createLinearGradient(px, py, tx, ty);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.4, pal.hi);
    cg.addColorStop(1, `${pal.main}00`);
    ctx.strokeStyle = cg;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pulsing radiant 5-pointed Supernova Star
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.55);
  const pulse = 1 + 0.1 * Math.sin(t * 4.4);
  const rOut = s * 0.27 * pulse;
  const rIn = rOut * 0.44;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  const sg = ctx.createRadialGradient(0, 0, rIn * 0.15, 0, 0, rOut);
  sg.addColorStop(0, '#ffffff');
  sg.addColorStop(0.45, pal.hi);
  sg.addColorStop(1, pal.main);
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

// 2. BIOLUMINESCENT PULSE / BEATING HEART (heart)
function renderHeartbeat(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.48;

  // Cardiac double-thump beat waveform
  const beatPhase = (t * 1.45) % 1;
  const lub = Math.exp(-Math.pow((beatPhase - 0.14) * 14, 2));
  const dub = 0.65 * Math.exp(-Math.pow((beatPhase - 0.30) * 16, 2));
  const beat = lub + dub;

  // Expanding sonar pulse rings synchronized with heartbeat
  for (let r = 0; r < 3; r += 1) {
    const p = (t * 0.85 + r / 3) % 1;
    const rad = s * (0.12 + p * 0.42);
    ctx.strokeStyle = pal.hi;
    ctx.globalAlpha = (1 - p) * 0.65;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Scrolling live ECG trace across lower third
  ctx.strokeStyle = pal.hi;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const baseY = s * 0.82;
  for (let x = 14; x < s - 14; x += 3) {
    const u = ((x / s) * 2.2 - t * 1.1) % 1;
    const w = u < 0 ? u + 1 : u;
    let dy = 0;
    if (w > 0.35 && w < 0.42) dy = -18 * Math.sin(((w - 0.35) / 0.07) * Math.PI);
    else if (w >= 0.42 && w < 0.47) dy = 11 * Math.sin(((w - 0.42) / 0.05) * Math.PI);
    else if (w > 0.52 && w < 0.62) dy = -6 * Math.sin(((w - 0.52) / 0.10) * Math.PI);
    if (x === 14) ctx.moveTo(x, baseY + dy);
    else ctx.lineTo(x, baseY + dy);
  }
  ctx.stroke();

  // Rising glowing ember sparks
  for (let i = 0; i < 14; i += 1) {
    const prog = (t * 0.42 + i * 0.071) % 1;
    const x = cx + Math.sin(i * 2.4 + t * 2) * s * 0.3;
    const y = s * (0.85 - prog * 0.72);
    ctx.fillStyle = pal.hi;
    ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.8;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Living Beating Heart Silhouette
  ctx.save();
  ctx.translate(cx, cy);
  const sc = (s / 256) * (0.94 + beat * 0.2);
  ctx.scale(sc, sc);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 16 + beat * 14;
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.bezierCurveTo(-76, 4, -76, -54, -36, -56);
  ctx.bezierCurveTo(-12, -58, 0, -34, 0, -24);
  ctx.bezierCurveTo(0, -34, 12, -58, 36, -56);
  ctx.bezierCurveTo(76, -54, 76, 4, 0, 48);
  ctx.closePath();
  const hg = ctx.createRadialGradient(-14, -18, 6, 0, 0, 72);
  hg.addColorStop(0, '#ffffff');
  hg.addColorStop(0.35, pal.hi);
  hg.addColorStop(1, pal.main);
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

// 3. MOONLIT OCEAN TIDE (crescent)
function renderMoonOcean(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);

  // Twinkling sky stars
  for (let i = 0; i < 16; i += 1) {
    const sx = ((i * 53 + 21) % (s - 32)) + 16;
    const sy = ((i * 31 + 18) % (s * 0.48)) + 14;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.8 + i * 1.3));
    ctx.fillRect(sx, sy, 2.2, 2.2);
  }
  ctx.globalAlpha = 1;

  // Drifting translucent cloud wisps
  ctx.fillStyle = `${pal.hi}30`;
  for (let c = 0; c < 3; c += 1) {
    const cx = ((t * (18 + c * 9) + c * 95) % (s + 90)) - 45;
    const cy = s * (0.22 + c * 0.14);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous Crescent Moon gently swaying
  ctx.save();
  const mx = s * 0.5 + Math.sin(t * 0.9) * 6;
  const my = s * 0.34 + Math.cos(t * 0.8) * 4;
  const mr = s * 0.2;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = pal.hi;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();
  // Cut out inner shadow disc to form crisp crescent
  ctx.shadowBlur = 0;
  ctx.fillStyle = pal.bg1;
  ctx.beginPath();
  ctx.arc(mx + mr * 0.42, my - mr * 0.16, mr * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rolling animated ocean waves + shimmering moonlight reflection path
  const horizon = s * 0.62;
  for (let layer = 0; layer < 4; layer += 1) {
    const yBase = horizon + layer * 22;
    ctx.beginPath();
    ctx.moveTo(0, s);
    for (let x = 0; x <= s; x += 8) {
      const y = yBase + Math.sin(x * 0.045 + t * (2.2 + layer * 0.65) + layer * 1.4) * (5 + layer * 1.8);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(s, s);
    ctx.closePath();
    ctx.fillStyle = layer % 2 === 0 ? `${pal.main}bb` : `${pal.bg0}dd`;
    ctx.fill();
    ctx.strokeStyle = pal.hi;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Shimmering vertical moonlight ripples on the water
  for (let i = 0; i < 7; i += 1) {
    const ry = horizon + 10 + i * 11;
    const rw = (28 - i * 2.2) + Math.sin(t * 5 + i * 1.7) * 8;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.72 - i * 0.08;
    ctx.fillRect(mx - rw * 0.5, ry, rw, 2.6);
  }
  ctx.globalAlpha = 1;
}

// 4. ALPINE AURORA & FALLING SNOW (triangle)
function renderAuroraPeak(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);

  // Flowing northern-lights aurora ribbons in upper sky
  for (let r = 0; r < 3; r += 1) {
    ctx.beginPath();
    for (let x = 0; x <= s; x += 6) {
      const y = s * (0.2 + r * 0.08) + Math.sin(x * 0.032 + t * (1.8 + r * 0.4) + r) * 16;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = r === 0 ? '#ffffff' : (r === 1 ? pal.hi : pal.main);
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 10 - r * 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Dramatic Hero Alpine Triangle Mountain Peak + Twin Side Peaks
  const drawPeak = (px, py, bw, bh, fillCol, snow) => {
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - bw * 0.5, py + bh);
    ctx.lineTo(px + bw * 0.5, py + bh);
    ctx.closePath();
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    if (snow) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - bw * 0.18, py + bh * 0.34);
      ctx.lineTo(px - bw * 0.05, py + bh * 0.27);
      ctx.lineTo(px + bw * 0.06, py + bh * 0.36);
      ctx.lineTo(px + bw * 0.18, py + bh * 0.32);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  };

  drawPeak(s * 0.24, s * 0.46, s * 0.46, s * 0.48, pal.bg1, false);
  drawPeak(s * 0.78, s * 0.50, s * 0.44, s * 0.44, pal.bg1, false);
  drawPeak(s * 0.5, s * 0.22, s * 0.68, s * 0.70, pal.main, true);

  // Drifting animated snowflakes across foreground
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 22; i += 1) {
    const sx = ((i * 37 + Math.sin(t * 1.4 + i) * 18 + t * 14) % s + s) % s;
    const sy = ((i * 29 + t * (44 + (i % 4) * 12)) % s);
    ctx.globalAlpha = 0.55 + 0.4 * (i % 2);
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// 5. PRISM LASER VAULT (diamond)
function renderPrismVault(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Sweeping refracted laser beams radiating from spinning crystal diamond
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 8; i += 1) {
    const a = t * 1.15 + (i * Math.PI) / 4;
    const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, i % 2 === 0 ? pal.hi : pal.main);
    grad.addColorStop(1, `${pal.main}00`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.08) * s * 0.58, Math.sin(a - 0.08) * s * 0.58);
    ctx.lineTo(Math.cos(a + 0.08) * s * 0.58, Math.sin(a + 0.08) * s * 0.58);
    ctx.closePath();
    ctx.fill();
  }

  // Spinning faceted 3D-illusion crystal diamond
  const tilt = Math.sin(t * 2.2) * 0.22;
  const w = s * (0.28 + 0.05 * Math.cos(t * 2.6));
  const h = s * 0.34;
  ctx.rotate(tilt);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, h);
  ctx.lineTo(-w, 0);
  ctx.closePath();
  const dg = ctx.createLinearGradient(-w, -h, w, h);
  dg.addColorStop(0, '#ffffff');
  dg.addColorStop(0.45, pal.hi);
  dg.addColorStop(1, pal.main);
  ctx.fillStyle = dg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Animated internal crystal facet split line moving across the diamond
  const facetX = Math.sin(t * 2.4) * w * 0.55;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -h); ctx.lineTo(facetX, 0); ctx.lineTo(0, h);
  ctx.moveTo(-w, 0); ctx.lineTo(w, 0);
  ctx.stroke();
  ctx.restore();
}

// 6. STORM LIGHTHOUSE / SPINNING CROSS BEACON (cross)
function renderLighthouse(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.44;

  // Slanted animated rain streaks
  ctx.strokeStyle = `${pal.hi}55`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 20; i += 1) {
    const rx = ((i * 29 - t * 65) % s + s) % s;
    const ry = ((i * 41 + t * 150) % s);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 6, ry + 16);
    ctx.stroke();
  }

  // Sweeping 4-way rotating lighthouse cross searchlight beams!
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 1.1);
  for (let b = 0; b < 4; b += 1) {
    ctx.rotate(Math.PI / 2);
    const bg = ctx.createLinearGradient(0, 0, s * 0.46, 0);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.4, pal.main);
    bg.addColorStop(1, `${pal.main}00`);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(s * 0.46, -24);
    ctx.lineTo(s * 0.46, 24);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp glowing Cross core emblem at beacon center
  const arm = s * 0.24;
  const thick = s * 0.085;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 16;
  ctx.fillStyle = pal.main;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.rect(-thick, -arm, thick * 2, arm * 2);
  ctx.rect(-arm, -thick, arm * 2, thick * 2);
  ctx.fill();
  ctx.stroke();

  // Bright lantern core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 10 + 3 * Math.sin(t * 6), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Lighthouse tower silhouette & waves at bottom
  ctx.fillStyle = pal.bg0;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy + 28);
  ctx.lineTo(cx + 12, cy + 28);
  ctx.lineTo(cx + 24, s);
  ctx.lineTo(cx - 24, s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.hi;
  ctx.lineWidth = 1.8;
  ctx.stroke();
}

// 7. HYPERSPACE OCTAGON WARP TUNNEL (octagon)
function renderWarpTunnel(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Radial warp speed lines
  ctx.strokeStyle = `${pal.hi}80`;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 16; i += 1) {
    const a = (i * Math.PI * 2) / 16 + t * 0.25;
    const p = (t * 1.4 + i * 0.13) % 1;
    const r0 = s * (0.08 + p * 0.36);
    const r1 = r0 + s * 0.12;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Concentric rushing octagon portals expanding toward viewer
  for (let k = 0; k < 6; k += 1) {
    const depth = (t * 1.05 + k / 6) % 1;
    const rad = s * (0.04 + Math.pow(depth, 1.7) * 0.44);
    const rot = Math.PI / 8 + depth * 0.45;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI * 2) / 8;
      const vx = Math.cos(a) * rad;
      const vy = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.strokeStyle = k % 2 === 0 ? pal.main : pal.hi;
    ctx.globalAlpha = Math.sin(depth * Math.PI);
    ctx.lineWidth = 2 + depth * 5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Crisp glowing central octagon focal ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 8);
  const fr = s * 0.25;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI * 2) / 8;
    if (i === 0) ctx.moveTo(Math.cos(a) * fr, Math.sin(a) * fr);
    else ctx.lineTo(Math.cos(a) * fr, Math.sin(a) * fr);
  }
  ctx.closePath();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();
}

// 8. HORIZON SUNRISE & GLIDING BIRDS (hemicircle)
function renderSunriseSea(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const horizon = s * 0.62;

  // Rotating golden sunbeams behind the rising half-sun
  ctx.save();
  ctx.translate(cx, horizon);
  for (let i = 0; i < 9; i += 1) {
    const a = -Math.PI + ((i + 0.5) / 9) * Math.PI + Math.sin(t * 0.8) * 0.08;
    ctx.strokeStyle = `${pal.hi}66`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2);
    ctx.lineTo(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5);
    ctx.stroke();
  }

  // Rising glowing Hemicircle Sun!
  const rise = Math.sin(t * 1.4) * 7;
  const sr = s * 0.27;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(0, rise, sr, Math.PI, 0, false);
  ctx.closePath();
  const sg = ctx.createLinearGradient(0, -sr, 0, 0);
  sg.addColorStop(0, '#ffffff');
  sg.addColorStop(0.45, pal.hi);
  sg.addColorStop(1, pal.main);
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();

  // Animated gliding silhouettes of birds flying across the sun
  ctx.strokeStyle = pal.bg0;
  ctx.lineWidth = 2.6;
  for (let b = 0; b < 3; b += 1) {
    const bx = ((t * (38 + b * 11) + b * 82) % (s + 40)) - 20;
    const by = s * (0.28 + b * 0.09) + Math.sin(t * 4 + b) * 4;
    const flap = Math.sin(t * 9 + b * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by - flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 10, by - flap);
    ctx.stroke();
  }

  // Horizon sunlit water bands
  ctx.fillStyle = pal.bg0;
  ctx.fillRect(0, horizon, s, s - horizon);
  for (let i = 0; i < 6; i += 1) {
    const y = horizon + 7 + i * 13;
    const w = s * (0.56 - i * 0.06) + Math.sin(t * 3.5 + i) * 12;
    ctx.fillStyle = i % 2 === 0 ? pal.main : pal.hi;
    ctx.globalAlpha = 0.85 - i * 0.1;
    ctx.fillRect(cx - w * 0.5, y, w, 4);
  }
  ctx.globalAlpha = 1;
}

// 9. RAINY NEON METRO SKYLINE (square)
function renderNeonCity(ctx, s, pal, t) {
  drawBackdrop(ctx, s, pal, t);

  // Skyline buildings with twinkling animated square windows
  const towers = [
    { x: 18, w: 42, h: 124 },
    { x: 64, w: 50, h: 168 },
    { x: 118, w: 56, h: 146 },
    { x: 178, w: 48, h: 176 },
  ];

  for (let idx = 0; idx < towers.length; idx += 1) {
    const b = towers[idx];
    const top = s - b.h;
    ctx.fillStyle = pal.bg0;
    ctx.fillRect(b.x, top, b.w, b.h);
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(b.x, top, b.w, b.h);

    // Animated twinkling square windows
    for (let wy = top + 12; wy < s - 56; wy += 16) {
      for (let wx = b.x + 8; wx < b.x + b.w - 10; wx += 14) {
        const blink = Math.sin(t * 2.4 + wx * 0.3 + wy * 0.2 + idx) > -0.15;
        ctx.fillStyle = blink ? pal.hi : `${pal.main}44`;
        ctx.fillRect(wx, wy, 7, 7);
      }
    }
  }

  // Elevated viaduct + streaking illuminated high-speed metro train!
  const railY = s * 0.77;
  ctx.fillStyle = pal.bg1;
  ctx.fillRect(0, railY, s, 14);
  ctx.strokeStyle = pal.hi;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, railY); ctx.lineTo(s, railY);
  ctx.stroke();

  const trainX = ((t * 155) % (s + 140)) - 120;
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 12;
  ctx.fillStyle = pal.main;
  ctx.fillRect(trainX, railY - 18, 96, 17);
  ctx.fillStyle = '#ffffff';
  for (let w = 0; w < 5; w += 1) {
    ctx.fillRect(trainX + 8 + w * 17, railY - 13, 11, 7);
  }
  ctx.shadowBlur = 0;

  // Falling neon rain drops
  ctx.strokeStyle = `${pal.hi}66`;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i += 1) {
    const rx = (i * 19 + 11) % s;
    const ry = (i * 37 + t * 140) % s;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx, ry + 12);
    ctx.stroke();
  }
}

// 10. ARCADE TETRIS MOTION SCENE (tetris_*)
function renderArcadeTetris(ctx, s, desc, t) {
  const pal = desc.palette;
  drawBackdrop(ctx, s, pal, t, 1);

  // Subtle scrolling neon arcade grid floor
  ctx.strokeStyle = `${pal.main}33`;
  ctx.lineWidth = 1;
  const step = 24;
  const shift = (t * 28) % step;
  for (let x = 0; x <= s; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke();
  }
  for (let y = shift; y <= s; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke();
  }

  // Hero animated falling & pulsing tetromino piece
  const blocks = desc.blocks || TETRIS_SHAPES_GRID.tetris_t;
  let maxX = 0; let maxY = 0;
  for (const [bx, by] of blocks) {
    if (bx > maxX) maxX = bx;
    if (by > maxY) maxY = by;
  }
  const cell = s * 0.16;
  const totalW = (maxX + 1) * cell;
  const totalH = (maxY + 1) * cell;
  const dropOffset = Math.sin(t * 3.1) * 14;
  const ox = (s - totalW) * 0.5;
  const oy = (s - totalH) * 0.5 + dropOffset;

  ctx.save();
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 14;
  for (const [bx, by] of blocks) {
    const x = ox + bx * cell;
    const y = oy + by * cell;
    ctx.fillStyle = pal.main;
    ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
    // Bevel highlight
    ctx.fillStyle = pal.hi;
    ctx.fillRect(x + 4, y + 4, cell - 8, 6);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
  }
  ctx.restore();
}

// 11. LIVING VORONOI STAINED-GLASS FLUID FILM
function renderLivingVoronoi(ctx, s, desc, t) {
  const rng = createLehmerRng(desc.seed || 42);
  const count = Math.min(8, Math.max(4, desc.cellCount || 6));
  const sites = [];
  for (let i = 0; i < count; i += 1) {
    const bx = 0.18 + rng() * 0.64;
    const by = 0.18 + rng() * 0.64;
    const fx = 0.6 + rng() * 1.1;
    const fy = 0.6 + rng() * 1.1;
    const ph = rng() * Math.PI * 2;
    const hue = Math.floor(rng() * 360);
    const sat = 72 + Math.floor(rng() * 24);
    const lit = 42 + Math.floor(rng() * 26);
    sites.push({
      x: (bx + 0.11 * Math.sin(t * fx + ph)) * s,
      y: (by + 0.11 * Math.cos(t * fy + ph * 1.3)) * s,
      col: hslToHex(hue, sat, lit),
      hi: hslToHex(hue, sat, Math.min(88, lit + 26)),
    });
  }

  // Exact polygon bisector clipping for smooth 60fps animated stained-glass cells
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
      const grad = ctx.createRadialGradient(sites[i].x, sites[i].y, 4, sites[i].x, sites[i].y, s * 0.45);
      grad.addColorStop(0, sites[i].hi);
      grad.addColorStop(1, sites[i].col);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let k = 1; k < poly.length; k += 1) ctx.lineTo(poly[k][0], poly[k][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,18,0.75)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

// 12. LIVING GENERATIVE MOTION ART FILM
function renderLivingGenerative(ctx, s, desc, t) {
  const rng = createLehmerRng(desc.seed || 101);
  const h0 = Math.floor(rng() * 360);
  const h1 = (h0 + 115 + Math.floor(rng() * 90)) % 360;
  const h2 = (h1 + 95 + Math.floor(rng() * 80)) % 360;
  const c0 = hslToHex(h0, 82, 16);
  const c1 = hslToHex(h1, 88, 56);
  const c2 = hslToHex(h2, 92, 64);

  const bg = ctx.createLinearGradient(0, 0, s, s);
  bg.addColorStop(0, c0);
  bg.addColorStop(1, hslToHex(h1, 60, 12));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  // Flowing sine ribbon waves
  const waveCount = 3 + Math.floor(rng() * 2);
  for (let w = 0; w < waveCount; w += 1) {
    const wy = s * (0.25 + w * 0.22);
    ctx.beginPath();
    for (let x = 0; x <= s; x += 8) {
      const y = wy + Math.sin(x * 0.035 + t * (1.8 + w * 0.5) + w * 2) * 20;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = w % 2 === 0 ? c1 : c2;
    ctx.lineWidth = 10;
    ctx.globalAlpha = 0.65;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Orbiting geometric centerpiece
  const sides = 3 + Math.floor(rng() * 5);
  const cx = s * 0.5;
  const cy = s * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * (0.7 + rng() * 0.6));
  const r = s * (0.24 + 0.05 * Math.sin(t * 2.8));
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = (i * Math.PI * 2) / sides;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = c2;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

// 13. LIVING EMBLEM DIORAMA (Icons A & Icons B brought alive in animated cinema backdrops)
function renderLivingEmblem(ctx, s, desc, t, svgImg) {
  const pal = desc.palette;
  drawBackdrop(ctx, s, pal, t, desc.seed % 2);

  // Animated concentric radar / orbital backdrop unique to seed
  const cx = s * 0.5;
  const cy = s * 0.5;
  const mode = desc.seed % 3;
  ctx.save();
  if (mode === 0) {
    // Rotating light rays
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.8);
    for (let i = 0; i < 6; i += 1) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = `${pal.main}2c`;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(s * 0.5, -18); ctx.lineTo(s * 0.5, 18); ctx.closePath();
      ctx.fill();
    }
  } else if (mode === 1) {
    // Expanding harmonic rings
    for (let i = 0; i < 3; i += 1) {
      const p = (t * 0.75 + i / 3) % 1;
      ctx.strokeStyle = pal.hi;
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, s * (0.14 + p * 0.36), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Drifting starlight particles
    for (let i = 0; i < 18; i += 1) {
      const px = ((i * 41 + t * 32) % s);
      const py = ((i * 29 + Math.sin(t * 2 + i) * 14) % s + s) % s;
      ctx.fillStyle = pal.hi;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Animated floating & breathing hero emblem on crisp circular medallion
  const bob = Math.sin(t * 3.0) * 6;
  const sc = 1 + 0.05 * Math.cos(t * 2.4);
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (svgImg && svgImg.complete && svgImg.naturalWidth > 0) {
    const dim = s * 0.54;
    ctx.drawImage(svgImg, -dim * 0.5, -dim * 0.5, dim, dim);
  }
  ctx.restore();
}

// 14. CHROMATIC NEBULA / LIVING LIQUID AURORA (Dual mode / color-only cubes)
function renderChromaticNebula(ctx, s, desc, t) {
  const pal = desc.palette;
  drawBackdrop(ctx, s, pal, t);
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Flowing plasma ribbons & liquid caustics
  for (let i = 0; i < 4; i += 1) {
    const ang = t * (0.85 + i * 0.25) + i * 1.57;
    const ox = cx + Math.cos(ang) * s * 0.16;
    const oy = cy + Math.sin(ang * 1.3) * s * 0.16;
    const rad = ctx.createRadialGradient(ox, oy, 4, ox, oy, s * 0.36);
    rad.addColorStop(0, i % 2 === 0 ? '#ffffff' : pal.hi);
    rad.addColorStop(0.45, pal.main);
    rad.addColorStop(1, `${pal.bg0}00`);
    ctx.fillStyle = rad;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(ox, oy, s * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Orbiting glowing particles
  for (let i = 0; i < 16; i += 1) {
    const a = t * 1.2 + (i * Math.PI * 2) / 16;
    const r = s * (0.18 + 0.18 * Math.sin(t * 1.6 + i));
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Renders one live animated cinema frame onto a square Canvas2D context at `timeSec`.
 */
export function drawVideoSceneFrame(ctx, size, descriptor, timeSec, { transparent = false, svgImg = null } = {}) {
  if (!ctx || !descriptor) return;
  const s = size;
  const pal = descriptor.palette || SCENE_PALETTES.inner;
  const t = Number(timeSec) || 0;

  ctx.save();
  switch (descriptor.sceneType) {
    case 'supernova':
      renderSupernova(ctx, s, pal, t);
      break;
    case 'heartbeat':
      renderHeartbeat(ctx, s, pal, t);
      break;
    case 'moon-ocean':
      renderMoonOcean(ctx, s, pal, t);
      break;
    case 'aurora-peak':
      renderAuroraPeak(ctx, s, pal, t);
      break;
    case 'prism-vault':
      renderPrismVault(ctx, s, pal, t);
      break;
    case 'lighthouse':
      renderLighthouse(ctx, s, pal, t);
      break;
    case 'warp-tunnel':
      renderWarpTunnel(ctx, s, pal, t);
      break;
    case 'sunrise-sea':
      renderSunriseSea(ctx, s, pal, t);
      break;
    case 'neon-city':
      renderNeonCity(ctx, s, pal, t);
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
    case 'living-emblem':
      renderLivingEmblem(ctx, s, descriptor, t, svgImg);
      break;
    default:
      renderChromaticNebula(ctx, s, descriptor, t);
      break;
  }

  drawCinemaFrame(ctx, s, pal, t, transparent);
  ctx.restore();
}

/**
 * N-tropy-Caliber Painterly Real-Time Cinema Engine for Xytelligence.
 *
 * Wraps N-tropy's 25 full art-directed standalone cinema worlds (Swallow
 * Murmuration, Abyssal Medusae, Cathedral Pendulum, Plunging Cascade, Breaching
 * Leviathan, Kinetic Windmill, Solar Koi Pond, Rising Firebird, Storm Viaduct
 * Express, Monarch Flight, Ringed World, Solar Balloon, Gilded Clockwork,
 * Breaking Surge, Caldera Plume, Leaping Dolphin, Orbital Ascent, Storm Galleon,
 * Origami Crane, Sacred Hearth, Bounding Stag, Vortex Tide, Astrolabe Needle,
 * Monsoon Ripples, Cloud Airship) across 8 luminous art palettes and 2 relational
 * kinetic polarities = 400 crisp, instantly recognizable animated worlds!
 *
 * Drives BOTH:
 *   - 4 Large Primary Tetrahedral Locus Cinema Worlds (with luminous live charge ring)
 *   - 2..6 Simultaneous Relational Operator Cinema Worlds embedded directly in the
 *     morphing grid cells between loci (with crisp semantic rings for Gate, Inhibitor,
 *     Switch/Reversal, Feedback, Authority Migration, and Higher-Order Meta-Rules).
 */

import {
  BASIC_VIDEO_SCENES,
  KINETIC_CABINET_SCENES,
  getSceneColorPalette,
  resolveVideoSceneDescriptor,
  drawVideoSceneFrame,
} from '../N-tropy/video-scenes.mjs';

const BASIC_SHAPES = Object.freeze(Object.keys(BASIC_VIDEO_SCENES)); // 9 signature cinema worlds

export const ANIMATION_WORLDS = Object.freeze([
  ...BASIC_SHAPES.map(shapeKey => Object.freeze({
    id: BASIC_VIDEO_SCENES[shapeKey].id,
    title: BASIC_VIDEO_SCENES[shapeKey].title,
    aesthetic: BASIC_VIDEO_SCENES[shapeKey].aesthetic,
    sourceKind: 'basic',
    shapeKey,
    cabinetIndex: -1,
  })),
  ...KINETIC_CABINET_SCENES.map((scene, idx) => Object.freeze({
    id: scene.id,
    title: scene.title,
    aesthetic: scene.aesthetic,
    sourceKind: 'cabinet',
    shapeKey: null,
    cabinetIndex: idx,
  })),
]); // 25 full painterly cinema worlds

export const ART_PALETTES = Object.freeze([
  'yellow', // Aurum
  'purple', // Indigo
  'green',  // Viridian
  'blue',   // Cerulean
  'orange', // Amber-Coral
  'pink',   // Rose-Quartz
  'cyan',   // Lagoon
  'red',    // Vermilion
]);

export const MOTION_POLARITIES = Object.freeze(['forward', 'harmonic']);

export const ANIMATION_CATALOG_SIZE =
  ANIMATION_WORLDS.length * ART_PALETTES.length * MOTION_POLARITIES.length; // 25 * 8 * 2 = 400

// Harmonic color assignments for primary loci and relational operators
const LOCUS_ART_COLORS = Object.freeze(['yellow', 'purple', 'green', 'blue']);
const OPERATOR_KIND_COLORS = Object.freeze({
  gate: 'green',
  inhibitor: 'red',
  switch: 'orange',
  reversal: 'orange',
  feedback: 'cyan',
  meta: 'purple',
  flow: 'yellow',
});

function hashU32(n) {
  let x = (n >>> 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * Resolves a deterministic painterly cinema world from the 400-world catalog.
 * Coprime strides ensure that all simultaneous loci AND operator worlds in the
 * same trial display distinct, unmistakable N-tropy cinema animations.
 */
export function resolveAnimationDescriptor({
  seed = 1,
  trialIndex = 0,
  slot = 0,
  role = 'locus',
  operatorKind = 'flow',
  paletteIndex = 0,
  theme = 'light',
} = {}) {
  const baseHash = hashU32(
    (Number(seed) || 1) * 2654435761
    ^ ((Number(trialIndex) || 0) + 19) * 2246822519
    ^ (role === 'conduit' ? 0x51a7c3 : 0x13f9b2)
  );
  // Coprime stride (7 for loci, 11 offset + 4 for conduits) keeps all simultaneous worlds unique!
  const worldOffset = role === 'conduit' ? 11 + (Math.abs(Number(slot) || 0) * 3) : (Math.abs(Number(slot) || 0) * 7);
  const worldIdx = (baseHash + worldOffset) % ANIMATION_WORLDS.length;
  const world = ANIMATION_WORLDS[worldIdx];

  const colorName = role === 'locus'
    ? LOCUS_ART_COLORS[Math.abs(Number(slot) || 0) % LOCUS_ART_COLORS.length]
    : (OPERATOR_KIND_COLORS[operatorKind] || ART_PALETTES[Math.abs(Number(paletteIndex) || 0) % ART_PALETTES.length]);
  const colorIdx = ART_PALETTES.indexOf(colorName);
  const polIdx = ((baseHash >>> 8) + slot) % MOTION_POLARITIES.length;
  const polarity = MOTION_POLARITIES[polIdx];

  const palette = getSceneColorPalette(colorName, theme);
  const ntropyDesc = world.sourceKind === 'basic'
    ? resolveVideoSceneDescriptor({ shape: world.shapeKey, color: colorName, theme })
    : {
        key: `cabinet|${world.id}|${colorName}|${theme}`,
        sceneType: 'kinetic-cabinet',
        cabinetId: world.id,
        sceneId: world.id,
        title: world.title,
        aesthetic: world.aesthetic,
        seed: baseHash,
        palette,
        colorMode: colorName,
        theme,
        svgId: '',
      };

  const catalogIndex =
    worldIdx * (ART_PALETTES.length * MOTION_POLARITIES.length)
    + Math.max(0, colorIdx) * MOTION_POLARITIES.length
    + polIdx;

  return {
    catalogIndex,
    key: `${world.id}:${colorName}:${polarity}`,
    worldId: world.id,
    title: world.title,
    aesthetic: world.aesthetic,
    colorName,
    polarity,
    palette: ntropyDesc.palette,
    ntropyDesc,
    phaseOffset: ((baseHash >>> 14) % 1000) / 1000 * 3.0,
  };
}

export function enumerateAnimationCatalog() {
  const items = [];
  let idx = 0;
  for (const world of ANIMATION_WORLDS) {
    for (const colorName of ART_PALETTES) {
      for (const polarity of MOTION_POLARITIES) {
        items.push({
          catalogIndex: idx++,
          key: `${world.id}:${colorName}:${polarity}`,
          worldId: world.id,
          title: world.title,
          aesthetic: world.aesthetic,
          colorName,
          polarity,
        });
      }
    }
  }
  return items;
}

/**
 * Draws one crisp frame of an N-tropy standalone painterly cinema world onto a
 * transparent canvas, with a subtle luminous live charge halo for primary loci.
 */
export function drawRelationalAnimationFrame(ctx, size, desc, timeSec, state = {}) {
  if (!ctx || !desc?.ntropyDesc) return;
  const charge = Math.max(0, Math.min(4, Number(state.charge ?? 1.5)));
  const flux = Math.max(0, Math.min(2.0, Number(state.flux ?? 0.35)));
  const isSelected = Boolean(state.selected);
  const isTarget = Boolean(state.isTarget);
  const isReserve = Boolean(state.isReserve);

  // Calm, hypnotic animation cadence — vividly alive without buzzing!
  const calmTime = timeSec * (0.68 + flux * 0.24) + (desc.phaseOffset || 0);
  drawVideoSceneFrame(ctx, size, desc.ntropyDesc, calmTime);

  // Subtle luminous charge-progress perimeter arc around the unobstructed artwork
  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.455;
  const frac = Math.max(0.06, charge / 4);
  ctx.save();
  ctx.lineCap = 'round';
  // Soft full track ring
  ctx.lineWidth = isSelected ? 6 : 3.5;
  ctx.strokeStyle = desc.palette.frame;
  ctx.globalAlpha = isSelected ? 0.34 : 0.22;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Live charge fill arc
  ctx.lineWidth = isSelected ? 7.5 : isTarget || isReserve ? 5.5 : 4.2;
  ctx.strokeStyle = isReserve ? '#e11d48' : isSelected ? desc.palette.glow : desc.palette.frame;
  ctx.globalAlpha = isSelected ? 0.96 : isTarget || isReserve ? 0.88 : 0.72;
  ctx.setLineDash(isReserve ? [12, 8] : []);
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a simultaneous Relational Operator Cinema World embedded directly on
 * an active channel inside the morphing grid — combining an unmistakable N-tropy
 * painterly animation with its live semantic ring (Gate / Inhibitor / Switch /
 * Feedback / Meta-Rule).
 */
export function drawOperatorAnimationFrame(ctx, size, desc, timeSec, link = {}) {
  if (!ctx || !desc?.ntropyDesc) return;
  const gain = Math.max(0, Math.min(1, Number(link.controlStrength ?? link.gate ?? 0.7)));
  const flux = Math.min(2.2, Math.abs(Number(link.flux ?? 0.4)));
  const kind = link.metaController !== undefined ? 'meta' : (link.kind || 'flow');

  const calmTime = timeSec * (0.58 + flux * 0.28) + (desc.phaseOffset || 0);
  drawVideoSceneFrame(ctx, size, desc.ntropyDesc, calmTime);

  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.445;

  ctx.save();
  ctx.lineCap = 'round';
  if (kind === 'meta') {
    // Double violet crown rings for higher-order control-of-control
    ctx.strokeStyle = '#9333ea';
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, timeSec * 0.6, timeSec * 0.6 + Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'inhibitor') {
    // Crimson clamp brackets closing smoothly as inhibition rises
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.86;
    const sweep = Math.PI * (0.35 + (1 - gain) * 0.6);
    ctx.beginPath();
    ctx.arc(cx, cy, r, -sweep, sweep);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI - sweep, Math.PI + sweep);
    ctx.stroke();
  } else if (kind === 'gate') {
    // Emerald aperture arc opening smoothly with gate gain
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 5.5;
    ctx.globalAlpha = 0.3 + gain * 0.62;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.max(0.15, gain));
    ctx.stroke();
  } else if (kind === 'switch' || kind === 'reversal') {
    // Amber opposing polarity arcs
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.84;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, timeSec * 0.5, timeSec * 0.5 + Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'feedback') {
    // Cerulean recursive halo
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 1.65);
    ctx.stroke();
  } else {
    // Warm gold harmonic ring for high-flux flow channels
    ctx.strokeStyle = desc.palette.frame;
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

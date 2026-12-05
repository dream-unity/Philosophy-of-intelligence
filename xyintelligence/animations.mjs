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
 * Each active world scales its calm kinetic cadence smoothly with live charge,
 * relational flux, and manifold curvature — zero chaotic scribbling.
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

// Clean harmonic palette assignment for the 4 tetrahedral loci so each locus stays unmistakable
const LOCUS_ART_COLORS = Object.freeze(['yellow', 'purple', 'green', 'blue']);

function hashU32(n) {
  let x = (n >>> 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * Resolves a deterministic painterly cinema world from the 400-world catalog.
 * Ensures the 4 loci within a trial always display 4 distinct, unmistakable worlds.
 */
export function resolveAnimationDescriptor({
  seed = 1,
  trialIndex = 0,
  slot = 0,
  role = 'locus',
  paletteIndex = 0,
  theme = 'light',
} = {}) {
  const baseHash = hashU32(
    (Number(seed) || 1) * 2654435761
    ^ ((Number(trialIndex) || 0) + 19) * 2246822519
    ^ (role === 'conduit' ? 0x51a7c3 : 0x13f9b2)
  );
  // Step by a coprime stride (7) across the 25 worlds so slots 0..3 never collide!
  const worldIdx = (baseHash + (Math.abs(Number(slot) || 0) * 7)) % ANIMATION_WORLDS.length;
  const world = ANIMATION_WORLDS[worldIdx];

  const colorName = role === 'locus'
    ? LOCUS_ART_COLORS[Math.abs(Number(slot) || 0) % LOCUS_ART_COLORS.length]
    : ART_PALETTES[Math.abs(Number(paletteIndex) || 0) % ART_PALETTES.length];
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
 * 256x256 transparent canvas, calmly modulated by live charge & flux.
 */
export function drawRelationalAnimationFrame(ctx, size, desc, timeSec, state = {}) {
  if (!ctx || !desc?.ntropyDesc) return;
  const charge = Math.max(0, Math.min(4, Number(state.charge ?? 1.5)));
  const flux = Math.max(0, Math.min(2.0, Number(state.flux ?? 0.35)));
  const isSelected = Boolean(state.selected);
  const isTarget = Boolean(state.isTarget);
  const isReserve = Boolean(state.isReserve);

  // Calm, hypnotic animation cadence — never frantic or buzzing!
  const calmTime = timeSec * (0.62 + flux * 0.22) + (desc.phaseOffset || 0);
  drawVideoSceneFrame(ctx, size, desc.ntropyDesc, calmTime);

  // Subtle translucent charge-arc halo around the painterly world only when selected/target/reserve
  if (isSelected || isTarget || isReserve) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.45;
    const frac = Math.max(0.08, charge / 4);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = isSelected ? 6 : 4;
    ctx.strokeStyle = isReserve ? '#e11d48' : isSelected ? desc.palette.glow : desc.palette.frame;
    ctx.globalAlpha = isSelected ? 0.92 : 0.68;
    ctx.setLineDash(isReserve ? [10, 7] : []);
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
    ctx.stroke();
    ctx.restore();
  }
}

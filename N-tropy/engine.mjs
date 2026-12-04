// Core N-tropy 3D N-Back Engine — Pure, Zero-DOM Logic
// Supports all modes (4-Channel, 3-Channel, 2-Channel, Custom I/II, Visual/Audio/Spatial Pulse, Drift N),
// variable per-modality N, morphing 3D grid settings, and live video-scene cube visuals.

export const COLORS_DARK = Object.freeze({
  red: '#CC0022',
  green: '#00AA33',
  blue: '#0044FF',
  yellow: '#FFDD00',
  purple: '#9922DD',
  cyan: '#00CCDD',
  orange: '#FF7700',
  pink: '#FF44AA',
  inner: '#FDFDFD'
});

export const COLORS_LIGHT = Object.freeze({
  red: '#C8001F',
  green: '#008A2B',
  blue: '#003CE0',
  yellow: '#E2B400',
  purple: '#7E1AC2',
  cyan: '#0099AA',
  orange: '#E56300',
  pink: '#E02E8F',
  inner: '#313131'
});

export const BASIC_COLORS = Object.freeze([
  'red', 'green', 'blue', 'yellow', 'purple', 'cyan', 'orange', 'pink'
]);

export const BASIC_SHAPES = Object.freeze([
  'star', 'heart', 'crescent', 'triangle', 'diamond', 'cross', 'octagon', 'hemicircle', 'square'
]);

export const TETRIS_SHAPES = Object.freeze([
  'tetris_i', 'tetris_t', 'tetris_z', 'tetris_l', 'tetris_u',
  'tetris_arrow', 'tetris_cross', 'tetris_zig', 'tetris_corner'
]);

export const ICONS_A_SHAPES = Object.freeze([
  'full_lucide_bean', 'full_lucide_cookie', 'full_lucide_location', 'full_lucide_hamburger',
  'full_lucide_fish', 'full_lucide_snail', 'full_lucide_swatch_book', 'full_lucide_worm',
  'full_mindustry', 'full_breadboard', 'full_money_manager', 'full_afvalwijzer',
  'full_biome', 'full_emoji_baby_bottle', 'full_emoji_bat', 'full_emoji_thunder_cloud_and_rain',
  'full_emoji_tooth', 'full_lego_builder', 'full_pubtran', 'full_quacker',
  'full_samsung_gift_indonesia', 'full_toxic', 'full_3d_geeks_premium', 'full_altcoinprices',
  'full_nebbia_kwgt', 'full_signal_alt_1', 'full_graphene_apps', 'full_guardians',
  'full_grasshopper', 'full_goodtime', 'full_gms_flags', 'full_oroaming',
  'full_tokyo_amesh_log', 'full_toogoodtogo', 'full_canli_doviz', 'full_beehive',
  'full_diaspora', 'full_bubble_pop', 'full_officesuite', 'full_status2',
  'full_youdao_note', 'full_unity_remote', 'full_unacademy', 'full_tuta_alt',
  'full_toast_takeout', 'full_siyuan', 'full_airtable', 'full_airtel',
  'full_alfred_camera', 'full_apcoa_flow', 'full_baidu_netdisk', 'full_cloud',
  'full_deezer', 'full_emoji_beans', 'full_emoji_mushroom', 'full_repainter',
  'full_2050', 'full_lucide_command', 'full_lucide_drum', 'full_bos_funk',
  'full_functiongenerator', 'full_cherrygram', 'full_domestika', 'full_life_fits_into_home',
  'full_mbills', 'full_meditation_assistant_alt'
]);

export const ICONS_B_SHAPES = Object.freeze([
  'big_cake', 'big_beer', 'big_plant', 'big_lightbulb', 'big_stairs',
  'big_parent', 'big_alarm', 'big_camera', 'big_planet', 'big_brush', 'big_gate'
]);

export const MODALITIES = Object.freeze(['position', 'color', 'shape', 'audio']);

export const MODES = Object.freeze([
  { id: 'four', label: '4-Channel', modalities: ['position', 'color', 'shape', 'audio'] },
  { id: 'three', label: '3-Channel', modalities: ['position', 'color', 'audio'] },
  { id: 'two', label: '2-Channel', modalities: ['position', 'audio'] },
  { id: 'custom1', label: 'Custom I', modalities: ['position', 'color', 'shape', 'audio'] },
  { id: 'custom2', label: 'Custom II', modalities: ['position', 'shape', 'audio'] },
  { id: 'visualPulse', label: 'Visual Pulse', modalities: ['color', 'shape'] },
  { id: 'audioPulse', label: 'Audio Pulse', modalities: ['audio'] },
  { id: 'spatialPulse', label: 'Spatial Pulse', modalities: ['position'] },
  { id: 'driftN', label: 'Drift N', modalities: ['position', 'color', 'shape', 'audio'] }
]);

const LEGACY_MODE_MAP = Object.freeze({
  tri: 'three',
  dual: 'two',
  customA: 'custom1',
  customB: 'custom2',
  vtally: 'visualPulse',
  atally: 'audioPulse',
  ptally: 'spatialPulse',
  varN: 'driftN'
});

export const AUDIO_PACKS = Object.freeze({
  LettersM1: { label: 'Letters M1', dir: 'LettersM1', tokens: ['a', 'b', 'd', 'e', 'g', 'i', 'j', 'k', 'm', 'o', 's', 'z'] },
  LettersM2: { label: 'Letters M2', dir: 'LettersM2', tokens: ['a', 'c', 'd', 'e', 'h', 'i', 'j', 'k', 'l', 'm', 'p', 'q', 't', 'u', 'v'] },
  LettersF1: { label: 'Letters F1', dir: 'LettersF1', tokens: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'w', 'x', 'y', 'z'] },
  LettersF2: { label: 'Letters F2', dir: 'LettersF2', tokens: ['a', 'b', 'c', 'd', 'f', 'g', 'k', 'l', 'm', 'q', 'r', 'x', 'y', 'z'] },
  LettersF3: { label: 'Letters F3', dir: 'LettersF3', tokens: ['b', 'c', 'g', 'i', 'j', 'k', 'l', 'm', 't'] },
  'Natural-Numbers': { label: 'Numbers', dir: 'Natural-Numbers', tokens: ['1', '2', '3', '4', '5', '6', '7', '8'] },
  Nato: { label: 'NATO', dir: 'Nato', tokens: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z'] },
  syl5: { label: '5 syllables', dir: 'syl5', tokens: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v'] },
  syl10: { label: '10 syllables', dir: 'syl10', tokens: ['a', 'b', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u'] }
});

export const DEFAULT_KEYBINDINGS = Object.freeze({
  position: 'a',
  color: 'f',
  shape: 'j',
  audio: 'l'
});

/**
 * Deterministic Lehmer / Park-Miller PRNG used by shapes, video scenes, and stage.
 */
export function createLehmerRng(seed = 1234567) {
  let s = Math.floor(Math.abs(Number(seed) || 1)) % 2147483647;
  if (s <= 0) s = 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function clamp(val, min, max) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function createDefaultSettings() {
  return {
    mode: 'four',
    nBack: 2,
    variableN: false,
    perModalityN: { position: 2, color: 2, shape: 2, audio: 2 },
    trialTime: 2500,
    numTrials: 35,
    matchChance: 25,
    interference: 20,
    grid: 'rotate3D',
    morphEnabled: true,
    morphSpeed: 45,
    morphFx: 'full',
    cubeVisuals: 'video',
    audioSet: 'LettersM1',
    audioMixMode: 'ambient',
    voiceVolume: 100,
    colorStyle: 'basic',
    shapeStyle: 'basic',
    imageMode: 'off',
    feedback: 'show',
    rotationSpeed: 48,
    rotationChaos: 75,
    autoProgression: true,
    winThreshold: 80,
    winAfter: 1,
    loseThreshold: 50,
    loseAfter: 3,
    theme: 'light',
    customModalities: {
      custom1: { position: true, color: true, shape: true, audio: true },
      custom2: { position: true, color: false, shape: true, audio: true }
    },
    keybindings: { ...DEFAULT_KEYBINDINGS }
  };
}

const VALID_MODE_IDS = MODES.map((m) => m.id);

export function sanitizeSettings(raw = {}) {
  const def = createDefaultSettings();
  const mappedMode = LEGACY_MODE_MAP[raw.mode] || raw.mode;
  const mode = VALID_MODE_IDS.includes(mappedMode) ? mappedMode : def.mode;
  const nBack = Math.round(clamp(raw.nBack ?? def.nBack, 1, 12));
  const perModalityN = {};
  for (const m of MODALITIES) {
    perModalityN[m] = Math.round(clamp(raw.perModalityN?.[m] ?? nBack, 1, 12));
  }

  const customModalities = {
    custom1: { ...def.customModalities.custom1, ...(raw.customModalities?.custom1 || raw.customModalities?.customA || {}) },
    custom2: { ...def.customModalities.custom2, ...(raw.customModalities?.custom2 || raw.customModalities?.customB || {}) }
  };
  for (const key of ['custom1', 'custom2']) {
    if (!MODALITIES.some((m) => Boolean(customModalities[key][m]))) {
      customModalities[key].position = true;
    }
  }

  const keybindings = { ...DEFAULT_KEYBINDINGS };
  if (raw.keybindings && typeof raw.keybindings === 'object') {
    for (const m of MODALITIES) {
      const k = String(raw.keybindings[m] || '').toLowerCase();
      if (k.length === 1 && /[a-z0-9]/.test(k)) {
        keybindings[m] = k;
      }
    }
  }

  return {
    mode,
    nBack,
    variableN: Boolean(raw.variableN || mode === 'driftN'),
    perModalityN,
    trialTime: Math.round(clamp(raw.trialTime ?? def.trialTime, 1000, 5000) / 100) * 100,
    numTrials: Math.round(clamp(raw.numTrials ?? def.numTrials, 10, 999)),
    matchChance: Math.round(clamp(raw.matchChance ?? def.matchChance, 5, 75)),
    interference: Math.round(clamp(raw.interference ?? def.interference, 0, 75)),
    grid: raw.grid === 'static2D' ? 'static2D' : 'rotate3D',
    morphEnabled: raw.morphEnabled !== undefined ? Boolean(raw.morphEnabled) : def.morphEnabled,
    morphSpeed: Math.round(clamp(raw.morphSpeed ?? def.morphSpeed, 0, 100)),
    morphFx: ['full', 'subtle', 'wireframe'].includes(raw.morphFx) ? raw.morphFx : def.morphFx,
    cubeVisuals: raw.cubeVisuals === 'static' ? 'static' : 'video',
    audioSet: Object.hasOwn(AUDIO_PACKS, raw.audioSet) ? raw.audioSet : def.audioSet,
    audioMixMode: raw.audioMixMode === 'gapless' ? 'gapless' : 'ambient',
    voiceVolume: Math.round(clamp(raw.voiceVolume ?? def.voiceVolume, 20, 150) / 5) * 5,
    colorStyle: ['basic', 'gradient', 'voronoi', 'generative'].includes(raw.colorStyle) ? raw.colorStyle : def.colorStyle,
    shapeStyle: ['basic', 'tetris', 'iconsA', 'iconsB', 'all'].includes(raw.shapeStyle) ? raw.shapeStyle : def.shapeStyle,
    imageMode: ['off', 'voronoi', 'generative'].includes(raw.imageMode) ? raw.imageMode : def.imageMode,
    feedback: ['show', 'hide', 'hideCounter'].includes(raw.feedback) ? raw.feedback : def.feedback,
    rotationSpeed: Math.round(clamp(raw.rotationSpeed ?? def.rotationSpeed, 0, 200)),
    rotationChaos: Math.round(clamp(raw.rotationChaos ?? def.rotationChaos, 0, 100)),
    autoProgression: raw.autoProgression !== undefined ? Boolean(raw.autoProgression) : def.autoProgression,
    winThreshold: Math.round(clamp(raw.winThreshold ?? def.winThreshold, 0, 100)),
    winAfter: Math.round(clamp(raw.winAfter ?? def.winAfter, 1, 9)),
    loseThreshold: Math.round(clamp(raw.loseThreshold ?? def.loseThreshold, 0, 100)),
    loseAfter: Math.round(clamp(raw.loseAfter ?? def.loseAfter, 1, 9)),
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    customModalities,
    keybindings
  };
}

export function getModeDescriptor(modeId) {
  return MODES.find((m) => m.id === modeId) || MODES[0];
}

export function getActiveModalities(rawSettings) {
  const s = sanitizeSettings(rawSettings);
  if (s.mode === 'custom1' || s.mode === 'custom2') {
    const cfg = s.customModalities[s.mode];
    const list = MODALITIES.filter((m) => Boolean(cfg[m]));
    return list.length ? list : ['position'];
  }
  if (s.imageMode !== 'off' && s.mode !== 'audioPulse' && s.mode !== 'spatialPulse') {
    const base = getModeDescriptor(s.mode).modalities.filter((m) => m !== 'color');
    if (!base.includes('shape')) base.push('shape');
    return base;
  }
  return [...getModeDescriptor(s.mode).modalities];
}

export function getModalityN(settings, modality) {
  if (settings.variableN && settings.mode !== 'driftN') {
    return settings.perModalityN?.[modality] ?? settings.nBack;
  }
  return settings.nBack;
}

export function getGridPositions(grid = 'rotate3D') {
  const positions = [];
  if (grid === 'static2D') {
    for (let x = 0; x < 3; x++) {
      for (let y = 0; y < 3; y++) {
        positions.push(`${x}-${y}-1`);
      }
    }
    return positions;
  }
  for (let x = 0; x < 3; x++) {
    for (let y = 0; y < 3; y++) {
      for (let z = 0; z < 3; z++) {
        positions.push(`${x}-${y}-${z}`);
      }
    }
  }
  return positions;
}

export function buildColorPool(colorStyle = 'basic', rng = Math.random) {
  if (colorStyle === 'gradient') {
    const pool = [];
    for (let i = 0; i < 8; i++) {
      const seed = Math.floor(rng() * 9e7) + 1e7 + i * 7919;
      pool.push(`gradient_${seed}`);
    }
    return pool;
  }
  if (colorStyle === 'voronoi') {
    const pool = [];
    for (let i = 0; i < 8; i++) {
      const seed = Math.floor(rng() * 9e7) + 1e7 + i * 6151;
      pool.push(`voronoi_${seed}_7`);
    }
    return pool;
  }
  if (colorStyle === 'generative') {
    const pool = [];
    for (let i = 0; i < 8; i++) {
      const seed = Math.floor(rng() * 9e7) + 1e7 + i * 8191;
      pool.push(`generative_${seed}`);
    }
    return pool;
  }
  return [...BASIC_COLORS];
}

export function buildShapePool(shapeStyle = 'basic', rng = Math.random) {
  const sampleSubset = (arr, count) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.min(count, copy.length));
  };

  switch (shapeStyle) {
    case 'tetris':
      return [...TETRIS_SHAPES];
    case 'iconsA':
      return sampleSubset(ICONS_A_SHAPES, 9);
    case 'iconsB':
      return sampleSubset(ICONS_B_SHAPES, 9);
    case 'all':
      return sampleSubset([...BASIC_SHAPES, ...TETRIS_SHAPES, ...ICONS_B_SHAPES], 12);
    case 'basic':
    default:
      return [...BASIC_SHAPES];
  }
}

export function buildImagePool(imageMode = 'voronoi', rng = Math.random) {
  const pool = [];
  for (let i = 0; i < 9; i++) {
    const seed = Math.floor(rng() * 9e7) + 1e7 + i * 9733;
    if (imageMode === 'generative') {
      pool.push(`generative_${seed}`);
    } else {
      pool.push(`voronoi_${seed}_8`);
    }
  }
  return pool;
}

function pickRandomExcluding(pool, excludedSet, rng) {
  const candidates = pool.filter((item) => !excludedSet.has(item));
  const list = candidates.length ? candidates : pool;
  return list[Math.floor(rng() * list.length)];
}

export function generateSequence(rawSettings, rng = Math.random) {
  const s = sanitizeSettings(rawSettings);
  const active = getActiveModalities(s);
  const activeSet = new Set(active);
  const useImage = s.imageMode !== 'off' && s.mode !== 'audioPulse' && s.mode !== 'spatialPulse';

  const pools = {
    position: getGridPositions(s.grid),
    color: buildColorPool(s.colorStyle, rng),
    shape: useImage ? buildImagePool(s.imageMode, rng) : buildShapePool(s.shapeStyle, rng),
    audio: [...(AUDIO_PACKS[s.audioSet]?.tokens || AUDIO_PACKS.LettersM1.tokens)]
  };

  const matchP = s.matchChance / 100;
  const lureP = s.interference / 100;
  const trials = [];

  for (let i = 0; i < s.numTrials; i++) {
    const varN = s.mode === 'driftN'
      ? Math.max(1, Math.min(s.nBack, Math.floor(rng() * s.nBack) + 1))
      : null;

    const trial = {
      index: i,
      position: activeSet.has('position') ? null : '1-1-1',
      color: null,
      shape: null,
      image: null,
      audio: null,
      variableNBack: varN,
      targets: { position: false, color: false, shape: false, audio: false },
      lures: { position: false, color: false, shape: false, audio: false }
    };

    for (const m of MODALITIES) {
      if (!activeSet.has(m)) continue;
      const n = varN ?? getModalityN(s, m);
      const pool = pools[m];
      const field = (m === 'shape' && useImage) ? 'image' : m;

      if (i >= n && rng() < matchP) {
        trial[field] = trials[i - n][field];
        trial.targets[m] = true;
      } else {
        const forbidden = new Set();
        if (i >= n) forbidden.add(trials[i - n][field]);

        let pickedLure = false;
        if (i >= n && lureP > 0 && rng() < lureP) {
          const lureCandidates = [];
          if (n > 1 && i >= n - 1 && !forbidden.has(trials[i - (n - 1)][field])) {
            lureCandidates.push(trials[i - (n - 1)][field]);
          }
          if (i >= n + 1 && !forbidden.has(trials[i - (n + 1)][field])) {
            lureCandidates.push(trials[i - (n + 1)][field]);
          }
          if (lureCandidates.length) {
            trial[field] = lureCandidates[Math.floor(rng() * lureCandidates.length)];
            trial.lures[m] = true;
            pickedLure = true;
          }
        }

        if (!pickedLure) {
          trial[field] = pickRandomExcluding(pool, forbidden, rng);
        }
      }
    }

    if (s.mode === 'visualPulse') {
      trial.color0 = trial.color;
      trial.shape0 = trial.shape;
      trial.image0 = trial.image;
    }

    trials.push(trial);
  }

  return trials;
}

export function evaluateTrial(trial, responses = {}, activeModalities = MODALITIES) {
  const out = {};
  for (const m of activeModalities) {
    const isTarget = Boolean(trial.targets?.[m]);
    const pressed = Boolean(responses[m]);
    if (isTarget && pressed) out[m] = 'hit';
    else if (isTarget && !pressed) out[m] = 'miss';
    else if (!isTarget && pressed) out[m] = 'falseAlarm';
    else out[m] = 'correctRejection';
  }
  return out;
}

export function computeAccuracy(hits, misses, falseAlarms) {
  const denom = hits + misses + falseAlarms;
  if (denom === 0) return 100;
  return Math.round((hits / denom) * 100);
}

export function formatGameLabel(rawSettings) {
  const s = sanitizeSettings(rawSettings);
  const label = getModeDescriptor(s.mode).label;
  if (s.mode === 'driftN') return `Drift ${s.nBack} · ${label}`;
  if (s.variableN) return `Variable · ${label}`;
  return `N=${s.nBack} · ${label}`;
}

export function summarizeSession(sequence, responseLog, rawSettings, { cancelled = false, elapsedMs = 0, completedTrials = null } = {}) {
  const s = sanitizeSettings(rawSettings);
  const active = getActiveModalities(s);
  const activeSet = new Set(active);
  const count = completedTrials === null ? sequence.length : Math.min(sequence.length, completedTrials);

  const perModality = {};
  let totalHits = 0;
  let totalMisses = 0;
  let totalFA = 0;

  for (const m of MODALITIES) {
    if (!activeSet.has(m)) {
      perModality[m] = { active: false, hits: 0, misses: 0, falseAlarms: 0, accuracy: null };
      continue;
    }
    let hits = 0;
    let misses = 0;
    let falseAlarms = 0;
    for (let i = 0; i < count; i++) {
      const verdict = evaluateTrial(sequence[i], responseLog[i] || {}, [m])[m];
      if (verdict === 'hit') hits++;
      else if (verdict === 'miss') misses++;
      else if (verdict === 'falseAlarm') falseAlarms++;
    }
    totalHits += hits;
    totalMisses += misses;
    totalFA += falseAlarms;
    perModality[m] = {
      active: true,
      hits,
      misses,
      falseAlarms,
      accuracy: computeAccuracy(hits, misses, falseAlarms)
    };
  }

  return {
    timestamp: Date.now(),
    gameLabel: formatGameLabel(s),
    mode: s.mode,
    nBack: s.nBack,
    cancelled: Boolean(cancelled),
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
    completedTrials: count,
    totalTrials: sequence.length,
    total: {
      hits: totalHits,
      misses: totalMisses,
      falseAlarms: totalFA,
      accuracy: computeAccuracy(totalHits, totalMisses, totalFA)
    },
    perModality
  };
}

export function applyAutoProgression(rawSettings, progressState = { winStreak: 0, loseStreak: 0 }, accuracy, cancelled = false) {
  const s = sanitizeSettings(rawSettings);
  const prevState = {
    winStreak: Math.max(0, Number(progressState?.winStreak) || 0),
    loseStreak: Math.max(0, Number(progressState?.loseStreak) || 0)
  };

  if (!s.autoProgression || cancelled) {
    return { outcome: 'none', previousN: s.nBack, nextN: s.nBack, progressState: prevState };
  }

  if (accuracy >= s.winThreshold) {
    const winStreak = prevState.winStreak + 1;
    if (winStreak >= s.winAfter) {
      const nextN = Math.min(12, s.nBack + 1);
      return {
        outcome: nextN > s.nBack ? 'level-up' : 'none',
        previousN: s.nBack,
        nextN,
        progressState: { winStreak: 0, loseStreak: 0 }
      };
    }
    return {
      outcome: 'win-progress',
      previousN: s.nBack,
      nextN: s.nBack,
      progressState: { winStreak, loseStreak: 0 }
    };
  }

  if (accuracy < s.loseThreshold) {
    const loseStreak = prevState.loseStreak + 1;
    if (loseStreak >= s.loseAfter) {
      const nextN = Math.max(1, s.nBack - 1);
      return {
        outcome: nextN < s.nBack ? 'level-down' : 'none',
        previousN: s.nBack,
        nextN,
        progressState: { winStreak: 0, loseStreak: 0 }
      };
    }
    return {
      outcome: 'lose-progress',
      previousN: s.nBack,
      nextN: s.nBack,
      progressState: { winStreak: 0, loseStreak }
    };
  }

  return {
    outcome: 'none',
    previousN: s.nBack,
    nextN: s.nBack,
    progressState: { winStreak: 0, loseStreak: 0 }
  };
}

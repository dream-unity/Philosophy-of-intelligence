// Pure N-back game engine for Quad Box (exact parity with Quad Box v3 logic)
// Zero DOM dependencies so all core mechanics are deterministically unit-testable in Node.

export const MODALITIES = ['position', 'color', 'shape', 'image', 'audio'];

export const ALL_MODES = ['quad', 'dual', 'custom', 'customB', 'tally', 'vtally', 'atally'];

export const MODE_DISPLAY_NAMES = {
  quad: 'QUAD',
  dual: 'DUAL',
  custom: 'CUSTOM A',
  customB: 'CUSTOM B',
  tally: 'TALLY',
  vtally: 'VTALLY',
  atally: 'ATALLY'
};

export const DEFAULT_HOTKEYS = {
  position: 'A',
  color: 'F',
  shape: 'J',
  audio: 'L'
};

export const COLORS_LIGHT = {
  red: '#FF2233',
  green: '#35FF55',
  blue: '#2545FF',
  yellow: '#FBFB61',
  purple: '#8831EA',
  cyan: '#69FCFF',
  orange: '#FF9320',
  pink: '#FC75BA',
  inner: '#313131'
};

export const COLORS_DARK = {
  red: '#A4031F',
  green: '#09AA40',
  blue: '#1616CA',
  yellow: '#DFAC28',
  purple: '#56255D',
  cyan: '#57B6C3',
  orange: '#CC5000',
  pink: '#F27191',
  inner: '#FFFFFF'
};

export const BASIC_COLORS = Object.keys(COLORS_LIGHT).filter((k) => k !== 'inner');

export const SHAPES_BASIC = [
  'diamond', 'heart', 'hemicircle', 'octagon', 'square', 'star', 'triangle', 'cross', 'crescent'
];

export const SHAPES_TETRIS = [
  'tetris_i', 'tetris_t', 'tetris_z', 'tetris_l', 'tetris_u',
  'tetris_arrow', 'tetris_cross', 'tetris_zig', 'tetris_corner'
];

export const SHAPES_ICONS_A = [
  'full_lucide_cookie', 'full_lucide_swatch_book', 'full_graphene_apps', 'full_mindustry',
  'full_biome', 'full_emoji_tooth', 'full_nebbia_kwgt', 'full_signal_alt_1', 'full_guardians',
  'full_grasshopper', 'full_goodtime', 'full_gms_flags', 'full_tokyo_amesh_log', 'full_toogoodtogo',
  'full_canli_doviz', 'full_beehive', 'full_diaspora', 'full_bubble_pop', 'full_officesuite',
  'full_status2', 'full_youdao_note', 'full_unity_remote', 'full_unacademy', 'full_tuta_alt',
  'full_toast_takeout', 'full_siyuan', 'full_airtel', 'full_alfred_camera', 'full_apcoa_flow',
  'full_cloud', 'full_deezer', 'full_emoji_beans', 'full_2050', 'full_lucide_command',
  'full_domestika', 'full_mbills', 'big_lightbulb', 'big_stairs', 'big_parent',
  'big_alarm', 'big_brush', 'big_gate'
];

export const SHAPES_ICONS_B = [
  'full_lucide_bean', 'full_lucide_snail', 'full_lucide_hamburger', 'full_lucide_worm',
  'full_lucide_fish', 'full_breadboard', 'full_money_manager', 'full_afvalwijzer',
  'full_toxic', 'full_emoji_baby_bottle', 'full_emoji_bat', 'full_emoji_thunder_cloud_and_rain',
  'full_lego_builder', 'full_quacker', 'full_samsung_gift_indonesia', 'full_altcoinprices',
  'full_oroaming', 'full_emoji_mushroom', 'full_repainter', 'full_bos_funk',
  'full_cherrygram', 'full_life_fits_into_home', 'full_meditation_assistant_alt',
  'full_functiongenerator', 'big_cake', 'big_beer', 'big_plant', 'big_camera', 'big_planet'
];

export const SHAPES_ALL = [
  ...SHAPES_BASIC,
  ...SHAPES_TETRIS,
  ...SHAPES_ICONS_A,
  ...SHAPES_ICONS_B
];

export const AUDIO_OPTIONS = [
  ['letters2', 'Letters M1'],
  ['letters3', 'Letters M2'],
  ['letters5', 'Letters F1'],
  ['letters4', 'Letters F2'],
  ['letters', 'Letters F3'],
  ['numbers', 'Numbers'],
  ['nato', 'NATO'],
  ['syl5', 'Syl 5'],
  ['syl10', 'Syl 10']
];

export const COLOR_OPTIONS = [
  ['basic', 'Basic'],
  ['gradient', 'Gradient'],
  ['voronoi', 'Voronoi'],
  ['generative', 'Generative Art']
];

export const SHAPE_OPTIONS = [
  ['basic', 'Basic'],
  ['tetris', 'Tetris'],
  ['iconsA', 'Icons A'],
  ['iconsB', 'Icons B'],
  ['all', 'All Shapes']
];

export const IMAGE_OPTIONS = [
  ['voronoi', 'Voronoi'],
  ['generative', 'Generative Art']
];

const AUDIO_POOLS = {
  letters: ['b', 'c', 'g', 'i', 'j', 'm', 'l', 't', 'k'].map((c) => `LettersF3/${c}`),
  letters2: ['a', 'd', 'g', 'i', 'k', 'm', 'o', 's', 'z', 'b', 'e', 'j'].map((c) => `LettersM1/${c}`),
  letters3: ['a', 'c', 'd', 'e', 'h', 'i', 'j', 'k', 'l', 'm', 'p', 'q', 't', 'u', 'v'].map((c) => `LettersM2/${c}`),
  letters4: ['a', 'b', 'c', 'd', 'f', 'g', 'k', 'l', 'm', 'q', 'r', 'x', 'y', 'z'].map((c) => `LettersF2/${c}`),
  letters5: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'w', 'x', 'y', 'z'].map((c) => `LettersF1/${c}`),
  numbers: ['1', '2', '3', '4', '5', '6', '7', '8'].map((c) => `Natural-Numbers/${c}`),
  nato: 'abcdefghijklmnopqrstuvwxyz'.split('').map((c) => `Nato/${c}`),
  syl5: ['a', 'c', 'e', 'g', 'i', 'k', 'm', 'o', 'q', 's', 'u', 'b', 'd', 'f', 'h', 'j', 'l', 'n', 'p', 'r', 't', 'v'].map((c) => `syl5/${c}`),
  syl10: ['a', 'd', 'f', 'h', 'j', 'l', 'n', 'p', 'r', 't', 'b', 'e', 'g', 'i', 'k', 'm', 'o', 'q', 's', 'u'].map((c) => `syl10/${c}`)
};

export function getAudioPool(audioSource) {
  return (AUDIO_POOLS[audioSource] || AUDIO_POOLS.letters2).slice();
}

export const POSITIONS_3D = [
  '0-0-0', '0-0-1', '0-0-2', '0-1-0', '0-1-1', '0-1-2', '0-2-0', '0-2-1', '0-2-2',
  '1-0-0', '1-0-1', '1-0-2', '1-1-0', '1-1-1', '1-1-2', '1-2-0', '1-2-1', '1-2-2',
  '2-0-0', '2-0-1', '2-0-2', '2-1-0', '2-1-1', '2-1-2', '2-2-0', '2-2-1', '2-2-2'
];

export const POSITIONS_2D = [
  '0-0', '0-1', '0-2',
  '1-0', '1-1', '1-2',
  '2-0', '2-1', '2-2'
];

/**
 * Exact Lehmer PRNG matching Quad Box's Eo(seed).
 */
export function createLehmerRng(seed) {
  const m = 2147483647;
  const a = 48271;
  const c = 1;
  let s = Math.abs(Math.floor(Number(seed) || 1)) % m;
  if (s === 0) s = 1;
  for (let i = 0; i < 10; i++) {
    s = (a * s + c) % m;
  }
  return () => {
    s = (a * s + c) % m;
    return s / m;
  };
}

export function createDefaultSettings() {
  return {
    version: 'v3',
    mode: 'quad',
    theme: 'dark',
    gameSettings: {
      quad: {
        nBack: 2,
        numTrials: 35,
        trialTime: 2500,
        matchChance: 25,
        interference: 20,
        enableAudio: true,
        enableShape: true,
        enableColor: true,
        enableImage: false,
        grid: 'rotate3D',
        rules: 'none',
        audioSource: 'letters2',
        colorSource: 'basic',
        shapeSource: 'basic',
        imageSource: 'voronoi'
      },
      dual: {
        nBack: 2,
        numTrials: 35,
        trialTime: 2500,
        matchChance: 30,
        interference: 20,
        enableAudio: true,
        enableShape: false,
        enableColor: false,
        enableImage: false,
        grid: 'rotate3D',
        rules: 'none',
        audioSource: 'letters2',
        colorSource: 'basic',
        shapeSource: 'basic',
        imageSource: 'voronoi'
      },
      custom: {
        nBack: 2,
        numTrials: 40,
        trialTime: 2500,
        matchChance: 25,
        interference: 20,
        enableAudio: true,
        enableShape: false,
        enableColor: true,
        enableImage: false,
        grid: 'rotate3D',
        rules: 'none',
        audioSource: 'letters2',
        colorSource: 'basic',
        shapeSource: 'basic',
        imageSource: 'voronoi'
      },
      customB: {
        nBack: 2,
        numTrials: 40,
        trialTime: 2500,
        matchChance: 25,
        interference: 20,
        enableAudio: true,
        enableShape: false,
        enableColor: false,
        enableImage: true,
        grid: 'rotate3D',
        rules: 'none',
        audioSource: 'letters2',
        colorSource: 'voronoi',
        shapeSource: 'basic',
        imageSource: 'generative'
      },
      tally: {
        nBack: 2,
        numTrials: 60,
        trialTime: 2500,
        matchChance: 25,
        interference: 20,
        positionWidth: 2,
        enablePositionWidthSequence: false,
        positionWidthSequence: [2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        enableAudio: false,
        enableShape: false,
        enableColor: false,
        enableImage: false,
        grid: 'rotate3D',
        rules: 'tally',
        audioSource: 'letters2',
        colorSource: 'basic',
        shapeSource: 'basic',
        imageSource: 'voronoi'
      },
      vtally: {
        nBack: 2,
        numTrials: 60,
        trialTime: 2500,
        matchChance: 25,
        interference: 20,
        positionWidth: 2,
        enablePositionWidthSequence: false,
        positionWidthSequence: [2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        enableAudio: false,
        enableShape: true,
        enableColor: true,
        enableImage: false,
        grid: 'rotate3D',
        rules: 'vtally',
        audioSource: 'letters2',
        colorSource: 'basic',
        shapeSource: 'all',
        imageSource: 'generative'
      },
      atally: {
        nBack: 2,
        numTrials: 60,
        trialTime: 2500,
        matchChance: 25,
        interference: 20,
        enableAudio: true,
        enableShape: false,
        enableColor: false,
        enableImage: false,
        grid: 'rotate3D',
        rules: 'atally',
        audioSource: 'letters2',
        colorSource: 'basic',
        shapeSource: 'basic',
        imageSource: 'voronoi'
      }
    },
    feedback: 'show',
    rotationSpeed: 35,
    morphEnabled: true,
    morphSpeed: 45,
    morphFx: 'full',
    enableAutoProgression: true,
    successCriteria: 80,
    successComboRequired: 1,
    failureCriteria: 50,
    failureComboRequired: 3,
    hotkeys: { ...DEFAULT_HOTKEYS },
    enabledModes: ['quad', 'dual', 'custom']
  };
}

function clamp(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeGameSettings(raw, fallback) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const seq = Array.isArray(src.positionWidthSequence)
    ? src.positionWidthSequence.slice(0, 12).map((v, i) => clamp(Math.round(v), 1, 4, fallback.positionWidthSequence?.[i] ?? 1))
    : (fallback.positionWidthSequence ? [...fallback.positionWidthSequence] : [2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  while (seq.length < 12) seq.push(1);

  return {
    ...fallback,
    nBack: clamp(Math.round(src.nBack ?? fallback.nBack), 1, 12, fallback.nBack),
    numTrials: clamp(Math.round(src.numTrials ?? fallback.numTrials), 10, 999, fallback.numTrials),
    trialTime: clamp(Math.round((src.trialTime ?? fallback.trialTime) / 100) * 100, 1000, 5000, fallback.trialTime),
    matchChance: clamp(Math.round(src.matchChance ?? fallback.matchChance), 5, 75, fallback.matchChance),
    interference: clamp(Math.round(src.interference ?? fallback.interference), 0, 75, fallback.interference),
    enableAudio: src.enableAudio !== undefined ? Boolean(src.enableAudio) : fallback.enableAudio,
    enableShape: src.enableShape !== undefined ? Boolean(src.enableShape) : fallback.enableShape,
    enableColor: src.enableColor !== undefined ? Boolean(src.enableColor) : fallback.enableColor,
    enableImage: src.enableImage !== undefined ? Boolean(src.enableImage) : fallback.enableImage,
    grid: src.grid === 'static2D' ? 'static2D' : 'rotate3D',
    rules: ['none', 'variable', 'tally', 'vtally', 'atally'].includes(src.rules) ? src.rules : fallback.rules,
    audioSource: AUDIO_POOLS[src.audioSource] ? src.audioSource : fallback.audioSource,
    colorSource: ['basic', 'gradient', 'voronoi', 'generative'].includes(src.colorSource) ? src.colorSource : fallback.colorSource,
    shapeSource: ['basic', 'tetris', 'iconsA', 'iconsB', 'all'].includes(src.shapeSource) ? src.shapeSource : fallback.shapeSource,
    imageSource: ['voronoi', 'generative'].includes(src.imageSource) ? src.imageSource : fallback.imageSource,
    positionWidth: clamp(Math.round(src.positionWidth ?? fallback.positionWidth ?? 2), 1, 4, fallback.positionWidth ?? 2),
    enablePositionWidthSequence: Boolean(src.enablePositionWidthSequence ?? fallback.enablePositionWidthSequence),
    positionWidthSequence: seq
  };
}

export function sanitizeSettings(raw) {
  const def = createDefaultSettings();
  const src = raw && typeof raw === 'object' ? raw : {};
  const gameSettings = {};
  for (const mode of ALL_MODES) {
    gameSettings[mode] = sanitizeGameSettings(src.gameSettings?.[mode], def.gameSettings[mode]);
  }
  // Enforce mode invariants for preset modes
  gameSettings.quad.enableAudio = true;
  gameSettings.quad.enableColor = true;
  gameSettings.quad.enableShape = true;
  gameSettings.quad.enableImage = false;
  gameSettings.dual.enableAudio = true;
  gameSettings.dual.enableColor = false;
  gameSettings.dual.enableShape = false;
  gameSettings.dual.enableImage = false;
  gameSettings.tally.rules = 'tally';
  gameSettings.vtally.rules = 'vtally';
  gameSettings.atally.rules = 'atally';

  const successCriteria = clamp(Math.round(src.successCriteria ?? def.successCriteria), 50, 100, def.successCriteria);
  const failureCriteria = clamp(Math.round(src.failureCriteria ?? def.failureCriteria), 0, successCriteria, Math.min(def.failureCriteria, successCriteria));

  const enabledModes = Array.isArray(src.enabledModes)
    ? src.enabledModes.filter((m) => ALL_MODES.includes(m))
    : def.enabledModes;

  const hotkeys = { ...DEFAULT_HOTKEYS };
  if (src.hotkeys && typeof src.hotkeys === 'object') {
    for (const k of ['position', 'color', 'shape', 'audio']) {
      if (typeof src.hotkeys[k] === 'string' && src.hotkeys[k].trim().length > 0) {
        hotkeys[k] = src.hotkeys[k].trim()[0].toUpperCase();
      }
    }
  }

  return {
    version: 'v3',
    mode: ALL_MODES.includes(src.mode) ? src.mode : def.mode,
    theme: src.theme === 'light' ? 'light' : 'dark',
    gameSettings,
    feedback: ['show', 'hide', 'hide-counter'].includes(src.feedback) ? src.feedback : def.feedback,
    rotationSpeed: clamp(Math.round(src.rotationSpeed ?? def.rotationSpeed), 0, 140, def.rotationSpeed),
    morphEnabled: src.morphEnabled !== undefined ? Boolean(src.morphEnabled) : def.morphEnabled,
    morphSpeed: clamp(Math.round(src.morphSpeed ?? def.morphSpeed), 0, 100, def.morphSpeed),
    morphFx: ['full', 'subtle', 'wireframe'].includes(src.morphFx) ? src.morphFx : def.morphFx,
    enableAutoProgression: src.enableAutoProgression !== undefined ? Boolean(src.enableAutoProgression) : def.enableAutoProgression,
    successCriteria,
    successComboRequired: clamp(Math.round(src.successComboRequired ?? def.successComboRequired), 1, 9, def.successComboRequired),
    failureCriteria,
    failureComboRequired: clamp(Math.round(src.failureComboRequired ?? def.failureComboRequired), 1, 9, def.failureComboRequired),
    hotkeys,
    enabledModes: enabledModes.length ? [...new Set(enabledModes)] : ['quad']
  };
}

export function isTallyMode(mode) {
  return mode === 'tally' || mode === 'vtally' || mode === 'atally';
}

function pickRandom(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function samplePool(arr, maxCount, rng) {
  return shuffleInPlace(arr.slice(), rng).slice(0, Math.min(maxCount, arr.length));
}

function generateSeededIds(prefix, count, rng, extraSuffixFn = null) {
  const range = 1e8;
  const bucket = range / count;
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const base = i * bucket;
    let seed = Math.floor(base + rng() * bucket);
    while (seeds.includes(seed)) {
      seed = Math.floor(base + rng() * bucket);
    }
    seeds.push(seed);
  }
  return seeds.map((s) => (extraSuffixFn ? `${prefix}_${s}_${extraSuffixFn(rng)}` : `${prefix}_${s}`));
}

export function generateGradientPool(rng = Math.random) {
  return generateSeededIds('gradient', 16, rng);
}

export function generateVoronoiPool(rng = Math.random) {
  const cellCounts = [3, 3, 3, 3, 4, 4, 4, 5, 5];
  return generateSeededIds('voronoi', 16, rng, (r) => pickRandom(cellCounts, r));
}

export function generateGenerativePool(rng = Math.random) {
  return generateSeededIds('generative', 16, rng);
}

export function getShapePool(shapeSource, rng = Math.random) {
  let base = SHAPES_BASIC;
  if (shapeSource === 'tetris') base = SHAPES_TETRIS;
  else if (shapeSource === 'iconsA') base = SHAPES_ICONS_A;
  else if (shapeSource === 'iconsB') base = SHAPES_ICONS_B;
  else if (shapeSource === 'all') base = SHAPES_ALL;
  return samplePool(base, 16, rng);
}

export function getColorPool(colorSource, rng = Math.random) {
  if (colorSource === 'gradient') return samplePool(generateGradientPool(rng), 16, rng);
  if (colorSource === 'generative') return samplePool(generateGenerativePool(rng), 16, rng);
  if (colorSource === 'voronoi') return samplePool(generateVoronoiPool(rng), 16, rng);
  return samplePool(BASIC_COLORS, 16, rng);
}

export function getImagePool(imageSource, rng = Math.random) {
  return imageSource === 'generative' ? generateGenerativePool(rng) : generateVoronoiPool(rng);
}

export function getPositionPool(grid) {
  return grid && grid.includes('2D') ? POSITIONS_2D.slice() : POSITIONS_3D.slice();
}

export class TrialGenerator {
  constructor(gameSettings, rng = Math.random) {
    this.stimuli = new Map();
    this.tallyStimuli = new Map();
    this.gameSettings = gameSettings;
    this.nBack = gameSettings.nBack;
    this.numTrials = gameSettings.numTrials;
    this.matchChance = gameSettings.matchChance;
    this.interference = gameSettings.interference;
    this.rules = gameSettings.rules;
    this.rng = rng;
  }

  addStimulus(tag, pool) {
    this.stimuli.set(tag, pool);
  }

  addTallyStimuli(key, pools, tags, sequence) {
    this.tallyStimuli.set(key, { pools, tags, sequence });
  }

  generateNSequence() {
    if (this.rules === 'variable') {
      return new Array(this.numTrials).fill(0).map(() => {
        const exp = this.rng() < 0.5 ? 0.25 : 0.6;
        return Math.floor(Math.pow(this.rng(), exp) * this.nBack) + 1;
      });
    }
    return new Array(this.numTrials).fill(this.nBack);
  }

  generateMatches() {
    if (this.nBack >= this.numTrials) {
      return new Array(this.numTrials).fill(false);
    }
    const eligible = this.numTrials - this.nBack;
    const halfChance = this.matchChance / 2;
    const guaranteed = (eligible * halfChance) / 100;
    const remaining = eligible - guaranteed;
    const adjustedPct = remaining > 0 ? (100 * guaranteed) / remaining : 0;

    let extra = 0;
    for (let i = 0; i < remaining; i++) {
      if (this.rng() * 100 < adjustedPct) extra++;
    }

    const totalMatches = Math.round(guaranteed + extra);
    const flags = new Array(eligible).fill(false);
    for (let i = 0; i < totalMatches && i < flags.length; i++) {
      flags[i] = true;
    }
    shuffleInPlace(flags, this.rng);
    return new Array(this.nBack).fill(false).concat(flags);
  }

  generateStimuli(trials, tag, pool, nSeq) {
    const matchFlags = this.generateMatches();
    for (let i = 0; i < trials.length; i++) {
      if (i < this.nBack) {
        trials[i][tag] = pickRandom(pool, this.rng);
        continue;
      }
      const n = nSeq[i];
      if (matchFlags[i]) {
        trials[i][tag] = trials[i - n][tag];
        trials[i].matches.push(tag);
      } else {
        const nonMatching = pool.filter((val) => val !== trials[i - n][tag]);
        let lures = [trials[i - n + 1][tag]];
        if (i - n - 1 >= 0) lures.push(trials[i - n - 1][tag]);
        lures = lures.filter((val) => nonMatching.includes(val));
        shuffleInPlace(lures, this.rng);

        if (this.rng() * 100 < this.interference && lures.length > 0) {
          trials[i][tag] = lures[0];
        } else {
          trials[i][tag] = pickRandom(nonMatching, this.rng);
        }
      }
    }
  }

  generateTallyStimuli(trials, tags, widthSeq, pools) {
    const n = this.nBack;
    const matchFlagsBySlot = tags.map(() => this.generateMatches());

    for (let i = 0; i < trials.length; i++) {
      const width = widthSeq[i % widthSeq.length];
      tags.forEach((slotTag, slotIdx) => {
        if (slotIdx >= width) return;
        const pool = pools[slotIdx % pools.length];
        const slotMatches = matchFlagsBySlot[slotIdx];
        const otherTags = tags.filter((t) => t !== slotTag);

        let forbidden = otherTags.map((t) => trials[i][t]).filter(Boolean);
        let available = pool.filter((val) => !forbidden.includes(val));

        if (i < n) {
          trials[i][slotTag] = pickRandom(available.length ? available : pool, this.rng);
          return;
        }

        forbidden = forbidden.concat(otherTags.map((t) => trials[i - n][t]).filter(Boolean));
        available = pool.filter((val) => !forbidden.includes(val));

        if (slotMatches[i] && trials[i - n][slotTag] !== undefined) {
          trials[i][slotTag] = trials[i - n][slotTag];
          trials[i].matches.push(slotTag);
        } else {
          const nonMatching = (available.length ? available : pool).filter((val) => val !== trials[i - n][slotTag]);
          let lures = [trials[i - n + 1]?.[slotTag]];
          if (i - n - 1 >= 0) lures.push(trials[i - n - 1]?.[slotTag]);
          lures = lures.filter((val) => val !== undefined && nonMatching.includes(val));
          shuffleInPlace(lures, this.rng);

          if (this.rng() * 100 < this.interference && lures.length > 0) {
            trials[i][slotTag] = lures[0];
          } else {
            trials[i][slotTag] = pickRandom(nonMatching.length ? nonMatching : pool, this.rng);
          }
        }
      });
    }
  }

  createDefaultTitle(tags) {
    const has = (t) => tags.includes(t);
    if (has('audio') && !has('shape') && !has('color') && !has('image')) return 'dual';
    if (has('audio') && has('shape') && has('color')) return 'quad';
    if (has('audio') && (has('shape') !== has('color') || has('image'))) return 'tri';
    return 'custom';
  }

  createTitle(tags) {
    const base = this.createDefaultTitle(tags);
    if (this.tallyStimuli.size > 0) {
      const prefix = this.rules === 'vtally' ? 'vtally' : this.rules === 'atally' ? 'atally' : 'tally';
      return `${prefix} ${base}`;
    }
    return base;
  }

  generateGame() {
    const trials = new Array(this.numTrials).fill(null).map(() => ({ matches: [] }));
    const tags = [];
    const nSeq = this.generateNSequence();

    if (this.rules === 'variable') {
      trials.forEach((trial, idx) => {
        if (idx >= this.nBack) {
          trial.variableNBack = nSeq[idx];
        }
      });
    }

    for (const [tag, pool] of this.stimuli) {
      tags.push(tag);
      this.generateStimuli(trials, tag, pool, nSeq);
    }

    for (const [, { tags: tTags, sequence: widthSeq, pools }] of this.tallyStimuli) {
      tTags.forEach((t) => tags.push(t));
      this.generateTallyStimuli(trials, tTags, widthSeq, pools);
    }

    const { nBack, numTrials, trialTime, matchChance, interference, rules } = this.gameSettings;
    let meta = {
      nBack,
      numTrials,
      trialTime,
      matchChance,
      interference,
      rules,
      title: this.createTitle(tags),
      tags
    };

    if (this.tallyStimuli.size > 0) {
      meta = {
        ...meta,
        mode: 'tally',
        positionWidth: this.gameSettings.positionWidth,
        enablePositionWidthSequence: this.gameSettings.enablePositionWidthSequence,
        positionWidthSequence: this.gameSettings.positionWidthSequence
      };
    }

    return { trials, meta };
  }
}

function addStandardSecondaryStimuli(gen, gs, rng) {
  if (gs.enableAudio) gen.addStimulus('audio', getAudioPool(gs.audioSource));
  if (gs.enableShape) gen.addStimulus('shape', getShapePool(gs.shapeSource, rng));
  if (gs.enableColor) gen.addStimulus('color', getColorPool(gs.colorSource, rng));
  if (gs.enableImage) gen.addStimulus('image', getImagePool(gs.imageSource, rng));
}

function addTallyWidthChannel(gen, gs, prefix, poolFactory) {
  if (gs.enablePositionWidthSequence) {
    const seq = gs.positionWidthSequence.slice(0, gs.nBack);
    const maxW = seq.reduce((acc, v) => Math.max(acc, v), 1);
    const tags = Array.from({ length: maxW }, (_, i) => `${prefix}${i}`);
    gen.addTallyStimuli(prefix, tags.map(poolFactory), tags, seq);
  } else {
    const w = gs.positionWidth || 2;
    const tags = Array.from({ length: w }, (_, i) => `${prefix}${i}`);
    gen.addTallyStimuli(prefix, tags.map(poolFactory), tags, [w]);
  }
}

export function generateGameForMode(gameSettings, mode, rng = Math.random) {
  const gen = new TrialGenerator(gameSettings, rng);

  if (mode === 'tally') {
    addTallyWidthChannel(gen, gameSettings, 'position', () => getPositionPool(gameSettings.grid));
    addStandardSecondaryStimuli(gen, gameSettings, rng);
    return gen.generateGame();
  }

  if (mode === 'vtally') {
    if (gameSettings.enableShape) {
      addTallyWidthChannel(gen, gameSettings, 'shape', () => getShapePool(gameSettings.shapeSource, rng));
    }
    if (gameSettings.enableColor) {
      addTallyWidthChannel(gen, gameSettings, 'color', () => getColorPool(gameSettings.colorSource, rng));
    }
    if (gameSettings.enableImage) {
      addTallyWidthChannel(gen, gameSettings, 'image', () => getImagePool(gameSettings.imageSource, rng));
    }
    return gen.generateGame();
  }

  if (mode === 'atally') {
    gen.addTallyStimuli('audio', [getAudioPool(gameSettings.audioSource)], ['audio'], [1]);
    return gen.generateGame();
  }

  gen.addStimulus('position', getPositionPool(gameSettings.grid));
  addStandardSecondaryStimuli(gen, gameSettings, rng);
  return gen.generateGame();
}

export function computeRecordTotals(record) {
  const scores = record.scores || {};
  let totalHits = 0;
  let totalPossible = 0;
  for (const key of Object.keys(scores)) {
    const entry = scores[key];
    const hits = Number(entry.hits) || 0;
    const misses = Number(entry.misses) || 0;
    const possible = entry.possible !== undefined ? Number(entry.possible) : hits + misses;
    entry.possible = possible;
    entry.percent = possible > 0 ? hits / possible : 1;
    totalHits += hits;
    totalPossible += possible;
  }
  const total = {
    hits: totalHits,
    possible: totalPossible,
    percent: totalPossible > 0 ? totalHits / totalPossible : 1
  };
  if (record.mode === 'tally' && record.start && record.timestamp && record.completedTrials > 0) {
    total.averageTrialTime = (record.timestamp - record.start) / record.completedTrials;
  }
  record.total = total;
  return record;
}

export function scoreStandardSession(meta, responses, status, { start, timestamp } = {}) {
  const scores = {};
  for (const tag of meta.tags) {
    scores[tag] = { hits: 0, misses: 0 };
  }
  for (const resp of responses) {
    for (const tag of meta.tags) {
      if (tag in resp) {
        if (resp[tag]) scores[tag].hits++;
        else scores[tag].misses++;
      }
    }
  }
  return computeRecordTotals({
    ...meta,
    scores,
    completedTrials: responses.length,
    status,
    start: start ?? Date.now(),
    timestamp: timestamp ?? Date.now()
  });
}

export function scoreTallySession(meta, responses, status, { start, timestamp } = {}) {
  const hits = responses.filter((r) => r.success && r.count > 0).length;
  const possible = responses.filter((r) => r.count > 0 || ('success' in r && r.success === false)).length;
  const misses = Math.max(0, possible - hits);
  return computeRecordTotals({
    ...meta,
    scores: {
      tally: { hits, misses, possible }
    },
    completedTrials: responses.length,
    status,
    start: start ?? Date.now(),
    timestamp: timestamp ?? Date.now()
  });
}

/**
 * Exact Quad Box auto-progression with tombstone boundary reset.
 * `historyDesc` must be sorted newest-first.
 */
export function evaluateAutoProgression(settings, completedMeta, historyDesc) {
  if (!settings.enableAutoProgression) {
    return { action: 'none', nextN: completedMeta.nBack };
  }
  const relevant = historyDesc.filter(
    (g) => (g.status === 'completed' || g.status === 'tombstone') && g.title === completedMeta.title && g.nBack === completedMeta.nBack
  );
  const tombIdx = relevant.findIndex((g) => g.status === 'tombstone');
  const sinceTombstone = tombIdx === -1 ? relevant : relevant.slice(0, tombIdx);

  const winSlice = sinceTombstone.slice(0, settings.successComboRequired);
  const loseSlice = sinceTombstone.slice(0, settings.failureComboRequired);

  if (
    winSlice.length >= settings.successComboRequired &&
    winSlice.every((g) => (g.total?.percent ?? 0) * 100 >= settings.successCriteria)
  ) {
    return { action: 'advance', nextN: Math.min(12, completedMeta.nBack + 1) };
  }

  if (
    loseSlice.length >= settings.failureComboRequired &&
    loseSlice.every((g) => (g.total?.percent ?? 0) * 100 < settings.failureCriteria)
  ) {
    return { action: 'fallback', nextN: Math.max(1, completedMeta.nBack - 1) };
  }

  return { action: 'none', nextN: completedMeta.nBack };
}

export function getActivityDayKey(ts) {
  const d = new Date(ts);
  if (d.getHours() < 4) d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatPlayTime(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}h ${mm}m ${ss}s` : `${m}m ${ss}s`;
}

export function getMaxTallyWidth(gameSettings) {
  if (gameSettings.enablePositionWidthSequence && Array.isArray(gameSettings.positionWidthSequence)) {
    return Math.max(1, ...gameSettings.positionWidthSequence.slice(0, gameSettings.nBack));
  }
  return gameSettings.positionWidth || 1;
}

export function getHighlightDurationMs(trialTime) {
  return Math.min(2000, Math.max(250, trialTime - 350));
}

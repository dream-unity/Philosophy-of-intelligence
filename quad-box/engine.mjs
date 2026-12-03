export const MODALITIES = ['position', 'color', 'shape', 'audio'];

export const MODES = ['QUAD', 'TRI', 'DUAL', 'CUSTOM A', 'CUSTOM B'];

export const AUDIO_SETS = {
  'Letters M1': { voice: 'male-1', pitch: 0.85, rate: 1.05, items: ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] },
  'Letters M2': { voice: 'male-2', pitch: 0.72, rate: 0.98, items: ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] },
  'Letters F1': { voice: 'female-1', pitch: 1.18, rate: 1.06, items: ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] },
  'Letters F2': { voice: 'female-2', pitch: 1.32, rate: 1.0, items: ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] },
  'Letters F3': { voice: 'female-3', pitch: 1.06, rate: 1.12, items: ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] },
  'Numbers': { voice: 'neutral', pitch: 1.0, rate: 1.05, items: ['1', '2', '3', '4', '5', '6', '7', '8'] },
  'NATO': { voice: 'neutral', pitch: 0.95, rate: 1.12, items: ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel'] },
  '5 syllables': { voice: 'neutral', pitch: 1.05, rate: 1.08, items: ['Ba', 'De', 'Fi', 'Go', 'Ku'] },
  '10 syllables': { voice: 'neutral', pitch: 1.05, rate: 1.08, items: ['Ba', 'De', 'Fi', 'Go', 'Ku', 'La', 'Mo', 'Ni', 'Po', 'Ru'] }
};

export const COLOR_PALETTES = {
  Basic: [
    { id: 'crimson', label: 'Crimson', hex: '#b91c2e', accent: '#ef4444' },
    { id: 'cobalt', label: 'Cobalt', hex: '#2563eb', accent: '#60a5fa' },
    { id: 'emerald', label: 'Emerald', hex: '#15803d', accent: '#4ade80' },
    { id: 'amber', label: 'Gold', hex: '#d97706', accent: '#facc15' },
    { id: 'violet', label: 'Violet', hex: '#7e22ce', accent: '#c084fc' },
    { id: 'cyan', label: 'Cyan', hex: '#0e7490', accent: '#22d3ee' },
    { id: 'magenta', label: 'Magenta', hex: '#be185d', accent: '#f472b6' },
    { id: 'tangerine', label: 'Orange', hex: '#ea580c', accent: '#fb923c' }
  ],
  Gradient: [
    { id: 'g-sunset', label: 'Sunset', stops: ['#ef4444', '#f59e0b'] },
    { id: 'g-ocean', label: 'Ocean', stops: ['#1d4ed8', '#06b6d4'] },
    { id: 'g-forest', label: 'Forest', stops: ['#15803d', '#84cc16'] },
    { id: 'g-berry', label: 'Berry', stops: ['#7e22ce', '#ec4899'] },
    { id: 'g-ember', label: 'Ember', stops: ['#991b1b', '#f97316'] },
    { id: 'g-aurora', label: 'Aurora', stops: ['#0d9488', '#818cf8'] },
    { id: 'g-solar', label: 'Solar', stops: ['#ca8a04', '#fde047'] },
    { id: 'g-slate', label: 'Steel', stops: ['#334155', '#94a3b8'] }
  ],
  Voronoi: [
    { id: 'v-ruby', label: 'Ruby Cells', seed: 11, colors: ['#7f1d1d', '#dc2626', '#fca5a5'] },
    { id: 'v-sapphire', label: 'Sapphire Cells', seed: 23, colors: ['#1e3a8a', '#2563eb', '#93c5fd'] },
    { id: 'v-jade', label: 'Jade Cells', seed: 37, colors: ['#14532d', '#16a34a', '#86efac'] },
    { id: 'v-topaz', label: 'Topaz Cells', seed: 53, colors: ['#78350f', '#d97706', '#fde68a'] },
    { id: 'v-amethyst', label: 'Amethyst Cells', seed: 71, colors: ['#4c1d95', '#9333ea', '#d8b4fe'] },
    { id: 'v-aqua', label: 'Aqua Cells', seed: 89, colors: ['#164e63', '#0891b2', '#67e8f9'] },
    { id: 'v-rose', label: 'Rose Cells', seed: 101, colors: ['#831843', '#db2777', '#f9a8d4'] },
    { id: 'v-copper', label: 'Copper Cells', seed: 131, colors: ['#7c2d12', '#ea580c', '#fdba74'] }
  ],
  'Generative Art': [
    { id: 'a-rings', label: 'Concentric', seed: 17, bg: '#1e1b4b', fg: '#f43f5e', hi: '#fbbf24' },
    { id: 'a-chevron', label: 'Chevrons', seed: 29, bg: '#064e3b', fg: '#34d399', hi: '#fef08a' },
    { id: 'a-grid', label: 'Bauhaus', seed: 41, bg: '#7f1d1d', fg: '#facc15', hi: '#f8fafc' },
    { id: 'a-waves', label: 'Waves', seed: 59, bg: '#0c4a6e', fg: '#38bdf8', hi: '#e0f2fe' },
    { id: 'a-burst', label: 'Sunburst', seed: 73, bg: '#581c87', fg: '#e879f9', hi: '#fde047' },
    { id: 'a-checker', label: 'Op-Art', seed: 97, bg: '#18181b', fg: '#f97316', hi: '#fafafa' },
    { id: 'a-prism', label: 'Prism', seed: 109, bg: '#134e4a', fg: '#2dd4bf', hi: '#f472b6' },
    { id: 'a-lattice', label: 'Lattice', seed: 137, bg: '#3f3f46', fg: '#a3e635', hi: '#38bdf8' }
  ]
};

export const SHAPE_SETS = {
  Basic: ['cross', 'circle', 'triangle', 'square', 'diamond', 'star', 'ring', 'pentagon'],
  Tetris: ['tet-i', 'tet-o', 'tet-t', 'tet-s', 'tet-z', 'tet-j', 'tet-l', 'tet-plus'],
  'Icons A': ['moon', 'sun', 'bolt', 'anchor', 'crown', 'eye', 'flame', 'heart'],
  'Icons B': ['leaf', 'key', 'gear', 'bell', 'hourglass', 'compass', 'shield', 'arrow']
};
SHAPE_SETS['All Shapes'] = [
  ...SHAPE_SETS.Basic,
  ...SHAPE_SETS.Tetris.slice(0, 4),
  ...SHAPE_SETS['Icons A'].slice(0, 4)
];

export const DEFAULT_KEYBINDINGS = Object.freeze({
  position: 'a',
  color: 'f',
  shape: 'j',
  audio: 'l'
});

export function createDefaultSettings() {
  return {
    mode: 'QUAD',
    nBack: 2,
    variableN: false,
    perModalityN: { position: 2, color: 2, shape: 2, audio: 2 },
    trialTime: 2500,
    numTrials: 35,
    matchChance: 25,
    interference: 20,
    grid: '3D',
    audioSet: 'Letters M1',
    colorStyle: 'Basic',
    shapeStyle: 'Basic',
    feedback: 'Show',
    rotationSpeed: 35,
    autoProgression: true,
    winThreshold: 80,
    winAfter: 1,
    loseThreshold: 50,
    loseAfter: 3,
    theme: 'dark',
    customModalities: {
      'CUSTOM A': { position: true, color: true, shape: true, audio: true },
      'CUSTOM B': { position: true, color: false, shape: true, audio: true }
    },
    keybindings: { ...DEFAULT_KEYBINDINGS }
  };
}

export function clamp(val, min, max) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeSettings(raw = {}) {
  const def = createDefaultSettings();
  const mode = MODES.includes(raw.mode) ? raw.mode : def.mode;
  const nBack = Math.round(clamp(raw.nBack ?? def.nBack, 1, 12));
  const perModalityN = {};
  for (const m of MODALITIES) {
    perModalityN[m] = Math.round(clamp(raw.perModalityN?.[m] ?? nBack, 1, 12));
  }
  const customModalities = {
    'CUSTOM A': { ...def.customModalities['CUSTOM A'], ...(raw.customModalities?.['CUSTOM A'] || {}) },
    'CUSTOM B': { ...def.customModalities['CUSTOM B'], ...(raw.customModalities?.['CUSTOM B'] || {}) }
  };
  for (const key of ['CUSTOM A', 'CUSTOM B']) {
    if (!MODALITIES.some((m) => Boolean(customModalities[key][m]))) {
      customModalities[key].position = true;
    }
  }
  const keybindings = { ...DEFAULT_KEYBINDINGS };
  if (raw.keybindings && typeof raw.keybindings === 'object') {
    for (const m of MODALITIES) {
      const k = String(raw.keybindings[m] || '').trim().toLowerCase();
      if (k.length === 1) keybindings[m] = k;
    }
  }
  return {
    mode,
    nBack,
    variableN: Boolean(raw.variableN),
    perModalityN,
    trialTime: Math.round(clamp(raw.trialTime ?? def.trialTime, 1000, 5000) / 100) * 100,
    numTrials: Math.round(clamp(raw.numTrials ?? def.numTrials, 10, 999)),
    matchChance: Math.round(clamp(raw.matchChance ?? def.matchChance, 5, 75)),
    interference: Math.round(clamp(raw.interference ?? def.interference, 0, 75)),
    grid: raw.grid === '2D' ? '2D' : '3D',
    audioSet: Object.hasOwn(AUDIO_SETS, raw.audioSet) ? raw.audioSet : def.audioSet,
    colorStyle: Object.hasOwn(COLOR_PALETTES, raw.colorStyle) ? raw.colorStyle : def.colorStyle,
    shapeStyle: Object.hasOwn(SHAPE_SETS, raw.shapeStyle) ? raw.shapeStyle : def.shapeStyle,
    feedback: ['Show', 'Hide', 'Hide counter only'].includes(raw.feedback) ? raw.feedback : def.feedback,
    rotationSpeed: Math.round(clamp(raw.rotationSpeed ?? def.rotationSpeed, 0, 140)),
    autoProgression: raw.autoProgression === undefined ? def.autoProgression : Boolean(raw.autoProgression),
    winThreshold: Math.round(clamp(raw.winThreshold ?? def.winThreshold, 0, 100)),
    winAfter: Math.round(clamp(raw.winAfter ?? def.winAfter, 1, 9)),
    loseThreshold: Math.round(clamp(raw.loseThreshold ?? def.loseThreshold, 0, 100)),
    loseAfter: Math.round(clamp(raw.loseAfter ?? def.loseAfter, 1, 9)),
    theme: raw.theme === 'light' ? 'light' : 'dark',
    customModalities,
    keybindings
  };
}

export function getActiveModalities(settings) {
  if (settings.mode === 'QUAD') return ['position', 'color', 'shape', 'audio'];
  if (settings.mode === 'TRI') return ['position', 'color', 'audio'];
  if (settings.mode === 'DUAL') return ['position', 'audio'];
  const map = settings.customModalities?.[settings.mode] || { position: true, audio: true };
  const list = MODALITIES.filter((m) => Boolean(map[m]));
  return list.length ? list : ['position'];
}

export function getModalityN(settings, modality) {
  if (settings.variableN && settings.perModalityN && Number.isFinite(settings.perModalityN[modality])) {
    return Math.round(clamp(settings.perModalityN[modality], 1, 12));
  }
  return Math.round(clamp(settings.nBack, 1, 12));
}

export function getGridPositions(grid = '3D') {
  const positions = [];
  if (grid === '2D') {
    let index = 0;
    for (let y = 1; y >= -1; y--) {
      for (let x = -1; x <= 1; x++) {
        positions.push({ index: index++, x, y, z: 0 });
      }
    }
    return positions;
  }
  let index = 0;
  for (let z = -1; z <= 1; z++) {
    for (let y = 1; y >= -1; y--) {
      for (let x = -1; x <= 1; x++) {
        positions.push({ index: index++, x, y, z });
      }
    }
  }
  return positions;
}

export function getPoolSize(settings, modality) {
  if (modality === 'position') return settings.grid === '2D' ? 9 : 27;
  if (modality === 'color') return (COLOR_PALETTES[settings.colorStyle] || COLOR_PALETTES.Basic).length;
  if (modality === 'shape') return (SHAPE_SETS[settings.shapeStyle] || SHAPE_SETS.Basic).length;
  if (modality === 'audio') return (AUDIO_SETS[settings.audioSet] || AUDIO_SETS['Letters M1']).items.length;
  return 8;
}

function pickRandomIndex(poolSize, excludeIndex, rng) {
  if (poolSize <= 1) return 0;
  if (excludeIndex === null || excludeIndex === undefined || excludeIndex < 0 || excludeIndex >= poolSize) {
    return Math.floor(rng() * poolSize);
  }
  const r = Math.floor(rng() * (poolSize - 1));
  return r >= excludeIndex ? r + 1 : r;
}

export function generateSequence(rawSettings, rng = Math.random) {
  const settings = sanitizeSettings(rawSettings);
  const active = getActiveModalities(settings);
  const activeSet = new Set(active);
  const total = settings.numTrials;
  const trials = [];

  for (let i = 0; i < total; i++) {
    const trial = {
      index: i,
      position: 4,
      color: 0,
      shape: 0,
      audio: 0,
      targets: { position: false, color: false, shape: false, audio: false },
      lures: { position: false, color: false, shape: false, audio: false }
    };

    // Default neutral position for non-position custom modes is center cell
    trial.position = settings.grid === '2D' ? 4 : 13;

    for (const m of active) {
      const poolSize = getPoolSize(settings, m);
      const n = getModalityN(settings, m);
      if (i < n) {
        trial[m] = pickRandomIndex(poolSize, null, rng);
        trial.targets[m] = false;
      } else {
        const targetVal = trials[i - n][m];
        const wantsMatch = rng() * 100 < settings.matchChance;
        if (wantsMatch) {
          trial[m] = targetVal;
          trial.targets[m] = true;
        } else {
          // Non-match: optional interference lure (N-1 or N+1 back), never equal to targetVal
          let chosen = null;
          if (settings.interference > 0 && rng() * 100 < settings.interference) {
            const candidates = [];
            const offsets = [n - 1, n + 1];
            for (const off of offsets) {
              if (off >= 1 && i - off >= 0) {
                const lureVal = trials[i - off][m];
                if (lureVal !== targetVal && !candidates.includes(lureVal)) {
                  candidates.push(lureVal);
                }
              }
            }
            if (candidates.length > 0) {
              chosen = candidates[Math.floor(rng() * candidates.length)];
              trial.lures[m] = true;
            }
          }
          if (chosen === null) {
            chosen = pickRandomIndex(poolSize, targetVal, rng);
          }
          trial[m] = chosen;
          trial.targets[m] = false;
        }
      }
    }

    // Keep inactive modalities consistent and clean (fixed neutral index)
    if (!activeSet.has('color')) trial.color = 0;
    if (!activeSet.has('shape')) trial.shape = 0;
    if (!activeSet.has('audio')) trial.audio = -1;

    trials.push(trial);
  }

  return trials;
}

export function evaluateTrial(trial, responses, activeModalities) {
  const result = {};
  for (const m of activeModalities) {
    const isTarget = Boolean(trial.targets[m]);
    const pressed = Boolean(responses[m]);
    if (isTarget && pressed) result[m] = 'hit';
    else if (isTarget && !pressed) result[m] = 'miss';
    else if (!isTarget && pressed) result[m] = 'falseAlarm';
    else result[m] = 'correctRejection';
  }
  return result;
}

export function computeAccuracy(hits, misses, falseAlarms) {
  const denom = hits + misses + falseAlarms;
  if (denom === 0) return 100;
  return Math.round((hits / denom) * 100);
}

export function summarizeSession(sequence, responseLog, rawSettings, { cancelled = false, elapsedMs = 0, completedTrials = null } = {}) {
  const settings = sanitizeSettings(rawSettings);
  const active = getActiveModalities(settings);
  const count = completedTrials === null ? sequence.length : Math.min(sequence.length, completedTrials);
  const perModality = {};

  let totalHits = 0;
  let totalMisses = 0;
  let totalFalseAlarms = 0;
  let totalCorrectRejections = 0;

  for (const m of MODALITIES) {
    perModality[m] = {
      active: active.includes(m),
      n: getModalityN(settings, m),
      hits: 0,
      misses: 0,
      falseAlarms: 0,
      correctRejections: 0,
      accuracy: null
    };
  }

  for (let i = 0; i < count; i++) {
    const trial = sequence[i];
    const responses = responseLog[i] || {};
    const evals = evaluateTrial(trial, responses, active);
    for (const m of active) {
      const n = getModalityN(settings, m);
      // Only trials at or after index n can be targets; false alarms on early trials still count if pressed!
      const outcome = evals[m];
      if (outcome === 'hit') {
        perModality[m].hits++;
        totalHits++;
      } else if (outcome === 'miss') {
        perModality[m].misses++;
        totalMisses++;
      } else if (outcome === 'falseAlarm') {
        perModality[m].falseAlarms++;
        totalFalseAlarms++;
      } else if (i >= n) {
        perModality[m].correctRejections++;
        totalCorrectRejections++;
      }
    }
  }

  for (const m of active) {
    const s = perModality[m];
    s.accuracy = computeAccuracy(s.hits, s.misses, s.falseAlarms);
  }

  const totalAccuracy = computeAccuracy(totalHits, totalMisses, totalFalseAlarms);

  return {
    id: `qb-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    timestamp: Date.now(),
    mode: settings.mode,
    grid: settings.grid,
    nBack: settings.nBack,
    variableN: settings.variableN,
    gameLabel: formatGameLabel(settings),
    totalTrials: sequence.length,
    completedTrials: count,
    cancelled: Boolean(cancelled),
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
    total: {
      hits: totalHits,
      misses: totalMisses,
      falseAlarms: totalFalseAlarms,
      correctRejections: totalCorrectRejections,
      accuracy: totalAccuracy
    },
    perModality
  };
}

export function formatGameLabel(settings) {
  if (settings.variableN) {
    const active = getActiveModalities(settings);
    const ns = active.map((m) => `${m[0].toUpperCase()}${getModalityN(settings, m)}`).join('/');
    return `${settings.mode} (${ns})`;
  }
  return `N=${settings.nBack} ${settings.mode}`;
}

export function applyAutoProgression(rawSettings, progressState = { winStreak: 0, loseStreak: 0 }, accuracy, cancelled = false) {
  const settings = sanitizeSettings(rawSettings);
  const state = {
    winStreak: Math.max(0, Math.round(progressState?.winStreak || 0)),
    loseStreak: Math.max(0, Math.round(progressState?.loseStreak || 0))
  };

  if (!settings.autoProgression || cancelled || settings.variableN) {
    return {
      outcome: 'none',
      previousN: settings.nBack,
      nextN: settings.nBack,
      progressState: state
    };
  }

  if (accuracy >= settings.winThreshold) {
    const nextWin = state.winStreak + 1;
    if (nextWin >= settings.winAfter) {
      const nextN = Math.min(12, settings.nBack + 1);
      return {
        outcome: nextN > settings.nBack ? 'level-up' : 'max-level',
        previousN: settings.nBack,
        nextN,
        progressState: { winStreak: 0, loseStreak: 0 }
      };
    }
    return {
      outcome: 'win-progress',
      previousN: settings.nBack,
      nextN: settings.nBack,
      progressState: { winStreak: nextWin, loseStreak: 0 }
    };
  }

  if (accuracy < settings.loseThreshold) {
    const nextLose = state.loseStreak + 1;
    if (nextLose >= settings.loseAfter) {
      const nextN = Math.max(1, settings.nBack - 1);
      return {
        outcome: nextN < settings.nBack ? 'level-down' : 'min-level',
        previousN: settings.nBack,
        nextN,
        progressState: { winStreak: 0, loseStreak: 0 }
      };
    }
    return {
      outcome: 'lose-progress',
      previousN: settings.nBack,
      nextN: settings.nBack,
      progressState: { winStreak: 0, loseStreak: nextLose }
    };
  }

  return {
    outcome: 'stay',
    previousN: settings.nBack,
    nextN: settings.nBack,
    progressState: { winStreak: 0, loseStreak: 0 }
  };
}

export function createSeededRng(seed = 123456789) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

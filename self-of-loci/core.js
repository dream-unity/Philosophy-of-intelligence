(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'self-of-loci-v1';
  const SHAPE_IDS = Object.freeze(['circle', 'half-circle', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'prism', 'cube', 'dodecahedron', 'icosahedron', 'geodesic', 'sphere']);
  const KINDS = Object.freeze(['familiar', 'extend', 'imagined']);
  const MODES = Object.freeze(['build', 'recall', 'observe', 'reflect']);
  const FREQUENCIES = Object.freeze([0, 1, 2, 3, 8, 10, 12]);
  const LIMITS = Object.freeze({ palaces: 30, stops: 12, name: 120, note: 4000, storedCharacters: 8000000 });
  const MAX_BREATH_SECONDS = Number.MAX_SAFE_INTEGER / 2000;
  const DEFAULT_SETTINGS = Object.freeze({
    shape: 'square', mode: 'build', minutes: 15, rhythm: 'paced',
    inhale: 5, exhale: 5, bell: true, ambient: true,
    frequency: 10, volume: 1, cycleFocus: true
  });
  let serial = 0;
  const seed = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  // Only own data properties are accepted: imported keys cannot supply a
  // prototype, and getters are never invoked while normalizing a model.
  function own(value, key) {
    if (!isRecord(value)) return undefined;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor && Object.prototype.hasOwnProperty.call(descriptor, 'value') ? descriptor.value : undefined;
  }

  function text(value, limit, fallback) {
    if (typeof value !== 'string') return fallback === undefined ? '' : fallback;
    // Plain text, not HTML. Callers render through textContent or input.value;
    // preserving literal <, > and & avoids corrupting the user's writing.
    return value.slice(0, limit).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  }

  function label(value, fallback) {
    return text(value, LIMITS.name).trim() || fallback;
  }

  function number(value, fallback, minimum, maximum, integer) {
    const candidate = typeof value === 'number' ? value :
      typeof value === 'string' && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(candidate)) return fallback;
    const bounded = Math.min(maximum, Math.max(minimum, candidate));
    return integer ? Math.floor(bounded) : bounded;
  }

  function choice(value, options, fallback) {
    return options.includes(value) ? value : fallback;
  }

  function id(prefix) {
    serial += 1;
    return prefix + '-' + seed + '-' + serial.toString(36);
  }

  function uniqueId(value, prefix, used) {
    let candidate = typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value) ? value : id(prefix);
    while (used.has(candidate)) candidate = id(prefix);
    used.add(candidate);
    return candidate;
  }

  function createStop(name) {
    return { id: id('stop'), name: label(name, 'New stop'), cue: '', event: '', meaning: '', action: '' };
  }

  function createPalace(kind, name) {
    return {
      id: id('palace'),
      name: label(name, 'My first place'),
      kind: choice(kind, KINDS, 'familiar'),
      stops: ['Entrance', 'Table', 'Window'].map(createStop)
    };
  }

  function createState() {
    const palace = createPalace();
    return {
      version: 2, palaces: [palace], activePalaceId: palace.id,
      settings: { ...DEFAULT_SETTINGS }, sessions: 0, lastPractised: null
    };
  }

  function normalizeSettings(input, legacy) {
    const boolean = key => typeof own(input, key) === 'boolean' ? own(input, key) : DEFAULT_SETTINGS[key];
    return {
      shape: choice(own(input, 'shape'), SHAPE_IDS, DEFAULT_SETTINGS.shape),
      mode: choice(own(input, 'mode'), MODES, DEFAULT_SETTINGS.mode),
      minutes: legacy ? 15 : number(own(input, 'minutes'), 15, 1, 180, true),
      rhythm: choice(own(input, 'rhythm'), ['paced', 'natural'], DEFAULT_SETTINGS.rhythm),
      inhale: number(own(input, 'inhale'), 5, 0.1, MAX_BREATH_SECONDS),
      exhale: number(own(input, 'exhale'), 5, 0.1, MAX_BREATH_SECONDS),
      bell: legacy ? true : boolean('bell'),
      ambient: legacy ? true : boolean('ambient'),
      frequency: legacy ? 10 : choice(number(own(input, 'frequency'), 10, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER), FREQUENCIES, 10),
      volume: legacy ? 1 : number(own(input, 'volume'), 1, 0, 1.5),
      cycleFocus: legacy ? true : boolean('cycleFocus')
    };
  }

  function normalizeStop(input, used, index) {
    return {
      id: uniqueId(own(input, 'id'), 'stop', used),
      name: label(own(input, 'name'), 'Stop ' + (index + 1)),
      cue: text(own(input, 'cue'), LIMITS.note),
      event: text(own(input, 'event'), LIMITS.note),
      meaning: text(own(input, 'meaning'), LIMITS.note),
      action: text(own(input, 'action'), LIMITS.note)
    };
  }

  function normalizePalace(input, used) {
    const palaceId = uniqueId(own(input, 'id'), 'palace', used);
    const entries = own(input, 'stops');
    const validStops = Array.isArray(entries) ? entries.filter(isRecord).slice(0, LIMITS.stops) : [];
    const stops = (validStops.length ? validStops : ['Entrance', 'Table', 'Window'].map(name => ({ name })))
      .map((stop, index) => normalizeStop(stop, used, index));
    return {
      id: palaceId,
      name: label(own(input, 'name'), 'My first place'),
      kind: choice(own(input, 'kind'), KINDS, 'familiar'),
      stops
    };
  }

  function normalizeState(input) {
    const entries = own(input, 'palaces');
    const validPalaces = Array.isArray(entries) ? entries.filter(isRecord).slice(0, LIMITS.palaces) : [];
    const used = new Set();
    const palaces = (validPalaces.length ? validPalaces : [{}]).map(palace => normalizePalace(palace, used));
    const requestedActive = own(input, 'activePalaceId');
    const savedDate = own(input, 'lastPractised');
    const timestamp = typeof savedDate === 'string' && savedDate.length <= 64 ? Date.parse(savedDate) : NaN;
    return {
      version: 2,
      palaces,
      activePalaceId: palaces.some(palace => palace.id === requestedActive) ? requestedActive : palaces[0].id,
      settings: normalizeSettings(own(input, 'settings'), own(input, 'version') === 1),
      sessions: number(own(input, 'sessions'), 0, 0, Number.MAX_SAFE_INTEGER, true),
      lastPractised: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null
    };
  }

  // Restoring a backup replaces user work, so validate the entire saved
  // content before normalization. Recovery defaults suitable for localStorage
  // must never turn a malformed imported stop into an apparently valid blank.
  // The size limit applies to decoded JS characters, as it does when saving;
  // UTF-8 file bytes may legitimately exceed that number for Unicode notes.
  function parseBackup(source) {
    if (typeof source !== 'string') throw new Error('Choose a JSON backup file.');
    if (source.length > LIMITS.storedCharacters) throw new Error('This backup exceeds the supported text size.');
    let input;
    try { input = JSON.parse(source); }
    catch (error) { throw new Error('This file is not valid JSON.'); }
    if (!isRecord(input) || ![1, 2].includes(own(input, 'version'))) throw new Error('This backup has an unsupported or missing version.');
    const palaces = own(input, 'palaces');
    if (!Array.isArray(palaces) || palaces.length < 1 || palaces.length > LIMITS.palaces) {
      throw new Error('A backup must contain between 1 and ' + LIMITS.palaces + ' palaces.');
    }
    function checkText(value, limit, field, isName) {
      if (typeof value !== 'string') throw new Error(field + ' must be text.');
      if (value.length > limit) throw new Error(field + ' exceeds ' + limit + ' characters.');
      if (isName && !text(value, limit).trim()) throw new Error(field + ' must not be blank.');
    }
    palaces.forEach((palace, palaceIndex) => {
      const where = 'Palace ' + (palaceIndex + 1);
      if (!isRecord(palace)) throw new Error(where + ' is not a valid palace.');
      checkText(own(palace, 'name'), LIMITS.name, where + ' name', true);
      const stops = own(palace, 'stops');
      if (!Array.isArray(stops) || stops.length < 1 || stops.length > LIMITS.stops) {
        throw new Error(where + ' must contain between 1 and ' + LIMITS.stops + ' stops.');
      }
      stops.forEach((stop, stopIndex) => {
        const stopWhere = where + ', stop ' + (stopIndex + 1);
        if (!isRecord(stop)) throw new Error(stopWhere + ' is not a valid stop.');
        checkText(own(stop, 'name'), LIMITS.name, stopWhere + ' name', true);
        ['cue', 'event', 'meaning', 'action'].forEach(field => {
          checkText(own(stop, field), LIMITS.note, stopWhere + ' ' + field, false);
        });
      });
    });
    return normalizeState(input);
  }

  // Reads never write or erase storage. A blocked/malformed store gives the UI
  // a usable session plus an error, so it can show the actual persistence state.
  function readState(storage) {
    try {
      if (!storage || typeof storage.getItem !== 'function') throw new Error('Storage is unavailable.');
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === null || raw === undefined) {
        const state = createState();
        // Use the original metronome's rhythm for a first visit only. An older
        // or newer Self of Loci save always retains its own custom timing.
        try {
          const original = JSON.parse(storage.getItem('form-breath-timing-v1') || 'null');
          const inhale = own(original, 'inhaleSeconds'), exhale = own(original, 'exhaleSeconds');
          if ([inhale, exhale].every(value => Number.isFinite(value) && value >= 0.1 && value <= MAX_BREATH_SECONDS)) {
            state.settings.inhale = inhale;
            state.settings.exhale = exhale;
          }
        } catch (_) { /* A missing or invalid original preference is optional. */ }
        return { state };
      }
      if (typeof raw !== 'string' || raw.length > LIMITS.storedCharacters) throw new Error('Saved data is invalid.');
      const parsed = JSON.parse(raw);
      if (!isRecord(parsed)) throw new Error('Saved data is invalid.');
      const result = { state: normalizeState(parsed) };
      if (own(parsed, 'version') === 1) result.migrated = true;
      return result;
    } catch (error) {
      return { state: createState(), error: 'Saved palaces could not be read on this device.' };
    }
  }

  // Returns {ok:true} or {ok:false,error:string}; never mutates the supplied
  // state and never throws for unavailable or full browser storage.
  function writeState(storage, state) {
    try {
      if (!storage || typeof storage.setItem !== 'function') throw new Error('Storage is unavailable.');
      const serialized = JSON.stringify(normalizeState(state));
      if (serialized.length > LIMITS.storedCharacters) throw new Error('Saved data is too large.');
      storage.setItem(STORAGE_KEY, serialized);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: 'Your changes could not be saved on this device. Keep this page open or export a copy.' };
    }
  }

  // The nth form includes dimensions 0..n. This selects attention only: no
  // timer or focus change creates notes, changes a palace stop, or saves data.
  function focusIndex(shapeIndex, base, cycleIndex) {
    const count = number(shapeIndex, 0, 0, SHAPE_IDS.length - 1, true) + 1;
    const start = number(base, 0, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, true);
    const cycle = number(cycleIndex, 0, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, true);
    return (((start % count) + (cycle % count)) % count + count) % count;
  }

  function formatTime(seconds) {
    const total = number(seconds, 0, 0, Number.MAX_SAFE_INTEGER, true);
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  return Object.freeze({
    STORAGE_KEY, SHAPE_IDS, KINDS, MODES, FREQUENCIES, LIMITS, MAX_BREATH_SECONDS, DEFAULT_SETTINGS,
    createState, createPalace, createStop, normalizeState, parseBackup,
    readState, writeState, focusIndex, formatTime
  });
});

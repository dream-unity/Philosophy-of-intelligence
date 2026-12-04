'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const core = require('../self-of-loci/core.js');

function memoryStorage(initial) {
  let value = initial;
  return {
    getItem(key) { if (key === 'form-breath-timing-v1') return null; assert.equal(key, core.STORAGE_KEY); return value; },
    setItem(key, next) { assert.equal(key, core.STORAGE_KEY); value = next; },
    value() { return value; }
  };
}

test('fresh sessions have independent settings, notes and unique palace/stop IDs', () => {
  const first = core.createState();
  const next = core.createState();
  assert.equal(first.version, 2);
  assert.equal(first.palaces[0].name, 'My first place');
  assert.equal(first.activePalaceId, first.palaces[0].id);
  assert.deepEqual(first.palaces[0].stops.map(stop => stop.name), ['Entrance', 'Table', 'Window']);
  assert.deepEqual(first.settings, core.DEFAULT_SETTINGS);
  assert.equal(first.sessions, 0);
  assert.equal(first.lastPractised, null);
  first.settings.volume = 0;
  first.palaces[0].stops[0].event = 'Only in this session';
  assert.equal(next.settings.volume, 1);
  assert.equal(next.palaces[0].stops[0].event, '');
  const palaces = [first.palaces[0], next.palaces[0], ...Array.from({ length: 100 }, () => core.createPalace())];
  const ids = palaces.flatMap(palace => [palace.id, ...palace.stops.map(stop => stop.id)]);
  assert.equal(new Set(ids).size, ids.length);
});

test('storage round-trip preserves identity, multiline notes, literal text and supported settings', () => {
  const input = core.createState();
  input.palaces.push(core.createPalace('imagined', 'A place of my own'));
  input.activePalaceId = input.palaces[1].id;
  Object.assign(input.palaces[1].stops[1], {
    cue: 'A red book & a blue cup', event: 'I asked for help.\nIt mattered.',
    meaning: 'I can be unsure <and> still choose.', action: 'Tomorrow: ask one specific question.'
  });
  Object.assign(input.settings, { mode: 'reflect', rhythm: 'natural', frequency: 8, volume: 1.5, inhale: 2.5, cycleFocus: false });
  input.sessions = 3;
  input.lastPractised = '2026-12-04T03:00:00.000Z';
  const storage = memoryStorage(null);
  assert.deepEqual(core.writeState(storage, input), { ok: true });
  const restored = core.readState(storage);
  assert.equal(restored.error, undefined);
  assert.deepEqual(restored.state, input);
  restored.state.palaces[1].stops[1].event = 'Edited copy';
  assert.equal(input.palaces[1].stops[1].event, 'I asked for help.\nIt mattered.');
});

test('corrupt, non-object and unavailable storage remain usable without overwriting stored data', () => {
  for (const raw of ['{broken', 'null', '[]', 'true', '42', '']) {
    const storage = memoryStorage(raw);
    const result = core.readState(storage);
    assert.equal(typeof result.error, 'string');
    assert.equal(result.state.palaces.length, 1);
    assert.equal(storage.value(), raw);
  }
  assert.equal(core.readState(memoryStorage(null)).error, undefined);
  const blocked = { getItem() { throw new Error('SecurityError'); } };
  assert.equal(typeof core.readState(blocked).error, 'string');
  assert.equal(typeof core.readState(undefined).error, 'string');
  assert.equal(core.readState(memoryStorage('x'.repeat(core.LIMITS.storedCharacters + 1))).state.version, 2);
});

test('quota and blocked writes report failure and leave the working state untouched', () => {
  const state = core.createState();
  state.palaces[0].stops[0].meaning = 'Keep my work';
  const before = JSON.stringify(state);
  const full = { setItem() { throw new Error('QuotaExceededError'); } };
  const result = core.writeState(full, state);
  assert.equal(result.ok, false);
  assert.equal(typeof result.error, 'string');
  assert.equal(core.writeState(undefined, state).ok, false);
  assert.equal(JSON.stringify(state), before);
});

test('untrusted settings use exact enums, strict booleans and finite bounded values', () => {
  const state = core.normalizeState({ settings: {
    shape: '<script>', mode: 'delete', rhythm: 'hold', minutes: 999,
    inhale: -10, exhale: '90', volume: '5', frequency: 5,
    bell: 'true', ambient: {}, cycleFocus: 'false', injected: 'ignored'
  }, sessions: -5, lastPractised: 'not a date' });
  assert.deepEqual(state.settings, {
    shape: 'square', mode: 'build', rhythm: 'paced', minutes: 180,
    inhale: 0.1, exhale: 90, volume: 1.5, frequency: 10,
    bell: true, ambient: true, cycleFocus: true
  });
  assert.equal(state.sessions, 0);
  assert.equal(state.lastPractised, null);
  const invalid = core.normalizeState({ settings: { minutes: NaN, inhale: Infinity, exhale: null, volume: false } });
  assert.deepEqual(invalid.settings, core.DEFAULT_SETTINGS);
  assert.equal(core.normalizeState({ settings: { frequency: 100 } }).settings.frequency, 10);
  for (const mode of core.MODES) assert.equal(core.normalizeState({ settings: { mode } }).settings.mode, mode);
  for (const kind of core.KINDS) assert.equal(core.createPalace(kind).kind, kind);
});

test('normalization caps content and repairs duplicate IDs, malformed stops and active selection', () => {
  const duplicate = { id: 'same', name: 'x'.repeat(200), kind: 'extend', stops: Array.from({ length: 15 }, () => ({
    id: 'same', name: 'A stop', cue: 'c'.repeat(5000), event: 'A\u0000B\r\nC', meaning: 123, action: null
  })) };
  const state = core.normalizeState({ palaces: [null, false, ...Array.from({ length: 33 }, () => duplicate)], activePalaceId: 'missing' });
  assert.equal(state.palaces.length, 30);
  assert.equal(state.palaces[0].name.length, 120);
  assert.equal(state.palaces[0].stops.length, 12);
  assert.equal(state.palaces[0].stops[0].cue.length, 4000);
  assert.equal(state.palaces[0].stops[0].event, 'AB\nC');
  assert.equal(state.palaces[0].stops[0].meaning, '');
  assert.equal(state.activePalaceId, state.palaces[0].id);
  const ids = state.palaces.flatMap(palace => [palace.id, ...palace.stops.map(stop => stop.id)]);
  assert.equal(new Set(ids).size, ids.length);
  for (const malformed of [null, [], {}, { palaces: [] }, { palaces: [{ stops: [null, 'bad'] }] }]) {
    const valid = core.normalizeState(malformed);
    assert.equal(valid.palaces.length, 1);
    assert.equal(valid.palaces[0].stops.length, 3);
  }
});

test('unknown keys, inherited fields and getters cannot become model data', () => {
  const polluted = JSON.parse('{"__proto__":{"polluted":true},"settings":{"__proto__":{"volume":1.5}},"palaces":[{"id":"safe","constructor":{"prototype":{"polluted":true}},"stops":[{"name":"A","__proto__":{"event":"inherited"}}]}]}');
  const clean = core.normalizeState(polluted);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(clean.palaces[0], 'constructor'), false);
  assert.equal(clean.settings.volume, 1);
  assert.equal(clean.palaces[0].stops[0].event, '');
  const inherited = Object.create({ settings: { volume: 1.5 }, sessions: 9 });
  assert.equal(core.normalizeState(inherited).sessions, 0);
  Object.defineProperty(inherited, 'palaces', { get() { throw new Error('Do not execute me'); } });
  assert.equal(core.normalizeState(inherited).palaces.length, 1);
});

test('all 14 forms cycle only through their cumulative focus dimensions', () => {
  assert.equal(core.SHAPE_IDS.length, 14);
  core.SHAPE_IDS.forEach((shape, index) => {
    const count = index + 1;
    const visited = new Set(Array.from({ length: count }, (_, cycle) => core.focusIndex(index, 0, cycle)));
    assert.deepEqual([...visited], Array.from({ length: count }, (_, dimension) => dimension), shape);
    assert.equal(core.focusIndex(index, count - 1, 1), 0, shape);
    assert.equal(core.focusIndex(index, -1, 0), count - 1, shape);
    assert.equal(core.focusIndex(index, 0, count * 100 + 1), 1 % count, shape);
  });
  assert.equal(core.focusIndex(NaN, Infinity, null), 0);
  assert.equal(core.focusIndex(500, 0, 14), 0);
  const state = core.createState();
  const before = JSON.stringify(state);
  for (let cycle = 0; cycle < 1000; cycle++) core.focusIndex(13, 0, cycle);
  assert.equal(JSON.stringify(state), before);
});

test('time formatting handles boundaries and invalid values', () => {
  assert.equal(core.formatTime(0), '0:00');
  assert.equal(core.formatTime(59.9), '0:59');
  assert.equal(core.formatTime(60), '1:00');
  assert.equal(core.formatTime(10800), '180:00');
  for (const input of [null, -10, NaN, Infinity, {}]) assert.equal(core.formatTime(input), '0:00');
});

test('browser build exposes the same API without Node or DOM dependencies', () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../self-of-loci/core.js'), 'utf8'), context);
  assert.equal(context.SelfLociCore.STORAGE_KEY, 'self-of-loci-v1');
  assert.equal(context.SelfLociCore.createState().settings.minutes, 15);
  assert.equal(context.SelfLociCore.focusIndex(13, 13, 1), 0);
  assert.equal(typeof context.SelfLociCore.parseBackup, 'function');
});

test('backup restore preserves Unicode even when valid UTF-8 bytes exceed the decoded-character limit', () => {
  const state = core.createState();
  const note = '医'.repeat(3998) + '🌿';
  state.palaces = Array.from({ length: 15 }, (_, i) => {
    const palace = core.createPalace('imagined', '記憶の宮殿 ' + (i + 1));
    palace.stops = Array.from({ length: 12 }, (_, j) => ({
      ...core.createStop('窓 ' + (j + 1)), cue: note, event: note, meaning: note, action: note
    }));
    return palace;
  });
  state.activePalaceId = state.palaces[14].id;
  const serialized = JSON.stringify(state);
  assert.ok(Buffer.byteLength(serialized, 'utf8') > core.LIMITS.storedCharacters);
  assert.ok(serialized.length < core.LIMITS.storedCharacters);
  const restored = core.parseBackup(serialized);
  assert.equal(restored.palaces.length, 15);
  assert.equal(restored.activePalaceId, state.activePalaceId);
  for (const palace of restored.palaces) {
    assert.equal(palace.stops.length, 12);
    for (const stop of palace.stops) {
      for (const field of ['cue', 'event', 'meaning', 'action']) assert.equal(stop[field], note);
    }
  }
});

test('backup restore rejects malformed JSON and unsupported versions before normalization', () => {
  assert.throws(() => core.parseBackup(null), /JSON backup/);
  assert.throws(() => core.parseBackup('{broken'), /valid JSON/);
  for (const value of [null, [], {}, { ...core.createState(), version: 3 }, { ...core.createState(), version: '1' }]) {
    assert.throws(() => core.parseBackup(JSON.stringify(value)), /version/);
  }
});

test('backup restore rejects malformed or missing stops and fields instead of substituting blanks', () => {
  for (const stop of [null, [], 'bad', {}, { ...core.createStop('Here'), event: 7 }]) {
    const state = core.createState();
    state.palaces[0].stops = [stop];
    assert.throws(() => core.parseBackup(JSON.stringify(state)), /stop 1/i);
  }
  for (const field of ['cue', 'event', 'meaning', 'action', 'name']) {
    const state = core.createState();
    delete state.palaces[0].stops[1][field];
    assert.throws(() => core.parseBackup(JSON.stringify(state)), new RegExp('stop 2 ' + field));
  }
  for (const stops of [[], null, [core.createStop('   '), null]]) {
    const state = core.createState();
    state.palaces[0].stops = stops;
    assert.throws(() => core.parseBackup(JSON.stringify(state)), /stop/i);
  }
  const blankName = core.createState();
  blankName.palaces[0].stops[0].name = '   ';
  assert.throws(() => core.parseBackup(JSON.stringify(blankName)), /must not be blank/);
});

test('backup restore rejects oversized content and collection counts without silently truncating', () => {
  assert.throws(() => core.parseBackup(' '.repeat(core.LIMITS.storedCharacters + 1)), /text size/);
  for (const field of ['cue', 'event', 'meaning', 'action', 'name']) {
    const state = core.createState();
    state.palaces[0].stops[0][field] = 'x'.repeat((field === 'name' ? core.LIMITS.name : core.LIMITS.note) + 1);
    assert.throws(() => core.parseBackup(JSON.stringify(state)), /exceeds/);
  }
  const palaceName = core.createState();
  palaceName.palaces[0].name = 'x'.repeat(core.LIMITS.name + 1);
  assert.throws(() => core.parseBackup(JSON.stringify(palaceName)), /Palace 1 name exceeds/);
  for (const palaces of [[], [null], Array.from({ length: 31 }, () => core.createPalace())]) {
    assert.throws(() => core.parseBackup(JSON.stringify({ ...core.createState(), palaces })), /palace/i);
  }
  const tooManyStops = core.createState();
  tooManyStops.palaces[0].stops = Array.from({ length: 13 }, () => core.createStop());
  assert.throws(() => core.parseBackup(JSON.stringify(tooManyStops)), /between 1 and 12 stops/);
});

test('validated backups can still normalize IDs and settings without discarding saved notes', () => {
  const state = core.createState();
  state.palaces[0].stops[0].id = state.palaces[0].id;
  state.palaces[0].stops[0].event = 'Keep this experience.';
  state.settings.volume = 900;
  state.settings.shape = 'unsupported';
  const restored = core.parseBackup(JSON.stringify(state));
  assert.notEqual(restored.palaces[0].stops[0].id, restored.palaces[0].id);
  assert.equal(restored.palaces[0].stops[0].event, 'Keep this experience.');
  assert.equal(restored.settings.volume, 1.5);
  assert.equal(restored.settings.shape, 'square');
});

test('v1 migration restores the original metronome once while preserving every palace field', () => {
  const legacy = core.createState();
  legacy.version = 1;
  legacy.palaces.push(core.createPalace('imagined', 'My remembered garden'));
  legacy.activePalaceId = legacy.palaces[1].id;
  Object.assign(legacy.palaces[1].stops[2], {
    name: '石の窓', cue: 'A blue ribbon', event: 'I spoke honestly.\nThey listened.',
    meaning: 'My uncertainty can coexist with courage.', action: 'Ask one clear question.'
  });
  Object.assign(legacy.settings, {
    mode: 'reflect', shape: 'icosahedron', rhythm: 'natural', inhale: 45, exhale: 62.5,
    bell: false, ambient: false, frequency: 0, volume: 0, minutes: 8, cycleFocus: false
  });
  legacy.sessions = 11;
  legacy.lastPractised = '2026-12-04T03:00:00.000Z';
  const before = JSON.stringify(legacy);
  const storage = memoryStorage(before);
  const result = core.readState(storage);
  assert.equal(result.migrated, true);
  assert.equal(result.state.version, 2);
  assert.equal(storage.value(), before, 'readState never writes even during a migration');
  assert.deepEqual(result.state.palaces, legacy.palaces);
  assert.equal(result.state.activePalaceId, legacy.activePalaceId);
  assert.equal(result.state.sessions, 11);
  assert.equal(result.state.lastPractised, legacy.lastPractised);
  assert.deepEqual(result.state.settings, {
    ...legacy.settings, bell: true, ambient: true, frequency: 10,
    volume: 1, minutes: 15, cycleFocus: true
  });
  assert.equal(core.writeState(storage, result.state).ok, true);
  assert.equal(core.readState(storage).migrated, undefined);
  assert.deepEqual(core.parseBackup(before), result.state, 'v1 backups receive the same data-preserving migration');
  assert.equal(JSON.stringify(legacy), before, 'migration never mutates its input');
});

test('v2 saves and backups retain explicit mute and custom preferences', () => {
  const state = core.createState();
  Object.assign(state.settings, { bell: false, ambient: false, frequency: 0, volume: 0, cycleFocus: false, minutes: 8, inhale: 90, exhale: 120 });
  const serialized = JSON.stringify(state);
  const result = core.readState(memoryStorage(serialized));
  assert.equal(result.migrated, undefined);
  assert.deepEqual(result.state, state);
  assert.deepEqual(core.parseBackup(serialized), state);
  const missing = core.normalizeState({ version: 2, settings: {} });
  assert.equal(missing.settings.bell, true);
  assert.equal(missing.settings.ambient, true);
  assert.equal(missing.settings.cycleFocus, true);
});

test('a first visit inherits valid original metronome timing without overriding saved Self of Loci timing', () => {
  const original = JSON.stringify({ inhaleSeconds: 40, exhaleSeconds: 80 });
  const originalOnly = { getItem(key) { return key === 'form-breath-timing-v1' ? original : null; } };
  const fresh = core.readState(originalOnly);
  assert.equal(fresh.error, undefined);
  assert.equal(fresh.state.settings.inhale, 40);
  assert.equal(fresh.state.settings.exhale, 80);
  assert.equal(fresh.state.settings.bell, true);
  for (const version of [1, 2]) {
    const saved = core.createState(); saved.version = version;
    Object.assign(saved.settings, { inhale: 3, exhale: 7 });
    const result = core.readState({ getItem(key) { return key === core.STORAGE_KEY ? JSON.stringify(saved) : original; } });
    assert.equal(result.state.settings.inhale, 3);
    assert.equal(result.state.settings.exhale, 7);
  }
  for (const invalid of ['broken', JSON.stringify({ inhaleSeconds: 0, exhaleSeconds: 5 }), JSON.stringify({ inhaleSeconds: 4 })]) {
    const result = core.readState({ getItem(key) { return key === core.STORAGE_KEY ? null : invalid; } });
    assert.equal(result.error, undefined);
    assert.equal(result.state.settings.inhale, 5);
    assert.equal(result.state.settings.exhale, 5);
  }
});

test('custom timing has no arbitrary thirty-second ceiling and stays within shared-clock finite bounds', () => {
  const { validBreathTiming } = require('../src/exercises.js');
  const ordinary = core.normalizeState({ version: 2, settings: { inhale: 90.5, exhale: 180 } });
  assert.equal(ordinary.settings.inhale, 90.5);
  assert.equal(ordinary.settings.exhale, 180);
  const bounded = core.normalizeState({ version: 2, settings: { inhale: Number.MAX_VALUE, exhale: Number.MAX_VALUE } });
  assert.equal(bounded.settings.inhale, core.MAX_BREATH_SECONDS);
  assert.equal(bounded.settings.exhale, core.MAX_BREATH_SECONDS);
  assert.equal(validBreathTiming(bounded.settings.inhale, bounded.settings.exhale), true);
});

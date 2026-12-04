'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const Core = require('../self-of-loci/core.js');
const Content = require('../self-of-loci/content.js');
const Learning = require('../self-of-loci/learning.js');
const Voice = require('../self-of-loci/voice.js');
const Crypto = require('../self-of-loci/crypto.js');
const Exercises = require('../src/exercises.js');

function memoryStorage() {
  const map = new Map();
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); }
  };
}

function fakeAudioContext() {
  const oscillators = [];
  const gains = [];
  const makeParam = initial => ({
    value: initial,
    events: [],
    setValueAtTime(v, t) { this.value = v; this.events.push(['set', v, t]); },
    linearRampToValueAtTime(v, t) { this.value = v; this.events.push(['lin', v, t]); },
    exponentialRampToValueAtTime(v, t) { this.value = v; this.events.push(['exp', v, t]); },
    cancelScheduledValues(t) { this.events.push(['cancel', t]); }
  });
  return {
    currentTime: 10,
    sampleRate: 44100,
    state: 'running',
    destination: { id: 'dest' },
    oscillators,
    gains,
    resume() { return Promise.resolve(); },
    close() { return Promise.resolve(); },
    createBuffer(channels, length) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { getChannelData: i => data[i] };
    },
    createConvolver() {
      return { buffer: null, connect() { return this; }, disconnect() {} };
    },
    createBiquadFilter() {
      return { type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), connect() { return this; }, disconnect() {} };
    },
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: makeParam(440),
        startedAt: null,
        stoppedAt: null,
        disconnected: false,
        connect() { return this; },
        start(t) { this.startedAt = t; },
        stop(t) { this.stoppedAt = t; },
        disconnect() { this.disconnected = true; }
      };
      oscillators.push(osc);
      return osc;
    },
    createGain() {
      const g = {
        gain: makeParam(1),
        disconnected: false,
        connect() { return this; },
        disconnect() { this.disconnected = true; }
      };
      gains.push(g);
      return g;
    },
    createStereoPanner() {
      return { pan: makeParam(0), connect() { return this; }, disconnect() {} };
    }
  };
}

test('spaced recall intervals progress gently and reset when reminded', () => {
  const base = '2026-06-01T10:00:00.000Z';
  let meta = Learning.createStopMeta();

  // First unaided recall -> 1 day
  meta = Learning.recordRecallOutcome(meta, 'recalled', base);
  assert.equal(meta.review.streak, 1);
  assert.equal(meta.review.recalled, 1);
  assert.equal(meta.review.intervalDays, 1);
  assert.equal(meta.review.nextDueAt, '2026-06-02T10:00:00.000Z');

  // Second unaided recall -> 3 days
  meta = Learning.recordRecallOutcome(meta, 'recalled', '2026-06-02T10:00:00.000Z');
  assert.equal(meta.review.streak, 2);
  assert.equal(meta.review.intervalDays, 3);

  // Third unaided recall -> 7 days
  meta = Learning.recordRecallOutcome(meta, 'recalled', '2026-06-05T10:00:00.000Z');
  assert.equal(meta.review.streak, 3);
  assert.equal(meta.review.intervalDays, 7);

  // Partial recall keeps momentum gently without jumping ahead
  const partialMeta = Learning.recordRecallOutcome(meta, 'partial', '2026-06-12T10:00:00.000Z');
  assert.equal(partialMeta.review.lastOutcome, 'partial');
  assert.equal(partialMeta.review.intervalDays, 2);

  // Needed reminder resets streak and interval to 1 day
  const resetMeta = Learning.recordRecallOutcome(meta, 'revealed', '2026-06-12T10:00:00.000Z');
  assert.equal(resetMeta.review.streak, 0);
  assert.equal(resetMeta.review.intervalDays, 1);
});

test('due queue orders overdue stops ahead of first-time recalls and skips empty stops', () => {
  const state = Core.createState();
  const palace = state.palaces[0];
  palace.stops[0].cue = 'Front door anchor';
  palace.stops[1].cue = 'Desk anchor';

  const practice = Learning.createPracticeState();
  practice.stops[palace.stops[1].id] = {
    ...Learning.createStopMeta(),
    review: {
      attempts: 1,
      recalled: 1,
      partial: 0,
      revealed: 0,
      streak: 1,
      intervalDays: 1,
      lastOutcome: 'recalled',
      lastReviewedAt: '2026-06-01T10:00:00.000Z',
      nextDueAt: '2026-06-02T10:00:00.000Z'
    }
  };

  const now = '2026-06-06T10:00:00.000Z';
  const due = Learning.getDueStops(state.palaces, practice, now);
  assert.equal(due.length, 2);
  assert.equal(due[0].stopId, palace.stops[1].id);
  assert.match(due[0].due.label, /4 days ago/i);
  assert.equal(due[1].stopId, palace.stops[0].id);
  assert.equal(due[1].due.label, 'Ready for first recall');

  const stats = Learning.getPalaceStats(palace, practice, now);
  assert.equal(stats.encoded, 2);
  assert.equal(stats.dueCount, 2);
  assert.equal(stats.totalStops, palace.stops.length);
});

test('meaning revision history and action outcome log preserve dated entries immutably', () => {
  const initial = Learning.createStopMeta();
  const m1 = Learning.addMeaningRevision(initial, 'First perspective', '2026-06-01T08:00:00.000Z');
  assert.equal(initial.meaningHistory.length, 0);
  assert.equal(m1.meaningHistory.length, 1);
  assert.equal(m1.meaningHistory[0].recordedAt, '2026-06-01T08:00:00.000Z');

  // Deduplicates identical latest text
  const mDup = Learning.addMeaningRevision(m1, 'First perspective', '2026-06-02T08:00:00.000Z');
  assert.equal(mDup.meaningHistory.length, 1);

  const m2 = Learning.addMeaningRevision(m1, 'Updated calmer perspective', '2026-06-03T08:00:00.000Z');
  assert.equal(m2.meaningHistory.length, 2);
  assert.equal(m2.meaningHistory[0].text, 'Updated calmer perspective');

  const a1 = Learning.addActionOutcome(m2, {
    action: 'Take one pause before replying',
    status: 'helped',
    outcome: 'Kept the conversation constructive'
  }, '2026-06-04T09:00:00.000Z');
  assert.equal(a1.actionLog.length, 1);
  assert.equal(a1.actionLog[0].status, 'helped');
  assert.equal(a1.actionLog[0].outcome, 'Kept the conversation constructive');
  assert.equal(a1.actionLog[0].triedAt, '2026-06-04T09:00:00.000Z');
});

test('stage-to-quality pairing resolves within bounds for every mode stage and shape', () => {
  for (const mode of Content.modes) {
    for (const step of mode.steps) {
      const onCircle = Learning.resolvePairedFocus(step.id, 0);
      assert.equal(onCircle.index, 0);
      assert.ok(onCircle.note.length > 0, `expected rationale for stage ${step.id}`);

      const onSquare = Learning.resolvePairedFocus(step.id, 3);
      assert.ok(onSquare.index >= 0 && onSquare.index <= 3);

      const onSphere = Learning.resolvePairedFocus(step.id, 13);
      assert.ok(onSphere.index >= 0 && onSphere.index <= 13);
    }
  }
});

test('prompt pacing divides breath cycle index cleanly', () => {
  assert.equal(Learning.pacedCycleIndex(0, 1), 0);
  assert.equal(Learning.pacedCycleIndex(5, 1), 5);
  assert.equal(Learning.pacedCycleIndex(0, 2), 0);
  assert.equal(Learning.pacedCycleIndex(1, 2), 0);
  assert.equal(Learning.pacedCycleIndex(2, 2), 1);
  assert.equal(Learning.pacedCycleIndex(5, 3), 1);
  assert.equal(Learning.pacedCycleIndex(6, 3), 2);
  assert.equal(Learning.pacedCycleIndex(-3, 2), 0);
});

test('unaided route check tracks reveal, recall, peek, and pass states', () => {
  const stops = [Core.createStop('Door'), Core.createStop('Table')];
  let check = Learning.createRouteCheck(stops);
  assert.equal(check.total, 2);
  assert.equal(check.completed, false);
  assert.equal(Learning.routeCheckPassed(check), false);

  check = Learning.revealRouteStop(check, 0);
  assert.equal(check.revealed[0], true);
  assert.equal(check.revealed[1], false);

  check = Learning.markRouteStop(check, 0, 'recalled');
  check = Learning.markRouteStop(check, 1, 'recalled');
  assert.equal(check.completed, true);
  assert.equal(Learning.routeCheckPassed(check), true);

  let peekedCheck = Learning.markRouteStop(Learning.createRouteCheck(stops), 0, 'recalled');
  peekedCheck = Learning.markRouteStop(peekedCheck, 1, 'peeked');
  assert.equal(peekedCheck.completed, true);
  assert.equal(Learning.routeCheckPassed(peekedCheck), false);
});

test('practice storage round-trips, prunes unknown ids, and resists prototype pollution', () => {
  const storage = memoryStorage();
  const state = Core.createState();
  const palace = state.palaces[0];
  const stop = palace.stops[0];

  const practice = Learning.createPracticeState();
  practice.preferences.presentation = 'focused';
  practice.preferences.cuePace = 2;
  practice.preferences.ambientVolume = 0.65;
  practice.preferences.voice = 'stages';
  practice.preferences.voiceRate = 0.85;
  Learning.ensurePalaceMeta(practice, palace.id).purpose = 'Weekly reflection walk';
  const meta = Learning.ensureStopMeta(practice, stop.id);
  meta.kind = 'procedure';
  meta.eventDate = '2026-05';
  meta.certainty = 'uncertain';
  meta.uncertaintyNote = 'Check exact wording in notes';

  practice.stops['non-existent-stop'] = Learning.createStopMeta();
  const written = Learning.writePractice(storage, practice, state);
  assert.equal(written.ok, true);

  const readBack = Learning.readPractice(storage, state);
  assert.equal(readBack.preferences.presentation, 'focused');
  assert.equal(readBack.preferences.cuePace, 2);
  assert.equal(readBack.preferences.ambientVolume, 0.65);
  assert.equal(readBack.preferences.voice, 'stages');
  assert.equal(readBack.palaces[palace.id].purpose, 'Weekly reflection walk');
  assert.equal(readBack.stops[stop.id].kind, 'procedure');
  assert.equal(readBack.stops[stop.id].certainty, 'uncertain');
  assert.equal(readBack.stops['non-existent-stop'], undefined);

  // Embedded backup round-trip compatible with Core.parseBackup
  const payload = Core.normalizeState(state);
  payload.practice = readBack;
  const json = JSON.stringify(payload);
  const parsedCore = Core.parseBackup(json);
  const parsedPractice = Learning.parsePracticeBackup(json, parsedCore);
  assert.equal(parsedPractice.preferences.presentation, 'focused');
  assert.equal(parsedPractice.palaces[palace.id].purpose, 'Weekly reflection walk');

  // Prototype pollution check
  const malicious = '{"practice":{"__proto__":{"polluted":true},"stops":{"constructor":{"kind":"event"}}}}';
  const safe = Learning.parsePracticeBackup(malicious, state);
  assert.equal(({}).polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(safe.stops, 'constructor'), false);
});

test('VoiceGuide respects mode gating, rate clamping, and unsupported environments', () => {
  const spoken = [];
  let cancels = 0;
  const mockSynth = {
    cancel() { cancels++; },
    speak(u) { spoken.push({ text: u.text, rate: u.rate }); }
  };
  class MockUtterance {
    constructor(text) { this.text = text; this.rate = 1; }
  }

  const guide = new Voice.VoiceGuide({ speechSynthesis: mockSynth, SpeechSynthesisUtterance: MockUtterance });
  assert.equal(guide.isSupported(), true);

  assert.equal(guide.announceStage('Place', 'Notice the room.'), false);
  assert.equal(guide.announceCue('Stay gentle.'), false);
  assert.equal(guide.test(), true);
  assert.equal(spoken.length, 1);

  guide.configure({ mode: 'stages', rate: 0.5 });
  assert.equal(guide.rate, 0.75);
  assert.equal(guide.announceStage('Place', 'Notice the room.'), true);
  assert.equal(guide.announceCue('Breath two.'), false);
  assert.equal(spoken.length, 2);
  assert.equal(spoken[1].rate, 0.75);

  guide.configure({ mode: 'all', rate: 2.0 });
  assert.equal(guide.rate, 1.15);
  assert.equal(guide.announceCue('Breath two.'), true);
  assert.equal(spoken.length, 3);

  guide.stop();
  assert.ok(cancels >= 3);

  const unsupported = new Voice.VoiceGuide({ speechSynthesis: null, SpeechSynthesisUtterance: null });
  assert.equal(unsupported.isSupported(), false);
  assert.equal(unsupported.test(), false);
});

test('Crypto module encrypts and decrypts backups with AES-256-GCM and rejects wrong passphrases', async () => {
  assert.equal(Crypto.isSupported(), true);
  const original = JSON.stringify({ version: 2, palaces: [{ id: 'p1', name: 'Home' }] });

  await assert.rejects(() => Crypto.encryptBackup(original, '12345'), /at least 6/);

  const envelope = await Crypto.encryptBackup(original, 'archival-memory-passphrase');
  assert.equal(Crypto.isEncryptedEnvelope(envelope), true);
  assert.equal(Crypto.isEncryptedEnvelope(original), false);
  assert.equal(Crypto.isEncryptedEnvelope('not json'), false);

  const decrypted = await Crypto.decryptBackup(envelope, 'archival-memory-passphrase');
  assert.equal(decrypted, original);

  await assert.rejects(
    () => Crypto.decryptBackup(envelope, 'wrong-passphrase'),
    /Could not decrypt/
  );
});

test('ExerciseAudio supports independent ambientVolume and fifth transition chime', () => {
  const ctx = fakeAudioContext();
  const scheduled = [];
  const audio = new Exercises.ExerciseAudio({
    audioContextFactory: () => ctx,
    setTimeout: (fn, ms) => { scheduled.push({ fn, ms }); return scheduled.length; },
    clearTimeout: () => {},
    ambientVolume: 0.5
  });
  assert.equal(audio.ambientVolume, 0.5);

  const started = audio.start({ frequency: 10, bellVolume: 0.8, ambientVolume: 0.6 });
  assert.equal(started, true);
  assert.equal(audio.ambientVolume, 0.6);

  audio.setAmbientVolume(1.2);
  assert.equal(audio.ambientVolume, 1.2);
  audio.setAmbientVolume(99);
  assert.equal(audio.ambientVolume, 1.5);

  const beforeCount = ctx.oscillators.length;
  const rang = audio.transition();
  assert.equal(rang, true);
  const firstNote = ctx.oscillators.slice(beforeCount);
  assert.ok(firstNote.some(o => o.frequency.value === 392));

  // Trigger the scheduled +220ms upper fifth bowl strike
  const fifthTimer = scheduled.find(item => item.ms === 220);
  assert.ok(fifthTimer, 'expected 220ms scheduled upper fifth chime');
  const beforeSecond = ctx.oscillators.length;
  fifthTimer.fn();
  const secondNote = ctx.oscillators.slice(beforeSecond);
  assert.ok(secondNote.some(o => o.frequency.value === 587.33));

  audio.stop();
  assert.equal(audio.transition(), false);
});


// ---- Curriculum & New Learning Metadata Tests ----

const Curriculum = require('../self-of-loci/curriculum.js');

test('curriculum defines all 5 mastery stages (A-E), 4 modes, 6 presets, and 8 CBT stops', () => {
  assert.deepEqual(Curriculum.STAGES.map(s => s.id), ['A', 'B', 'C', 'D', 'E']);
  assert.deepEqual(Curriculum.MODES.map(m => m.id), ['build', 'recall', 'reflect', 'observe']);
  assert.equal(Curriculum.PALACE_PRESETS.length, 6);
  assert.equal(Curriculum.CBT_LOCATIONS.length, 8);
  assert.equal(Curriculum.EIGHT_BREATH_PHASES.length, 4);
  assert.equal(Curriculum.STAGE_A_DRILL_OBJECTS.length, 5);
});

test('Stage A builds familiar 5-stop interacting object drill with concealed retrieval cues', () => {
  const stops = ['Front door', 'Shoe rack', 'Armchair', 'Table', 'Window'].map(name => ({ name }));
  const course = Curriculum.getCourse({ mode: 'build', stage: 'A', stops });
  assert.deepEqual(course.map(s => s.id), ['empty-walk', 'bind-objects', 'test-objects']);
  const allCues = course.flatMap(step => step.cues);
  assert.ok(allCues.some(c => /lemon/i.test(c.prompt + ' ' + c.inhale + ' ' + c.exhale)), 'Stage A should include lemon drill');
  assert.ok(allCues.some(c => c.concealStops === true), 'Stage A retrieval test should conceal stop names');
});

test('Stage B runs the exact 8-breath emotional encoding protocol (breaths 1..8 across 4 phases)', () => {
  const stops = ['Front door', 'Shoe rack', 'Armchair', 'Table', 'Window'].map(name => ({ name }));
  const course = Curriculum.getCourse({ mode: 'build', stage: 'B', stops, targetStopName: 'Armchair' });
  const eightStep = course.find(s => s.id === 'encode-8-breaths');
  assert.ok(eightStep, 'Stage B must include the encode-8-breaths step');
  const breaths = eightStep.cues.map(c => c.breathOf8);
  assert.deepEqual(breaths, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(eightStep.cues.map(c => c.phase), [
    'locate', 'locate', 'feel', 'feel', 'bind', 'bind', 'retrieve', 'retrieve'
  ]);
  assert.ok(eightStep.cues.some(c => /Armchair/.test(c.prompt + ' ' + c.inhale + ' ' + c.exhale)));
});

test('Stages C, D, and E generate distinct spatial progression courses including Entrance Hall', () => {
  const stops = ['Front door', 'Window', 'Garden gate', 'Stone bench', 'Fountain'].map(name => ({ name }));
  const cCourse = Curriculum.getCourse({ mode: 'build', stage: 'C', stops });
  const dCourse = Curriculum.getCourse({ mode: 'build', stage: 'D', stops });
  const eCourse = Curriculum.getCourse({ mode: 'build', stage: 'E', stops });

  assert.ok(cCourse.some(s => /boundary|annex|extend/i.test(s.title + ' ' + s.prompt)));
  assert.ok(dCourse.flatMap(s => s.cues).some(c => c.concealStops === true), 'Stage D verifies empty palace forward & backward');
  assert.ok(eCourse.some(s => /entrance hall/i.test(s.title + ' ' + s.prompt)), 'Stage E starts in persistent Entrance Hall');
});

test('CBT Palace Route covers all 8 spatial thought-record landmarks and Vipassana releases imagery', () => {
  const cbtPreset = Curriculum.PALACE_PRESETS.find(p => p.id === 'cbt-palace');
  assert.equal(cbtPreset.stops.length, 8);
  const cbtCourse = Curriculum.getCourse({ mode: 'reflect', stops: cbtPreset.stops });
  const allCbtText = cbtCourse.flatMap(s => [s.title, s.prompt, ...s.cues.map(c => c.prompt)]).join(' ');
  for (const word of ['Entrance', 'Bench', 'Mirror', 'First shelf', 'Second shelf', 'Window', 'Clock', 'Exit']) {
    assert.ok(allCbtText.includes(word), `CBT course should mention ${word}`);
  }

  const vipCourse = Curriculum.getCourse({ mode: 'observe' });
  assert.equal(vipCourse[0].id, 'release-imagery');
  const allVipText = vipCourse.flatMap(s => [s.title, s.prompt, ...s.cues.map(c => c.prompt)]).join(' ');
  assert.ok(/recede|fade|switch out of visualization/i.test(allVipText), 'Vipassana interval should explicitly release imagined palace scenes');
  assert.ok(/actually present/i.test(allVipText), 'Vipassana interval should ask what is actually present now');
});

test('learning state normalizes masteryStage, identityArea, feelingThen, doorSymbol, and stageTag', () => {
  const core = Core.createState();
  const palaceId = core.palaces[0].id;
  const stopId = core.palaces[0].stops[0].id;

  const normalized = Learning.normalizePracticeState({
    preferences: { masteryStage: 'D', presentation: 'minimal' },
    palaces: {
      [palaceId]: { purpose: 'Cliffside observatory', doorSymbol: 'Compass', stageTag: 'D' }
    },
    stops: {
      [stopId]: { identityArea: 'agency', feelingThen: 'Nervous then steady pride' }
    }
  }, core);

  assert.equal(normalized.preferences.masteryStage, 'D');
  assert.equal(normalized.palaces[palaceId].doorSymbol, 'Compass');
  assert.equal(normalized.palaces[palaceId].stageTag, 'D');
  assert.equal(normalized.stops[stopId].identityArea, 'agency');
  assert.equal(normalized.stops[stopId].feelingThen, 'Nervous then steady pride');

  const fallback = Learning.normalizePracticeState({
    preferences: { masteryStage: 'INVALID' },
    palaces: { [palaceId]: { stageTag: 'NOPE' } },
    stops: { [stopId]: { identityArea: 'UNKNOWN' } }
  }, core);
  assert.equal(fallback.preferences.masteryStage, 'A');
  assert.equal(fallback.palaces[palaceId].stageTag, '');
  assert.equal(fallback.stops[stopId].identityArea, '');
});

test('resolveBreathFrame advances 1-to-1 per breath across Stage A parts and handles cuePace', () => {
  const stops = ['Front door', 'Shoe rack', 'Armchair', 'Table', 'Window'].map(name => ({ name }));
  const course = Curriculum.getCourse({ mode: 'build', stage: 'A', stops });
  const flat = Curriculum.flattenCourse(course);
  assert.equal(flat.length, 15, 'Stage A should have 15 exact 1-breath slots (5 + 5 + 5)');

  const b0 = Curriculum.resolveBreathFrame(course, 0, 1);
  assert.equal(b0.done, false);
  assert.equal(b0.stepIndex, 0);
  assert.equal(b0.step.id, 'empty-walk');
  assert.equal(b0.breathNumber, 1);
  assert.equal(b0.totalBreaths, 15);
  assert.match(b0.cue.inhale, /Front door/);

  const b5 = Curriculum.resolveBreathFrame(course, 5, 1);
  assert.equal(b5.done, false);
  assert.equal(b5.stepIndex, 1);
  assert.equal(b5.step.id, 'bind-objects');
  assert.equal(b5.breathNumber, 6);
  assert.match(b5.cue.exhale, /lemon/i);

  const b10 = Curriculum.resolveBreathFrame(course, 10, 1);
  assert.equal(b10.done, false);
  assert.equal(b10.stepIndex, 2);
  assert.equal(b10.step.id, 'test-objects');
  assert.equal(b10.cue.concealStops, true);

  const bDone = Curriculum.resolveBreathFrame(course, 15, 1);
  assert.equal(bDone.done, true);
  assert.equal(bDone.stepIndex, 2);

  // cuePace = 2 holds each cue for 2 full breaths (total 30 breaths)
  const slow0 = Curriculum.resolveBreathFrame(course, 0, 2);
  const slow1 = Curriculum.resolveBreathFrame(course, 1, 2);
  const slow2 = Curriculum.resolveBreathFrame(course, 2, 2);
  assert.equal(slow0.slotIndex, 0);
  assert.equal(slow1.slotIndex, 0);
  assert.equal(slow2.slotIndex, 1);
  assert.equal(slow0.totalBreaths, 30);
});

test('nextStageInPath follows the exact mastery and processing order A -> E -> recall -> reflect -> observe', () => {
  assert.deepEqual(Curriculum.nextStageInPath('build', 'A'), { mode: 'build', stage: 'B' });
  assert.deepEqual(Curriculum.nextStageInPath('build', 'B'), { mode: 'build', stage: 'C' });
  assert.deepEqual(Curriculum.nextStageInPath('build', 'C'), { mode: 'build', stage: 'D' });
  assert.deepEqual(Curriculum.nextStageInPath('build', 'D'), { mode: 'build', stage: 'E' });
  assert.deepEqual(Curriculum.nextStageInPath('build', 'E'), { mode: 'recall', stage: 'E' });
  assert.deepEqual(Curriculum.nextStageInPath('recall', 'E'), { mode: 'reflect', stage: 'E' });
  assert.deepEqual(Curriculum.nextStageInPath('reflect', 'E'), { mode: 'observe', stage: 'E' });
  assert.equal(Curriculum.nextStageInPath('observe', 'E'), null);
});

test('every inhale and exhale cue across all modes and stages is simple and short enough for a child to read at a glance', () => {
  const stops = ['Front door', 'Shoe rack', 'Armchair', 'Table', 'Window'].map(name => ({ name }));
  const configs = [
    { mode: 'build', stage: 'A' },
    { mode: 'build', stage: 'B' },
    { mode: 'build', stage: 'C' },
    { mode: 'build', stage: 'D' },
    { mode: 'build', stage: 'E' },
    { mode: 'recall', stage: 'A' },
    { mode: 'reflect', stage: 'A' },
    { mode: 'observe', stage: 'A' }
  ];

  for (const cfg of configs) {
    const course = Curriculum.getCourse({ ...cfg, stops, targetStopName: 'Armchair' });
    const slots = Curriculum.flattenCourse(course);
    assert.ok(slots.length > 0, `expected slots for ${cfg.mode}/${cfg.stage}`);
    for (const { cue } of slots) {
      for (const side of ['inhale', 'exhale']) {
        const text = String(cue[side] || '').trim();
        assert.ok(text.length > 0, `missing ${side} text in ${cfg.mode}/${cfg.stage}`);
        const words = text.split(/\s+/).length;
        assert.ok(words <= 10, `cue too wordy (${words} words) in ${cfg.mode}/${cfg.stage}: "${text}"`);
        assert.ok(text.length <= 60, `cue too long (${text.length} chars) in ${cfg.mode}/${cfg.stage}: "${text}"`);
      }
    }
  }
});


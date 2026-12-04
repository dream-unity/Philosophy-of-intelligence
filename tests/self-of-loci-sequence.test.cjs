'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createPlan, Sequence } = require('../self-of-loci/sequence.js');
const { ExerciseClock } = require('../src/exercises.js');

const step = (id, breaths, cueCount = 3) => ({
  id, title: id, breaths,
  cues: Array.from({ length: cueCount }, (_, index) => ({
    title: id + ' ' + index, prompt: 'Prompt ' + index,
    inhale: 'In ' + index, exhale: 'Out ' + index, own: 'Own ' + index
  }))
});
const course = { steps: [step('arrive', 1), step('place', 2), step('recall', 3)] };

test('weighted plans reserve every stage and distribute the rest by largest remainder', () => {
  const plan = createPlan(course, 12.8);
  assert.equal(plan.totalCycles, 12);
  assert.deepEqual(plan.steps.map(entry => entry.cycles), [3, 4, 5]);
  assert.deepEqual(plan.steps.map(entry => [entry.start, entry.end]), [[0, 3], [3, 7], [7, 12]]);
  assert.deepEqual(createPlan(course, 1).steps.map(entry => entry.cycles), [1, 1, 1]);
  assert.deepEqual(createPlan([step('a', 1), step('b', 1), step('c', 1)], 5).steps.map(entry => entry.cycles), [2, 2, 1]);
  for (const invalid of [NaN, Infinity, -1]) assert.equal(createPlan(course, invalid).totalCycles, 3);
  assert.throws(() => createPlan([], 10), /valid step/);
});

test('one shared clock drives every complete-cycle boundary and keeps inhale/exhale on the same cue', () => {
  let now = 0;
  const guide = new Sequence(course, 12);
  let frame;
  const clock = new ExerciseClock({ exercise: 'body', duration: 120, inhaleSeconds: 5, exhaleSeconds: 5, now: () => now, onTick: s => { frame = guide.update(s.breathCycleIndex); } });
  clock.start();
  assert.equal(frame.stepIndex, 0); assert.equal(frame.cueIndex, 0);
  now = 5000; clock.tick();
  assert.equal(frame.cueIndex, 0, 'the exhale keeps the same instructional cue');
  now = 9999; clock.tick(); assert.equal(frame.position, 0);
  now = 10000; clock.tick(); assert.equal(frame.cueIndex, 1);
  now = 20000; clock.tick(); assert.equal(frame.cueIndex, 2);
  now = 30000; clock.tick(); assert.equal(frame.stepIndex, 1); assert.equal(frame.stepCycle, 0);
  now = 120000; clock.tick(); assert.equal(frame.done, true); assert.equal(frame.position, 12);
});

test('long stages change their micro-prompt every breath and loop through the stage cues', () => {
  const guide = new Sequence([step('practice', 1, 3)], 8);
  const indices = Array.from({ length: 8 }, (_, cycle) => guide.update(cycle).cueIndex);
  assert.deepEqual(indices, [0, 1, 2, 0, 1, 2, 0, 1]);
});

test('short stages sample across their cue sequence and every stage remains reachable', () => {
  const guide = new Sequence([step('first', 1, 6), step('second', 1, 6)], 4);
  const observed = Array.from({ length: 4 }, (_, cycle) => {
    const frame = guide.update(cycle); return [frame.stepIndex, frame.cueIndex];
  });
  assert.deepEqual(observed, [[0, 0], [0, 3], [1, 0], [1, 3]]);
  assert.equal(guide.update(4).done, true);
});

test('repeated clock indices preserve paused progress and late ticks catch up without overshooting', () => {
  const guide = new Sequence(course, 12);
  guide.update(2);
  const paused = guide.frame();
  for (let i = 0; i < 100; i++) assert.deepEqual(guide.update(2), paused);
  assert.equal(guide.update(8).position, 8);
  assert.equal(guide.frame().stepIndex, 2);
  assert.equal(guide.update(9000).position, 12);
  assert.equal(guide.frame().done, true);
  assert.equal(guide.update(9001).position, 12);
});

test('holding consumes clock observations without moving or replaying held cycles on release', () => {
  const guide = new Sequence(course, 12);
  guide.update(2);
  assert.equal(guide.hold(true).held, true);
  assert.equal(guide.update(20).position, 2);
  assert.equal(guide.hold(false).held, false);
  assert.equal(guide.update(20).position, 2);
  assert.equal(guide.update(21).position, 3);
  assert.equal(guide.frame().stepIndex, 1);
});

test('manual jumps override the guide without resetting the clock-cycle anchor', () => {
  const guide = new Sequence(course, 12);
  guide.update(1);
  assert.equal(guide.jump(2).position, 7);
  assert.equal(guide.frame().cueIndex, 0);
  assert.equal(guide.update(1).position, 7);
  assert.equal(guide.update(2).position, 8);
  assert.equal(guide.jump(0).position, 0);
  assert.equal(guide.update(3).position, 1);
});

test('negative/reset clock indices rebase without rewinding; explicit rebase changes no guide state', () => {
  const guide = new Sequence(course, 12);
  guide.update(5);
  assert.equal(guide.update(0).position, 5);
  assert.equal(guide.update(1).position, 6);
  assert.equal(guide.update(-1).position, 6);
  assert.equal(guide.update(1).position, 7);
  const before = guide.frame();
  assert.deepEqual(guide.rebase(100), before);
  assert.equal(guide.update(101).position, 8);
});

test('retiming preserves the current stage and cue, then follows its remaining cue order', () => {
  const guide = new Sequence([step('first', 1, 4), step('second', 1, 4), step('last', 1, 4)], 24);
  guide.update(10);
  const before = guide.frame();
  assert.equal(before.stepIndex, 1); assert.equal(before.cueIndex, 2);
  const changed = guide.retime(12);
  assert.equal(changed.stepIndex, 1);
  assert.equal(changed.cueIndex, 2);
  assert.equal(changed.stepCycle, 0);
  assert.equal(changed.totalCycles - changed.position, 12);
  const heldAnchor = guide.update(10);
  assert.equal(heldAnchor.cueIndex, 2); assert.equal(heldAnchor.stepCycle, 0);
  assert.equal(guide.update(11).cueIndex, 3);
  assert.equal(guide.update(12).cueIndex, 2);
  guide.rebase(0);
  const rebased = guide.frame();
  assert.deepEqual(guide.update(0), rebased);
  assert.equal(guide.update(1).cueIndex, 3);
  assert.equal(guide.jump(1).cueIndex, 0, 'a deliberate jump can restart the full stage');
});

test('retiming while held preserves the hold and guarantees at least one cycle per remaining stage', () => {
  const guide = new Sequence(course, 12);
  guide.update(4); guide.hold(true);
  const cue = guide.frame().cue;
  const changed = guide.retime(0);
  assert.equal(changed.cue, cue);
  assert.equal(changed.held, true);
  assert.equal(changed.totalCycles - changed.position, 2);
  assert.equal(guide.update(99).position, changed.position);
});

test('all four practice courses allocate the full interval and visit every stage without changing content', () => {
  const content = require('../self-of-loci/content.js');
  assert.equal(content.modes.length, 4);
  for (const mode of content.modes) {
    const original = JSON.stringify(mode);
    const plan = createPlan(mode, 90);
    assert.equal(plan.totalCycles, 90, mode.id);
    assert.equal(plan.steps.reduce((sum, entry) => sum + entry.cycles, 0), 90);
    const guide = new Sequence(mode, 90), seen = new Set();
    for (let cycle = 0; cycle < 90; cycle++) {
      const frame = guide.update(cycle);
      seen.add(frame.stepIndex);
      assert.ok(frame.cue && typeof frame.cue.prompt === 'string', mode.id);
    }
    assert.equal(seen.size, mode.steps.length, mode.id);
    assert.equal(guide.update(90).done, true);
    assert.equal(JSON.stringify(mode), original, 'sequencing must never write content or notes');
  }
});

test('browser script exposes a standalone sequence model', () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../self-of-loci/sequence.js'), 'utf8'), context);
  assert.equal(typeof context.SelfLociSequence.createPlan, 'function');
  assert.equal(typeof context.SelfLociSequence.Sequence, 'function');
});

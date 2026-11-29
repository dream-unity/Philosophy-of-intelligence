'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { checkClinicalExamples } = require('./helpers/trauma-clinical-examples.cjs');

test('transfer cases change the decisive clinical relationship, including its boundary cases', async () => {
  // These expected results are calculated from what the learner is told.
  // Each second observation reverses the inference or tests its limiting case.
  const comparisons = [
    [4, [83, 91, 91], 1, [95, 91, 91], 0],   // Warm agreement only explains an originally low finger reading.
    [13, [1, 3, 'yes'], 1, [1, 3, 'no'], 0], // Expansion only entails review inside the skull.
    [24, [8, 12, 18], 1, [4, 12, 18], 0],     // Intracranial pressure rises six in both cases.
    [35, [4, 3, 2], 3, [2, 3, 1], 0],         // Compare to the untreated forecast, including deterioration.
    [50, [50, 6, 2], 1, [20, 6, 2], -0.8],    // Half of six minus two, then one fifth of six minus two.
    [56, [9, 4, 3], 1, [9, 4, 2], 0],         // A weaker sample carries more drug only when the outflow rises enough.
    [63, [5, 4, 7], 1, [5, 4, 1], 0],         // The planned and actual start agree across rows. The patient's belief changes.
    [75, [4, 6, 2], 1, [4, 6, 3], 0],         // Simultaneous cannot be earlier. A longer lag permits an earlier bleed.
  ];
  const examples = comparisons.flatMap(([type, readings, answer, rival, other]) => [
    [type, 1, readings, answer], [type, 1, rival, other],
  ]);
  await checkClinicalExamples(examples);
});

test('identical clinical margins tie exactly before the generator chooses a unique patient', async () => {
  const { clinicalForm } = await import('../trauma-medicine/clinical-forms.js');
  const airway = clinicalForm(21, 1);
  assert.equal(airway.score(10, 4, 8), airway.score(8, 5, 6));
  const scan = clinicalForm(50, 1);
  assert.equal(scan.score(80, 4, 3), scan.score(20, 6, 1));
});

test('every memory decision is explicit except while the first N cases are being encoded', async () => {
  const { canSubmitNBack } = await import('../trauma-medicine/trauma-session.js');
  const trial = isEncoding => ({truth:{isEncoding}});
  const choices = {verdict:0, samePhase:false, sameTarget:true, sameDomain:false};
  assert.ok(canSubmitNBack(trial(false), choices));
  for (const missing of Object.keys(choices)) {
    assert.equal(canSubmitNBack(trial(false), {...choices, [missing]:null}), false);
  }
  for (const verdict of [0, 1, 2, 'clash']) assert.ok(canSubmitNBack(trial(true), {verdict}));
  for (const invalid of [null, undefined, 3, -1]) assert.equal(canSubmitNBack(trial(true), {verdict:invalid}), false);
});

test('ward clocks expire independently and reveal the result only on a call or final timeout', async () => {
  const { TraumaWardScene } = await import('../trauma-medicine/ward-scene.js');
  let timeouts = 0;
  const scene = Object.assign(Object.create(TraumaWardScene.prototype), {
    bays: ['nadia', 'caleb', 'gideon'].map((id, i) => ({
      patient:{id}, remainingSec:i + 1, windowSec:5, state:'active', progress:0, ecgPhase:0, flashTimer:0,
    })),
    elapsedTime:0, paceMultiplier:1, mode:'playing', hitstop:0, particles:[], rings:[], popups:[],
    onTimeout:() => { timeouts++; },
  });
  scene.step(1);
  assert.equal(timeouts, 0);
  assert.ok(scene.deadlinePassed('nadia'));
  assert.equal(scene.deadlinePassed('caleb'), false);
  scene.bays[1].state = 'saved';
  scene.step(1);
  assert.equal(timeouts, 0);
  scene.step(1);
  assert.equal(timeouts, 1);
  scene.step(1);
  assert.equal(timeouts, 1, 'the idle ward closes exactly once');
});

test('a late N-back choice is scored against the original patient or clash deadline', async () => {
  const { missedNBackDeadline } = await import('../trauma-medicine/trauma-session.js');
  const patients = [0, 20, 10].map((remSec, index) => ({ index, remSec }));
  assert.ok(missedNBackDeadline({patients, verdict:0, isClash:false}));
  assert.equal(missedNBackDeadline({patients, verdict:1, isClash:false}), false);
  assert.ok(missedNBackDeadline({patients, verdict:'clash', isClash:true}));
  patients[0].remSec = 1;
  assert.equal(missedNBackDeadline({patients, verdict:'clash', isClash:true}), false);
});

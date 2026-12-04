'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const content = require('../self-of-loci/content.js');
const { BODY_STEPS } = require('../src/exercises.js');
const { SHAPE_IDS } = require('../self-of-loci/core.js');

const contracts = {
  build: {
    ids: ['arrive', 'place', 'route', 'moment', 'encode', 'recall', 'carry'],
    weights: [3, 5, 9, 8, 10, 7, 6], total: 48
  },
  recall: {
    ids: ['arrive', 'tour', 'context', 'use'],
    weights: [3, 12, 9, 6], total: 30
  },
  observe: {
    ids: ['arrive', 'notice', 'allow', 'respond'],
    weights: [3, 6, 12, 3], total: 24
  },
  reflect: {
    ids: ['situation', 'feelings', 'thought', 'support', 'limits', 'balanced', 'action'],
    weights: [4, 4, 4, 6, 6, 6, 6], total: 36
  }
};

const namedStops = count => Array.from({ length: count }, (_, index) => ({
  name: 'Distinct landmark ' + (index + 1),
  event: 'A remembered event ' + (index + 1)
}));
const cueFields = ['title', 'prompt', 'inhale', 'exhale', 'own'];
const stepFields = ['id', 'title', 'prompt', 'detail', 'inhale', 'exhale', 'own'];

function assertTextFields(item, keys, context) {
  for (const key of keys) {
    assert.equal(typeof item[key], 'string', context + ' needs a string ' + key);
    assert.ok(item[key].trim(), context + ' needs nonempty ' + key);
  }
}

test('course catalog retains the four modes, three routes and all original Signal dimensions', () => {
  assert.equal(typeof content.getCourse, 'function');
  assert.deepEqual(content.modes.map(mode => mode.id), Object.keys(contracts));
  assert.deepEqual(content.routes.map(route => route.id), ['familiar', 'extend', 'imagined']);
  assert.deepEqual(content.shapes.map(shape => shape.id), [...SHAPE_IDS]);
  assert.deepEqual(content.shapes.map(shape => shape.dimension), BODY_STEPS.map(step => step.label));
  for (const route of content.routes) assertTextFields(route, ['id', 'label', 'description', 'placePrompt', 'routePrompt'], route.id);
  for (const shape of content.shapes) assertTextFields(shape, ['id', 'name', 'dimension', 'practice', 'pairing', 'example'], shape.id);
});

for (const [modeId, contract] of Object.entries(contracts)) {
  test(modeId + ' retains its exact stages and three-stop breath weights', () => {
    const course = content.getCourse(modeId, 'familiar', namedStops(3));
    assert.deepEqual(course.map(step => step.id), contract.ids);
    assert.deepEqual(course.map(step => step.breaths), contract.weights);
    assert.equal(course.reduce((total, step) => total + step.breaths, 0), contract.total);
    assert.deepEqual(course.map(step => step.id), content.modes.find(mode => mode.id === modeId).steps.map(step => step.id));
  });
}

test('every supported course has complete instructions, changing cues and valid stop addresses', () => {
  for (const modeId of Object.keys(contracts)) {
    for (const route of content.routes) {
      for (const count of [1, 3, 12]) {
        const course = content.getCourse(modeId, route.id, namedStops(count));
        assert.equal(course.length, contracts[modeId].ids.length);
        for (const step of course) {
          const context = modeId + '/' + route.id + '/' + count + '/' + step.id;
          assertTextFields(step, stepFields, context);
          assert.ok(Number.isInteger(step.breaths) && step.breaths > 0, context + ' has a positive integer weight');
          assert.ok(Array.isArray(step.cues) && step.cues.length >= 2, context + ' has changing instructions');
          assert.ok(new Set(step.cues.map(cue => cue.prompt)).size >= 2, context + ' does not repeat only one prompt');
          for (const cue of step.cues) {
            assertTextFields(cue, cueFields, context);
            if ('stop' in cue) {
              assert.ok(cue.stop === 'target' || (Number.isInteger(cue.stop) && cue.stop >= 0 && cue.stop < count), context + ' addresses an existing stop or the captured target');
            }
          }
        }
      }
    }
  }
});

test('build visits only the first three actual stops, including their names, without changing the input', () => {
  const stops = namedStops(5);
  const before = JSON.stringify(stops);
  stops.forEach(Object.freeze);
  Object.freeze(stops);
  const course = content.getCourse('build', 'familiar', stops);
  const route = course.find(step => step.id === 'route');
  assert.deepEqual([...new Set(route.cues.map(cue => cue.stop))], [0, 1, 2]);
  for (let index = 0; index < 3; index++) {
    assert.ok(route.cues.some(cue => cue.stop === index && cue.prompt.includes(stops[index].name)));
  }
  const courseText = JSON.stringify(course);
  assert.ok(!courseText.includes(stops[3].name));
  assert.ok(!courseText.includes(stops[4].name));
  assert.equal(JSON.stringify(stops), before);
});

test('build encoding and final retrieval return to the captured target rather than the final tour stop', () => {
  const course = content.getCourse('build', 'imagined', namedStops(5));
  const moment = course.find(step => step.id === 'moment');
  const encode = course.find(step => step.id === 'encode');
  const recall = course.find(step => step.id === 'recall');
  assert.ok(moment.cues.every(cue => cue.stop === 'target'));
  assert.ok(encode.cues.every(cue => cue.stop === 'target'));
  assert.equal(recall.cues.at(-1).stop, 'target');
  assert.ok(recall.cues.some(cue => cue.stop === 2), 'the retrieval route still visits the third location');
  assert.equal(course.at(-1).cues[0].stop, 'target');
});

test('recall tours every actual stop in order and budgets four breaths per location', () => {
  for (const count of [1, 3, 5, 12]) {
    const stops = namedStops(count);
    const course = content.getCourse('recall', 'extend', stops);
    const tour = course.find(step => step.id === 'tour');
    assert.deepEqual([...new Set(tour.cues.map(cue => cue.stop))], Array.from({ length: count }, (_, index) => index));
    assert.equal(tour.breaths, count * 4);
    assert.equal(course.reduce((total, step) => total + step.breaths, 0), 18 + count * 4);
    for (let index = 0; index < count; index++) {
      assert.ok(tour.cues.some(cue => cue.stop === index && cue.prompt.includes(stops[index].name)));
    }
  }
});

test('observation and reflection do not redirect the selected palace stop', () => {
  for (const modeId of ['observe', 'reflect']) {
    for (const step of content.getCourse(modeId, 'familiar', namedStops(3))) {
      assert.ok(step.cues.every(cue => !Object.hasOwn(cue, 'stop')));
    }
  }
});

test('place construction changes for familiar, extended and imagined routes without changing the stage contract', () => {
  const variants = content.routes.map(route => {
    const course = content.getCourse('build', route.id, namedStops(3));
    const place = course.find(step => step.id === 'place');
    assert.equal(place.detail, route.placePrompt);
    assert.equal(place.cues.length, 5);
    assert.deepEqual(course.map(step => step.id), contracts.build.ids);
    assert.deepEqual(course.map(step => step.breaths), contracts.build.weights);
    return JSON.stringify(place.cues);
  });
  assert.equal(new Set(variants).size, 3);
});

test('each returned course, stage and cue can change without mutating another call or the source catalog', () => {
  const sourceBefore = JSON.stringify(content.modes);
  const first = content.getCourse('build', 'familiar', namedStops(3));
  const second = content.getCourse('build', 'familiar', namedStops(3));
  const expected = JSON.stringify(second);
  assert.notEqual(first, second);
  assert.notEqual(first[0], second[0]);
  assert.notEqual(first[0].cues, second[0].cues);
  assert.notEqual(first[0].cues[0], second[0].cues[0]);
  first[0].title = 'Changed stage';
  first[0].cues[0].prompt = 'Changed prompt';
  first[0].cues.push({ title: 'Extra cue' });
  first.pop();
  assert.equal(JSON.stringify(second), expected);
  assert.equal(JSON.stringify(content.getCourse('build', 'familiar', namedStops(3))), expected);
  assert.equal(JSON.stringify(content.modes), sourceBefore);
});

test('missing selections and unnamed stops still produce complete, usable instructions', () => {
  const fallback = content.getCourse();
  assert.deepEqual(fallback.map(step => step.id), contracts.build.ids);
  assert.deepEqual(fallback, content.getCourse('unknown-mode', 'unknown-route', []));
  const unnamed = content.getCourse('recall', 'imagined', [{ name: null }, null, { name: ' \t ' }]);
  const tour = unnamed.find(step => step.id === 'tour');
  for (let index = 0; index < 3; index++) {
    assert.ok(tour.cues.some(cue => cue.stop === index && cue.prompt.includes('Stop ' + (index + 1))));
  }
  for (const course of [fallback, unnamed]) {
    for (const step of course) for (const cue of step.cues) assertTextFields(cue, cueFields, step.id);
  }
});

test('custom stop names remain literal text and do not expose note contents in course instructions', () => {
  const name = '<Table & "Window">';
  const stop = { name: name + '\n', event: 'Private event is not a retrieval prompt', cue: 'Private answer remains concealed' };
  const course = content.getCourse('recall', 'familiar', [stop]);
  const serialized = JSON.stringify(course);
  assert.ok(course.find(step => step.id === 'tour').cues[0].prompt.includes(name));
  assert.ok(!serialized.includes(stop.event));
  assert.ok(!serialized.includes(stop.cue));
  assert.equal(stop.name, name + '\n', 'course creation does not rewrite the supplied location');
});

test('repeatable cues do not announce a finished session before the completion handler runs', () => {
  const prematureClosure = /\b(?:guide|practice|exercise)\s+(?:finishes|is finished|is complete|has finished)\b|\bcome to a close\b/i;
  for (const modeId of Object.keys(contracts)) {
    for (const step of content.getCourse(modeId, 'familiar', namedStops(3))) {
      for (const cue of step.cues) {
        for (const key of cueFields) assert.doesNotMatch(cue[key], prematureClosure, modeId + '/' + step.id + '/' + key);
      }
    }
  }
  assert.ok(!content.guidance.some(text => /use Next when/i.test(text)));
});

test('the browser global exposes the same automatic-course interface as CommonJS', () => {
  const sandbox = {};
  const source = fs.readFileSync(path.join(__dirname, '../self-of-loci/content.js'), 'utf8');
  vm.runInNewContext(source, sandbox, { filename: 'content.js' });
  assert.equal(typeof sandbox.SelfLociContent.getCourse, 'function');
  for (const modeId of Object.keys(contracts)) {
    assert.equal(
      JSON.stringify(sandbox.SelfLociContent.getCourse(modeId, 'familiar', namedStops(3))),
      JSON.stringify(content.getCourse(modeId, 'familiar', namedStops(3)))
    );
  }
});

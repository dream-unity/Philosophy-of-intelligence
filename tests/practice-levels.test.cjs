'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { STAGES } = require('../src/shape-practice.js');
const { BODY_STEPS } = require('../src/exercises.js');
const { guide } = require('../src/practice-levels.js');

const levels = ['beginner', 'intermediate', 'advanced'];
const routes = [
  {exercise: 'body'},
  {exercise: 'heart'},
  {exercise: 'frequency', frequencyModule: 'integrated'},
  {exercise: 'frequency', frequencyModule: 'transmutation'},
  ...[0, 1, 2].map(lociStep => ({exercise: 'unitive', lociStep})),
  {exercise: 'open'}
];

test('every non-Wave module has a full, independent Circle to Sphere sequence at every level', () => {
  assert.equal(STAGES.length, 14);
  for (const route of routes) {
    const rows = levels.map(level => STAGES.map(stage => guide({...route, stage, level})));
    for (const lessons of rows) {
      assert.equal(new Set(lessons.map(lesson => lesson.summary)).size, 14);
      assert.equal(new Set(lessons.map(lesson => lesson.example)).size, 14);
      for (const lesson of lessons) {
        for (const key of ['title', 'summary', 'inhale', 'exhale', 'natural', 'example']) {
          assert.ok(lesson[key].trim(), key);
          assert.doesNotMatch(lesson[key], /undefined|null/);
        }
        for (const phase of ['inhale','exhale','natural']) assert.ok(lesson[phase].length <= 130, lesson[phase]);
        assert.notEqual(lesson.inhale, lesson.exhale);
      }
    }
    for (const [index] of STAGES.entries()) {
      for (const key of ['summary', 'example', 'inhale', 'exhale', 'natural']) {
        assert.equal(new Set(rows.map(row => row[index][key])).size, 3, key);
      }
      assert.doesNotMatch(rows[0][index].example, /[→≈↑↓=]/);
      assert.match(rows[1][index].exhale, /\?/);
      assert.match(rows[2][index].exhale, /symbol/);
    }
  }
  assert.equal(guide({exercise: 'stream', level: 'advanced', stage: STAGES[0]}), null);
});

test('Signal follows the selected vector, including the return to awareness on Sphere', () => {
  assert.equal(BODY_STEPS.length, STAGES.length);
  for (const level of levels) {
    const practice = {exercise: 'body', level};
    for (const [signalFocus, stage] of STAGES.entries()) {
      assert.deepEqual(guide({...practice, stage: STAGES.at(-1), signalFocus}), guide({...practice, stage}));
    }
  }
});

test('Frequency examples stay with felt experience, Synchronised remains optional and palace steps stay distinct', () => {
  for (const stage of STAGES) for (const level of levels) {
    const lessons = routes.map(route => guide({...route, stage, level}));
    assert.equal(new Set(lessons.map(lesson => lesson.example)).size, routes.length);
    for (const lesson of lessons.slice(1,4)) {
      assert.doesNotMatch(JSON.stringify(lesson), /\b(someone|friends?|loved one|playground|party|crowd|new student|celebration)\b|let a scene come to mind/i);
    }
    assert.match(lessons.at(-1).summary, /Optional/);
    assert.match(lessons.at(-1).natural, /Optional/);
  }
});

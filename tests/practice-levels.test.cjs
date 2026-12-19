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

test('every shape and method offers two situations with three independent worked readings', () => {
  const cases = lessonData();
  const {teaching} = require('../src/practice-levels.js');
  const situations=new Set(), responses=new Set();
  for (const [index,options] of [...routes,{exercise:'stream'}].entries()) {
    const track=['body','heart','frequency','transmutation','encode','connect','combined','open','stream'][index];
    const guides=levels.map(level=>teaching({...options,level}));
    assert.equal(new Set(guides.map(g=>g.operation)).size,3);
    assert.deepEqual(Object.keys(cases[track]),STAGES.map(s=>s.id));
    for(const stage of STAGES) {
      const row=cases[track][stage.id];
      assert.ok(row.focus && row.setup);
      assert.equal(row.transfer.length,4);
      situations.add(row.setup);
      situations.add(row.transfer[0]);
      if(['heart','frequency','transmutation'].includes(track))
        assert.doesNotMatch(JSON.stringify(row),/\b(someone|friends?|loved one|playground|party|crowd|new student|celebration)\b|let a scene come to mind/i);
      for(const [i,level] of levels.entries()) {
        assert.equal(guides[i].track,track);
        assert.equal(row[level].length,3);
        for(const text of [...row[level], ...row.transfer, ...guides[i].method, guides[i].operation]) {
          assert.ok(text && text.trim().length>5);
          assert.doesNotMatch(text,/undefined|NaN|\[object Object\]/);
        }
        responses.add(row[level][1]);
        responses.add(row.transfer[i+1]);
      }
      assert.doesNotMatch(row.beginner[1],/[↑↓→=]/);
    }
  }
  assert.equal(situations.size,9*14*2);
  assert.equal(responses.size,9*14*2*3);
});


function lessonData() {
  return Object.fromEntries(['body','heart','frequency','transmutation','encode','connect','combined','open','stream']
    .map(id=>[id,require('../src/lessons/'+id+'.js')]));
}

test('each of 126 lessons teaches five independent cases and three complete responses per case',()=>{
  const {teaching}=require('../src/practice-levels.js');
  const data=lessonData(), allScenes=new Set(), answers=new Set(), skills=new Set(), tests=new Set();
  for(const options of [...routes,{exercise:'stream'}]) {
    const guides=levels.map(level=>teaching({...options,level}));
    const {track}=guides[0];
    for(const guide of guides) {
      skills.add(guide.skill);
      tests.add(guide.test);
      assert.ok(guide.repair.length>32);
    }
    for(const stage of STAGES) {
      const row=data[track][stage.id];
      assert.equal(row.walk.length,5);
      assert.equal(row.diagnose.length,6);
      assert.equal(row.apply.length,5);
      assert.ok(row.skill.length>25);
      for(const text of Object.values(row).flat(2)){
        assert.equal(typeof text,'string');
        assert.ok(text.trim().length>0);
        assert.doesNotMatch(text,/undefined|\bNaN\b|\b(beginner|intermediate|advanced)\b/i);
      }
      for(const scene of [row.setup,row.walk[1],row.diagnose[1],row.transfer[0],row.apply[1]])allScenes.add(scene);
      for(const [i,tier] of levels.entries()){
        assert.equal(row.walk[2+i].length,3);
        for(const text of [row[tier][1],row.walk[2+i][2],row.diagnose[i+3],row.transfer[i+1],row.apply[i+2]])answers.add(text);
      }
    }
  }
  assert.equal(skills.size,27);
  assert.equal(tests.size,27);
  assert.equal(allScenes.size,630);
  assert.equal(answers.size,1890);
});

test('a five-quality personal order preserves the same blend through the Octagon return',()=>{
  const context={window:{}};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../src/agency-practice.js'),'utf8'),context);
  const agency=context.window.AgencyPractice;
  const order=agency.frame({stageId:'octagon'}).ids;
  const frame=agency.frame({order,stageId:'octagon',breath:4,phase:'exhale'});
  assert.match(frame.cue,/same five/);
  assert.deepEqual(agency.frame({order,stageId:'octagon',breath:5}).ids,order);
  assert.match(agency.frame({stageId:'octagon',breath:4,phase:'exhale'}).cue,/fresh blend/);
});

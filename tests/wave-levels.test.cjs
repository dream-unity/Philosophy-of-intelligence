'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { STAGES } = require('../src/shape-practice.js');
const { ExerciseClock } = require('../src/exercises.js');

const context = vm.createContext({ FormGeometry: require('../src/geometry.js') });
vm.runInContext('window = globalThis', context);
for (const filename of ['wave-examples.js','wave-models.js','wave-practice.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', filename), 'utf8'), context, {filename});
}
const { returnCue, workedReturn, guide } = context.FormWavePractice;
const levels = ['beginner', 'intermediate', 'advanced'];

test('Each Wave level starts immediately but never retrieves before its exact lag', () => {
  const first = new Set(), compare = new Set();
  for (const level of levels) {
    for (let n = 1; n <= 10; n++) {
      for (let t = 1; t <= n + 30; t++) {
        const state = { status:'running', breathCycleIndex:t-1, breathPhase:'inhale' };
        const inhale = returnCue(level, n, state, 'paced');
        assert.match(inhale, new RegExp('^Breath '+t+' · Inhale'));
        assert.doesNotMatch(inhale, /[Cc]ompare/);
        if (t === 1) first.add(inhale);
        state.breathPhase='exhale';
        const exhale = returnCue(level, n, state, 'paced');
        assert.equal(returnCue(level,n,{...state,status:'paused'},'paced'), exhale);
        if (t <= n) {
          assert.ok(exhale.includes('First comparison on breath '+(n+1)+'.'));
          assert.doesNotMatch(exhale,/with breath/);
        } else {
          assert.ok(exhale.includes('Compare breath '+t+' with breath '+(t-n)+'.'));
          if (t === 3 && n === 2) compare.add(exhale);
        }
      }
    }
  }
  assert.equal(first.size,3);
  assert.equal(compare.size,3);
  assert.ok([...first].some(cue=>cue.includes('symbols')));
  assert.ok([...compare].some(cue=>cue.includes('equation')));
});

test('Natural breathing has instructions for both phases without a clock-derived target', () => {
  for (const level of levels) {
    const initial = returnCue(level,2,{status:'running',breathCycleIndex:0,breathPhase:'inhale'},'natural');
    const later = returnCue(level,2,{status:'running',breathCycleIndex:91,breathPhase:'exhale'},'natural');
    assert.match(initial,/Inhale.*Exhale.*breath 3.*2 breaths/);
    assert.equal(initial,later);
  }
});

test('2-back follows the real guide through skipped UI ticks, pause, resume and a timing change', () => {
  let ms = 0;
  const clock = new ExerciseClock({exercise:'stream',duration:900,now:()=>ms});
  const cue = () => returnCue('advanced',2,clock.tick(),'paced');
  clock.start();
  ms = 15000;
  assert.match(cue(),/First comparison on breath 3/);
  ms = 25000;
  assert.match(cue(),/Compare breath 3 with breath 1/);
  clock.pause();
  ms += 5*60000;
  assert.match(cue(),/Compare breath 3 with breath 1/);
  clock.resume();
  ms += 40000;
  assert.match(cue(),/Compare breath 7 with breath 5/);
  clock.setBreathTiming(3,7);
  assert.match(cue(),/^Breath 1 · Inhale/);
  ms += 3000;
  assert.match(cue(),/First comparison on breath 3/);
});

test('Every shape and situation teaches a complete, lag-specific comparison in each of the three levels', () => {
  for(const level of levels){
    const situations = new Set();
    for(const stage of STAGES) {
      const html=guide(level,stage);
      assert.ok(html.includes(stage.name));
      assert.match(html,/Wave N-back/);
      assert.equal(html.includes('C(2) = −C(1)'),level==='advanced');
      assert.doesNotMatch(html,/undefined|NaN/);
      const data = context.FormWaveModels.model(stage.id);
      assert.equal(data.examples.length,5);
      for (const [index,ex] of data.examples.entries()){
        assert.equal(ex.links.length,stage.relationCount);
        for (const n of [1,2,3,10]){
          const example=workedReturn(level,stage.id,index,n);
          if(n===2)situations.add(example);
          assert.doesNotMatch(example,/undefined|NaN|\{[abpq]\}/);
          assert.ok(example.includes('Exhale '+(n+1)+' · Return to breath 1'));
          assert.ok(example.includes('Next, compare breath '+(n+2)+' with breath 2.'));
          if (level==='advanced') {
            assert.match(example,/<strong>X = .+<\/strong>/);
            assert.match(example,/<strong>Y = .+<\/strong>/);
            assert.equal((example.match(/<strong>/g)||[]).length,3);
          } else assert.doesNotMatch(example,/X = |Y = /);
          if(n===1)assert.doesNotMatch(example,/later returns/);
        }
      }
    }
    assert.equal(situations.size,70);
  }
});

test('Worked component differences agree with the two symbolic readings', () => {
  const vector=s=>s.replaceAll('−','-').split(',').map(Number);
  let checked = 0;
  for(const stage of STAGES)for(let i=0;i<5;i++){
    const html = workedReturn('advanced',stage.id,i,2);
    const values = [...html.matchAll(/<strong>(.*?)<\/strong>/g)].map(m=>m[1]);
    const delta = values[2].match(/^Y − X = \(([^)]+)\)/);
    if (!delta)continue;
    const [x,y]=values.slice(0,2).map(v=>vector(v.match(/= \(([^)]+)\)/)[1]));
    assert.deepEqual(y.map((value,j)=>Number((value-x[j]).toFixed(8))),vector(delta[1]),stage.id+' #'+i);
    checked++;
  }
  assert.ok(checked>20);
});

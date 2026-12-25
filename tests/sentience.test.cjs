'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = file => fs.readFileSync(path.join(__dirname, '../emergent-imagination', file), 'utf8');
const page = source('sentience.html');
const host = source('cross-domain.html');
function load(code) {
  const env = {module:{exports:{}}, atob};
  vm.runInNewContext(code,env);
  return env.module.exports;
}
function bundled(name) {
  const tag = '<script data-bundled-file="'+name+'">';
  assert.ok(page.includes(tag));
  return load(page.split(tag)[1].split('</script>')[0]);
}
const game = bundled('extra-training-runtime.js');
const audio = bundled('number-speech.js');
const data = load(source('speech/sentience-numbers.js'));

test('Sentience is a separate optional document with all number settings',()=>{
  assert.match(host,/id="open-training" href="#sentience"/);
  assert.match(host,/data-page="sentience.html\?v=/);
  assert.doesNotMatch(host,/src="speech\/sentience-numbers/);
  assert.match(page,/id="back-to-menu"/);
  assert.match(page,/CAMSOWN/);
  assert.doesNotMatch(page,/relational-audio-bank|id="relational-trainer"/);
  const ids=[...page.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  for (const id of ['n','count','response','session','probability','interference','volume','rate','spacing',
    'speak','audio-only','keyboard','haptic','number-listening','number-seconds','start','test','pause','stop','match','no-match']){
    assert.equal(ids.filter(name=>name===id).length,1,id);
  }
});

test('Sentience scores a digit only in the original position, with separate d-prime statistics',()=>{
  assert.deepEqual([...game.sameSlots([8,2,7],[1,2,3])],[1]);
  assert.deepEqual([...game.sameSlots([2,3,1],[1,2,3])],[]);
  assert.deepEqual([...game.sameSlots([2,2,1],[2,2,1])],[0,1,2]);
  assert.equal(game.dPrime({hits:1,misses:0,falseAlarms:0,correctRejects:0}),null);
  assert.ok(game.dPrime({hits:2,misses:0,falseAlarms:0,correctRejects:2})>0);
});

test('Every digit at each speech speed plays in a complete, correctly spaced sequence',()=>{
  assert.equal(data.sampleRate,16000);
  assert.equal(Object.keys(audio.RATES).length,7);
  assert.equal(Object.keys(audio.GAPS).length,7);
  for (const rate of Object.keys(audio.RATES)) {
    for (const values of [[1,2,3,4,5,6],[7,8,9]]) {
      const seq=audio.buildSequence(values,{rate,spacing:'fast'},data);
      assert.deepEqual(Array.from(seq.segments,x=>x.digit),values);
      seq.segments.forEach(({start,end},i)=>{
        assert.ok(end>start && end<seq.samples.length);
        assert.ok(seq.samples.subarray(start,end).some(x=>Math.abs(x)>.04));
        assert.equal(start-(i?seq.segments[i-1].end:0),i?1920:5600);
      });
    }
  }
});

test('N-back comparisons and repetition limits hold across all number lengths and N levels',()=>{
  let seed=807;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let n=1;n<=20;n++)for(let count=1;count<=6;count++){
    const history=[],stream=[];
    for(let i=0;i<45;i++){
      const trial=game.makeTrial(history,{n,count,prob:[.2,.3,.35,.4,.5,.6][i%6],interference:(i%5)*25},rng);
      assert.equal(trial.scored,i>=n);
      const digits=Array.from(trial.values), expected=history.at(-n)?.values;
      assert.equal(digits.length,count);
      const same=[];
      for(const [j,d] of digits.entries()){
        assert.ok(Number.isInteger(d)&&d>=1&&d<=9);
        assert.ok(digits.filter(v=>v===d).length<=2);
        assert.ok(d!==stream.at(-1)||d!==stream.at(-2));
        assert.ok(d!==history.at(-1)?.values[j]||d!==history.at(-2)?.values[j]);
        if(expected?.[j]===d)same.push(j);
        stream.push(d);
      }
      assert.equal(trial.match,same.length>0);
      assert.deepEqual(Array.from(trial.positions),same);
      if(expected)assert.deepEqual([...trial.target],[...expected]);
      history.push(trial);
    }
  }
});

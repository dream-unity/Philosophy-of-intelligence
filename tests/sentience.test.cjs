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

// Advance only the audio clock. Page timers and "ended" handlers can all be
// throttled together when a phone is locked.
async function session({listening=true,n=11,minutes='open',speech=true}={}){
  const nodes={},events={},actions={},sources=[];
  let seconds=0,ctx;
  const values={n,count:1,response:2,probability:35,interference:75,volume:.8,
    rate:'ultra-fast',spacing:'ultra-fast',session:minutes,'number-seconds':1.25};
  const document={
    hidden:false,addEventListener:(name,fn)=>events[name]=fn,
    getElementById:id=>nodes[id]??={value:values[id],checked:id==='speak'?speech:id==='number-listening'&&listening,
      addEventListener(){},reportValidity:()=>true,style:{},classList:{add(){},remove(){},toggle(){}}}
  };
  const link={connect(){},disconnect(){}};
  class Context{
    constructor(){ctx=this;this.state='running'}
    get currentTime(){return seconds}
    createGain(){return {...link,gain:{}}}
    createBuffer(_,size,rate){return {duration:size/rate,getChannelData:()=>({set(){}})}}
    createBufferSource(){
      return {...link,start(at){this.at=at;sources.push(this)},stop(){this.cancelled=true}};
    }
    async close(){this.state='closed'}
  }
  const trainer=game.createTrainer({
    document,addEventListener(){},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},
    Date:{now:()=>seconds*1000},Math:{random:()=>.423},AudioContext:Context,
    navigator:{mediaSession:{setActionHandler:(key,fn)=>actions[key]=fn}},
    __numberSpeechAudio:audio,__numberSpeechData:data
  });
  trainer.start();
  await new Promise(resolve=>setImmediate(resolve));
  return {trainer,state:trainer.state,actions,sources,nodes,get context(){return ctx},
    visibility(hidden){document.hidden=hidden;events.visibilitychange()},
    advance(t){seconds=t;trainer.live?.sync()}};
}

test('Screen lock keeps live speech running and preserves the exact 11-back sequence',async()=>{
  const {trainer,state,sources,actions,advance,visibility}=await session();
  assert.equal(state.presented,1);
  assert.equal(state.trials.length,1);
  assert.ok(sources.length>=96 && sources.length<=124);
  const history=[];
  for(let i=0;i<=56;i++){advance(i*1.25+.1);history.push(state.current.values)}
  const locked=await session();
  locked.visibility(true);
  locked.advance(70.1);
  assert.equal(locked.state.paused,false);
  assert.equal(locked.state.presented,57);
  assert.equal(locked.state.heard,56);
  assert.deepEqual(locked.state.current.values,history[56]);
  assert.deepEqual(locked.state.current.target,history[45]);
  assert.equal(locked.state.score.shown,0);
  locked.visibility(false);
  locked.trainer.stop();
  visibility(true);
  assert.equal(actions.nexttrack,undefined);
  actions.pause();advance(102);
  assert.equal(state.heard,56);
  assert.ok(sources.every(s=>s.cancelled));
  actions.play();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(state.presented,57);
  assert.deepEqual(state.current.values,history[56]);
  advance(103.2);assert.equal(state.heard,57);
  actions.stop();assert.equal(trainer.live,null);
  assert.equal(actions.play,null);
});

test('Hidden scored responses use the active trial once and skip only hidden timeouts',async()=>{
  const {state,actions,advance,sources,visibility,trainer}=await session({listening:false,n:1});
  visibility(true);
  const end=source=>source.at+source.buffer.duration+.07;
  advance(end(sources[1]));
  assert.equal(state.awaiting,true);
  const press=state.current.match?actions.nexttrack:actions.previoustrack;
  press();press();
  assert.equal(state.score.correct,1);assert.equal(state.score.scored,1);
  const [next,following,last]=sources.filter(x=>!x.cancelled);
  advance(following.at+.1);
  assert.equal(state.unanswered,1);assert.equal(state.score.omissions,0);
  assert.ok(next.at<following.at);
  visibility(false);
  advance(last.at+.1);
  assert.equal(state.score.omissions,1);assert.equal(state.score.scored,2);
  trainer.stop();
  assert.equal(actions.nexttrack,null);
});

test('A discarded audio context can retry, timed sessions end, and visual-only play still pauses',async()=>{
  const run=await session({minutes:5});
  const first=run.state.current;
  run.context.state='closed';run.advance(.2);
  assert.equal(run.state.paused,true);
  run.trainer.pause();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(run.context.state,'running');
  assert.equal(run.state.current,first);
  assert.equal(run.state.presented,1);
  run.visibility(true);
  for(let i=1;i<=5;i++)run.advance(60*i+.2);
  assert.equal(run.state.heard,240);
  assert.equal(run.state.running,false);
  assert.equal(run.nodes.stimulus.textContent,'SESSION COMPLETE');
  assert.equal(run.context.state,'closed');
  const visual=await session({listening:false,speech:false});
  visual.visibility(true);assert.equal(visual.state.paused,true);
  assert.equal(visual.sources.length,0);
  visual.trainer.stop();
});

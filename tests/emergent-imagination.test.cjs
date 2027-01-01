'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const root = path.resolve(__dirname, '../emergent-imagination');
const scope = vm.createContext({crypto:webcrypto});
scope.window = scope;
for(const file of ['relations.js','pentagon.js','sphere.js','davinci.js']) {
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),scope,{filename:file});
}
const {DaVinci: game,__relationalPremiseCore: core} = scope;
test('All ten da Vinci examples agree with the selected compass and premise count',()=>{
  for(const count of [1,2,3])for(const resolution of [4,8,16]){
    const examples = new Set();
    for(let i=0;i<10;i++){
      const {trial,worlds,links}=game.example(i,count,resolution);
      const shape=core.validateTrial(trial);
      assert.equal(shape.premiseCount,count);
      assert.equal(shape.directionResolution,resolution);
      assert.equal(links.length,count);
      assert.equal(new Set(Object.values(worlds)).size,shape.letterCount);
      examples.add(links.join(' '));
    }
    assert.equal(examples.size,10);
  }
});
test('A single mapping must preserve every link, including inversions and reordering',()=>{
  const make=(pairs)=>({directionResolution:4,premises:pairs.map(([subject,relation,object])=>({subject,relation,object}))});
  const first=make(['BNC','JEC']);
  assert.equal(core.analyseAlignment(first,make(['TWV','TSR'])).wholeTrialMatch,true);
  assert.equal(core.analyseAlignment(first,make(['VET','RNV'])).matchedCount,1);
});
test('Custom rounds preserve N-back continuity, independent digits and one-link lures',()=>{
  for(const count of [1,2,3])for(const directions of [4,8,16])for(let n=1;n<=8;n++){
    for(const probability of [0,100])for(const carry of [true,false]){
      const trialsPerRound=n+3;
      const options={trialsPerRound,count,directions,n,probability,carry,prefix:true,suffix:true,mode:'shuffle',key:game.letterKey};
      const first=game.createRound(options);
      const second=game.createRound(options,first.map(e=>e.trial));
      assert.equal(first.length,trialsPerRound);
      assert.equal(second.length,trialsPerRound);
      first.concat(second).forEach((entry,i,all)=>{
        const {trial,target,worlds}=entry;
        assert.equal(target,carry||i%trialsPerRound>=n?all[i-n]?.trial:undefined);
        assert.equal(new Set(Object.values(worlds)).size,trial.letters.length);
        for(const digits of [trial.numberPrefixes,trial.numberSuffixes]){
          assert.equal(digits.length,count);
          assert.ok(digits.every(d=>d>=1&&d<=9));
        }
        if(!target)return;
        const result=core.analyseAlignment(target,trial);
        assert.equal(result.matchedCount,probability?count:count-1);
        const review=game.summary(entry,i+1,n);
        assert.equal(review.against,i+1-n);
        assert.equal(review.match,!!probability);
        assert.ok(review.Before&&review.After);
      });
    }
  }
});
test('11-back suggests 110 trials and keeps explicit counts independent of N',()=>{
  const options={n:11,count:2,directions:8,mode:'free',probability:65};
  const plan=game.planRound(options);
  assert.equal(plan.size,110);
  assert.equal(plan.ensure(0).target,undefined);
  assert.equal(plan.entries.length,1);
  assert.equal(plan.ensure(10).target,undefined);
  assert.equal(plan.ensure(11).target,plan.entries[0].trial);
  assert.equal(plan.ensure(109).target,plan.entries[98].trial);
  assert.equal(plan.ensure(110),undefined);
  assert.equal(plan.entries.length,110);
  assert.equal(core.evaluateHistory(plan.entries.map(e=>e.trial),109,11).targetIndex,98);
  assert.equal(game.summary(plan.entries[109],110,11).against,99);
  assert.equal(game.createRound({...options,trialsPerRound:137}).length,137);
  for(const trialsPerRound of [0,-1,1.5,NaN,Infinity]){
    assert.throws(()=>game.planRound({...options,trialsPerRound}),/positive whole number/);
  }
});
test('Carry retains exactly the last N trials across multiple short rounds',()=>{
  for(const carry of [true,false])for(const trialsPerRound of [1,4,11,110]){
    const config={n:11,count:1,directions:4,mode:'free',probability:65,carry,trialsPerRound};
    const all=[];
    let history=[];
    for(let round=0;round<Math.max(2,Math.ceil(15/trialsPerRound));round++){
      const plan=game.planRound(config,history);
      for(let i=0;i<trialsPerRound;i++){
        const entry=plan.ensure(i);
        assert.equal(entry.target,carry||i>=config.n?all.at(-config.n):undefined);
        all.push(entry.trial);
      }
      history=plan.history();
      assert.ok(history.length<=config.n);
      assert.equal(history.at(-1),all.at(-1));
    }
  }
});
test('On-demand voice packs contain all 8,832 complete Ogg sentences',()=>{
  let count=0;
  for(const {code} of core.DIRECTIONS)for(let part=0;part<3;part++){
    const bank=fs.readFileSync(path.join(root,'speech',code+'-'+part+'.bin'));
    const start=n=>740+bank.readUInt32LE(n*4);
    assert.equal(start(0),740);
    for(let i=0;i<184;i++){
      assert.ok(start(i+1)>start(i));
      assert.equal(bank.toString('ascii',start(i),start(i)+4),'OggS');
      count++;
    }
    assert.equal(start(184),bank.length);
  }
  assert.equal(count,8832);
});

test('Compact packs preserve every original premise and stay within the mobile budget',()=>{
  for(const {code} of core.DIRECTIONS)for(let part=0;part<3;part++){
    const group=code+'-'+part;
    const bank=fs.readFileSync(path.join(root,'speech',group+'.bin'));
    const start=n=>740+bank.readUInt32LE(n*4);
    for(let n=0;n<46;n++){
      const data=fs.readFileSync(path.join(root,'speech','fast',group,n+'.bin'),'utf8');
      assert.ok(data.length<23000);
      const lines=data.split('\n');
      assert.equal(lines.length,4);
      lines.forEach((line,k)=>{
        const offset=n*4+k;
        assert.deepEqual(Buffer.from(line,'base64'),bank.subarray(start(offset),start(offset+1)));
      });
    }
  }
});
test('Test audio has local recordings for every selectable example layout',()=>{
  vm.runInContext(fs.readFileSync(path.join(root,'speech','samples.js'),'utf8'),scope);
  for(const count of [1,2,3])for(const directions of [4,8,16]){
    const {trial}=game.audioSample({count,directions,mode:'free',prefix:true,suffix:true});
    assert.equal(trial.numberPrefixes.length,count);
    assert.equal(trial.numberSuffixes.length,count);
    for(const p of trial.premises){
      const key=[p.subject,p.relation,p.object].join('|');
      assert.equal(Buffer.from(scope.EI_AUDIO_TEST[key],'base64').toString('ascii',0,4),'OggS');
    }
  }
});
test('Every word and rule for both narrators is individually available',()=>{
  vm.runInContext(fs.readFileSync(path.join(root,'audio','index.js'),'utf8'),scope);
  let count=0;
  for(const [file,windows] of Object.entries(scope.IMAGINATION_AUDIO)){
    if(file.startsWith('palace-'))continue;
    Object.keys(windows).forEach((word,index)=>{
      const group=file.slice(0,-4)+'-'+Math.floor(index/48);
      const clip=Buffer.from(fs.readFileSync(path.join(root,'audio','clips',group,word+'.bin'),'utf8'),'base64');
      assert.ok(clip.length>500 && clip[0]===255 && (clip[1]&224)===224);
      count++;
    });
  }
  assert.equal(count,468);
});

// Load the actual number generator and recordings from the same assets as
// the hidden library frame. No independent Sentience player or clock runs.
function numberLibrary(){
  const page=fs.readFileSync(path.join(root,'sentience.html'),'utf8');
  let seed=1729;
  const math=Object.create(Math);
  math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const env=vm.createContext({module:{exports:{}},atob,Math:math});
  const read=name=>{
    const code=page.split('<script data-bundled-file="'+name+'">')[1].split('</script>')[0];
    vm.runInContext(code,env,{filename:name});
    return env.module.exports;
  };
  return {__numberSpeechAudio:read('number-speech.js'),__sentienceRules:read('extra-training-runtime.js'),
    __numberSpeechData:{...require(path.join(root,'speech/sentience-numbers.js')),
      trios:['left','centre','right'].map(lane=>require(path.join(root,'speech/trio-'+lane+'.js')))},
    document:{getElementById:()=>({})}};
}
// Run the normal Start handler with a deterministic audio clock. No interval,
// timeout, onended or animation callback fires unless the test asks it to.
function liveGame(settings,userAgent='',hooks={}){
  const elements=new Map(),output=[],actions={},noop=()=>{};
  let time=0,tick,history,controls,saved;
  function el(id){
    if(id==='sentience-source')return null;
    if (!elements.has(id)) elements.set(id,{id,parentElement:{},value:'',dataset:{},validity:{valid:true},style:{},
      classList:{toggle:noop},addEventListener:(type,fn)=>{elements.get(id)['on'+type]=fn},setAttribute:noop,replaceChildren:noop,
      querySelector:el,append:noop,before:noop});
    return elements.get(id);
  }
  const player={prepare:async()=>true,beginPlayback:value=>{controls=value},resumePlayback:noop,pausePlayback:noop,
    release:noop,setPremiseVolume:noop,audioTime:()=>time,startLead:()=>.025,
    prepareTrial:hooks.prepareTrial|| (async trial=>({duration:1,trial})),prepareGuide:hooks.prepareGuide|| (async()=>({duration:2,guide:true})),
    prepareNumbers:(sequence,volume)=>({duration:sequence.duration,stereo:!!sequence.right,digits:Array.from(sequence.segments,o=>o.digit),volume}),
    outputDrainMs:hooks.outputDrainMs,
    cancel:()=>{for(const item of output)item.cancelled=true},
    schedulePrepared(buffer,{when}){
      let fail,finish;
      const finished=new Promise((resolve,reject)=>{fail=reject;finish=resolve});
      const ticket={...buffer,startTime:when,endTime:when+buffer.duration,finished,fail,finish};
      output.push(ticket);
      return ticket;
    }};
  if(hooks.media){
    const media=hooks.media;
    player.openMedia=(settings,onTick,onError)=>{
      hooks.tempo?.push(settings.premiseRate);
      const stream=hooks.phone?hooks.phone.host.WorldsLive.open({onTick,onError}):{at:0,end:0,onTick,onError,closed:false,final:false,
        time(){return this.at},buffered(){return Math.min(media.cutoff??Infinity,this.end)},
        running:true,commit(until,last){
          assert.ok(!this.final&&!this.closed);
          assert.ok(until+.0001>=this.end);
          this.end=until;this.final=last;
        }};
      media.push(stream);
      player.audioTime=()=>stream.time();
      const sampler={native:false,ready:Promise.resolve(),
        async trial(trial){return {live:true,trial,duration:1}},
        async guide(){return {live:true,guide:true,duration:2}},
        numbers(values,c,kit){
          const seq=kit.audio.buildSequence(values,c,kit.data);
          return {live:true,duration:seq.duration,digits:Array.from(values),stereo:!!seq.right};
        },
        schedule(buffer,when){
          assert.ok(when+.0001>=(stream.end??stream.buffered()),'No part of an earlier trial can be overwritten');
          if(hooks.phone)stream.push(buffer.trial&&!controls.stereo?null:'shared',Float32Array.of(.5),16000,when);
          const ticket={...buffer,startTime:when,endTime:when+buffer.duration};
          output.push(ticket);
          return ticket;
        }};
      return {sampler,output:stream};
    };
    const cancel=player.cancel;
    player.cancel=()=>{cancel();if(hooks.phone)media.at(-1)?.close();else if(media.length)media.at(-1).closed=true};
  }
  const env=vm.createContext({crypto:webcrypto,WorldsLive:{supported:()=>!!hooks.media},performance:{now:()=>time*1000},MessageChannel:hooks.MessageChannel,
    document:{getElementById:el,addEventListener:noop,querySelectorAll:()=>[],
      createElement:()=>({contentWindow:numberLibrary()}),body:{append:frame=>frame.onload()}},
    navigator:{userAgent,mediaSession:hooks.phone?undefined:{setActionHandler:(k,v)=>actions[k]=v}},
    localStorage:{getItem:()=>JSON.stringify({settings}),setItem:(key,v)=>{history=JSON.parse(v).log;saved=JSON.parse(v).settings}},
    Option:class{},history:{state:null,pushState:noop,back:noop},scrollTo:noop,addEventListener:noop,clearInterval:noop,
    setInterval:fn=>{tick=fn},setTimeout:noop,clearTimeout:noop,
    __relationalSpeech:{createPlayer:()=>player,preload:noop,preloadGuide:noop,RATES:[1],PREMISE_RATES:Array.from({length:32},(_,i)=>(i+5)/20)}});
  env.window=env;
  if(hooks.phone){
    env.WorldsLive=hooks.phone.host.WorldsLive;
    env.WorldsPhone=hooks.phone.host.WorldsPhone;
  }
  for(const name of ['relations.js','pentagon.js','sphere.js','davinci.js','cross-domain.js'])
    vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),env,{filename:name});
  el('options').onsubmit({preventDefault:noop});
  return {el,actions,output,history:()=>history,saved:()=>saved,
    jump(t){time=t},controls,document:env.document,
    press(action){el('app').onclick({target:{closest:()=>({dataset:{do:action}})}})},
    async at(t){time=t;tick();await new Promise(resolve=>setImmediate(resolve))}};
}

test('Normal play schedules speech across a silent palace without a page timer',async()=>{
  const g=liveGame({n:1,carry:true,trialsPerRound:2,interval:2,loci:1,duration:3,guide:'heart'});
  await g.at(0);
  const [one,two,cue,three]=g.output;
  assert.equal(two.startTime-one.endTime,2);
  assert.equal(cue.startTime-two.endTime,2);
  assert.equal(cue.guide,true);
  assert.ok(Math.abs(three.startTime-cue.endTime-60)<1e-6);
  await g.at(three.startTime+.2);
  assert.match(g.el('trial').innerHTML,/Round 2/);
  assert.match(g.el('trial').innerHTML,/Compare with trial 2/);
  assert.equal(g.history()[0].total,2);
  assert.equal(g.history()[0].rounds,1);
  g.actions.stop();
  assert.ok(g.output.every(x=>x.cancelled));
  assert.equal(g.actions.play,null);
});

test('Live scheduling stays bounded and respects manual pause, resume and the session limit',async()=>{
  const g=liveGame({n:11,trialsPerRound:110,interval:0,duration:1});
  await g.at(0);
  assert.ok(g.output.length>=2&&g.output.length<=12);
  await g.at(5.1);
  assert.match(g.el('trial').innerHTML,/Trial 6</);
  g.actions.pause();
  assert.ok(g.output.every(x=>x.cancelled));
  await g.at(40);
  assert.match(g.el('trial').innerHTML,/Paused/);
  g.actions.play();
  await g.at(40);
  for(let t=45;t<=100;t+=5)await g.at(t);
  assert.equal(g.el('done').hidden,false);
  assert.equal(g.history()[0].total,60);
});

test('Mobile Flow bridges a minute without timers, keeps 11-back and resumes after trial 110',async()=>{
  const g=liveGame({n:11,carry:true,interval:0,loci:1,duration:0,guide:'emma'},'Android');
  await g.at(0);
  assert.ok(g.output.length>60&&g.output.length<=112);
  await g.at(64);
  assert.match(g.el('trial').innerHTML,/Trial 64</);
  await g.at(115);
  assert.match(g.el('trial').innerHTML,/Imagi Loci/);
  assert.equal(g.history()[0].total,110);
  assert.equal(g.output[110].guide,true);
  assert.ok(Math.abs(g.output[111].startTime-g.output[110].endTime-60)<1e-6);
  await g.at(172.25);
  assert.match(g.el('trial').innerHTML,/Round 2/);
  assert.match(g.el('trial').innerHTML,/Compare with trial 100/);
  g.actions.stop();
});

test('Headphone Flow reviews the actual N-back trios after a palace, without revealing answers in play',async()=>{
  for(const probability of [0,100]){
    const g=liveGame({stereo:true,n:2,count:3,directions:16,carry:true,trialsPerRound:4,probability,
      interval:0,loci:1,duration:3,guide:'heart',prefix:true,suffix:true},'Android');
    await g.at(0);
    const [one,two,three,four,cue,again]=g.output;
    assert.equal(cue.guide,true);
    await g.at(three.startTime+.3);
    assert.match(g.el('trial').innerHTML,/Compare with trial 1/);
    assert.doesNotMatch(g.el('trial').innerHTML,/logic-grid|Closest letter mapping/);
    assert.equal((g.el('trial').innerHTML.match(/class="sound-group"/g)||[]).length,3);
    await g.at(cue.endTime+.3);
    const review=g.el('trial').innerHTML;
    assert.equal((review.match(/class="logic-grid"/g)||[]).length,2);
    assert.match(review,probability?/9 of 9 links match/:/8 of 9 links match/);
    assert.equal((review.match(/class="miss"/g)||[]).length,probability?0:2);
    assert.match(review,/Before · 1/);
    assert.match(review,/After · 1/);
    const history=g.history()[0];
    assert.equal(history.stereo,true);
    assert.equal(history.total,4);
    assert.equal(history.recent[0].match,undefined);
    assert.equal(history.recent[1].match,undefined);
    assert.equal(history.recent[2].match,probability===100);
    assert.equal(history.recent[3].against,2);
    await g.at(again.startTime+.2);
    assert.match(g.el('trial').innerHTML,/Compare with trial 3/);
    g.actions.stop();
  }
});

const cycle = () => new Promise(resolve=>setImmediate(resolve));
const trioConfig = {n:2,stereo:true,count:3,directions:4,carry:true,trialsPerRound:6,probability:100,interval:0,loci:1,duration:5,guide:'heart'};
test('A rejected queued prompt retries the exact interrupted N-back trial after a deferred timer',async()=>{
  const g=liveGame(trioConfig,'Android');
  await g.at(0);
  const [one,two,three]=g.output;
  const before=g.output.length;
  g.jump(three.startTime+.4);
  three.fail(new Error('Output interrupted'));
  await cycle();
  assert.match(g.el('trial').innerHTML,/Audio paused/);
  g.press('retry');
  await cycle();
  assert.equal(g.output[before].trial===three.trial,true, 'Retry selected a stale trial');
  await g.at(g.output[before].endTime+.1);
  g.actions.stop();
  assert.deepEqual(g.history()[0].recent.map(r=>r.position),[1,2,3]);
  assert.equal(g.history()[0].recent[2].against,1);
  assert.equal(g.history()[0].recent[2].matchedLinks,9);
});
test('An interrupted ticket cannot be silently scored as a completed trial',async()=>{
  const g=liveGame(trioConfig,'Android');
  await g.at(0);
  const [one,two,three]=g.output;
  g.jump(three.startTime+.4);
  three.finish(false);
  await cycle();
  assert.equal(g.el('trial').innerHTML.includes('Audio paused'),true);
  g.actions.stop();
  assert.deepEqual(g.history()[0].recent.map(r=>r.position),[1,2]);
});
test('A failed prefetch in the last 50ms of the previous trial must not truncate it or lose the history entry',async()=>{
  let calls=0, fail;
  const g=liveGame(trioConfig,'Android',{prepareTrial:async trial=>{
    if(++calls===2)return new Promise((_,reject)=>{fail=reject});
    return {duration:1,trial};
  }});
  await g.at(0);
  const [first]=g.output;
  g.jump(first.endTime-.05);
  fail(new Error('Network timeout while fetching the second trial'));
  await cycle();
  assert.equal(first.cancelled,undefined,'The first trial was cut off by a failed prefetch');
  await g.at(first.endTime+.05);
  const next=g.output[1];
  await g.at(next.endTime+.05);
  g.actions.stop();
  assert.deepEqual(g.history()[0].recent.map(r=>r.position),[1,2]);
});
for(const action of ['ui-pause','device-pause','replay','end','advance']){
test('Deferred timer and '+action+' preserve actual audio clock position',async()=>{
  const g=liveGame(trioConfig,'Android');
  await g.at(0);
  const [one,two,three,four]=g.output,before=g.output.length;
  g.jump(three.startTime+.2);
  if(action==='device-pause'){g.controls.pause();g.controls.resume()}
  else if(action==='ui-pause'){g.press('pause');g.press('pause')}
  else g.press(action);
  await cycle();
  if(action==='end'){
    assert.deepEqual(g.history()[0]?.recent.map(r=>r.position),[1,2]);return;
  }
  assert.equal(g.output[before].trial===(action==='advance'?four:three).trial,true,'Started the wrong trial');
  await g.at(g.output[before].endTime+.1);
  g.actions.stop();
  assert.deepEqual(g.history()[0].recent.map(r=>r.position),action==='advance'?[1,2,3,4]:[1,2,3]);
});
}
test('Pausing and replaying after a full palace preserve the actual N-back target',async()=>{
  const g=liveGame({...trioConfig,trialsPerRound:3},'Android');
  await g.at(0);
  const [one,two,three,guide,four]=g.output,before=g.output.length;
  g.jump(four.startTime+.2);
  g.press('pause');g.press('pause');
  await cycle();
  assert.equal(g.output[before].trial===four.trial,true,'Did not resume at first post-palace trial');
  await g.at(g.output[before].endTime+.1);
  g.actions.stop();
  const h=g.history()[0].recent;
  assert.deepEqual(h.map(r=>r.position),[1,2,3,4]);
  assert.equal(h[3].against,2);
  assert.deepEqual(h[3].earlier,h[1].lines);
});

const timedTrio={...trioConfig,trialsPerRound:3,interval:1,duration:0};
test('pause during thinking resumes countdown and original next prompt',async()=>{
  const g=liveGame(timedTrio,'Android');
  await g.at(0);
  const [one,two,three,cue]=g.output,before=g.output.length;
  g.jump(two.endTime+.2);
  g.press('pause');
  g.jump(32);
  g.press('pause');
  await cycle();
  assert.equal(g.output[before].trial===three.trial,true);
  assert.ok(Math.abs(g.output[before].startTime-32.8)<1e-6);
  await g.at(g.output[before].endTime+.3);
  g.actions.stop();
  assert.deepEqual(g.history()[0].recent.map(r=>r.position),[1,2,3]);
});
test('pause in palace resumes with full N-back history',async()=>{
  const g=liveGame(timedTrio,'Android');
  await g.at(0);
  const [one,two,three,cue]=g.output,before=g.output.length;
  g.jump(cue.endTime+.2);
  g.press('pause');
  g.jump(32);
  g.press('pause');
  await cycle();
  assert.ok(Math.abs(g.output[before].startTime-91.8)<1e-6);
  await g.at(g.output[before].endTime+.3);
  g.actions.stop();
  const recent=g.history()[0].recent;
  assert.deepEqual(recent.map(r=>r.position),[1,2,3,4]);
  assert.deepEqual(recent[3].earlier,recent[1].lines);
});
test('old failure after pause and restart does not consume repeated audio',async()=>{
  const g=liveGame(timedTrio,'Android');
  await g.at(0);
  const [one,two,three,cue]=g.output,before=g.output.length;
  g.jump(two.startTime+.2);
  g.press('pause');
  g.jump(32);
  g.press('pause');
  two.fail(new Error('Failed old ticket'));
  await cycle();
  assert.equal(g.output[before].trial===two.trial,true);
  await g.at(g.output[before+1].endTime+.3);
  g.actions.stop();
  const recent=g.history()[0].recent;
  assert.deepEqual(recent.map(r=>r.position),[1,2,3]);
  assert.deepEqual(recent[2].earlier,recent[0].lines);
});
test('Next during loading never advances an unheard trial',async()=>{
  const g=liveGame(timedTrio,'Android');
  g.press('advance');
  await g.at(0);
  await g.at(g.output[0].endTime+.3);
  g.actions.stop();
  assert.deepEqual(g.history()[0].recent.map(r=>r.position),[1]);
});
test('A failed first prompt pauses before any audio is submitted',async()=>{
  const g=liveGame(timedTrio,'Android',{prepareTrial:async t=>{throw new Error('Audio blocked')}});
  await g.at(0);
  assert.match(g.el('trial').innerHTML,/Audio paused/);
  assert.ok(g.output.length===0);
});

test('Mobile stereo yields after each prompt, keeps the audio contiguous and cancels a pending refill on replay',async()=>{
  const tasks=[];
  class MessageChannel {
    constructor(){
      this.port1={};
      this.port2={postMessage:()=>tasks.push(()=>this.port1.onmessage())};
    }
  }
  const g=liveGame({...trioConfig,n:11,trialsPerRound:110},'Android',{MessageChannel});
  await g.at(0);
  assert.equal(g.output.length,1,'The first prompt must not compete with a 75-second batch');
  const one=g.output[0];
  await g.at(one.startTime+.1);
  g.press('replay');
  await cycle();
  assert.equal(g.output.length,2);
  assert.ok(one.cancelled);
  assert.equal(g.output[1].trial,one.trial);
  assert.equal(tasks.length,2);
  tasks.shift()();
  await cycle();
  assert.equal(g.output.length,2,'A stale refill leaked audio after cancellation');
  for(let i=2;i<=76;i++){
    if(!tasks.length)break;
    tasks.shift()();
    await cycle();
    assert.equal(g.output.length,i+1,'Each browser turn schedules one stereo source');
    assert.ok(Math.abs(g.output[i].startTime-g.output[i-1].endTime)<1e-7);
  }
  assert.ok(g.output.length>=75);
  await g.at(g.output[66].startTime+.2);
  assert.match(g.el('trial').innerHTML,/Compare with trial 55\./);
  g.actions.stop();
  const h=g.history()[0];
  assert.equal(h.total,65);
  assert.deepEqual(h.recent.at(-1).earlier,Array.from(game.lines(g.output[54].trial)));
});

test('A cold start waits for all voices before running down the session clock',async()=>{
  let unblock;
  const g=liveGame({...trioConfig,duration:1,trialsPerRound:110},'Android',{
    prepareTrial:async trial=>{
      if(!unblock)await new Promise(resolve=>{unblock=resolve});
      return {trial,duration:1};
    }
  });
  await g.at(0);
  await g.at(70);
  assert.equal(g.output.length,0);
  unblock();await cycle();
  assert.ok(Math.abs(g.output[0].startTime-70.025)<1e-5);
  await g.at(70.5);
  assert.match(g.el('trial').innerHTML,/Trial 1</);
  await g.at(140);
  assert.equal(g.history()[0].total,60);
  assert.equal(g.history()[0].seconds,60);
});

for(const cue of [false,true]){
  test('Flow pause after the last sample resumes at the delayed '+(cue?'palace cue':'next trial'),async()=>{
    let calls=0,blocked,release;
    const stall=()=>new Promise(resolve=>{release=resolve});
    const g=liveGame({...trioConfig,trialsPerRound:cue?2:110},'Android',{
      prepareTrial:async trial=>{
        if(!cue&&++calls===3){blocked=trial;await stall()}
        return {trial,duration:1};
      },
      prepareGuide:async()=>{
        if(!release)await stall();
        return {guide:true,duration:2};
      }
    });
    await g.at(0);
    assert.equal(g.output.length,2);
    g.jump(g.output[1].endTime+.4);
    g.press('pause');g.press('pause');await cycle();
    if(cue)assert.equal(g.output[2].guide,true);
    else assert.equal(g.output[2].trial===blocked,true);
    const count=g.output.length;
    release();await cycle();
    assert.equal(g.output.length,count,'Stale preparation must stay cancelled');
    await g.at(g.output[2].startTime+.1);
    g.actions.stop();
    assert.deepEqual(g.history()[0].recent.map(r=>r.position),[1,2]);
  });
}

test('A deferred timer past session expiry preserves actual play time and the final Bluetooth output',async()=>{
  const g=liveGame({...trioConfig,duration:1,trialsPerRound:110},'Android',{outputDrainMs:()=>330});
  await g.at(0);
  assert.equal(g.output.length,60);
  assert.ok(Math.abs(g.output.at(-1).startTime-g.output.at(-2).endTime)<1e-6);
  await g.at(g.output.at(-1).endTime+.2);
  assert.equal(g.output.at(-1).cancelled,undefined);
  await g.at(100);
  assert.equal(g.history()[0].total,60);
  assert.equal(g.history()[0].seconds,60);
});

test('A complete Imagi Loci interval ending exactly at the session limit counts once',async()=>{
  for(const delta of [0,1]){
    const g=liveGame({...trioConfig,trialsPerRound:1,interval:58.975+delta,loci:1,duration:2,guide:'off'},'Android');
    await g.at(0);await g.at(125);
    assert.equal(g.history()[0].rounds,delta?0:1);
    assert.equal(g.history()[0].seconds,120);
  }
});

const palaceConfig={...trioConfig,n:11,count:3,directions:16,trialsPerRound:4,duration:4,
  probability:0,palaceNumbers:true,numbers:{n:2,count:2,response:2,probability:35,interference:75,
    listening:true,speak:true,rate:'ultra-fast',spacing:'ultra-fast',volume:.6,seconds:5,
    audioOnly:false,keyboard:true,haptic:false}};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,actual+' vs '+expected);

test('11-back keeps four-trial Worlds rounds separate from repeated timed Sentience palaces',async()=>{
  for(const carry of [true,false]){
    const g=liveGame({...palaceConfig,carry},'Android');
    await g.at(0);
    const worlds=()=>g.output.filter(x=>x.trial);
    // No timers or ended callbacks between the start of a round and the
    // next. Each gap covers all four Worlds trials, the cue and an entire palace.
    for(let round=0;round<3;round++){
      const cue=g.output.filter(x=>x.guide)[round];
      near(cue.startTime,worlds()[4*round+3].endTime);
      const next=worlds()[4*round+4];
      near(next.startTime,cue.endTime+60);
      const spoken=g.output.filter(x=>x.digits&&x.startTime>=cue.endTime&&x.startTime<next.startTime);
      assert.equal(spoken.length,12);
      spoken.forEach((x,i)=>{
        near(x.startTime,cue.endTime+.4+5*i);
        assert.equal(x.digits.length,2);assert.equal(x.volume,.6);
        assert.ok(x.endTime<=next.startTime);
      });
      await g.at(next.startTime+.15);
      assert.match(g.el('trial').innerHTML,new RegExp('Round '+(round+2)));
      assert.equal(g.history()[0].total,(round+1)*4);
      assert.equal(g.history()[0].rounds,round+1);
    }
    await g.at(300);
    const log=g.history()[0];
    assert.equal(log.rounds,3);
    assert.equal(log.total,16);
    assert.equal(log.seconds,240);
    for(const row of log.recent){
      assert.deepEqual(row.lines,Array.from(game.lines(worlds()[row.position-1].trial)));
      if(carry&&row.position>11){
        assert.equal(row.against,row.position-11);
        assert.deepEqual(row.earlier,Array.from(game.lines(worlds()[row.position-12].trial)));
        assert.equal(row.matchedLinks,8);
      }else assert.equal(row.against,undefined);
    }
    assert.ok(g.output.every(x=>x.endTime<=240.00001));
    assert.equal(g.el('done').hidden,false);
  }
});

test('Pause during a number replays only that sequence and preserves the original palace deadline',async()=>{
  const g=liveGame(palaceConfig,'Android');
  await g.at(0);
  const first=g.output.find(x=>x.digits),cue=g.output.find(x=>x.guide);
  g.jump(first.startTime+.2);g.press('pause');
  const before=g.output.length;
  assert.ok(first.cancelled);
  g.jump(first.startTime+31.2);g.press('pause');await cycle();
  const resumed=g.output.slice(before);
  assert.deepEqual(resumed[0].digits,first.digits);
  const next=resumed.find(x=>x.trial);
  near(next.startTime,cue.endTime+60+31);
  await g.at(next.startTime+.2);
  assert.equal(g.history()[0].total,4);
  assert.equal(g.history()[0].rounds,1);
  g.actions.stop();
});

test('Palace media answers use the spoken digit positions, score once, and leave the Worlds timer intact',async()=>{
  const numbers={...palaceConfig.numbers,listening:false,count:3};
  const g=liveGame({...palaceConfig,numbers},'Android');
  await g.at(0);
  const [one,two,three]=g.output.filter(x=>x.digits),cue=g.output.find(x=>x.guide);
  await g.at(two.endTime+.2);
  assert.match(g.el('palace-board').innerHTML,/Memory fill 2/);
  g.actions.nexttrack();
  assert.ok(!three.cancelled);
  await g.at(three.endTime+.2);
  const match=three.digits.some((x,i)=>x===one.digits[i]);
  const press=match?g.actions.nexttrack:g.actions.previoustrack;
  press();press();await cycle();
  assert.match(g.el('palace-board').innerHTML,/1 \/ 1 correct/);
  const next=g.output.find(x=>!x.cancelled&&x.trial);
  near(next.startTime,cue.endTime+60);
  g.document.hidden=true;
  await g.at(next.startTime-.1);
  assert.match(g.el('palace-board').innerHTML,/1 \/ 1 correct/);
  assert.match(g.el('palace-board').innerHTML,/skipped/);
  await g.at(next.startTime+.3);
  assert.equal(g.history()[0].total,4);
  g.actions.stop();
});

test('A 30-minute palace after a single trial uses a bounded rolling number queue',async()=>{
  const numbers={...palaceConfig.numbers,seconds:1,count:1};
  const g=liveGame({...palaceConfig,trialsPerRound:1,loci:30,duration:0,numbers},'Android');
  await g.at(0);
  const count=g.output.filter(x=>x.digits).length;
  assert.ok(count>=55&&count<=150,'Number queue size '+count);
  await g.at(65);
  assert.ok(g.output.filter(x=>x.digits).length>count);
  assert.ok(!g.output.slice(1).some(x=>x.trial));
  g.actions.stop();
  assert.equal(g.history()[0].total,1);
});

test('Manual Worlds hands off to a two-minute number palace and resumes the original 1-back game',async()=>{
  const g=liveGame({...palaceConfig,n:1,stereo:false,voice:'off',guide:'off',cadence:'manual',
    count:1,trialsPerRound:1,loci:2,duration:5},'Android');
  await g.at(0);
  assert.equal(g.output.length,0);
  g.press('advance');await cycle();
  const block=g.output.filter(x=>x.digits);
  assert.equal(block.length,24);
  near(block[0].startTime,.4);
  assert.ok(block.at(-1).endTime<120);
  await g.at(119.9);
  assert.match(g.el('trial').innerHTML,/Imagi Loci/);
  await g.at(120);
  assert.match(g.el('trial').innerHTML,/Round 2/);
  assert.match(g.el('trial').innerHTML,/Compare with trial 1/);
  assert.equal(g.history()[0].numbers.heard,24);
  g.press('advance');await cycle();
  await g.at(121);
  assert.match(g.el('palace-board').innerHTML,/Memory fill 1/);
  await g.at(240);
  const log=g.history()[0];
  assert.equal(log.rounds,2);assert.equal(log.total,2);
  assert.equal(log.numbers.heard,48);
  assert.deepEqual(log.recent[1].earlier,log.recent[0].lines);
  g.actions.stop();
});

test('An oversized response interval allows speech and a shortened window never adds a miss',async()=>{
  for(const response of [300,40]){
    const g=liveGame({...palaceConfig,n:1,trialsPerRound:1,duration:2,
      numbers:{...palaceConfig.numbers,n:1,count:2,listening:false,response}},'Android');
    await g.at(0);
    const cue=g.output.find(x=>x.guide),next=g.output.filter(x=>x.trial)[1];
    const digits=g.output.filter(x=>x.digits&&x.startTime<next.startTime);
    assert.equal(digits.length,response===300?1:2);
    assert.ok(digits.every(x=>x.startTime>cue.endTime&&x.endTime<=next.startTime));
    near(next.startTime,cue.endTime+60);
    await g.at(next.startTime+.2);
    assert.equal(g.history()[0].numbers.score.omissions,0);
    assert.equal(g.history()[0].numbers.heard,digits.length);
    g.actions.stop();
  }
});


test('Timed three-way palaces keep stereo separate from Worlds, score the spoken channels and return on the audio clock',async()=>{
  for(const rule of ['any','all','individual']){
    const numbers={...palaceConfig.numbers,stereo:true,trios:2,n:1,rule,listening:false};
    const g=liveGame({...palaceConfig,n:1,stereo:false,count:1,carry:true,numbers},'Android');
    await g.at(0);
    assert.equal(g.controls.requiresStereo,true);
    assert.equal(g.controls.androidMedia,true);
    assert.equal(g.controls.mediaPause,true);
    assert.equal(g.controls.mediaPlay,true);
    assert.equal(g.controls.stereo,false);
    const cue=g.output.find(x=>x.guide);
    const [one,two]=g.output.filter(x=>x.digits);
    near(one.startTime,cue.endTime+.4);
    assert.equal(one.stereo,true);
    assert.equal(one.digits.length,6);
    await g.at(two.endTime+.2);
    const hit=[0,1,2].map(i=>two.digits.some((x,k)=>k%3===i&&x===one.digits[k]));
    const answer=match=>(match?g.actions.nexttrack:g.actions.previoustrack)();
    if(rule==='individual')hit.forEach(answer);
    else answer(rule==='any'?hit.some(Boolean):hit.every(Boolean));
    await cycle();
    assert.match(g.el('palace-board').innerHTML,rule==='individual'?/3 \/ 3 correct/:/1 \/ 1 correct/);
    const next=g.output.find(x=>!x.cancelled&&x.trial);
    near(next.startTime,cue.endTime+60);
    await g.at(next.startTime+.15);
    assert.match(g.el('trial').innerHTML,/Round 2/);
    assert.match(g.el('trial').innerHTML,/Compare with trial 4/);
    assert.equal(g.history()[0].total,4);
    g.actions.stop();
  }
});

test('Worlds counts only decoded time across a thirty-minute page stall, preserving triads through every palace',async()=>{
  const media=[];
  media.cutoff=42;
  const g=liveGame({...palaceConfig,duration:36,numbers:{...palaceConfig.numbers,stereo:true,trios:1}},'Android',{media});
  await g.at(0);
  const first=media[0];
  assert.equal(first.final,true);
  assert.ok(first.end>=36*60);
  await g.at(0);
  assert.match(g.el('lock-progress').textContent,/00:42 buffered ahead/);
  assert.ok(g.output.filter(b=>b.digits).every(b=>b.digits.length===3&&b.stereo));
  const worlds=g.output.filter(x=>x.trial);
  for(let i=4;i<worlds.length;i+=4)near(worlds[i].startTime-worlds[i-1].endTime,62);
  await g.at(1800);
  assert.ok(!g.history()?.length);
  assert.equal(g.el('sessionTime').textContent,'36:00 left');
  media.cutoff=Infinity;
  first.at=worlds[112].startTime+.17;
  first.onTick();
  assert.match(g.el('trial').innerHTML,/Round 29/);
  assert.match(g.el('trial').innerHTML,/Compare with trial 102/);
  assert.equal(g.history()[0].rounds,28);
  assert.equal(g.history()[0].total,112);
  assert.equal(g.history()[0].numbers.heard,28*12);
  assert.match(g.el('lock-progress').textContent,/Rest of session/);
  g.actions.pause();
  assert.equal(first.closed,true);
  first.onError();first.onTick();
  assert.equal(media.length,1);
  g.actions.play();
  await g.at(1801);
  assert.equal(media.length,2);
  const next=g.output.find(x=>!x.cancelled);
  assert.equal(next.trial,worlds[112].trial);
  g.actions.stop();
});

test('A mid-trio route loss makes a new player at the exact same prompt with no speculative comparisons',async()=>{
  const media=[];
  const g=liveGame({...palaceConfig,duration:4},'Android',{media});
  await g.at(0);
  const third=g.output[2];
  media[0].at=third.startTime+.3;
  media[0].onError();
  await g.at(600);
  assert.equal(media.length,2);
  assert.equal(media[0].closed,true);
  assert.equal(g.output.find(x=>!x.cancelled).trial,third.trial);
  assert.match(g.el('sessionTime').textContent,/03:58 left/);
  media[0].onTick();
  media[1].at=1.2;
  media[1].onTick();g.actions.stop();
  assert.equal(g.history()[0].total,3);
});

test('The browser player includes the full duration of deliberate silent palaces and returns to Worlds',async()=>{
  const media=[];
  const g=liveGame({...trioConfig,trialsPerRound:3,duration:33,loci:30},'Android',{media});
  await g.at(0);
  const [,,last,cue,after]=g.output;
  near(cue.startTime,last.endTime);
  near(after.startTime,cue.endTime+1800);
  assert.equal(media[0].final,true);
  media[0].at=after.startTime+.1;
  media[0].onTick();
  assert.match(g.el('trial').innerHTML,/Round 2/);
  assert.equal(g.history()[0].total,3);
  g.actions.stop();
});

test('APK keeps both triadic games on the native clock across repeated half-hour locks and Pause',async()=>{
  const phone=require('./worlds-bridge-fixture.cjs').phone(),{device,send}=phone;
  const media=[];
  const g=liveGame({...palaceConfig,duration:105,mediaRouteVersion:1,androidMedia:false,
    numbers:{...palaceConfig.numbers,stereo:true,trios:1}},'Android',{phone,media});
  g.document.hidden=true;
  await g.at(0);await g.at(0);
  assert.equal(g.controls.androidMedia,true);
  assert.equal(g.controls.phone,true);
  assert.equal(g.el('android-output').hidden,true);
  assert.equal(g.el('lock-adapt').hidden,true);
  assert.match(g.el('lock-progress').textContent,/Android audio/);
  assert.equal(device.probes,0,'A reusable triadic vocabulary has no transient PCM to probe');
  for(const seconds of [301,901,2701,4501]){
    assert.ok(media[0].buffered()>seconds);
    device.played=seconds*48000;
    send(1,'tick');await cycle();
    assert.equal(media[0].time(),seconds);
    assert.ok(media[0].buffered()>=Math.min(seconds+2300,6300));
  }
  send(1,'pause');
  assert.deepEqual(device.closed,[1]);
  send(1,'play');await cycle();
  assert.equal(device.id,2);
  assert.ok(media[1].buffered()>1700);
  send(1,'stop');assert.deepEqual(device.finished,[]);
  send(2,'stop');assert.deepEqual(device.finished,[2]);
});

test('APK pauses sentence lookahead at its transient memory bound and refills on a native tick',async()=>{
  const phone=require('./worlds-bridge-fixture.cjs').phone(),{device,send}=phone;
  const submit=device.submit;
  device.submit=function(...args){
    if(!this.queue.length)this.transient=11*1024*1024;
    return submit.apply(this,args);
  };
  const media=[];
  const g=liveGame({...trioConfig,duration:6,stereo:false},'Android',{phone,media});
  await g.at(0);
  const initial=media[0].buffered();
  assert.ok(initial>0&&initial<5);
  assert.equal(media[0].backpressured,true);
  device.transient=0;
  send(1,'tick');await cycle();
  assert.ok(media[0].buffered()>=360);
  assert.equal(device.queue.at(-1).last,true);
  send(1,'stop');
  assert.deepEqual(device.finished,[1]);
});

test('APK uses the native clock for a spoken triadic palace between two manual Worlds rounds',async()=>{
  const phone=require('./worlds-bridge-fixture.cjs').phone(),{device,send}=phone;
  const media=[];
  const g=liveGame({...palaceConfig,n:1,stereo:false,voice:'off',guide:'off',cadence:'manual',
    count:1,trialsPerRound:1,loci:30,duration:0,
    numbers:{...palaceConfig.numbers,stereo:true,trios:1}},'Android',{phone,media});
  await g.at(0);
  assert.equal(device.id,0);
  g.press('advance');await cycle();
  assert.equal(device.id,1);
  assert.equal(media[0].buffered(),1800);
  assert.equal(g.el('master').hidden,false,'spoken Loci needs a master even with text-only premises');
  const slider=g.el('volume');
  slider.value='175';
  g.el('app').oninput({target:slider});slider.onchange();
  g.el('mute').onclick();g.el('mute').onclick();
  assert.deepEqual(device.masters,[[1,1.75],[1,0],[1,1.75]]);
  assert.equal(device.id,1,'master must not rebuild a buffered palace');
  assert.equal(media[0].buffered(),1800);
  device.played=1800*48000;
  send(1,'tick');await cycle();
  assert.match(g.el('trial').innerHTML,/Round 2/);
  assert.match(g.el('trial').innerHTML,/Compare with trial 1/);
  assert.equal(g.history()[0].numbers.heard,360);
  assert.deepEqual(device.finished,[1]);
  assert.equal(g.controls.streaming,false);
  g.press('advance');await cycle();
  assert.equal(device.id,2);
  send(2,'stop');assert.deepEqual(device.finished,[1,2]);
});

test('Changing speed rebuilds only unfinished speech on both buffered transports, including a paused change',async()=>{
  for(const android of [false,true]){
    const media=[],tempo=[],phone=android?require('./worlds-bridge-fixture.cjs').phone():null;
    const g=liveGame({...trioConfig,prefix:true,rate:1,premiseSpeeds:{single:.9,trio:.5}},'Android',{media,phone,tempo});
    await cycle();
    assert.deepEqual(tempo,[.5]);
    const first=g.output[1].trial;
    if(phone){phone.device.played=72000;phone.send(1,'tick')}
    else{media[0].at=1.5;media[0].onTick()}
    await cycle();
    const queued=g.output.length;
    g.el('premise-slower').onclick();await cycle();
    assert.deepEqual(tempo,[.5,.45]);
    assert.equal(g.output[queued].trial,first);
    assert.equal(g.saved().premiseSpeeds.single,.9);
    assert.equal(g.saved().premiseSpeeds.trio,.45);
    assert.equal(g.saved().rate,1);
    assert.equal(g.saved().prefix,true);
    assert.ok(g.output.slice(0,queued).every(t=>t.cancelled));
    if(phone)phone.send(2,'pause');else g.actions.pause();
    g.el('premise-rate').value='.25';g.el('premise-rate').onchange();
    assert.equal(g.el('premise-slower').disabled,true);
    assert.match(g.el('trial').innerHTML,/Paused/);
    assert.deepEqual(tempo,[.5,.45]);
    const before=g.output.length;
    if(phone)phone.send(2,'play');else g.actions.play();
    await cycle();
    assert.deepEqual(tempo,[.5,.45,.25]);
    assert.equal(g.output[before].trial,first);
    if(phone)phone.send(3,'stop');else g.actions.stop();
    assert.equal(g.history()[0].total,1);
  }
});

test('Setup retains independent headphone and single speeds and migrates a custom old narration pace',async()=>{
  const g=liveGame({...trioConfig,rate:.75},'Android');
  await cycle();
  assert.equal(g.el('premise-rate').value,'0.75');
  g.press('back');
  const setup=g.el('app');
  function toggle(){
    const stereo=g.el('stereo');
    stereo.checked=!stereo.checked;
    setup.oninput({target:stereo});
  }
  setup.onclick({target:{closest:()=>({dataset:{tempo:'0.4'}})}});
  assert.equal(g.el('premise-rate').value,'0.4');
  toggle();
  assert.equal(g.el('premise-rate').value,'0.75');
  g.el('premise-faster').onclick();
  assert.equal(g.el('premise-rate').value,'0.8');
  toggle();
  assert.equal(g.el('premise-rate').value,'0.4');
  assert.deepEqual(g.saved().premiseSpeeds,{single:.8,trio:.4});
  assert.equal(g.saved().rate,.75);
});

test('Manual playback drops the old buffer and keeps the same premise when retimed',async()=>{
  const tempo=[];
  const g=liveGame({...trioConfig,cadence:'manual'},'',{prepareTrial:async(trial,options)=>{
    tempo.push(options.premiseRate);
    return {trial,duration:1/options.premiseRate};
  }});
  await cycle();
  assert.equal(tempo[0],.65);
  g.el('premise-rate').value='0.5';g.el('premise-rate').onchange();
  await cycle();
  assert.deepEqual(tempo,[.65,.5]);
  assert.equal(g.output[0].cancelled,true);
  assert.equal(g.output[1].trial,g.output[0].trial);
  assert.equal(g.output[1].duration,2);
  g.actions.stop();
});

test('Pentagon compares only the N-back pair, carries the same worlds and treats a ring as one spoken premise',()=>{
  for(const n of [1,2,5,20])for(const probability of [0,100])for(const carry of [true,false]){
    const config={pentagon:true,n,probability,carry,count:1,directions:16,trialsPerRound:n+2,
      prefix:true,suffix:true,mode:'shuffle',key:game.letterKey};
    const previous=game.createRound(config);
    const following=game.createRound(config,previous.map(e=>e.trial));
    const all=previous.concat(following);
    for(const [i,e] of all.entries()){
      assert.equal(e.target,carry||i%config.trialsPerRound>=n?all[i-n]?.trial:undefined);
      assert.equal(game.lines(e.trial).length,1);
      assert.equal(e.trial.numberPrefixes.length,1);
      assert.equal(e.trial.numberSuffixes.length,1);
      const review=game.summary(e,i+1,n);
      assert.equal(review.pentagon,true);
      if(!e.target){assert.equal(review.match,undefined);continue}
      assert.equal(review.match,!!probability);
      assert.equal(review.against,i+1-n);
      assert.equal(e.worlds[review.bridge],all[i-n].worlds[review.bridge]);
      assert.ok(review.Before&&review.After);
      assert.equal(review.direction.length,probability?2:1);
      assert.equal(e.trial.directionResolution,16);
      if(review.match)for(const d of review.deductions)assert.equal(d.paths.reduce((n,p)=>n+p.letters.length-1,0),5);
    }
  }
});

test('Pentagon and classic sessions cannot accidentally compare across modes',()=>{
  const config={n:1,probability:50,carry:true,mode:'free',count:1,directions:4};
  const normal=game.planRound(config);
  normal.ensure(2);
  const rings=game.planRound({...config,pentagon:true},normal.history());
  assert.equal(rings.ensure(0).target,undefined);
  assert.equal(rings.ensure(1).target,rings.ensure(0).trial);
  assert.equal(game.planRound(config,rings.history()).ensure(0).target,undefined);
});

test('Sphere keeps a shared mechanism through all nine comparisons and only uses the immediately preceding trial',()=>{
  for(const mode of ['key','free','shuffle']){
    const config={pentagon:true,sphere:true,sphereRound:'A',mode,key:scope.Sphere.worlds};
    const entries=game.createRound(config);
    assert.equal(entries.length,10);
    const assigned=new Map();
    for(const [i,entry] of entries.entries()){
      assert.equal(entry.target,entries[i-1]?.trial);
      assert.equal(entry.trial.reseed,undefined);
      for(const l of entry.trial.letters){
        if(assigned.has(l))assert.equal(entry.worlds[l],assigned.get(l));
        else {
          if(mode==='key')assert.equal(entry.worlds[l],scope.Sphere.worlds[l]);
          if(mode==='free'){
            assert.equal(entry.worlds[l],'');
            entry.worlds[l]='Pattern in '+l;
          }
          assigned.set(l,entry.worlds[l]);
        }
      }
      const r=game.summary(entry,i+1,1);
      assert.equal(r.lines.length,1);
      assert.ok(!r.lines[0].includes(','));
      if(i)assert.equal(r.against,i);
    }
    assert.equal(new Set(assigned.values()).size,26);
  }
});

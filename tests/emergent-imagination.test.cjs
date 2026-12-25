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
for(const file of ['relations.js','davinci.js']) {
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

function screenOffGame() {
  // Exercise the real mono MP3 encoder and timeline with known clip lengths.
  // Real recorded audio is decoded by the browser in the full game.
  const env=vm.createContext({crypto:webcrypto,Blob,performance,setTimeout,DOMException,
    OfflineAudioContext:class {}, __relationalSpeech:{
      sessionDecoder:()=>({}), premiseBoostGain:v=>v,
      encoderBytes:()=>fs.readFileSync(path.join(root,'mp3-encoder.wasm')),
      guideSamples:async()=>new Float32Array(16000),
      buildTrialSequence:async()=>({sampleRate:16000,samples:new Float32Array(8000),segments:[]})
    }});
  env.window=env;
  for(const file of ['relations.js','davinci.js','lock-session.js'])
    vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),env,{filename:file});
  return env.CrossDomainTrack;
}
const screenSettings={n:11,trialsPerRound:110,count:1,directions:4,mode:'free',carry:true,probability:60,
  volume:80,voice:'recorded',rate:1,cadence:'after',interval:0,duration:2,loci:1,guide:'heart'};

test('One MP3 covers all 110 trials, the entire palace and carry into the next round',async()=>{
  const game=screenOffGame(), updates=[];
  const {events,file,duration,total}=await game.build(screenSettings,{},new AbortController().signal,x=>updates.push(x));
  assert.equal(duration,120);
  assert.equal(total,118);
  assert.equal(events[109].number,110);
  assert.equal(events[109].speechEnd,55);
  assert.equal(game.eventAt(events,55).loci,true);
  assert.equal(events[110].speechEnd,56);
  assert.equal(game.eventAt(events,115.99).end,116);
  const next=game.eventAt(events,116);
  assert.equal(next.round,2);
  assert.equal(next.number,1);
  assert.equal(next.entry.target,events[99].entry.trial);
  assert.equal(updates.at(-1),1);
  assert.equal(file.type,'audio/mpeg');
  assert.ok(Math.abs(file.size/5000-duration)<.15);
  const bytes=new Uint8Array(await file.arrayBuffer());
  // Each MPEG-2 Layer III frame at 40 kbps, 16 kHz is exactly 180 bytes.
  assert.equal(bytes.length%180,0);
  for(let offset=0;offset<bytes.length;offset+=180) {
    assert.equal(bytes[offset],255);
    assert.equal(bytes[offset+1]&254,242);
    assert.equal(bytes[offset+2]&252,88);
  }
});

test('Screen-off timing uses the selected clock, stops at the time limit and respects cancellation',async()=>{
  const game=screenOffGame();
  for(const [cadence,second] of [['after',5.5],['starts',5]]) {
    const opts={...screenSettings,cadence,interval:5,duration:1,guide:'off',trialsPerRound:999999};
    const {events,duration}=await game.build(opts,{},new AbortController().signal,()=>{});
    assert.equal(events[1].start,second);
    assert.equal(events.at(-1).end,60);
    assert.equal(duration,60);
    assert.ok(!events.some(x=>x.loci));
  }
  const abort=new AbortController();
  abort.abort();
  await assert.rejects(game.build(screenSettings,{},abort.signal,()=>{}),{name:'AbortError'});
  for(const patch of [{voice:'device'},{voice:'off'},{guide:'device'},{mode:'key',readKey:true},{volume:0},{cadence:'manual'}])
    assert.ok(game.requirement({...screenSettings,...patch}));
});

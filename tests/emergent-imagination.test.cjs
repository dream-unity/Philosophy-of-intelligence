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

// Run the normal Start handler with a deterministic audio clock. No interval,
// timeout, onended or animation callback fires unless the test asks it to.
function liveGame(settings,userAgent=''){
  const elements=new Map(),output=[],actions={},noop=()=>{};
  let time=0,tick,history;
  function el(id){
    if (!elements.has(id)) elements.set(id,{id,value:'',validity:{valid:true},style:{},
      classList:{toggle:noop},addEventListener:noop,setAttribute:noop,replaceChildren:noop,
      querySelector:el,append:noop,before:noop});
    return elements.get(id);
  }
  const player={prepare:async()=>true,beginPlayback:noop,resumePlayback:noop,pausePlayback:noop,
    release:noop,setPremiseVolume:noop,audioTime:()=>time,
    prepareTrial:async()=>({duration:1}),prepareGuide:async()=>({duration:2,guide:true}),
    cancel:()=>{for(const item of output)item.cancelled=true},
    schedulePrepared(buffer,{when}){
      const ticket={...buffer,startTime:when,endTime:when+buffer.duration,finished:new Promise(noop)};
      output.push(ticket);
      return ticket;
    }};
  const env=vm.createContext({crypto:webcrypto,performance:{now:()=>time*1000},
    document:{getElementById:el,addEventListener:noop,querySelectorAll:()=>[]},
    navigator:{userAgent,mediaSession:{setActionHandler:(k,v)=>actions[k]=v}},
    localStorage:{getItem:()=>JSON.stringify({settings}),setItem:(key,v)=>{history=JSON.parse(v).log}},
    Option:class{},scrollTo:noop,addEventListener:noop,clearInterval:noop,
    setInterval:fn=>{tick=fn},setTimeout:noop,clearTimeout:noop,
    __relationalSpeech:{createPlayer:()=>player,preload:noop,preloadGuide:noop,RATES:[1]}});
  env.window=env;
  for(const name of ['relations.js','davinci.js','cross-domain.js'])
    vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),env,{filename:name});
  el('options').onsubmit({preventDefault:noop});
  return {el,actions,output,history:()=>history,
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

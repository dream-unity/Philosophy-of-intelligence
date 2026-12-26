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
const data = {...load(source('speech/sentience-numbers.js')),
  trios:['left','centre','right'].map(lane=>load(source('speech/trio-'+lane+'.js')))};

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

test('The baritone reads every solo and centre digit at identical gain and preserves all solo slots',()=>{
  const centre=data.trios[1];
  assert.equal(centre.voice,'Gentle baritone');
  assert.equal(centre.sampleRate,data.sampleRate);
  const backup={...data,trios:[]};
  for(const rate of Object.keys(audio.RATES)) {
    for(let digit=1;digit<=9;digit++){
      const word=audio.decodeLane(data,rate,1,digit);
      const solo=audio.decodeClip(data,rate,digit);
      const original=audio.decodeClip(backup,rate,digit);
      assert.equal(solo.length,original.length);
      assert.equal(solo.length,data.frames[rate][digit]);
      assert.ok(word.length<=solo.length);
      assert.deepEqual(solo.subarray(0,word.length),word);
      assert.ok(solo.subarray(word.length).every(x=>x===0));
      assert.equal(audio.decodeClip(data,rate,digit),solo);
      assert.equal(word[0],0);
      assert.equal(word.at(-1),0);
      let energy=0,peak=0;
      for(const x of word){energy+=x*x;peak=Math.max(peak,Math.abs(x))}
      const rms=Math.sqrt(energy/word.length);
      assert.ok(rms>.055 && rms<.14 && peak<=.75, rate+' '+digit+' level');
      // Ensure an unavailable centre file still leaves playable solo speech.
      assert.ok(original.some(x=>Math.abs(x)>.1));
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
async function session({listening=true,n=11,minutes='open',speech=true,stereo=false,trios=1,rule='any',android=false,liveMedia=false,phone}={}){
  const nodes={},events={},actions={},sources=[];
  let seconds=0,ctx,device;
  const values={n,trios,rule,count:1,response:2,probability:35,interference:75,volume:.8,
    rate:'ultra-fast',spacing:'ultra-fast',session:minutes,'number-seconds':1.25};
  const document={
    hidden:false,addEventListener:(name,fn)=>events[name]=fn,
    getElementById:id=>nodes[id]??={value:values[id],checked:id==='stereo'?stereo:id==='speak'?speech:id==='number-listening'&&listening,
      addEventListener(){},reportValidity:()=>true,style:{},classList:{add(){},remove(){},toggle(){}}}
  };
  const link={connect(){},disconnect(){}};
  const audioSession={
    type:'auto',state:'active',
    addEventListener:(name,fn)=>{events.audioFocus=fn},
    removeEventListener:()=>{events.audioFocus=null}
  };
  class HandsetAudio{
    constructor(){device=this;this.paused=true}
    play(){this.paused=false;this.onplay?.();return Promise.resolve()}
    pause(){this.paused=true;this.onpause?.()}
  }
  class Context{
    constructor(){ctx=this;this.state='running'}
    get currentTime(){return seconds}
    createGain(){return {...link,gain:{}}}
    createMediaStreamDestination(){
      return {...link,stream:{active:true,getTracks:()=>[],getAudioTracks:()=>[]}};
    }
    createBuffer(channels,size,rate){return {channels,duration:size/rate,getChannelData:()=>new Float32Array(size)}}
    createBufferSource(){
      return {...link,start(at){this.at=at;sources.push(this)},stop(){this.cancelled=true}};
    }
    async close(){this.state='closed'}
  }
  // Fake the media transport with a separate playhead. No page timers,
  // Web Audio sample clock or callbacks run between calls to playTo().
  const outlets=[];
  const trainer=game.createTrainer({
    WorldsLive:liveMedia&&{open(options){
      const buffer={
        options, end:0,final:false,words:[],stopped:false,t:0,
        push(key,pcm,hz,at,gain,lane){
          if(this.stopped||this.final||at<this.end)throw Error('stale or overlapping');
          this.words.push({key,pcm,hz,at,gain,lane,end:at+pcm.length/hz});
        },
        commit(end,final=false){
          if(this.stopped||this.final||end<=this.end)throw Error('invalid commit');
          this.final=final;this.end=end;
          if(this.words.slice(-3).some(x=>x.end>end))throw Error('partial voice');
        },
        time(){return this.t},
        buffered(){return this.end},
        close(){if(this.stopped)throw Error('repeated close');this.stopped=true}
      };
      outlets.push(buffer);
      return buffer;
    }},
    document,addEventListener(){},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},
    Date:{now:()=>seconds*1000},Math:{random:()=>.423},AudioContext:Context,
    Audio:HandsetAudio,
    navigator:{audioSession,userAgent:android?'Android':'',mediaSession:phone?undefined:{setActionHandler:(key,fn)=>actions[key]=fn}},
    ...phone?.child,
    __numberSpeechAudio:audio,__numberSpeechData:data
  });
  trainer.start();
  await new Promise(resolve=>setImmediate(resolve));
  return {trainer,state:trainer.state,actions,sources,nodes,outlets,
    get outlet(){return outlets.at(-1)},
    playTo(t){
      const current=outlets.at(-1);
      assert.equal(current.stopped,false);assert.ok(t<=current.end+.25);
      current.t=t;current.options.onTick();
    },
    get context(){return ctx},get device(){return device},
    focus(state){audioSession.state=state;events.audioFocus?.()},
    visibility(hidden,t=seconds){seconds=t;document.hidden=hidden;events.visibilitychange()},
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


test('Three-way speech preserves all 189 readings, shared onsets, side isolation, centre balance and headroom',()=>{
  assert.equal(audio.trioAvailable(data),true);
  for(const rate of Object.keys(audio.RATES)){
    const s=game.normaliseSettings({rate,stereo:true,trios:3,spacing:'fast',leftLevel:110,centreLevel:110,rightLevel:110});
    for(let k=0;k<9;k+=3){
      const values=Array.from({length:9},(_,i)=>1+(k+Math.floor(i/3)+i%3)%9);
      const seq=audio.buildSequence(values,s,data);
      const solos=[0,1,2].map(solo=>audio.buildSequence(values,{...s,solo},data));
      let cursor=5600;
      for(let j=0;j<9;j+=3){
        let last=cursor;
        for(let lane=0;lane<3;lane++){
          const {start,end}=seq.segments[j+lane];
          assert.equal(start,cursor);
          const raw=audio.decodeLane(data,rate,lane,values[j+lane]);
          assert.equal(end-start,raw.length);
          assert.ok(raw.some(x=>Math.abs(x)>.1));
          assert.ok(Math.abs(raw[0])<.001&&Math.abs(raw.at(-1))<.001);
          last=Math.max(last,end);
        }
        cursor=last+1920;
      }
      assert.equal(seq.samples.length,cursor-1920+1600);
      for(let i=0;i<seq.samples.length;i++){
        if(solos[0].right[i]!==0||solos[2].samples[i]!==0||
           solos[1].right[i]!==solos[1].samples[i]||
           Math.abs(seq.samples[i]-solos[0].samples[i]-solos[1].samples[i])>1e-6||
           Math.abs(seq.right[i]-solos[2].right[i]-solos[1].right[i])>1e-6||
           !(Math.abs(seq.samples[i])<.98&&Math.abs(seq.right[i])<.98))assert.fail(rate+' at frame '+i);
      }
    }
  }
});

test('Standalone trio trials keep one N-back index, accept each ear once and protect partial headset answers',async()=>{
  const {trainer,state,sources,advance,actions,visibility}=await session({n:1,listening:false,stereo:true,trios:2,rule:'individual'});
  assert.equal(state.current.values.length,6);
  assert.equal(state.current.scored,false);
  assert.ok(sources.length>2&&sources.every(o=>o.buffer.channels===2));
  const end=src=>src.at+src.buffer.duration+.07;
  advance(end(sources[1]));
  const current=state.current;
  assert.deepEqual([...current.target],[...state.trials[0].values]);
  assert.equal(state.score.shown,2);
  trainer.answer(current.laneMatches[1],1);
  trainer.answer(!current.laneMatches[1],1);
  const press=lane=>(state.current.laneMatches[lane]?actions.nexttrack:actions.previoustrack)();
  press(0);
  assert.equal(state.awaiting,true);
  press(2);
  assert.equal(state.score.correct,3);
  assert.equal(state.awaiting,false);
  const follow=sources.filter(o=>!o.cancelled);
  visibility(true);
  advance(end(follow[0]));
  assert.deepEqual([...state.current.target],[...current.values]);
  press(0);
  advance(follow[1].at+.1);
  assert.equal(state.score.correct,4);
  assert.equal(state.score.scored,4);
  assert.equal(state.score.omissions,0);
  trainer.stop();
});


test('The native fallback covers a twelve-minute lock with reusable speech and the exact same 11-back history',async()=>{
  for(const stereo of [false,true]){
    const opts={android:true,stereo,n:11};
    const locked=await session(opts),visible=await session(opts);
    assert.equal(locked.trainer.live.route,'media');
    locked.visibility(true);
    const active=locked.sources.filter(src=>!src.cancelled);
    const reserve=active.filter(src=>src.at>=120);
    assert.ok(active.at(-1).at>718);
    assert.ok(active.length<=722);
    assert.ok(reserve.every(src=>src.buffer.channels===(stereo?2:1)));
    assert.ok(new Set(reserve.map(src=>src.buffer)).size<reserve.length);
    for(let i=0;i<active.length-1;i++)assert.ok(active[i].at+active[i].buffer.duration<=active[i+1].at+.0001);
    for(let i=0;i<=569;i++)visible.advance(i*1.25+.1);
    locked.advance(569*1.25+.1);
    assert.equal(locked.state.heard,569);
    assert.equal(locked.state.trials.length,11);
    assert.equal(locked.state.current.scored,true);
    assert.deepEqual(locked.state.trials,visible.state.trials);
    locked.actions.pause();
    assert.ok(active.every(src=>src.cancelled));
    locked.trainer.stop();visible.trainer.stop();
  }
});

test('Android output interruption replays an incomplete trio without changing the trial or undoing a real pause',async()=>{
  const run=await session({stereo:true,android:true,n:1,trios:2,listening:false,rule:'individual'});
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  run.visibility(true);
  run.advance(.5);
  const trial=run.state.current;
  const device=run.device;
  device.pause();
  await settle();
  assert.equal(device.paused,false);
  assert.equal(run.state.paused,false);
  assert.equal(run.state.current,trial);
  assert.equal(run.state.presented,1);
  assert.equal(run.sources.find(src=>!src.cancelled).at,.5);
  run.actions.pause();
  assert.equal(run.state.paused,true);
  assert.equal(device.paused,true);
  run.advance(420);run.visibility(false);run.visibility(true);
  await settle();
  assert.equal(device.paused,true);
  assert.equal(run.state.paused,true);
  assert.equal(run.state.presented,1);
  run.actions.play();await settle();
  assert.equal(run.state.paused,false);
  assert.equal(run.state.current,trial);
  const next=run.sources.filter(src=>!src.cancelled)[1];
  run.advance(next.at+next.buffer.duration+.07);
  const expected=run.state.current;
  assert.equal(run.state.awaiting,true);
  run.trainer.answer(expected.laneMatches[0],0);
  device.pause();await settle();
  assert.equal(run.state.current,expected);
  for(const lane of [1,2])run.trainer.answer(expected.laneMatches[lane],lane);
  assert.equal(run.state.score.correct,3);
  assert.equal(run.state.score.shown,2);
  run.trainer.stop();
  assert.equal(run.actions.play,null);
});

test('An unreported Android pause freezes both the heard count and the clock until the same trial resumes',async()=>{
  for(const stereo of [false,true]){
    const run=await session({stereo,android:true,minutes:5});
    run.visibility(true);
    run.advance(5.1);
    const trial=run.state.current,heard=run.state.heard,device=run.device;
    device.paused=true; // No onpause, even though the Web Audio clock advances.
    run.advance(355);
    await settle();
    assert.equal(run.state.paused,false);
    assert.equal(device.paused,false);
    assert.equal(run.state.current,trial);
    assert.equal(run.state.heard,heard);
    assert.ok(Math.abs(run.trainer.live.elapsed()-5100)<.01);
    assert.equal(run.sources.find(src=>!src.cancelled).at,355);
    device.onpause(); // A deferred event must not rejoin a healthy output.
    assert.equal(run.trainer.live.route,'media');
    device.paused=true;
    run.advance(356);
    await settle();
    assert.equal(run.trainer.live.route,'direct');
    assert.equal(run.state.current,trial);
    assert.equal(run.state.heard,heard);
    run.trainer.stop();
  }
});

test('Unlock can be the first callback after a lost native pause without losing a partially answered trio',async()=>{
  const run=await session({android:true,stereo:true,n:1,listening:false,rule:'individual'});
  run.visibility(true);
  run.advance(run.sources[1].at+run.sources[1].buffer.duration+.56);
  const trial=run.state.current;
  run.trainer.answer(trial.laneMatches[0],0);
  const when=run.trainer.live.elapsed();
  run.device.paused=true;
  run.visibility(false,660);
  await settle();
  assert.equal(run.state.current,trial);
  assert.equal(run.state.awaiting,true);
  assert.ok(Math.abs(run.trainer.live.elapsed()-when)<.01);
  assert.deepEqual(Array.from(trial.answers),[trial.laneMatches[0],null,null]);
  for(const lane of [1,2])run.trainer.answer(trial.laneMatches[lane],lane);
  assert.equal(run.state.score.correct,3);
  assert.equal(run.state.score.shown,2);
  run.trainer.stop();
});

test('A repeatedly interrupted Android stream moves to direct output only once',async()=>{
  const run=await session({android:true,stereo:true});
  run.visibility(true);
  const device=run.device,trial=run.state.current;
  for(let i=0;i<2;i++){
    device.pause();
    await new Promise(resolve=>setImmediate(resolve));
  }
  assert.equal(run.trainer.live.route,'direct');
  assert.equal(run.state.paused,false);
  assert.equal(run.state.current,trial);
  assert.equal(run.state.presented,1);
  assert.equal(device.srcObject,null);
  run.trainer.stop();
});


test('Lost audio focus freezes the game until focus returns and preserves explicit pauses',async()=>{
  const run=await session({android:true,stereo:true});
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  run.visibility(true);
  run.advance(.5);
  const first=run.state.current;
  run.focus('interrupted');
  run.device.pause();
  run.advance(330);
  assert.equal(run.state.focusLost,true);
  assert.equal(run.trainer.live.elapsed(),500);
  assert.equal(run.state.presented,1);
  run.focus('active');await settle();
  assert.equal(run.state.focusLost,false);
  assert.equal(run.state.current,first);
  assert.equal(run.state.presented,1);
  assert.equal(run.device.paused,false);
  run.focus('interrupted');
  run.actions.pause();
  run.focus('active');await settle();
  assert.equal(run.state.paused,true);
  assert.equal(run.device.paused,true);
  run.trainer.stop();
});

test('A stationary Android consumer clock fails over without treating late JS timers as an audio fault',async()=>{
  const run=await session({android:true,stereo:true,trios:2});
  run.visibility(true);
  run.device.currentTime=.1;run.advance(.1);
  run.device.currentTime=350;run.advance(350);
  assert.equal(run.trainer.live.route,'media');
  run.advance(352);assert.equal(run.trainer.live.route,'media');
  run.advance(354.1);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(run.trainer.live.route,'direct');
  assert.equal(run.state.paused,false);
  run.trainer.stop();
});


test('Android focus recovery restores the response feedback and the remaining countdown',async()=>{
  const run=await session({android:true,n:1,stereo:true,listening:false});
  run.advance(run.sources[1].at+run.sources[1].buffer.duration+.56);
  assert.equal(run.state.awaiting,true);
  const previous=run.nodes.feedback.textContent;
  run.focus('interrupted');
  assert.equal(run.nodes.feedback.textContent,'WAITING FOR AUDIO');
  assert.equal(run.nodes.timerbar.style.transition,'none');
  assert.ok(Math.abs(run.state.remaining-1500)<.001);
  run.advance(350);
  run.focus('active');await new Promise(resolve=>setImmediate(resolve));
  assert.equal(run.nodes.feedback.textContent,previous);
  assert.notEqual(run.nodes.timerbar.style.transition,'none');
  assert.ok(Math.abs(run.state.remaining-1500)<.001);
  run.trainer.stop();
});

const mediaSession=options=>session({android:true,liveMedia:true,...options});
const settle=()=>new Promise(r=>setImmediate(r));

test('A simulated 36-minute media-clock jump preserves 11-back memory with every page timer stopped',async()=>{
  for(const stereo of [true,false]){
    const r=await mediaSession({stereo,n:11});
    r.visibility(true);
    assert.equal(r.trainer.live.route,'buffered');
    assert.equal(r.context,undefined);
    const o=r.outlet;
    assert.equal(o.options.channels,stereo?2:1);
    assert.equal(o.options.volume,.8);
    assert.equal(o.final,false);
    assert.ok(o.end>=2400);
    const width=stereo?3:1;
    const values=i=>o.words.slice(i*width,(i+1)*width).map(word=>+word.key.slice(-1));
    for(const [i,w] of o.words.entries()){
      assert.ok(Math.abs(Math.floor(i/width)*1.25+.35-w.at)<.00001);
      assert.equal(w.lane,stereo?i%3:1);
      assert.equal(w.gain,stereo?[.64,.46,.64][i%3]:1);
      const digit=+w.key.slice(-1);
      assert.equal(w.pcm,stereo?audio.decodeLane(data,'ultra-fast',i%3,digit):audio.decodeClip(data,'ultra-fast',digit));
    }
    r.playTo(2200.01);
    assert.equal(r.state.heard,1760);
    assert.equal(r.state.presented,1761);
    assert.deepEqual([...r.state.current.target],values(1760-11));
    assert.deepEqual([...r.state.current.values],values(1760));
    assert.equal(r.trainer.live.route,'buffered');
    assert.equal(r.trainer.live.elapsed(),2200010);
    r.advance(3600);
    assert.equal(r.trainer.live.elapsed(),2200010);
    assert.ok(o.end>=2200+2400);
    r.visibility(false);
    assert.ok(r.nodes['number-background'].textContent.includes('buffered'));
    assert.equal(r.nodes['number-background'].hidden,false);
    r.trainer.stop();
    assert.equal(o.stopped,true);
    assert.equal(r.actions.seekto,null);
    assert.equal(r.nodes['number-background'].hidden,true);
  }
});

test('A six-trio, one-index trial preserves exact onsets and replays the unfinished prompt after Pause',async()=>{
  const r=await mediaSession({stereo:true,trios:6});
  const o=r.outlet;
  const trial=r.state.current;
  const seq=audio.buildSequence(trial.values,r.state.settings,data);
  for(const [i,s] of seq.segments.entries()){
    assert.equal(o.words[i].lane,s.lane);
    assert.equal(o.words[i].at,s.start/seq.sampleRate);
    assert.ok(Math.abs(o.words[i].end-s.end/seq.sampleRate)<.00001);
  }
  r.playTo(.8);
  r.actions.pause();
  assert.equal(o.stopped,true);
  assert.equal(r.state.paused,true);
  o.options.onPause();
  o.options.onError();
  o.options.onTick();
  assert.equal(r.state.paused,true);
  assert.equal(r.state.presented,1);
  r.actions.play();await settle();
  assert.equal(r.state.paused,false);
  assert.equal(r.state.current,trial);
  assert.deepEqual(r.outlet.words.slice(0,18),o.words.slice(0,18));
  r.playTo(seq.duration+.08);
  assert.equal(r.state.heard,1);
  assert.equal(r.state.presented,2);
  r.trainer.stop();
});

test('Scored audio retains partial answers, shortens response waits and never scores the same trio twice',async()=>{
  const r=await mediaSession({stereo:true,rule:'individual',n:1,listening:false});
  const o=r.outlet;
  const last=idx=>Math.max(...o.words.slice(idx*3,idx*3+3).map(w=>w.end));
  const expected=o.words.slice(6,9).map(w=>w.key);
  r.playTo(last(1)+.25);
  const trial=r.state.current;
  const press=idx=>(trial.laneMatches[idx]?r.actions.nexttrack:r.actions.previoustrack)();
  assert.equal(r.state.awaiting,true);
  press(0);
  assert.equal(r.outlet,o);
  r.actions.pause();r.actions.play();await settle();
  assert.equal(r.state.awaiting,true);
  assert.equal(r.state.current,trial);
  r.playTo(.08);
  press(1);press(2);press(2);await settle();
  assert.equal(r.state.awaiting,false);
  assert.equal(r.state.score.correct,3);
  assert.equal(r.state.score.shown,2);
  assert.equal(r.state.score.scored,3);
  assert.ok(r.outlet.end<25);
  assert.ok(Math.abs(r.outlet.words[0].at-.8)<.00001);
  assert.deepEqual(r.outlet.words.slice(0,3).map(w=>w.key),expected);
  r.playTo(.46);
  assert.equal(r.state.score.shown,3);
  assert.deepEqual([...r.state.current.target],[...trial.values]);
  r.trainer.stop();
});

test('Live transport error rejoins Web Audio at the unfinished trial and ignores stale callbacks',async()=>{
  const r=await mediaSession({stereo:true});
  const o=r.outlet;
  // The first callback after the player advanced was a decoder error.
  o.t=4.05;
  const expected=o.words.slice(9,12).map(word=>+word.key.slice(-1));
  o.options.onError();await settle();
  assert.equal(r.trainer.live.route,'buffered');
  assert.equal(r.outlets.length,2);
  assert.deepEqual([...r.state.current.values],expected);
  assert.equal(r.state.presented,4);
  // A second failure at startup falls back instead of looping forever.
  r.outlet.options.onError();await settle();
  assert.equal(r.trainer.live.route,'media');
  assert.equal(r.outlets.length,2);
  assert.equal(r.state.presented,4);
  assert.equal(r.state.paused,false);
  assert.deepEqual([...r.state.current.values],expected);
  assert.equal(o.stopped,true);
  o.options.onError();o.options.onPause();
  assert.equal(r.state.paused,false);
  assert.ok(r.sources.length>2);
  r.advance(1.22);
  assert.equal(r.state.heard,4);
  assert.equal(r.state.presented,4);
  r.trainer.stop();
});

test('The final trio rings out before session teardown, even after deferred callbacks', async()=>{
  const r=await mediaSession({minutes:5,stereo:true,trios:6});
  r.visibility(true);
  const o=r.outlet;
  assert.equal(o.final,true);
  assert.ok(o.end>=300);
  assert.ok(o.words.at(-1).end<=o.end);
  r.playTo(o.end+.06);
  assert.equal(r.state.heard,o.words.length/18);
  assert.equal(r.state.running,false);
  assert.equal(r.trainer.live,null);
  assert.equal(o.stopped,true);
});

test('A running but frozen fallback clock reopens the device without timing out a hidden 11-back trial',async()=>{
  const r=await session({stereo:true,android:true});
  r.visibility(true);
  r.advance(310.1);
  const previous=r.context;
  const current=r.state.current,heard=r.state.heard;
  Object.defineProperty(previous,'currentTime',{get:()=>310.1});
  r.advance(625);
  await settle();
  assert.notEqual(previous,r.context);
  assert.equal(previous.state,'closed');
  assert.equal(r.state.current,current);
  assert.equal(r.state.heard,heard);
  assert.equal(r.state.paused,false);
  r.trainer.stop();
});

test('APK standalone triads refill through native callbacks with all browser timers stopped',async()=>{
  const phone=require('./worlds-bridge-fixture.cjs').phone(),{device,send}=phone;
  const run=await session({phone,android:true,stereo:true});
  run.visibility(true);await settle();
  assert.equal(run.context,undefined);
  assert.equal(device.title,'Sentience');
  for(const seconds of [301.25,901.25,2701.25,4501.25,6301.25]){
    assert.ok(device.queue.at(-1).until>seconds*48000);
    device.played=seconds*48000;
    send(1,'tick');await settle();
    assert.equal(run.state.heard,Math.floor(seconds/1.25));
    send(1,'tick');await settle();
    assert.ok(device.queue.at(-1).until>=(seconds+2399)*48000);
  }
  send(1,'pause');assert.equal(run.state.paused,true);
  assert.deepEqual(device.closed,[1]);
  send(1,'play');await settle();assert.equal(run.state.paused,false);
  assert.equal(device.id,2);
  send(1,'stop');assert.equal(run.state.running,true);
  run.visibility(false);
  assert.match(run.nodes['number-background'].textContent,/Android audio/);
  send(2,'stop');assert.equal(run.state.running,false);
  assert.deepEqual(device.finished,[2]);
});

test('APK finishes a timed sequence exactly at the final hardware frame after Pause',async()=>{
  for(let trios=1;trios<=6;trios++){
    const phone=require('./worlds-bridge-fixture.cjs').phone(),{device,send}=phone;
    const run=await session({phone,android:true,stereo:true,trios,minutes:5});
    run.visibility(true);await settle();
    device.played=1234567;
    send(1,'pause');send(1,'play');await settle();
    send(2,'tick');await settle();
    const final=device.queue.at(-1);
    assert.equal(final.last,true);
    device.played=final.until;
    send(2,'tick');await settle();
    assert.equal(run.state.running,false,'trios per sequence '+trios);
    assert.deepEqual(device.finished,[2]);
  }
});

test('APK retains an individual headphone answer across Pause and rejects stale track controls',async()=>{
  const phone=require('./worlds-bridge-fixture.cjs').phone(),{device,send}=phone;
  const run=await session({phone,android:true,stereo:true,rule:'individual',n:1,listening:false});
  run.visibility(true);await settle();
  const words=new Map(device.queue.flatMap(p=>p.words).map(([id,hz,bytes])=>
    [id,Math.round(Buffer.from(bytes,'base64').length/2/hz*48000)]));
  const second=device.queue.flatMap(p=>p.cues).slice(3,6);
  device.played=Math.max(...second.map(([id,start])=>start+words.get(id)))+12000;
  send(1,'tick');
  assert.equal(run.state.awaiting,true);
  const trial=run.state.current;
  const answer=(token,lane)=>send(token,trial.laneMatches[lane]?'nexttrack':'previoustrack');
  answer(1,0);
  send(1,'pause');send(1,'play');await settle();
  assert.equal(run.state.current,trial);
  device.played=3840;
  answer(1,2);answer(2,1);answer(2,2);answer(2,2);await settle();
  assert.equal(run.state.score.scored,3);
  assert.equal(run.state.score.correct,3);
  assert.equal(device.id,3);
  send(3,'tick');await settle();
  assert.ok(device.queue.at(-1).until>300*48000);
  send(3,'stop');
  assert.deepEqual(device.finished,[3]);
});

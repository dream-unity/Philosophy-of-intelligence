'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'../emergent-imagination');
const game=vm.createContext({atob,TextDecoder,Math,Float32Array,AbortController,setTimeout,clearTimeout,
  fetch:async resource=>{
    assert.equal(resource,'speech/small-digits.json');
    return new Response(fs.readFileSync(path.join(root,resource)));
  }});
game.window=game;
for(const file of ['relations.js','davinci.js','speech/cast.js','speech.js']){
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),game,{filename:file});
}
const trial=game.DaVinci.example(0,3,16,true).trial;

// A running audio graph does not imply that Android has begun consuming its
// media stream. Move both clocks independently without a real speaker or sleeps.
function phone({channels=2,throws=false}={}){
  let ms=0,id=0;
  const timers=new Map(),nodes=[],contexts=[],media=[],tracks=[],starts=[];
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  async function advance(amount){
    const until=ms+amount;
    await tick();
    for(;;){
      const next=[...timers.values()].sort((a,b)=>a.at-b.at)[0];
      if(!next||next.at>until)break;
      ms=next.at;timers.delete(next.id);next.fn();await tick();
    }
    ms=until;await tick();
  }
  class AudioNode {
    constructor(){nodes.push(this);this.outputs=new Set();this.gain={value:1};}
    connect(to){this.outputs.add(to);return to;}
    disconnect(){this.outputs.clear();}
  }
  class AudioContext {
    constructor(options={}){
      contexts.push(this);
      this.options=options;
      this.sampleRate=options.sampleRate||48000;
      this.destination={route:'direct'};
      this.state='suspended';
    }
    get currentTime(){return ms/1000;}
    addEventListener(type,fn){if(type==='statechange')this.listener=fn;}
    removeEventListener(type,fn){if(type==='statechange'&&fn===this.listener)this.listener=null;}
    async resume(){this.state='running';}
    async close(){this.state='closed';}
    createGain(){return new AudioNode();}
    createWaveShaper(){return new AudioNode();}
    createMediaStreamDestination(){
      const t={stopped:false,stop(){this.stopped=true;},getSettings:()=>({channelCount:channels})};
      tracks.push(t);
      const out=new AudioNode();
      out.route='media';out.stream={getTracks:()=>[t],getAudioTracks:()=>[t]};
      return out;
    }
    createBuffer(n,length,rate){
      const data=Array.from({length:n},()=>new Float32Array(length));
      return {numberOfChannels:n,length,sampleRate:rate,duration:length/rate,
        getChannelData:i=>data[i],copyToChannel:(x,i)=>data[i].set(x)};
    }
    createBufferSource(){
      const node=new AudioNode();
      node.playbackRate={value:1};
      node.start=when=>starts.push({when,node});
      node.stop=()=>{};
      return node;
    }
  }
  class Audio {
    constructor(){media.push(this);this.paused=true;this.playCalls=0;}
    play(){
      this.paused=false;this.playCalls++;
      if(throws)throw Error('Media route unavailable');
      return new Promise((ok,no)=>{
        this.allow=()=>{this.onplaying?.();ok();};
        this.reject=()=>no(Error('Media playback rejected'));
      });
    }
    pause(){this.paused=true;}
  }
  const audioSession={type:'auto',state:'active',
    addEventListener(type,fn){if(type==='statechange')this.listener=fn;},
    removeEventListener(type,fn){if(type==='statechange'&&fn===this.listener)this.listener=null;}};
  const environment={AudioContext,Audio,navigator:{userAgent:'Android 16',audioSession},
    setTimeout(fn,delay){const key=++id;timers.set(key,{id:key,at:ms+delay,fn});return key;},
    clearTimeout(key){timers.delete(key);}};
  const player=game.__relationalSpeech.createPlayer(environment);
  const begin=(androidMedia=false)=>player.beginPlayback({stereo:true,androidMedia,paused:()=>false,pause(){},resume(){}});
  function route(expected){
    const paths=nodes.flatMap(node=>[...node.outputs].map(out=>out.route).filter(Boolean));
    assert.deepEqual(paths,[expected],'Exactly one audible route');
    if(expected==='direct'){
      assert.ok(tracks.every(track=>track.stopped),'Release all bypassed tracks');
      assert.ok(media.every(el=>!el.srcObject),'Detach every bypassed media element');
    }
  }
  return {player,begin,advance,route,contexts,media,tracks,starts,environment,
    defer(amount){ms+=amount;for(const timer of timers.values())timer.at=Math.max(timer.at,ms)}};
}

test('Android headphone sessions can select single-clock direct playback',async t=>{
  const p=phone();t.after(()=>p.player.release());
  p.begin();
  assert.equal(await p.player.prepare(),true);
  assert.equal(p.contexts.length,1);
  assert.equal(p.contexts[0].options.latencyHint,'playback');
  assert.equal(p.contexts[0].options.sampleRate,undefined);
  assert.equal(p.contexts[0].sampleRate,48000);
  assert.equal(p.media.length,0);
  p.route('direct');
  const ready=await p.player.prepareTrial(trial);
  assert.equal(ready.premiseBuffer.numberOfChannels,2);
  assert.equal(ready.markers.length,3);
  for(const [index,marker] of ready.markers.entries()){
    assert.deepEqual([...marker.statement],Array.from(trial.tracks,x=>x.premises[index]));
  }
  p.player.schedulePrepared(ready);
  assert.equal(p.starts.length,1,'All nine statements share one stereo source');
  assert.equal(p.starts[0].node.buffer,ready.premiseBuffer);
});

test('No speech starts before delayed Android media playback is ready, including after preview',async t=>{
  for(const preview of [false,true]){
    const p=phone();t.after(()=>p.player.release());
    if(preview)assert.equal(await p.player.prepare(),true);
    p.begin(true);
    let result;
    const start=p.player.prepare().then(ok=>{result=ok;});
    const speech=p.player.prepareTrial(trial).then(buffer=>p.player.schedulePrepared(buffer));
    await p.advance(850);
    assert.equal(p.media.length,1);
    assert.equal(p.media[0].playCalls,1);
    assert.equal(result,undefined,'Web Audio alone must not release the first trial');
    assert.equal(p.starts.length,0);
    p.media[0].allow();
    await p.advance(50);
    await Promise.all([start,speech]);
    assert.equal(result,true);
    assert.equal(p.starts.length,1);
    assert.ok(p.starts[0].when>=.85);
    await p.advance(2100);
    p.route('media');
    assert.equal(p.media[0].playCalls,1);
    assert.equal(p.tracks[0].stopped,false);
    p.player.release();
    assert.equal(p.tracks[0].stopped,true);
  }
});

for(const failure of ['rejection','exception','timeout','mono stream']){
  test('Android media '+failure+' falls back to a single direct stereo route',async t=>{
    const p=phone({channels:failure==='mono stream'?1:2,throws:failure==='exception'});
    t.after(()=>p.player.release());
    p.begin(true);
    let result;
    p.player.prepare().then(ok=>{result=ok;});
    await p.advance(100);
    assert.equal(p.media.length,1);
    if(failure==='rejection')p.media[0].reject();
    if(failure==='timeout'){
      assert.equal(result,undefined);
      await p.advance(1900);
    }
    await p.advance(0);
    assert.equal(result,true,'Direct output must be ready within 2 seconds');
    p.route('direct');
    if(failure==='timeout')p.media[0].allow();
    await p.advance(2000);
    p.route('direct');
    assert.equal(await p.player.prepare(),true);
    assert.equal(p.media.length,1,'A failed stream must not restart before every trial');
  });
}

for(const pathType of ['normal','webkit','unsupported','decode failure']){
  test('Numbered headphone playback uses aligned voices and cues with '+pathType+' decoder',async t=>{
    const p=phone();t.after(()=>p.player.release());
    const {environment}=p;
    let offline=0;
    function decodeAudioData(){
      const b=this.createBuffer(1,Math.round(this.sampleRate*.1),this.sampleRate);
      b.getChannelData(0).fill(.3);
      return Promise.resolve(b);
    }
    environment.AudioContext.prototype.decodeAudioData=decodeAudioData;
    if(pathType!=='unsupported'){
      const key=pathType==='webkit'?'webkitOfflineAudioContext':'OfflineAudioContext';
      environment[key]=class {
        constructor(channels,length,rate){offline++;this.sampleRate=rate;}
        createBuffer(...args){return environment.AudioContext.prototype.createBuffer.apply(this,args);}
        decodeAudioData(){
          if(pathType==='decode failure')throw Error('Offline decode unavailable');
          return decodeAudioData.call(this);
        }
      };
    }
    p.begin();
    const expected=['normal','webkit'].includes(pathType)?22050:48000;
    for(const numbers of [{numberPrefixes:[1,2,3]},{numberSuffixes:[4,5,6]},{numberPrefixes:[1,2,3],numberSuffixes:[4,5,6]}]){
      const ready=await p.player.prepareTrial({...trial,...numbers},{rate:1.8});
      assert.equal(ready.premiseBuffer.sampleRate,expected);
      assert.equal(ready.numberBuffer.sampleRate,expected);
      assert.equal(ready.numberBuffer.length,ready.premiseBuffer.length);
      assert.equal(ready.markers.length,3);
      const cues=ready.segments.filter(s=>s.type==='number');
      assert.equal(cues.length,Object.keys(numbers).length*3);
      for(const cue of cues)assert.ok(Math.abs(cue.end-cue.start-.1/1.8)<1/expected,'Digit timing must survive conversion');
      p.player.schedulePrepared(ready,{when:1});
      assert.equal(p.starts.at(-2).when,p.starts.at(-1).when);
      p.player.cancel();
    }
    assert.equal(offline,pathType==='unsupported'?0:1,'Cache the chosen decoder across trials');
    assert.equal(p.contexts.length,1,'One live playback device');
    p.route('direct');
  });
}

test('A phone interruption during an audio-thread session recovers after five minutes and respects explicit pause',async t=>{
  const p=phone();t.after(()=>p.player.release());
  const session=p.environment.navigator.audioSession;
  let paused=false;
  const controls={stereo:true,androidMedia:true,paused:()=>paused,
    pause(){paused=true;p.player.pausePlayback();},
    resume(){paused=false;p.player.resumePlayback();}};
  p.player.beginPlayback(controls);
  const ready=p.player.prepare();
  const output=p.media[0],ctx=p.contexts[0];
  Object.defineProperty(output,'currentTime',{get:()=>ctx.currentTime});
  output.allow();
  assert.equal(await ready,true);
  await p.advance(315000);
  p.route('media');
  // No native source tickets remain while the audio thread owns presentation.
  assert.equal(p.player.getState().queued.length,0);
  session.state='interrupted';
  ctx.state='interrupted';ctx.listener();
  output.paused=true;output.onpause();
  await p.advance(6000);
  assert.equal(paused,false);
  assert.equal(output.playCalls,1,'Respect another app’s audio focus');
  session.state='active';session.listener();
  assert.equal(ctx.state,'running');
  assert.equal(output.playCalls,2);
  output.allow();await p.advance(0);
  p.route('media');
  output.paused=true;output.onpause();
  assert.equal(paused,true);
  ctx.state='suspended';ctx.listener();session.listener();
  await p.advance(60000);
  assert.equal(output.playCalls,2,'A real pause must stay paused');
  assert.equal(ctx.state,'suspended');
  controls.resume();output.allow();await p.advance(0);
  assert.equal(output.playCalls,3);
  assert.equal(ctx.state,'running');
  p.player.release();
  assert.equal(session.listener,null);
  assert.equal(ctx.listener,null);
  assert.equal(session.type,'auto');
  assert.equal(p.tracks[0].onended,null);
  assert.equal(output.onended,null);
});

test('A lost hidden pause event rejoins at the last playing sample and a repeated loss uses direct output',async t=>{
  for(const stereo of [false,true]){
    const p=phone();
    t.after(()=>p.player.release());
    p.environment.document={hidden:true};
    const positions=[];
    let paused=false;
    const controls={stereo,androidMedia:true,mediaPause:true,paused:()=>paused,
      pause(){paused=true;p.player.pausePlayback()},
      resume(){paused=false;p.player.resumePlayback()},
      rejoin(){
        positions.push(p.player.audioTime());
        p.player.cancel();controls.pause();controls.resume();
      }};
    p.player.beginPlayback(controls);
    const ready=p.player.prepare(),output=p.media[0];
    output.allow();await ready;
    await p.advance(300500);
    assert.equal(p.player.audioTime(),300.5);
    output.paused=true; // Simulate a pause with no DOM event.
    await p.advance(1000);
    assert.equal(p.player.audioTime(),300.5);
    await p.advance(500);
    assert.deepEqual(positions,[300.5]);
    assert.equal(output.playCalls,2);
    output.allow();await p.advance(50);
    output.onpause(); // Delayed delivery from the previous interruption.
    assert.equal(p.player.audioTime(),302.05);
    p.route('media');
    output.paused=true;
    await p.advance(1950);
    assert.deepEqual(positions,[300.5,302.05]);
    p.route('direct');
    assert.equal(p.player.audioTime(),304);
    await p.advance(300000);
    assert.equal(positions.length,2);
    assert.equal(output.playCalls,2);
  }
});

test('Hidden fallback polling respects focus loss and an explicit headset pause',async t=>{
  const p=phone();
  t.after(()=>p.player.release());
  p.environment.document={hidden:true};
  let paused=false;
  const controls={stereo:true,androidMedia:true,mediaPause:true,paused:()=>paused,
    pause(){paused=true;p.player.pausePlayback()},rejoin:()=>assert.fail('No hidden recovery during pause')};
  p.player.beginPlayback(controls);
  const ready=p.player.prepare(),output=p.media[0];
  output.allow();await ready;
  const session=p.environment.navigator.audioSession;
  session.state='interrupted';
  output.paused=true;
  await p.advance(180000);
  assert.equal(output.playCalls,1);
  controls.pause();
  session.state='active';session.listener();
  await p.advance(180000);
  assert.equal(output.playCalls,1);
  assert.equal(output.paused,true);
});

test('Worlds reconciles a paused Android fallback before resuming on unlock with every window timer deferred',async t=>{
  const p=phone();
  t.after(()=>p.player.release());
  p.environment.document={hidden:true};
  const positions=[];
  let paused=false;
  const controls={stereo:true,androidMedia:true,mediaPause:true,paused:()=>paused,
    rejoin(){
      positions.push(p.player.audioTime());
      paused=true;p.player.cancel();p.player.pausePlayback();
      paused=false;p.player.resumePlayback();
    }};
  p.player.beginPlayback(controls);
  const ready=p.player.prepare(),output=p.media[0];
  output.allow();await ready;
  await p.advance(5500);
  assert.equal(p.player.audioTime(),5.5);
  output.paused=true;
  p.defer(600000);
  p.environment.document.hidden=false;
  p.player.resumePlayback();
  assert.deepEqual(positions,[5.5]);
  assert.equal(output.playCalls,2);
  output.allow();await p.advance(2000);
  p.route('media');
  assert.equal(positions.length,1);
});

test('An interrupted direct stereo clock recovers without waiting for screen unlock or native tickets',async t=>{
  const p=phone();t.after(()=>p.player.release());
  p.begin(false);assert.equal(await p.player.prepare(),true);
  const ctx=p.contexts[0];
  await p.advance(321000);
  for(const state of ['interrupted','suspended']){
    ctx.state=state;ctx.listener();
    await p.advance(100);
    assert.equal(ctx.state,'running');
    p.route('direct');
  }
  assert.equal(p.contexts.length,1);
});

for(const failure of ['ended track','ended media','stalled consumer']){
  test('Long-running Android '+failure+' uses one direct stereo route without cancelling the current trio',async t=>{
    const p=phone();t.after(()=>p.player.release());
    p.begin(true);
    const ready=p.player.prepare(),ctx=p.contexts[0],element=p.media[0];
    let stalled=false;
    Object.defineProperty(element,'currentTime',{get:()=>stalled?316:ctx.currentTime});
    element.allow();
    assert.equal(await ready,true);
    await p.advance(315000);
    p.route('media');
    const buffer=await p.player.prepareTrial(trial);
    const ticket=p.player.schedulePrepared(buffer,{when:ctx.currentTime+.2});
    if(failure==='ended track')p.tracks[0].onended();
    if(failure==='ended media')element.onended();
    if(failure==='stalled consumer'){
      stalled=true;
      await p.advance(1500);
      p.route('media');
      await p.advance(4500);
    }
    p.route('direct');
    assert.equal(p.contexts.length,1);
    assert.equal(p.starts.length,1);
    assert.equal(p.starts[0].node.buffer,buffer.premiseBuffer);
    assert.equal(p.player.getState().cancelled,0);
    assert.equal(p.player.getState().queued.length,1);
    assert.ok(ticket.startTime>=315);
    p.player.cancel();await ticket.finished;
    await p.advance(10000);
    p.route('direct');
  });
}

test('Transition to a live Android session waits for media even if preview preparation has not resolved',async t=>{
  const p=phone();t.after(()=>p.player.release());
  const preview=p.player.prepare();
  p.begin(true);
  let started=false;
  const live=p.player.prepare().then(ok=>{started=ok;});
  await p.advance(850);
  assert.equal(await preview,true);
  assert.equal(started,false);
  p.media[0].allow();await live;
  assert.equal(started,true);
  p.route('media');
});

test('Two simultaneously stalled clocks trigger a hardware rejoin without advancing 11-back time', async t=>{
  const p=phone();
  t.after(()=>p.player.release());
  let wall=0,paused=false,repairs=0;
  p.environment.performance={now:()=>wall};
  p.player.beginPlayback({stereo:true,androidMedia:true,paused:()=>paused,
    rejoin:replace=>{assert.equal(replace,true);repairs++}});
  const ready=p.player.prepare();
  p.media[0].allow();await ready;
  await p.advance(300000);wall=300000;p.player.checkProducer();
  // Even a very late page callback is harmless if samples have advanced.
  await p.advance(320000);wall+=320000;p.player.checkProducer();
  assert.equal(repairs,0);
  wall+=12000;p.player.checkProducer();
  assert.equal(repairs,1);
  assert.equal(p.player.audioTime(),620);
  paused=true;wall+=300000;p.player.checkProducer();
  assert.equal(repairs,1);
});

test('Native Worlds leaves music playing in streaming and manual WebView modes', async t=>{
  for(const streaming of [true,false]){
    const p=phone();
    t.after(()=>p.player.release());
    p.environment.WorldsLive={native:true};
    const session=p.environment.navigator.audioSession;
    p.player.beginPlayback({streaming,androidMedia:true,paused:()=>false});
    assert.equal(session.type,'ambient');
    assert.equal(session.listener,undefined);
    if(!streaming){
      assert.ok(await p.player.prepare());
      p.route('direct');
    }
    assert.equal(p.media.length,0);
  }
});

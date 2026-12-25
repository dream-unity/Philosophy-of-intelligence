'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const root=path.resolve(__dirname,'../emergent-imagination');
const game=vm.createContext({atob,TextDecoder,Math,Float32Array});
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
  const environment={AudioContext,Audio,navigator:{userAgent:'Android 16',audioSession:{type:'auto'}},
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
  return {player,begin,advance,route,contexts,media,tracks,starts};
}

test('Android headphone sessions use native-rate direct playback by default',async t=>{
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

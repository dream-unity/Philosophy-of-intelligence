'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = name => fs.readFileSync(path.join(__dirname,'../emergent-imagination',name),'utf8');

// Exercise the real generated worker code, including message order,
// transferable buffers, a failed worker load and the no-worker path.
function rig(mode) {
  const messages=[], sources=[];
  const scope={atob,Math,Float32Array,setTimeout,clearTimeout,navigator:{userAgent:'Android'}};
  scope.window=scope;
  if(mode!=='unavailable'){
    scope.Blob=class {constructor(parts){this.text=parts.join('')}};
    scope.URL={createObjectURL:blob=>blob.text,revokeObjectURL(){}};
    scope.Worker=class {
      constructor(script){
        this.vm={atob,Math,Float32Array,postMessage:(data,transfer)=>{
          this.onmessage({data:structuredClone(data,{transfer})});
        }};
        vm.runInNewContext(script,this.vm);
      }
      postMessage(data){
        const request=structuredClone(data);
        messages.push(request);
        setImmediate(()=>{
          if(this.closed)return;
          if(mode==='error')this.onerror({});
          else this.vm.onmessage({data:request});
        });
      }
      terminate(){this.closed=true}
    };
  }
  const node=()=>({gain:{value:1},connect(to){this.to=to},disconnect(){this.to=null}});
  scope.AudioContext=class {
    constructor(){this.sampleRate=48000;this.state='running';this.currentTime=0;this.destination={device:true}}
    createGain(){return node()}
    createWaveShaper(){return node()}
    createBuffer(n,length,sampleRate){
      const channels=Array.from({length:n},()=>new Float32Array(length));
      return {length,sampleRate,numberOfChannels:n,duration:length/sampleRate,getChannelData:i=>channels[i]};
    }
    createBufferSource(){
      const source={...node(),playbackRate:{value:1},start(time){this.at=time;sources.push(this)},stop(){}};
      return source;
    }
    async close(){this.state='closed'}
  };
  for(const file of ['relations.js','davinci.js','speech/cast.js','speech.js']){
    vm.runInNewContext(source(file),scope);
  }
  const speech=scope.__relationalSpeech, player=speech.createPlayer(scope);
  player.beginPlayback({stereo:true,paused:()=>false});
  scope.document={};
  return {messages,sources,speech,player,scope,cast:scope.EI_CAST,example:i=>scope.DaVinci.example(i,3,16,true).trial};
}

test('Concurrent three-premise preparations and worker failure give identical complete stereo audio',async t=>{
  const main=rig('normal');
  const trials=[main.example(0),main.example(1)];
  const settings={rate:1.8,gap:.2};
  async function exercise(r){
    t.after(()=>r.player.release());
    r.speech.preload(trials[0],settings);
    const pair=await Promise.all(trials.map(trial=>r.player.prepareTrial(trial,settings)));
    assert.ok(r.player.startLead()>=.25);
    for(const [index,ready] of pair.entries()){
      assert.equal(ready.sampleRate,48000);
      assert.equal(ready.markers.length,3);
      assert.equal(ready.markers.at(-1).end,ready.duration);
      for(const marker of ready.markers){
        const lengths=trials[index].tracks.map((track,lane)=>{
          const p=track.premises[marker.index];
          return ['s'+p.subject,'d'+p.relation,'o'+p.object].reduce((n,key)=>{
            const frames=Buffer.from(r.cast[lane][key],'base64').length/2;
            return n+Math.round(Math.round(frames/settings.rate)*48000/22050);
          },0);
        });
        assert.equal(Math.round((marker.end-marker.start)*48000),Math.max(...lengths),'all three voices fit');
      }
      for(const channel of [0,1]){
        const samples=ready.premiseBuffer.getChannelData(channel);
        for(const marker of ready.markers){
          const x=samples.subarray(Math.round(marker.start*48000),Math.round(marker.end*48000));
          assert.ok(x.every(v=>Number.isFinite(v)&&Math.abs(v)<.681));
          assert.ok(x.subarray(0,4800).some(v=>Math.abs(v)>.02));
          assert.ok(x.subarray(-Math.floor(x.length/3)).some(v=>Math.abs(v)>.01));
        }
      }
    }
    return pair;
  }
  const expected=await exercise(main);
  assert.ok(main.messages[0].warm);
  assert.equal(Object.keys(main.messages[1].packed).length,0,'reuse warmed vocabulary');
  for(const mode of ['error','unavailable']){
    const actual=await exercise(rig(mode));
    for(const i of [0,1])for(const ear of [0,1]){
      const samples=x=>Buffer.from(x[i].premiseBuffer.getChannelData(ear).buffer);
      assert.ok(samples(expected).equals(samples(actual)),mode+' changed trial '+i+', channel '+ear);
    }
  }
});

test('Palace numbers keep their trim and follow the live master on the same clock',async t=>{
  const {player,sources}=rig('unavailable');
  t.after(()=>player.release());
  await player.prepare();
  player.setPremiseVolume(0);
  const samples=Float32Array.of(.5,-.25,.125,0);
  const cue=player.prepareNumbers({samples,sampleRate:16000},.5);
  assert.deepEqual([...cue.buffer.getChannelData(0)],[.25,-.125,.0625,0]);
  assert.equal(cue.buffer.numberOfChannels,1);
  assert.equal(cue.duration,4/16000);
  const ticket=player.schedulePrepared(cue,{when:15});
  assert.equal(sources.length,1);
  assert.equal(sources[0].at,15);
  const master=sources[0].to;
  assert.equal(master.gain.value,0,'master mute must silence numbers');
  assert.ok(master.to.curve&&master.to.to.to.device,'master passes through the peak limiter');
  player.setPremiseVolume(.5);
  assert.equal(master.gain.value*10,.5);
  const trio=player.prepareNumbers({samples,right:Float32Array.from(samples,x=>-x),sampleRate:16000},.5);
  player.schedulePrepared(trio,{when:16});
  assert.equal(sources[1].to,master);
  assert.equal(sources[1].buffer.getChannelData(1)[0],-.25);
  player.setPremiseVolume(2);
  assert.equal(master.gain.value*10,10);
  assert.equal(sources[0].buffer.getChannelData(0)[0],.25,'no double application of the number trim');
  player.cancel();assert.equal(await ticket.finished,false);
  assert.throws(()=>player.schedulePrepared(cue),{name:'AbortError'});
});

test('The live sampler plays whole trios beyond five minutes, then drops cancelled audio',async t=>{
  const {player,scope,example}=rig('normal');
  t.after(()=>player.release());
  let processor,processorType;
  const thread=vm.createContext({
    sampleRate:48000,currentFrame:0,
    AudioWorkletProcessor:class {
      constructor(){
        this.port={postMessage:data=>setImmediate(()=>transport.port.onmessage?.({data}))};
      }
    },
    registerProcessor(name,ctor){assert.equal(name,'worlds-live-voices');processorType=ctor}
  });
  let transport;
  scope.AudioContext.prototype.audioWorklet={addModule:async code=>vm.runInContext(code,thread)};
  scope.AudioWorkletNode=class {
    constructor(ctx,name,config){
      assert.deepEqual([...config.outputChannelCount],[2,2]);
      transport=this;
      processor=new processorType();
      this.port={postMessage:(message,transfer=[])=>processor.port.onmessage({data:structuredClone(message,{transfer})})};
    }
    connect(){}
    disconnect(){}
  };
  const config={rate:1.8,gap:.2,laneGains:[1.3,1.1,.8]};
  const first=example(0);
  const native=await player.prepareTrial(first,config);
  const sampler=player.openSampler(true,config,()=>{},()=>assert.fail('processor error'));
  await sampler.ready;
  assert.equal(sampler.native,false);
  const trial=await sampler.trial(first);
  assert.ok(Math.abs(native.duration-trial.duration)<1/48000);
  // No page callbacks between a first trial and a later repeat. Reference
  // output is the game's normal native source at the actual device rate.
  const count=new Set(trial.parts.map(({word})=>word.id)).size;
  const duration=native.buffer.length;
  const repeats=Math.ceil(365/native.duration);
  for(let i=0;i<=repeats;i++)sampler.schedule(trial,i*duration/48000);
  assert.equal(processor.bank.size,count);
  const reference=[0,1].map(i=>native.buffer.getChannelData(i));
  const pair=()=>[new Float32Array(128),new Float32Array(128)];
  const output=[pair(),pair()];
  let maximumError=0;
  for(let frame=0;frame<(repeats+1)*duration;frame+=128){
    thread.currentFrame=frame;
    for(const channel of output[0])channel.fill(0);
    assert.equal(processor.process([],output),true);
    if(frame<duration||frame+128>repeats*duration){
      for(let i=0;i<128&&frame+i<(repeats+1)*duration;i++){
        for(let ear=0;ear<2;ear++)maximumError=Math.max(maximumError,
          Math.abs(output[0][ear][i]-reference[ear][(frame+i)%duration]));
      }
    }
  }
  assert.ok(maximumError<.000001,'Waveform changed by '+maximumError);
  assert.ok(!processor.first);
  sampler.schedule(trial,500);
  player.cancel();
  assert.equal(processor.process([],output),false);
  assert.equal(processor.bank.size,0);
});

test('The no-worklet sampler shares voices and preserves simultaneous left, centre and right starts',async t=>{
  const {player,example,sources}=rig('unavailable');
  t.after(()=>player.release());
  await player.prepare();
  const sampler=player.openSampler(true,{rate:1},()=>{},()=>assert.fail());
  await sampler.ready;
  assert.equal(sampler.native,true);
  const trial=await sampler.trial(example(0));
  sampler.schedule(trial,12);
  sampler.schedule(trial,720);
  assert.equal(sources.length,54);
  assert.equal(sources[0].at,12);
  assert.equal(sources[27].at,720);
  for(const i of [0,3,6]){
    assert.equal(sources[i].at,12);
    assert.equal(sources[i+27].buffer,sources[i].buffer);
  }
  assert.ok(sources[0].buffer.getChannelData(1).every(x=>x===0));
  assert.equal(sources[3].buffer.numberOfChannels,1);
  assert.ok(sources[6].buffer.getChannelData(0).every(x=>x===0));
  player.cancel();
  assert.equal(sampler.active,0);
});

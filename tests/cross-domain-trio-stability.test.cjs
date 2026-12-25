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
  return {messages,sources,speech,player,cast:scope.EI_CAST,example:i=>scope.DaVinci.example(i,3,16,true).trial};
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

test('Palace numbers use the existing clock with independent gain and one mono source',async t=>{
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
  assert.equal(sources[0].to.to.device,true,'directly into the shared output bus');
  player.cancel();assert.equal(await ticket.finished,false);
  assert.throws(()=>player.schedulePrepared(cue),{name:'AbortError'});
});

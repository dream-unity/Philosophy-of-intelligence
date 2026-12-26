'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../emergent-imagination',name),'utf8');
const HZ=22050;
const tone=n=>Float32Array.from({length:n},(_,i)=>.25*Math.cos(2*Math.PI*147*i/HZ));

// The actual cast ships as PCM. For compressed clips, stub just the browser
// decoder at a known duration and exercise the real processing and caches.
class Context {
  constructor(){this.sampleRate=HZ;this.state='running';this.currentTime=0}
  createGain(){return {gain:{},connect(){},disconnect(){}}}
  createWaveShaper(){return this.createGain()}
  createBuffer(n,length,sampleRate){
    const channels=Array.from({length:n},()=>new Float32Array(length));
    return {length,sampleRate,numberOfChannels:n,duration:length/sampleRate,
      getChannelData:i=>channels[i],copyToChannel:(data,i)=>channels[i].set(data)};
  }
  async decodeAudioData(){
    const buffer=this.createBuffer(1,4410,HZ);
    buffer.copyToChannel(tone(4410),0);
    return buffer;
  }
}

function setup(t,worker=false){
  const cues=[];
  const env={atob,TextDecoder,Math,Float32Array,setTimeout,clearTimeout,AbortController,
    fetch:async name=>new Response(read(name)),AudioContext:Context,OfflineAudioContext:Context,
    WorldsLive:{supported:()=>true,open:()=>({time:()=>0,push:(...args)=>cues.push(args),close(){}})}};
  env.window=env;
  if(worker){
    env.Blob=class {constructor(parts){this.code=parts.join('')}};
    env.URL={createObjectURL:b=>b.code,revokeObjectURL(){}};
    env.Worker=class {
      constructor(code){
        this.thread={atob,Math,Float32Array,postMessage:(data,transfer)=>
          this.onmessage({data:structuredClone(data,{transfer})})};
        vm.runInNewContext(code,this.thread);
      }
      postMessage(data){setImmediate(()=>this.thread.onmessage({data:structuredClone(data)}))}
      terminate(){}
    };
  }
  for(const file of ['relations.js','davinci.js','speech/cast.js','speech/samples.js','speech.js'])
    vm.runInNewContext(read(file),env,{filename:file});
  const speech=env.__relationalSpeech,player=speech.createPlayer(env);
  t.after(()=>player.release());
  return {speech,player,cast:env.EI_CAST,demo:lane=>env.DaVinci.headphoneDemo(lane).trial,cues};
}
function frames(cast,trial,row,rate){
  return trial.tracks.map(({premises},lane)=>{
    const p=premises[row];
    return ['s'+p.subject,'d'+p.relation,'o'+p.object].reduce((total,key)=>
      total+Math.round(Buffer.from(cast[lane][key],'base64').length/2/rate),0);
  });
}

test('32 premise speeds retain legacy settings and preserve pitch at slow listening rates',t=>{
  const {speech:s}=setup(t);
  assert.deepEqual([...s.PREMISE_RATES],Array.from({length:32},(_,i)=>(5+i)/20));
  for(const rate of s.RATES)assert.equal(s.normaliseSettings({rate}).premiseRate,rate);
  for(const invalid of [NaN,0,.249,.32,1.85,Infinity])
    assert.equal(s.normaliseSettings({rate:.9,premiseRate:invalid}).premiseRate,.9);
  const input=tone(HZ);
  for(const rate of [.25,.35,.5,.65,.95]){
    const out=s.timeStretch(input,HZ,rate);
    assert.equal(out.length,Math.round(HZ/rate));
    assert.ok(out.every(Number.isFinite));
    assert.equal(out[0],input[0]);
    assert.equal(out.at(-1),input.at(-1));
    let crossings=0;
    for(let i=1;i<out.length;i++)if(out[i-1]<0&&out[i]>=0)crossings++;
    assert.ok(Math.abs(crossings*HZ/out.length-147)<2,'voice pitch changed at '+rate);
  }
});

test('Single-voice speed changes affect the statement, keeping adjacent digits and pauses independent',async t=>{
  const trial={premises:Array(2).fill({subject:'B',relation:'N',object:'C'}),numberPrefixes:[3,6],numberSuffixes:[1,9]};
  const {player}=setup(t,true);
  for(const premiseRate of [.25,1.35,.55,1,.25]){
    const settings={premiseRate,rate:.75,gap:.4};
    const clip=await player.prepareTrial(trial,settings);
    assert.equal(clip.premiseRate,premiseRate);
    for(const segment of clip.segments){
      const expected=Math.round(4410/(segment.type==='number'?.75:premiseRate));
      assert.equal(Math.round((segment.end-segment.start)*HZ),expected);
    }
    assert.equal(Math.round((clip.markers[1].start-clip.markers[0].end)*HZ),.4*HZ);
  }
});

test('Solo previews, together preview and warmed casts honour tempo changes in workers and on the page',async t=>{
  const reference=[];
  for(const worker of [true,false]){
    const {speech,player,cast,demo}=setup(t,worker);
    const trial=demo();
    speech.preload(trial,{premiseRate:.9});
    for(const premiseRate of [.25,1.8,.65,.25]){
      const clip=await player.prepareTrial(trial,{premiseRate});
      assert.equal(clip.buffer.length,Math.max(...frames(cast,trial,0,premiseRate)));
      for(const ear of [0,1]){
        const samples=clip.buffer.getChannelData(ear);
        assert.ok(samples.every(Number.isFinite)&&samples.some(x=>Math.abs(x)>.01));
        if(worker)reference.push(samples);else assert.deepEqual(samples,reference.shift());
      }
    }
    for(const lane of [0,1,2]){
      const clip=await player.prepareTrial(demo(lane),{premiseRate:.65});
      assert.equal(clip.buffer.length,Math.max(...frames(cast,trial,0,.65)));
      for(const ear of [0,1]){
        const audible=clip.buffer.getChannelData(ear).some(x=>Math.abs(x)>.01);
        assert.equal(audible,lane===1||lane===ear*2);
      }
    }
  }
});

test('Live Android and browser cues start all three lanes together and wait for the longest slowed reading',async t=>{
  const {player,cast,demo,cues}=setup(t,true);
  const trial=demo();
  for(const track of trial.tracks)track.premises.push({...track.premises[0],relation:'WNW'});
  trial.numberPrefixes=[3,2];trial.numberSuffixes=[9,7];
  const config={rate:1.25,premiseRate:.35,stereo:true,gap:.4};
  const preview=await player.prepareTrial(trial,config);
  player.beginPlayback({streaming:true,requiresStereo:true,paused:()=>false});
  const {sampler}=player.openMedia(config,()=>{},()=>assert.fail());
  const prepared=await sampler.trial(trial);
  sampler.schedule(prepared,7);
  assert.equal(cues.length,22);
  const digit=Math.round(4410/config.rate);
  let cursor=0;
  for(const row of [0,1]){
    const group=cues.slice(row*11,row*11+11);
    for(const cue of [group[0],group[10]])assert.equal(cue[1].length,digit);
    const edges=frames(cast,trial,row,config.premiseRate);
    assert.equal(Math.round((group[0][3]-7)*HZ),cursor);
    cursor+=digit;
    for(const lane of [0,1,2]){
      let expected=cursor;
      for(const [,pcm,hz,at,,position] of group.slice(1+3*lane,4+3*lane)){
        assert.equal(hz,HZ);assert.equal(position,lane);
        assert.equal(Math.round((at-7)*HZ),expected);
        expected+=pcm.length;
      }
      assert.equal(expected-cursor,edges[lane]);
    }
    cursor+=Math.max(...edges);
    assert.equal(Math.round((group[10][3]-7)*HZ),cursor);
    cursor+=digit+(row?0:.4*HZ);
  }
  assert.equal(cursor,preview.buffer.length);
  assert.equal(Math.round(prepared.duration*HZ),cursor);
});

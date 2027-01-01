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
  for(const file of ['relations.js','pentagon.js','sphere.js','speech/sphere.js','davinci.js','speech/cast.js','speech/samples.js','speech.js'])
    vm.runInNewContext(read(file),env,{filename:file});
  const speech=env.__relationalSpeech,player=speech.createPlayer(env);
  t.after(()=>player.release());
  return {env,speech,player,cast:env.EI_CAST,demo:lane=>env.DaVinci.headphoneDemo(lane).trial,cues};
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

test('Imagi Loci, cue and live master agree in native and encoded queues, including a muted start',async t=>{
  for(const native of [false,true])for(const v of [0,.5,1,1.5,2]){
    const {player,env,cues}=setup(t);
    const master=[];
    if(native)env.WorldsLive.open=()=>({time:()=>0,push:(...args)=>cues.push(args),close(){},setMaster:n=>master.push(n)});
    player.beginPlayback({streaming:true,requiresStereo:true,paused:()=>false});
    const {sampler}=player.openMedia({stereo:true,premiseVolume:v},()=>{},()=>assert.fail());
    const kit={data:{sampleRate:HZ},audio:{GAPS:{average:0},LEAD_SECONDS:0,TAIL_SECONDS:0,
      decodeLane:()=>tone(200),decodeClip:()=>tone(200)}};
    const s={volume:.6,spacing:'average',stereo:true,gains:[.5,.4,.7]};
    sampler.schedule(sampler.numbers([1,2,3],s,kit),1);
    sampler.schedule(sampler.numbers([4],{...s,stereo:false},kit),2);
    sampler.schedule(await sampler.guide('heart',1),3);
    const gain=native?1:v<=1?v:10**(v-1);
    assert.deepEqual(master,native?[v]:[]);
    assert.deepEqual(cues.map(c=>c[5]),[0,1,2,1,1]);
    for(const [i,relative] of [.3,.24,.42,.6,1].entries()){
      assert.ok(Math.abs(cues[i][4]-relative*gain)<1e-6);
      assert.equal(cues[i][6],true,'boost requires peak protection on every lane');
    }
  }
});

test('Pentagon plays one ten-word ring in preview and on the live voice clock',async t=>{
  for(const worker of [true,false]){
    const {env,player,cues}=setup(t,worker);
    const trial=env.Pentagon.example(0);
    trial.numberPrefixes=[1];trial.numberSuffixes=[4];
    const config={premiseRate:1.25,rate:1,stereo:false};
    const preview=await player.prepareTrial(trial,config);
    assert.equal(preview.markers.length,1);
    assert.equal(preview.segments.length,3);
    assert.equal(preview.segments[1].text,env.Pentagon.render(trial));
    player.beginPlayback({streaming:true,requiresStereo:false,paused:()=>false});
    const {sampler}=player.openMedia(config,()=>{},()=>assert.fail());
    const live=await sampler.trial(trial);
    sampler.schedule(live,0);
    assert.equal(cues.length,12);
    let length=0;
    for(const [,pcm,hz,at] of cues){
      assert.equal(hz,HZ);
      assert.equal(Math.round(at*hz),length);
      assert.ok(pcm.every(Number.isFinite)&&pcm.some(x=>Math.abs(x)>.005));
      length+=pcm.length;
    }
    assert.equal(length,preview.buffer.length);
  }
});

test('Pentagon isolates all 16 compass words in both playback paths without changing trio phrases',async t=>{
  for(const worker of [true,false]){
    const {env,speech,player,cast,cues}=setup(t,worker);
    const settings={premiseRate:1,stereo:false,premiseVolume:1};
    player.beginPlayback({streaming:true,requiresStereo:false,paused:()=>false});
    const {sampler}=player.openMedia(settings,()=>{},()=>assert.fail());
    const seen=new Set();
    // Sequence the real recordings independently of which rings a game draws.
    for(const codes of ['N NE NNE ENE SW','E SE ESE SSE NW','S SW SSW WSW NE','W NW WNW NNW SE']){
      const letters=[...'KYNFL'];
      const premises=codes.split(' ').map((relation,i)=>({subject:letters[i],relation,object:letters[(i+1)%5]}));
      const trial={pentagon:true,letters,premises};
      speech.preload(trial,settings);
      const preview=await player.prepareTrial(trial,settings);
      const names=env.__relationalPremiseCore.DIRECTIONS;
      assert.equal(preview.segments[0].text,premises.map(p=>p.subject+' '+names.find(d=>d.code===p.relation).name).join(' ')+'.');
      const live=await sampler.trial(trial);
      cues.length=0;sampler.schedule(live,0);
      assert.equal(cues.length,10);
      for(const [i,{relation}] of premises.entries()){
        seen.add(relation);
        const [,pcm,hz,at]=cues[2*i+1];
        const start=Math.round(at*hz);
        assert.deepEqual(pcm,preview.buffer.getChannelData(0).subarray(start,start+pcm.length));
        assert.ok(pcm.length<Buffer.from(cast[0]['d'+relation],'base64').length/2,relation+' still includes the surrounding phrase');
        assert.ok(pcm.subarray(0,662).every(x=>x===0)&&pcm.subarray(-1544).every(x=>x===0));
        assert.ok(pcm.every(Number.isFinite)&&pcm.some(x=>Math.abs(x)>.05));
      }
    }
    assert.deepEqual([...seen].sort(),[...speech.DIRECTIONS].sort());
    const trio=env.DaVinci.headphoneDemo().trial;
    assert.equal((await player.prepareTrial(trio,{stereo:true})).buffer.length,Math.max(...frames(cast,trio,0,1)));
  }
});

test('Pentagon fresh memory cue precedes digits on the Worlds master with no extra trial or tempo scaling',async t=>{
  for(const native of [true,false]){
    const {env,player,cues}=setup(t,native);
    const master=[];
    if(native)env.WorldsLive.open=()=>({time:()=>0,push:(...args)=>cues.push(args),close(){},setMaster:n=>master.push(n)});
    const config={premiseRate:native?.5:1.8,premiseVolume:.5,volume:.25,stereo:false};
    const base={...env.Pentagon.example(0),numberPrefixes:[2],numberSuffixes:[3],reseed:false};
    const reset={...base,reseed:true};
    const original=await player.prepareTrial(base,config);
    const preview=await player.prepareTrial(reset,config);
    const n=Math.round(.30*HZ);
    assert.equal(preview.markers.length,1);
    assert.deepEqual(Array.from(preview.segments,s=>s.type),['cue','number','statement','number']);
    assert.deepEqual(preview.buffer.getChannelData(0).subarray(n),original.buffer.getChannelData(0));
    assert.ok(preview.numberBuffer.getChannelData(0).subarray(0,n).every(x=>x===0));
    player.beginPlayback({streaming:true,requiresStereo:false,paused:()=>false});
    const {sampler}=player.openMedia(config,()=>{},()=>assert.fail());
    const prepared=await sampler.trial(reset);
    sampler.schedule(prepared,0);
    assert.equal(cues.length,13);
    const [,pcm,hz,at,gain,lane]=cues[0];
    assert.equal(hz,HZ);assert.equal(at,0);assert.equal(lane,1);
    assert.equal(gain,native?1:.5);
    assert.equal(gain,cues[2][4]);assert.equal(cues[1][3],.30);
    assert.deepEqual(master,native?[.5]:[]);
    assert.deepEqual(pcm,preview.premiseBuffer.getChannelData(0).subarray(0,n));
    const width=Math.round(.06*HZ),second=Math.round(.12*HZ);
    assert.ok(pcm.some(x=>Math.abs(x)>.10)&&pcm.every(x=>Math.abs(x)<=.121));
    assert.deepEqual(pcm.subarray(0,width),pcm.subarray(second,second+width));
    assert.ok(pcm.subarray(width,second).every(x=>x===0)&&pcm.subarray(second+width).every(x=>x===0));
    assert.equal(Math.round(prepared.duration*HZ),preview.buffer.length);
    const next=await sampler.trial(base);
    assert.equal(next.parts.length,12);
  }
});

test('Sphere renders one continuous spoken loop with five worlds including I and O and both poles',async t=>{
  for(const worker of [true,false]){
    const {env,player,cues}=setup(t,worker);
    const config={premiseRate:1.25,rate:1,stereo:false};
    player.beginPlayback({streaming:true,requiresStereo:false,paused:()=>false});
    const {sampler}=player.openMedia(config,()=>{},()=>assert.fail());
    for(const trial of env.Sphere.round('C')){
      const preview=await player.prepareTrial(trial,config);
      assert.equal(preview.markers.length,1);
      assert.equal(preview.segments[0].text,env.Sphere.render(trial));
      const live=await sampler.trial(trial);
      cues.length=0;
      sampler.schedule(live,0);
      assert.equal(cues.length,15-trial.premises.filter(p=>p.cue>=112).length);
      assert.equal(cues.reduce((sum,row)=>sum+row[1].length,0),preview.buffer.length);
    }
  }
});

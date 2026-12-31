'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const {phone,inject}=require('./worlds-bridge-fixture.cjs');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function load(code){
  const env={module:{exports:{}},atob};
  vm.runInNewContext(code,env);
  return env.module.exports;
}
const sample=Float32Array.of(-1.1,-1,-.25,0,.25,1,1.1);
test('A browser keeps its existing player when the Android service is absent',()=>{
  const original={supported:()=>false};
  const host={WorldsLive:original};
  inject(host);
  assert.equal(host.WorldsLive,original);
  assert.equal(host.WorldsPhone,undefined);
});

test('Sentience queues over 40 minutes of actual triadic voices with no WebView timer',async()=>{
  const {child,device,send}=phone();
  const dir='emergent-imagination/';
  const page=source(dir+'sentience.html');
  const audio=load(page.split('<script data-bundled-file="number-speech.js">')[1].split('</script>')[0]);
  const data={...load(source(dir+'speech/sentience-numbers.js')),
    trios:['left','centre','right'].map(lane=>load(source(dir+'speech/trio-'+lane+'.js')))};
  let current=0;
  const output=child.WorldsLive.open({volume:.8,onTick:()=>{current=output.time()}});
  assert.equal(device.title,'Sentience');
  assert.equal(device.volume,.8);
  assert.equal(output.native,true);
  const expected=[],voices=new Map();
  for(let i=0;i<2000;i++){
    const at=i*1.25+.35;
    for(const lane of [2,0,1]){
      const digit=1+(i+lane)%9,key='digit-'+lane+'-'+digit;
      const pcm=audio.decodeLane(data,'ultra-fast',lane,digit);
      if(!voices.has(key))voices.set(key,{id:voices.size+1,pcm});
      const gain=lane===1?.46:.64;
      output.push(key,pcm,data.sampleRate,at,gain,lane);
      expected.push([voices.get(key).id,Math.round(at*48000),gain,lane,false]);
    }
  }
  output.commit(2500,true);
  await settle();
  assert.ok(device.queue.length>1);
  assert.ok(device.queue.every(part=>part.size<=2*1024*1024));
  for(const part of device.queue.slice(0,-1)){
    assert.equal(part.until,0);
    assert.equal(part.last,false);
  }
  assert.equal(device.queue.at(-1).until,2500*48000);
  assert.equal(device.queue.at(-1).last,true);
  const words=device.queue.flatMap(part=>part.words);
  assert.equal(words.length,27);
  for(const {id,pcm} of voices.values()){
    const [index,hz,base64,reusable]=words[id-1];
    assert.deepEqual([index,hz,reusable],[id,data.sampleRate,true]);
    const bytes=Buffer.from(base64,'base64');
    assert.equal(bytes.length,2*pcm.length);
    for(let i=0;i<pcm.length;i++)assert.ok(Math.abs(bytes.readInt16LE(i*2)/32768-pcm[i])<=1/32768);
  }
  assert.deepEqual(device.queue.flatMap(part=>part.cues),expected);
  assert.equal(output.buffered(),2500);
  assert.ok(output.running);
  // Neither a throttled page clock nor a periodic timer drives game progress.
  for(const seconds of [300,600,2400,2499.5]){
    device.played=seconds*48000;
    send(1,'tick');
    assert.equal(current,seconds);
    output.check();assert.equal(output.time(),seconds);
  }
  assert.equal(device.reads,4);
});

test('Cross-domain coalesces commits, preserving single-use IDs and uncommitted tails',async()=>{
  const {host,device}=phone();
  assert.ok(host.WorldsLive.supported());
  const output=host.WorldsLive.open({volume:1.5});
  assert.equal(device.volume,1);
  output.push(null,sample,16000,.25,1.2,1,true);
  output.push('cue',sample,16000,0,.8);
  output.commit(1);
  output.push(undefined,sample,16000,1.125);
  output.commit(2);
  output.push('cue',sample,16000,2.3,.75,2);
  await settle();
  assert.equal(device.queue.length,1);
  const first=device.queue[0];
  assert.equal(first.until,96000);
  assert.deepEqual(first.words.map(([id,hz,,reusable])=>[id,hz,reusable]),
    [[1,16000,false],[2,16000,true],[3,16000,false]]);
  assert.deepEqual(first.cues,[[1,12000,1.2,1,true],[2,0,.8,1,false],[3,54000,1,1,false]]);
  const bytes=Buffer.from(first.words[0][2],'base64');
  assert.deepEqual(Array.from(sample,(_,i)=>bytes.readInt16LE(i*2)),[-32768,-32768,-8192,0,8192,32767,32767]);
  output.commit(3,true);
  await settle();
  assert.deepEqual(device.queue[1].words,[]);
  assert.deepEqual(device.queue[1].cues,[[2,110400,.75,2,false]]);
  assert.throws(()=>output.push(null,sample,16000,3));
  output.setLevel(-.2);output.setLevel(.5);
  assert.deepEqual(device.levels,[[1,0],[1,.5]]);
  output.setMaster(-1);output.setMaster(1.5);output.setMaster(3);
  output.close();output.setMaster(1);
  assert.deepEqual(device.masters,[[1,0],[1,1.5],[1,2]]);
});

test('Backpressure counts queued one-shot bytes and pruned native memory, excluding shared words',async()=>{
  const {host,device}=phone();
  const output=host.WorldsLive.open();
  device.transient=10*1024*1024;
  output.push('shared',sample,16000,0);
  assert.equal(output.backpressured,false);
  output.push(null,sample,16000,0);
  assert.equal(output.backpressured,true);
  assert.equal(device.probes,1);
  output.commit(2);
  await settle();
  device.transient+=sample.length*2;
  assert.equal(output.backpressured,true);
  await settle();
  device.transient=0;
  assert.equal(output.backpressured,false);
});

test('Lock-screen controls survive Pause, target the right game, and ignore obsolete tokens',async()=>{
  const {host,child,device,send}=phone();
  const log=[];
  let player;
  const releaseHost=host.WorldsPhone.bind({
    play:()=>log.push('resume'),pause:()=>{log.push('pause');player.close()},
    stop:()=>log.push('stop'),nexttrack:()=>log.push('yes'),previoustrack:()=>log.push('no')
  });
  player=host.WorldsLive.open({onTick:()=>log.push('tick'),onError:()=>log.push('error')});
  player.commit(1);
  for(const event of ['tick','nexttrack','previoustrack','pause','pause','tick','error','nexttrack','play','stop'])send(1,event);
  assert.deepEqual(log,['tick','yes','no','pause','resume','stop']);
  assert.deepEqual(device.closed,[1]);
  assert.deepEqual(device.finished,[]);
  assert.equal(player.running,false);
  const second=child.WorldsLive.open({onTick:()=>log.push('child tick')});
  const releaseChild=child.WorldsPhone.bind({play:()=>log.push('child resume')});
  const releaseNew=child.WorldsPhone.bind({play:()=>log.push('updated resume')});
  releaseHost();releaseChild();
  second.commit(1);
  await settle();
  assert.deepEqual(device.queue.map(part=>part.token),[2]);
  for(const event of ['play','tick','stop'])send(1,event);
  send(2,'tick');
  second.close();
  send(2,'play');
  releaseNew();releaseNew();send(2,'play');
  assert.deepEqual(log,['tick','yes','no','pause','resume','stop','child tick','updated resume']);
  assert.deepEqual(device.closed,[1,2]);
  assert.deepEqual(device.finished,[2]);
});

test('A replacement generation discards pending work and stale failure callbacks',async()=>{
  const {host,child,device,send}=phone();
  let errors=0;
  const old=host.WorldsLive.open({onError:()=>errors++});
  old.commit(3);
  send(1,'error');
  const current=child.WorldsLive.open({onError:()=>errors++});
  device.reject=true;
  current.push(null,sample,16000,0);
  current.commit(1);
  await settle();
  assert.deepEqual(device.queue.map(part=>part.token),[2]);
  assert.equal(current.buffered(),0);
  assert.equal(current.running,false);
  assert.equal(errors,1);
  send(2,'error');
  old.close();host.WorldsPhone.bind(null);
  assert.deepEqual(device.finished,[]);
  child.WorldsPhone.bind(null);
  assert.deepEqual(device.finished,[2]);
  await settle();
  assert.equal(errors,1);
});

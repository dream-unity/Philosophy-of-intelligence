'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../emergent-imagination/live-media.js'),'utf8');
const mux=source.match(/function createOpusEncoder\([\s\S]*?return \{frames,write,finish,close,[^;]+;\s*\}/)[0];

test('Live WebM keeps exact packet time and both lanes beyond half an hour',async()=>{
  // A fallback codec may split one 60 ms input into three 20 ms packets.
  for(const frames of [960,2880]){
    let start=0,blocks=0,sent=0,closed=0,error,gotHeader=false;
    const context={TextEncoder,AudioData:class {
      constructor(data){Object.assign(this,data)}
      close(){closed++}
    },AudioEncoder:class {
      constructor({output}){this.output=output}
      configure(c){assert.equal(c.opus.frameDuration,frames/48*1000)}
      encode(data){
        assert.equal(data.timestamp,sent*1000);
        assert.equal(data.data[0],.25);
        assert.equal(data.data[frames],-.125);
        sent+=frames/48;
        // TOC configuration 3 is a 60 ms SILK packet, config 31 is 20 ms.
        const split=frames===2880&&sent%120;
        for(let n=0;n<(split?3:1);n++){
          const toc=frames===2880&&!split?0x1c:0xfc;
          this.output({byteLength:3,copyTo:bytes=>bytes.set([toc,0xff,0xfe])});
        }
      }
      flush(){return Promise.resolve()}
      close(){this.state='closed'}
    }};
    const create=vm.runInNewContext('('+mux+')',context);
    const stream=create((data,end)=>{
      const bytes=Buffer.from(data);
      if(!end){
        assert.equal(bytes.readUInt32BE(0),0x1a45dfa3);
        const head=bytes.indexOf('OpusHead');
        assert.ok(head>0);
        assert.equal(bytes[head+9],2);
        gotHeader=true;return;
      }
      assert.ok(gotHeader);
      assert.equal(bytes.readUInt32BE(0),0x1f43b675);
      let i=bytes[4]&128?5:6;
      assert.equal(bytes[i++],0xe7);
      const width=bytes[i++]&127;
      assert.equal(bytes.readUIntBE(i,width),start);
      i+=width;
      let ms=0;
      while(i<bytes.length){
        assert.equal(bytes[i],0xa3);assert.equal(bytes[i+1],0x87);
        assert.equal(bytes.readUInt16BE(i+3),ms);
        ms+=bytes[i+6]===0x1c?60:20;
        blocks++;i+=9;
      }
      assert.ok(ms<=2060);
      start+=ms;
      assert.equal(end,start/1000);
    },e=>error=e,2,frames);
    const left=new Float32Array(frames),right=new Float32Array(frames);
    left[0]=.25;right[0]=-.125;
    while(sent<1801000)stream.write(left,right);
    await stream.finish();
    assert.ifError(error);
    assert.equal(closed,sent*48/frames);
    assert.equal(start,sent);
    assert.ok(blocks>30000);
  }
});

test('A small Android buffer retries the identical cluster and evicts only consumed audio',()=>{
  const create=vm.runInNewContext('('+source.slice(source.indexOf('function liveBuffer('),source.indexOf('// The worker receives'))+')',
    {setTimeout:()=>1,clearTimeout(){}});
  const removed=[],appended=[],accepted=[];
  let opening,quota=true,ended=false;
  const buffer={updating:false,appendBuffer(packet){
    if(packet===2&&quota){quota=false;throw Object.assign(Error('full'),{name:'QuotaExceededError'})}
    this.updating=true;appended.push(packet);
  },remove(from,to){removed.push([from,to]);this.updating=true}};
  const sourceBuffer={readyState:'open',addEventListener(name,f){opening=f},addSourceBuffer:()=>buffer,
    endOfStream(){ended=true;this.readyState='ended'}};
  const output=create(sourceBuffer,'audio/webm',t=>accepted.push(t),assert.fail);
  const next=()=>{buffer.updating=false;buffer.onupdateend()};
  output.append(1,90);opening();
  output.append(2,92);output.append(3,94);output.finish();
  next();
  assert.deepEqual(accepted,[90]);
  output.clock(45);next();next();next();
  assert.deepEqual(removed,[[0,39]]);
  assert.deepEqual(appended,[1,2,3]);
  assert.deepEqual(accepted,[90,92,94]);
  assert.ok(ended);
  output.close();
});

test('A single sample clock mixes true L/C/R, gaps and single-use mono clips without early cutoffs',async()=>{
  const worker=source.slice(source.indexOf('function streamWorker('),source.indexOf('function supported('));
  let ready,fail;
  const done=new Promise((resolve,reject)=>{ready=resolve;fail=reject});
  const pcm=[[],[]];
  const ctx={self:{},MessageChannel:class{port1={};port2={postMessage:()=>setImmediate(()=>this.port1.onmessage())}},AudioEncoder:{isConfigSupported:async()=>({supported:false})},
    createOpusEncoder:()=>({frames:960,queued:0,onCapacity(){},write(l,r){pcm[0].push(...l);pcm[1].push(...r)},finish:async()=>{}}),
    setTimeout,clearTimeout,queueMicrotask,postMessage:msg=>msg.error?fail(Error(msg.error)):msg.done&&ready()};
  vm.runInNewContext(worker+';streamWorker()',ctx);
  const send=data=>ctx.self.onmessage({data});
  send({channels:2,workerMedia:false});
  const word=(lane,hz,length,gain)=>({lane,key:lane,hz,gain,start:960,pcm:new Float32Array(length).fill(1)});
  send({parts:[word(0,16000,320,.25),word(1,22050,882,.125),word(2,48000,2880,-.5)],until:4800});
  send({parts:[{lane:0,key:0,gain:.1,start:4800},{...word(1,16000,640,.3),key:null,start:5760}],until:7680,final:true});
  await done;
  const check=(a,b,l,r)=>[l,r].forEach((v,i)=>assert.ok(pcm[i].slice(a,b).every(n=>Math.abs(n-v)<1e-6)));
  check(0,960,0,0);check(960,1920,.375,-.375);check(1920,2880,.125,-.375);
  check(2880,3840,0,-.5);check(3840,4800,0,0);check(4800,5760,.1,0);
  check(5760,7680,.3,.3);check(7680,pcm[0].length,0,0);
  assert.ok(pcm[0].length>=7680+11000);
});

function mediaRig(){
  let ms=100,element,worker,checks=0,paused=0,failure=null;
  const env={performance:{now:()=>ms},queueMicrotask,Blob,URL,
    navigator:{mediaSession:{},audioSession:{state:'active',type:'auto'}},
    document:{hidden:false},setInterval:()=>1,clearInterval:()=>{},AudioEncoder:class{},AudioData:class{},
    Audio:class{
      constructor(){element=this;this.srcObject=null;this.currentTime=0;this.calls=0;
        this.buffered={length:2,start:i=>i?905:0,end:i=>i?1400:900}}
      play(){this.calls++;this.paused=false;return Promise.resolve()}
      removeAttribute(){}
      load(){}
      pause(){this.paused=true}
    },
    MediaSource:{isTypeSupported:()=>true,canConstructInDedicatedWorker:true},
    Worker:class{constructor(){worker=this;this.output=[]}postMessage(m){this.output.push(m)}terminate(){this.terminated=true}}
  };
  vm.runInNewContext(source,env);
  const api=env.WorldsLive.open({onTick:()=>checks++,onError:e=>failure=e,onPause:()=>paused++});
  worker.onmessage({data:{handle:{}}});
  api.push('once',new Float32Array(1),48000,.25);api.commit(1800);
  element.onplaying();
  return {api,env,worker,element,get failure(){return failure},get paused(){return paused},
    advance(seconds,wallTime){ms+=wallTime*1000;element.currentTime=seconds;api.check()}};
}

test('Only contiguous media counts, late callbacks do not skip trials, and a frozen media clock is detected',async()=>{
  const r=mediaRig();
  assert.equal(r.api.buffered(),900);
  r.advance(312,312);
  assert.equal(r.api.time(),312);
  r.advance(312,300);await Promise.resolve();
  assert.equal(r.element.calls,2);
  assert.equal(r.failure,null);
  r.advance(312,6);await Promise.resolve();
  assert.match(r.failure.message,/stopped/);
  assert.equal(r.api.time(),312);
  r.api.close();assert.ok(r.worker.terminated);
  assert.equal(r.element.srcObject,null);
});

test('Audio focus loss and deliberate pause cannot trigger a watchdog restart',()=>{
  const r=mediaRig();
  r.advance(100,100);
  r.env.navigator.audioSession.state='interrupted';r.element.pause();r.element.onpause();
  r.advance(100,1900);
  assert.equal(r.element.calls,1);assert.equal(r.failure,null);assert.equal(r.paused,0);
  r.api.close();
  const p=mediaRig();
  p.element.pause();p.element.onpause();p.api.close();
  p.advance(0,600);
  assert.equal(p.paused,1);assert.equal(p.element.calls,1);
});

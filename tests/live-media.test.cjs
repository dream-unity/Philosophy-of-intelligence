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
  send({parts:[{lane:0,key:0,gain:.1,start:4800},{...word(1,16000,640,.3),key:null,start:5760}],until:7680});
  send({parts:[0,1,2].map(lane=>({...word(lane,48000,960,[.7,.7,0][lane]),limit:true,start:7680})),
    until:8640,final:true});
  await done;
  const check=(a,b,l,r)=>[l,r].forEach((v,i)=>assert.ok(pcm[i].slice(a,b).every(n=>Math.abs(n-v)<1e-6)));
  check(0,960,0,0);check(960,1920,.375,-.375);check(1920,2880,.125,-.375);
  check(2880,3840,0,-.5);check(3840,4800,0,0);check(4800,5760,.1,0);
  check(5760,7680,.3,.3);check(8640,pcm[0].length,0,0);
  for(let i=7680;i<8640;i++){
    assert.ok(pcm[0][i]>.92&&pcm[0][i]<1);
    assert.ok(Math.abs(pcm[0][i]-2*pcm[1][i])<1e-6,'peak control must preserve stereo balance');
  }
  assert.ok(pcm[0].length>=7680+11000);
});

function mediaRig(canRecover=false){
  let ms=100,element,worker,checks=0,paused=0,failure=null;
  const env={performance:{now:()=>ms},queueMicrotask,Blob,URL,
    navigator:{mediaSession:{},audioSession:{state:'active',type:'auto',
      addEventListener(name,fn){this[name]=fn},removeEventListener(name){delete this[name]}}},
    document:{hidden:false,addEventListener(name,fn){this[name]=fn},removeEventListener(name){delete this[name]}},
    setInterval:()=>1,clearInterval:()=>{},AudioEncoder:class{},AudioData:class{},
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
  const api=env.WorldsLive.open({onTick:()=>checks++,onError:e=>failure=e,onPause:()=>paused++,canRecoverPause:()=>canRecover});
  worker.onmessage({data:{handle:{}}});
  api.push('once',new Float32Array(1),48000,.25);api.commit(1800);
  element.onplaying();
  return {api,env,worker,element,get checks(){return checks},get failure(){return failure},get paused(){return paused},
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

test('After an interruption an inactive player can reclaim focus even if a state event was lost',()=>{
  for(const notify of [true,false]){
    const r=mediaRig(true),session=r.env.navigator.audioSession;
    r.env.document.hidden=true;
    r.advance(300,300);
    session.state='interrupted';
    r.element.pause();
    if(notify){session.statechange();r.element.onpause()}
    r.advance(300,1200);
    assert.equal(r.element.calls,1);
    session.state='inactive';
    if(notify)session.statechange();
    r.advance(300,2);
    assert.equal(r.element.calls,2);
    assert.equal(r.api.time(),300);
    assert.equal(r.element.paused,false);
    session.state='active';session.statechange();
    r.advance(304,4);
    assert.equal(r.element.calls,2);
    assert.equal(r.paused,0);assert.equal(r.failure,null);
    r.api.close();
    assert.equal(session.statechange,undefined);
  }
});

test('Hidden native pauses without events recover once, then hand a broken route back to the game',async()=>{
  const r=mediaRig(true);
  r.env.document.hidden=true;
  r.advance(315,315);
  r.element.pause();
  r.advance(315,600);
  assert.equal(r.element.calls,2);
  assert.equal(r.api.time(),315);
  r.element.onpause(); // late delivery after play() has already succeeded
  r.advance(320,5);
  r.element.pause();r.element.onpause();
  await Promise.resolve();
  assert.match(r.failure.message,/repeatedly paused/);
  assert.equal(r.api.time(),320);
  assert.equal(r.paused,0);
  r.advance(320,30);assert.equal(r.element.calls,2);
  r.api.close();
});

test('A hidden pause without separate hardware controls and an explicit stop stay paused',()=>{
  const r=mediaRig();
  r.env.document.hidden=true;
  r.element.pause();r.element.onpause();
  r.advance(0,300);
  assert.equal(r.paused,1);assert.equal(r.element.calls,1);
  r.api.close();
  const p=mediaRig(true);
  p.env.document.hidden=true;
  const stalePause=p.element.onpause,staleFocus=p.env.navigator.audioSession.statechange;
  p.env.navigator.audioSession.state='interrupted';staleFocus();
  p.api.close();
  p.env.navigator.audioSession.state='inactive';staleFocus();stalePause();
  p.advance(0,300);
  assert.equal(p.element.calls,1);assert.equal(p.failure,null);
});

test('Unlock can be the first callback after a hidden pause without converting a visible pause into play',()=>{
  const r=mediaRig(true),doc=r.env.document;
  r.advance(305,305);
  doc.hidden=true;doc.visibilitychange();
  r.element.pause();
  doc.hidden=false;doc.visibilitychange();
  assert.equal(r.element.paused,false);
  assert.equal(r.element.calls,2);
  assert.equal(r.api.time(),305);
  r.element.pause();r.element.onpause();
  assert.equal(r.paused,1);assert.equal(r.element.calls,2);
  r.api.close();
  assert.equal(doc.visibilitychange,undefined);
});

test('A small full buffer reclaims played audio without waiting on a throttled timer',async()=>{
  const create=vm.runInNewContext('('+source.slice(source.indexOf('function liveBuffer('),source.indexOf('// The worker receives'))+')',
    {queueMicrotask,clearTimeout(){},setTimeout:()=>assert.fail('No timer needed')});
  const appended=[],removed=[];
  let opening;
  const buffer={updating:false,appendBuffer(packet){
    if(packet===2&&!removed.length)throw Object.assign(Error('full'),{name:'QuotaExceededError'});
    appended.push(packet);this.updating=true;
  },remove(a,b){removed.push([a,b]);this.updating=true}};
  const m=create({readyState:'open',addEventListener(name,fn){opening=fn},addSourceBuffer:()=>buffer},'audio/webm',()=>{},assert.fail);
  opening();m.append(1,240);m.append(2,242);m.clock(15);
  buffer.updating=false;buffer.onupdateend();await Promise.resolve();
  assert.deepEqual(removed,[[0,13]]);
  buffer.updating=false;buffer.onupdateend();
  assert.deepEqual(appended,[1,2]);m.close();
});

test('A player stranded at the current tail requests more trials and has a bounded recovery deadline',async()=>{
  const r=mediaRig(true);
  r.element.buffered={length:1,start:()=>0,end:()=>1800};
  r.advance(1800,1800);
  const before=r.checks;
  r.element.onwaiting();
  r.advance(1800,5);
  assert.ok(r.checks>=before+2);
  assert.equal(r.failure,null);
  r.advance(1800,11);await Promise.resolve();
  assert.match(r.failure.message,/refill stalled/);
  r.api.close();
  assert.equal(r.element.onwaiting,null);
});

// Small, synchronously emitting codec to exercise both real worker source
// generation and the no-worker task path. Pack the first sample of each
// lane into the fake Opus packet so a replayed onset is observable.
function testCodec(){
  return {AudioData:class{
    constructor(input){Object.assign(this,input)}
    close(){}
  },AudioEncoder:class{
    static async isConfigSupported(config){return {supported:true,config}}
    constructor({output}){this.output=output;this.encodeQueueSize=0}
    configure(){}
    encode(frame){
      const left=frame.data[0]*32,right=frame.data[frame.numberOfFrames]*32;
      this.output({byteLength:4,copyTo:bytes=>bytes.set([0x1c,0x7b,left,right])});
    }
    async flush(){}
    close(){this.state='closed'}
  }};
}

function localFile({worker='available',native=false,handle=false,codec=true}={}){
  const elements=[],workers=[],appended=[],errors=[];
  let ms=100,finished=false;
  const channel=class{
    port1={close(){}};
    port2={postMessage:()=>setImmediate(()=>this.port1.onmessage()),close(){}};
  };
  const env={performance:{now:()=>ms},atob,TextEncoder,queueMicrotask,MessageChannel:channel,
    navigator:{},document:{hidden:true},setInterval:()=>1,clearInterval(){},setTimeout,clearTimeout,
    Blob:class{constructor(parts){this.code=parts.join('')}},
    URL:{createObjectURL:obj=>obj.code||obj,revokeObjectURL(){}},
    Audio:class{
      constructor(){elements.push(this);this.srcObject=null;this.currentTime=0;this.buffered={length:0}}
      play(){this.paused=false;return Promise.resolve()}
      pause(){this.paused=true}
      load(){}
      removeAttribute(){}
    },MediaSource:class{
      static canConstructInDedicatedWorker=handle;
      static isTypeSupported(){return true}
      readyState='open';
      addEventListener(_,fn){queueMicrotask(fn)}
      addSourceBuffer(){
        return {appendBuffer(bytes){
          appended.push(Buffer.from(bytes));this.updating=true;
          queueMicrotask(()=>{this.updating=false;this.onupdateend?.()});
        }};
      }
      endOfStream(){this.readyState='ended';finished=true}
    }};
  if(codec)env.WorldsCodec=codec===true?testCodec:codec;
  if(native){
    Object.assign(env,testCodec());
    if(native==='rejected')env.AudioEncoder.prototype.configure=()=>{throw Error('Unavailable on this origin')};
  }
  if(worker!=='absent')env.Worker=class{
    constructor(code){
      workers.push(this);
      if(worker==='blocked')throw Error('Cannot load blob:null');
      if(worker==='silent')return;
      if(worker==='delayed-error'){
        queueMicrotask(()=>this.onerror?.({preventDefault(){}}));return;
      }
      this.ctx={atob,TextEncoder,MessageChannel:channel,queueMicrotask,AudioEncoder:env.AudioEncoder,AudioData:env.AudioData,
        postMessage:data=>queueMicrotask(()=>this.onmessage?.({data}))};
      this.ctx.self=this.ctx;
      vm.runInNewContext(code,this.ctx);
    }
    postMessage(data){this.ctx?.onmessage({data:structuredClone(data)})}
    terminate(){this.terminated=true}
  };
  vm.runInNewContext(source,env);
  const api=env.WorldsLive.open({channels:2,onError:e=>errors.push(e)});
  return {env,api,elements,workers,appended,errors,get finished(){return finished},
    advance(seconds){ms+=seconds*1000;api.check()}};
}

for(const options of [{worker:'blocked'},{worker:'delayed-error'},{worker:'absent'},{handle:true,native:true},
  {native:'rejected'},{worker:'absent',native:true,codec:false}]){
  test('Offline startup retains each stereo cue once with '+JSON.stringify(options),async()=>{
    const {api,appended,errors,workers,elements}=localFile(options);
    assert.ok(api);
    const clip=new Float32Array(960).fill(.25);
    for(const t of [0,.6]){
      for(let lane=0;lane<3;lane++)api.push(lane,clip,16000,t,lane+1,lane);
      api.commit(t+.6,t>0);
    }
    for(let i=0;i<50&&appended.length<4&&!errors.length;i++)await new Promise(r=>setImmediate(r));
    assert.deepEqual(errors,[]);
    const packets=Buffer.concat(appended).toString('hex');
    assert.equal((packets.match(/1c7b1828/g)||[]).length,2);
    assert.equal((packets.match(/4f70757348656164/g)||[]).length,1);
    if(options.handle||options.native==='rejected'||options.worker==='delayed-error'){
      assert.ok(workers[0].terminated);
      assert.ok(elements[0].paused);
    }
    elements.at(-1).onplaying();assert.equal(api.running,true);
    api.close();assert.equal(api.running,false);
  });
}

test('Stopped local tasks cannot append or revive a closed media element',async()=>{
  const {api,appended,errors,elements}=localFile({worker:'absent'});
  api.push('x',new Float32Array(960),16000,0);api.commit(2400);
  api.close();await new Promise(r=>setImmediate(r));
  assert.equal(elements[0].paused,true);
  assert.deepEqual(appended,[]);assert.deepEqual(errors,[]);
});

test('An unresponsive worker times out before playback and stale replies cannot append twice',async()=>{
  const r=localFile({worker:'silent'});
  const stale=r.workers[0].onmessage;
  r.api.push('x',new Float32Array(960),16000,0);r.api.commit(1,true);
  r.advance(9);await Promise.resolve();
  assert.ok(r.workers[0].terminated);
  stale({data:{bytes:new Uint8Array([1,2,3]),end:12}});
  for(let i=0;i<50&&!r.finished&&!r.errors.length;i++)await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(r.errors,[]);
  assert.ok(r.finished);
  assert.equal(r.appended[0].readUInt32BE(0),0x1a45dfa3);
  assert.equal(r.appended.length,4);
  r.api.close();
});

test('The offline Opus codec streams identical stereo packets with and without a worker',async()=>{
  const shim=fs.readFileSync(path.resolve(__dirname,'../emergent-imagination/portable-opus.js'),'utf8');
  const context={window:{},atob};
  vm.runInNewContext(shim,context);
  const codec=context.window.WorldsCodec;
  assert.equal(typeof codec,'function');
  const clip=Float32Array.from({length:8000},(_,i)=>.25*Math.sin(i*.1));
  let reference;
  for(const worker of ['available','absent']){
    const r=localFile({worker,codec});
    try{
      for(const lane of [0,1,2])r.api.push('cue',clip,16000,.25+lane*.4,1,lane);
      r.api.commit(2,true);
      const deadline=Date.now()+5000;
      while(!r.finished&&!r.errors.length&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,5));
      assert.deepEqual(r.errors,[]);
      assert.ok(r.finished);
      assert.equal(r.elements.length,1);
      assert.equal(r.env.onmessage,undefined);
      const bytes=Buffer.concat(r.appended),head=bytes.indexOf('OpusHead');
      assert.ok(head>0);
      assert.equal(bytes[head+9],2);
      assert.ok(bytes.length>4000);
      if(reference)assert.deepEqual(bytes,reference);
      else reference=bytes;
    }finally{r.api.close()}
  }
});

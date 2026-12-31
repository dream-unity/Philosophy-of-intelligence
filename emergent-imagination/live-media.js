'use strict';
// A live output for the game's automatic, built-in speech. The media
// decoder owns playback and timing. It never consumes an AudioContext,
// microphone, MediaRecorder, network stream, or exported session file.
(function installLiveOutput(env) {
const mime='audio/webm; codecs="opus"';
// A single encoder per live stream preserves channel layout and prediction
// across prompt boundaries. Only one short WebM cluster accumulates here.
function createOpusEncoder(send,fail,channels=2,frames=2880,codecs=globalThis){
  const {AudioEncoder,AudioData}=codecs;
  const rate=48000,step=frames/48,pcm=new Float32Array(frames*channels);
  let input=0,elapsed=0,first=0,closed=false,finishing=null,blocks=[];
  function join(parts){
    let length=0;
    for(const part of parts)length+=part.length;
    const out=new Uint8Array(length);
    let at=0;
    for(const part of parts){out.set(part,at);at+=part.length}
    return out;
  }
  function uint(n){
    const bytes=[n&255];
    while((n=Math.floor(n/256)))bytes.unshift(n&255);
    return bytes;
  }
  function element(id,...parts){
    let length=0;
    for(const part of parts)length+=part.length;
    // EBML variable-width sizes reserve the all-ones value.
    const size=length<127?[128+length]:length<16383?[64+(length>>8),length&255]:
      [32+(length>>16),(length>>8)&255,length&255];
    return join([uint(id),size,...parts]);
  }
  function header(description,duration){
    const text=s=>new TextEncoder().encode(s);
    const app=text('Worlds');
    // Raw Opus output normally has no extra data. Default libopus audio
    // lookahead is 312 samples at 48 kHz. Prefer the codec header if supplied.
    const desc=new Uint8Array(description||0);
    const head=desc.length===19&&text('OpusHead').every((v,i)=>v===desc[i])?
      desc:join([text('OpusHead'),[1,channels,56,1,128,187,0,0,0,0,0]]);
    const delay=Math.round((head[10]+256*head[11])*1e9/rate);
    const frequency=new Uint8Array(4);
    new DataView(frequency.buffer).setFloat32(0,rate);
    const ebml=element(0x1a45dfa3,element(0x4286,[1]),element(0x42f7,[1]),
      element(0x42f2,[4]),element(0x42f3,[8]),element(0x4282,text('webm')),
      element(0x4287,[4]),element(0x4285,[2]));
    const info=element(0x1549a966,element(0x2ad7b1,uint(1000000)),
      element(0x4d80,app),element(0x5741,app));
    const audio=element(0xe1,element(0xb5,frequency),element(0x9f,[channels]));
    const track=element(0xae,element(0xd7,[1]),element(0x73c5,[1]),element(0x83,[2]),
      element(0x86,text('A_OPUS')),element(0x63a2,head),element(0x56aa,uint(delay)),
      element(0x56bb,uint(80000000)),element(0x23e383,uint(duration*1000000)),audio);
    // Open-ended segment, with a 1 ms timestamp scale.
    send(join([ebml,[0x18,0x53,0x80,0x67,0xff],info,element(0x1654ae6b,track)]),0);
  }
  function emit(){
    if(!blocks.length||closed)return;
    const cluster=element(0x1f43b675,element(0xe7,uint(first)),...blocks);
    blocks=[];first=elapsed;
    send(cluster,elapsed/1000);
  }
  function close(){
    closed=true;blocks=[];
    if(encoder.state!=='closed')encoder.close();
  }
  function error(e){if(!closed){close();fail(e)}}
  const encoder=new AudioEncoder({error,output(chunk,metadata){
    if(closed)return;
    try{
      const ms=elapsed-first,bytes=new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      // A codec can split a 60 ms input into several shorter packets.
      // Read actual duration from the Opus TOC (RFC 6716 §3.1).
      const config=bytes[0]>>3,code=bytes[0]&3;
      const perFrame=config>=16?2.5*(1<<(config&3)):config>=12?10*(1<<(config&1)):[10,20,40,60][config&3];
      const duration=perFrame*(code===0?1:code===3?bytes[1]&63:2);
      if(!Number.isInteger(duration)||!duration||duration>120)throw Error('Invalid Opus packet');
      if(!elapsed)header(metadata?.decoderConfig?.description,duration);
      blocks.push(element(0xa3,[0x81,ms>>8,ms&255,0x80],bytes));
      elapsed+=duration;
      if(elapsed-first>=(first<2000?500:2000))emit();
    }catch(e){error(e)}
  }});
  encoder.configure({codec:'opus',sampleRate:rate,numberOfChannels:channels,
    bitrate:channels===2?64000:27000,opus:{frameDuration:step*1000,complexity:3}});
  function write(left,right){
    if(closed||finishing)throw Error('Stream already finished');
    pcm.set(left);
    if(channels===2)pcm.set(right,frames);
    const data=new AudioData({format:'f32-planar',sampleRate:rate,numberOfFrames:frames,
      numberOfChannels:channels,timestamp:input++*step*1000,data:pcm});
    try{encoder.encode(data)}finally{data.close()}
  }
  function finish(){
    if(closed)return Promise.resolve();
    if(!finishing)finishing=encoder.flush().then(()=>{emit();close()}).catch(error);
    return finishing;
  }
  return {frames,write,finish,close,onCapacity(fn){encoder.ondequeue=fn},get queued(){return encoder.encodeQueueSize}};
}

// A rolling queue, shared by worker-hosted and main-thread MediaSource.
// Backpressure is mandatory on mobile: never discard an unplayed packet
// to make space, or mistake a full SourceBuffer for an audio failure.
function liveBuffer(source,type,credit,fail){
  let buffer=null,position=0,removed=0,closed=false,done=false,timer,submitted=0,quotaAt=-1;
  const pending=[];
  function pump(){
    if(closed||!buffer||buffer.updating||source.readyState!=='open')return;
    clearTimeout(timer);
    let appending=false;
    try{
      if(position-removed>=24||quotaAt!==-1&&position-removed>=8){
        const keep=position-removed>=24?6:2;
        const next=position-keep;
        buffer.remove(0,next);
        removed=next;
        quotaAt=-1;
        return;
      }
      if(!pending.length){
        if(done)source.endOfStream();
        return;
      }
      const part=pending[0];
      // On a completely asleep page, let the player also evict consumed
      // packets itself. A worker can still append without a window tick.
      appending=true;
      buffer.appendBuffer(part.bytes);
      appending=false;
      pending.shift();
      submitted=part.end;
      quotaAt=-1;
      credit(submitted);
    }catch(error){
      if(!appending||error.name!=='QuotaExceededError'||
          (submitted-position<1&&position-removed<8))return fail(error);
      quotaAt=position;
      // Reclaim confirmed playback in a small buffer before waiting on
      // timers. A locked page can defer the timer for minutes.
      if(position-removed>=8)queueMicrotask(pump);
      else timer=setTimeout(pump,2500);
    }
  }
  source.addEventListener('sourceopen',()=>{
    if(closed||buffer)return;
    try{
      buffer=source.addSourceBuffer(type);
      buffer.onupdateend=pump;
      buffer.onerror=()=>fail(Error('Media decoder rejected a packet'));
      pump();
    }catch(error){fail(error)}
  });
  return {
    append(bytes,end){pending.push({bytes,end});pump()},
    finish(){done=true;pump()},
    clock(t){
      position=t;
      if(t-removed>=24||quotaAt!==-1&&t-quotaAt>=2)pump();
    },
    close(){closed=true;clearTimeout(timer);if(buffer)buffer.onupdateend=buffer.onerror=null;pending.length=0}
  };
}

// The worker receives one copy of each word and a small list of timed
// positions. A complete left, centre and right group shares one sample
// grid and one packet stream. Missing time means a deliberate response,
// thinking or palace interval. It is never guessed from wall time.
function streamWorker(scope=self,send=(...args)=>postMessage(...args),codecs=globalThis,local=false){
  const hz=48000,bank=new Map(),events=[],active=[];
  const {AudioEncoder}=codecs;
  let mixer,encoder,left,right,cursor=0,accepted=0,final=false,through=0;
  let failed=false,waiting=false,ended=false;
  const turns=new MessageChannel();
  turns.port1.onmessage=()=>{if(!failed&&!ended)render()};
  function fail(error){
    if(failed)return;
    failed=true;
    send({error:String(error?.message||error)});
  }
  function wake(){
    if(!waiting||failed||ended)return;
    waiting=false;
    if(local)turns.port2.postMessage(0);else queueMicrotask(render);
  }
  function credit(t){accepted=t;wake()}
  function render(){
    if(!encoder||failed||ended)return;
    try{
      const size=encoder.frames;
      // At most a few seconds of PCM can be in the encoder or waiting for
      // capacity. The browser stores compressed packets; never an ever-
      // growing array of completed trials.
      const capacity=local?8:48;
      let budget=local?4:36;
      while(cursor+size<=through&&cursor/hz-accepted<7&&encoder.queued<capacity&&budget--){
        const end=cursor+size;
        left.fill(0);right?.fill(0);
        while(events.length&&events[0].start<end)active.push(events.shift());
        let limitPair=false;
        for(let i=active.length-1;i>=0;i--){
          const part=active[i],{pcm,step}=part.word;
          if(part.limit&&part.lane!==1)limitPair=true;
          const from=Math.max(cursor,part.start),to=Math.min(end,part.stop);
          for(let f=from;f<to;f++){
            const index=(f-part.start)*step,k=Math.min(pcm.length-1,Math.floor(index));
            const v=pcm[k]+(index-k)*((pcm[k+1]??pcm[k])-pcm[k]);
            let value=v*part.gain;
            if(part.limit&&Math.abs(value)>.8)value=Math.sign(value)*(.8+.18*Math.tanh((Math.abs(value)-.8)/.18));
            if(part.lane!==2)left[f-cursor]+=value;
            if(right&&part.lane!==0)right[f-cursor]+=value;
          }
          if(part.stop<=end)active.splice(i,1);
        }
        // A boosted centre digit can overlap either side. Limit the
        // combined stereo pair together before encoding, preserving its pan.
        if(right&&limitPair)for(let i=0;i<size;i++){
          const peak=Math.max(Math.abs(left[i]),Math.abs(right[i]));
          if(peak>.92){
            const scale=(.92+.079*Math.tanh((peak-.92)/.079))/peak;
            left[i]*=scale;right[i]*=scale;
          }
        }
        encoder.write(left,right);
        cursor=end;
      }
      if(final&&cursor+size>through){
        ended=true;
        encoder.finish().then(()=>mixer?mixer.finish():send({done:true})).catch(fail);
      }else if(cursor+size<=through&&cursor/hz-accepted<7){
        // Yield to WebCodecs, SourceBuffer callbacks and control messages.
        if(encoder.queued>=capacity)waiting=true;
        else turns.port2.postMessage(0);
      }else waiting=true;
    }catch(error){fail(error)}
  }
  async function init({channels,workerMedia,type}){
    if(workerMedia){
      const source=new MediaSource();
      mixer=liveBuffer(source,type,credit,fail);
      const handle=source.handle;
      send({handle},[handle]);
    }
    const config={codec:'opus',sampleRate:hz,numberOfChannels:channels,
      bitrate:channels===2?64000:27000,opus:{frameDuration:60000,complexity:3}};
    const test=await AudioEncoder.isConfigSupported(config).catch(()=>null);
    if(failed)return;
    const frames=test?.supported&&test.config?.opus?.frameDuration===60000?2880:960;
    encoder=createOpusEncoder((bytes,end)=>{
      if(mixer)mixer.append(bytes,end);
      else send({bytes,end},[bytes.buffer]);
    },fail,channels,frames,codecs);
    encoder.onCapacity(wake);
    left=new Float32Array(frames);
    if(channels===2)right=new Float32Array(frames);
    render();
  }
  scope.onmessage=({data})=>{
    if(failed)return;
    try{
      if(data.channels){init(data).catch(fail);return}
      if(data.clock!==undefined){mixer?.clock(data.clock);return}
      if(data.credit!==undefined){credit(data.credit);return}
      for(const item of data.parts){
        // In the local task path there is no structured clone.
        const part=local?{...item}:item;
        if(part.pcm){
          const word={pcm:part.pcm,step:part.hz/hz};
          if(part.key!=null)bank.set(part.key,word);
          part.word=word;
        }else part.word=bank.get(part.key);
        if(!part.word||part.start<through)throw Error('Missing or late speech');
        part.stop=part.start+Math.round(part.word.pcm.length/part.word.step);
        events.push(part);
      }
      final=data.final;
      through=final?data.until+12000:data.until;
      wake();
    }catch(error){fail(error)}
  };
  return ()=>{
    failed=true;
    encoder?.close();mixer?.close();
    turns.port1.close();turns.port2.close();
    bank.clear();active.length=events.length=0;
  };
}

function supported(){
  return !!((env.Worker||env.MessageChannel)&&env.Audio&&(env.AudioEncoder&&env.AudioData||
    typeof env.WorldsCodec==='function')&&env.MediaSource?.isTypeSupported?.(mime));
}
// file: and embedded srcdoc documents can have a usable media element
// even when the browser rejects a blob worker. Use the same mixer in
// short MessageChannel tasks. Do not install an onmessage on the window.
function taskMixer(codecs){
  const scope={};
  const task={
    postMessage(data){if(!stopped)scope.onmessage({data})},
    terminate(){if(!stopped){stopped=true;dispose()}}
  };
  let stopped=false;
  const dispose=streamWorker(scope,data=>{
    queueMicrotask(()=>{if(!stopped)task.onmessage?.({data})});
  },codecs,true);
  return task;
}

// Keep unplayed requests only while attaching the first output. After the
// audio clock starts the game is responsible for any retry, so recovery
// can never repeat a completed trial or erase a partially answered trio.
function open(options){
  if(!supported())return null;
  const native=!!(env.AudioEncoder&&env.AudioData),portable=typeof env.WorldsCodec==='function';
  const routes=[];
  for(const useCodec of [false,true]){
    if(useCodec?!portable:!native)continue;
    if(env.Worker){
      if(env.MediaSource.canConstructInDedicatedWorker)routes.push({workerMedia:true,useCodec});
      routes.push({useCodec});
    }
  }
  if(env.MessageChannel&&native)routes.push({local:true});
  if(env.MessageChannel&&portable)routes.push({local:true,useCodec:true});
  let active=null,closed=false,started=false,level=options.volume??1;
  const initial=[];
  function next(){
    while(routes.length&&!closed){
      const route=routes.shift();
      let output;
      output=openRoute({...options,volume:level,
        onTick(){
          if(!output||closed||active!==output)return;
          if(!started&&(output.running||output.time()>0)){
            started=true;initial.length=0;
          }
          options.onTick?.();
        },
        onError(error){
          if(!output||closed||active!==output)return;
          if(!started&&output.time()===0&&routes.length){
            output.close();
            if(next())return;
          }
          options.onError?.(error);
        }
      },route);
      if(output){
        active=output;
        for(const [name,args] of initial)active[name](...args);
        return true;
      }
    }
    return false;
  }
  if(!next())return null;
  function forward(name,args){
    if(closed)return;
    active[name](...args);
    if(!started)initial.push([name,args]);
  }
  return {
    push(...args){forward('push',args)},
    commit(...args){forward('commit',args)},
    close(){closed=true;initial.length=0;active.close()},
    time:()=>active.time(),buffered:()=>active.buffered(),check:()=>active.check(),
    setLevel(value){level=value;active.setLevel(value)},
    get running(){return active.running}
  };
}

function openRoute({channels=2,volume=1,onTick,onPause,onError,canRecoverPause=()=>false},
  {workerMedia=false,useCodec=false,local=false}){
  const audio=new env.Audio(),sent=new Set(),nav=env.navigator||{};
  if(workerMedia&&!('srcObject' in audio))return null;
  let priorType;
  let worker,url,main,closed=false,failed=false,playing=false,attached=false;
  let parts=[],until=0,final=false,observed=0,lastChange=0,firstFeed=false;
  let timer,unsafe=false,interrupted=false,lastRetry=-Infinity,partialFailure=null;
  let wasHidden=!!env.document?.hidden;
  const now=()=>env.performance.now();
  const time=()=>closed?observed:Math.max(observed,audio.currentTime||0);
  function buffered(){
    const here=time();
    try{
      const ranges=audio.buffered;
      for(let i=0;i<ranges.length;i++){
        if(ranges.start(i)<=here+.025&&ranges.end(i)>=here)return ranges.end(i);
      }
    }catch{}
    return here;
  }
  function fail(error){
    if(closed||failed)return;
    failed=true;
    // During a failed attachment the owner may still be inside open().
    queueMicrotask(()=>{if(!closed)onError?.(error)});
  }
  function close(){
    if(closed)return;
    observed=time();closed=true;
    env.clearInterval(timer);
    env.document?.removeEventListener?.('visibilitychange',visibility);
    try{
      nav.audioSession?.removeEventListener?.('statechange',focus);
      if(priorType!==undefined&&nav.audioSession?.type==='playback')nav.audioSession.type=priorType;
    }catch{}
    main?.close();
    if(worker){worker.onmessage=worker.onerror=null;worker.terminate()}
    audio.onpause=audio.onplay=audio.onplaying=audio.onerror=audio.onended=audio.ontimeupdate=null;
    audio.onwaiting=audio.onstalled=null;
    audio.pause();
    if(workerMedia)audio.srcObject=null;
    audio.removeAttribute('src');audio.load();
    if(url)env.URL.revokeObjectURL(url);
    parts=[];sent.clear();
  }
  function play(){
    if(closed||failed||!attached)return;
    try{Promise.resolve(audio.play()).catch(e=>{
      if(!closed&&!interrupted&&e.name!=='AbortError')fail(e);
    })}catch(error){fail(error)}
  }
  function focus(){
    if(closed||failed)return;
    if(nav.audioSession?.state==='interrupted'){interrupted=true;return}
    // An interrupted session can become inactive until we request playback.
    // Waiting for 'active' in that state would leave a paused player stranded.
    if(interrupted){
      interrupted=false;lastChange=now();unsafe=false;
      if(!audio.ended&&(audio.paused||!playing))play();
    }
  }
  function mediaPaused(){
    if(closed||failed||audio.ended||!audio.paused)return;
    if(nav.audioSession?.state==='interrupted'){interrupted=true;return}
    if(interrupted){focus();return}
    // In-game and Media Session Pause close this player. Only treat a
    // hidden native pause as a route loss when those controls are separate.
    if(!(env.document?.hidden||wasHidden)||!canRecoverPause()){onPause?.();return}
    const stamp=now();
    if(stamp-lastRetry<8000){
      // Repeated failures need a new route at the last played frame.
      // The game owns that retry and its bounded fallback to Web Audio.
      fail(Error('Background media repeatedly paused'));
      return;
    }
    lastRetry=lastChange=stamp;unsafe=false;play();
  }
  function visibility(){
    // Unlock may be the first opportunity to notice a missed pause.
    check();
    wasHidden=!!env.document?.hidden;
  }
  function check(){
    if(closed||failed||!firstFeed)return;
    if(interrupted||nav.audioSession?.state==='interrupted')focus();
    const t=time(),stamp=now(),ahead=buffered()-t;
    if(t!==observed||interrupted){
      observed=t;lastChange=stamp;unsafe=false;
    }
    if(main)main.clock(t);
    else worker.postMessage({clock:t});
    if(interrupted)return;
    if(partialFailure&&ahead<2){fail(partialFailure);return}
    if(!playing&&stamp-lastChange>8000){fail(Error('Media startup stalled'));return}
    // A suspended page can miss the element's pause event altogether.
    if(playing&&audio.paused&&!audio.ended&&(env.document?.hidden||wasHidden)&&canRecoverPause()){
      mediaPaused();return;
    }
    if(playing&&!audio.ended&&!audio.paused&&stamp-lastChange>4500){
      // Never sit forever at the uncommitted tail if timeupdate events
      // have stopped. Ask for a refill before rebuilding a stalled route.
      if(ahead<.1&&until/48000-t<2.1&&!final){
        onTick?.();
        if(closed||failed||stamp-lastChange<15000)return;
        fail(Error('Media refill stalled'));return;
      }
      if(!unsafe){
        unsafe=true;lastChange=stamp;play();
      }else fail(Error('Playback clock stopped'));
    }
  }
  function tick(){
    if(closed||failed)return;
    check();
    if(!closed&&!failed)onTick?.();
  }
  try{
    audio.playsInline=true;
    audio.preload='auto';audio.volume=volume;
    audio.onerror=()=>fail(audio.error);
    audio.onended=()=>{if(final)tick();else fail(Error('Early end of playback'))};
    audio.onplaying=()=>{if(!playing)lastChange=now();playing=true;tick()};
    audio.ontimeupdate=tick;
    audio.onwaiting=audio.onstalled=tick;
    audio.onpause=mediaPaused;
    try{
      if(nav.audioSession&&nav.audioSession.type!=='playback'){
        priorType=nav.audioSession.type;nav.audioSession.type='playback';
      }
      nav.audioSession?.addEventListener?.('statechange',focus);
    }catch{}
    if(local)worker=taskMixer(useCodec?env.WorldsCodec():env);
    else{
      const init=useCodec?'streamWorker(self,undefined,('+env.WorldsCodec.toString()+')());':'streamWorker();';
      const code=[createOpusEncoder,liveBuffer,streamWorker].map(f=>f.toString()).join('\n')+'\n'+init;
      const src=env.URL.createObjectURL(new env.Blob([code],{type:'text/javascript'}));
      try{worker=new env.Worker(src)}finally{env.URL.revokeObjectURL(src)}
    }
    worker.onerror=event=>{event.preventDefault();fail(Error('Media worker unavailable'))};
    worker.onmessage=({data})=>{
      if(closed||failed)return;
      try{
        if(data.error){
          if(playing&&buffered()-time()>2)partialFailure=Error(data.error);
          else fail(Error(data.error));
        }else if(data.handle){
          audio.srcObject=data.handle;attached=true;play();
        }else if(data.bytes)main.append(data.bytes,data.end);
        else if(data.done)main.finish();
      }catch(error){fail(error)}
    };
    if(!workerMedia){
      const source=new env.MediaSource();
      main=liveBuffer(source,mime,credit=>worker.postMessage({credit}),fail);
      url=env.URL.createObjectURL(source);
      audio.src=url;attached=true;play();
    }
    worker.postMessage({channels,workerMedia,type:mime});
    env.document?.addEventListener?.('visibilitychange',visibility);
    timer=env.setInterval(check,1800);
  }catch{close();return null}
  function push(key,pcm,hz,at,gain=1,lane=1,limit=false){
    if(closed||failed||partialFailure)return;
    const start=Math.round(at*48000);
    if(final||start<until||!pcm?.length||!(hz>0)||!Number.isFinite(start+gain))throw Error('Invalid speech cue');
    const part={key,start,gain,lane,limit};
    if(key==null||!sent.has(key)){
      part.pcm=pcm;part.hz=hz;
      if(key!=null)sent.add(key);
    }
    parts.push(part);
  }
  function commit(seconds,last=false){
    if(closed||failed||partialFailure||final||!Number.isFinite(seconds))return;
    const next=Math.max(until,Math.round(seconds*48000));
    if(!parts.length&&next===until&&!last)return;
    parts.sort((a,b)=>a.start-b.start);
    if(!firstFeed&&next>0){firstFeed=true;lastChange=now()}
    until=next;final=last;
    worker.postMessage({parts,until,final});
    parts=[];
  }
  return {push,commit,close,time,buffered,check,
    setLevel(level){audio.volume=Math.max(0,Math.min(1,level))},
    get running(){return playing&&!audio.paused&&!failed&&!closed}};
}
env.WorldsLive=Object.freeze({open,supported});
})(typeof window==='undefined'?globalThis:window);

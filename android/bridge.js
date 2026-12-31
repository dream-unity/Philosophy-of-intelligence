// Loaded only by the APK, after the browser player in each game document.
(function(env){
  'use strict';
  const host=env.top||env;
  if(host!==env){
    host.WorldsPhone?.install(env);
    return;
  }
  const android=host.WorldsAndroid;
  if(!android)return;

  const RATE=48000, HIGH_WATER=10*1024*1024, BATCH=768*1024;
  const controls=['play','pause','nexttrack','previoustrack','stop'];
  const level=value=>Math.min(1,Math.max(0,value));
  let active=null;

  // All callbacks enter through the top WebView, even when the visible
  // game is the Sentience frame. A new stream invalidates the old token.
  function receive(token,event){
    if(active&&active.token===token)active.receive(event);
  }
  function encode(pcm){
    const bytes=new Uint8Array(pcm.length*2);
    for(let i=0;i<pcm.length;i++){
      const sample=Math.max(-32768,Math.min(32767,Math.round(pcm[i]*32768)));
      bytes[i*2]=sample;
      bytes[i*2+1]=sample>>8;
    }
    let text='';
    for(let i=0;i<bytes.length;i+=8192)
      text+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return host.btoa(text);
  }
  function install(frame){
    let binding=null,current=null;
    function bind(handlers){
      if(!handlers){
        binding=null;
        if(current&&current===active){
          const {token}=current;
          current.retire();
          active=null;
          android.finish(token);
        }
        return;
      }
      const registration=binding={handlers};
      return ()=>{if(binding===registration)bind(null)};
    }

    function open({title,volume=1,onTick,onError,onPause}={}){
      const token=android.open(title||(frame===host?'Cross-domain Worlds':'Sentience'),level(volume));
      if(!(token>0))return null;
      active?.retire();
      const ids=new Map(),pending=[];
      let serial=0,queuedBytes=0,committed=0,until=0,sent=0,final=false;
      let scheduled=false,closed=false,failed=false,played=0;
      let sampled=false,nativeBytes=null,hasTransient=false;

      const session=active=current={token,receive:dispatch,retire};
      function retire(){
        clear();
        current=null;
      }
      function clear(){
        closed=true;
        pending.length=0;
        ids.clear();
        queuedBytes=0;
      }
      function close(){
        if(closed)return;
        // A pause retires the samples but keeps Play and Stop connected
        // until the game releases its binding or opens a new generation.
        clear();
        android.close(token);
      }
      function fail(error){
        if(closed||failed)return;
        failed=true;
        queueMicrotask(()=>{if(!closed&&session===active)onError?.(error)});
      }
      function dispatch(action){
        sampled=false;
        nativeBytes=null;
        if(closed&&action!=='play'&&action!=='stop')return;
        if(action==='error'){fail(Error('Android audio playback failed'));return}
        if(action==='tick'){
          if(!failed)onTick?.();
          if(!closed&&!failed)binding?.handlers.tick?.();
          return;
        }
        if(!controls.includes(action))return;
        const handler=binding?.handlers[action]||(action==='pause'&&onPause);
        if(handler)handler();
      }
      function time(){
        // Never infer progress from wall time. The device may have been
        // paused for a call, or already playing while page timers slept.
        if(!closed&&!sampled&&sent){
          sampled=true;
          queueMicrotask(()=>{sampled=false});
          try{
            const frames=android.frames(token);
            if(!Number.isFinite(frames)||frames<0)throw Error('Android audio clock unavailable');
            played=Math.max(played,Math.min(sent,frames));
          }catch(error){fail(error)}
        }
        return played/RATE;
      }
      function push(key,pcm,hz,at,gain=1,lane=1,limit=false){
        if(closed||failed)return;
        const start=Math.round(at*RATE);
        if(final||start<until||!pcm?.length||!(hz>0)||!Number.isFinite(start+gain))
          throw Error('Invalid speech cue');
        const reusable=key!=null;
        let id=ids.get(key),word=null;
        if(!id){
          id=++serial;
          if(reusable)ids.set(key,id);
          else{hasTransient=true;queuedBytes+=pcm.length*2}
          word=[id,hz,pcm,reusable];
        }
        pending.push({word,cue:[id,start,gain,lane,!!limit]});
      }
      function commit(seconds,last=false){
        if(closed||failed||final||!Number.isFinite(seconds))return;
        // The last sample must reach the game's exact end time even when
        // fractional trial lengths accumulated between device frames.
        const next=Math.max(until,last?Math.ceil(seconds*RATE):Math.round(seconds*RATE));
        if(!pending.length&&next===until&&!last)return;
        until=next;
        final=!!last;
        committed=pending.length;
        if(!scheduled){
          scheduled=true;
          queueMicrotask(flush);
        }
      }
      function flush(){
        scheduled=false;
        if(closed||failed)return;
        // Coalesce synchronous commits. Never expose a playable interval
        // until all its voices have arrived, including out-of-order lanes.
        let words=[],cues=[],size=0;
        function send(end,last){
          const payload=JSON.stringify({words,cues,until:end,last});
          if(payload.length>2*1024*1024||!android.submit(token,payload))
            throw Error('Android audio queue rejected speech');
          nativeBytes=null;
          words=[];cues=[];size=0;
        }
        try{
          for(let i=0;i<committed;i++){
            const {word,cue}=pending[i];
            const added=96+(word?48+Math.ceil(word[2].length*2/3)*4:0);
            if(cues.length&&(size+added>BATCH||cues.length>=4000))send(sent,false);
            if(word){
              const [id,hz,pcm,reusable]=word;
              words.push([id,hz,encode(pcm),reusable]);
              if(!reusable)queuedBytes-=pcm.length*2;
            }
            cues.push(cue);
            size+=added;
          }
          send(until,final);
          sent=until;
          pending.splice(0,committed);
          committed=0;
        }catch(error){fail(error)}
      }
      return {
        native:true,push,commit,close,time,buffered:()=>sent/RATE,
        check(){time()},
        setMaster(value){if(!closed&&!failed)android.master(token,Math.min(2,Math.max(0,value)))},
        setLevel(value){if(!closed&&!failed)android.level(token,level(value))},
        get running(){return sent>0&&!closed&&!failed},
        get backpressured(){
          // Pure triadic sessions never create one-shot PCM. Avoid a
          // synchronous WebView round trip for every scheduled prompt.
          if(closed||failed||!hasTransient)return false;
          if(nativeBytes===null){
            try{nativeBytes=android.bytes(token)}catch(error){fail(error);return true}
            queueMicrotask(()=>{nativeBytes=null});
          }
          return nativeBytes+queuedBytes>HIGH_WATER;
        }
      };
    }
    frame.WorldsPhone=Object.freeze(frame===host?{bind,receive,install}:{bind});
    frame.WorldsLive=Object.freeze({native:true,supported:()=>true,open});
  }
  install(host);
})(window);

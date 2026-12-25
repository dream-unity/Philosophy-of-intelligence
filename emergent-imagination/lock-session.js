'use strict';
// Prepare ONE seekable MP3 before play. Only the native media element drives
// playback. A suspended page can miss every event without losing a trial.
window.CrossDomainTrack = (() => {
  const hz = 16000;
  const delay = (576 + 529) / hz; // LAME encoder and MPEG decoder priming, no Xing tag.
  const speech = window.__relationalSpeech, game = window.DaVinci;

  // Small mono adapter for wasm-media-encoders 0.7.0. Encode in bounded
  // chunks rather than allocating an entire session as floating point PCM.
  async function createEncoder() {
    const {instance} = await WebAssembly.instantiate(await speech.encoderBytes(), {
      wasi_snapshot_preview1:{proc_exit(){throw Error('Encoder stopped')}},
      env:{emscripten_notify_memory_growth(){}}
    });
    const m = instance.exports;
    m._initialize();
    const config = m.malloc(20);
    if (!config) throw Error('Encoder allocation failed');
    // Channels, input Hz, CBR kbit/s, VBR quality (disabled), output Hz.
    new Int32Array(m.memory.buffer, config, 5).set([1,hz,40,0,hz]);
    new Float32Array(m.memory.buffer,config+12,1)[0] = -1;
    const ref = m.enc_init(config);
    m.free(config);
    if (!ref) throw Error('Encoder unavailable');
    const chunks = [];
    function collect(length) {
      if (length < 0) throw Error('Encoding failed');
      if (length) chunks.push(new Uint8Array(m.memory.buffer,m.enc_get_out_buf(ref),length).slice());
    }
    return {
      append(data) {
        const address = m.enc_get_pcm(ref,data.length);
        if (!address) throw Error('No encoder buffer');
        const pointer = new Uint32Array(m.memory.buffer,address,1)[0];
        new Float32Array(m.memory.buffer,pointer,data.length).set(data);
        collect(m.enc_encode(ref,data.length));
      },
      finish() {
        collect(m.enc_flush(ref));
        return new Blob(chunks,{type:'audio/mpeg'});
      },
      close(){m.enc_free(ref)}
    };
  }

  function requirement(s) {
    if (s.voice !== 'recorded' || !s.volume) return 'Select Piper and turn up premise volume for screen-off play.';
    if (s.cadence === 'manual') return 'Select automatic timing or Flow for screen-off play.';
    if (s.mode !== 'free' && s.readKey) return 'Turn off “Speak world cues first” for screen-off play. Device voices need the page open.';
    if (s.guide === 'device') return 'Choose a recorded Imagi Loci voice or turn the cue off for screen-off play.';
    if (!window.WebAssembly || !(window.OfflineAudioContext || window.webkitOfflineAudioContext))
      return 'Open the game in a full browser to prepare screen-off audio.';
    return '';
  }

  // Use the same volume scales and soft peak control as live playback.
  function mix(samples, gain, numbers = false) {
    if (numbers) {
      let peak = 0;
      for (const value of samples) peak = Math.max(peak, Math.abs(value));
      if (peak) gain = Math.min(gain,.98/peak);
    }
    for (let i=0; i<samples.length; i++) {
      const v = samples[i]*gain, a = Math.abs(v);
      samples[i] = numbers || a<=.8 ? v : Math.sign(v)*(.8+.18*Math.tanh((a-.8)/.18));
    }
    return samples;
  }

  async function build(s, settings, signal, progress) {
    const problem = requirement(s);
    if (problem) throw Error(problem);
    const decoder = speech.sessionDecoder(hz), encoder = await createEncoder();
    const limit = (s.duration || 60)*60*hz, interval = Math.round(s.interval*hz);
    const silence = new Float32Array(hz*2), gain = speech.premiseBoostGain(s.volume/100);
    const events = [];
    let frames = 0, lastYield = performance.now(), cue, history = [], round = 0, total = 0;
    function check() {if (signal.aborted) throw new DOMException('Cancelled','AbortError')}
    async function write(length, samples) {
      for (let i=0; i<length; i+=silence.length) {
        check();
        const n = Math.min(length-i,silence.length);
        encoder.append(samples ? samples.subarray(i,i+n) : silence.subarray(0,n));
        frames += n;
        if (performance.now()-lastYield >= 32) {
          progress(Math.min(.999,frames/limit));
          await new Promise(resolve=>setTimeout(resolve,0));
          lastYield = performance.now();
        }
      }
    }
    try {
      while (frames < limit) {
        check();
        const plan = game.planRound(s,history);
        round++;
        for (let first=0; first<plan.size && frames<limit; first+=6) {
          check();
          // Decode in small batches, retaining no PCM from prior rounds.
          const batch = await Promise.all(Array.from({length:Math.min(6,plan.size-first)},(_,j)=>
            speech.buildTrialSequence(plan.ensure(first+j).trial,settings,decoder)));
          for (let j=0; j<batch.length && frames<limit; j++) {
            const i = first+j, start = frames;
            const {samples,segments,sampleRate} = batch[j];
            if (!samples.length || sampleRate!==hz) throw Error('Invalid sample rate or duration');
            for (const segment of segments) {
              const digit = segment.type === 'number';
              mix(samples.subarray(Math.round(segment.start*hz),Math.round(segment.end*hz)),
                digit ? s.digits/100 : gain, digit);
            }
            // Finish a spoken trial, even at the session boundary. Clip only the pause.
            await write(samples.length,samples);
            const speechEnd = frames;
            const deadline = (s.cadence==='starts' ? start : speechEnd)+interval;
            await write(Math.min(limit,deadline)-frames);
            events.push({start:start/hz, speechEnd:speechEnd/hz, end:frames/hz,
              round, number:i+1, position:++total, entry:plan.entries[i]});
          }
        }
        if (frames>=limit) break;
        history = plan.history();
        const start = frames;
        if (s.guide!=='off') {
          if (!cue) cue = mix(await speech.guideSamples(s.guide,s.rate,decoder),gain);
          await write(cue.length,cue);
        }
        const speechEnd = frames;
        await write(Math.min(limit-frames,s.loci*60*hz));
        events.push({start:start/hz,speechEnd:speechEnd/hz,end:frames/hz,round,loci:true,position:total});
      }
      check();
      const file = encoder.finish();
      progress(1);
      return {file,events,total,duration:frames/hz};
    } finally {encoder.close()}
  }

  function eventAt(events, time) {
    let left=0, right=events.length;
    while (left+1<right) {
      const mid=(left+right)>>1;
      if (events[mid].start<=time) left=mid;
      else right=mid;
    }
    return events[left];
  }

  function player({$,settings,parts,saveHistory,formatTime}) {
    const audio=$('lock-audio'), status=$('lock-status'), play=$('play-lock');
    const download=$('save-lock'), share=$('share-lock'), progress=$('lock-build'), panel=$('lock-panel');
    let job,track,url,config,shown,date,priorType,started=false;
    function claimMedia() {
      try {
        if (navigator.audioSession && priorType===undefined) {
          priorType=navigator.audioSession.type;
          navigator.audioSession.type='playback';
        }
      } catch {}
      try {
        // Leave native play/pause/seek handlers intact, even if JS is suspended.
        navigator.mediaSession.metadata = new MediaMetadata({
          title:'Cross-domain Worlds',artist:config.n+'-back · Emergent Imagination',
          album:'Cross-domain Worlds'
        });
      } catch {}
    }
    function mediaState(value) {
      try {navigator.mediaSession.playbackState=value} catch {}
    }
    function sync() {
      if (!track) return;
      const time=audio.ended ? track.duration : Math.max(0,audio.currentTime-delay);
      const event=eventAt(track.events,time);
      if (audio.ended) status.textContent='Session complete. Replay this track or go back to prepare a new session.';
      else if (started && audio.paused) status.textContent='Paused. Press play to resume.';
      if (shown!==event) {
        shown=event;
        $('lock-label').textContent='Round '+event.round+' · '+(event.loci?'Imagi Loci':'Trial '+event.number+' / '+config.trialsPerRound);
        $('lock-lines').textContent=event.loci?'Imagi Loci':config.hide?'Imagine the connections.':game.lines(event.entry.trial).join('\n');
        const key=event.loci||config.hide?'':Object.entries(event.entry.worlds).filter(([,w])=>w).map(([l,w])=>l+' — '+w).join(' · ');
        $('lock-caption').textContent=event.loci?'Walk your familiar route and recall each world.':
          (event.entry.target?'Compare with trial '+(event.position-config.n)+'.':'Warm-up · Hold this pattern.')+(key?' '+key:'');
      }
      const listening=time<event.speechEnd;
      $('lock-remaining').textContent=audio.ended?'Complete':
        (listening?'Listen':event.loci?'Recall':'Think')+' · '+formatTime(1000*((listening?event.speechEnd:event.end)-time));
    }
    function checkpoint() {
      if (!track || !started) return;
      // A seek must not give credit for skipped trials. Only count complete
      // prompts inside the browser's played time ranges, including after thaw.
      const ranges=audio.played, recent=[];
      let total=0, rounds=0, seconds=0, i=0;
      for (let r=0;r<ranges.length;r++) seconds+=ranges.end(r)-ranges.start(r);
      for (const e of track.events) {
        while(i<ranges.length && ranges.end(i)<e.start+delay) i++;
        if(i===ranges.length) break;
        if(ranges.start(i)>e.start+delay+.04 || ranges.end(i)+.04<(e.loci?e.end:e.speechEnd)+delay) continue;
        if (e.loci) {if (e.end-e.speechEnd>=config.loci*60-.001) rounds++}
        else { total++; recent.push(e); if(recent.length>10) recent.shift() }
      }
      if (!total) return;
      const {n,count,directions,trialsPerRound}=config;
      saveHistory({date,n,count,directions,trialsPerRound,total,rounds,seconds:Math.floor(seconds),
        recent:recent.map(e=>game.summary(e.entry,e.position,n))});
    }
    function close() {
      if(!job) return;
      job.abort(); job=null;
      checkpoint();
      track=shown=null;
      audio.pause();
      if(url) {
        audio.removeAttribute('src');audio.load();
        URL.revokeObjectURL(url);url=null;
      }
      download.removeAttribute('href');
      share.hidden=true;
      share.onclick=null;
      if(started || priorType!==undefined) {
        mediaState('none');
        try {navigator.mediaSession.metadata=null} catch {}
      }
      try {if(priorType!==undefined) navigator.audioSession.type=priorType} catch {}
      priorType=undefined;started=false;
      panel.hidden=true;
    }
    async function open() {
      const pending = job = new AbortController();
      config=settings();
      $('setup').hidden=true;
      panel.hidden=false;
      play.hidden=audio.hidden=$('lock-stage').hidden=download.parentElement.hidden=true;
      progress.hidden=false;progress.value=0;
      $('lock-back').textContent='‹ Cancel preparation';
      $('lock-settings').textContent=config.n+'-back · '+(config.duration?config.duration+' min':'60 min on repeat')+
        ' · Imagi Loci after '+config.trialsPerRound+(config.trialsPerRound===1?' trial':' trials');
      status.textContent='Preparing the full recording. Keep this page open and your screen on until playback starts.';
      window.scrollTo(0,0);
      try {
        const result=await build(config,parts(config),pending.signal,value=>{if(job===pending)progress.value=value});
        if (job!==pending) return;
        url=URL.createObjectURL(result.file);
        track=result;
        audio.loop=!config.duration;
        audio.src=download.href=url;
        download.download='Cross-domain-Worlds-'+config.n+'-back-'+(config.duration||60)+'min.mp3';
        play.hidden=download.parentElement.hidden=false;
        try {
          if (navigator.share && navigator.canShare) {
            const file=new File([result.file],download.download,{type:'audio/mpeg'});
            if (navigator.canShare({files:[file]})) {
              share.hidden=false;
              share.onclick=async()=>{
                try {await navigator.share({files:[file]})}
                catch(e) {
                  if (e.name!=='AbortError' && job===pending) status.textContent='Use Save session MP3 to open the recording in another app.';
                }
              };
            }
          }
        } catch {}
        play.textContent='Play session';
        status.textContent='Ready. Tap Play session, then lock your screen once you hear the first words.';
        play.focus({preventScroll:true});
      } catch(error) {
        if (job!==pending) return;
        console.error('Screen-off preparation failed',error);
        status.textContent='Couldn’t prepare the full recording. Try again with a shorter duration or open the offline game in a full browser.';
      } finally {
        if(job===pending) {progress.hidden=true;$('lock-back').textContent='‹ Back to settings'}
      }
    }
    play.onclick=()=>{
      if(!track) return;
      const current=track;
      claimMedia();
      audio.hidden=false;
      audio.play().catch(()=>{
        if (track!==current) return;
        audio.hidden=false;
        status.textContent='Use the audio player below or save the MP3 and play it on your phone.';
      });
    };
    audio.addEventListener('playing',()=>{
      if (!track) return;
      if (!started) {date=Date.now();started=true}
      mediaState('playing');
      play.hidden=true;
      audio.hidden=$('lock-stage').hidden=false;
      status.textContent='You can lock your screen now. Leave this tab open. The quiet intervals are part of the session.';
      sync();
    });
    audio.addEventListener('pause',()=>{
      if (!track || audio.ended) return;
      mediaState('paused');
      status.textContent='Paused. Press play to resume.';
      sync();checkpoint();
    });
    audio.addEventListener('ended',()=>{
      if(!track) return;
      sync();checkpoint();mediaState('none');
    });
    audio.addEventListener('error',()=>{
      if (!track) return;
      status.textContent='This browser could not play the track. Save the MP3 and open it in your music player.';
    });
    for(const name of ['timeupdate','seeked','durationchange'])audio.addEventListener(name,sync);
    document.addEventListener('visibilitychange',()=>{
      sync();
      if (document.visibilityState==='visible' && audio.ended) checkpoint();
    });
    window.addEventListener('pageshow',sync);
    window.addEventListener('pagehide',checkpoint);
    return {open,close};
  }
  return {player,requirement,build,eventAt};
})();

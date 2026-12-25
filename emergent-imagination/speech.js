'use strict';
// Single-voice trials use the original full-sentence library. Headphone
// trials use separate recorded words and phrases from three speakers.
(function exposeRelationalSpeech(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.__relationalSpeech = api;
})(typeof window !== 'undefined' ? window : globalThis, () => {
  const {LETTERS: alphabet, DIRECTIONS: compass} = window.__relationalPremiseCore;
  const DATA = {letters:alphabet, directions:compass, sampleRate:22050};
  // The old packs remain available to previously cached pages. Each new
  // request carries four complete sentences. Test audio needs no network.
  const files = new Map();
  const unpack = encoded => {
    const binary = atob(encoded), result = new Uint8Array(binary.length);
    for (let i=0;i<result.length;i++) result[i]=binary.charCodeAt(i);
    return result.buffer;
  };
  function readFile(path, priority='high'){
    if(files.has(path)){
      const item=files.get(path);files.delete(path);files.set(path,item);return item;
    }
    const pending=(async()=>{
      for(let i=0;i<2;i++){
        const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),i?4200:2600);
        try{
          const response=await fetch(path,{signal:controller.signal,priority,cache:'force-cache'});
          if(!response.ok)throw Error('Recording unavailable');
          const bytes=await response.arrayBuffer();
          if(!bytes.byteLength)throw Error('Empty recording');
          return bytes;
        }catch(e){if(i)throw e}
        finally{clearTimeout(timeout)}
      }
    })();
    files.set(path,pending);
    if(files.size>80)files.delete(files.keys().next().value);
    pending.catch(()=>{if(files.get(path)===pending)files.delete(path)});
    return pending;
  }
  function locationFor(key){
    const [a,direction,b]=key.split('|'), i=alphabet.indexOf(a),j=alphabet.indexOf(b);
    if(i<0||j<0||i===j||!DIRECTIONS.includes(direction))throw Error('Unknown recording');
    const id=i%8*23+j-Number(j>i);
    return ['speech/fast/'+direction+'-'+Math.floor(i/8)+'/'+Math.floor(id/4)+'.bin',id%4];
  }
  async function getRecording(key){
    if(window.EI_AUDIO_TEST?.[key])return unpack(window.EI_AUDIO_TEST[key]);
    const [path,slot]=locationFor(key);
    const encoded=new TextDecoder().decode(await readFile(path)).split('\n')[slot];
    if(!encoded?.startsWith('T2dnUw'))throw Error('Invalid recording');
    return unpack(encoded);
  }
  function preload(trial){
    if(!trial.tracks)for(const p of trial.premises){
      const key=p.subject+'|'+p.relation+'|'+p.object;
      if(!window.EI_AUDIO_TEST?.[key])readFile(locationFor(key)[0],'low').catch(()=>{});
    }
    if(trial.numberPrefixes||trial.numberSuffixes)readFile('speech/small-digits.json','low').catch(()=>{});
  }
  function preloadGuide(voice){
    if(voice==='heart'||voice==='emma')readFile('audio/palace-'+voice+'.mp3','low').catch(()=>{});
  }
  const LETTERS = Object.freeze(Array.from(DATA.letters));
  const DIRECTIONS = Object.freeze(DATA.directions.map(direction => direction.code));
  const RATES = Object.freeze([.6, .75, .9, 1, 1.1, 1.25, 1.5, 1.8]);
  const SAMPLE_RATE = Number.isFinite(DATA.sampleRate) && DATA.sampleRate > 0 ? DATA.sampleRate : 22050;
  // Startup protection belongs to the controller's initial scheduled start.
  // Do not insert a new artificial lead-in or tail on every queued trial.
  const LEAD_SECONDS = 0, TAIL_SECONDS = 0;
  const CACHE_LIMIT = 48, PROCESSED_CACHE_LIMIT = 64, DECODE_TIMEOUT_MS = 10000;
  const decodedByContext = new WeakMap(), processedByContext = new WeakMap();
  let defaultDecoder = null;
  const bound = (value, minimum, maximum, fallback) => Number.isFinite(Number(value)) ? Math.max(minimum, Math.min(maximum, Number(value))) : fallback;

  // The top half of the control is deliberately a stronger speech boost:
  // 100% = unity; 150% = +10 dB; 200% = +20 dB before peak control.
  // This is a control scale, not a claim about subjective perceived loudness.
  const MAX_PREMISE_GAIN = 10;
  const premiseBoostGain = volume => volume <= 1 ? volume : Math.pow(10, volume - 1);
  let premisePeakCurve = null;
  function getPremisePeakCurve() {
    if (premisePeakCurve) return premisePeakCurve;
    const count = 65537, curve = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = (2 * i / (count - 1) - 1) * MAX_PREMISE_GAIN;
      const magnitude = Math.abs(x);
      curve[i] = magnitude <= .8 ? x : Math.sign(x) * (.8 + .18 * Math.tanh((magnitude - .8) / .18));
    }
    // Exact zero prevents a DC signal while paused or muted.
    curve[(count - 1) / 2] = 0;
    premisePeakCurve = curve;
    return curve;
  }

  function normaliseSettings(settings = {}) {
    const rate = Number(settings.rate);
    return { rate: RATES.includes(rate) ? rate : 1, gap: bound(settings.gap, 0, 2, 0),
      volume: bound(settings.volume, 0, 1, .85), premiseVolume: bound(settings.premiseVolume, 0, 2, .8),
      laneGains:[0,1,2].map(i=>bound(settings.laneGains?.[i],.5,1.3,1)),
      listeningOnly: settings.listeningOnly === true };
  }
  function decoderFor(context) {
    if (context && typeof context.decodeAudioData === 'function') return context;
    const environment = typeof window !== 'undefined' ? window : globalThis;
    const AudioContext = environment.AudioContext || environment.webkitAudioContext;
    if (!AudioContext) throw new Error('This browser cannot decode relational audio.');
    if (!defaultDecoder || defaultDecoder.state === 'closed') defaultDecoder = new AudioContext();
    return defaultDecoder;
  }
  async function numberRecording(digit) {
    if (!Number.isInteger(digit) || digit<1 || digit>9)throw Error('Invalid digit');
    const data=JSON.parse(new TextDecoder().decode(await readFile('speech/small-digits.json')));
    return unpack(data[digit]);
  }
  async function decodeClip(key, decoderContext, number = false) {
    const context = decoderFor(decoderContext), cacheKey = number ? `number:${key}` : key;
    let cache = decodedByContext.get(context);
    if (!cache) { cache = new Map(); decodedByContext.set(context, cache); }
    if (cache.has(cacheKey)) {
      const found = cache.get(cacheKey); cache.delete(cacheKey); cache.set(cacheKey, found); return found;
    }
    const recording = await (number ? numberRecording(key) : getRecording(key));
    const pending = new Promise((resolve, reject) => {
      let settled = false;
      const timeout = setTimeout(() => finish(null, new Error('Relational audio decoding timed out. Tap Resume to retry.')), DECODE_TIMEOUT_MS);
      function finish(buffer, error) {
        if (settled) return;
        settled = true; clearTimeout(timeout);
        if (error) reject(error);
        else if (!buffer || !Number.isFinite(buffer.sampleRate) || buffer.sampleRate <= 0 || !buffer.length || !buffer.numberOfChannels) reject(new Error('Relational audio decoded to an invalid recording.'));
        else resolve(buffer);
      }
      try {
        const result = context.decodeAudioData(recording, buffer => finish(buffer), () => finish(null, new Error('The browser could not decode a relational audio recording.')));
        if (result && typeof result.then === 'function') result.then(buffer => finish(buffer), () => finish(null, new Error('The browser could not decode a relational audio recording.')));
      } catch (_) { finish(null, new Error('The browser could not decode a relational audio recording.')); }
    });
    cache.set(cacheKey, pending);
    while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
    pending.catch(() => { if (cache.get(cacheKey) === pending) cache.delete(cacheKey); });
    return pending;
  }
  function monoSamples(buffer) {
    const samples = new Float32Array(buffer.length);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const input = buffer.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) samples[i] += input[i] / buffer.numberOfChannels;
    }
    return samples;
  }
  function trimEdgeSilence(input, sampleRate) {
    let peak = 0;
    for (let i = 0; i < input.length; i++) peak = Math.max(peak, Math.abs(input[i]));
    // A deliberately low threshold retains quiet consonants and breath sounds.
    // Only the two outer edges are inspected; pauses within speech are untouched.
    const threshold = Math.max(0.000001, peak * .0001);
    let first = 0, last = input.length - 1;
    while (first < input.length && Math.abs(input[first]) < threshold) first++;
    while (last > first && Math.abs(input[last]) < threshold) last--;
    if (first === input.length) return { samples: input.slice(), start: 0, end: input.length, leadingRemoved: 0, trailingRemoved: 0 };
    const start = Math.max(0, first - Math.round(.018 * sampleRate));
    const end = Math.min(input.length, last + 1 + Math.round(.025 * sampleRate));
    return { samples: input.slice(start, end), start, end, leadingRemoved: start, trailingRemoved: input.length - end };
  }
  function timeStretch(input, sampleRate, rate) {
    if (rate === 1 || input.length < 2) return input.slice();
    // Waveform-similarity overlap-add shortens speech without resampling it.
    // Each analysis window retains the original pitch; aligned overlaps avoid
    // the pitch increase that AudioBufferSourceNode.playbackRate would produce.
    const hop = Math.max(16, Math.round(.02 * sampleRate)), window = hop * 2;
    const length = Math.max(1, Math.round(input.length / rate));
    if (length < window || input.length < window) return input.slice();
    const output = new Float32Array(length);
    output.set(input.subarray(0, window));
    const radius = Math.max(1, Math.round(.008 * sampleRate));
    const stride = Math.max(1, Math.floor(sampleRate / 8000));
    let previous = 0, filled = window;
    function copyWindow(position, source, overlap) {
      for (let i = 0; i < overlap; i++) {
        const mix = (i + 1) / (overlap + 1);
        output[position + i] = output[position + i] * (1 - mix) + input[source + i] * mix;
      }
      output.set(input.subarray(source + overlap, source + window), position + overlap);
      filled = position + window;
    }
    for (let position = hop; position + window < length; position += hop) {
      const ideal = Math.min(input.length - window, Math.round(position * rate));
      const low = Math.max(previous + 1, ideal - radius), high = Math.min(input.length - window, ideal + radius);
      let best = Math.max(low, Math.min(high, ideal)), score = -Infinity, energy = 0;
      for (let i = 0; i < hop; i += stride) energy += output[position + i] * output[position + i];
      const correlation = source => {
        let dot = 0, candidateEnergy = 0;
        for (let i = 0; i < hop; i += stride) {
          const value = input[source + i]; dot += output[position + i] * value; candidateEnergy += value * value;
        }
        return dot / (Math.sqrt(energy * candidateEnergy) + 1e-15) - .0001 * Math.abs(source - ideal) / radius;
      };
      if (energy > 1e-12 && high >= low) {
        for (let candidate = low; candidate <= high; candidate += stride) {
          const value = correlation(candidate);
          if (value > score) { score = value; best = candidate; }
        }
        const coarse = best;
        for (let candidate = Math.max(low, coarse - stride + 1); candidate <= Math.min(high, coarse + stride - 1); candidate++) {
          const value = correlation(candidate);
          if (value > score) { score = value; best = candidate; }
        }
      }
      copyWindow(position, best, hop); previous = best;
    }
    // Anchor the end to the actual complete recording, preserving the final
    // consonant and its retained safety margin rather than truncating a frame.
    const finalPosition = length - window, overlap = Math.max(0, Math.min(window, filled - finalPosition));
    copyWindow(finalPosition, input.length - window, overlap);
    return output;
  }
  // Pitch-preserving tempo adjustment used to monopolise the UI thread,
  // especially at 3 premises with two number streams on a phone.
  let tempoWorker, serial=0;
  const jobs=new Map();
  function stopWorker(){
    tempoWorker?.terminate();tempoWorker=null;
    for(const callback of jobs.values())callback();
    jobs.clear();
  }
  function stretch(samples,hz,rate){
    if(rate===1)return samples;
    if(tempoWorker===undefined&&typeof Worker!=='undefined'){
      try{
        const script=timeStretch.toString()+';onmessage=({data:d})=>{const out=timeStretch(d.samples,d.hz,d.rate);postMessage({id:d.id,out},[out.buffer])}';
        const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
        tempoWorker=new Worker(url);URL.revokeObjectURL(url);
        tempoWorker.onerror=stopWorker;
        tempoWorker.onmessage=({data})=>{jobs.get(data.id)?.(data.out);jobs.delete(data.id)};
      }catch{tempoWorker=null}
    }
    if(!tempoWorker)return timeStretch(samples,hz,rate);
    return new Promise(resolve=>{
      const id=++serial;
      jobs.set(id,result=>resolve(result||timeStretch(samples,hz,rate)));
      try{tempoWorker.postMessage({id,samples,hz,rate})}catch{stopWorker()}
    });
  }
  function processedClip(part, config, context) {
    let cache = processedByContext.get(context);
    if (!cache) { cache = new Map(); processedByContext.set(context, cache); }
    const key = `${part.type}:${part.key}@${config.rate}`;
    if (cache.has(key)) { const found = cache.get(key); cache.delete(key); cache.set(key, found); return found; }
    const pending = decodeClip(part.key, context, part.type === 'number').then(async buffer => {
      const trimmed = trimEdgeSilence(monoSamples(buffer), buffer.sampleRate);
      const size=trimmed.samples.length;
      return { samples: await stretch(trimmed.samples, buffer.sampleRate, config.rate), sampleRate:buffer.sampleRate,
        originalSamples:buffer.length, trimmedSamples:size,
        leadingRemoved: trimmed.leadingRemoved, trailingRemoved: trimmed.trailingRemoved };
    });
    cache.set(key, pending);
    while (cache.size > PROCESSED_CACHE_LIMIT) cache.delete(cache.keys().next().value);
    pending.catch(() => { if (cache.get(key) === pending) cache.delete(key); });
    return pending;
  }
  function statementPart(statement, index, gapAfter) {
    if (!statement || !LETTERS.includes(statement.subject) || !LETTERS.includes(statement.object) || statement.subject === statement.object || !DIRECTIONS.includes(statement.relation)) throw new Error('Cannot speak an invalid relational statement.');
    const name = DATA.directions.find(direction => direction.code === statement.relation).name;
    return { type: 'statement', key: `${statement.subject}|${statement.relation}|${statement.object}`,
      text: `${statement.subject} is ${name} of ${statement.object}`, statementIndex: index, statement, gapAfter };
  }
  async function combine(parts, settings, decoderContext) {
    const config = normaliseSettings(settings), context = decoderFor(decoderContext);
    const processed = await Promise.all(parts.map(part => processedClip(part, config, context)));
    const sampleRate = processed[0].sampleRate;
    if (processed.some(clip => clip.sampleRate !== sampleRate)) throw new Error('Relational recordings decoded at inconsistent sample rates. Tap Resume to retry.');
    const clips = parts.map((part, i) => ({ ...part, ...processed[i], gapSamples: Math.round(part.gapAfter * sampleRate) }));
    const length = clips.reduce((sum, part) => sum + part.samples.length + part.gapSamples, 0);
    const samples = new Float32Array(length), markers = [], segments = [];
    let cursor = 0;
    for (const part of clips) {
      const start = cursor / sampleRate, end = (cursor + part.samples.length) / sampleRate;
      const previous = markers[markers.length - 1];
      if (previous?.index === part.statementIndex) previous.end = end;
      else markers.push({ index: part.statementIndex, statement: part.statement, start, end });
      samples.set(part.samples, cursor);
      segments.push({ type: part.type, key: part.key, text: part.text, start, end,
        originalSamples: part.originalSamples, trimmedSamples: part.trimmedSamples,
        leadingRemoved: part.leadingRemoved, trailingRemoved: part.trailingRemoved });
      cursor += part.samples.length + part.gapSamples;
    }
    return { samples, sampleRate, duration: length / sampleRate, playbackDuration: length / sampleRate,
      rate: config.rate, volume: config.volume, markers, segments };
  }
  async function buildTrialSequence(trial, settings = {}, decoderContext) {
    if (!trial || !Array.isArray(trial.premises) || trial.premises.length < 1 || trial.premises.length > 3) throw new Error('A relational trial needs one to three premises.');
    const config = normaliseSettings(settings), hasPrefixes = Object.hasOwn(trial, 'numberPrefixes'), hasSuffixes = Object.hasOwn(trial, 'numberSuffixes');
    for (const [field, label] of [['numberPrefixes', 'prefixes'], ['numberSuffixes', 'suffixes']]) {
      if (Object.hasOwn(trial, field) && (!Array.isArray(trial[field]) || trial[field].length !== trial.premises.length ||
        !Array.from(trial[field]).every(digit => Number.isInteger(digit) && digit >= 1 && digit <= 9))) throw new Error(`Number ${label} must contain one digit from 1 to 9 for each premise.`);
    }
    const parts = [];
    trial.premises.forEach((statement, index) => {
      const gapAfter = index < trial.premises.length - 1 ? config.gap : 0;
      const spoken = statementPart(statement, index, hasSuffixes ? 0 : gapAfter);
      if (hasPrefixes) parts.push({ type: 'number', key: trial.numberPrefixes[index], text: String(trial.numberPrefixes[index]), statementIndex: index, statement, gapAfter: 0 });
      parts.push(spoken);
      if (hasSuffixes) parts.push({ type: 'number', key: trial.numberSuffixes[index], text: String(trial.numberSuffixes[index]), statementIndex: index, statement, gapAfter });
    });
    return combine(parts, config, decoderContext);
  }

  // Each position owns a complete vocabulary from one speaker. The embedded
  // PCM needs neither network requests nor device TTS during headphone play.
  // The cast downloads independently so classic sessions can start immediately.
  // The offline version already has all of the audio before these functions run.
  const voiceCache = new Map();
  const castTag=typeof document!=='undefined'&&document.getElementById('headphone-cast');
  let castPending=null;
  if(castTag&&!window.EI_CAST&&castTag.addEventListener) {
    castPending=new Promise(resolve=>{
      const finish=()=>resolve(!!window.EI_CAST);
      castTag.addEventListener('load',finish,{once:true});
      castTag.addEventListener('error',finish,{once:true});
      // Covers a failed fast request before this deferred script started.
      if(document.readyState==='complete')finish();
      else window.addEventListener('load',finish,{once:true});
    });
  }
  function castPart(lane, key, hz){
    const id=lane+':'+key+'@'+hz;
    if(voiceCache.has(id))return voiceCache.get(id);
    const packed=window.EI_CAST?.[lane]?.[key];
    if(!packed)throw Error('Headphone voice unavailable. Reload the game.');
    const data=new DataView(unpack(packed)), count=data.byteLength/2;
    const pcm=new Float32Array(count);
    for(let i=0;i<count;i++)pcm[i]=data.getInt16(i*2,true)/32768;
    let samples=pcm;
    if(hz!==SAMPLE_RATE){
      // Some devices require a native 44.1 or 48 kHz context.
      samples=new Float32Array(Math.round(count*hz/SAMPLE_RATE));
      for(let i=0;i<samples.length;i++){
        const pos=i*SAMPLE_RATE/hz, j=Math.floor(pos);
        samples[i]=pcm[j]+(pos-j)*(pcm[Math.min(count-1,j+1)]-pcm[j]);
      }
    }
    if(voiceCache.size>=384)voiceCache.clear();
    voiceCache.set(id,samples);
    return samples;
  }
  // Front and final letter readings come from their natural positions
  // in complete spoken sentences. Join them with the speaker's own phrase.
  // Change speed only for the finished sentence and only at the user's rate.
  function castLine(p,lane,config,hz) {
    statementPart(p,0,0);
    const start=castPart(lane,'s'+p.subject,hz);
    const middle=castPart(lane,'d'+p.relation,hz);
    const end=castPart(lane,'o'+p.object,hz);
    const line=new Float32Array(start.length+middle.length+end.length);
    line.set(start);
    line.set(middle,start.length);
    line.set(end,start.length+middle.length);
    return stretch(line,hz,config.rate);
  }

  // One stereo buffer and one marker per premise, including any leading
  // and trailing digits. Keep both ears on the same sample clock.
  async function stereoBuffers(trial,config,decoder,token,sampleRate=decoder.sampleRate) {
    if(!window.EI_CAST && !(await castPending))throw Error('Headphone voices failed to load. Reload the game.');
    const digit=key=>key?processedClip({type:'number',key},config,decoder):null;
    const rows=await Promise.all(trial.tracks[0].premises.map(async(_,i)=>{
      const [prefix,voices,suffix]=await Promise.all([
        digit(trial.numberPrefixes?.[i]),
        Promise.all(trial.tracks.map((t,lane)=>castLine(t.premises[i],lane,config,sampleRate))),
        digit(trial.numberSuffixes?.[i])
      ]);
      // No lane has a delay or a separate clock. Wait for the longest
      // natural ending before the next group or number cue can begin.
      return {voices,prefix:prefix?.samples,suffix:suffix?.samples,
        size:Math.max(...voices.map(x=>x.length))};
    }));
    const gap=Math.round(config.gap*sampleRate);
    const length=rows.reduce((n,r)=>n+(r.prefix?.length||0)+r.size+(r.suffix?.length||0),gap*(rows.length-1));
    const premiseBuffer=decoder.createBuffer(2,length,sampleRate);
    const numberBuffer=trial.numberPrefixes||trial.numberSuffixes?decoder.createBuffer(1,length,sampleRate):null;
    const left=premiseBuffer.getChannelData(0),right=premiseBuffer.getChannelData(1);
    const markers=[],segments=[];
    let cursor=0;
    function writeNumber(samples){
      if(!samples)return;
      const start=cursor;
      const out=numberBuffer.getChannelData(0);
      for(let j=0;j<samples.length;j++)out[cursor++]=samples[j]*config.volume;
      segments.push({type:'number',start:start/sampleRate,end:cursor/sampleRate});
    }
    rows.forEach((row,index)=>{
      const begin=cursor;
      writeNumber(row.prefix);
      const speechStart=cursor;
      row.voices.forEach((samples,lane)=>{
        if(trial.soloLane!=null&&trial.soloLane!==lane)return;
        // Hard sides, coherent centre. No delay, artificial widening, or
        // opposite-ear reflections. Account for binaural summation.
        const gain=[.71,.52,.8][lane]*config.laneGains[lane];
        const start=cursor;
        for(let j=0;j<samples.length;j++){
          const v=gain*samples[j];
          if(lane!==2)left[start+j]+=v;
          if(lane!==0)right[start+j]+=v;
        }
      });
      cursor+=row.size;
      segments.push({type:'statement',start:speechStart/sampleRate,end:cursor/sampleRate});
      writeNumber(row.suffix);
      markers.push({index,start:begin/sampleRate,end:cursor/sampleRate,statement:trial.tracks.map(t=>t.premises[index])});
      if(index+1<rows.length)cursor+=gap;
    });
    // One constant attenuation for both ears, preserving relative levels
    // and transients even with all voice trims at their maximum.
    let peak=0;
    for(let i=0;i<length;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
    if(peak>.68){
      const scale=.68/peak;
      for(let i=0;i<length;i++){left[i]*=scale;right[i]*=scale;}
    }
    return {stereo:true,buffer:premiseBuffer,premiseBuffer,numberBuffer,sampleRate,duration:length/sampleRate,
      playbackDuration:length/sampleRate,markers,segments,rate:config.rate,generation:token};
  }

  function createPlayer(environment = typeof window !== 'undefined' ? window : globalThis) {
    let digitDecoder = null;
    let context = null, preparation = null, disposed = false, generation = 0, preparationGeneration = 0;
    let nextId = 0, abortPreparation = null, contextListener = null;
    let stereoGain=null, premiseGain = null, premisePeakControl = null, premiseVolume = .8, explicitPremiseVolume = false;
    const active = new Set(), drains = new Set();
    const diagnostics = { backend: 'persistent-webaudio', contextsCreated: 0, prepared: 0, scheduled: 0,
      completed: 0, cancelled: 0, failed: 0, lateSchedules: 0, ambientRequested: false, lastError: '' };
    const later = (callback, delay) => environment.setTimeout(callback, delay);
    const clear = handle => { if (handle !== null && handle !== undefined) environment.clearTimeout(handle); };
    const available = () => !disposed && !!(environment.AudioContext || environment.webkitAudioContext);
    const audioTime = () => context ? context.currentTime : 0;
    const aborted = () => { const error = new Error('Audio preparation cancelled.'); error.name = 'AbortError'; return error; };

    function applyPremiseVolume(smooth = true) {
      if (!context || !premiseGain) return;
      // No waveshaping on the stereo path. The maximum clean boost
      // is bounded by the headroom reserved in stereoBuffers.
      const level=premiseVolume<=1?premiseVolume:1+.36*(premiseVolume-1);
      ramp(stereoGain.gain,level,smooth);
      ramp(premiseGain.gain,premiseBoostGain(premiseVolume)/MAX_PREMISE_GAIN,smooth);
    }
    function ramp(parameter,target,smooth) {
      const time = context.currentTime;
      if (smooth && context.state === 'running' && typeof parameter.linearRampToValueAtTime === 'function') {
        // All scheduled premise sources share this bus. A short transition
        // avoids a click while changing the currently sounding recording.
        if (typeof parameter.cancelAndHoldAtTime === 'function') parameter.cancelAndHoldAtTime(time);
        else {
          const current = parameter.value;
          parameter.cancelScheduledValues?.(time);
          parameter.setValueAtTime(current, time);
        }
        parameter.linearRampToValueAtTime(target, time + .012);
      } else {
        parameter.cancelScheduledValues?.(time);
        if (typeof parameter.setValueAtTime === 'function') parameter.setValueAtTime(target, time);
        else parameter.value = target;
      }
    }
    function setPremiseVolume(value) {
      premiseVolume = bound(value, 0, 2, premiseVolume);
      explicitPremiseVolume = true;
      applyPremiseVolume();
      return premiseVolume;
    }

    // Opt in only for a real training session. Test audio and other games
    // keep their normal mixing behaviour. No microphone or recorder is used.
    let session=null, priorType, streamOutput=null, element=null, bus=null, startingOutput=null;
    const android=environment.navigator?.userAgentData?.platform==='Android' ||
      /Android/i.test(environment.navigator?.userAgent||'');
    const useMediaOutput=()=>android && session && (!session.stereo || session.androidMedia===true);
    function disconnectStream() {
      const current=element;
      element=null;
      startingOutput?.finish();
      if (current) {
        current.onpause=current.onplay=current.onerror=null;
        current.pause(); current.srcObject=null;
      }
      for (const track of streamOutput?.stream.getTracks() || []) track.stop();
      streamOutput=null;
    }
    function directOutput() {
      disconnectStream();
      bus.disconnect();
      bus.connect(context.destination);
    }
    function playOutput() {
      const current=element;
      if (!current || session?.paused()) return;
      if(startingOutput)return startingOutput.ready;
      // A running Web Audio clock does not mean the Android player is
      // consuming the stream yet. Gate the very first sample on BOTH clocks.
      let resolve,timer;
      const gate=startingOutput={ready:new Promise(r=>{resolve=r}),finish(){
        if(startingOutput!==gate)return;
        startingOutput=null;clear(timer);resolve();
      }};
      const fallback=()=>{
        if(startingOutput!==gate)return;
        if(current===element && session && !session.paused())directOutput();
        gate.finish();
      };
      timer=later(fallback,1500);
      try {Promise.resolve(current.play()).then(gate.finish,fallback)} catch {fallback()}
      return gate.ready;
    }
    function stereoChannels(node) {
      // Preserve the phantom centre, as well as single-channel guide cues.
      try {node.channelCount=2;node.channelCountMode='explicit';node.channelInterpretation='speakers'} catch {}
    }
    function attachOutput() {
      if (!context || !session || element) return;
      // Use one hardware clock by default for headphones. The Android media
      // bridge is available for phones that require it for lock-screen focus.
      if (!useMediaOutput() || !context.createMediaStreamDestination || !environment.Audio) return;
      try {
        const output=element=new environment.Audio();
        streamOutput=context.createMediaStreamDestination();
        stereoChannels(streamOutput);
        if(session.stereo&&streamOutput.stream?.getAudioTracks?.()[0]?.getSettings?.()?.channelCount===1){
          directOutput();return;
        }
        output.playsInline=true;
        output.srcObject=streamOutput.stream;
        output.onerror=()=>{if (element===output) directOutput()};
        output.onpause=()=>{if (element===output && output.paused && !session.paused()) session.pause()};
        output.onplay=()=>{if (element===output && !output.paused && session.paused()) session.resume()};
        bus.disconnect();
        bus.connect(streamOutput);
        playOutput();
      } catch {directOutput()}
    }
    function beginPlayback(controls) {
      session=controls;
      try {
        const audio=environment.navigator?.audioSession;
        if (audio) {priorType=audio.type; audio.type='playback'}
      } catch {}
      attachOutput();
    }
    function pausePlayback() {startingOutput?.finish();element?.pause()}
    function resumePlayback() {
      if (!session || session.paused()) return;
      if (element?.paused) playOutput();
      if (context && ['suspended','interrupted'].includes(context.state)) {
        try {context.resume().catch(()=>{})} catch {}
      }
    }
    function requestAmbient() {
      if (session) return;
      // Chromium's direct Web Audio output already avoids media-element audio
      // focus. The optional Audio Session API requests mixing on supporting UAs.
      try {
        const session = environment.navigator?.audioSession;
        if (session && session.type !== 'ambient') session.type = 'ambient';
        diagnostics.ambientRequested = !!session && session.type === 'ambient';
      } catch (_) { /* Unsupported/read-only implementations use direct Web Audio. */ }
    }
    function prepare() {
      if (!available()) return Promise.resolve(false);
      if (preparation) return preparation;
      requestAmbient();
      let preparedContext, resume, prepToken;
      try {
        if (!context || context.state === 'closed') {
          const AudioContext = environment.AudioContext || environment.webkitAudioContext;
          // Let the browser choose the output device's native sample rate.
          // The 22.05 kHz voice library is not the clock of the audio device.
          try { context = new AudioContext({latencyHint:useMediaOutput()?'interactive':'playback'}); }
          catch (_) { context = new AudioContext(); }
          diagnostics.contextsCreated++;digitDecoder=null;
          premiseGain = context.createGain();
          premisePeakControl = context.createWaveShaper();
          premisePeakControl.curve = getPremisePeakCurve();
          // No extra latency, filter ringing or gaps between recorded premises.
          // The non-oversampled curve also gives a deterministic sample ceiling.
          premisePeakControl.oversample = 'none';
          premiseGain.connect(premisePeakControl);
          bus=context.createGain();
          premisePeakControl.connect(bus);
          stereoGain=context.createGain();
          stereoChannels(stereoGain);stereoChannels(bus);
          stereoGain.connect(bus);
          bus.connect(context.destination);
          attachOutput();
          applyPremiseVolume(false);
          const observed = context;
          contextListener = () => {
            if (context !== observed || observed.state === 'running' || (!active.size && !drains.size)) return;
            // Interruption pauses the audio clock itself. Keep the scheduled
            // sources intact so a transient focus change cannot skip a trial.
            if (session && observed.state!=='closed') {
              if (observed.state==='suspended' && !session.paused()) resumePlayback();
              return;
            }
            const error = new Error('Audio was interrupted. Tap Resume to replay the trial.');
            for (const item of [...active]) item.finish(false, error);
            for (const drain of [...drains]) drain.finish(false);
          };
          context.addEventListener?.('statechange', contextListener);
        }
        preparedContext = context; prepToken = ++preparationGeneration;
        // Resume from the original Start/Test/Resume gesture.
        resume = preparedContext.state === 'running' ? Promise.resolve() : preparedContext.resume();
      } catch (_) { return Promise.resolve(false); }
      let timeout, abortThisPreparation;
      const pending = Promise.race([
        Promise.all([resume,startingOutput?.ready]).then(() => !disposed && context === preparedContext && preparationGeneration === prepToken && preparedContext.state === 'running', () => false),
        new Promise(resolve => { timeout = later(() => resolve(false), 3000); }),
        new Promise(resolve => { abortThisPreparation = () => resolve(false); abortPreparation = abortThisPreparation; })
      ]).finally(() => {
        clear(timeout);
        if (preparation === pending) preparation = null;
        if (abortPreparation === abortThisPreparation) abortPreparation = null;
      });
      preparation = pending;
      return pending;
    }
    async function prepareTrial(trial, settings = {}) {
      const token = generation, config = normaliseSettings(settings);
      if (!explicitPremiseVolume) {
        premiseVolume = config.premiseVolume;
        applyPremiseVolume();
      }
      const ready = await prepare(), decoderContext = context;
      if (token !== generation || disposed) throw aborted();
      if (!ready || !decoderContext) throw new Error('The browser could not start audio. Tap Resume or Test audio.');
      if(trial.tracks){
        // Keep the whole stereo mix at the 22.05 kHz cast rate, even
        // with number cues. The optional decoder resamples only the nine
        // 16 kHz digits. Web Audio converts the finished mix for the device.
        const numbered=!!(trial.numberPrefixes||trial.numberSuffixes);
        if(numbered&&!digitDecoder){
          digitDecoder=decoderContext;
          if(decoderContext.sampleRate!==SAMPLE_RATE){
            const Offline=environment.OfflineAudioContext||environment.webkitOfflineAudioContext;
            if(Offline)try {
              const candidate=new Offline(1,1,SAMPLE_RATE);
              if(candidate.sampleRate===SAMPLE_RATE&&typeof candidate.decodeAudioData==='function')digitDecoder=candidate;
            } catch {}
          }
        }
        const decoder=numbered?digitDecoder:decoderContext;
        let prepared;
        try {
          prepared=await stereoBuffers(trial,config,decoder,token,numbered?decoder.sampleRate:SAMPLE_RATE);
        } catch (error) {
          if(decoder===decoderContext||token!==generation||context!==decoderContext||disposed)throw error;
          // Some browsers expose but cannot decode MP3 in an offline context.
          digitDecoder=decoderContext;
          prepared=await stereoBuffers(trial,config,decoderContext,token,decoderContext.sampleRate);
        }
        if(token!==generation||context!==decoderContext||disposed)throw aborted();
        diagnostics.prepared++;
        return prepared;
      }
      const sequence = await buildTrialSequence(trial, config, decoderContext);
      if (token !== generation || context !== decoderContext || disposed) throw aborted();
      const length = sequence.samples.length, sampleRate = sequence.sampleRate;
      const hasNumbers = sequence.segments.some(segment => segment.type === 'number');
      const premiseBuffer = decoderContext.createBuffer(1, length, sampleRate);
      const numberBuffer = hasNumbers ? decoderContext.createBuffer(1, length, sampleRate) : null;
      // Default listening needs no extra gain tracks or JS sample loops.
      if(!hasNumbers){
        premiseBuffer.copyToChannel(sequence.samples,0);
        diagnostics.prepared++;
        return {buffer:premiseBuffer,premiseBuffer,numberBuffer:null,sampleRate,duration:premiseBuffer.duration,
          playbackDuration:premiseBuffer.duration,rate:config.rate,markers:sequence.markers,segments:sequence.segments,generation:token};
      }
      const premiseSamples = premiseBuffer.getChannelData(0), numberSamples = numberBuffer?.getChannelData(0);
      let premisePeak = 0, numberPeak = 0;
      for (const segment of sequence.segments) {
        const first = Math.round(segment.start * sampleRate), last = Math.round(segment.end * sampleRate);
        for (let i = first; i < last; i++) {
          const amplitude = Math.abs(sequence.samples[i]);
          if (segment.type === 'number') numberPeak = Math.max(numberPeak, amplitude);
          else premisePeak = Math.max(premisePeak, amplitude);
        }
      }
      // Sentence gain remains live on its own output bus. Number gain is
      // independent and remains the chosen session setting. Safety scaling
      // is separate per stream, so one stream cannot attenuate the other.
      const premiseSafetyGain = premisePeak ? Math.min(1, .98 / premisePeak) : 1;
      const numberAppliedGain = numberPeak ? Math.min(config.volume, .98 / numberPeak) : config.volume;
      for (const segment of sequence.segments) {
        const first = Math.round(segment.start * sampleRate), last = Math.round(segment.end * sampleRate);
        const output = segment.type === 'number' ? numberSamples : premiseSamples;
        const gain = segment.type === 'number' ? numberAppliedGain : premiseSafetyGain;
        for (let i = first; i < last; i++) output[i] = sequence.samples[i] * gain;
      }
      // Retain a combined pre-master buffer for callers inspecting prepared
      // waveforms. Playback uses only the two isolated tracks below.
      const buffer = hasNumbers ? decoderContext.createBuffer(1, length, sampleRate) : premiseBuffer;
      if (hasNumbers) {
        const combined = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) combined[i] = premiseSamples[i] + numberSamples[i];
      }
      diagnostics.prepared++;
      return { buffer, premiseBuffer, numberBuffer, sampleRate, duration: buffer.duration,
        playbackDuration: buffer.duration, rate: config.rate, volume: config.volume,
        appliedGain: numberAppliedGain, numberAppliedGain, premiseSafetyGain,
        markers: sequence.markers, segments: sequence.segments, generation: token };
    }
    function schedulePrepared(prepared, options = {}) {
      if (!available() || !context || context.state !== 'running') throw new Error('Audio is not ready. Tap Resume to retry.');
      if (!prepared?.buffer || !Number.isFinite(prepared.duration) || prepared.duration <= 0) throw new Error('Prepared audio is invalid.');
      if (prepared.generation !== undefined && prepared.generation !== generation) throw aborted();
      const scheduledContext = context, premiseSource = context.createBufferSource();
      const numberSource = prepared.numberBuffer ? context.createBufferSource() : null;
      const sources = numberSource ? [premiseSource, numberSource] : [premiseSource];
      const requested = Number.isFinite(options.when) ? options.when : context.currentTime;
      const startTime = Math.max(context.currentTime, requested), endTime = startTime + prepared.duration;
      if (requested < context.currentTime - .001) diagnostics.lateSchedules++;
      premiseSource.buffer = prepared.premiseBuffer || prepared.buffer;
      premiseSource.playbackRate.value = 1; premiseSource.connect(prepared.stereo?stereoGain:premiseGain);
      if (numberSource) {
        numberSource.buffer = prepared.numberBuffer; numberSource.playbackRate.value = 1;
        numberSource.connect(bus);
      }
      let settled = false, started = false, nextMarker = 0, watchdog = null, resolveFinished, rejectFinished;
      let remainingSources = sources.length, notifyTimer;
      const finished = new Promise((resolve, reject) => { resolveFinished = resolve; rejectFinished = reject; });
      const item = {
        id: ++nextId, startTime, endTime,
        notify(time) {
          if(settled)return;
          clear(notifyTimer);
          if(time<startTime){notifyTimer=later(()=>item.notify(context.currentTime),Math.max(5,(startTime-time)*1000));return}
          try {
            if (!started) { started = true; if (typeof options.onStart === 'function') options.onStart(ticket); }
            if (settled) return;
            while (nextMarker < prepared.markers.length && time - startTime >= prepared.markers[nextMarker].start) {
              const marker = prepared.markers[nextMarker++];
              if (typeof options.onStatement === 'function') options.onStatement(marker.index, marker.statement);
              if (settled) return;
            }
            if(options.onStatement && nextMarker<prepared.markers.length)
              notifyTimer=later(()=>item.notify(context.currentTime),Math.max(5,(startTime+prepared.markers[nextMarker].start-time)*1000));
          } catch (error) { item.finish(false, error); }
        },
        finish(ok, error) {
          if (settled) return;
          settled = true; active.delete(item); clear(watchdog);
          for (const source of sources) {
            source.onended = null;
            if (!ok) { try { source.stop(); } catch (_) {} }
            try { source.disconnect(); } catch (_) {}
          }
          clear(notifyTimer);
          if (error) { diagnostics.failed++; diagnostics.lastError = error.message || String(error); rejectFinished(error); }
          else { diagnostics[ok ? 'completed' : 'cancelled']++; resolveFinished(ok); }
        },
        snapshot() { return { id: item.id, startTime, endTime, started, duration: prepared.duration, trackCount: sources.length }; }
      };
      const ticket = { id: item.id, startTime, endTime, duration: prepared.duration, finished,
        cancel: () => item.finish(false), get started() { return started; } };
      for (const source of sources) source.onended = () => {
        if (settled) return;
        item.notify(scheduledContext.currentTime);
        if (settled) return;
        // Some mobile contexts report currentTime a hardware buffer behind
        // onended. Cancellations detach onended before stopping the source.
        const tolerance = Math.max(.05, Number(scheduledContext.baseLatency) || 0);
        const complete = scheduledContext.currentTime + tolerance >= endTime;
        if (!complete) item.finish(false, new Error('Audio ended before the complete trial. Tap Resume to retry.'));
        else if (--remainingSources === 0) item.finish(true);
      };
      active.add(item); diagnostics.scheduled++;
      try {
        for (const source of sources) source.start(startTime);
        // Wall timers may be delivered together after screen unlock, ahead
        // of onended. Judge completion by the same clock that rendered audio.
        function checkEnd() {
          if (settled) return;
          const remaining=endTime-scheduledContext.currentTime;
          if (session && remaining<=0) {
            item.notify(scheduledContext.currentTime);
            item.finish(true);
          } else if (session && scheduledContext.state!=='closed') {
            watchdog=later(checkEnd, Math.max(0,remaining)*1000+10000);
          } else item.finish(false,new Error('Audio did not finish. Tap Resume to retry.'));
        }
        watchdog = later(checkEnd, Math.max(0, endTime - context.currentTime) * 1000 + 10000);
        if(options.onStart||options.onStatement)item.notify(context.currentTime);
      } catch (error) { item.finish(false, error); }
      return ticket;
    }
    function cancel() {
      generation++; preparationGeneration++;
      if (abortPreparation) { abortPreparation(); abortPreparation = null; }
      preparation = null;
      for (const item of [...active]) item.finish(false);
      for (const drain of [...drains]) drain.finish(false);

    }
    function outputDrainMs() {
      const reported = Math.max(0, Number(context?.baseLatency) || 0) + Math.max(0, Number(context?.outputLatency) || 0);
      return (Math.max(.06, reported) + .02) * 1000;
    }
    function drainOutput() {
      // onended marks rendering completion. The device can still be emitting
      // buffered samples. Wait only before scored response time or the FINAL
      // release; never insert this delay between continuously queued trials.
      const drainingContext = context, token = generation;
      if (!drainingContext || drainingContext.state !== 'running' || disposed) return Promise.resolve(false);
      const milliseconds = outputDrainMs();
      return new Promise(resolve => {
        let finished = false, timer;
        const pending = { finish(ok) {
          if (finished) return;
          finished = true; clear(timer); drains.delete(pending); resolve(ok);
        } };
        drains.add(pending);
        timer = later(() => pending.finish(token === generation && context === drainingContext && drainingContext.state === 'running' && !disposed), milliseconds);
      });
    }
    function startLead(){
      // Allow the output path to settle only when starting or restarting.
      // Consecutive trials stay contiguous on the same audio timeline.
      return Math.min(.35,Math.max(element ? .24 : .16,2*(Number(context?.baseLatency)||0)));
    }
    async function playTrial(trial, settings = {}, onStatement) {
      cancel();
      const token = generation;
      try {
        const prepared = await prepareTrial(trial, settings);
        if (token !== generation || disposed) return false;
        const finished = await schedulePrepared(prepared, { when: audioTime() + startLead(), onStatement }).finished;
        return finished ? await drainOutput() : false;
      } catch (error) { if (token !== generation || error.name === 'AbortError') return false; throw error; }
    }
    function chime() {
      if (!context || context.state !== 'running') return;
      const sound = context.createOscillator(), gain = context.createGain();
      sound.frequency.value = 525;
      gain.gain.setValueAtTime(.055, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .45);
      sound.connect(gain); gain.connect(premiseGain);
      sound.onended = () => { sound.disconnect(); gain.disconnect(); };
      sound.start(); sound.stop(context.currentTime + .46);
    }
    async function prepareGuide(voice, rate = 1) {
      const token = generation;
      if (!await prepare() || token !== generation) return false;
      const decoder = context;
      const bytes=await readFile(voice==='emma'?'audio/palace-emma.mp3':'audio/palace-heart.mp3');
      const buffer=await decoder.decodeAudioData(bytes.slice(0));
      if (token !== generation) return false;
      const samples = await stretch(monoSamples(buffer), buffer.sampleRate, rate);
      if(token!==generation)return false;
      const cue = decoder.createBuffer(1, samples.length, buffer.sampleRate);
      cue.getChannelData(0).set(samples);
      return {buffer:cue, duration:cue.duration, sampleRate:cue.sampleRate, generation:token, markers:[]};
    }
    async function playGuide(voice, rate = 1) {
      const prepared=await prepareGuide(voice,rate);
      if (!prepared || prepared.generation!==generation) return false;
      const ticket = schedulePrepared(prepared);
      return (await ticket.finished) && drainOutput();
    }
    function release() {
      cancel();
      disconnectStream();
      try { bus?.disconnect(); } catch {}
      bus=null;
      try {
        if (session && priorType!==undefined && environment.navigator?.audioSession?.type==='playback')
          environment.navigator.audioSession.type=priorType;
      } catch {}
      session=null;priorType=undefined;
      const retiring = context; context = null; digitDecoder = null;
      try { stereoGain?.disconnect(); } catch (_) {}
      stereoGain=null;
      try { premiseGain?.disconnect(); } catch (_) {}
      try { premisePeakControl?.disconnect(); } catch (_) {}
      premiseGain = null; premisePeakControl = null;
      if (retiring && contextListener) retiring.removeEventListener?.('statechange', contextListener);
      contextListener = null;
      if (retiring) { decodedByContext.delete(retiring); processedByContext.delete(retiring); }
      try { Promise.resolve(retiring?.close()).catch(() => {}); } catch (_) {}
    }
    function dispose() { disposed = true; release(); }
    function getState() { return { ...diagnostics, contextState: context?.state || 'closed',
      audioTime: audioTime(), sampleRate: context?.sampleRate || null,
      output:!context?'closed':element?'media':'direct', startingOutput:!!startingOutput,
      premiseVolume, premiseBoostGain: premiseBoostGain(premiseVolume),
      effectivePremiseGain: premiseGain ? premiseGain.gain.value * MAX_PREMISE_GAIN : null,
      premisePeakControl: !!premisePeakControl,
      baseLatency: Number(context?.baseLatency) || 0, outputLatency: Number(context?.outputLatency) || 0,
      generation, outputDrainsPending: drains.size, queued: [...active].map(item => item.snapshot()) }; }
    return { beginPlayback, pausePlayback, resumePlayback, prepare, prepareTrial, prepareGuide, schedulePrepared, playTrial, playGuide, chime, drainOutput, outputDrainMs, audioTime, startLead, getState, setPremiseVolume, cancel, release, dispose, available };
  }
  return Object.freeze({ preload, preloadGuide, createPlayer, buildTrialSequence, decodeClip, normaliseSettings, trimEdgeSilence, timeStretch,
    RATES, LETTERS, DIRECTIONS, SAMPLE_RATE, LEAD_SECONDS, TAIL_SECONDS, CACHE_LIMIT });
});


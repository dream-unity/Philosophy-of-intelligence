'use strict';
// Classic single-voice trials use the original full-sentence library.
// Pentagon and headphone trials use readings from the recorded cast.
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
  function preload(trial,settings){
    if(trial.tracks&&settings)castRows(trial,normaliseSettings(settings),SAMPLE_RATE,true).catch(()=>{});
    if(trial.pentagon&&settings)pentagonReadings(pentagonKeys(trial),normaliseSettings(settings),SAMPLE_RATE,true).catch(()=>{});
    if(!trial.tracks&&!trial.pentagon)for(const p of trial.premises){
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
  const PREMISE_RATES = Object.freeze(Array.from({length:32}, (_,i)=>(5+i)/20));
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
    const rate = RATES.includes(Number(settings.rate)) ? Number(settings.rate) : 1;
    // Older callers used one speed for the premises and surrounding digits.
    const selected = Number(settings.premiseRate);
    return { rate, premiseRate: PREMISE_RATES.includes(selected) ? selected : rate,
      gap: bound(settings.gap, 0, 2, 0),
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
    // Waveform-similarity overlap-add preserves the speaker's pitch at slow
    // listening speeds as well as during acceleration.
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
    // At quarter speed, mapping the start of each window by rate alone runs
    // out of complete windows well before the end. Align both endpoints so
    // the last phoneme stretches smoothly and every read remains in bounds.
    const finalPosition = length - window, lastSource = input.length - window;
    const advance = rate < 1 ? lastSource / finalPosition : rate;
    for (let position = hop; position < finalPosition; position += hop) {
      const ideal = Math.min(lastSource, Math.round(position * advance));
      const low = Math.min(lastSource, Math.max(previous + 1, ideal - radius));
      const high = Math.min(lastSource, ideal + radius);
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
    const overlap = Math.max(0, Math.min(window, filled - finalPosition));
    copyWindow(finalPosition, lastSource, overlap);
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
    const rate = part.type === 'statement' ? config.premiseRate : config.rate;
    const key = `${part.type}:${part.key}@${rate}`;
    if (cache.has(key)) { const found = cache.get(key); cache.delete(key); cache.set(key, found); return found; }
    const pending = decodeClip(part.key, context, part.type === 'number').then(async buffer => {
      const trimmed = trimEdgeSilence(monoSamples(buffer), buffer.sampleRate);
      const size=trimmed.samples.length;
      return { samples: await stretch(trimmed.samples, buffer.sampleRate, rate), sampleRate:buffer.sampleRate,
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
    const processed = await Promise.all(parts.map(part => part.clip || processedClip(part, config, context)));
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
      rate: config.rate, premiseRate: config.premiseRate, volume: config.volume, markers, segments };
  }
  async function buildTrialSequence(trial, settings = {}, decoderContext) {
    if (!trial || !Array.isArray(trial.premises) || (!trial.pentagon && (trial.premises.length < 1 || trial.premises.length > 3))) throw new Error('A relational trial needs one to three premises.');
    const statements = trial.pentagon ? [trial.premises] : trial.premises;
    const config = normaliseSettings(settings), hasPrefixes = Object.hasOwn(trial, 'numberPrefixes'), hasSuffixes = Object.hasOwn(trial, 'numberSuffixes');
    for (const [field, label] of [['numberPrefixes', 'prefixes'], ['numberSuffixes', 'suffixes']]) {
      if (Object.hasOwn(trial, field) && (!Array.isArray(trial[field]) || trial[field].length !== statements.length ||
        !Array.from(trial[field]).every(digit => Number.isInteger(digit) && digit >= 1 && digit <= 9))) throw new Error(`Number ${label} must contain one digit from 1 to 9 for each premise.`);
    }
    const parts = [];
    const ring = trial.pentagon ? await pentagonPart(trial,config,decoderFor(decoderContext).sampleRate) : null;
    if(ring && trial.reseed===true){
      const sampleRate=ring.clip.sampleRate, samples=pentagonResetCue(sampleRate);
      parts.push({type:'cue',key:'pentagon-reset',text:'',statementIndex:0,statement:ring.statement,gapAfter:0,
        clip:{samples,sampleRate,originalSamples:samples.length,trimmedSamples:samples.length,leadingRemoved:0,trailingRemoved:0}});
    }
    statements.forEach((statement, index) => {
      const gapAfter = index < statements.length - 1 ? config.gap : 0;
      const spoken = ring || statementPart(statement, index, hasSuffixes ? 0 : gapAfter);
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
  // The cast has just 192 distinct readings. Cache each at the selected
  // tempo instead of running a fresh pitch search on nine complete sentences
  // on every trial. Each reading retains its own attack and final consonant.
  // This same function runs in the worker and in the no-worker path.
  function renderCast(request, cache) {
    const {rows, rate, hz, gains, solo, packed, warm} = request;
    function part(id) {
      let item=cache.get(id);
      if(!item){
        item={encoded:packed[id]};cache.set(id,item);
      }
      if(item.rate===rate&&(item.hz===hz||(warm&&hz===22050)))return item.output;
      let input;
      if(item.rate===rate&&item.hz===22050)input=item.output; // warmed before the device opened
      else{
        const raw=atob(item.encoded);
        // Isolate just the compass word in speaker zero's "is ... of"
        // recordings. Milliseconds at the original 22050 Hz, before any
        // tempo change. Separate cache keys keep headphone phrases intact.
        const cut=id.startsWith('P:') && ({
          N:[134,451],E:[219,525],S:[133,507],W:[189,503],
          NE:[147,874],NW:[150,772],SE:[136,861],SW:[136,830],
          NNE:[134,1098],ENE:[211,1134],ESE:[202,1059],SSE:[109,1090],
          SSW:[132,1077],WSW:[168,1101],WNW:[167,1131],NNW:[142,1152]
        })[id.slice(3)];
        if(id.startsWith('P:') && (!cut || cut[1]*22.05>raw.length/2))throw Error('Missing Pentagon word or incomplete recording.');
        const from=cut?Math.round(22.05*cut[0]):0, to=cut?Math.round(22.05*cut[1]):raw.length/2;
        const lead=cut?662:0, tail=cut?1544:0; // 30 ms within a pair, 70 ms between pairs
        const pcm=new Float32Array(lead+to-from+tail);
        for(let j=from;j<to;j++){
          const sample=raw.charCodeAt(2*j)|raw.charCodeAt(2*j+1)<<8;
          pcm[lead+j-from]=(sample<<16>>16)/32768;
        }
        // Five-millisecond fades on both cut edges prevent clicks.
        if(cut)for(let j=0;j<110;j++){
          pcm[lead+j]*=j/110;
          pcm[lead+to-from-1-j]*=j/110;
        }
        input=rate===1?pcm:timeStretch(pcm,22050,rate);
      }
      let output=input;
      if(hz!==22050){
        // Convert once before the first use, outside the live audio graph.
        // Cubic interpolation preserves quiet high-frequency consonants.
        output=new Float32Array(Math.round(input.length*hz/22050));
        const last=input.length-1;
        for(let i=0;i<output.length;i++){
          const pos=i*22050/hz,j=pos|0,x=pos-j;
          const b=input[j],a=j?input[j-1]:b,c=j<last?input[j+1]:b,d=j+1<last?input[j+2]:c;
          output[i]=b+.5*x*(c-a+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)));
        }
      }
      // Only retain one tempo and sample rate for each vocabulary item.
      item.output=output;item.hz=hz;item.rate=rate;
      return output;
    }
    if(request.words)return request.words.map(key=>({key,left:part(key).slice(),right:new Float32Array(0)}));
    let peak=0;
    const mixed=[];
    for(const row of rows){
      const tracks=row.map(ids=>ids.map(part));
      if(warm)continue;
      const length=Math.max(...tracks.map(t=>t[0].length+t[1].length+t[2].length));
      const left=new Float32Array(length),right=new Float32Array(length);
      // Render every lane from the very same frame. Never advance to
      // the next premise until the longest of the three voices is complete.
      for(let lane=0;lane<3;lane++){
        if(solo!=null&&lane!==solo)continue;
        const gain=[.71,.52,.8][lane]*gains[lane];
        let at=0;
        for(const clip of tracks[lane]){
          for(let i=0;i<clip.length;i++,at++){
            const v=gain*clip[i];
            if(lane!==2)left[at]+=v;
            if(lane!==0)right[at]+=v;
          }
        }
      }
      for(let j=0;j<length;j++)peak=Math.max(peak,Math.abs(left[j]),Math.abs(right[j]));
      mixed.push({left,right});
    }
    // One constant attenuation for the whole trial. No gain gating or
    // compression between syllables, even at maximum per-voice settings.
    if(peak>.68){
      const scale=.68/peak;
      for(const {left,right} of mixed){
        for(let j=0;j<left.length;j++){left[j]*=scale;right[j]*=scale}
      }
    }
    return mixed;
  }

  const localCast=new Map(), sentParts=new Set(), castJobs=new Map();
  let castWorker,castSerial=0;
  function fallbackCast(){
    castWorker?.terminate();castWorker=null;sentParts.clear();
    for(const finish of castJobs.values())finish();
    castJobs.clear();
  }
  function startCastWorker(){
    if(castWorker!==undefined||typeof Worker==='undefined')return;
    let url;
    try{
      const code=timeStretch.toString()+'\n'+renderCast.toString()+'\n'+
        'const cache=new Map();onmessage=({data})=>{'+
        'const mixed=renderCast(data,cache);'+
        'postMessage({id:data.id,mixed},mixed.flatMap(r=>[r.left.buffer,r.right.buffer]))};';
      url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      castWorker=new Worker(url);
      castWorker.onerror=castWorker.onmessageerror=event=>{event.preventDefault?.();fallbackCast()};
      castWorker.onmessage=({data})=>{
        const finish=castJobs.get(data.id);
        if(finish){castJobs.delete(data.id);finish(data.mixed)}
      };
    }catch{castWorker=null}
    finally{if(url)URL.revokeObjectURL(url)}
  }

  async function renderLocal(request){
    // A restricted browser can reject blob workers. Prepare missing readings
    // in short turns there, so a cold cache cannot block playback controls for
    // the full duration of a nine-line pitch search. No per-word timers.
    if(typeof MessageChannel!=='undefined'&&typeof performance!=='undefined'){
      let channel;
      try{channel=new MessageChannel()}catch{}
      if(channel)try{
        let since=performance.now();
        for(const id of Object.keys(request.packed)){
          const prior=localCast.get(id);
          if(prior?.rate===request.rate&&prior.hz===request.hz)continue;
          renderCast({...request,rows:[[[id]]],words:null,warm:true},localCast);
          if(performance.now()-since>=6){
            await new Promise(resolve=>{
              channel.port1.onmessage=resolve;
              channel.port2.postMessage(0);
            });
            since=performance.now();
          }
        }
      }finally{channel.port1.close();channel.port2.close()}
    }
    return renderCast(request,localCast);
  }

  async function castRows(trial,config,hz,warm=false,words=null){
    if(!window.EI_CAST&&!(await castPending))throw Error('Headphone voices failed to load. Reload the game.');
    const packed={};
    const rows=trial.tracks[0].premises.map((_,i)=>trial.tracks.map((track,lane)=>{
      const p=track.premises[i];statementPart(p,0,0);
      return ['s'+p.subject,'d'+p.relation,'o'+p.object].map(key=>{
        const id=lane+':'+key, data=window.EI_CAST[lane]?.[key];
        if(!data)throw Error('Headphone voice unavailable. Reload the game.');
        packed[id]=data;
        return id;
      });
    }));
    const request={id:++castSerial,rows,hz,warm,words,rate:config.premiseRate,gains:config.laneGains,solo:trial.soloLane};
    return submitCast(request,packed);
  }

  // Two short, softly gated pulses mark fresh memory. Render at the
  // playback sample rate so the cue stays fixed when speech speed changes.
  function pentagonResetCue(hz){
    const samples=new Float32Array(Math.round(.30*hz));
    const width=Math.round(.06*hz),offset=Math.round(.12*hz);
    for(let i=0;i<width;i++){
      const envelope=Math.sin(Math.PI*i/(width-1))**2;
      samples[i]=samples[i+offset]=.12*envelope*Math.sin(2*Math.PI*640*i/hz);
    }
    return samples;
  }

  // One closed premise. Keep the final bearing, without repeating the
  // starting letter or introducing additional speech between the links.
  function pentagonKeys({letters,premises,sphere}){
    if(sphere){
      window.Sphere.read({letters,premises,sphere});
      return premises.flatMap(({subject,cue})=>[
        ('IO'.includes(subject)?'S:':'0:')+'s'+subject,
        ...window.Sphere.tokens(cue).map(k=>DIRECTIONS.includes(k)?'P:d'+k:'S:'+k)
      ]);
    }
    if(letters?.length!==5||new Set(letters).size!==5||premises.length!==5)
      throw Error('A Pentagon needs five different letters and five directions.');
    return premises.flatMap((p,i)=>{
      if(!LETTERS.includes(p.subject)||p.subject!==letters[i]||p.object!==letters[(i+1)%5]||!DIRECTIONS.includes(p.relation))
        throw Error('Invalid Pentagon link.');
      return ['0:s'+p.subject,'P:d'+p.relation];
    });
  }
  async function pentagonReadings(keys,config,hz,warm=false){
    if(!window.EI_CAST&&!(await castPending))throw Error('Pentagon voice failed to load. Reload the game.');
    const packed={};
    for(const id of keys){
      const data=id.startsWith('S:')?window.SPHERE_VOICE?.[id.slice(2)]:window.EI_CAST[0]?.[id.slice(2)];
      if(!data)throw Error('Pentagon recording unavailable. Reload the game.');
      packed[id]=data;
    }
    return submitCast({id:++castSerial,rows:[[keys]],words:warm?null:Object.keys(packed),
      hz,rate:config.premiseRate,warm},packed);
  }
  async function pentagonPart(trial,config,sampleRate){
    const ids=pentagonKeys(trial);
    const words=await pentagonReadings(ids,config,sampleRate);
    const bank=new Map(words.map(w=>[w.key,w.left]));
    const size=ids.reduce((sum,id)=>sum+bank.get(id).length,0);
    const samples=new Float32Array(size);
    let offset=0;
    for(const id of ids){
      const word=bank.get(id);
      samples.set(word,offset);
      offset+=word.length;
    }
    const text=trial.sphere?window.Sphere.render(trial):trial.premises.map(p=>p.subject+' '+compass.find(d=>d.code===p.relation).name).join(' ')+'.';
    return {type:'statement',key:ids.join('|'),text,statementIndex:0,statement:trial.premises,gapAfter:0,
      clip:{samples,sampleRate,originalSamples:size,trimmedSamples:size,leadingRemoved:0,trailingRemoved:0}};
  }
  function submitCast(request,packed){
    const local=()=>renderLocal({...request,packed});
    startCastWorker();
    if(!castWorker)return local();
    // FIFO delivery means a voice token needs to cross the boundary only
    // once. Never clone the multi-megabyte library for a future trial.
    const added={};
    for(const id of Object.keys(packed))if(!sentParts.has(id)){
      added[id]=packed[id];sentParts.add(id);
    }
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(fallbackCast,6000);
      castJobs.set(request.id,mixed=>{
        clearTimeout(timer);
        try{resolve(mixed||local())}catch(e){reject(e)}
      });
      try{castWorker.postMessage({...request,packed:added})}catch{fallbackCast()}
    });
  }

  async function stereoBuffers(trial,config,decoder,token,sampleRate=decoder.sampleRate) {
    const digit=key=>key?processedClip({type:'number',key},config,decoder):null;
    const [mixed,cues]=await Promise.all([
      castRows(trial,config,sampleRate),
      Promise.all(trial.tracks[0].premises.map((_,i)=>Promise.all([
        digit(trial.numberPrefixes?.[i]),digit(trial.numberSuffixes?.[i])
      ])))
    ]);
    const rows=mixed.map(({left,right},i)=>({left,right,size:left.length,
      prefix:cues[i][0]?.samples,suffix:cues[i][1]?.samples}));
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
      left.set(row.left,cursor);right.set(row.right,cursor);
      cursor+=row.size;
      segments.push({type:'statement',start:speechStart/sampleRate,end:cursor/sampleRate});
      writeNumber(row.suffix);
      markers.push({index,start:begin/sampleRate,end:cursor/sampleRate,statement:trial.tracks.map(t=>t.premises[index])});
      if(index+1<rows.length)cursor+=gap;
    });
    return {stereo:true,buffer:premiseBuffer,premiseBuffer,numberBuffer,sampleRate,duration:length/sampleRate,
      playbackDuration:length/sampleRate,markers,segments,rate:config.rate,premiseRate:config.premiseRate,generation:token};
  }

  // A live voice sampler. The audio rendering thread follows the device
  // frame clock even when no page timers, promises or ended events run.
  // Only a vocabulary and cancellable word onsets cross the boundary.
  function installWorldsSampler(){
    class WorldsSampler extends AudioWorkletProcessor{
      constructor(){
        super();
        this.first=this.last=null;
        this.bank=new Map();
        this.port.onmessage=({data})=>{
          if(!data){this.stopped=true;this.first=this.last=null;this.bank.clear();return}
          if(data.word){this.bank.set(data.id,data.word);return}
          if(data.drop){this.bank.delete(data.id);return}
          for(const part of data.parts){
            part.samples=this.bank.get(part.id);
            if(part.once)this.bank.delete(part.id);
          }
          if(this.last)this.last.next=data;else this.first=data;
          this.last=data;
        };
        this.port.postMessage('ready');
      }
      process(inputs,outputs){
        if(this.stopped)return false;
        const end=currentFrame+outputs[0][0].length;
        while(this.first&&this.first.start<end){
          const event=this.first,parts=event.parts;
          for(let i=event.cursor;i<parts.length;i++){
            const part=parts[i];
            if(part.start>=end)break;
            if(part.end<=currentFrame){if(i===event.cursor)event.cursor++;continue}
            const pair=outputs[part.aux],a=pair[0],b=pair[1],samples=part.samples;
            const from=Math.max(currentFrame,part.start),to=Math.min(end,part.end);
            const g=part.gain,lane=part.lane;
            for(let f=from;f<to;f++){
              const t=f-part.start;
              let value;
              if(part.step===1)value=samples[t];
              else{
                // Short isolated mono clips use their original storage rate.
                // Cubic interpolation keeps the very last sample in bounds.
                const x=t*part.step,k=Math.min(x|0,samples.length-1),u=x-k;
                const y=samples[k],z=k?samples[k-1]:y;
                const c=k+1<samples.length?samples[k+1]:y,d=k+2<samples.length?samples[k+2]:c;
                value=y+.5*u*(c-z+u*(2*z-5*y+4*c-d+u*(3*(y-c)+d-z)));
              }
              const v=value*g;
              if(lane!==2)a[f-currentFrame]+=v;
              if(lane!==0)b[f-currentFrame]+=v;
            }
          }
          if(this.first.end>end)break;
          this.first=event.next;
          if(!this.first)this.last=null;
          // A notification can wake a throttled page. Playback never waits
          // for its reply. A suspended page will catch up from audioTime().
          this.port.postMessage(event.end);
        }
        return true;
      }
    }
    registerProcessor('worlds-live-voices',WorldsSampler);
  }

  const samplerModules=new WeakMap();
  async function loadSampler(env,ctx){
    if(!ctx.audioWorklet||!env.AudioWorkletNode)return false;
    if(!samplerModules.has(ctx)){
      samplerModules.set(ctx,(async()=>{
        const source="'use strict';("+installWorldsSampler.toString()+")();";
        let url;
        try{
          url=env.URL.createObjectURL(new env.Blob([source],{type:'text/javascript'}));
          await ctx.audioWorklet.addModule(url);
        }catch{
          // Some mobile file viewers reject blob URLs with a null origin.
          await ctx.audioWorklet.addModule('data:application/javascript,'+encodeURIComponent(source));
        }finally{if(url)env.URL.revokeObjectURL(url)}
        return true;
      })().catch(()=>false));
    }
    return samplerModules.get(ctx);
  }

  function liveVoices(env,ctx,main,aux,settings,onTick,onError,nativeOnly,stream=null){
    const cfg=normaliseSettings(settings),hz=ctx.sampleRate;
    const words=new Map(),nativeSources=new Set(),nativeGain=new Map();
    let node=null,closed=false,started=false,serial=0,timeout,fallbackPending;
    let decoder=ctx;
    const Offline=env.OfflineAudioContext||env.webkitOfflineAudioContext;
    if(Offline&&!stream)try{
      const offline=new Offline(1,1,SAMPLE_RATE);
      if(offline.sampleRate===SAMPLE_RATE&&offline.decodeAudioData)decoder=offline;
    }catch{}
    const ready=(nativeOnly?Promise.resolve(false):loadSampler(env,ctx)).then(enabled=>{
      if(!enabled||closed)return;
      return new Promise(resolve=>{
        function fallback(){
          env.clearTimeout(timeout);fallbackPending=null;
          if(node){node.port.onmessage=null;node.port.postMessage(null);node.disconnect();node=null}
          resolve();
        }
        fallbackPending=fallback;
        try{
          node=new env.AudioWorkletNode(ctx,'worlds-live-voices',{numberOfInputs:0,
            numberOfOutputs:2,outputChannelCount:[2,2]});
          node.port.onmessage=e=>{
            if(e.data==='ready'){env.clearTimeout(timeout);fallbackPending=null;resolve()}
            else if(!closed)onTick();
          };
          node.onprocessorerror=()=>{
            if(closed)return;
            if(started)onError();else fallback();
          };
          node.connect(main,0);node.connect(aux,1);
          timeout=env.setTimeout(fallback,1800);
        }catch{fallback()}
      });
    });
    function ensureOpen(){if(closed||ctx.state==='closed')throw Error('Closed audio session')}
    function cache(key,pcm,rate,once=false){
      ensureOpen();
      const word={id:++serial,length:pcm.length,hz:rate,pcm,once};
      if(!once)words.set(key,word);
      return word;
    }
    function forget(){
      closed=true;env.clearTimeout(timeout);fallbackPending?.();
      if(node){node.port.onmessage=null;node.port.postMessage(null);node.disconnect()}
      for(const source of nativeSources){
        source.onended=null;try{source.stop()}catch{}source.disconnect();
      }
      for(const gain of nativeGain.values())gain.disconnect();
      nativeSources.clear();nativeGain.clear();words.clear();
    }
    function nativePart(part,when){
      const {word,lane,aux:second,gain}=part;
      if(!word.buffer){
        const buffer=ctx.createBuffer(lane===1?1:2,word.length,word.hz);
        buffer.getChannelData(lane===2?1:0).set(word.pcm);
        word.buffer=buffer;
      }
      const key=second+':'+gain;
      let level=nativeGain.get(key);
      if(!level){
        level=ctx.createGain();level.gain.value=gain;level.connect(second?aux:main);
        if(nativeGain.size<24)nativeGain.set(key,level);
      }
      const source=ctx.createBufferSource();
      source.buffer=word.buffer;source.connect(level);nativeSources.add(source);
      source.onended=()=>{
        source.disconnect();nativeSources.delete(source);
        if(!nativeGain.has(key))level.disconnect();
        if(!closed&&nativeSources.size%24===0)onTick();
      };
      source.start(when+part.at);
    }
    function schedule(prepared,when){
      ensureOpen();
      const startTime=Math.max(stream?stream.time():ctx.currentTime,when),endTime=startTime+prepared.duration;
      started=true;
      if(stream){
        // Keep the relative levels intact in native queues. Encoded media
        // needs the master applied before its samples leave the browser mixer.
        const v=stream.setMaster?1:cfg.premiseVolume;
        const boosted=premiseBoostGain(v),stereo=v<=1?v:1+.36*(v-1);
        for(const p of prepared.parts){
          const {word,aux}=p;
          const limited=!!aux||!settings.stereo;
          stream.push(word.once?null:word.id,word.pcm,word.hz,startTime+p.at,
            p.gain*(limited?boosted:stereo),p.lane,limited);
        }
      }else if(!node){
        for(const p of prepared.parts)nativePart(p,startTime);
      }else{
        const parts=prepared.parts.map(({word,at,gain,lane,aux})=>{
          if(!word.sent){
            // Long single-voice runs have many unique sentences. Retain
            // each only until it plays. Repeated words share one Float32.
            let pcm=word.pcm;
            if(word.once){
              const small=new Int16Array(pcm.length);
              for(let i=0;i<pcm.length;i++)small[i]=Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767);
              pcm=small;
            }
            node.port.postMessage({id:word.id,word:pcm},word.once?[pcm.buffer]:[]);
            word.sent=true;
          }
          const start=Math.round((startTime+at)*hz);
          return {id:word.id,once:word.once,start,end:word.hz===hz?start+word.length:Math.round((startTime+at+word.length/word.hz)*hz),
            step:word.hz/hz,lane,aux,gain:word.once?gain/32767:gain};
        });
        parts.sort((a,b)=>a.start-b.start);
        node.port.postMessage({start:Math.round(startTime*hz),end:Math.round(endTime*hz),cursor:0,parts});
      }
      return {startTime,endTime};
    }
    function voice(word,at,gain=1,lane=1,aux=0){return {word,at,gain,lane,aux}}
    async function numeral(digit){
      const key='digit:'+digit;
      if(words.has(key))return words.get(key);
      const clip=await processedClip({type:'number',key:digit},cfg,decoder).catch(()=>processedClip({type:'number',key:digit},cfg,ctx));
      return cache(key,clip.samples,clip.sampleRate);
    }
    async function prepareSentence(p){
      const descriptor=statementPart(p,0,0);
      const clip=await processedClip(descriptor,cfg,decoder).catch(()=>processedClip(descriptor,cfg,ctx));
      return cache('',clip.samples,clip.sampleRate,true);
    }
    async function trial(t){
      await ready;ensureOpen();
      const parts=[],stereo=!!t.tracks;
      const rate=stereo?Math.min(hz,48000):decoder.sampleRate;
      let rows;
      if(stereo){
        const vocab=new Set();
        rows=t.tracks[0].premises.map((_,i)=>t.tracks.map((track,lane)=>{
          const p=track.premises[i];
          return ['s'+p.subject,'d'+p.relation,'o'+p.object].map(key=>{
            const id=lane+':'+key;
            if(!words.has(id))vocab.add(id);
            return id;
          });
        }));
        if(vocab.size){
          const clips=await castRows(t,cfg,rate,false,[...vocab]);
          for(const clip of clips)cache(clip.key,clip.left,rate);
        }
      }
      let at=0,peak=0;
      const gains=cfg.laneGains.map((g,i)=>g*[.71,.52,.8][i]);
      async function addNumber(digit){
        const word=await numeral(digit);
        parts.push(voice(word,at,cfg.volume,1,1));at+=word.length/word.hz;
      }
      if(t.pentagon){
        // Queue reusable mono words on the same clock as digits and the
        // Android background player. Sphere adds I and O plus elevation and pole cues.
        const ids=pentagonKeys(t), missing=ids.filter(id=>!words.has(id));
        if(missing.length){
          const clips=await pentagonReadings(missing,cfg,rate);
          for(const clip of clips)cache(clip.key,clip.left,rate);
        }
        if(t.reseed===true){
          const key='pentagon-reset';
          const cue=words.get(key)||cache(key,pentagonResetCue(rate),rate);
          parts.push(voice(cue,at));at+=cue.length/cue.hz;
        }
        if(t.numberPrefixes)await addNumber(t.numberPrefixes[0]);
        for(const id of ids){
          const word=words.get(id);
          parts.push(voice(word,at));
          at+=word.length/word.hz;
        }
        if(t.numberSuffixes)await addNumber(t.numberSuffixes[0]);
        return {live:true,parts,duration:at};
      }
      const sentences=stereo?null:await Promise.all(t.premises.map(prepareSentence));
      for(let i=0;i<(stereo?rows.length:sentences.length);i++){
        if(i)at+=Math.round(cfg.gap*rate)/rate;
        if(t.numberPrefixes)await addNumber(t.numberPrefixes[i]);
        if(stereo){
          let length=0;
          const lanes=rows[i].map((ids,lane)=>{
            let cursor=0;
            const group=ids.map(id=>{
              const word=words.get(id);
              parts.push(voice(word,at+cursor/rate,gains[lane],lane));
              cursor+=word.length;
              return word.pcm;
            });
            length=Math.max(length,cursor);
            return group;
          });
          // The same whole-trial ceiling as the first native buffer, without
          // storing hundreds of duplicate stereo mixes on a phone.
          const index=[0,0,0],offset=[0,0,0],values=[0,0,0];
          for(let f=0;f<length;f++){
            for(let lane=0;lane<3;lane++){
              const clip=lanes[lane][index[lane]];
              values[lane]=clip?clip[offset[lane]++]*gains[lane]:0;
              if(clip&&offset[lane]===clip.length){index[lane]++;offset[lane]=0}
            }
            peak=Math.max(peak,Math.abs(values[0]+values[1]),Math.abs(values[2]+values[1]));
          }
          at+=length/rate;
        }else{
          const word=sentences[i];parts.push(voice(word,at));at+=word.length/word.hz;
        }
        if(t.numberSuffixes)await addNumber(t.numberSuffixes[i]);
      }
      if(peak>.68)for(const part of parts)if(!part.aux)part.gain*=.68/peak;
      return {live:true,parts,duration:at};
    }
    function numbers(values,s,kit){
      const {audio,data}=kit,rate=data.sampleRate,width=s.stereo?3:1,parts=[];
      const gap=Math.round(audio.GAPS[s.spacing]*rate/1000);
      let frame=Math.ceil(audio.LEAD_SECONDS*rate);
      for(let i=0;i<values.length;i+=width){
        if(i)frame+=gap;
        let stop=frame;
        for(let j=0;j<width;j++){
          const d=values[i+j],key='palace:'+j+':'+d;
          const word=words.get(key)||cache(key,s.stereo?audio.decodeLane(data,s.rate,j,d):audio.decodeClip(data,s.rate,d),rate);
          stop=Math.max(stop,frame+word.length);
          parts.push(voice(word,frame/rate,s.volume*(s.stereo?s.gains[j]:1),s.stereo?j:1,1));
        }
        frame=stop;
      }
      return {live:true,parts,duration:(frame+Math.ceil(audio.TAIL_SECONDS*rate))/rate};
    }
    async function guide(voice,rate){
      const bytes=await readFile(voice==='emma'?'audio/palace-emma.mp3':'audio/palace-heart.mp3');
      const decoded=await decoder.decodeAudioData(bytes.slice(0));
      const pcm=await stretch(monoSamples(decoded),decoded.sampleRate,rate);
      const word=cache('guide',pcm,decoded.sampleRate);
      return {live:true,parts:[{word,at:0,gain:1,lane:1,aux:1}],duration:pcm.length/word.hz};
    }
    return {ready,trial,numbers,schedule,guide,close:forget,get native(){return !node&&!stream},get started(){return started},
      get active(){return nativeSources.size}};
  }

  function createPlayer(environment = typeof window !== 'undefined' ? window : globalThis) {
    let digitDecoder = null, mediaDecoder = null, mediaPlayer = null;
    let context = null, preparation = null, disposed = false, generation = 0, preparationGeneration = 0;
    let nextId = 0, abortPreparation = null, contextListener = null;
    let stereoGain=null, premiseGain = null, premisePeakControl = null, premiseVolume = .8, explicitPremiseVolume = false;
    const active = new Set(), drains = new Set();
    const diagnostics = { backend: 'persistent-webaudio', contextsCreated: 0, prepared: 0, scheduled: 0,
      completed: 0, cancelled: 0, failed: 0, lateSchedules: 0, ambientRequested: false, lastError: '' };
    const later = (callback, delay) => environment.setTimeout(callback, delay);
    const clear = handle => { if (handle !== null && handle !== undefined) environment.clearTimeout(handle); };
    const available = () => !disposed && !!(environment.AudioContext || environment.webkitAudioContext);
    let lastPlaying=null,lastPlayingHidden=false,holdingOutput=false;
    function audioTime() {
      if(mediaPlayer)return mediaPlayer.time();
      const t=context?.currentTime||0;
      // A paused Android sink can leave the producer running. Keep the
      // game at the last confirmed sample until the old schedule is gone.
      if(holdingOutput||element?.paused&&session?.mediaPause&&!startingOutput)return lastPlaying??t;
      if(element&&!startingOutput){
        lastPlaying=t;
        lastPlayingHidden=!!environment.document?.hidden;
      }
      return t;
    }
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
    let mediaTrack=null, watchTimer=null, lastClock=null, lastMedia=null, interruptedOutput=false;
    let audioSession,resuming=null,lastTransportLoss=-Infinity;
    let producerTime=null,producerSample=0;
    function checkProducer(){
      if(!context||!session||session.streaming||session.paused()||context.state!=='running'||
          audioSession?.state==='interrupted'||!environment.performance){
        producerTime=null;return;
      }
      const stamp=environment.performance.now();
      if(producerTime!==context.currentTime){
        producerSample=stamp;producerTime=context.currentTime;
      }else if(stamp-producerSample>8000){
        // A running state can be stale even when both reported clocks
        // stand still. Only elapsed samples count for the game. Wall time
        // tells us to reopen the stalled hardware, never to skip a prompt.
        producerTime=null;session.rejoin?.(true);
      }
    }
    const android=environment.navigator?.userAgentData?.platform==='Android' ||
      /Android/i.test(environment.navigator?.userAgent||'');
    const useMediaOutput=()=>android && !environment.WorldsLive?.native && session && (!session.stereo || session.androidMedia===true);
    function stopWatch(){
      clear(watchTimer);watchTimer=null;
      lastClock=lastMedia=null;
    }
    function watchOutput(){
      if(watchTimer!=null||!session||session.paused()||!context||context.state==='closed'||
         (!element&&context.state==='running'))return;
      // Compare the actual consumer and producer clocks. Never infer a stall
      // from elapsed wall time, missing timer callbacks or a quiet palace.
      const owner=session,observed=context,output=element;
      watchTimer=later(()=>{
        watchTimer=null;
        if(session!==owner||context!==observed||owner.paused()||observed.state==='closed')return;
        if(observed.state!=='running'||interruptedOutput){
          lastClock=lastMedia=null;
          resumePlayback();
        }else if(output&&output===element&&output.paused&&!startingOutput){
          // A hidden page may miss the native pause event. Use the same
          // recovery as the event handler only with separate Pause controls.
          if(owner.mediaPause&&environment.document?.hidden&&owner.rejoin)output.onpause?.();
        }else if(output&&output===element&&!output.paused&&!startingOutput){
          const now=observed.currentTime,position=output.currentTime;
          // Some live streams never expose a media time. Use this check only
          // after the player has reported a finite, advancing position.
          if(position>0&&Number.isFinite(position)){
            if(lastClock!==null&&position===lastMedia&&now-lastClock>=3){
              directOutput();
              return;
            }
            if(position!==lastMedia){lastMedia=position;lastClock=now}
          }
        }
        if(element||observed.state!=='running')watchOutput();
      },2000);
    }
    function disconnectStream() {
      stopWatch();interruptedOutput=false;
      if(mediaTrack)mediaTrack.onended=null;
      if(streamOutput?.stream)streamOutput.stream.oninactive=null;
      mediaTrack=null;
      const current=element;
      element=null;
      startingOutput?.finish();
      if (current) {
        current.onpause=current.onplay=current.onerror=current.onended=null;
        current.pause(); current.srcObject=null;
      }
      for (const track of streamOutput?.stream?.getTracks?.() || []) track.stop();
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
      if (!context || !session || element || session.streaming) return;
      // Android's media element consumes this live stereo graph. Keep exactly
      // one output connected, even when the selected device changes.
      if (!useMediaOutput() || !context.createMediaStreamDestination || !environment.Audio) return;
      try {
        const output=element=new environment.Audio();
        streamOutput=context.createMediaStreamDestination();
        stereoChannels(streamOutput);
        mediaTrack=streamOutput.stream?.getAudioTracks?.()[0];
        if((session.stereo||session.requiresStereo)&&mediaTrack?.getSettings?.()?.channelCount===1){
          directOutput();return;
        }
        output.playsInline=true;
        output.srcObject=streamOutput.stream;
        const failed=()=>{if(element===output)directOutput()};
        output.onerror=output.onended=failed;
        if(mediaTrack)mediaTrack.onended=failed;
        streamOutput.stream.oninactive=failed;
        output.onpause=()=>{
          if(element!==output||!output.paused||session.paused())return;
          if(output.error||output.ended||mediaTrack?.readyState==='ended'){failed();return}
          // A system interruption can stop both clocks without a user action.
          // A normal media pause always stays paused until an explicit play.
          if(context.state==='interrupted'||audioSession?.state==='interrupted'){
            interruptedOutput=true;watchOutput();return;
          }
          // Distinguish an explicit headset action from an interruption
          // of the hidden media transport. Avoid an endless reconnect loop.
          if(session.mediaPause&&(environment.document?.hidden||lastPlayingHidden)&&session.rejoin){
            const t=context.currentTime;
            holdingOutput=true;
            try{
              if(t-lastTransportLoss<4)directOutput();
              lastTransportLoss=t;
              session.rejoin();
            }finally{holdingOutput=false}
          }else session.pause();
        };
        output.onplay=()=>{
          if(element!==output||output.paused||!session.paused())return;
          if(session.mediaPlay)output.pause();else session.resume();
        };
        bus.disconnect();
        bus.connect(streamOutput);
        playOutput();watchOutput();
      } catch {directOutput()}
    }
    function beginPlayback(controls) {
      if(controls.streaming&&context)release();
      if(environment.WorldsLive?.native)requestAmbient();
      session=controls;lastTransportLoss=-Infinity;
      try {
        // The APK owns playback. Avoid a second focus request from the WebView.
        audioSession=environment.WorldsLive?.native ? undefined : environment.navigator?.audioSession;
        if(audioSession){
          priorType=audioSession.type;
          audioSession.type='playback';
          audioSession.addEventListener?.('statechange',recoverFocus);
        }
      } catch {}
      attachOutput();
    }
    function pausePlayback() {
      lastPlayingHidden=false;
      interruptedOutput=false;resuming=null;stopWatch();startingOutput?.finish();element?.pause();
    }
    function recoverFocus(){
      if(session&&!session.paused()&&audioSession?.state==='active')resumePlayback();
    }
    function resumePlayback() {
      if (!session || session.paused()) return;
      if (session.streaming){mediaPlayer?.check();return}
      if(audioSession?.state!=='interrupted'){
        // Unlock may be the first window callback in several minutes.
        // Reconcile the interrupted prompt before restarting the sink.
        if(element?.paused&&lastPlayingHidden&&!interruptedOutput&&!holdingOutput&&!startingOutput&&
            context?.state==='running'&&session.mediaPause&&session.rejoin){
          element.onpause?.();
          return;
        }
        if (context && !resuming && ['suspended','interrupted'].includes(context.state)) {
          try {
            const pending=resuming=Promise.resolve(context.resume()).catch(()=>{}).finally(()=>{
              if(resuming===pending)resuming=null;
            });
          }catch{}
        }
        if (element?.paused&&context?.state!=='interrupted') playOutput();
        if(!element?.paused)interruptedOutput=false;
      }
      if(element||context?.state!=='running')watchOutput();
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
      if (preparation) return startingOutput?
        Promise.all([preparation,startingOutput.ready]).then(([ready])=>ready):preparation;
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
            if(context!==observed)return;
            if(observed.state==='running'){
              if(interruptedOutput)resumePlayback();
              return;
            }
            // Interruption pauses the audio clock itself. Keep the scheduled
            // sources intact so a transient focus change cannot skip a trial.
            if (session && observed.state!=='closed') {
              if (!session.paused()) resumePlayback();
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
        // Avoid live resampling of the main headphone stream. Numbered
        // trials stay on the same clock as their independently decoded cues.
        // Cap sample storage on high-rate external audio devices.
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
          const rate=numbered?decoder.sampleRate:Math.min(48000,decoderContext.sampleRate||SAMPLE_RATE);
          prepared=await stereoBuffers(trial,config,decoder,token,rate);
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
          playbackDuration:premiseBuffer.duration,rate:config.rate,premiseRate:config.premiseRate,
          markers:sequence.markers,segments:sequence.segments,generation:token};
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
        playbackDuration: buffer.duration, rate: config.rate, premiseRate: config.premiseRate, volume: config.volume,
        appliedGain: numberAppliedGain, numberAppliedGain, premiseSafetyGain,
        markers: sequence.markers, segments: sequence.segments, generation: token };
    }
    // Bake in the number balance once. Keep the live master downstream
    // so changes also reach already scheduled mono and stereo digits.
    function prepareNumbers(sequence,volume){
      if(!context||context.state==='closed'||disposed)throw Error('Audio is not ready.');
      if(!sequence?.samples?.length||!Number.isFinite(sequence.sampleRate))throw Error('Invalid number audio.');
      const gain=bound(volume,0,1,.8);
      const channels=sequence.right?[sequence.samples,sequence.right]:[sequence.samples];
      const buffer=context.createBuffer(channels.length,sequence.samples.length,sequence.sampleRate);
      channels.forEach((samples,index)=>{
        if(samples.length!==sequence.samples.length)throw Error('Incomplete number audio.');
        const channel=buffer.getChannelData(index);
        for(let i=0;i<channel.length;i++)channel[i]=gain*samples[i];
      });
      return {palace:true,buffer,duration:buffer.duration,sampleRate:buffer.sampleRate,generation,markers:[]};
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
        numberSource.connect(premiseGain);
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
    let sampler=null;
    // No running Web Audio graph competes with the phone's media player.
    // The offline context here only decodes the original vocabulary.
    function openMedia(settings,onTick,onError){
      const Offline=environment.OfflineAudioContext||environment.webkitOfflineAudioContext;
      if(!session||!Offline||!environment.WorldsLive?.supported())return null;
      try{
        if(!mediaDecoder)mediaDecoder=new Offline(1,1,SAMPLE_RATE);
        const output=environment.WorldsLive.open({
          channels:session.requiresStereo?2:1,onTick,onError,onPause:session.pause,canRecoverPause:()=>!!session?.mediaPause
        });
        if(!output)return null;
        mediaPlayer=output;
        output.setMaster?.(normaliseSettings(settings).premiseVolume);
        sampler=liveVoices(environment,mediaDecoder,null,null,settings,onTick,onError,true,output);
        return {sampler,output};
      }catch{
        mediaPlayer?.close();mediaPlayer=null;
        return null;
      }
    }
    function legacyPlayback(){
      if(session)session.streaming=false;
      if(context&&!element)attachOutput();
    }
    function openSampler(stereo,settings,onTick,onError,nativeOnly){
      if(!context||!session||!context.sampleRate||!environment.document)return null;
      sampler?.close();
      sampler=liveVoices(environment,context,stereo?stereoGain:premiseGain,premiseGain,settings,onTick,onError,nativeOnly);
      return sampler;
    }
    function cancel() {
      sampler?.close();sampler=null;
      mediaPlayer?.close();mediaPlayer=null;
      lastPlaying=null;lastPlayingHidden=false;holdingOutput=false;
      producerTime=null;generation++; preparationGeneration++;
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
      const lead=android&&session?.stereo?(element ? .32 : .28) : (element ? .24 : .16);
      return Math.min(.35,Math.max(lead,2*(Number(context?.baseLatency)||0)));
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
        audioSession?.removeEventListener?.('statechange',recoverFocus);
        if (session && priorType!==undefined && environment.navigator?.audioSession?.type==='playback')
          environment.navigator.audioSession.type=priorType;
      } catch {}
      session=null;priorType=undefined;audioSession=undefined;resuming=null;
      const retiring = context; context = null; digitDecoder = null; mediaDecoder=null;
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
      output:mediaPlayer?'buffered':!context?'closed':element?'media':'direct', startingOutput:!!startingOutput,
      premiseVolume, premiseBoostGain: premiseBoostGain(premiseVolume),
      effectivePremiseGain: premiseGain ? premiseGain.gain.value * MAX_PREMISE_GAIN : null,
      premisePeakControl: !!premisePeakControl,
      baseLatency: Number(context?.baseLatency) || 0, outputLatency: Number(context?.outputLatency) || 0,
      generation, outputDrainsPending: drains.size, queued: [...active].map(item => item.snapshot()) }; }
    return { checkProducer, openMedia, legacyPlayback, openSampler, beginPlayback, pausePlayback, resumePlayback, prepare, prepareTrial, prepareGuide, prepareNumbers, schedulePrepared, playTrial, playGuide, chime, drainOutput, outputDrainMs, audioTime, startLead, getState, setPremiseVolume, cancel, release, dispose, available };
  }
  return Object.freeze({ preload, preloadGuide, createPlayer, buildTrialSequence, decodeClip, normaliseSettings, trimEdgeSilence, timeStretch,
    RATES, PREMISE_RATES, LETTERS, DIRECTIONS, SAMPLE_RATE, LEAD_SECONDS, TAIL_SECONDS, CACHE_LIMIT });
});


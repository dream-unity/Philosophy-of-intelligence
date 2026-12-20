'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const checks = import('../scripts/check.mjs');
const root = path.join(__dirname, '..');
const source = () => fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function songPage({ hash, supportsObserver, referrer = '' }) {
  const html = source();
  const template = html.match(/<template id="site-song-source">([\s\S]*?)<\/template>/);
  assert.match(template[1], /<audio\b[^>]+data-src="assets\/true-nature\.mp3"/);
  assert.doesNotMatch(html.replace(template[0], ''), /<audio\b[^>]+data-src="assets\/true-nature\.mp3"/);

  assert.doesNotMatch(template[1], /<audio[^>]+\ssrc=/);
  assert.match(template[1], /<button [^>]*aria-label="Play True Nature"/);
  assert.match(template[1], /type="range" aria-label="Seek in True Nature"/);
  const panel = new EventTarget(), page = new EventTarget();
  panel.removeAttribute = () => {};
  panel.querySelector = () => null;
  assert.doesNotMatch(html, /suno\.com|<audio[^>]+autoplay/);
  const content = { querySelector: () => ({}) };
  let mounts = 0, onVisibility;
  const slot = {
    content, isConnected:true, parentElement:panel,
    replaceWith(fragment) { assert.equal(fragment, content); this.isConnected = false; mounts++; }
  };
  class Observer {
    constructor(callback) { onVisibility = callback; }
    observe(target) { assert.equal(target, panel); }
    disconnect() {}
  }
  if (supportsObserver) page.IntersectionObserver = Observer;
  const loader = html.match(/<script id="site-song-loader">([\s\S]*?)<\/script>/)[1];
  require('node:vm').runInNewContext(loader, {
    document:{referrer,getElementById:() => slot}, window:page, location:{hash}, IntersectionObserver:page.IntersectionObserver
  });
  return {
    panel, page,
    get mounts() { return mounts; },
    visibility(isIntersecting, bottom) {
      assert.equal(typeof onVisibility, 'function', 'observe visibility before waiting for the page load event');
      onVisibility([{isIntersecting, boundingClientRect:{bottom}}]);
    }
  };
}

test('opening the homepage from an Android app still mounts the browser player', () => {
  const song = songPage({hash:'', supportsObserver:true, referrer:'android-app://com.example.reader/'});
  assert.equal(song.mounts,1);
});

test('a shape deep link loads the song on first visibility without a hash change', () => {
  const song = songPage({hash:'#practice/icosahedron/wave', supportsObserver:true});
  song.visibility(false, 1400);
  assert.equal(song.mounts, 0, 'an offscreen player may wait');
  song.visibility(true, 350);
  assert.equal(song.mounts, 1, 'a visible player needs no prior scroll or interaction');
  song.visibility(false, -150);
  song.visibility(true, 350);
  song.page.dispatchEvent(new Event('hashchange'));
  song.panel.dispatchEvent(new Event('focusin'));
  assert.equal(song.mounts, 1, 'the same player survives further viewport and navigation events');
});

test('the song is available on a shape deep link without IntersectionObserver', () => {
  const song = songPage({hash:'#practice/icosahedron/wave', supportsObserver:false});
  assert.equal(song.mounts, 1);
});

// Native links let the visitor choose a level before the app finishes loading.
test('homepage offers only three level choices and no task or shape shortcuts', async () => {
  const { attributes } = await checks;
  const html = source();
  const home = html.slice(html.indexOf('<section id="view-journey"'), html.indexOf('<section id="view-practice"'));
  const chooser = home.match(/(<section\b[^>]*\bid="stage-path"[^>]*>)([\s\S]*?)<\/section\s*>/i);
  assert.ok(chooser);
  assert.doesNotMatch(home, /data-stage=|data-exercise=|\bstage-tile\b|\bform-shape\b|Psiduction/i);
  assert.doesNotMatch(chooser[2], /<button\b|\bon(?:click|keydown)\s*=/i);
  const links = [...chooser[2].matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a\s*>/gi)];
  assert.equal(links.length, 3);
  for (const [index, level] of ['Beginner', 'Intermediate', 'Advanced'].entries()) {
    const attrs = attributes(links[index][1]);
    assert.equal(attrs['data-level'], level.toLowerCase());
    assert.equal(attrs.href, '#practice/' + level.toLowerCase());
    assert.equal(attrs['aria-label'], level);
    assert.equal(Object.hasOwn(attrs, 'tabindex'), false);
    assert.ok(links[index][2].includes(level));
    assert.ok(links[index][2].includes('id="' + attrs['aria-describedby'] + '"'));
  }
  assert.equal([...html.matchAll(/<a\b[^>]*href="#practice\//gi)].length, 3);
});

test('the introductory symbol retains its original noninteractive artwork', async () => {
  const { attributes } = await checks;
  const home = [...source().matchAll(/(<section\b[^>]*>)([\s\S]*?)<\/section\s*>/gi)]
    .find(match => attributes(match[1]).id === 'view-journey');
  assert.ok(home, 'the homepage section is present');
  assert.doesNotMatch(home[2].split('<section id="stage-path"')[0].replace(/<template id="site-song-source">[\s\S]*?<\/template>/, ''), /<(?:a|button)\b|\brole\s*=\s*["'](?:button|link)["']/i);
  assert.doesNotMatch(home[2], /\bonclick\s*=/i);
});

test('practice stays hidden below the open horizon and level choices', async () => {
  const { attributes } = await checks;
  const html = source();
  const home = html.split('<section id="view-practice"')[0];
  assert.doesNotMatch(home, /class="(?:creation-intro|portal-title|universe-tattoo)"|Surrender|Ascend|Awake|DNA of the Universe/i);
  assert.match(home, /class="coast-print"/);
  assert.doesNotMatch(home, /coast-(?:aperture|grain|emblem)|graphite-horizon/, 'the illuminated centre must not depend on a separate overlay');
  const levels = html.indexOf('id="stage-path"');
  const practice = [...html.matchAll(/<section\b[^>]*>/gi)].find(match => attributes(match[0]).id === 'view-practice');
  assert.ok(levels > 0 && practice && practice.index > levels);
  assert.ok(Object.hasOwn(attributes(practice[0]), 'hidden'), 'the metronome stays hidden even before app startup');
  assert.doesNotMatch(html, /(?:id="(?:practice-resources|archive-panel|philosophy-panel)"|href="#(?:palace|philosophy)(?:\/|")|src="src\/progress\.js)/);
  const warning = html.match(/<[a-z][^>]*\bid="module-warning"[^>]*>/i);
  assert.ok(warning && Object.hasOwn(attributes(warning[0]), 'hidden'), 'module warning starts hidden');
});

// A fresh HTML response must request fresh assets after a release; otherwise
// old app.js can still look up controls that the new HTML has removed.
test('the installed homepage is versioned with the complete HTML including the inline animation', () => {
  const release = createHash('sha256').update(source()).digest('hex').slice(0,12);
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.equal(worker.match(/const CACHE_NAME = 'poi-app-v\d+-([a-f0-9]{12})';/)?.[1], release,
    'Run preparePracticeHome() in scripts/prepare-homepage.mjs when editing the homepage');
});

test('every linked script and stylesheet uses the hash of its current file', async () => {
  const { attributes, localAsset } = await checks;
  const resources = [];
  for (const match of source().matchAll(/<(?:link|script)\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    if (/^<script\b/i.test(match[0]) && attrs.src) resources.push({ kind: 'script', url: attrs.src });
    if (/^<link\b/i.test(match[0]) && (attrs.rel || '').split(/\s+/).includes('stylesheet')) {
      resources.push({ kind: 'stylesheet', url: attrs.href });
    }
  }
  assert.ok(resources.some(resource => resource.kind === 'script'));
  assert.ok(resources.some(resource => resource.kind === 'stylesheet'));
  for (const resource of resources) {
    const url = new URL(resource.url, 'https://homepage.invalid/');
    const versions = url.searchParams.getAll('v');
    assert.equal(versions.length, 1, resource.url + ' has one cache version');
    assert.match(versions[0], /^[a-f0-9]{12}$/, resource.url + ' uses a content hash');
    const expected = createHash('sha256').update(fs.readFileSync(localAsset(resource.url, root, root))).digest('hex').slice(0, 12);
    assert.equal(versions[0], expected, resource.url + ' must be refreshed after its asset changes');
  }
});

test('startup keeps the practice engine and worked-model atlas off the homepage request path', () => {
  const html = source();
  const outsideTemplates = html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  assert.doesNotMatch(outsideTemplates, /<script\b[^>]*\bsrc=/i);
  const group = id => html.match(new RegExp('<template id="' + id + '"[^>]*>([\\s\\S]*?)</template>'))[1];
  assert.match(group('practice-scripts'), /src\/training\.js/);
  assert.doesNotMatch(group('practice-scripts'), /relational-models|model-view/);
  assert.match(group('reference-scripts'), /relational-models[\s\S]*model-view/);
  const preload = group('hero-preload').match(/href="([^"]+)"/)[1];
  assert.ok(html.includes('src="' + preload + '"'), 'the preloaded engraving matches the version displayed');
});

test('the homepage mounts the player before any tap or visibility event', () => {
  const song = songPage({hash:'', supportsObserver:true});
  assert.equal(song.mounts, 1);
  const html = source();
  assert.match(html, /data-stream="assets\/true-nature-stream\.mp3" preload="metadata"/);
  assert.ok(fs.statSync(path.join(root, 'assets/true-nature-stream.mp3')).size <
            fs.statSync(path.join(root, 'assets/true-nature.mp3')).size);
});

test('first paint reserves the coast without showing a low-resolution preview', () => {
  const html = source();
  const initial = html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  assert.doesNotMatch(initial, /<link rel="stylesheet"/);
  const print = initial.match(/\.coast-print\s*\{([^}]+)\}/)[1];
  assert.doesNotMatch(print, /background|url\(/);
  assert.match(print, /opacity:\s*0\s*;/);
  assert.match(initial, /\.coast-scene\s*\{[^}]*aspect-ratio:/);
  for (const [width, limit] of [[858, 65000], [1819, 300000]]) {
    const asset = 'assets/coast-' + width + '.webp';
    const data = fs.readFileSync(path.join(root, asset));
    const url = asset + '?v=' + createHash('sha256').update(data).digest('hex').slice(0, 12);
    assert.ok(data.length < limit);
    assert.ok(html.includes('href="' + url + '"'));
    assert.ok(html.includes('src="' + url + '"'));
  }
});

test('the print becomes visible only once, after its primary or backup image loads', () => {
  const loader = source().match(/<template id="coast-images">[\s\S]*?<\/template>\s*<script>([\s\S]*?)<\/script>/)[1];
  for (const compact of [false, true]) {
    const children = ['large','small'].map(src => Object.assign(new EventTarget(), {
      src, style: {}, getAttribute(name) { return this[name]; }
    }));
    let image;
    const slot = {content: {children}, replaceWith(node) { image = node; }};
    const hint = {getAttribute: () => compact ? 'small' : 'large'};
    const classList = {contains: () => false};
    require('node:vm').runInNewContext(loader, {
      document: {getElementById: id => id === 'coast-images' ? slot : hint, documentElement: {classList}},
      window: {innerWidth: compact ? 1400 : 390}
    });
    assert.equal(image.src, compact ? 'small' : 'large');
    assert.equal(image.loading, 'eager');
    assert.equal(image.fetchPriority, 'high');
    assert.equal(image.style.opacity, undefined);
    if (compact) {
      image.dispatchEvent(new Event('error'));
      assert.equal(image.src, 'large');
      assert.equal(image.style.opacity, undefined);
    }
    image.dispatchEvent(new Event('load'));
    assert.equal(image.style.opacity, '1');
  }
});

// Run the actual online script with independent media clocks. Decode latency,
// visibility and asynchronous SourceBuffer updates can each race an audio seek.
const movieCode = source().match(/<script id="coastal-film" data-online-only>([\s\S]*?)<\/script>/)[1];
const duration=6640/24;
const filmRoot='assets/film/7abed4cc6a4d/';
const smallPlaylist=filmRoot+'small/index.m3u8?v=2';
const adaptivePlaylist=filmRoot+'adaptive.m3u8';
const headerFor=size=>fs.readFileSync(path.join(root,filmRoot,size,'start.mp4'));
function segmentTimes(bytes) {
  const index=bytes.indexOf('sidx');
  assert.ok(index>0);
  const scale=bytes.readUInt32BE(index+12);
  const start=Number(bytes.readBigUInt64BE(index+16))/scale;
  return [start,start+bytes.readUInt32BE(index+40)/scale];
}
function ranges(parts) {
  const a=parts.slice();
  return {length:a.length,start:i=>a[i][0],end:i=>a[i][1]};
}
function camera({paused=true,t=0,reduced=false,width=1200,deviceScale=1,saveData=false,ready=4,mse=false,hold,stream}={}) {
  const event=(el,name)=>el.dispatchEvent(new Event(name));
  const element=(props={})=>Object.assign(new EventTarget(),{setAttribute(){},append(){}},props);
  const choice=element({checked:false}), button=element(), home=element({hidden:false});
  const classes=new Set(), frame=element({classList:{add:c=>classes.add(c),contains:c=>classes.has(c),
    remove:(...cs)=>cs.forEach(c=>classes.delete(c))}});
  const media=element({matches:reduced}), doc=element(), win=element({matchMedia:()=>media,devicePixelRatio:deviceScale});
  const audio=element({id:'site-song',paused,currentTime:t,readyState:ready,playbackRate:1,
    parentElement:{querySelector:s=>s==='.nature-play'?button:choice}});
  const videos=[], requests=[], seeks=[], parts=[], trims=[], headers=[];
  let now=0, visibility, clock=0, v, buffer;
  doc.documentElement={classList:{contains:()=>false}};
  doc.querySelector=()=>frame;
  doc.getElementById=name=>name==='site-song'?audio:home;
  doc.createElement=tag=>{
    assert.equal(tag,'video');
    v=element({paused:true,playbackRate:1,readyState:0,buffered:ranges([[0,duration]]),
      canPlayType:()=> 'maybe',play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}});
    Object.defineProperties(v,{
      src:{set(path){requests.push(path);clock=0;Object.assign(v,{paused:true,readyState:0,seeking:false,error:null})}},
      currentTime:{get:()=>clock,set:n=>{clock=n;seeks.push(n);v.seeking=true}}
    });
    videos.push(v);
    return v;
  };
  win.IntersectionObserver=class {constructor(fn){visibility=fn}observe(){}};
  const loaded=()=>{v.readyState=4;event(v,'loadedmetadata');event(v,'canplay')};
  const decoded=()=>{v.seeking=false;event(v,'seeked');event(v,'canplay')};
  if(mse) win.MediaSource=class extends EventTarget {
    static isTypeSupported(type){return type.includes('avc1')}
    addSourceBuffer() {
      let first=true;
      const advance=()=>{
        buffer.updating=true;
        queueMicrotask(()=>{
          buffer.updating=false;
          v.buffered=buffer.buffered=ranges(parts);
          if(!v.readyState) loaded();
          event(buffer,'updateend');
        });
      };
      buffer=element({buffered:ranges([]),appendBuffer(bytes) {
        const data=Buffer.from(bytes);
        if (first) assert.ok(data.includes('moov'));
        if (data.toString('ascii',4,8)==='ftyp') {
          const end=data.indexOf('styp')-4;
          assert.ok(end>0,'the embedded header precedes the first fragment');
          headers.push(data.subarray(0,end));
        }
        first=false;
        parts.push(segmentTimes(data));
        advance();
      },remove(a,b){trims.push([a,b]);while(parts.length&&parts[0][1]<=b)parts.shift();advance()}});
      return buffer;
    }
  };
  const fetch=async (url,options)=>{
    requests.push(url);
    assert.equal(options.mode,'same-origin');
    if (hold) await hold(url,options.signal);
    options.signal.throwIfAborted();
    const data=fs.readFileSync(path.join(root,url.split('?')[0]));
    return {ok:true,body:stream?.(url,data,options.signal),arrayBuffer:async()=>data};
  };
  const URL={createObjectURL(src){queueMicrotask(()=>event(src,'sourceopen'));return 'blob:movie'},revokeObjectURL(){}};
  require('node:vm').runInNewContext(movieCode,{document:doc,window:win,innerWidth:width,navigator:{connection:{saveData}},
    IntersectionObserver:win.IntersectionObserver,MediaSource:win.MediaSource,URL,AbortController,fetch,atob,performance:{now:()=>now},
    setTimeout,clearTimeout});
  function skip(time){audio.currentTime=time;audio.seeking=true;event(audio,'seeking');audio.seeking=false;event(audio,'seeked')}
  function play(){audio.paused=false;event(audio,'play');event(audio,'playing')}
  function advance(seconds) {
    now+=seconds*1000;
    audio.currentTime+=seconds;
    if (!v.paused&&!v.seeking) clock+=seconds*v.playbackRate;
    event(audio,'timeupdate');
  }
  return {videos,requests,classes,choice,button,doc,audio,event,loaded,decoded,skip,play,seeks,advance,parts,trims,headers,
    view:value=>visibility([{isIntersecting:value}])};
}

test('pressing Play primes just the opening on a ready connection without starting the song',async ()=>{
  for (const opts of [{ready:0},{ready:1},{saveData:true},{reduced:true},{}]) {
    const c=camera({mse:true,...opts});
    c.event(c.button,'pointerdown');
    c.event(c.button,'focus');
    await new Promise(resolve=>setImmediate(resolve));
    assert.ok(c.audio.paused);
    assert.ok(!c.classes.has('filming'));
    assert.deepEqual(c.requests.filter(path=>path.startsWith('assets/film/')).sort(),
      Object.keys(opts).length ? [] : [filmRoot+'wide/00.m4s']);
  }
});

test('dense phones get full resolution unless the connection limits it',async ()=>{
  for (const [deviceScale,saveData,size] of [[1,false,'small'],[3,false,'wide'],[3,true,'small']]) {
    const c=camera({width:390,deviceScale,saveData,mse:true,paused:false});
    await new Promise(setImmediate);
    assert.equal(c.requests.find(r=>r.startsWith(filmRoot)),filmRoot+size+'/00.m4s');
    assert.deepEqual(c.headers,[headerFor(size)]);
    assert.ok(!c.requests.some(r=>r.includes('.mp4')));
  }
});

test('film prioritises the soundtrack on cold play and defers the small stream until audio is ready',()=>{
  const c=camera({saveData:true,ready:0});
  assert.equal(c.requests.length,0);
  c.play();
  assert.ok(c.classes.has('first-swell'));
  assert.equal(c.requests.length,0);
  c.audio.readyState=1;
  c.event(c.audio,'loadedmetadata');
  assert.equal(c.requests.length,0);
  c.audio.readyState=2;
  c.event(c.audio,'loadeddata');
  assert.deepEqual(c.requests,[smallPlaylist]);
  c.loaded();
  const v=c.videos[0];
  assert.ok(v.playsInline && v.muted && v.defaultMuted);
  assert.ok(c.classes.has('filming'));
  assert.ok(!c.classes.has('first-swell'));
});

test('film handles 250ms decoder latency without following each seek with another seek',async ()=>{
  const c=camera({paused:false,t:.6});
  c.loaded();
  const v=c.videos[0];
  assert.deepEqual(c.seeks,[.6]);
  c.advance(.25);
  c.decoded();
  await Promise.resolve();
  for (let step=0;step<100;step++) {
    c.advance(.25);
    if(v.seeking)c.decoded();
  }
  assert.equal(c.seeks.length,1);
  assert.ok(v.currentTime>25 && Math.abs(v.currentTime-c.audio.currentTime)<.1);
  assert.equal(c.videos.length,1);
  assert.deepEqual(c.requests,[adaptivePlaylist]);
});

test('native film handles stalled audio, paused seeks, ending and replay on a single decoder',async ()=>{
  const c=camera({width:385});
  c.play();c.loaded();
  const v=c.videos[0];
  await new Promise(setImmediate);
  c.advance(7);
  c.event(c.audio,'waiting');assert.ok(v.paused);
  c.event(c.audio,'playing');assert.ok(!v.paused);
  c.audio.paused=true;c.event(c.audio,'pause');assert.ok(v.paused);
  c.skip(114.5);c.decoded();
  assert.equal(v.currentTime,114.5);assert.ok(v.paused);
  await new Promise(setImmediate);
  c.play();assert.ok(!v.paused);
  c.audio.ended=true;c.event(c.audio,'ended');
  assert.ok(v.paused);assert.ok(!c.classes.has('filming'));
  await new Promise(setImmediate);
  c.audio.ended=false;c.audio.currentTime=0;c.play();c.decoded();
  assert.equal(v.currentTime,0);assert.ok(!v.paused);
  assert.equal(c.videos.length,1);
});

test('film respects reduced motion, viewport and tab visibility while audio advances',async ()=>{
  const c=camera({reduced:true,paused:false});
  assert.equal(c.requests.length,0);
  c.choice.checked=true;c.event(c.choice,'change');c.loaded();
  const v=c.videos[0];
  await new Promise(setImmediate);
  c.view(false);assert.ok(v.paused);
  c.skip(87);assert.equal(c.seeks.length,0);
  c.view(true);c.decoded();assert.equal(v.currentTime,87);
  await new Promise(setImmediate);
  c.doc.hidden=true;c.event(c.doc,'visibilitychange');assert.ok(v.paused);
  c.doc.hidden=false;c.event(c.doc,'visibilitychange');assert.ok(!v.paused);
  c.choice.checked=false;c.event(c.choice,'change');
  assert.ok(v.paused);assert.ok(!c.audio.paused);
});

test('film failures lower the bitrate once and leave the audio running',()=>{
  const c=camera({paused:false,t:30});
  const v=c.videos[0];
  for(let i=0;i<3;i++){v.error={};c.event(v,'error');c.event(c.audio,'timeupdate')}
  assert.deepEqual(c.requests,[adaptivePlaylist,smallPlaylist]);
  assert.equal(c.audio.currentTime,30);assert.ok(!c.audio.paused);
});

test('MSE film fills in sequence across every old cut, prunes decoded media and jumps directly on seek',async ()=>{
  const c=camera({paused:false,mse:true});
  await new Promise(setImmediate);
  assert.ok(c.parts.length>=2&&c.parts.length<6);
  for(let i=0;i<265;i++) {
    c.advance(1);
    await new Promise(setImmediate);
    assert.ok(c.parts.some(([a,b])=>a<=c.audio.currentTime&&b>c.audio.currentTime));
  }
  assert.ok(c.trims.length>0);
  assert.equal(c.seeks.length,0);
  assert.equal(c.videos.length,1);
  assert.ok(!c.requests.some(r=>r.includes('.mp4')));
  assert.deepEqual(c.headers,[headerFor('wide')]);
  const segments=c.requests.filter(r=>r.includes('.m4s'));
  assert.deepEqual(segments,Array.from({length:47},(_,i)=>filmRoot+'wide/'+String(i).padStart(2,'0')+'.m4s'));
  const after=c.requests.length;
  c.skip(56);
  await new Promise(setImmediate);
  assert.equal(c.requests[after],filmRoot+'wide/10.m4s');
  assert.deepEqual(c.seeks,[56]);
});

test('a slow first response survives the two-second crossing and aligns to the playing song',async ()=>{
  let release,signal;
  const c=camera({mse:true,paused:false,hold(url,abort){
    if(url.endsWith('00.m4s')) {
      signal=abort;
      return new Promise(resolve=>{release=resolve});
    }
  }});
  await new Promise(setImmediate);
  c.advance(2.2);
  assert.equal(signal.aborted,false);
  release();
  await new Promise(setImmediate);
  assert.deepEqual(c.parts.slice(0,2),[[0,2],[2,8]]);
  assert.deepEqual(c.seeks,[2.2]);
  c.decoded();
  assert.ok(!c.videos[0].paused && c.classes.has('filming'));
  assert.equal(c.requests.filter(url=>url.endsWith('01.m4s')).length,1);
});

test('a delayed server overlaps one request before the opening arrives and preserves append order',async ()=>{
  let open,second;
  const c=camera({mse:true,paused:false,hold(url){
    if (url.endsWith('00.m4s')) return new Promise(resolve=>{open=resolve});
    if (url.endsWith('01.m4s')) return new Promise(resolve=>{second=resolve});
  }});
  const requests=()=>c.requests.filter(url=>url.endsWith('.m4s')).map(url=>url.slice(-6));
  await new Promise(setImmediate);
  c.advance(.75);
  c.advance(1.1);
  assert.deepEqual(requests(),['00.m4s','01.m4s']);
  assert.deepEqual(c.parts,[]);
  open();
  await new Promise(setImmediate);
  // The second response is still pending when the third is ready.
  assert.deepEqual(requests(),['00.m4s','01.m4s','02.m4s']);
  assert.deepEqual(c.parts,[[0,2]]);
  c.advance(2);
  second();
  await new Promise(setImmediate);
  assert.deepEqual(c.parts.slice(0,3),[[0,2],[2,8],[8,14]]);
  assert.equal(new Set(requests()).size,requests().length);
  assert.deepEqual(c.seeks,[c.audio.currentTime]);
});

test('a header still missing at two seconds frees its slot for the eight-second cut',async ()=>{
  let open,second,signal;
  const c=camera({mse:true,paused:false,hold(url,abort){
    if (url.endsWith('00.m4s')) {
      signal=abort;
      return new Promise(resolve=>{open=resolve});
    }
    if (url.endsWith('01.m4s')) return new Promise(resolve=>{second=resolve});
  }});
  await new Promise(setImmediate);
  c.advance(.8);
  assert.ok(!signal.aborted);
  c.advance(1.3);
  await new Promise(setImmediate);
  assert.ok(signal.aborted);
  assert.deepEqual(c.requests.filter(url=>url.endsWith('.m4s')).map(url=>url.slice(-6)),
    ['00.m4s','01.m4s','02.m4s']);
  open();
  c.advance(3.1);
  second();
  await new Promise(setImmediate);
  assert.deepEqual(c.parts.slice(0,2),[[2,8],[8,14]]);
  assert.deepEqual(c.headers,[headerFor('wide')]);
  assert.deepEqual(c.seeks,[c.audio.currentTime]);
  c.decoded();
  c.advance(3);
  assert.ok(!c.videos[0].paused && c.classes.has('filming'));
  assert.equal(c.videos[0].currentTime,c.audio.currentTime);
});

test('MSE film drops stale downloads when a rapid scrub reverses direction',async ()=>{
  const pending=[];
  function hold(url,signal) {
    if(url.endsWith('00.m4s')||url.endsWith('20.m4s')) {
      return new Promise(resolve=>pending.push({signal,resolve}));
    }
  }
  const c=camera({mse:true,paused:false,hold});
  await new Promise(setImmediate);
  c.skip(117);
  await new Promise(setImmediate);
  c.skip(14.5);
  await new Promise(setImmediate);
  assert.equal(pending.length,2);
  assert.ok(pending.every(p=>p.signal.aborted));
  pending.reverse().forEach(p=>p.resolve());
  await new Promise(setImmediate);
  assert.deepEqual(c.seeks,[14.5]);
  assert.equal(c.parts[0][0],14);
  assert.equal(c.videos.length,1);
  assert.ok(!c.audio.paused);
});

test('MSE paints received frames and pipelines the first join before the response closes',async ()=>{
  let close;
  const c=camera({mse:true,paused:false,stream(url,data) {
    if (!url.endsWith('00.m4s')) return;
    let sent=false;
    return {getReader:()=>({read(){
      if (sent) return new Promise(resolve=>{close=()=>resolve({done:true})});
      sent=true;
      return Promise.resolve({value:data,done:false});
    }})};
  }});
  await new Promise(setImmediate);
  assert.ok(c.classes.has('filming'));
  assert.ok(c.requests.includes(filmRoot+'wide/01.m4s'));
  assert.deepEqual(c.parts,[[0,2]]);
  close();
  await new Promise(setImmediate);
  assert.deepEqual(c.parts[1],[2,8]);
  assert.equal(c.requests.filter(url=>url.includes('01.m4s')).length,1);
});

test('a slow opening transfer selects the compact film before the first wide frame',async ()=>{
  let release, signal;
  const c=camera({mse:true,paused:false,stream(url,data,abort) {
    if (!url.endsWith('wide/00.m4s')) return;
    signal=abort;
    let offset=0;
    return {getReader:()=>({read(){
      const value=data.subarray(offset,offset+=16384);
      if (offset===16384) return Promise.resolve({value,done:false});
      return new Promise(resolve=>{release=()=>resolve({value,done:false})});
    }})};
  }});
  await new Promise(setImmediate);
  c.advance(.25);
  release();
  await new Promise(setImmediate);
  assert.equal(signal.aborted,true);
  assert.ok(c.requests.includes(filmRoot+'small/00.m4s'));
  assert.ok(!c.requests.includes(filmRoot+'wide/01.m4s'));
  assert.equal(c.videos.length,1);
  assert.equal(c.audio.currentTime,.25);
  assert.deepEqual(c.seeks,[.25]);
});

test('a late cold transfer joins at two seconds but still fetches the opening on a backward seek',async ()=>{
  let deliver,signal;
  const c=camera({mse:true,paused:false,stream(url,data,abort){
    if (!url.endsWith('wide/00.m4s')) return;
    signal=abort;
    let offset=0;
    return {getReader:()=>({read(){
      const value=data.subarray(offset,offset+=16384);
      return new Promise(resolve=>{deliver=()=>resolve({value,done:false})});
    }})};
  }});
  await new Promise(setImmediate);
  for(const arrival of [.68,.9]) {
    c.advance(arrival-c.audio.currentTime);
    deliver();
    await new Promise(setImmediate);
  }
  assert.ok(signal.aborted);
  const fragments=()=>c.requests.filter(r=>r.startsWith(filmRoot));
  assert.deepEqual(fragments().slice(0,2),[filmRoot+'wide/00.m4s',filmRoot+'small/01.m4s']);
  assert.ok(!fragments().includes(filmRoot+'small/00.m4s'));
  assert.deepEqual(c.parts[0],[2,8]);
  assert.deepEqual(c.headers,[headerFor('small')]);
  assert.ok(!c.audio.paused && c.videos[0].paused);
  assert.deepEqual(c.seeks,[]);
  c.advance(1.2);
  assert.deepEqual(c.seeks,[c.audio.currentTime]);
  c.decoded();
  await new Promise(setImmediate);
  assert.ok(!c.videos[0].paused && c.classes.has('filming'));
  assert.equal(c.videos[0].currentTime,c.audio.currentTime);
  const before=fragments().length;
  c.skip(.2);
  await new Promise(setImmediate);
  assert.equal(fragments()[before],filmRoot+'small/00.m4s');
  assert.equal(c.videos[0].currentTime,.2);
  assert.equal(c.videos.length,1);
});

test('a later bandwidth drop retries the slow fragment on the same decoder without losing the opening',async ()=>{
  let release,signal;
  const c=camera({mse:true,paused:false,stream(url,data,abort){
    if (!url.endsWith('wide/02.m4s')) return;
    signal=abort;
    let offset=0;
    return {getReader:()=>({read(){
      const value=data.subarray(offset,offset+=16384);
      if (offset===16384) return Promise.resolve({value,done:false});
      return new Promise(resolve=>{release=()=>resolve({value,done:false})});
    }})};
  }});
  await new Promise(setImmediate);
  const v=c.videos[0];
  assert.ok(c.classes.has('filming') && !v.paused);
  c.advance(.75);
  release();
  await new Promise(setImmediate);
  assert.equal(signal.aborted,true);
  assert.deepEqual(c.requests.filter(r=>r.startsWith(filmRoot)).slice(0,4),
    ['wide/00.m4s','wide/01.m4s','wide/02.m4s','small/02.m4s'].map(p=>filmRoot+p));
  assert.deepEqual(c.headers,[headerFor('wide'),headerFor('small')]);
  assert.deepEqual(c.parts.slice(0,3),[[0,2],[2,8],[8,14]]);
  assert.deepEqual(c.seeks,[]);
  assert.equal(c.requests.filter(r=>r==='blob:movie').length,1);
  assert.equal(c.videos.length,1);
  assert.ok(c.classes.has('filming') && !v.paused && !c.audio.paused);
  assert.equal(v.currentTime,.75);
});

test('MSE resumes at the song clock after a delayed fragment instead of playing stale frames',async ()=>{
  let release;
  const c=camera({mse:true,paused:false,hold(url) {
    if (url.includes('01.m4s')) return new Promise(resolve=>{release=resolve});
  }});
  await new Promise(setImmediate);
  const v=c.videos[0];
  c.advance(1.98);
  c.event(v,'waiting');
  assert.ok(v.paused);
  c.advance(1.2);
  assert.equal(c.seeks.length,0);
  release();
  await new Promise(setImmediate);
  assert.deepEqual(c.seeks,[c.audio.currentTime]);
  c.decoded();
  assert.ok(!v.paused);
  assert.equal(c.videos.length,1);
});

test('the fully buffered final note holds its last frame without a backward seek',async ()=>{
  const c=camera({mse:true,paused:false,t:duration-1});
  await new Promise(setImmediate);
  c.decoded();
  const v=c.videos[0], seeks=c.seeks.length;
  c.advance(.89);
  c.audio.currentTime-=.07;
  c.event(v,'waiting');
  assert.equal(c.seeks.length,seeks);
  assert.ok(c.classes.has('filming'));
});

test('MSE film supersedes a pending seek when a second scrub evicts its undecoded target',async ()=>{
  const c=camera({mse:true,paused:false});
  await new Promise(setImmediate);
  c.skip(14.5);
  await new Promise(setImmediate);
  assert.ok(c.videos[0].seeking);
  c.skip(211.5);
  await new Promise(setImmediate);
  assert.ok(c.trims.some(([start,end])=>start<=14.5&&end>14.5));
  assert.ok(!c.requests.some(r=>r.includes('.mp4')));
  assert.deepEqual(c.headers,[headerFor('wide')]);
  assert.deepEqual(c.seeks,[14.5,211.5]);
  c.decoded();
  assert.ok(!c.videos[0].paused);
  assert.equal(c.videos[0].currentTime,211.5);
});

test('both film playlists and their silent MP4 fragments cover all 6640 frames without gaps',()=>{
  const master=fs.readFileSync(path.join(root,adaptivePlaylist),'utf8');
  const variants=master.split(/\r?\n/).filter(line=>line && !line.startsWith('#'));
  assert.deepEqual(variants.sort(),['small/index.m3u8?v=2','wide/index.m3u8?v=2']);
  const headers=JSON.parse(movieCode.match(/const headers = (\{[^\n]+\});/)[1]);
  for(const size of ['small','wide']) {
    const dir=path.join(root,filmRoot,size);
    const init=headerFor(size);
    assert.deepEqual(Buffer.from(headers[size],'base64'),init);
    assert.ok(init.includes('moov') && init.includes('avc1') && init.includes('vide') && !init.includes('soun'));
    // A positive empty edit delays every presentation timestamp relative
    // to the fragment index and prevents paused seeks at exact boundaries.
    const edit=init.indexOf('elst');
    assert.ok(edit>0 && init.readUInt8(edit+4)===0);
    assert.equal(init.readUInt32BE(edit+12),0);
    const playlist=fs.readFileSync(path.join(dir,'index.m3u8'),'utf8');
    assert.match(playlist,/#EXT-X-MAP:URI="start\.mp4"/);
    assert.match(playlist,/#EXT-X-ENDLIST/);
    const entries=[...playlist.matchAll(/#EXTINF:([\d.]+),\s+(\d+\.m4s)([^\r\n]*)/g)];
    assert.equal(entries.length,47);
    let clock=0;
    for(const [index,[,length,name,revision]] of entries.entries()) {
      assert.equal(name,String(index).padStart(2,'0')+'.m4s');
      assert.equal(revision,'');
      const bytes=fs.readFileSync(path.join(dir,name));
      assert.ok(bytes.includes('moof')&&bytes.includes('mdat'));
      const [a,b]=segmentTimes(bytes);
      assert.equal(a,clock);
      assert.ok(Math.abs(b-a-Number(length))<.00001);
      clock=b;
    }
    assert.equal(Math.round(clock*24),6640);
  }
});

test('the early picker matches the controller at every task and shape', async () => {
  const {practiceNavigation} = await import('../scripts/prepare-homepage.mjs');
  const html = source();
  const menu = html.match(/<template id="practice-navigation" data-online-only>([\s\S]*?)<\/template>/)[1];
  assert.equal(menu, '<div data-practice-surface>'+practiceNavigation()+'</div>');
  assert.equal(menu.match(/data-pick-shape=/g).length,14);
  assert.equal(menu.match(/data-exercise=/g).length,5);
  assert.doesNotMatch(menu, /id="form-geometry-/, 'the exercise can reuse the SVG numbering');
  assert.doesNotMatch(menu, /<img|<script|<link/, 'no additional request before the first choice');
});

test('online practice bundles stay in sync with the individual offline sources', async () => {
  const { practiceBundles } = await import('../scripts/prepare-homepage.mjs');
  const bundles = practiceBundles(source());
  assert.deepEqual([...bundles.keys()], ['src/entry-base.css', 'src/entry-practice.css', 'src/entry-core.js']);
  const packed = source().match(/<template id="packed-practice"[^>]*>([\s\S]*?)<\/template>/)[1];
  for (const [name, bytes] of bundles) {
    assert.equal(fs.readFileSync(path.join(root, name), 'utf8') === bytes, true, name);
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    assert.ok(packed.includes(name + '?v=' + hash), name);
  }
});

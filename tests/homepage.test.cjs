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
  for (const id of ['archive-panel','philosophy-panel']) {
    const panel = [...html.matchAll(/<details\b[^>]*>/gi)].find(match => attributes(match[0]).id === id);
    assert.ok(panel && panel.index > practice.index, id + ' remains accessible as inline details below the practice');
    assert.equal(Object.hasOwn(attributes(panel[0]), 'open'), false, id + ' starts collapsed');
  }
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

test('first paint has inline styles, a preview, and matching compact and large image hints', () => {
  const html = source();
  const initial = html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  assert.doesNotMatch(initial, /<link rel="stylesheet"/);
  assert.match(initial, /\.coast-print\s*\{[^}]+data:image\/webp;base64/);
  for (const [width, limit] of [[858, 65000], [1819, 300000]]) {
    const asset = 'assets/coast-' + width + '.webp';
    const data = fs.readFileSync(path.join(root, asset));
    const url = asset + '?v=' + createHash('sha256').update(data).digest('hex').slice(0, 12);
    assert.ok(data.length < limit);
    assert.ok(html.includes('href="' + url + '"'));
    assert.ok(html.includes('src="' + url + '"'));
  }
});

// Run the actual online script with independent media clocks. Dispatching
// load/seek events explicitly lets us reverse their order and simulate stalls.
const movieCode = source().match(/<script id="coastal-film" data-online-only>([\s\S]*?)<\/script>/)[1];
function camera({paused=true,t=0,reduced=false,width=1200,saveData=false,ready=4}={}) {
  const event = (el,name) => el.dispatchEvent(new Event(name));
  function element(props={}) {
    return Object.assign(new EventTarget(),{style:{},setAttribute(){},append(){}}, props);
  }
  const choice=element({checked:false}), button=element(), home=element({hidden:false});
  const classes=new Set(), frame=element({classList:{add:c=>classes.add(c),remove:(...cs)=>cs.forEach(c=>classes.delete(c))}});
  const media=element({matches:reduced}), doc=element(), win=element({matchMedia:()=>media});
  const audio=element({id:'site-song',paused,currentTime:t,readyState:ready,playbackRate:1,
    parentElement:{querySelector:s=>s==='.nature-play'?button:choice}});
  const videos=[], requests=[], timers=new Map();
  let serial=0, visibility;
  doc.documentElement={classList:{contains:()=>false}};
  doc.querySelector=()=>frame;
  doc.getElementById=name=>name==='site-song'?audio:home;
  doc.createElement=tag=>{
    if (tag!=='video') return element();
    const v=element({paused:true,playbackRate:1,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}});
    Object.defineProperty(v,'src',{set(path){
      requests.push(path);
      Object.assign(v,{path,paused:true,readyState:0,currentTime:0,duration:24,seeking:false,error:null});
    }});
    videos.push(v);
    return v;
  };
  win.IntersectionObserver=class {constructor(fn){visibility=fn}observe(){}};
  const later=(cb,delay=16)=>{timers.set(++serial,{cb,delay});return serial};
  const cancel=n=>timers.delete(n);
  require('node:vm').runInNewContext(movieCode,{document:doc,window:win,innerWidth:width,navigator:{connection:{saveData}},
    IntersectionObserver:win.IntersectionObserver,setTimeout:later,clearTimeout:cancel,requestAnimationFrame:later,cancelAnimationFrame:cancel});
  function load(v){ v.readyState=4;event(v,'loadedmetadata');event(v,'canplay');event(v,'seeked'); }
  function skip(t){audio.currentTime=t;audio.seeking=true;event(audio,'seeking');audio.seeking=false;event(audio,'seeked')}
  function play(){audio.paused=false;event(audio,'play');event(audio,'playing')}
  return {videos,requests,classes,choice,media,doc,audio,home,event,load,skip,play,
    view:value=>visibility([{isIntersecting:value}]),run:delay=>{
      for (const [id,item] of timers) if(item.delay===delay){timers.delete(id);item.cb();return true}
    }};
}

test('a late script sees an early tap or seek without requesting motion on an idle homepage',()=>{
  for (const [paused,t,starts] of [[true,0,0],[false,0,1],[false,.4,1],[true,30,1]]) {
    const c=camera({paused,t});
    assert.equal(c.requests.length,starts);
    c.play(); c.play();
    assert.equal(c.requests.length,1);
    c.load(c.videos[0]);
    assert.equal(c.videos[0].currentTime,t%24);
  }
});

test('native film is silent, defers bytes on mobile and uses the soundtrack as the master',()=>{
  const c=camera({width:385});
  assert.equal(c.requests.length,0);
  c.play(); const v=c.videos[0];
  assert.match(v.path,/phone\/00\.mp4$/);
  assert.ok(v.playsInline && v.muted && v.defaultMuted);
  c.load(v);
  assert.equal(v.style.opacity,'1');
  c.audio.currentTime=4.4; c.event(c.audio,'timeupdate');
  assert.equal(v.currentTime,4.4);
  c.event(c.audio,'waiting');assert.ok(v.paused);
  c.event(c.audio,'playing');assert.ok(!v.paused);
  c.audio.paused=true;c.event(c.audio,'pause');assert.ok(v.paused);
  c.skip(114.5);
  const night=c.videos[1]; c.load(night);
  assert.match(night.path,/phone\/04\.mp4$/);
  assert.equal(night.currentTime,18.5);
  assert.ok(night.paused);
  c.play();assert.ok(!night.paused);
  c.audio.ended=true;c.event(c.audio,'ended');
  assert.ok(c.videos.every(el=>el.paused));
  assert.ok(!c.classes.has('filming'));
  c.audio.ended=false;c.audio.currentTime=0;c.play();
  assert.match(c.requests.at(-1),/00\.mp4$/);
});

test('cold play prioritises audio and starts the engraving before the first clip is ready',()=>{
  const c=camera({width:420,ready:0,saveData:true});
  c.play();
  assert.ok(c.classes.has('first-swell'));
  assert.equal(c.requests.length,0);
  c.audio.readyState=2;
  c.event(c.audio,'loadeddata');
  assert.match(c.requests[0],/phone\/00\.mp4$/);
  c.load(c.videos[0]);
  assert.ok(c.classes.has('filming'));
  assert.ok(!c.classes.has('first-swell'));
});

test('all 11 cuts are preloaded, never expose an empty frame and use two decoders at most',()=>{
  const c=camera();c.play();c.load(c.videos[0]);
  for(let i=1;i<=11;i++){
    const before=c.videos.find(v=>v.style.opacity==='1');
    c.audio.currentTime=i*24-5; c.event(c.audio,'timeupdate');
    const upcoming=c.videos.find(v=>v!==before);
    assert.equal(upcoming.path,'assets/epochs/coast/'+String(i).padStart(2,'0')+'.mp4');
    c.load(upcoming); assert.ok(upcoming.paused);
    assert.equal(before.style.opacity,'1');
    c.audio.currentTime=i*24+.013; c.event(c.audio,'timeupdate');
    assert.equal(before.style.opacity,'0');
    assert.ok(before.paused);
    assert.equal(upcoming.style.opacity,'1');
    assert.ok(!upcoming.paused);
    assert.equal(c.videos.length,2);
  }
  assert.equal(c.requests.length,12);
});

test('reduced motion, leaving practice, hiding a tab and returning respect the audio clock',()=>{
  const c=camera({reduced:true,paused:false});
  assert.equal(c.requests.length,0);
  c.choice.checked=true;c.event(c.choice,'change');c.load(c.videos[0]);
  c.view(false);assert.ok(c.videos[0].paused);
  c.skip(87);assert.equal(c.requests.length,1);
  c.view(true);c.load(c.videos[1]);assert.equal(c.videos[1].currentTime,15);
  c.doc.hidden=true;c.event(c.doc,'visibilitychange');assert.ok(c.videos[1].paused);
  c.doc.hidden=false;c.event(c.doc,'visibilitychange');assert.ok(!c.videos[1].paused);
  c.choice.checked=false;c.event(c.choice,'change');
  assert.ok(c.videos.every(v=>v.paused));assert.ok(!c.audio.paused);
});

test('a stalled wide reel falls back once, failed video never changes the song',()=>{
  const c=camera({paused:false,t:30});
  assert.match(c.requests[0],/coast\/01.mp4$/);
  assert.ok(c.run(2400));
  assert.match(c.requests.at(-1),/phone\/01.mp4$/);
  const small=c.videos.at(-1);
  small.error={};c.event(small,'error');
  for(let i=0;i<8;i++)c.event(c.audio,'timeupdate');
  assert.equal(c.requests.length,2);assert.equal(c.audio.currentTime,30);assert.ok(!c.audio.paused);
  c.skip(54);assert.match(c.requests.at(-1),/phone\/02.mp4$/);
});

test('all phone and wide media files contain an early MP4 index and a video track only',()=>{
  for(const variant of ['coast','phone']) {
    for(let i=0;i<12;i++) {
      const file = path.join(root,'assets','epochs',variant,String(i).padStart(2,'0')+'.mp4');
      const buf = fs.readFileSync(file);
      const head = buf.subarray(0,buf.indexOf('mdat'));
      assert.ok(head.indexOf('moov')>0 && head.includes('avc1') && head.includes('vide'));
      assert.ok(!head.includes('soun'));
      assert.ok(buf.length < (variant==='phone'?1700000:5000000));
    }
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

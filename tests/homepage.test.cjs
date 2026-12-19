'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const checks = import('../scripts/check.mjs');
const root = path.join(__dirname, '..');
const source = () => fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function songPage({ hash, supportsObserver }) {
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
    document:{getElementById:() => slot}, window:page, location:{hash}, IntersectionObserver:page.IntersectionObserver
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

test('practice stays hidden below the unlabelled eye and level choices', async () => {
  const { attributes } = await checks;
  const html = source();
  const home = html.split('<section id="view-practice"')[0];
  assert.doesNotMatch(home, /class="(?:creation-intro|portal-title|universe-tattoo)"|Surrender|Ascend|Awake|DNA of the Universe/i);
  assert.match(home, /class="coast-print"/);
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

test('True Nature only loads its local score on play and safely retries a failed request', () => {
  const html = source();
  const motion = html.match(/<template id="nature-motion" data-online-only>([\s\S]*?)<\/template><script data-online-only>([\s\S]*?)<\/script>/);
  assert.match(motion[1], /src="src\/true-nature\.js\?v=[a-f0-9]{12}"/);
  const document = new EventTarget();
  const loaded = [];
  const slot = {content:{firstElementChild:{}},before(node) { loaded.push(node); }};
  document.getElementById = () => slot;
  document.importNode = () => ({remove() {}});
  require('node:vm').runInNewContext(motion[2], {document});
  const play = () => document.dispatchEvent(new Event('play'));
  play();
  assert.equal(loaded.length, 0, 'unrelated audio must not start the coastal animation');
  document.id = 'site-song';
  play();
  assert.equal(loaded.length, 1);
  loaded[0].onerror();
  play();
  play();
  assert.equal(loaded.length, 2);
});

test('first light moves on the first note while the score is still loading', () => {
  const loader = source().match(/<template id="nature-motion" data-online-only>([\s\S]*?)<\/template><script data-online-only>([\s\S]*?)<\/script>/);
  assert.match(loader[1], /<svg viewBox="0 0 1819 676"/);
  const media = new EventTarget();
  const document = Object.assign(new EventTarget(),{id:'site-song',currentTime:0,readyState:4});
  const group = n => ({children:Array.from({length:n},()=>({setAttribute(k,v){this[k]=v;}}))});
  const surf=group(3), pool=group(2), iris=group(1).children[0];
  const plate={style:{},children:[surf,pool,iris]};
  const loaded=[], mounted=[], frames=[];
  const slot = {content:{firstElementChild:{},querySelector:()=>plate},before(node){loaded.push(node);}};
  document.getElementById = () => slot;
  document.querySelector = () => ({appendChild:node=>mounted.push(node)});
  document.importNode = node => node===plate ? plate : {remove(){}};
  require('node:vm').runInNewContext(loader[2],{
    document,window:{matchMedia:()=>media},requestAnimationFrame(f){return frames.push(f);}
  });
  const fire = name => document.dispatchEvent(new Event(name));
  const tick = t => {
    document.currentTime=t;
    assert.equal(frames.length,1);
    frames.shift()();
    return [Number(plate.style.opacity),iris.transform,surf.children[0]['stroke-dashoffset']];
  };
  fire('play');
  assert.equal(tick(0)[0],0,'the still and the first frame coincide');
  const early = tick(.075);
  assert.ok(early[0]>.15 && early[0]<.5);
  assert.notDeepEqual(tick(.55).slice(1),early.slice(1));
  document.paused=true;
  fire('pause');
  tick(.6);
  assert.equal(frames.length,0);
  loaded[0].onerror();
  fire('play');
  assert.equal(loaded.length,2);
  assert.equal(mounted.length,1,'a retry reuses the glints');
  assert.equal(tick(17)[0],0);
  fire('seeked');
  assert.deepEqual(tick(.075),early);
  media.matches=true;
  media.dispatchEvent(new Event('change'));
  assert.equal(tick(.55)[0],0);
  assert.equal(frames.length,0);
});

test('True Nature seeks by media position, sleeps when hidden and returns to the print on end', () => {
  const script = fs.readFileSync(path.join(root,'src','true-nature.js'),'utf8');
  const audio = Object.assign(new EventTarget(),{readyState:4,currentTime:30});
  const document = new EventTarget(), window = new EventTarget(), motion = new EventTarget();
  const callbacks = new Map();
  let id = 0, observer, depth = 0, draws = 0, trace = 0, skyWashes = 0;
  const record = (...args) => {
    for (const value of args) {
      if (typeof value !== 'number') continue;
      if (!Number.isFinite(value)) throw Error('invalid drawing coordinate');
      trace = (Math.imul(trace,31) + Math.round(1000*value)) | 0;
    }
  };
  const ctx = new Proxy({
    save() {depth++;}, restore() { depth--; },
    clearRect() {draws++;trace=skyWashes=0;},
    fillRect(x,y,w,h) { if(w>=1819 && h>350) skyWashes++; record(x,y,w,h); },
    createLinearGradient:()=>({addColorStop:record}),
    createRadialGradient:()=>({addColorStop:record})
  },{get:(target,key)=>target[key] ?? record});
  const canvas = {style:{},getContext:()=>ctx,setAttribute(){}};
  const host = {appendChild(){}, getBoundingClientRect:()=>({width:980})};
  const frame = () => {
    assert.equal(callbacks.size,1);
    const [token,draw] = callbacks.entries().next().value;
    callbacks.delete(token);
    draw(100*id);
    assert.equal(depth,0);
  };
  class Observer {
    constructor(f){observer = visible => f([{isIntersecting:visible}]);}
    observe(){}
  }
  class Path2D { moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} }
  window.matchMedia = () => motion;
  window.IntersectionObserver = Observer;
  document.getElementById = () => audio;
  document.querySelector = () => host;
  let firstCanvas=true;
  document.createElement = () => {
    if (firstCanvas) { firstCanvas=false; return canvas; }
    const scratch = new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k] ?? (()=>{})});
    return {getContext:()=>scratch};
  };
  require('node:vm').runInNewContext(script,{
    document,window,Path2D,IntersectionObserver:Observer,performance,atob,devicePixelRatio:1,
    requestAnimationFrame(f) {callbacks.set(++id,f);return id;},
    cancelAnimationFrame(k){callbacks.delete(k);}
  });
  const fire = event => audio.dispatchEvent(new Event(event));
  frame();
  const gulls=trace;
  frame();
  assert.equal(draws,1,'a stalled clock cannot advance the water');
  fire('waiting');
  frame();
  assert.equal(callbacks.size,0);
  audio.paused=true;
  fire('pause');
  const seek = t => {
    audio.currentTime=t;
    fire('seeking'); fire('seeked');
    frame();
    assert.equal(callbacks.size,0,'a paused seek draws once');
    if(t!==30) assert.notEqual(trace,gulls);
    return trace;
  };
  // Cover the pass, shoal, eclipse, coda and the release of the
  // quills. Cache warm-up and traversal direction must not affect a pose.
  const samples=[.12,2,4.77,12.9,16.86,21,25,28.37,34.5,41.3,47,52,54.1,60,65,71,74.1,84.53,81.22,94,103,
    110,111.63,116,125.7,129,131.91,139,143.35,146,151.55,156.6,159.51,168.99,176.24,184,191,197,
    203.93,211,216.64,226,229.52,232.88,234.58,235.6,240.05,257,258,261.54,264.2,269.04,271.8,273];
  const poses=samples.map(seek);
  assert.equal(new Set(poses).size,samples.length);
  assert.deepEqual([...samples].reverse().map(seek).reverse(),poses);
  seek(30);
  assert.equal(trace,gulls,'backward seek recreates the same flight, tide and light');
  audio.paused=false; fire('playing'); frame();
  observer(false);
  assert.equal(callbacks.size,0);
  audio.currentTime=112;
  observer(true); frame();
  assert.notEqual(trace,gulls);
  motion.matches=true; motion.dispatchEvent(new Event('change'));
  assert.ok(canvas.hidden);
  assert.equal(callbacks.size,0);
  motion.matches=false; motion.dispatchEvent(new Event('change')); frame();
  audio.ended=true; fire('ended');
  assert.equal(canvas.style.opacity,'0');
  assert.equal(callbacks.size,0);
  audio.ended=false; audio.currentTime=0; fire('playing'); frame();
  assert.equal(canvas.style.opacity,'0');
  let previous=0;
  for(const t of [.1,.4,1,2,3,4,5,6,7,8,9,10,11,12,13,13.11]) {
    audio.currentTime=t;
    frame();
    const opacity=Number(canvas.style.opacity);
    if(t===.1) assert.ok(opacity>.04 && opacity<.06,'early light without a flash');
    if(t===1) assert.ok(opacity>.1 && opacity<.12);
    assert.equal(skyWashes,0,'the first bars stay in the daylight of the original print');
    assert.ok(opacity>previous && opacity-previous<.12,'gradual reveal until the first lyric');
    previous=opacity;
  }
  assert.equal(canvas.style.opacity,'1');
  audio.currentTime=169; frame();
  assert.ok(skyWashes>0,'a cooler sky belongs to the later refrain');
});

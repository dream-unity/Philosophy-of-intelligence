'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const loader = html.match(/<script id="site-song-loader">([\s\S]*?)<\/script>/)[1];
const primary = html.match(/data-stream="([^"]+)"/)[1];
const backup = html.match(/<audio[^>]+data-src="([^"]+)"/)[1];
const fire = (el, type) => el.dispatchEvent(new Event(type));

// Run the actual browser player. A decoder can settle a play() promise and
// dispatch media events in separate tasks, even after a pause or a new tap.
function player({online = true, saveData = false, loading = false, latency = 0, effectiveType = '4g'} = {}) {
  let now = 100, serial = 0;
  const timers = new Map();
  function tick(ms) {
    const end = now + ms;
    for (;;) {
      const next = [...timers.values()].sort((a,b) => a.at-b.at)[0];
      if (!next || next.at > end) break;
      now = next.at;
      timers.delete(next.id);
      next.fn();
    }
    now = end;
  }
  const timeout = (fn, ms) => {
    const id = ++serial;
    timers.set(id, {id,fn,at:now + Math.max(1,ms || 0)});
    return id;
  };
  function element() {
    const attrs = new Map();
    return Object.assign(new EventTarget(), {
      textContent:'', classList:{toggle(){}}, style:{setProperty(){}},
      setAttribute:(k,v) => attrs.set(k,String(v)),
      getAttribute:k => attrs.get(k) ?? null,
      removeAttribute:k => attrs.delete(k)
    });
  }
  const window = element(), document = element(), panel = element(), details = element();
  const toggle = element(), error = element(), clock = element(), seek = element();
  const navigator = {onLine:online, connection:{saveData,effectiveType}};
  const requests = [];
  const audio = Object.assign(element(), {
    id:'site-song', dataset:{stream:primary, src:backup}, preload:'metadata',
    paused:true, ended:false, seeking:false, readyState:0, duration:NaN,
    currentTime:0, error:null, buffered:{length:0},
    play() {
      this.paused = false;
      return new Promise((resolve,reject) => {
        requests.push({src:this.src, resolve, reject:name => reject(new DOMException('Playback failed',name))});
      });
    },
    pause() { this.paused = true; },
    load() {
      Object.assign(this,{paused:true, readyState:0, currentTime:0, duration:NaN, error:null});
    }
  });
  Object.defineProperty(audio,'src',{
    get() { return this.getAttribute('src') || ''; },
    set(path) { this.setAttribute('src',path); this.load(); }
  });
  if (loading) audio.networkState = 2;
  window.Audio = class {
    constructor() { assert.fail('a second player must never compete for audio'); }
  };
  seek.max = 276.67;
  seek.parentElement = element();
  panel.querySelector = key => ({
    '#site-song':audio, button:toggle, '.nature-track input':seek,
    '.nature-clock':clock, '.nature-error':error
  })[key];
  panel.closest = () => details;
  const source = {
    parentElement:panel, isConnected:true, content:{querySelector:() => audio},
    replaceWith() { this.isConnected = false; }
  };
  document.getElementById = id => id === 'site-song-source' ? source : null;
  const env = {document, navigator, location:{hash:''}, performance:{now:() => now,getEntriesByType:()=>[{responseStart:latency+10,requestStart:10}]},
    setTimeout:timeout,clearTimeout:id => timers.delete(id)};
  vm.runInNewContext(loader,{...env,window:Object.assign(window,env)});
  return {
    audio, requests, tick, error, details, seek, panel,
    show(persisted) { window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted})); },
    visibility(hidden) { document.hidden = hidden; fire(document,'visibilitychange'); },
    tap:() => fire(toggle,'click'),
    label:() => toggle.getAttribute('aria-label'),
    busy:() => toggle.getAttribute('aria-busy') === 'true',
    network(on) { navigator.onLine = on; fire(window,on ? 'online' : 'offline'); },
    metadata() { audio.duration = 276.672; audio.readyState = 1; fire(audio,'loadedmetadata'); },
    playing() { audio.readyState = 4; fire(audio,'playing'); requests.at(-1).resolve(); },
    fail() { audio.error = {code:2}; fire(audio,'error'); }
  };
}

test('first tap calls play synchronously, including when data saving is on', () => {
  for (const saveData of [true,false]) {
    const p = player({saveData});
    assert.equal(p.requests.length,0);
    p.tap();
    assert.deepEqual(p.requests.map(r => r.src),[primary]);
    p.metadata();
    p.playing();
    assert.equal(p.busy(),false);
    assert.equal(p.label(),'Pause True Nature');
  }
});

test('a failed metadata preload goes straight to the other copy in the play gesture', () => {
  const p = player();
  assert.equal(p.audio.src,primary);
  p.fail();
  assert.equal(p.requests.length,0);
  p.tap();
  assert.deepEqual(p.requests.map(r=>r.src),[backup]);
  p.metadata();
  p.playing();
  assert.equal(p.busy(),false);
  assert.equal(p.error.textContent,'');
});

test('a slow primary header retains the original play gesture without a competing download', () => {
  const p = player({loading:true,latency:1300});
  p.tap();
  p.tick(2400);
  p.show(false);
  p.tick(2700);
  assert.equal(p.audio.src,primary);
  p.metadata();
  p.playing();
  p.audio.currentTime=1;
  p.tick(1500);
  assert.equal(p.busy(),false);
  assert.deepEqual(p.requests.map(r=>r.src),[primary]);
});

test('a completely stalled preload switches during the tap, but a suspended preload resumes', () => {
  for (const state of [1,2]) {
    const p = player({loading:true});
    p.audio.networkState=state;
    p.tick(6000);
    p.tap();
    assert.deepEqual(p.requests.map(r=>r.src),[state===2 ? backup : primary]);
    p.metadata();
    p.playing();
    assert.equal(p.busy(),false);
  }
});

test('startup deadline counts time already spent waiting for the audio header', () => {
  const p=player({loading:true});
  p.tick(2000);
  p.tap();
  p.tick(1200);
  assert.deepEqual(p.requests.map(r=>r.src),[primary]);
  p.tick(300);
  assert.deepEqual(p.requests.map(r=>r.src),[primary,backup]);
  p.metadata();
  p.playing();
  assert.equal(p.busy(),false);
});

test('an arriving header protects the decoder while it reads its first packets', () => {
  const p=player({loading:true});
  p.tap();
  p.tick(3350);
  p.metadata();
  p.tick(350);
  p.playing();
  assert.deepEqual(p.requests.map(r=>r.src),[primary]);
  assert.equal(p.busy(),false);
});

test('pausing cancels the original startup deadline without losing a pending request', () => {
  const p = player({loading:true});
  p.tap();
  p.tick(2200);
  p.tap();
  p.tick(650);
  p.tap();
  p.tick(650);
  assert.deepEqual(p.requests.map(r=>r.src),[primary,primary]);
  p.metadata();
  p.playing();
  assert.equal(p.busy(),false);
});

test('one decoder has a bounded startup deadline even when both files time out', () => {
  for (const saveData of [false,true]) {
    const p = player({loading:true,saveData,effectiveType:'3g'});
    p.tap();
    p.tick(15000);
    assert.deepEqual(p.requests.map(r=>r.src),[primary,backup]);
    assert.equal(p.audio.paused,true);
    assert.equal(p.busy(),false);
  }
});

test('early interaction warms one stream without sound and respects data saver', () => {
  for (const saveData of [false,true]) {
    const p=player({saveData});
    fire(p.panel,'touchstart');
    fire(p.panel,'pointerdown');
    assert.equal(p.audio.preload,saveData?'none':'auto');
    assert.equal(p.audio.src,saveData?'':primary);
    assert.equal(p.requests.length,0);
    p.tap();
    assert.deepEqual(p.requests.map(r=>r.src),[primary]);
  }
});

test('native cancellation of a pending play never starts a second stream', async () => {
  const p=player();
  p.tap();
  p.audio.pause();
  p.requests[0].reject('AbortError');
  await Promise.resolve();
  p.tick(30000);
  assert.equal(p.requests.length,1);
  assert.equal(p.label(),'Play True Nature');
  p.tap();
  assert.deepEqual(p.requests.map(r=>r.src),[primary,primary]);
});

test('an accepted play request without any clock movement still has a recovery deadline', () => {
  const p = player();
  p.tap();
  p.metadata();
  p.playing();
  for (let i=0; i<10; i++) {
    fire(p.audio,'playing');
    p.tick(250);
  }
  assert.deepEqual(p.requests.map(r=>r.src),[primary,backup]);
  p.tick(30000);
  assert.equal(p.requests.length,2);
  assert.equal(p.label(),'Play True Nature');
});

test('time updates remove a stale loading indication if the playing event was lost', () => {
  const p = player();
  p.tap();
  p.metadata();
  p.audio.readyState = 3;
  p.audio.currentTime = .1;
  fire(p.audio,'timeupdate');
  assert.equal(p.busy(),false);
  assert.equal(p.label(),'Pause True Nature');
});

test('a frozen page does not lose the original stream to an expired wall clock timeout', () => {
  const p = player();
  p.tap();
  p.metadata();
  p.playing();
  p.visibility(true);
  p.tick(90000);
  assert.equal(p.requests.length,1);
  p.visibility(false);
  p.audio.currentTime = 28.7;
  p.tick(2500);
  assert.equal(p.audio.src,primary);
  p.tick(2500);
  assert.equal(p.audio.src,backup,'detect a silent mid-song freeze after returning');
  p.metadata();
  assert.equal(p.audio.currentTime,28.7);
});

test('a long series of waveform inputs updates the display and coalesces decoder seeks', () => {
  const p = player();
  p.metadata();
  for (let i=1; i<=80; i++) {
    p.seek.value = String(i);
    fire(p.seek,'input');
    assert.equal(+p.seek.value,i);
  }
  assert.equal(p.audio.currentTime,1);
  p.tick(80);
  assert.equal(p.audio.currentTime,80);
  p.seek.value = '113.4';
  fire(p.seek,'input');
  fire(p.seek,'change');
  assert.equal(p.audio.currentTime,113.4,'commit the final value on release, including keyboard use');
  p.tick(200);
  assert.equal(p.audio.currentTime,113.4);
  assert.equal(p.requests.length,0);
});

test('data saving defers the request until an explicit waveform gesture and preserves it on play', () => {
  const p = player({saveData:true});
  assert.equal(p.audio.src,'');
  p.seek.value = '172.1';
  fire(p.seek,'input');
  assert.equal(p.audio.preload,'metadata');
  assert.equal(p.requests.length,0);
  p.metadata();
  p.tap();
  assert.equal(p.audio.currentTime,172.1);
  assert.equal(p.audio.src,primary);
});

test('a stalled decoder with continually arriving bytes cannot keep the player busy forever', () => {
  const p = player();
  p.tap();
  let through = 0;
  p.audio.buffered = {length:1, start:()=>0, end:()=>through};
  for (let i=0; i<120; i++) {
    through += .5;
    p.tick(500);
  }
  assert.deepEqual(p.requests.map(r=>r.src),[primary,backup]);
  assert.equal(p.busy(),false);
  assert.equal(p.label(),'Play True Nature');
});

for (const mode of ['silence','repeated waiting events']) {
  test('a hung first load recovers through ' + mode, () => {
    const p = player();
    p.tap();
    for (let i = 0; i < 12 && p.audio.src !== backup; i++) {
      if (mode !== 'silence') fire(p.audio,'waiting');
      p.tick(250);
    }
    assert.deepEqual(p.requests.map(r=>r.src),[primary,backup],'use the alternative within three seconds on a normal connection');
    p.metadata();
    p.playing();
    assert.equal(p.busy(),false);
    assert.equal(p.audio.paused,false);
  });
}

test('a brief wait followed by normal playback does not trigger a source change', () => {
  const p = player();
  p.tap();
  p.metadata();
  p.playing();
  p.audio.currentTime = 11;
  p.audio.readyState = 2;
  fire(p.audio,'waiting');
  p.tick(250);
  p.playing();
  for (let i = 0; i < 60; i++) {
    p.audio.currentTime += .25;
    fire(p.audio,'timeupdate');
    p.tick(250);
  }
  assert.equal(p.requests.length,1);
  assert.equal(p.busy(),false);
  assert.equal(p.audio.paused,false);
});

test('a slow but growing buffer is retained while waiting for the decoder', () => {
  const p = player();
  p.tap();
  p.metadata();
  let through = 0;
  p.audio.buffered = {length:1, start:() => 0, end:() => through};
  for (let i = 0; i < 12; i++) {
    through += .2;
    fire(p.audio,'progress');
    p.tick(500);
  }
  assert.equal(p.requests.length,1,'do not discard downloaded audio');
  p.playing();
  assert.equal(p.busy(),false);
  assert.equal(p.audio.paused,false);
});

test('if the initial stream and fallback both hang, retry is bounded and the next tap works', () => {
  const p = player();
  p.tap();
  p.tick(60000);
  assert.equal(p.requests.length,2);
  assert.equal(p.requests.at(-1).src,backup);
  assert.equal(p.busy(),false);
  assert.equal(p.label(),'Play True Nature');
  assert.ok(p.error.textContent);
  p.tap();
  assert.equal(p.requests.at(-1).src,primary);
  p.metadata();
  p.playing();
  assert.equal(p.error.textContent,'');
  assert.equal(p.audio.paused,false);
});

test('pause while loading wins over stale playback events and rejection', async () => {
  const p = player();
  p.tap();
  p.tap();
  fire(p.audio,'playing');
  p.requests[0].reject('AbortError');
  await Promise.resolve();
  p.tick(30000);
  assert.equal(p.audio.paused,true);
  assert.equal(p.requests.length,1);
  assert.equal(p.label(),'Play True Nature');
  assert.equal(p.busy(),false);
  assert.equal(p.error.textContent,'');
});

test('an old pause event and play rejection cannot cancel a later tap', async () => {
  const p = player();
  p.tap();
  p.tap();
  p.tap();
  p.metadata();
  p.playing();
  fire(p.audio,'pause');
  p.requests[0].reject('AbortError');
  await Promise.resolve();
  assert.equal(p.requests.length,2);
  assert.equal(p.audio.paused,false);
  assert.equal(p.audio.src,primary);
  assert.equal(p.error.textContent,'');
});

test('a failed media request and its rejected promise share a single recovery', async () => {
  const p = player();
  p.tap();
  p.fail();
  p.requests[0].reject('NotSupportedError');
  await Promise.resolve();
  assert.deepEqual(p.requests.map(r => r.src),[primary,backup]);
  p.metadata();
  p.playing();
  assert.equal(p.audio.paused,false);
  assert.equal(p.error.textContent,'');
});

test('a seek before metadata survives a network failure and keeps the lyric position', () => {
  const p = player();
  p.tap();
  p.seek.value = '64.2';
  fire(p.seek,'input');
  p.metadata();
  assert.equal(p.audio.currentTime,64.2);
  p.playing();
  p.audio.currentTime = 66.5;
  fire(p.audio,'timeupdate');
  p.fail();
  p.metadata();
  assert.equal(p.audio.src,backup);
  assert.equal(p.audio.currentTime,66.5);
  assert.equal(Number(p.seek.value),66.5);
});

test('after both sources fail the next tap resumes the compact stream at the last audible position', () => {
  const p = player();
  p.tap();
  p.metadata();
  p.playing();
  p.audio.currentTime = 23.8;
  p.fail();
  p.metadata();
  p.playing();
  p.audio.currentTime = 31.4;
  fire(p.audio,'timeupdate');
  p.fail();
  assert.equal(p.label(),'Play True Nature');
  assert.ok(p.error.textContent);
  p.tap();
  assert.deepEqual(p.requests.map(r => r.src),[primary,backup,primary]);
  p.metadata();
  p.playing();
  assert.equal(p.audio.currentTime,31.4);
  assert.equal(p.error.textContent,'');
});

test('a browser permission rejection leaves a working play button without automatic retries', async () => {
  const p = player();
  p.tap();
  p.requests[0].reject('NotAllowedError');
  await Promise.resolve();
  p.tick(30000);
  assert.equal(p.label(),'Play True Nature');
  assert.equal(p.requests.length,1);
  p.tap();
  assert.equal(p.requests.length,2);
  assert.equal(p.audio.paused,false);
});

test('reconnection enables one player and never starts music without a tap', () => {
  const p = player({online:false});
  p.network(true);
  assert.equal(p.details.hidden,false);
  assert.equal(p.requests.length,0);
  p.tap();
  p.network(false);
  p.tick(30000);
  assert.equal(p.audio.paused,true);
  p.network(true);
  assert.equal(p.requests.length,1);
  p.tap();
  assert.equal(p.requests.length,2);
  assert.equal(p.audio.paused,false);
});

test('updating an existing release keeps the new player alive even when the tab URL lags', async () => {
  const sw = fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
  const origin = 'https://www.philosophyofintelligence.life';
  const search = '?refresh=' + require('node:crypto').createHash('sha256').update(html).digest('hex').slice(0,12);
  const handlers = {}, serviceWorker = new EventTarget();
  const boot = html.match(/<script data-online-only>([\s\S]*?poi:refresh-check[\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(boot, {
    location:{search,hash:''}, window:{innerWidth:390,navigator:{}}, navigator:{serviceWorker},
    document:{head:{append(){}}, getElementById:()=>({content:{children:[{},{}]}})}
  });
  let navigations=0, messages=0;
  const tab = {
    url:origin+'/'+search, frameType:'top-level',
    async navigate(){ navigations++; },
    postMessage(data,ports){
      messages++;
      serviceWorker.dispatchEvent(Object.assign(new Event('message'),{data,ports}));
    }
  };
  const self = {
    location:{origin},addEventListener:(type,handler)=>{handlers[type]=handler;},
    clients:{claim:async()=>{},matchAll:async()=>[tab]}
  };
  vm.runInNewContext(sw,{
    self,URL,MessageChannel,setTimeout,clearTimeout,
    caches:{keys:async()=>['poi-app-older'], delete:async()=>true}
  });
  let pending;
  handlers.activate({waitUntil(result){pending=result;}});
  await pending;
  assert.equal(messages,1);
  assert.equal(navigations,0);
});

test('an incoming first audio packet before metadata gets a bounded grace period', () => {
  const p=player();
  p.tap();
  p.tick(1500);
  fire(p.audio,'progress');
  p.tick(1000);
  assert.deepEqual(p.requests.map(r=>r.src),[primary]);
  fire(p.audio,'progress');
  p.tick(2000);
  assert.deepEqual(p.requests.map(r=>r.src),[primary,backup]);
});

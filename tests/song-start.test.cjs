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
function player({online = true, saveData = false} = {}) {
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
  const navigator = {onLine:online, connection:{saveData}};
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
  const env = {document, navigator, location:{hash:''}, performance:{now:() => now},
    setTimeout:timeout,clearTimeout:id => timers.delete(id)};
  vm.runInNewContext(loader,{...env,window:Object.assign(window,env)});
  return {
    audio, requests, tick, error, details, seek,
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

test('an early tap or seek starts the landscape even if the animation script arrives late', () => {
  const coast = html.match(/<template id="nature-motion" data-online-only>[\s\S]*?<\/template><script data-online-only>([\s\S]*?)<\/script>/)[1];
  for (const [paused, currentTime, starts] of [[true,0,0], [false,0,1], [false,.4,1], [true,30,1]]) {
    const document = new EventTarget(), requested = [];
    document.id = 'site-song';
    document.querySelector = key => key === 'audio#site-song' ? {id:document.id,paused,currentTime} : null;
    document.getElementById = () => ({content:{firstElementChild:{}},before(node){requested.push(node);}});
    document.importNode = () => ({});
    vm.runInNewContext(coast,{document});
    assert.equal(requested.length,starts);
    fire(document,'play');
    fire(document,'seeking');
    assert.equal(requested.length,1);
  }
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

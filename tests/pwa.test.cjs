'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const helpers = require('../src/pwa-helpers.js');

const root = path.join(__dirname, '..');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(relPath) {
  const buf = fs.readFileSync(path.join(root, relPath));
  assert.ok(buf.subarray(0, 8).equals(PNG_SIGNATURE), `${relPath} must be a valid PNG file`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

test('PWA path exclusion strictly excludes Common Earth and server metadata while keeping PoI routes', () => {
  for (const excluded of [
    '/common-earth',
    '/common-earth/',
    '/common-earth/index.html',
    '/common-earth/app.js?v=123',
    '/common-earth/regions/0-0.bin',
    '/COMMON-EARTH/styles.css',
    'common-earth/index.html',
    '/server.js',
    '/package.json',
    '/package-lock.json',
    '/metadata.json'
  ]) {
    assert.equal(helpers.isExcludedFromPwaPath(excluded), true, `expected ${excluded} to be excluded`);
  }

  for (const included of [
    '/',
    '/index.html',
    '/manifest.webmanifest',
    '/styles.css?v=abc',
    '/src/app.js',
    '/music-video/assets/coast-858.webp',
    '/assets/pwa-512x512.png',
    '/deneuraliser/',
    '/hidden/'
  ]) {
    assert.equal(helpers.isExcludedFromPwaPath(included), false, `expected ${included} to be included`);
  }
});

test('shouldCacheRequest and isNavigationFallbackAllowed enforce same-origin GET and exclude Common Earth', () => {
  const origin = 'https://www.philosophyofintelligence.life';
  assert.equal(helpers.shouldCacheRequest({ method: 'GET', origin, currentOrigin: origin, pathname: '/styles.css' }), true);
  assert.equal(helpers.shouldCacheRequest({ method: 'POST', origin, currentOrigin: origin, pathname: '/styles.css' }), false);
  assert.equal(helpers.shouldCacheRequest({ method: 'GET', origin: 'https://example.org', currentOrigin: origin, pathname: '/embed/123' }), false);
  assert.equal(helpers.shouldCacheRequest({ method: 'GET', origin, currentOrigin: origin, pathname: '/common-earth/index.html' }), false);
  assert.equal(helpers.shouldCacheRequest({ method: 'GET', origin, currentOrigin: origin, pathname: '/dist/Philosophy-of-Intelligence-Offline.html' }), false);

  assert.equal(helpers.isNavigationFallbackAllowed({ mode: 'navigate', origin, currentOrigin: origin, pathname: '/' }), true);
  assert.equal(helpers.isNavigationFallbackAllowed({ mode: 'navigate', origin, currentOrigin: origin, pathname: '/common-earth/' }), false);
  assert.equal(helpers.isNavigationFallbackAllowed({ mode: 'cors', origin, currentOrigin: origin, pathname: '/' }), false);
});

test('platform detection and install button state handle iOS, iPadOS, Android, desktop, and standalone', () => {
  assert.equal(helpers.detectInstallPlatform({ isStandalone: true, userAgent: 'iPhone' }), 'standalone');
  assert.equal(helpers.detectInstallPlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' }), 'ios');
  assert.equal(helpers.detectInstallPlatform({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', maxTouchPoints: 5 }), 'ios');
  assert.equal(helpers.detectInstallPlatform({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)' }), 'android');
  assert.equal(helpers.detectInstallPlatform({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/125.0' }), 'desktop');

  assert.deepEqual(helpers.getInstallButtonState({ isStandalone: true, hasDeferredPrompt: true, platform: 'android' }), {
    visible: false,
    action: 'prompt',
    label: 'Download app',
    platform: 'standalone'
  });
  assert.deepEqual(helpers.getInstallButtonState({ isStandalone: false, hasDeferredPrompt: true, platform: 'desktop' }), {
    visible: true,
    action: 'prompt',
    label: 'Download app',
    platform: 'desktop'
  });
  assert.deepEqual(helpers.getInstallButtonState({ isStandalone: false, hasDeferredPrompt: false, platform: 'ios' }), {
    visible: true,
    action: 'guide',
    label: 'Download app',
    platform: 'ios'
  });
  assert.equal(helpers.shouldShowDownloadButton({ isStandalone: false }), true);
  assert.equal(helpers.shouldShowDownloadButton({ isStandalone: true }), false);
});

test('manifest.webmanifest is valid, excludes Common Earth, and all referenced PNG icons exist with exact dimensions', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  const validation = helpers.validateManifest(manifest);
  assert.equal(validation.valid, true, `Manifest validation errors: ${validation.errors.join('; ')}`);
  assert.equal(manifest.short_name.length <= 12, true);
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');

  for (const icon of manifest.icons) {
    const [w, h] = icon.sizes.split('x').map(Number);
    const actual = readPngDimensions(icon.src);
    assert.equal(actual.width, w, `${icon.src} width should be ${w}`);
    assert.equal(actual.height, h, `${icon.src} height should be ${h}`);
  }

  const appleIcon = readPngDimensions('assets/apple-touch-icon.png');
  assert.equal(appleIcon.width, 180);
  assert.equal(appleIcon.height, 180);

  // Verify validator rejects invalid manifests
  const bad = helpers.validateManifest({ ...manifest, short_name: 'Way Too Long App Name', icons: [{ src: 'x.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.some(e => /12 characters/.test(e)));
  assert.ok(bad.errors.some(e => /combine/.test(e)));
});

test('sw.js passes syntax check, precaches only existing PoI assets, and bypasses standalone games', () => {
  const swPath = path.join(root, 'sw.js');
  const check = spawnSync(process.execPath, ['--check', swPath], { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);

  const swSource = fs.readFileSync(swPath, 'utf8');
  const listeners = new Map();
  const selfObj = {
    location: { origin: 'https://www.philosophyofintelligence.life' },
    addEventListener(type, fn) { listeners.set(type, fn); },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() }
  };
  const precached = [];
  const cachesObj = {
    open: async () => ({
      match: async () => new Response('ok'),
      put: async url => { precached.push(url); }
    }),
    keys: async () => [],
    delete: async () => true,
    match: async () => new Response('ok')
  };
  vm.runInNewContext(swSource, {
    self: selfObj,
    caches: cachesObj,
    URL,
    fetch: async () => new Response('ok')
  });

  // Trigger install and verify precache list
  let installPromise;
  listeners.get('install')({ waitUntil(p) { installPromise = p; } });
  return installPromise.then(() => {
    assert.ok(precached.length >= 20, 'SW should precache core Philosophy of Intelligence assets');
    for (const url of precached) {
      assert.equal(/common-earth/i.test(url), false, `SW must never precache ${url}`);
      if (url === '/') continue;
      const diskPath = path.join(root, url.split('?')[0].replace(/^\//, ''));
      assert.equal(fs.existsSync(diskPath), true, `Precached asset missing on disk: ${url}`);
    }

    assert.equal(precached.length, new Set(precached).size, 'install each file once');
    assert.ok(precached.includes('/') && !precached.includes('/index.html'));
    assert.ok(precached.some(url => url.includes('/coast-2904.webp?v=')));
    assert.ok(!precached.some(url => url.includes('.avif')), 'install only the compatible offline print');
    assert.ok(!precached.some(url => /\.png$/.test(url)), 'platform icons are downloaded on demand');
    const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
      .replace(/<template\b[^>]*\bdata-packed\b[^>]*>[\s\S]*?<\/template>/g, '');
    for (const bundle of ['entry-base.css', 'entry-practice.css', 'entry-core.js', 'training.js', 'app.js']) {
      const file = precached.find(url => url.startsWith('/src/' + bundle + '?v='));
      assert.ok(file && page.includes(file.slice(1)), 'installed online bundle ' + bundle);
    }
    for (const [, asset] of page.matchAll(/(?:src|href)="((?:src\/)?[^"?]+?\.(?:css|js)\?v=[a-f0-9]{12})"/g)) {
      assert.ok(precached.includes('/'+asset), 'The offline copy must share the page URL for '+asset);
    }

    // Verify fetch handler bypasses standalone games and cross-origin URLs
    const fetchHandler = listeners.get('fetch');
    for (const bypassUrl of [
      'https://www.philosophyofintelligence.life/music-video/assets/coast-economy.avif?v=abc',
      'https://www.philosophyofintelligence.life/music-video/assets/coast-hd.avif?v=abc',
      'https://www.philosophyofintelligence.life/common-earth',
      'https://www.philosophyofintelligence.life/common-earth/',
      'https://www.philosophyofintelligence.life/common-earth/index.html',
      'https://www.philosophyofintelligence.life/common-earth/app.js',
      'https://www.philosophyofintelligence.life/cognivision',
      'https://www.philosophyofintelligence.life/cognivision/',
      'https://www.philosophyofintelligence.life/cognivision/engine.mjs?v=cv1',
      'https://www.philosophyofintelligence.life/numbervision',
      'https://www.philosophyofintelligence.life/numbervision/',
      'https://www.philosophyofintelligence.life/numbervision/game.mjs?v=nv1',
      'https://www.philosophyofintelligence.life/music-video/assets/song.mp3',
      'https://www.philosophyofintelligence.life/music-video/assets/stream.mp3',
      'https://www.philosophyofintelligence.life/games/',
      'https://www.philosophyofintelligence.life/appointments/',
      'https://www.philosophyofintelligence.life/another-site/',
      'https://www.philosophyofintelligence.life/music-video/other.js',
      'https://example.org/player'
    ]) {
      let responded = false;
      fetchHandler({
        request: { method: 'GET', url: bypassUrl, mode: 'navigate' },
        respondWith() { responded = true; }
      });
      assert.equal(responded, false, `SW must NOT intercept ${bypassUrl}`);
    }

    // Verify fetch handler DOES intercept PoI assets
    let poiResponded = false;
    fetchHandler({
      request: { method: 'GET', url: 'https://www.philosophyofintelligence.life/src/entry-base.css?v=123', mode: 'no-cors' },
      respondWith() { poiResponded = true; }, waitUntil() {}
    });
    assert.equal(poiResponded, true, 'SW should handle PoI asset requests');
  });
});

test('homepage has no download prompt and keeps offline and standalone behaviour', async () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /<link\b[^>]*rel="manifest"[^>]*href="manifest\.webmanifest"/i);
  assert.match(html, /<link\b[^>]*rel="apple-touch-icon"[^>]*href="assets\/apple-touch-icon\.png"/i);
  assert.doesNotMatch(html, /download-app-button|pwa-install-dialog|Download app/i);
  assert.doesNotMatch(html, /portal--world|portal-connections|portal-bridge|unity-ink-ring/);
  assert.match(html, /music-video\/player\.js/);
  assert.doesNotMatch(html, /portal--machine|portal--maker/);
  const bootstrap = html.match(/<script id="pwa-bootstrap"[^>]*>([\s\S]*?)<\/script>/)[1];

  function createElement(id) {
    const el = new EventTarget();
    el.id = id;
    el.hidden = false;
    el.open = false;
    el.textContent = '';
    el.children = [];
    el.removed = false;
    el.remove = () => { el.removed = true; };
    el.appendChild = child => el.children.push(child);
    el.setAttribute = (k, v) => { if (k === 'open') el.open = true; };
    el.removeAttribute = k => { if (k === 'open') el.open = false; };
    el.showModal = () => { el.open = true; };
    el.close = () => { el.open = false; };
    return el;
  }

  function runBootstrap({ standalone = false, online = true, referrer = '', userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' } = {}) {
    const elements = new Map([
      ['offline-indicator', createElement('offline-indicator')],
    ]);
    elements.get('offline-indicator').hidden = true;

    const bodyClasses = new Set();
    const rootClasses = new Set();
    const win = new EventTarget();
    let swRegistered = null;
    let onlineState = online;
    const nav = {
      userAgent,
      maxTouchPoints: 5,
      standalone: false,
      get onLine() { return onlineState; },
      serviceWorker: {
        register: (script, opts) => {
          swRegistered = { script, opts };
          return Promise.resolve();
        }
      }
    };
    win.navigator = nav;
    win.matchMedia = query => ({
      matches: standalone && query === '(display-mode: standalone)',
      addEventListener() {}
    });

    vm.runInNewContext(bootstrap, {
      window: win,
      navigator: nav,
      location: { protocol: 'https:', hostname: 'www.philosophyofintelligence.life' },
      document: {
        referrer,
        getElementById: id => elements.get(id) || null,
        createElement: tag => ({ tag, textContent: '' }),
        documentElement: {
          classList: {
            toggle(name, force) { force ? rootClasses.add(name) : rootClasses.delete(name); },
            add(name) { rootClasses.add(name); }
          }
        },
        body: {
          classList: {
            toggle(name, force) { force ? bodyClasses.add(name) : bodyClasses.delete(name); },
            add(name) { bodyClasses.add(name); }
          }
        }
      }
    });

    return {
      elements,
      bodyClasses,
      rootClasses,
      win,
      setOnline(v) { onlineState = v; },
      get swRegistered() { return swRegistered; }
    };
  }

  // Online browser mode
  const ctx = runBootstrap({ standalone: false, online: true });
  ctx.win.dispatchEvent(new Event('load'));
  assert.equal(ctx.swRegistered.script, './sw.js');
  assert.equal(ctx.swRegistered.opts.scope, './');
  assert.equal(ctx.swRegistered.opts.updateViaCache, 'none');
  const android = runBootstrap({referrer:'android-app://com.example.reader/'});
  assert.equal(android.bodyClasses.has('pwa-standalone'), false);

  // An offline event updates the badge and the root class used by embedded components.
  ctx.setOnline(false);
  ctx.win.dispatchEvent(new Event('offline'));
  assert.equal(ctx.elements.get('offline-indicator').hidden, false);
  assert.equal(ctx.bodyClasses.has('pwa-offline'), true);

  ctx.setOnline(true);
  ctx.win.dispatchEvent(new Event('online'));
  assert.equal(ctx.elements.get('offline-indicator').hidden, true);
  assert.equal(ctx.bodyClasses.has('pwa-offline'), false);

  assert.equal(ctx.bodyClasses.has('pwa-standalone'), false, 'Browser tab must not be marked standalone after install');

  ctx.win.dispatchEvent(new Event('appinstalled'));

  // Standalone mode signals embedded components.
  const standaloneCtx = runBootstrap({ standalone: true, online: true });
  assert.equal(standaloneCtx.bodyClasses.has('pwa-standalone'), true);
  assert.equal(standaloneCtx.rootClasses.has('pwa-standalone'), true);
});


test('hashed practice assets use the requested version with an offline fallback to the installed copy',async()=>{
  const origin='https://www.philosophyofintelligence.life', handlers=new Map(), saved=new Map();
  let online=true,fetches=0;
  const cache={
    match:async req=>saved.get(typeof req==='string'?req:req.url),
    put:async (req,copy)=>saved.set(req.url,copy)
  };
  const self={location:{origin},addEventListener(type,listener){handlers.set(type,listener)}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{
    self,URL,caches:{open:async()=>cache},fetch:async req=>{
      fetches++;
      if(!online)throw Error('offline');
      return {ok:true,type:'basic',text:'fresh',clone:()=>({text:'fresh'})};
    }
  });
  async function get(version){
    let pending;
    handlers.get('fetch')({request:{url:origin+'/src/entry-base.css?v='+version,method:'GET',mode:'no-cors'},respondWith(p){pending=p},waitUntil(){}});
    return (await pending).text;
  }
  saved.set('/src/entry-base.css',{text:'installed'});
  assert.equal(await get('a'),'fresh');
  online=false;
  assert.equal(await get('a'),'fresh');
  assert.equal(fetches,1);
  assert.equal(await get('b'),'installed');
  assert.equal(fetches,2);
});

test('network responses reach practice before the offline write completes',async t=>{
  const handlers = new Map(), origin='https://www.philosophyofintelligence.life';
  const self={location:{origin},addEventListener(type,listener){handlers.set(type,listener)}};
  let release, pending, saved;
  const flushing = new Promise(resolve=>{release=resolve});
  t.after(release);
  const cache={match: async()=>undefined,put:()=>flushing};
  const file={ok:true,type:'basic',clone:()=>({})};
  vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{
    self, URL, caches:{open:async()=>cache}, fetch:async()=>file
  });
  handlers.get('fetch')({
    request:{url:origin+'/src/training.js?v=changed',method:'GET',mode:'no-cors'},
    respondWith(result){pending=result}, waitUntil(result){saved=result}
  });
  const first=await Promise.race([pending,new Promise(resolve=>setImmediate(()=>resolve('blocked')))]);
  assert.equal(first,file);
  assert.ok(saved);
  release();
  await saved;
});

test('a stored release handles homepage aliases and deep links without waiting for an update or another HTML download', async t => {
  const origin = 'https://www.philosophyofintelligence.life';
  const listeners = new Map();
  const page = {html: 'installed'};
  const cache = {match: async key => key === '/' ? page : undefined};
  let updates = 0, fetches = 0, release;
  const check = new Promise(resolve => {release = resolve});
  t.after(release);
  const self = {
    location: {origin},
    registration: {update() { updates++; return check; }},
    addEventListener(type, handler) {listeners.set(type, handler)}
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), {
    self, URL, caches: {open: async () => cache}, fetch: async () => {fetches++; throw Error('offline')}
  });

  const pending = [];
  function get(path, options = {}) {
    let answer;
    listeners.get('fetch')({
      request: {url: origin + path, mode: 'navigate', method: 'GET', ...options},
      respondWith(p) {answer = p}, waitUntil(p) {pending.push(p)}
    });
    return answer;
  }
  for (const path of ['/', '/index.html#practice/advanced/wave/sphere', '/#practice/beginner']) {
    assert.equal(await Promise.race([get(path), new Promise(resolve => setImmediate(() => resolve('blocked')))]), page);
  }
  const version = require('node:crypto').createHash('sha256')
    .update(fs.readFileSync(path.join(root, 'index.html'))).digest('hex').slice(0,12);
  assert.equal(await get('/', {cache:'no-cache'}), page);
  assert.equal(await get('/?refresh=' + version), page);
  assert.equal(updates, 1, 'update checks should be shared across rapid revisits');
  assert.equal(fetches, 0);
  for (const path of ['/private', '/music-video/assets/stream.mp3', '/music-video/other.js?v=1',
                      '/src/other.js', '/games/test.js', '/src/app.js?user=test']) {
    assert.equal(get(path, {mode:'cors'}), undefined, 'ignore unlisted request ' + path);
  }
  assert.equal(get('/src/app.js', {mode:'cors', headers:new Headers({Range:'bytes=0-64'})}), undefined);
  assert.equal(get('/', {method:'POST'}), undefined);
  release();
  await Promise.all(pending);
});

test('a stale edge cannot pin the old player and only the explicit update tab returns to the homepage', async () => {
  const origin = 'https://www.philosophyofintelligence.life';
  const {webcrypto, createHash} = require('node:crypto');
  const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
  const version = createHash('sha256').update(html).digest('hex').slice(0,12);
  const handlers = new Map(), cache = new Map(), navigated = [], deleted = [];
  const refresh = '/?refresh=' + version;
  let ready = false, playerReady = false, offline = false, activation = 0;
  let network = 'new network page';
  const player = fs.readFileSync(path.join(root, 'music-video/player.js'));
  const print = fs.readFileSync(path.join(root, 'music-video/assets/coast-2904.webp'));
  const self = {
    crypto:webcrypto, location:{origin},
    addEventListener(type,handler) {handlers.set(type,handler)},
    async skipWaiting() {activation++},
    clients:{
      async claim() {},
      async matchAll() {
        return ['/', '/#practice/beginner', refresh, refresh+'#practice/advanced', '/games/'].map(route => ({
          url:origin+route, frameType:'top-level',
          async navigate(to){navigated.push([route,to])}
        }));
      }
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{
    self, URL, caches:{
      keys: async()=>['poi-app-old','other-game'],
      open: async name => name === 'poi-app-old' ? {match:async()=>undefined} : {
        match:async key=>cache.get(key)?.clone(), put:async(key,response)=>cache.set(key,response)
      },
      delete:async key=>deleted.push(key)
    },
    fetch:async input=>{
      if(offline)throw Error('offline');
      if(typeof input!=='string') return new Response(network);
      if(input.startsWith('/music-video/player.js?')) {
        return new Response(playerReady && input.includes('&release='+version) ? player : 'wrong player');
      }
      if(input.startsWith('/music-video/assets/coast-2904.webp?')) return new Response(print);
      return new Response(ready && input==='/?v='+version ? html : 'old page');
    }
  });
  function run(name) {
    let done;
    handlers.get(name)({waitUntil(promise){done=promise}});
    return done;
  }
  await assert.rejects(run('install'), /Incomplete practice download/);
  assert.equal(cache.has('/'), false);
  assert.equal(activation,0);
  ready = true;
  await assert.rejects(run('install'), /Incomplete practice download for \/music-video\/player/);
  assert.equal(activation,0);
  playerReady = true;
  await run('install');
  await run('activate');
  assert.equal(activation,1);
  assert.deepEqual(deleted,['poi-app-old']);
  assert.deepEqual(navigated,[[refresh,origin+'/']]);
  async function read(route, mode='default') {
    let pending;
    handlers.get('fetch')({
      request:{method:'GET',mode:'navigate',url:origin+route,cache:mode},
      respondWith(p){pending=p},waitUntil(){}
    });
    return (await pending).text();
  }
  assert.equal(await read('/'),html);
  assert.equal(await read('/?v=1a1bd7ad'),'new network page');
  assert.equal(await read('/','reload'),'new network page');
  network='<audio id="site-song" data-src="assets/true-nature.mp3"></audio>';
  assert.equal(await read('/','reload'),html);
  assert.equal(await read(refresh),html);
  offline=true;
  assert.equal(await read('/index.html','reload'),html);
  assert.equal(await read(refresh),html);
});

test('install reuses unchanged versioned files, limits concurrent transfers and does not activate a partial release', async () => {
  const listeners = new Map(), installed = new Map(), fetched = [];
  const previous = {match: async file => file.includes('/src/lessons/') ? {ok:true, reused:true} : undefined};
  const current = {put: async (file, response) => installed.set(file, response)};
  const self = {
    addEventListener(type, handler) {listeners.set(type, handler)},
    skipWaiting: async () => {activated++}
  };
  let active = 0, peak = 0, activated = 0, fail = false;
  vm.runInNewContext(fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), {
    self, URL,
    caches: {
      keys: async () => ['poi-app-older', 'other-site'],
      open: async key => key === 'poi-app-older' ? previous : current
    },
    fetch: async (url, options) => {
      fetched.push(url);
      assert.equal(options.priority, 'low');
      if (url === '/') assert.equal(options.cache, 'no-cache');
      if (url.includes('?v=')) assert.equal(options.cache, 'force-cache');
      peak = Math.max(++active, peak);
      await new Promise(resolve => setImmediate(resolve));
      active--;
      return {ok: !(fail && url === '/')};
    }
  });
  const install = () => {
    let pending;
    listeners.get('install')({waitUntil(p) {pending = p}});
    return pending;
  };
  await install();
  assert.equal(activated, 1);
  assert.ok(peak > 1 && peak <= 4);
  assert.equal([...installed.values()].filter(res => res.reused).length, 9);
  assert.ok(!fetched.some(file => file.includes('/src/lessons/')));
  assert.equal(fetched.filter(file => file === '/').length, 1);
  fail = true;
  await assert.rejects(install(), /Incomplete practice download/);
  assert.equal(activated, 1);
});

test('retired players recover ranged audio, posters and scripts without intercepting unrelated traffic', async () => {
  const origin = 'https://www.philosophyofintelligence.life';
  const handlers = new Map(), mapped = [];
  const active = '/music-video/assets/film/aaaaaaaaaaaa/';
  const self = {
    location:{origin},
    addEventListener(type, handler) {handlers.set(type,handler)},
  };
  vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{
    self, URL, Request, fetch:async request=>{
      assert.equal(new URL(request.url).origin,origin);
      assert.equal(request.redirect,'error');
      mapped.push(request);
      if(request.headers.get('Range') === 'bytes=1-2') {
        return new Response('23',{status:206,headers:{'Content-Range':'bytes 1-2/5'}});
      }
      if(request.headers.has('Range')) return new Response(null,{status:416});
      return new Response('12345');
    }
  });
  function get(file,options={}) {
    let reply;
    handlers.get('fetch')({
      request:new Request(new URL(file,origin),options),
      respondWith(p){reply=p}
    });
    return reply;
  }
  for(const suffix of ['', '-stream', '-lite']) {
    const path='/assets/true-nature'+suffix+'.mp3';
    const response=await get(path+'?retry=1',{cache:'no-store',headers:{Range:'bytes=1-2'}});
    assert.equal(response.status,206);
    assert.equal(response.headers.get('Content-Range'),'bytes 1-2/5');
    assert.equal(await response.text(),'23');
    assert.equal(mapped.at(-1).url,origin+'/music-video/assets/true-nature.mp3');
    assert.equal(mapped.at(-1).cache,'no-store');
    assert.equal((await get(path,{headers:{Range:'bytes=8-'}})).status,416);
  }
  for (const file of ['/music-video/assets/true-nature-lite.mp3','/music-video/assets/true-nature-stream.mp3']) {
    const reply=await get(file,{headers:{Range:'bytes=1-2'}});
    assert.equal(reply.status,206);
    assert.equal(mapped.at(-1).url,origin+'/music-video/assets/true-nature.mp3');
  }
  for(const file of ['/assets/coast-1819.webp','/assets/coast-858.webp','/music-video/assets/coast-858.webp',
    '/music-video/assets/coast-2904-light.webp','/music-video/assets/coast-preview.webp',
    '/music-video/assets/coast-hd.avif','/music-video/assets/coast-economy.avif']) {
    await get(file);
    assert.match(mapped.at(-1).url,/\/music-video\/assets\/coast-2904\.webp\?v=[a-f0-9]{12}$/);
  }
  for(const file of ['/src/true-nature.js','/music-video/src/true-nature.js']) {
    await get(file+'?v=old');
    assert.match(mapped.at(-1).url,/\/music-video\/player\.js\?v=[a-f0-9]{12}$/);
  }
  for(const prefix of ['/assets/film/', '/assets/film/7abed4cc6a4d/', '/music-video/assets/film/7abed4cc6a4d/']) {
    assert.equal(get(prefix+'adaptive.m3u8'),undefined);
    assert.equal(get(prefix+'wide/46.m4s'),undefined);
  }
  for(const file of ['https://example.org/assets/true-nature.mp3', '/music-video/assets/true-nature.mp3',
    '/games/assets/true-nature.mp3','/assets/true-nature-missing.mp3','/assets/film/wide/47.m4s',
    active+'wide/01.m4s','/music-video/assets/film/000000000000/small/index.m3u8']) {
    assert.equal(get(file),undefined,file);
  }
  assert.equal(get('/assets/true-nature.mp3',{method:'POST'}),undefined);
});

test('a stale or unavailable WebP never replaces the current inline artwork', async () => {
  const {webcrypto,createHash}=require('node:crypto');
  const origin='https://www.philosophyofintelligence.life';
  const file='/music-video/assets/coast-2904.webp';
  const print=fs.readFileSync(path.join(root,file));
  const key=file+'?v='+createHash('sha256').update(print).digest('hex').slice(0,12);
  const handlers=new Map(), stored=new Map();
  let image=new Response('old print');
  const cache={
    put:async (file,response)=>stored.set(file,response),
    match:async file=>stored.get(file)?.clone()
  };
  const context=vm.createContext({
    self:{location:{origin},crypto:webcrypto,addEventListener:(event,fn)=>handlers.set(event,fn)},
    caches:{open:async()=>cache,match:async()=>new Response('obsolete print')},
    Response, URL, fetch:async()=>image.clone(), cache, key
  });
  vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),context);
  const missing=await vm.runInContext('cachePracticeFiles(cache, null, [key])',context);
  assert.deepEqual([...missing],[key]);
  assert.equal(stored.has(key),false);
  stored.set('/__poi-practice-repair',Response.json({names:['poi-app-retired'],missing:[key]}));
  async function read() {
    let reply, write;
    handlers.get('fetch')({request:new Request(origin+key),respondWith(p){reply=p},waitUntil(p){write=p}});
    await write;
    return reply;
  }
  assert.equal((await read()).type,'error');
  image=new Response(null,{status:503});
  assert.equal((await read()).status,503);
  image=new Response(print);
  assert.deepEqual(Buffer.from(await (await read()).arrayBuffer()),print);
});

test('one unavailable lesson cannot trap a phone on a retired player and is repaired on a later visit', async () => {
  const origin='https://www.philosophyofintelligence.life';
  const handlers=new Map(), saved=new Map(), removed=[];
  let activate=0, claimed=0, missing=true;
  const previous='poi-app-retired';
  const current={
    put:async (file,response)=>saved.set(file,response),
    match:async file=>saved.get(typeof file==='string'?file:file.url)?.clone(),
    delete:async file=>saved.delete(file)
  };
  const caches={
    open:async name=>name===previous?{match:async()=>undefined}:current,
    keys:async()=>[previous,'unrelated-app'],
    delete:async name=>removed.push(name),
    match:async (request,options)=>{
      assert.equal(options.cacheName,previous);
      return new Response('old lesson');
    }
  };
  const self={
    location:{origin}, addEventListener(type, handler){handlers.set(type,handler)},
    async skipWaiting(){activate++},
    clients:{async claim(){claimed++},async matchAll(){return []}}
  };
  vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{
    self,URL,Response,caches,AbortSignal,fetch:async file=>{
      const path=typeof file==='string'?file:file.url;
      if(missing && path.includes('/src/lessons/body.js'))return new Response('',{status:404});
      return new Response(path==='/'?'new page':'new asset');
    }
  });
  async function run(type, request) {
    let reply;
    const pending=[];
    handlers.get(type)({request,waitUntil(p){pending.push(p)},respondWith(p){reply=p}});
    await Promise.all(pending);
    return reply;
  }
  await run('install');
  await run('activate');
  assert.equal(activate,1);
  assert.equal(claimed,1);
  assert.deepEqual(removed,[]);
  const lesson=new Request(origin+'/src/lessons/body.js?v=old');
  assert.equal(await (await run('fetch',lesson)).text(),'old lesson');
  missing=false;
  const response=await run('fetch',{url:origin+'/',mode:'navigate',method:'GET'});
  assert.equal(await response.text(),'new page');
  assert.ok([...saved.keys()].some(key=>key.startsWith('/src/lessons/body.js?')));
  assert.deepEqual(removed,[previous]);
});

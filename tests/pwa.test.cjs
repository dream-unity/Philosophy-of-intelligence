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
    '/assets/coast-858.webp',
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
  assert.equal(helpers.shouldCacheRequest({ method: 'GET', origin: 'https://suno.com', currentOrigin: origin, pathname: '/embed/123' }), false);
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
  assert.equal(helpers.shouldShowMusicPlayer({ isStandalone: false, isOnline: true }), true);
  assert.equal(helpers.shouldShowMusicPlayer({ isStandalone: true, isOnline: true }), false);
  assert.equal(helpers.shouldShowMusicPlayer({ isStandalone: true, isOnline: false }), false);
  assert.equal(helpers.shouldShowMusicPlayer({ isStandalone: false, isOnline: false }), false);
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
    assert.ok(!precached.some(url => /\.png$/.test(url)), 'platform icons are downloaded on demand');
    const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
      .replace(/<template\b[^>]*\bdata-packed\b[^>]*>[\s\S]*?<\/template>/g, '');
    for (const bundle of ['entry-base.css', 'entry-practice.css', 'entry-core.js', 'training.js', 'app.js']) {
      const file = precached.find(url => url.startsWith('/src/' + bundle + '?v='));
      assert.ok(file && page.includes(file.slice(1)), 'installed online bundle ' + bundle);
    }
    for (const [, asset] of page.matchAll(/(?:src|href)="((?:src\/)?[^"?]+?\.(?:css|js)\?v=[a-f0-9]{12})"/g)) {
      if (!asset.startsWith('src/true-nature.js')) {
        assert.ok(precached.includes('/'+asset), 'The offline copy must share the page URL for '+asset);
      }
    }

    // Verify fetch handler bypasses standalone games and cross-origin URLs
    const fetchHandler = listeners.get('fetch');
    for (const bypassUrl of [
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
      'https://www.philosophyofintelligence.life/assets/true-nature.mp3',
      'https://www.philosophyofintelligence.life/assets/true-nature-stream.mp3',
      'https://www.philosophyofintelligence.life/games/',
      'https://www.philosophyofintelligence.life/appointments/',
      'https://www.philosophyofintelligence.life/another-site/',
      'https://www.philosophyofintelligence.life/src/true-nature.js',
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
  assert.match(html, /coast-858/);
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
      ['site-music-panel', createElement('site-music-panel')],
      ['site-song', createElement('site-song')]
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
  assert.equal(ctx.elements.get('site-music-panel').hidden, false);
  const android = runBootstrap({referrer:'android-app://com.example.reader/'});
  assert.equal(android.elements.get('site-music-panel').hidden, false);
  assert.equal(android.elements.get('site-song').removed, false);

  // Issue 2: Offline hides music panel & toggles offline indicator; returning online restores music panel
  ctx.setOnline(false);
  ctx.win.dispatchEvent(new Event('offline'));
  assert.equal(ctx.elements.get('offline-indicator').hidden, false);
  assert.equal(ctx.elements.get('site-music-panel').hidden, true);
  assert.equal(ctx.bodyClasses.has('pwa-offline'), true);

  ctx.setOnline(true);
  ctx.win.dispatchEvent(new Event('online'));
  assert.equal(ctx.elements.get('offline-indicator').hidden, true);
  assert.equal(ctx.elements.get('site-music-panel').hidden, false);
  assert.equal(ctx.bodyClasses.has('pwa-offline'), false);

  assert.equal(ctx.bodyClasses.has('pwa-standalone'), false, 'Browser tab must not be marked standalone after install');

  ctx.win.dispatchEvent(new Event('appinstalled'));
  assert.equal(ctx.elements.get('site-music-panel').hidden, false, 'Browser music player stays visible in browser tab');

  // Standalone mode keeps music hidden.
  const standaloneCtx = runBootstrap({ standalone: true, online: true });
  assert.equal(standaloneCtx.bodyClasses.has('pwa-standalone'), true);
  assert.equal(standaloneCtx.elements.get('site-music-panel').hidden, true);
  assert.equal(standaloneCtx.elements.get('site-song').removed, true);

  // Verify site-song-loader never mounts the song in standalone mode or offline mode
  const songLoader = html.match(/<script id="site-song-loader">([\s\S]*?)<\/script>/)[1];
  for (const scenario of [
    { name: 'standalone online', standalone: true, onLine: true },
    { name: 'browser offline', standalone: false, onLine: false }
  ]) {
    let mounted = false;
    const detailsEl = { hidden: false };
    const panel = new EventTarget();
    panel.removeAttribute = () => {};
    panel.closest = () => detailsEl;
    const slot = {
      isConnected: true,
      parentElement: panel,
      content: { querySelector: () => ({}) },
      replaceWith() { mounted = true; }
    };
    const loaderWin = new EventTarget();
    loaderWin.matchMedia = q => ({ matches: scenario.standalone && q === '(display-mode: standalone)' });
    vm.runInNewContext(songLoader, {
      document: { referrer: '', getElementById: () => slot },
      window: loaderWin,
      navigator: { onLine: scenario.onLine, standalone: false }
    });
    assert.equal(mounted, false, `site-song-loader must not mount song when ${scenario.name}`);
    assert.equal(detailsEl.hidden, true, `site-music-panel must be hidden when ${scenario.name}`);
  }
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
  assert.equal(updates, 1, 'update checks should be shared across rapid revisits');
  assert.equal(fetches, 0);
  for (const path of ['/private', '/assets/true-nature-stream.mp3', '/src/true-nature.js?v=1',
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
  let ready = false, offline = false, activation = 0;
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
      if(typeof input!=='string') return new Response('new network page');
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

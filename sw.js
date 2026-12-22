'use strict';

const CACHE_NAME = 'poi-app-v12-60c1a6fae025';
const RELEASE = CACHE_NAME.slice(-12);
if (typeof importScripts === 'function') importScripts('/music-video/continuity.js?v=' + RELEASE);

// Explicit allowlist of Philosophy of Intelligence application assets ONLY.
// /common-earth is strictly excluded from caching and service worker control.
const PRECACHE_URLS = [
  '/',
  '/music-video/player.js?v=af1358e244ec',
  '/src/entry-base.css?v=b2cbd400779b',
  '/src/entry-practice.css?v=6db8c775ee8a',
  '/src/entry-core.js?v=ef979cc075a8',
  '/src/training.js?v=4d996660f929',
  '/src/app.js?v=6242a8c23792',
  '/music-video/assets/coast-preview.webp?v=65223a96927b',
  '/music-video/assets/coast-2904-light.webp?v=09e322f56b18',
  '/music-video/assets/parchment-texture.svg',
  '/icon.svg?v=69d49b562939',
  '/manifest.webmanifest',
  '/src/relational-models.js?v=373a4f71f8b6',
  '/src/model-view.js?v=ccdb16ecc73f',
  '/src/lessons/body.js?v=a3a8c82f5ed4',
  '/src/lessons/frequency.js?v=e62f530e6488',
  '/src/lessons/heart.js?v=bb0437d83226',
  '/src/lessons/transmutation.js?v=a501996e377b',
  '/src/lessons/stream.js?v=a784c9e477e8',
  '/src/lessons/encode.js?v=2bc379241af1',
  '/src/lessons/connect.js?v=973e4c9ef802',
  '/src/lessons/combined.js?v=9159356654c9',
  '/src/lessons/open.js?v=8c83846baabb',
  '/assets/wave-chair-basic.svg?v=4069a86a5a03',
  '/assets/wave-chair-a.svg?v=ef3e9bc3ca0a',
  '/assets/wave-chair-b.svg?v=b346fc87bf99',
  '/assets/wave-chair-c.svg?v=27c635dd821b',
  '/assets/wave-chair-d.svg?v=cfefe567d04c'
];

const installed = new Map(PRECACHE_URLS.map(file => [file.split('?')[0], file]));
const PLAYER = installed.get('/music-video/player.js');

// A previously installed home can still be open after the media moved.
// Support only its known requests. Forward the stream directly, including
// byte ranges. Redirects would fail in the first player's MSE fetches.
function legacyMedia(request, url) {
  const path = url.pathname;
  let target;
  if (/^\/assets\/true-nature(?:-stream|-lite)?\.mp3$/.test(path)) {
    target = '/music-video' + path;
  } else if (/^\/(?:music-video\/)?assets\/coast-(?:1819|858)\.webp$/.test(path)) {
    target = installed.get('/music-video/assets/coast-2904-light.webp');
  } else if (path === '/assets/parchment-texture.svg') {
    target = '/music-video/assets/parchment-texture.svg';
  } else if (path === '/src/true-nature.js' || path === '/music-video/src/true-nature.js') {
    target = '/music-video/legacy.js?v=' + RELEASE;
  } else {
    // These two early 24 fps players share the current 47 time boundaries.
    // The newer retired cuts are handled by the imported continuity worker.
    const film = /^\/(?:music-video\/)?assets\/film\/(?:7abed4cc6a4d\/)?(adaptive\.m3u8|(?:small|wide)\/(?:index\.m3u8|(?:start|init)\.mp4|(?:[0-3]\d|4[0-6])\.m4s))$/.exec(path);
    if (!film || !self.trueNatureFilmRoot) return;
    target = self.trueNatureFilmRoot + film[1];
  }
  // Explicit same-origin mode retains Range on native media requests that
  // originated as no-cors. The server owns 206/416 and Content-Range.
  const mapped = new Request(new URL(target, self.location.origin), {
    mode:'same-origin', credentials:request.credentials, cache:request.cache,
    headers:request.headers, redirect:'error', signal:request.signal
  });
  if (target.endsWith('.m4s') && !request.destination) {
    mapped.headers.delete('Range');
    mapped.headers.delete('If-Range');
    return self.trueNatureWithHeader(mapped, new URL(mapped.url));
  }
  return fetch(mapped);
}

// The worker and HTML can reach a CDN edge at different times. A stale
// response here would otherwise pin the old player under the new cache key.
async function matchesRelease(response, expected = RELEASE) {
  if (!response.ok || response.redirected || response.status === 206) return false;
  if (!self.crypto?.subtle) return true;
  const bytes = await response.clone().arrayBuffer();
  const digest = new Uint8Array(await self.crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest.slice(0, 6), byte => byte.toString(16).padStart(2, '0')).join('') === expected;
}

async function downloadHome() {
  const page = await fetch('/', {cache: 'no-cache', priority: 'low'});
  if (await matchesRelease(page)) return page;
  if (page.ok && !page.redirected && page.status !== 206) {
    const fresh = await fetch('/?v=' + RELEASE, {cache: 'reload', priority: 'low'});
    if (await matchesRelease(fresh)) return fresh;
  }
  throw new Error('Incomplete practice download for /');
}

function isExcludedPath(pathname) {
  return (
    /^\/(?:common-earth|zelda-and-the-princess-zombie|friend-or-foe|cognivision|numbervision|xyintelligence|emergent-?mathematics|emergent-imagination|emergentiq|simulacron|games|n-?tropy)(?:\/|$)/i.test(pathname) ||
    /^\/dist(?:\/|$)/i.test(pathname) ||
    /^\/(?:server\.js|package(?:-lock)?\.json|metadata\.json)$/i.test(pathname)
  );
}

async function downloadPlayer(previous) {
  const hash = PLAYER.split('?v=')[1];
  const saved = previous && await previous.match(PLAYER);
  const player = saved || await fetch(PLAYER, {cache:'force-cache', priority:'low'});
  if (await matchesRelease(player, hash)) return player;
  const fresh = await fetch(PLAYER + '&release=' + RELEASE, {cache:'reload', priority:'low'});
  if (await matchesRelease(fresh, hash)) return fresh;
  throw new Error('Incomplete practice download for ' + PLAYER);
}

// A failed lesson download must not strand a phone on a broken player.
// Remember missing resources and keep the previous offline copies until
// a later navigation can finish the download.
const REPAIR = '/__poi-practice-repair';
async function cachePracticeFiles(cache, previous, files, signal) {
  const queue = files.values();
  const missing = [];
  async function storeFiles() {
    for (const file of queue) {
      try {
        const immutable = file.includes('?v=');
        const saved = immutable && previous && await previous.match(file);
        const response = saved || await fetch(file, {
          cache: previous === null ? 'reload' : immutable ? 'force-cache' : 'default', priority: 'low', signal
        });
        if (!response.ok || response.redirected || response.status === 206) throw Error(file);
        await cache.put(file, response);
      } catch (_) {
        missing.push(file);
      }
    }
  }
  // Leave room for user-initiated lessons, images and audio on slow links.
  await Promise.all(Array.from({length: 2}, storeFiles));
  return missing;
}

async function installPractice() {
  const names = (await caches.keys()).filter(name => name !== CACHE_NAME && name.startsWith('poi-app-'));
  const previous = names.length && await caches.open(names[names.length-1]);
  const cache = await caches.open(CACHE_NAME);
  // Require a matching pair before changing the controller.
  const [home, player] = await Promise.all([downloadHome(), downloadPlayer(previous)]);
  await Promise.all([cache.put('/', home), cache.put(PLAYER, player)]);
  const files = PRECACHE_URLS.filter(file => file !== '/' && file !== PLAYER);
  const signal = names.length && typeof AbortSignal !== 'undefined' && AbortSignal.timeout
    ? AbortSignal.timeout(3500) : undefined;
  const missing = await cachePracticeFiles(cache, previous, files, signal);
  if (missing.length) await cache.put(REPAIR, new Response(JSON.stringify({names, missing})));
  else await cache.delete?.(REPAIR);
  await self.skipWaiting();
}

self.addEventListener('install', event => {
  event.waitUntil(installPractice());
});

// A legacy tab can have an old page even at the explicit refresh URL.
// A live page that already recognises release links must keep its player.
function keepPage(tab) {
  if (typeof tab.postMessage !== 'function' || typeof MessageChannel === 'undefined') return false;
  return new Promise(resolve => {
    const {port1, port2} = new MessageChannel();
    function finish(keep) {
      clearTimeout(timer);
      port1.close();
      resolve(keep);
    }
    const timer = setTimeout(() => finish(false), 1500);
    port1.onmessage = event => finish(event.data === 'poi:keep-page');
    try { tab.postMessage('poi:refresh-check', [port2]); }
    catch (_) { finish(false); }
  });
}

async function activatePractice() {
  const previous = (await caches.keys()).filter(key => key !== CACHE_NAME && key.startsWith('poi-app-'));
  const active = await caches.open?.(CACHE_NAME);
  if (!await active?.match(REPAIR)) await Promise.all(previous.map(key => caches.delete(key)));
  await self.clients.claim();
  if (!previous.length) return;

  // Older workers ignored every query string. Only a visitor explicitly
  // requesting this release can be on the old page and ask to refresh it.
  // Leave ordinary tabs, songs in progress and practice sessions alone.
  const requested = self.location.origin + '/?refresh=' + RELEASE;
  for (const tab of await self.clients.matchAll({type: 'window'})) {
    if (tab.url !== requested || tab.frameType !== 'top-level') continue;
    if (await keepPage(tab)) continue;
    // Navigation itself can wait for activation, so never block it here.
    tab.navigate(self.location.origin + '/').catch(() => {});
  }
}
self.addEventListener('activate', event => event.waitUntil(activatePractice()));

let repairing;
async function repairPractice() {
  const cache = await caches.open(CACHE_NAME);
  const task = await cache.match(REPAIR);
  if (!task) return;
  const {names, missing} = await task.json();
  const files = PRECACHE_URLS.filter(file => file !== '/' && file !== PLAYER && missing.includes(file));
  const remaining = await cachePracticeFiles(cache, null, files);
  if (remaining.length) {
    await cache.put(REPAIR, new Response(JSON.stringify({names, missing:remaining})));
    return;
  }
  await cache.delete(REPAIR);
  await Promise.all(names.filter(name => name.startsWith('poi-app-') && name !== CACHE_NAME)
    .map(name => caches.delete(name)));
}

// A page update changes CACHE_NAME in sw.js. Refresh the worker in the
// background, never the HTML on its own. Activating the next complete
// release makes it available on the next visit without restarting a session.
let checkedAt = 0;
function checkRelease(event) {
  const registration = self.registration;
  if (!registration || registration.installing || Date.now() - checkedAt < 60000) return;
  checkedAt = Date.now();
  event.waitUntil(registration.update().catch(() => { checkedAt = 0; }));
}

// The old inline player points at retired media URLs. A reload served by
// a lagging edge should use the verified pair until that edge catches up.
async function serveHome(request, reload) {
  let saved, response;
  try { saved = await (await caches.open(CACHE_NAME)).match('/'); } catch (_) {}
  if (saved && !reload) return saved;
  try {
    response = await fetch(request, {cache:'no-cache'});
    if (response.ok) {
      const html = await response.clone().text();
      if (!html.includes('id="site-song"') || html.includes('id="homepage-feature"')) return response;
      if (!saved) return await downloadHome();
    }
  } catch (_) {}
  if (saved || response) return saved || response;
  throw new Error('Homepage unavailable offline');
}

async function serve(request, fallback) {
  let cache;
  try {
    cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(request);
    if (hit) return {response: hit};
  } catch (_) {
    // Browsing must also work where storage is unavailable.
    return {response: await fetch(request)};
  }
  async function backup() {
    const current = await cache.match(installed.get(fallback)) || await cache.match(fallback);
    if (current || fallback === '/music-video/player.js') return current;
    const task = await cache.match(REPAIR);
    if (!task) return;
    const {names} = await task.json();
    for (const name of names.reverse()) {
      if (!name.startsWith('poi-app-') || name === CACHE_NAME) continue;
      const prior = await caches.match(request, {cacheName:name, ignoreSearch:true});
      if (prior) return prior;
    }
  }
  try {
    const response = await fetch(request);
    if (!response.ok) return {response: await backup() || response};
    if (response.type === 'basic' && !response.redirected && response.status !== 206) {
      return {response, write: cache.put(request, response.clone()).catch(() => {})};
    }
    return {response};
  } catch (error) {
    const saved = await backup();
    if (saved) return {response: saved};
    throw error;
  }
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isExcludedPath(url.pathname)) return;
  const navigation = request.mode === 'navigate';
  if (!navigation) {
    const migrated = legacyMedia(request, url);
    if (migrated) {
      event.respondWith(migrated);
      return;
    }
  }
  if (request.headers?.has('range') || request.cache === 'no-store') return;
  if (navigation) {
    // All practice routes live in the fragment. Never serve this page as
    // another application's offline fallback or cache arbitrary documents.
    if (url.pathname !== '/' && url.pathname !== '/index.html') return;
    checkRelease(event);
    if (!repairing) repairing = repairPractice().catch(() => {}).finally(() => {repairing = null;});
    event.waitUntil(repairing);
    // Honour explicit reloads and release links, with an offline fallback.
    // Never mix a one-off network response into a complete stored release.
    const reload = request.cache === 'reload' || request.cache === 'no-cache' ||
      /^\?(?:v|refresh)=[a-f0-9]{6,64}$/i.test(url.search);
    event.respondWith(serveHome(request, reload));
    return;
  } else {
    // No third-party files, unrelated games, music, motion or dynamic APIs.
    // The installed WebP covers offline visits. Leave optional upgrades
    // to the browser's HTTP cache. A second response reader would keep
    // downloading an image after an early Play gesture cancelled it.
    if (url.pathname === '/' || !installed.has(url.pathname)) return;
    if (url.search && !/^\?v=[a-z0-9._-]+$/i.test(url.search)) return;
  }

  const result = serve(request, url.pathname);
  event.respondWith(result.then(entry => entry.response));
  event.waitUntil(result.then(entry => entry.write).catch(() => {}));
});

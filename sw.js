'use strict';

const CACHE_NAME = 'poi-app-v12-07f9d1e3f50b';
const RELEASE = CACHE_NAME.slice(-12);
if (typeof importScripts === 'function') importScripts('/music-video/continuity.js?v=' + RELEASE);

// Explicit allowlist of Philosophy of Intelligence application assets ONLY.
// /common-earth is strictly excluded from caching and service worker control.
const PRECACHE_URLS = [
  '/',
  '/music-video/player.js?v=e08f89d6e2ce',
  '/src/entry-base.css?v=b2cbd400779b',
  '/src/entry-practice.css?v=6db8c775ee8a',
  '/src/entry-core.js?v=ef979cc075a8',
  '/src/training.js?v=4d996660f929',
  '/src/app.js?v=6242a8c23792',
  '/music-video/assets/coast-preview.webp?v=79bfb150576f',
  '/music-video/assets/coast-2904-light.webp?v=042ae5194195',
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

// The worker and HTML can reach a CDN edge at different times. A stale
// response here would otherwise pin the old player under the new cache key.
async function matchesRelease(response) {
  if (!response.ok || response.redirected || response.status === 206) return false;
  if (!self.crypto?.subtle) return true;
  const bytes = await response.clone().arrayBuffer();
  const digest = new Uint8Array(await self.crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest.slice(0, 6), byte => byte.toString(16).padStart(2, '0')).join('') === RELEASE;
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

// Cache one copy of the page for both homepage URLs. A release includes
// its HTML and its exact asset versions, so a failed install never replaces
// an active offline lesson with an incomplete set of files.
async function installPractice() {
  const names = await caches.keys();
  const previousName = names.reverse().find(name => name !== CACHE_NAME && name.startsWith('poi-app-'));
  const previous = previousName && await caches.open(previousName);
  const cache = await caches.open(CACHE_NAME);
  const queue = PRECACHE_URLS.values();
  async function storeFiles() {
    for (const file of queue) {
      const immutable = file.includes('?v=');
      // Reuse exact versions, even if the HTTP cache evicted a large script.
      const saved = immutable && previous && await previous.match(file);
      const response = saved || (file === '/' ? await downloadHome() : await fetch(file, {
        cache: immutable ? 'force-cache' : 'default',
        priority: 'low'
      }));
      if (!response.ok || response.redirected || response.status === 206) {
        throw new Error('Incomplete practice download for ' + file);
      }
      await cache.put(file, response);
    }
  }
  // Leave room for user-initiated lessons, images and audio on slow links.
  await Promise.all(Array.from({length: 2}, storeFiles));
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
  await Promise.all(previous.map(key => caches.delete(key)));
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

async function serve(request, key, fallback) {
  let cache;
  try {
    cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(key);
    if (hit) return {response: hit};
  } catch (_) {
    // Browsing must also work where storage is unavailable.
    return {response: await fetch(request)};
  }
  const backup = async () => fallback && (await cache.match(installed.get(fallback)) || await cache.match(fallback));
  try {
    const response = await fetch(request);
    if (!response.ok) return {response: await backup() || response};
    if (response.type === 'basic' && !response.redirected && response.status !== 206) {
      return {response, write: cache.put(key, response.clone()).catch(() => {})};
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
  if (request.method !== 'GET' || request.headers?.has('range') || request.cache === 'no-store') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isExcludedPath(url.pathname)) return;
  const navigation = request.mode === 'navigate';
  if (navigation) {
    // All practice routes live in the fragment. Never serve this page as
    // another application's offline fallback or cache arbitrary documents.
    if (url.pathname !== '/' && url.pathname !== '/index.html') return;
    checkRelease(event);
    // Honour explicit reloads and release links, with an offline fallback.
    // Never mix a one-off network response into a complete stored release.
    if (request.cache === 'reload' || request.cache === 'no-cache' ||
        /^\?(?:v|refresh)=[a-f0-9]{6,64}$/i.test(url.search)) {
      event.respondWith((async () => {
        let response;
        try {
          response = await fetch(request, {cache:'no-cache'});
          if (response.ok) return response;
        } catch (_) {}
        const saved = await (await caches.open(CACHE_NAME)).match('/');
        if (saved || response) return saved || response;
        throw new Error('Homepage unavailable offline');
      })());
      return;
    }
  } else {
    // No third-party files, unrelated games, music, motion or dynamic APIs.
    // The installed WebP covers offline visits. Leave optional upgrades
    // to the browser's HTTP cache. A second response reader would keep
    // downloading an image after an early Play gesture cancelled it.
    if (url.pathname === '/' || !installed.has(url.pathname)) return;
    if (url.search && !/^\?v=[a-z0-9._-]+$/i.test(url.search)) return;
  }

  const fallback = navigation ? null : url.pathname;
  const result = serve(request, navigation ? '/' : request, fallback);
  event.respondWith(result.then(entry => entry.response));
  event.waitUntil(result.then(entry => entry.write).catch(() => {}));
});

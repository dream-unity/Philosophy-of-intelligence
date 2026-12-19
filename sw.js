'use strict';

const CACHE_NAME = 'poi-app-v12-f410601ad8d9';

// Explicit allowlist of Philosophy of Intelligence application assets ONLY.
// /common-earth is strictly excluded from caching and service worker control.
const PRECACHE_URLS = [
  '/',
  '/src/entry-base.css?v=a32c6f9672e2',
  '/src/entry-practice.css?v=43f62b72e187',
  '/src/entry-core.js?v=a5abd8accb05',
  '/src/training.js?v=4155152a9202',
  '/src/app.js?v=105d3c743553',
  '/assets/coast-858.webp?v=7d07136b0cca',
  '/assets/parchment-texture.svg',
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
      const response = saved || await fetch(file, {
        cache: immutable ? 'force-cache' : file === '/' ? 'no-cache' : 'default',
        priority: 'low'
      });
      if (!response.ok || response.redirected || response.status === 206) {
        throw new Error('Incomplete practice download for ' + file);
      }
      await cache.put(file, response);
    }
  }
  // Leave room for user-initiated lessons, images and audio on slow links.
  await Promise.all(Array.from({length: 4}, storeFiles));
  await self.skipWaiting();
}

self.addEventListener('install', event => {
  event.waitUntil(installPractice());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME && key.startsWith('poi-app-'))
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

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
  const coast = url.pathname === '/assets/coast-1819.webp' || url.pathname === '/assets/coast-858.webp';
  if (navigation) {
    // All practice routes live in the fragment. Never serve this page as
    // another application's offline fallback or cache arbitrary documents.
    if (url.pathname !== '/' && url.pathname !== '/index.html') return;
    checkRelease(event);
  } else {
    // No third-party files, unrelated games, music, motion or dynamic APIs.
    if (url.pathname === '/' || (!coast && !installed.has(url.pathname))) return;
    if (url.search && !/^\?v=[a-z0-9._-]+$/i.test(url.search)) return;
  }

  const fallback = navigation ? null : coast ? '/assets/coast-858.webp' : url.pathname;
  const result = serve(request, navigation ? '/' : request, fallback);
  event.respondWith(result.then(entry => entry.response));
  event.waitUntil(result.then(entry => entry.write).catch(() => {}));
});

'use strict';

const CACHE_NAME = 'poi-app-v12-959d3627d1c8';

// Explicit allowlist of Philosophy of Intelligence application assets ONLY.
// /common-earth is strictly excluded from caching and service worker control.
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/styles.css?v=ea95505f83bd',
  '/icon.svg?v=69d49b562939',
  '/src/landing.css?v=a060d4078c34',
  '/src/training.css?v=ed1797f23180',
  '/src/psiduction.css?v=120476dfcc64',
  '/src/agency-map.css?v=bbd64e65fccc',
  '/src/relational-models.js?v=373a4f71f8b6',
  '/src/model-view.js?v=ccdb16ecc73f',
  '/src/progress.js?v=189af55f0b10',
  '/src/geometry.js?v=fd51b263b87e',
  '/src/shape-practice.js?v=3a58fced336e',
  '/src/exercises.js?v=f37af7a92d60',
  '/src/training-store.js?v=2315126caae6',
  '/src/agency-practice.js?v=5d48d13ccfcf',
  '/src/agency-map.js?v=1b57333689f0',
  '/src/wave-examples.js?v=de1cc936ea6b',
  '/src/wave-models.js?v=2a521f970ade',
  '/src/wave-practice.js?v=3f74dbade6f3',
  '/src/wave-levels.css?v=bae3655c29d5',
  '/src/lessons/body.js?v=a3a8c82f5ed4',
  '/src/lessons/frequency.js?v=e62f530e6488',
  '/src/lessons/heart.js?v=bb0437d83226',
  '/src/lessons/transmutation.js?v=a501996e377b',
  '/src/lessons/stream.js?v=a784c9e477e8',
  '/src/lessons/encode.js?v=2bc379241af1',
  '/src/lessons/connect.js?v=973e4c9ef802',
  '/src/lessons/combined.js?v=9159356654c9',
  '/src/lessons/open.js?v=8c83846baabb',
  '/src/shape-lessons.js?v=57ffbbc378ed',
  '/src/practice-levels.js?v=59e559d48c6f',
  '/src/training.js?v=5434cf91b548',
  '/src/app.js?v=d59361f48f65',
  '/src/pwa-helpers.js',
  '/assets/coast-858.webp?v=7d07136b0cca',
  '/assets/parchment-texture.svg',
  '/assets/wave-chair-basic.svg?v=4069a86a5a03',
  '/assets/wave-chair-a.svg?v=ef3e9bc3ca0a',
  '/assets/wave-chair-b.svg?v=b346fc87bf99',
  '/assets/wave-chair-c.svg?v=27c635dd821b',
  '/assets/wave-chair-d.svg?v=cfefe567d04c',
  '/assets/pwa-192x192.png',
  '/assets/pwa-512x512.png',
  '/assets/pwa-maskable-512x512.png',
  '/assets/apple-touch-icon.png'
];

const installed = new Map(PRECACHE_URLS.map(file => [file.split('?')[0], file]));

function isExcludedPath(pathname) {
  return (
    /^\/(?:common-earth|zelda-and-the-princess-zombie|friend-or-foe|cognivision|numbervision|xyintelligence|emergent-?mathematics|emergent-imagination|emergentiq|simulacron|games|n-?tropy)(?:\/|$)/i.test(pathname) ||
    /^\/dist(?:\/|$)/i.test(pathname) ||
    /^\/(?:server\.js|package(?:-lock)?\.json|metadata\.json)$/i.test(pathname)
  );
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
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

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isExcludedPath(url.pathname)) return;
  // Online-only motion uses the browser cache keyed by its full versioned URL.
  if (url.pathname === '/src/true-nature.js') return;
  // Let the browser handle byte ranges when seeking through the song.
  if (request.destination === 'audio' || url.pathname === '/assets/true-nature.mp3' ||
      url.pathname === '/assets/true-nature-stream.mp3') return;

  // Versioned files and the two coast sizes are immutable at a given URL.
  // Send hits straight back and never await a disk write before painting.
  const coast = url.pathname === '/assets/coast-1819.webp' || url.pathname === '/assets/coast-858.webp';
  if (coast || (url.searchParams.has('v') && installed.has(url.pathname))) {
    const fallback = coast ? '/assets/coast-858.webp' : url.pathname;
    const result = (async () => {
      let cache;
      try {
        cache = await caches.open(CACHE_NAME);
        const hit = await cache.match(request);
        if (hit) return {response:hit};
      } catch (_) {
        // Storage may be disabled or full. The network still works.
        return {response:await fetch(request)};
      }
      const backup = async () => await cache.match(installed.get(fallback)) || cache.match(fallback);
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          return {response, write:cache.put(request, response.clone()).catch(() => {})};
        }
        return {response:response.ok ? response : await backup() || response};
      } catch (error) {
        const saved = await backup();
        if (saved) return {response:saved};
        throw error;
      }
    })();
    event.respondWith(result.then(entry => entry.response));
    event.waitUntil(result.then(entry => entry.write).catch(() => {}));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request, { ignoreSearch: true })
            .then(cached => cached || caches.match('/index.html'))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(cached => {
      const networkFetch = fetch(request)
        .then(response => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(url.pathname, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});


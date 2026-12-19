'use strict';

const CACHE_NAME = 'poi-app-v11';

// Explicit allowlist of Philosophy of Intelligence application assets ONLY.
// /common-earth is strictly excluded from caching and service worker control.
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/styles.css',
  '/icon.svg',
  '/src/landing.css',
  '/src/training.css',
  '/src/psiduction.css',
  '/src/agency-map.css',
  '/src/relational-models.js',
  '/src/model-view.js',
  '/src/progress.js',
  '/src/geometry.js',
  '/src/shape-practice.js',
  '/src/exercises.js',
  '/src/training-store.js',
  '/src/agency-practice.js',
  '/src/agency-map.js',
  '/src/wave-examples.js',
  '/src/wave-models.js',
  '/src/wave-practice.js',
  '/src/wave-levels.css',
  '/src/practice-levels.js',
  '/src/training.js',
  '/src/app.js',
  '/src/pwa-helpers.js',
  '/assets/coast-858.webp',
  '/assets/parchment-texture.svg',
  '/assets/wave-chair-basic.svg',
  '/assets/wave-chair-a.svg',
  '/assets/wave-chair-b.svg',
  '/assets/wave-chair-c.svg',
  '/assets/wave-chair-d.svg',
  '/assets/pwa-192x192.png',
  '/assets/pwa-512x512.png',
  '/assets/pwa-maskable-512x512.png',
  '/assets/apple-touch-icon.png'
];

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

  // Keep a compact offline copy. Store the desktop rendition only when requested.
  if (url.pathname === '/assets/coast-1819.webp' || url.pathname === '/assets/coast-858.webp') {
    const result = (async () => {
      const cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(request);
      if (hit) return {response:hit};
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          return {response, write: cache.put(request, response.clone()).catch(() => {})};
        }
        return {response: await cache.match('/assets/coast-858.webp') || response};
      } catch (error) {
        const backup = await cache.match('/assets/coast-858.webp');
        if (backup) return {response: backup};
        throw error;
      }
    })();
    event.respondWith(result.then(r => r.response));
    event.waitUntil(result.then(r => r.write).catch(() => {}));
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

  // A content hash identifies the precise version required by this page.
  // Older styles and scripts are fallback copies only when the network fails.
  if (url.searchParams.has('v') && PRECACHE_URLS.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const exact = await cache.match(request);
      if (exact) return exact;
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          await cache.put(request, response.clone()).catch(() => {});
        }
        if (response.ok) return response;
        return await cache.match(url.pathname) || response;
      } catch (error) {
        const fallback = await cache.match(url.pathname);
        if (fallback) return fallback;
        throw error;
      }
    })());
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


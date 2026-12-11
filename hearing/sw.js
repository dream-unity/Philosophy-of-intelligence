const CACHE = 'reading-shell-pwa-v9-accounts-and-evidence';
const FILES = [
  "Speaking-script-11-December.pdf",
  "script-cards.css",
  "script-cards.js",
  "script-references.js",
  "source-preview.js",
  "source-pages.pdf",
  "desk.css",
  "desk.js",
  "entry.css",
  "entry.js",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/icon-maskable.svg",
  "icons/icon.svg",
  "index.html",
  "jump-links.css",
  "jump-links.js",
  "manifest.webmanifest",
  "pdf-engine/CGATS001Compat-v2-micro.icc",
  "pdf-engine/LICENSE.txt",
  "pdf-engine/RESOURCE-LICENSES.txt",
  "pdf-engine/openjpeg_nowasm_fallback.js",
  "pdf-engine/pdf.js",
  "pdf-engine/pdf.worker.js",
  "pdf-engine/qcms_bg.wasm",
  "pdf-engine/resources.bin",
  "pwa.js",
  "reader.css",
  "reader.js",
  "type/dm-sans-400Regular.woff",
  "type/dm-sans-700Bold.woff",
  "type/dm-sans-OFL.txt",
  "type/lora-400Regular.woff",
  "type/lora-400Regular_Italic.woff",
  "type/lora-OFL.txt",
  "type.css",
  "vault.js"
];
const HERE = self.registration.scope;
const absolute = name => new URL(name,HERE).href;
const urls = new Set(FILES.map(absolute));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(name => new Request(absolute(name), {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(name => name.startsWith('reading-shell-') && name !== CACHE);
    await Promise.all(old.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'check-entry' && event.ports[0]) {
    event.ports[0].postMessage({directEntry:true});
    return;
  }
  if (event.data?.type !== 'check-shell' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const stored = new Set((await cache.keys()).map(req => req.url));
    event.ports[0].postMessage({ready:FILES.every(name => stored.has(absolute(name)))});
  })().catch(() => event.ports[0].postMessage({ready:false})));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = ''; url.hash = '';
  let key = url.href;
  if (event.request.mode === 'navigate' && (key === HERE || key === absolute('open.html'))) {
    key = absolute('index.html');
  }
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(key);
    if (hit) return hit;
    const response = await fetch(key === absolute('index.html') ? key : event.request);
    if (response.ok) await cache.put(key, response.clone());
    return response;
  })());
});

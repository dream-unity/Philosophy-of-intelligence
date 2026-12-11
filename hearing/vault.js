import {references} from './script-references.js';

const DATA = new URL('./data/', import.meta.url);
const HEADER = new URL('header.json', DATA).href;
const CACHE = `hearing-data-v2:${DATA.pathname}`;
const LEGACY_CACHE = `hearing-encrypted-data-v1:${DATA.pathname}`;
const OPEN_NOTES_STORAGE = `hearing:notes:open:v1:${DATA.pathname}`;
const decoder = new TextDecoder();
const HEADER_LIMIT = 8_192;

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function verifyBytes(bytes, entry) {
  if (bytes.byteLength !== entry.size) return false;
  if (!globalThis.crypto?.subtle) return true;
  return hex(await crypto.subtle.digest('SHA-256', bytes)) === entry.digest;
}

async function dataCache() {
  try {
    caches.delete(LEGACY_CACHE).catch(() => undefined);
    return await caches.open(CACHE);
  } catch {
    return null;
  }
}

function verifiedEntry(entry, kind) {
  return entry && /^[a-f\d]{64}$/.test(entry.digest) && entry.file === `${kind}-${entry.digest}.bin` &&
    Number.isSafeInteger(entry.size) && entry.size > 0;
}

export function parseHeaderObject(header) {
  if (!header || typeof header !== 'object') throw new Error('Invalid document index.');
  if (header.encryption === 'none' && verifiedEntry(header.index, 'i')) {
    return { ...header, open: true };
  }
  throw new Error('Invalid document index.');
}

async function parseHeader(response) {
  if (!response?.ok) throw new Error('The document index is unavailable.');
  const raw = await response.text();
  if (raw.length > HEADER_LIMIT) throw new Error('Invalid document index.');
  return parseHeaderObject(JSON.parse(raw));
}

async function getHeader(cache) {
  try {
    return await parseHeader(await fetch(HEADER, { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' }));
  } catch {
    if (cache) {
      try { return await parseHeader(await cache.match(HEADER)); } catch { /* No usable offline copy. */ }
    }
    throw new Error('The document index could not be opened. Connect to the internet and try again.');
  }
}

function makeReader(cache) {
  const pending = new Map();
  const recent = new Map();

  async function obtain(entry, mustSave) {
    const url = new URL(entry.file, DATA).href;
    let bytes = recent.get(entry.file);
    let stored = false;
    if (!bytes && cache) {
      const response = await cache.match(url).catch(() => undefined);
      if (response) {
        const candidate = await response.arrayBuffer();
        if (await verifyBytes(candidate, entry)) {
          bytes = candidate;
          stored = true;
        } else {
          await cache.delete(url).catch(() => undefined);
        }
      }
    }
    if (!bytes) {
      let response;
      try { response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch { /* Report below. */ }
      if (!response?.ok) throw new Error('This file is unavailable on this device. Reconnect and open it again.');
      bytes = await response.arrayBuffer();
      if (!(await verifyBytes(bytes, entry))) {
        throw new Error('The download was incomplete or damaged. Reconnect and try again.');
      }
    }
    if (cache && !stored) {
      try {
        await cache.put(url, new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream' } }));
      } catch {
        if (mustSave) throw new Error('This browser could not store the file. Check available device storage and try again.');
      }
    }
    recent.delete(entry.file);
    recent.set(entry.file, bytes);
    while (recent.size > 2) recent.delete(recent.keys().next().value);
    return bytes;
  }

  return async function readPack(entry, mustSave = false) {
    if (!mustSave && recent.has(entry.file)) return recent.get(entry.file);
    const requestId = `${entry.file}:${mustSave ? 'save' : 'read'}`;
    if (!pending.has(requestId)) pending.set(requestId, obtain(entry, mustSave).finally(() => pending.delete(requestId)));
    return pending.get(requestId);
  };
}

function openStateStore() {
  let lastRaw = null;
  let loaded = false;
  let writes = Promise.resolve();

  async function loadState() {
    const raw = localStorage.getItem(OPEN_NOTES_STORAGE);
    if (raw === null) {
      lastRaw = raw;
      loaded = true;
      return null;
    }
    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      throw new Error('The saved notes on this device could not be read. Their stored copy has been preserved.');
    }
    lastRaw = raw;
    loaded = true;
    return result;
  }

  function saveState(state) {
    const next = JSON.stringify(state);
    async function write() {
      if (!loaded) await loadState();
      function commit() {
        if (localStorage.getItem(OPEN_NOTES_STORAGE) !== lastRaw) {
          throw new Error('Another tab has saved notes. Export your edits in this tab before reopening the workspace.');
        }
        try { localStorage.setItem(OPEN_NOTES_STORAGE, next); } catch { throw new Error('Notes could not be saved on this device. Export a copy before closing.'); }
        lastRaw = next;
      }
      if (navigator.locks?.request) await navigator.locks.request(OPEN_NOTES_STORAGE, commit);
      else commit();
    }
    const operation = writes.then(write);
    writes = operation.catch(() => undefined);
    return operation;
  }

  return { loadState, saveState };
}

export async function openVault(speakingScript) {
  const cache = await dataCache();
  const header = await getHeader(cache);
  const readPack = makeReader(cache);
  const indexBytes = await readPack(header.index);
  let index;
  try {
    index = JSON.parse(decoder.decode(indexBytes));
  } catch {
    throw new Error('The document index could not be read.');
  }
  if (!Array.isArray(index.manifest?.docs) || !Array.isArray(index.packs) || !index.packs.every((item) => verifiedEntry(item, 'p'))) {
    throw new Error('The document index could not be read.');
  }
  const headerResponse = () => new Response(JSON.stringify(header), { headers: { 'Content-Type': 'application/json' } });
  if (cache) await cache.put(HEADER, headerResponse()).catch(() => undefined);

  async function readFile(id) {
    if (id === speakingScript.id) {
      const response = await fetch(new URL(speakingScript.filename, import.meta.url));
      if (!response.ok) throw new Error('The speaking script could not be opened. Reconnect and try again.');
      return response.blob();
    }
    if (!Object.hasOwn(index.files, id)) throw new Error('The requested document is missing from the hearing index.');
    const { digest, mime } = index.files[id];
    const segments = index.objects[digest];
    const parts = [];
    for (const [pack, offset, size] of segments) {
      const packed = await readPack(index.packs[pack]);
      parts.push(new Uint8Array(packed, offset, size));
    }
    return new Blob(parts, { type: mime });
  }

  const documents = index.manifest.docs;
  const linkedDocuments = new Set((index.manifest.hearingJumps || []).map((link) => link.id));
  for (const card of Object.values(references)) {
    for (const source of card.sources) linkedDocuments.add(source.id);
  }
  const essentialDocuments = documents.filter((doc) =>
    (Number.isFinite(doc.priority) && doc.priority <= 7) || linkedDocuments.has(doc.id)
  );
  const essentialPacks = new Set();
  for (const doc of essentialDocuments) {
    for (const id of [doc.id, doc.preview, doc.textId].filter(Boolean)) {
      const digest = index.files[id]?.digest;
      if (!digest || !Array.isArray(index.objects[digest])) {
        throw new Error('A file needed for offline hearing essentials is missing from the document index.');
      }
      for (const [pack] of index.objects[digest]) essentialPacks.add(pack);
    }
  }

  function collection(packs, documentCount) {
    const entries = [header.index, ...packs];
    return { entries, documentCount, totalBytes: entries.reduce((sum, entry) => sum + entry.size, 0) };
  }
  const hearingPacks = index.packs.filter((_, i) => essentialPacks.has(i));
  const archivePacks = index.packs.filter((_, i) => !essentialPacks.has(i));
  const collections = {
    essentials: collection(hearingPacks, essentialDocuments.length + 1),
    all: collection([...hearingPacks, ...archivePacks], documents.length + 1)
  };
  function getCollection(scope) {
    if (!Object.hasOwn(collections, scope)) throw new Error('Choose hearing essentials or the full archive.');
    return collections[scope];
  }

  function progress(selection, completed, downloadedBytes, headerSaved) {
    return {
      supported: Boolean(cache), ready: headerSaved && completed === selection.entries.length,
      completed, total: selection.entries.length, downloadedBytes, totalBytes: selection.totalBytes,
      documentCount: selection.documentCount
    };
  }

  async function status(selection) {
    if (!cache) return { saved: new Set(), state: progress(selection, 0, 0, false) };
    const urls = new Set((await cache.keys()).map((item) => item.url));
    const saved = new Set();
    let downloaded = 0;
    for (const item of selection.entries) {
      if (urls.has(new URL(item.file, DATA).href)) {
        saved.add(item.file);
        downloaded += item.size;
      }
    }
    let headerSaved = false;
    try { headerSaved = (await parseHeader(await cache.match(HEADER))).index.digest === header.index.digest; } catch { /* No saved index. */ }
    return { saved, state: progress(selection, saved.size, downloaded, headerSaved) };
  }

  const offlineJobs = new Map();
  async function cacheOffline(onProgress = () => {}, scope = 'all') {
    if (!cache) throw new Error('Offline document storage is unavailable in this browser.');
    const selection = getCollection(scope);
    if (offlineJobs.has(scope)) return offlineJobs.get(scope);
    async function prepare() {
      await cache.put(HEADER, headerResponse());
      const { saved, state } = await status(selection);
      let downloaded = state.downloadedBytes;
      let completed = state.completed;
      onProgress(state);
      const missing = selection.entries.filter((item) => !saved.has(item.file));
      for (let offset = 0; offset < missing.length; offset += 3) {
        const batch = missing.slice(offset, offset + 3);
        const results = await Promise.allSettled(batch.map(async (item) => {
          await readPack(item, true);
          completed += 1;
          downloaded += item.size;
          onProgress(progress(selection, completed, downloaded, true));
        }));
        const failure = results.find((result) => result.status === 'rejected');
        if (failure) throw failure.reason;
      }
      const final = (await status(selection)).state;
      if (!final.ready) throw new Error('The offline copy is incomplete. Check your storage and try again.');
      return final;
    }
    const job = prepare().finally(() => offlineJobs.delete(scope));
    offlineJobs.set(scope, job);
    return job;
  }

  async function onDiskStatus(scope = 'all') {
    return (await status(getCollection(scope))).state;
  }

  // The service worker saves the current speaking script with the app shell.
  const manifest = { ...index.manifest, docs: [speakingScript, ...documents.map(doc =>
    doc.filename === '01-Speaking-script.pdf' ? { ...doc, title: 'Earlier speaking script · 11 December' } : doc
  )] };
  return { manifest, readFile, ...openStateStore(), cacheOffline, onDiskStatus };
}

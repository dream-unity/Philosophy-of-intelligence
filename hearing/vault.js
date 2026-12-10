const DATA = new URL('./data/', import.meta.url);
const HEADER = new URL('header.json', DATA).href;
const CACHE = `hearing-encrypted-data-v1:${DATA.pathname}`;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const HEADER_LIMIT = 8_192;

function accessCode(value) {
  const code = String(value).toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (!/^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{40}$/.test(code)) {
    throw new Error('Enter all 40 characters of your access key. Spaces and dashes are optional.');
  }
  return code;
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function encryptedCache() {
  try {
    return await caches.open(CACHE);
  } catch {
    return null;
  }
}

function verifiedEntry(entry, kind) {
  return entry && /^[a-f\d]{64}$/.test(entry.digest) && entry.file === `${kind}-${entry.digest}.bin` &&
    Number.isSafeInteger(entry.size) && entry.size > 0;
}

async function parseHeader(response) {
  if (!response?.ok) throw new Error('The document index is unavailable.');
  const raw = await response.text();
  if (raw.length > HEADER_LIMIT) throw new Error('Invalid document index.');
  const header = JSON.parse(raw);
  if (header.version !== 1 || header.iterations !== 600000 || !verifiedEntry(header.index, 'i') ||
      typeof header.salt !== 'string' || !/^[a-zA-Z\d+/]{43}=$/.test(header.salt)) {
    throw new Error('Invalid document index.');
  }
  return header;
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
        if (candidate.byteLength === entry.size && hex(await crypto.subtle.digest('SHA-256', candidate)) === entry.digest) {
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
      if (bytes.byteLength !== entry.size || hex(await crypto.subtle.digest('SHA-256', bytes)) !== entry.digest) {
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

  return async function readEncrypted(entry, mustSave = false) {
    if (!mustSave && recent.has(entry.file)) return recent.get(entry.file);
    // Separate requests when persistence is required, so a best-effort background write cannot report offline success.
    const requestId = `${entry.file}:${mustSave ? 'save' : 'read'}`;
    if (!pending.has(requestId)) pending.set(requestId, obtain(entry, mustSave).finally(() => pending.delete(requestId)));
    return pending.get(requestId);
  };
}

function decrypt(key, sealed, aad) {
  const bytes = sealed instanceof Uint8Array ? sealed : new Uint8Array(sealed);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: encoder.encode(aad) }, key, bytes.subarray(12));
}

function toBase64(bytes) {
  let raw = '';
  for (let offset = 0; offset < bytes.length; offset += 0x4000) {
    raw += String.fromCharCode(...bytes.subarray(offset, offset + 0x4000));
  }
  return btoa(raw);
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function stateStore(code) {
  // This origin-bound key remains stable when the documents are rebuilt using the same access code.
  const namespace = `hearing-notes-v1:${DATA.href}`;
  const material = await crypto.subtle.importKey('raw', encoder.encode(code), 'HKDF', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: encoder.encode(namespace), info: encoder.encode('private-device-state') },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const tag = hex(await crypto.subtle.digest('SHA-256', encoder.encode(`${namespace}:${code}`))).slice(0, 32);
  const storageKey = `hearing:notes:v1:${tag}`;
  let lastRaw = null;
  let loaded = false;
  let writes = Promise.resolve();

  async function loadState() {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) {
      lastRaw = raw;
      loaded = true;
      return null;
    }
    let result;
    try {
      result = JSON.parse(decoder.decode(await decrypt(key, fromBase64(raw), namespace)));
    } catch {
      throw new Error('The saved notes on this device could not be unlocked. Their stored copy has been preserved.');
    }
    lastRaw = raw;
    loaded = true;
    return result;
  }

  function saveState(state) {
    const snapshot = encoder.encode(JSON.stringify(state));
    async function write() {
      if (!loaded) await loadState();
      const nonce = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: encoder.encode(namespace) }, key, snapshot));
      const sealed = new Uint8Array(nonce.length + encrypted.length);
      sealed.set(nonce);
      sealed.set(encrypted, nonce.length);
      const next = toBase64(sealed);
      function commit() {
        if (localStorage.getItem(storageKey) !== lastRaw) {
          throw new Error('Another tab has saved notes. Export your edits in this tab before reopening the workspace.');
        }
        try { localStorage.setItem(storageKey, next); } catch { throw new Error('Notes could not be saved on this device. Export a copy before closing.'); }
        lastRaw = next;
      }
      if (navigator.locks?.request) await navigator.locks.request(storageKey, commit);
      else commit();
    }
    const operation = writes.then(write);
    writes = operation.catch(() => undefined);
    return operation;
  }
  return { loadState, saveState };
}

export async function unlock(value) {
  if (!globalThis.crypto?.subtle) throw new Error('Open this page over HTTPS in a browser that supports encrypted documents.');
  const code = accessCode(value);
  const cache = await encryptedCache();
  const header = await getHeader(cache);
  const readEncrypted = makeReader(cache);
  const indexBytes = await readEncrypted(header.index);
  const material = await crypto.subtle.importKey('raw', encoder.encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', iterations: header.iterations, salt: fromBase64(header.salt) },
    material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let index;
  try {
    index = JSON.parse(decoder.decode(await decrypt(key, indexBytes, 'hearing-index-v1')));
  } catch {
    throw new Error('That access key could not unlock the hearing documents. Check the key and try again.');
  }
  if (!Array.isArray(index.manifest?.docs) || !Array.isArray(index.packs) || !index.packs.every((item) => verifiedEntry(item, 'p'))) {
    throw new Error('The encrypted document index could not be read.');
  }
  const headerResponse = () => new Response(JSON.stringify(header), { headers: { 'Content-Type': 'application/json' } });
  if (cache) await cache.put(HEADER, headerResponse()).catch(() => undefined);

  async function readFile(id) {
    if (!Object.hasOwn(index.files, id)) throw new Error('The requested document is missing from the hearing index.');
    const { digest, mime } = index.files[id];
    const segments = index.objects[digest];
    const parts = [];
    for (const [ordinal, [pack, offset, size]] of segments.entries()) {
      const packed = await readEncrypted(index.packs[pack]);
      const segment = new Uint8Array(packed, offset, size);
      parts.push(await decrypt(key, segment, `hearing-file-v1/${digest}/${ordinal}`));
    }
    return new Blob(parts, { type: mime });
  }

  const documents = index.manifest.docs;
  const linkedDocuments = new Set((index.manifest.hearingJumps || []).map((link) => link.id));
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
    essentials: collection(hearingPacks, essentialDocuments.length),
    all: collection([...hearingPacks, ...archivePacks], documents.length)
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
          await readEncrypted(item, true);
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

  return { manifest: index.manifest, readFile, ...await stateStore(code), cacheOffline, onDiskStatus };
}

(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCrypto = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const FORMAT = 'self-of-loci-encrypted-v1';
  const ITERATIONS = 150000;

  function subtleApi() {
    const c = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    return c && c.subtle ? c : null;
  }

  function isSupported() {
    return Boolean(subtleApi());
  }

  function toBase64(bytes) {
    let binary = '';
    const arr = new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
    if (typeof btoa === 'function') return btoa(binary);
    return Buffer.from(arr).toString('base64');
  }

  function fromBase64(text) {
    if (typeof atob === 'function') {
      const binary = atob(text);
      const out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(text, 'base64'));
  }

  async function deriveKey(cryptoObj, passphrase, salt, usages) {
    const encoder = new TextEncoder();
    const baseKey = await cryptoObj.subtle.importKey(
      'raw',
      encoder.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return cryptoObj.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      usages
    );
  }

  function isEncryptedEnvelope(source) {
    try {
      const parsed = typeof source === 'string' ? JSON.parse(source) : source;
      return Boolean(parsed && typeof parsed === 'object' && parsed.format === FORMAT && typeof parsed.ciphertext === 'string');
    } catch (_) {
      return false;
    }
  }

  async function encryptBackup(plaintext, passphrase) {
    const cryptoObj = subtleApi();
    if (!cryptoObj) throw new Error('Encryption is not supported in this browser.');
    if (typeof passphrase !== 'string' || passphrase.length < 6) {
      throw new Error('Choose a passphrase of at least 6 characters.');
    }
    const salt = cryptoObj.getRandomValues(new Uint8Array(16));
    const iv = cryptoObj.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(cryptoObj, passphrase, salt, ['encrypt']);
    const data = new TextEncoder().encode(typeof plaintext === 'string' ? plaintext : JSON.stringify(plaintext));
    const cipherBuffer = await cryptoObj.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    return JSON.stringify({
      format: FORMAT,
      kdf: 'PBKDF2-SHA256',
      iterations: ITERATIONS,
      cipher: 'AES-256-GCM',
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(cipherBuffer))
    }, null, 2);
  }

  async function decryptBackup(envelopeSource, passphrase) {
    const cryptoObj = subtleApi();
    if (!cryptoObj) throw new Error('Decryption is not supported in this browser.');
    if (typeof passphrase !== 'string' || !passphrase.length) {
      throw new Error('Enter your passphrase to unlock this backup.');
    }
    let parsed;
    try {
      parsed = typeof envelopeSource === 'string' ? JSON.parse(envelopeSource) : envelopeSource;
    } catch (_) {
      throw new Error('This file is not valid JSON.');
    }
    if (!parsed || parsed.format !== FORMAT || !parsed.salt || !parsed.iv || !parsed.ciphertext) {
      throw new Error('This file is not a valid encrypted Self of Loci backup.');
    }
    const salt = fromBase64(parsed.salt);
    const iv = fromBase64(parsed.iv);
    const ciphertext = fromBase64(parsed.ciphertext);
    const key = await deriveKey(cryptoObj, passphrase, salt, ['decrypt']);
    try {
      const plainBuffer = await cryptoObj.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
      return new TextDecoder().decode(plainBuffer);
    } catch (_) {
      throw new Error('Could not decrypt this backup. Check your passphrase and try again.');
    }
  }

  return Object.freeze({ FORMAT, isSupported, isEncryptedEnvelope, encryptBackup, decryptBackup });
});

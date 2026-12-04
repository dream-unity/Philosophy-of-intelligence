// Non-Ducking Pure Web Audio Engine for N-tropy
// Decodes and plays local voice packs exclusively through Web Audio API
// (AudioContext + AudioBufferSourceNode) with `navigator.audioSession.type = 'ambient'`
// so background music (Bandcamp, Spotify, etc.) stays at 100% normal full volume
// without OS media-focus ducking or pumping between trials.
// Optional `'gapless'` mode also maintains an imperceptible continuous audio stream
// during active sessions so zero silence gaps exist between consecutive stimuli.

import { AUDIO_PACKS } from './engine.mjs';

export const AUDIO_MIX_MODES = ['ambient', 'gapless'];

export function resolveAudioMixConfig({ audioMixMode = 'ambient', voiceVolume = 100 } = {}) {
  const mixMode = audioMixMode === 'gapless' ? 'gapless' : 'ambient';
  const clampedVol = Math.max(0, Math.min(150, Math.round(Number(voiceVolume ?? 100))));
  return {
    mixMode,
    voiceVolume: clampedVol,
    voiceGain: clampedVol / 100,
    keepAliveContinuous: mixMode === 'gapless',
  };
}

export function getClipUrls(packId, token) {
  const pack = AUDIO_PACKS[packId] || AUDIO_PACKS.LettersM1;
  const encoded = encodeURIComponent(String(token));
  // Prefer MP3 first: universally decodable by AudioContext.decodeAudioData()
  // across Android Chrome, iOS Safari/WebKit, Firefox, and Desktop browsers.
  return [
    `./audio/${pack.dir}/${encoded}.mp3`,
    `./audio/${pack.dir}/${encoded}.opus`,
  ];
}

export class NtropyAudioEngine {
  constructor({ createAudioContext = null, fetchImpl = null, navigatorObj = null } = {}) {
    this._createAudioContext = createAudioContext;
    this._fetch = fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    this._navigator = navigatorObj || (typeof navigator !== 'undefined' ? navigator : null);

    this.ctx = null;
    this.voiceGain = null;
    this.activeSource = null;
    this.speechGen = 0;

    this.rawCache = new Map();       // key -> ArrayBuffer
    this.rawInflight = new Map();    // key -> Promise<ArrayBuffer | null>
    this.bufferCache = new Map();    // key -> AudioBuffer
    this.decodeInflight = new Map(); // key -> Promise<AudioBuffer | null>

    this.mixConfig = resolveAudioMixConfig();
    this.sessionActive = false;
    this.keepAliveOsc = null;
    this.keepAliveGain = null;

    this._applyAmbientAudioSession();
  }

  _applyAmbientAudioSession() {
    const nav = this._navigator;
    if (!nav || !('audioSession' in nav) || !nav.audioSession) return;
    try {
      // W3C Audio Session API (iOS Safari 17+ / WebKit / modern browsers):
      // 'ambient' maps to AVAudioSessionCategoryAmbient (MixWithOthers) so
      // background music stays at full volume with zero ducking.
      if (nav.audioSession.type !== 'ambient') {
        nav.audioSession.type = 'ambient';
      }
    } catch {
      // Ignore if read-only or unsupported in this browser build
    }
  }

  _ensureCtx() {
    this._applyAmbientAudioSession();
    if (!this.ctx) {
      if (this._createAudioContext) {
        try {
          this.ctx = this._createAudioContext();
        } catch {
          this.ctx = null;
        }
      } else if (typeof window !== 'undefined') {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (Ctor) {
          try {
            this.ctx = new Ctor({ latencyHint: 'interactive' });
          } catch {
            try {
              this.ctx = new Ctor();
            } catch {
              this.ctx = null;
            }
          }
        }
      }
      if (this.ctx && typeof this.ctx.createGain === 'function') {
        this.voiceGain = this.ctx.createGain();
        this.voiceGain.gain.value = this.mixConfig.voiceGain;
        this.voiceGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      try {
        const p = this.ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        // Ignore resume errors outside gesture
      }
    }
    return this.ctx;
  }

  configure(opts = {}) {
    const prevKeepAlive = this.mixConfig.keepAliveContinuous;
    this.mixConfig = resolveAudioMixConfig({
      audioMixMode: opts.audioMixMode ?? this.mixConfig.mixMode,
      voiceVolume: opts.voiceVolume ?? this.mixConfig.voiceVolume,
    });
    if (this.voiceGain && this.ctx) {
      const now = this.ctx.currentTime || 0;
      if (typeof this.voiceGain.gain.setTargetAtTime === 'function') {
        this.voiceGain.gain.setTargetAtTime(this.mixConfig.voiceGain, now, 0.015);
      } else {
        this.voiceGain.gain.value = this.mixConfig.voiceGain;
      }
    }
    if (this.sessionActive && prevKeepAlive !== this.mixConfig.keepAliveContinuous) {
      if (this.mixConfig.keepAliveContinuous) {
        this._startKeepAlive();
      } else {
        this._stopKeepAlive();
      }
    }
  }

  unlock() {
    const ctx = this._ensureCtx();
    if (ctx) {
      // Eagerly decode any raw audio bytes already prefetched prior to first gesture
      for (const [key] of this.rawCache) {
        if (!this.bufferCache.has(key) && !this.decodeInflight.has(key)) {
          const [packId, ...rest] = key.split(':');
          this._loadDecodedBuffer(packId, rest.join(':')).catch(() => {});
        }
      }
    }
    return ctx;
  }

  startSessionAudio() {
    this.sessionActive = true;
    this.unlock();
    if (this.mixConfig.keepAliveContinuous) {
      this._startKeepAlive();
    } else {
      this._stopKeepAlive();
    }
  }

  _startKeepAlive() {
    if (this.keepAliveOsc) return;
    const ctx = this._ensureCtx();
    if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
      return;
    }
    try {
      // Sub-audible continuous carrier (-92 dB at 24 Hz) keeps the audio pipeline
      // continuously active during the session with zero technical silence gaps
      // between trials, preventing OS/headset focus pumping without any audible noise.
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 24;
      gain.gain.value = 0.000025;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.keepAliveOsc = osc;
      this.keepAliveGain = gain;
    } catch {
      this.keepAliveOsc = null;
      this.keepAliveGain = null;
    }
  }

  _stopKeepAlive() {
    if (this.keepAliveOsc) {
      try {
        this.keepAliveOsc.stop();
        this.keepAliveOsc.disconnect();
      } catch {
        // Ignore already-stopped oscillator
      }
      this.keepAliveOsc = null;
    }
    if (this.keepAliveGain) {
      try {
        this.keepAliveGain.disconnect();
      } catch {
        // Ignore
      }
      this.keepAliveGain = null;
    }
  }

  _fetchRawClip(packId, token) {
    const key = `${packId}:${token}`;
    if (this.rawCache.has(key)) {
      return Promise.resolve(this.rawCache.get(key));
    }
    if (this.rawInflight.has(key)) {
      return this.rawInflight.get(key);
    }
    if (!this._fetch) {
      return Promise.resolve(null);
    }

    const urls = getClipUrls(packId, token);
    const promise = (async () => {
      for (const url of urls) {
        try {
          const res = await this._fetch(url);
          if (!res || !res.ok) continue;
          const arrayBuf = await res.arrayBuffer();
          if (arrayBuf && arrayBuf.byteLength > 0) {
            this.rawCache.set(key, arrayBuf);
            return arrayBuf;
          }
        } catch {
          // Try next codec URL
        }
      }
      return null;
    })().finally(() => {
      this.rawInflight.delete(key);
    });

    this.rawInflight.set(key, promise);
    return promise;
  }

  _loadDecodedBuffer(packId, token) {
    const key = `${packId}:${token}`;
    if (this.bufferCache.has(key)) {
      return Promise.resolve(this.bufferCache.get(key));
    }
    if (this.decodeInflight.has(key)) {
      return this.decodeInflight.get(key);
    }

    const promise = (async () => {
      const raw = await this._fetchRawClip(packId, token);
      if (!raw) return null;
      const ctx = this._ensureCtx();
      if (!ctx || typeof ctx.decodeAudioData !== 'function') return null;
      try {
        // Slice a fresh copy because decodeAudioData detaches the passed ArrayBuffer
        const copy = raw.slice(0);
        const decoded = await ctx.decodeAudioData(copy);
        if (decoded) {
          this.bufferCache.set(key, decoded);
          return decoded;
        }
      } catch {
        // Decoding failed for this clip
      }
      return null;
    })().finally(() => {
      this.decodeInflight.delete(key);
    });

    this.decodeInflight.set(key, promise);
    return promise;
  }

  preloadPack(packId) {
    const pack = AUDIO_PACKS[packId];
    if (!pack) return;
    // Prefetch every token in the active pack via fetch() so playback never touches HTMLAudioElement
    for (const token of pack.tokens) {
      if (this.ctx) {
        this._loadDecodedBuffer(packId, token).catch(() => {});
      } else {
        this._fetchRawClip(packId, token).catch(() => {});
      }
    }
  }

  _playBuffer(buffer) {
    const ctx = this._ensureCtx();
    if (!ctx || !buffer || typeof ctx.createBufferSource !== 'function') return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this.voiceGain || ctx.destination);
      src.onended = () => {
        if (this.activeSource === src) {
          this.activeSource = null;
        }
      };
      this.activeSource = src;
      src.start(0);
      return true;
    } catch {
      return false;
    }
  }

  _playSynthFallbackTone(token) {
    // Pure Web Audio melodic fallback if offline audio clip could not be fetched/decoded.
    // Deliberately avoids HTMLAudioElement and window.speechSynthesis so background music
    // is NEVER ducked or interrupted!
    const ctx = this._ensureCtx();
    if (!ctx || typeof ctx.createOscillator !== 'function') return;
    try {
      let hash = 0;
      const str = String(token);
      for (let i = 0; i < str.length; i += 1) {
        hash = (hash * 31 + str.charCodeAt(i)) | 0;
      }
      const semitone = Math.abs(hash) % 12;
      const freq = 261.63 * Math.pow(2, semitone / 12);
      const now = ctx.currentTime || 0;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18 * this.mixConfig.voiceGain, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // Ignore fallback tone errors
    }
  }

  speakToken(packId, token) {
    if (!token) return;
    this.stopSpeech();
    const gen = ++this.speechGen;

    const key = `${packId}:${token}`;
    const cached = this.bufferCache.get(key);
    if (cached) {
      this._playBuffer(cached);
      return;
    }

    this._loadDecodedBuffer(packId, token).then((buffer) => {
      if (gen !== this.speechGen) return; // Superseded by a newer trial or stop()
      if (buffer) {
        this._playBuffer(buffer);
      } else {
        this._playSynthFallbackTone(token);
      }
    }).catch(() => {
      if (gen === this.speechGen) {
        this._playSynthFallbackTone(token);
      }
    });
  }

  playFeedbackCue(kind) {
    const ctx = this._ensureCtx();
    if (!ctx || typeof ctx.createOscillator !== 'function') return;
    try {
      const now = ctx.currentTime || 0;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const level = 0.06 * Math.max(0.25, Math.min(1.5, this.mixConfig.voiceGain));
      osc.type = kind === 'hit' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'hit' ? 660 : 195, now);
      if (kind === 'hit') {
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.085);
      } else {
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.11);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // Ignore audio errors
    }
  }

  stopSpeech() {
    this.speechGen += 1;
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.activeSource = null;
    }
  }

  stop() {
    this.sessionActive = false;
    this.stopSpeech();
    this._stopKeepAlive();
  }

  getDiagnostics() {
    return {
      engine: 'web-audio',
      mixMode: this.mixConfig.mixMode,
      voiceVolume: this.mixConfig.voiceVolume,
      audioSessionType: this._navigator?.audioSession?.type ?? null,
      contextState: this.ctx?.state ?? 'uninitialized',
      cachedRaw: this.rawCache.size,
      cachedBuffers: this.bufferCache.size,
      keepAliveActive: Boolean(this.keepAliveOsc),
      htmlAudioUsed: false,
      speechSynthesisUsed: false,
    };
  }
}

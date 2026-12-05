(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociVoice = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VOICE_NAMES = Object.freeze(['Kore', 'Zephyr', 'Charon', 'Puck']);
  const DEFAULT_VOICE_NAME = 'Kore';
  const MAX_CLIENT_CACHE = 120;
  const MAX_CONCURRENT_PREFETCH = 2;

  function scoreBrowserVoice(voice) {
    if (!voice || typeof voice.name !== 'string') return -100;
    const name = voice.name;
    const lang = String(voice.lang || '').toLowerCase();
    let score = 0;
    if (lang.startsWith('en')) score += 40;
    else return -50;

    if (lang === 'en-gb' || lang === 'en-au' || lang === 'en-ie') score += 8;
    if (lang === 'en-us') score += 6;

    if (/\b(natural|neural|premium|enhanced)\b/i.test(name)) score += 60;
    if (/\b(serena|samantha|ava|allison|moira|karen|martha|tessa|daniel|arthur|oliver|kate)\b/i.test(name)) score += 35;
    if (/google uk english female/i.test(name)) score += 45;
    if (/google us english/i.test(name)) score += 28;
    if (voice.localService) score += 4;
    if (/\b(espeak|zarvox|trinoids|bells|boing|bubbles|cellos|bad news|good news|albert|fred|ralph)\b/i.test(name)) score -= 80;
    return score;
  }

  function pickBestBrowserVoice(voices) {
    if (!Array.isArray(voices) || !voices.length) return null;
    let best = null;
    let bestScore = -Infinity;
    for (const v of voices) {
      const s = scoreBrowserVoice(v);
      if (s > bestScore) {
        bestScore = s;
        best = v;
      }
    }
    return bestScore > 0 ? best : null;
  }

  function studioPlaybackRate(rate) {
    const r = Number.isFinite(Number(rate)) ? Number(rate) : 0.9;
    return Math.max(0.84, Math.min(1.22, r / 0.9));
  }

  class VoiceGuide {
    constructor(options) {
      const cfg = options || {};
      const inBrowser = typeof window !== 'undefined';

      this._synth = cfg.speechSynthesis !== undefined
        ? cfg.speechSynthesis
        : (inBrowser && 'speechSynthesis' in window ? window.speechSynthesis : null);
      this._Utterance = cfg.SpeechSynthesisUtterance !== undefined
        ? cfg.SpeechSynthesisUtterance
        : (inBrowser && typeof window.SpeechSynthesisUtterance === 'function' ? window.SpeechSynthesisUtterance : null);

      this._fetch = cfg.fetch !== undefined
        ? cfg.fetch
        : (inBrowser && typeof window.fetch === 'function' ? window.fetch.bind(window) : null);
      this._Audio = cfg.Audio !== undefined
        ? cfg.Audio
        : (inBrowser && typeof window.Audio === 'function' ? window.Audio : null);
      this._URL = cfg.URL !== undefined
        ? cfg.URL
        : (inBrowser && window.URL && typeof window.URL.createObjectURL === 'function' ? window.URL : null);

      this.endpoint = typeof cfg.endpoint === 'string'
        ? cfg.endpoint
        : (this._fetch && this._Audio && this._URL ? '/api/tts' : '');
      this.statusEndpoint = typeof cfg.statusEndpoint === 'string'
        ? cfg.statusEndpoint
        : (cfg.fetch === undefined && this.endpoint === '/api/tts' ? '/api/tts/status' : '');
      this.mode = cfg.mode === 'stages' || cfg.mode === 'all' ? cfg.mode : 'off';
      this.rate = Number.isFinite(Number(cfg.rate)) ? Math.max(0.75, Math.min(1.15, Number(cfg.rate))) : 0.9;
      this.voiceName = VOICE_NAMES.includes(cfg.voiceName) ? cfg.voiceName : DEFAULT_VOICE_NAME;
      this.onStatus = typeof cfg.onStatus === 'function' ? cfg.onStatus : null;

      this._lastSpoken = '';
      this._playToken = 0;
      this._activeAudio = null;
      this._fadeTimer = 0;
      this._audioCache = new Map();
      this._inflight = new Map();
      this._prefetchQueue = [];
      this._activePrefetches = 0;
      this._studioRetryAfter = 0;
      this._studioAvailable = null; // null = unknown, true/false = probed
      this._studioProbePromise = null;
      this._lastEngine = 'idle';
    }

    isStudioEnabled() {
      return Boolean(this.endpoint && this._fetch && this._Audio && this._URL);
    }

    isSupported() {
      return Boolean(this.isStudioEnabled() || (this._synth && this._Utterance));
    }

    _emitStatus(engine, message) {
      this._lastEngine = engine;
      if (this.onStatus) {
        try { this.onStatus({ engine, message, voiceName: this.voiceName }); } catch (_) {}
      }
    }

    configure(options) {
      const cfg = options || {};
      if (cfg.mode === 'off' || cfg.mode === 'stages' || cfg.mode === 'all') this.mode = cfg.mode;
      if (Number.isFinite(Number(cfg.rate))) this.rate = Math.max(0.75, Math.min(1.15, Number(cfg.rate)));
      if (VOICE_NAMES.includes(cfg.voiceName) && cfg.voiceName !== this.voiceName) {
        this.voiceName = cfg.voiceName;
        this._studioRetryAfter = 0;
      }
      if (this.mode === 'off') this.stop();
    }

    unlock() {
      if (this._synth && typeof this._synth.getVoices === 'function') {
        try { this._synth.getVoices(); } catch (_) {}
      }
      if (this._Audio) {
        try {
          const primer = new this._Audio();
          primer.muted = true;
          primer.volume = 0;
          if (typeof primer.load === 'function') primer.load();
        } catch (_) {}
      }
    }

    _cacheKey(text, phase) {
      const cleanPhase = phase === 'inhale' || phase === 'exhale' ? phase : 'neutral';
      return `${this.voiceName}|${cleanPhase}|${text}`;
    }

    _cacheSet(key, url) {
      if (this._audioCache.has(key)) this._audioCache.delete(key);
      this._audioCache.set(key, url);
      while (this._audioCache.size > MAX_CLIENT_CACHE) {
        const oldestKey = this._audioCache.keys().next().value;
        const oldestUrl = this._audioCache.get(oldestKey);
        this._audioCache.delete(oldestKey);
        if (oldestUrl && this._URL && typeof this._URL.revokeObjectURL === 'function') {
          try { this._URL.revokeObjectURL(oldestUrl); } catch (_) {}
        }
      }
    }

    _ensureStudioAvailable() {
      if (!this.isStudioEnabled()) return Promise.resolve(false);
      if (Date.now() < this._studioRetryAfter) return Promise.resolve(false);
      if (!this.statusEndpoint) return Promise.resolve(true);
      if (this._studioAvailable === true) return Promise.resolve(true);
      if (this._studioAvailable === false) return Promise.resolve(false);
      if (this._studioProbePromise) return this._studioProbePromise;

      this._studioProbePromise = (async () => {
        try {
          const res = await this._fetch(this.statusEndpoint, { method: 'GET' });
          if (!res || !res.ok) {
            this._studioAvailable = false;
            this._studioRetryAfter = Date.now() + 60_000;
            return false;
          }
          const data = await res.json();
          const ok = Boolean(data && data.available);
          this._studioAvailable = ok;
          if (!ok) {
            this._studioRetryAfter = Date.now() + 60_000;
            this._emitStatus('device', 'Calm device voice active');
          } else {
            this._emitStatus('studio', `Studio voice ready (${this.voiceName})`);
          }
          return ok;
        } catch (_) {
          this._studioAvailable = false;
          this._studioRetryAfter = Date.now() + 60_000;
          return false;
        } finally {
          this._studioProbePromise = null;
        }
      })();
      return this._studioProbePromise;
    }

    _fetchStudioUrl(cleanText, phase) {
      if (!this.isStudioEnabled()) return Promise.resolve(null);
      if (Date.now() < this._studioRetryAfter) return Promise.resolve(null);

      const cleanPhase = phase === 'inhale' || phase === 'exhale' ? phase : 'neutral';
      const key = this._cacheKey(cleanText, cleanPhase);
      if (this._audioCache.has(key)) {
        const hit = this._audioCache.get(key);
        this._audioCache.delete(key);
        this._audioCache.set(key, hit);
        return Promise.resolve(hit);
      }
      if (this._inflight.has(key)) return this._inflight.get(key);

      const promise = (async () => {
        try {
          const available = await this._ensureStudioAvailable();
          if (!available) return null;
          const res = await this._fetch(this.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: cleanText,
              voice: this.voiceName,
              phase: cleanPhase
            })
          });
          if (!res || !res.ok) {
            if (res && (res.status === 503 || res.status === 429 || res.status >= 500)) {
              this._studioRetryAfter = Date.now() + 30_000;
            }
            return null;
          }
          const blob = await res.blob();
          if (!blob || !blob.size) return null;
          const objectUrl = this._URL.createObjectURL(blob);
          this._cacheSet(key, objectUrl);
          return objectUrl;
        } catch (_) {
          this._studioRetryAfter = Date.now() + 30_000;
          return null;
        } finally {
          this._inflight.delete(key);
        }
      })();

      this._inflight.set(key, promise);
      return promise;
    }

    _drainPrefetchQueue() {
      if (!this.isStudioEnabled() || Date.now() < this._studioRetryAfter) {
        this._prefetchQueue.length = 0;
        return;
      }
      while (this._activePrefetches < MAX_CONCURRENT_PREFETCH && this._prefetchQueue.length > 0) {
        const next = this._prefetchQueue.shift();
        const key = this._cacheKey(next.text, next.phase);
        if (this._audioCache.has(key) || this._inflight.has(key)) continue;
        this._activePrefetches++;
        this._fetchStudioUrl(next.text, next.phase).finally(() => {
          this._activePrefetches = Math.max(0, this._activePrefetches - 1);
          this._drainPrefetchQueue();
        });
      }
    }

    prefetch(items) {
      if (!this.isStudioEnabled() || !Array.isArray(items) || !items.length) return 0;
      if (Date.now() < this._studioRetryAfter) return 0;
      let queued = 0;
      for (const item of items) {
        const raw = typeof item === 'string' ? item : item && item.text;
        const phase = typeof item === 'object' && item ? item.phase : 'neutral';
        const clean = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
        if (!clean) continue;
        const key = this._cacheKey(clean, phase);
        if (this._audioCache.has(key) || this._inflight.has(key)) continue;
        if (this._prefetchQueue.some(q => this._cacheKey(q.text, q.phase) === key)) continue;
        this._prefetchQueue.push({ text: clean, phase: phase || 'neutral' });
        queued++;
      }
      if (this._prefetchQueue.length > 24) {
        this._prefetchQueue.length = 24;
      }
      this._drainPrefetchQueue();
      return queued;
    }

    _stopAudioElement() {
      if (this._fadeTimer) {
        clearInterval(this._fadeTimer);
        this._fadeTimer = 0;
      }
      const prev = this._activeAudio;
      this._activeAudio = null;
      if (!prev) return;
      try {
        // Soft quick fade to avoid any click or pop when pausing or advancing
        if (!prev.paused && typeof prev.volume === 'number' && prev.volume > 0.05) {
          let vol = prev.volume;
          const fading = prev;
          const stepTimer = setInterval(() => {
            vol = Math.max(0, vol - 0.24);
            try { fading.volume = vol; } catch (_) {}
            if (vol <= 0.01) {
              clearInterval(stepTimer);
              try { fading.pause(); fading.currentTime = 0; } catch (_) {}
            }
          }, 22);
        } else {
          prev.pause();
          prev.currentTime = 0;
        }
      } catch (_) {}
    }

    _playStudioUrl(url, token) {
      if (token !== this._playToken || !url || !this._Audio) return false;
      try {
        const audio = new this._Audio(url);
        audio.preload = 'auto';
        audio.volume = 0.94;
        if ('preservesPitch' in audio) audio.preservesPitch = true;
        if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = true;
        audio.playbackRate = studioPlaybackRate(this.rate);
        this._activeAudio = audio;
        const playResult = audio.play();
        if (playResult && typeof playResult.catch === 'function') {
          playResult.catch(() => {
            // Autoplay blocked or decoding failed; keep silent fail-safe
          });
        }
        this._emitStatus('studio', `Studio voice active (${this.voiceName})`);
        return true;
      } catch (_) {
        return false;
      }
    }

    _speakLocal(clean) {
      if (!this._synth || !this._Utterance) return false;
      try {
        this._synth.cancel();
        const utterance = new this._Utterance(clean);
        if (typeof this._synth.getVoices === 'function') {
          const best = pickBestBrowserVoice(this._synth.getVoices());
          if (best) utterance.voice = best;
        }
        utterance.rate = this.rate;
        utterance.pitch = 0.96;
        utterance.volume = 0.92;
        this._lastSpoken = clean;
        this._synth.speak(utterance);
        this._emitStatus('device', 'Calm device voice active');
        return true;
      } catch (_) {
        return false;
      }
    }

    speak(text, options) {
      const opts = options || {};
      if (!this.isSupported()) return false;
      const clean = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
      if (!clean) return false;
      if (!opts.force && this.mode === 'off') return false;

      const phase = opts.phase === 'inhale' || opts.phase === 'exhale' ? opts.phase : 'neutral';
      const token = ++this._playToken;
      this._lastSpoken = clean;
      this._stopAudioElement();
      if (this._synth) {
        try { this._synth.cancel(); } catch (_) {}
      }

      // Studio Gemini TTS path (browser with /api/tts)
      if (this.isStudioEnabled() && Date.now() >= this._studioRetryAfter) {
        const key = this._cacheKey(clean, phase);
        const cachedUrl = this._audioCache.get(key);
        if (cachedUrl) {
          this._audioCache.delete(key);
          this._audioCache.set(key, cachedUrl);
          return this._playStudioUrl(cachedUrl, token);
        }

        // Not cached yet: fetch studio WAV with short timeout, falling back smoothly if needed
        let settled = false;
        const fallbackTimer = setTimeout(() => {
          if (!settled && token === this._playToken) {
            settled = true;
            this._speakLocal(clean);
          }
        }, 1800);

        this._fetchStudioUrl(clean, phase).then(url => {
          clearTimeout(fallbackTimer);
          if (settled || token !== this._playToken) return;
          settled = true;
          if (url) {
            this._playStudioUrl(url, token);
          } else {
            this._speakLocal(clean);
          }
        });
        return true;
      }

      return this._speakLocal(clean);
    }

    announceStage(stepTitle, promptText, options) {
      if (this.mode === 'off') return false;
      const parts = [stepTitle, promptText].filter(Boolean);
      return this.speak(parts.join('. '), { phase: 'inhale', ...(options || {}) });
    }

    announceCue(promptText, phase) {
      if (this.mode !== 'all') return false;
      return this.speak(promptText, { phase: phase || 'neutral' });
    }

    test() {
      return this.speak('Breathe in gently. Picture a brand-new place around you.', {
        force: true,
        phase: 'inhale'
      });
    }

    stop() {
      this._playToken++;
      this._lastSpoken = '';
      this._stopAudioElement();
      if (!this._synth) return;
      try { this._synth.cancel(); } catch (_) {}
    }

    dispose() {
      this.stop();
      if (this._URL && typeof this._URL.revokeObjectURL === 'function') {
        for (const url of this._audioCache.values()) {
          try { this._URL.revokeObjectURL(url); } catch (_) {}
        }
      }
      this._audioCache.clear();
      this._inflight.clear();
      this._prefetchQueue.length = 0;
    }
  }

  return Object.freeze({
    VoiceGuide,
    VOICE_NAMES,
    DEFAULT_VOICE_NAME,
    pickBestBrowserVoice,
    studioPlaybackRate
  });
});

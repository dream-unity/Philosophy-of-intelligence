// Authentic Audio Engine for N-tropy
// Plays pre-recorded local Opus/MP3 voice packs from ./audio/<pack>/<token>.*
// with graceful Web Speech API fallback and subtle Web Audio feedback cues.

import { AUDIO_PACKS } from './engine.mjs';

export class NtropyAudioEngine {
  constructor() {
    this.ctx = null;
    this.activeEl = null;
    this.cache = new Map();
    this.preferOpus = this._canPlayOpus();
  }

  _canPlayOpus() {
    try {
      const a = document.createElement('audio');
      return Boolean(a.canPlayType && a.canPlayType('audio/ogg; codecs=opus'));
    } catch {
      return false;
    }
  }

  _ensureCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) {
        try {
          this.ctx = new Ctor();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _getClipUrl(packId, token) {
    const pack = AUDIO_PACKS[packId] || AUDIO_PACKS.LettersM1;
    const ext = this.preferOpus ? 'opus' : 'mp3';
    return `./audio/${pack.dir}/${encodeURIComponent(token)}.${ext}`;
  }

  preloadPack(packId) {
    const pack = AUDIO_PACKS[packId];
    if (!pack || typeof Audio === 'undefined') return;
    for (const token of pack.tokens.slice(0, 12)) {
      const key = `${packId}:${token}`;
      if (this.cache.has(key)) continue;
      const el = new Audio(this._getClipUrl(packId, token));
      el.preload = 'auto';
      this.cache.set(key, el);
    }
  }

  speakToken(packId, token) {
    if (!token) return;
    this.stopSpeech();

    const key = `${packId}:${token}`;
    let el = this.cache.get(key);
    if (!el && typeof Audio !== 'undefined') {
      el = new Audio(this._getClipUrl(packId, token));
      el.preload = 'auto';
      this.cache.set(key, el);
    }

    if (el) {
      try {
        el.currentTime = 0;
        this.activeEl = el;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => this._fallbackSpeak(token));
        }
        return;
      } catch {
        // Fall through to speech synthesis
      }
    }
    this._fallbackSpeak(token);
  }

  _fallbackSpeak(token) {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(token));
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis failures in headless environments
    }
  }

  playFeedbackCue(kind) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'hit' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'hit' ? 660 : 195, now);
      if (kind === 'hit') {
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.085);
      } else {
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.11);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.01);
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
    if (this.activeEl) {
      try {
        this.activeEl.pause();
        this.activeEl.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeEl = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  stop() {
    this.stopSpeech();
  }
}

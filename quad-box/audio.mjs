import { AUDIO_SETS } from './engine.mjs';

export class QuadAudioEngine {
  constructor() {
    this.ctx = null;
    this.voices = [];
    this._loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this._loadVoices());
    }
  }

  _loadVoices() {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      this.voices = window.speechSynthesis.getVoices() || [];
    } catch {
      this.voices = [];
    }
  }

  _ensureAudioContext() {
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio context errors in restricted environments
    }
  }

  _pickVoice(profile) {
    const enVoices = this.voices.filter((v) => /^en/i.test(v.lang));
    if (!enVoices.length) return null;
    const isFemale = profile.startsWith('female');
    const isMale = profile.startsWith('male');
    const idx = Number(profile.split('-')[1] || 1) - 1;

    if (isFemale) {
      const f = enVoices.filter((v) => /female|samantha|victoria|karen|moira|tessa|zira|google uk english female|aria|jenny/i.test(v.name));
      if (f.length) return f[idx % f.length];
    }
    if (isMale) {
      const m = enVoices.filter((v) => /male|daniel|alex|fred|david|mark|google uk english male|guy/i.test(v.name));
      if (m.length) return m[idx % m.length];
    }
    return enVoices[Math.max(0, idx) % enVoices.length];
  }

  speakToken(audioSetName, tokenIndex) {
    const set = AUDIO_SETS[audioSetName] || AUDIO_SETS['Letters M1'];
    const token = set.items[tokenIndex % set.items.length];
    if (!token) return;

    let spoken = false;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (!this.voices.length) this._loadVoices();
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(token);
        utter.lang = 'en-US';
        utter.pitch = set.pitch;
        utter.rate = set.rate;
        utter.volume = 0.95;
        const voice = this._pickVoice(set.voice);
        if (voice) utter.voice = voice;
        window.speechSynthesis.speak(utter);
        spoken = this.voices.length > 0;
      }
    } catch {
      spoken = false;
    }

    // Distinct pitch-mapped harmonic chime fallback if system speech voices are absent
    if (!spoken) {
      this._playFallbackTone(tokenIndex, set.items.length);
    }
  }

  _playFallbackTone(index, poolSize) {
    this._ensureAudioContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      // Pentatonic-spaced distinct frequencies for clear auditory discrimination
      const freqs = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqs[index % Math.min(freqs.length, Math.max(1, poolSize))], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    } catch {
      // Ignore
    }
  }

  playFeedbackCue(kind) {
    this._ensureAudioContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = kind === 'hit' ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'hit' ? 660 : 190, now);
      if (kind === 'hit') {
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      } else {
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.11);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(kind === 'hit' ? 0.06 : 0.045, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // Ignore
    }
  }

  stop() {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore
    }
  }
}

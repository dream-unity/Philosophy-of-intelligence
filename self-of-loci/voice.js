(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociVoice = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  class VoiceGuide {
    constructor(options) {
      const cfg = options || {};
      this._synth = cfg.speechSynthesis !== undefined
        ? cfg.speechSynthesis
        : (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);
      this._Utterance = cfg.SpeechSynthesisUtterance !== undefined
        ? cfg.SpeechSynthesisUtterance
        : (typeof window !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function' ? window.SpeechSynthesisUtterance : null);
      this.mode = 'off'; // 'off' | 'stages' | 'all'
      this.rate = 0.9;
      this._lastSpoken = '';
    }

    isSupported() {
      return Boolean(this._synth && this._Utterance);
    }

    configure(options) {
      const cfg = options || {};
      if (cfg.mode === 'off' || cfg.mode === 'stages' || cfg.mode === 'all') this.mode = cfg.mode;
      if (Number.isFinite(Number(cfg.rate))) this.rate = Math.max(0.75, Math.min(1.15, Number(cfg.rate)));
      if (this.mode === 'off') this.stop();
    }

    speak(text, options) {
      const opts = options || {};
      if (!this.isSupported()) return false;
      const clean = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
      if (!clean) return false;
      if (!opts.force && this.mode === 'off') return false;
      try {
        this._synth.cancel();
        const utterance = new this._Utterance(clean);
        utterance.rate = this.rate;
        utterance.pitch = 0.98;
        utterance.volume = 0.92;
        this._lastSpoken = clean;
        this._synth.speak(utterance);
        return true;
      } catch (_) {
        return false;
      }
    }

    announceStage(stepTitle, promptText) {
      if (this.mode === 'off') return false;
      const parts = [stepTitle, promptText].filter(Boolean);
      return this.speak(parts.join('. '));
    }

    announceCue(promptText) {
      if (this.mode !== 'all') return false;
      return this.speak(promptText);
    }

    test() {
      return this.speak('Stage transition. Notice where you are now, and let your breathing stay comfortable.', { force: true });
    }

    stop() {
      this._lastSpoken = '';
      if (!this._synth) return;
      try { this._synth.cancel(); } catch (_) {}
    }
  }

  return Object.freeze({ VoiceGuide });
});

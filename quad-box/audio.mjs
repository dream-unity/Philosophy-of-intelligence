// Real Quad Box audio playback engine using bundled .opus / .mp3 voice clips.
// Preloads the active audioSource pool and cleanly cancels on session stop.

import { getAudioPool } from './engine.mjs';

export class QuadAudioPlayer {
  constructor() {
    this.cache = new Map();
    this.activeElements = new Set();
    this.preferMp3 = /iP(ad|hone|od)/.test(navigator.userAgent);
  }

  _buildUrl(token, ext) {
    return `./audio/${token}.${ext}`;
  }

  _createAudio(token) {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = this._buildUrl(token, this.preferMp3 ? 'mp3' : 'opus');
    audio.addEventListener('error', () => {
      if (!audio.dataset.fallbackTried) {
        audio.dataset.fallbackTried = '1';
        audio.src = this._buildUrl(token, this.preferMp3 ? 'opus' : 'mp3');
      }
    });
    return audio;
  }

  preload(token) {
    if (!this.cache.has(token)) {
      this.cache.set(token, this._createAudio(token));
    }
  }

  cacheAudioSource(audioSource) {
    for (const token of getAudioPool(audioSource)) {
      this.preload(token);
    }
  }

  play(token) {
    if (!token) return Promise.resolve();
    this.preload(token);
    const base = this.cache.get(token);
    const node = base ? base.cloneNode(true) : this._createAudio(token);
    node.volume = 1;
    this.activeElements.add(node);

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(guard);
        this.activeElements.delete(node);
        resolve();
      };

      // Safety guard so muted/headless environments never stall the trial loop
      const guard = window.setTimeout(done, 1800);
      node.addEventListener('ended', done, { once: true });
      node.addEventListener('error', done, { once: true });

      try {
        const playPromise = node.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(done);
        }
      } catch {
        done();
      }
    });
  }

  stopAll() {
    for (const node of this.activeElements) {
      try {
        node.pause();
        node.currentTime = 0;
      } catch {
        // Ignore stop errors
      }
    }
    this.activeElements.clear();
  }
}

// Single-Patient Live ECG & Countdown Monitor for Climb the Ladder.
// Renders ONE acute trauma patient's live ECG trace, BPM, urgency drain bar,
// and single countdown clock (or calm untimed trace when No Timer is chosen).

export class LadderPatientMonitor {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.rafId = null;
    this.lastTs = 0;
    this.ecgPhase = 0;
    this.urgency = 0; // 0 = calm teal, 0.5+ = amber, 0.78+ = critical red
    this.baseBpm = 88;
    this.status = 'active'; // 'active' | 'hold' | 'untimed' | 'saved' | 'lost'
    this.paused = false;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  attach(canvas, { baseBpm = 88, status = 'active', urgency = 0 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.baseBpm = baseBpm;
    this.status = status;
    this.urgency = Math.max(0, Math.min(1, urgency));
    this.paused = false;
    this._syncSize();
    this.render();
    this._ensureLoop();
  }

  detach() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas = null;
    this.ctx = null;
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      this.lastTs = performance.now();
    }
  }

  updateState({ urgency, status } = {}) {
    if (typeof urgency === 'number' && Number.isFinite(urgency)) {
      this.urgency = Math.max(0, Math.min(1, urgency));
    }
    if (status) {
      this.status = status;
    }
    this.render();
  }

  currentBpm() {
    if (this.status === 'lost') return 0;
    if (this.status === 'saved') return Math.max(68, this.baseBpm - 10);
    if (this.status === 'untimed' || this.status === 'hold') return this.baseBpm;
    return Math.round(this.baseBpm + this.urgency * 54);
  }

  strokeColor() {
    if (this.status === 'lost') return '#ef4444';
    if (this.status === 'saved') return '#2dd4bf';
    if (this.status === 'untimed') return '#2dd4bf';
    if (this.status === 'hold') return this.urgency >= 0.78 ? '#f59e0b' : '#38bdf8';
    if (this.urgency >= 0.78) return '#ef4444';
    if (this.urgency >= 0.48) return '#f59e0b';
    return '#2dd4bf';
  }

  _syncSize() {
    if (!this.canvas) return false;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 8) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this._cssW = rect.width;
    this._cssH = rect.height;
    this._dpr = dpr;
    return true;
  }

  _ensureLoop() {
    if (this.rafId || !this.canvas) return;
    this.lastTs = performance.now();
    const tick = (ts) => {
      if (!this.canvas || !this.canvas.isConnected) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (!this.paused && !this.reducedMotion) {
        const rate =
          this.status === 'lost'
            ? 0.9
            : this.status === 'active'
              ? 1.85 + this.urgency * 2.6
              : 1.45;
        this.ecgPhase += dt * rate;
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _ecgSample(cyclePhase) {
    if (this.status === 'lost') return 0; // cardiac flatline on patient loss
    const p = ((cyclePhase % 1) + 1) % 1;
    // Authentic P-QRS-T complex shape
    if (p > 0.1 && p < 0.19) {
      return -0.16 * Math.sin(((p - 0.1) / 0.09) * Math.PI);
    }
    if (p >= 0.24 && p < 0.27) {
      return 0.22 * ((p - 0.24) / 0.03);
    }
    if (p >= 0.27 && p < 0.31) {
      return 0.22 - 1.22 * ((p - 0.27) / 0.04);
    }
    if (p >= 0.31 && p < 0.35) {
      return -1.0 + 1.32 * ((p - 0.31) / 0.04);
    }
    if (p >= 0.35 && p < 0.38) {
      return 0.32 * (1 - (p - 0.35) / 0.03);
    }
    if (p > 0.48 && p < 0.64) {
      return -0.26 * Math.sin(((p - 0.48) / 0.16) * Math.PI);
    }
    return 0;
  }

  render() {
    if (!this.ctx || !this.canvas) return;
    if (!this._syncSize()) return;
    const ctx = this.ctx;
    const w = this._cssW;
    const h = this._cssH;
    const dpr = this._dpr || 1;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle clinical grid baseline
    const midY = h * 0.56;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, Math.round(midY) + 0.5);
    ctx.lineTo(w, Math.round(midY) + 0.5);
    ctx.stroke();

    const color = this.strokeColor();
    const amp = h * 0.38;
    const cycles = Math.max(2.2, w / 92);
    const step = 2;

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = 0; x <= w; x += step) {
      const t = (x / w) * cycles - this.ecgPhase;
      const y = midY + this._ecgSample(t) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Glowing leading pulse dot at right edge
    const endT = cycles - this.ecgPhase;
    const endY = midY + this._ecgSample(endT) * amp;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(w - 3, endY, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

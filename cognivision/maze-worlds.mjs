/**
 * MazeVision v5 — N-tropy-Caliber 3D Morphing Manifolds, 16 Living Worlds & Web Audio Synth.
 *
 * Pure Canvas2D + Analytic 3D Perspective Projection (zero WebGL stalls, 60fps everywhere).
 * Supports interactive 3D surface shockwave ripples triggered by gameplay events.
 */

const TAU = Math.PI * 2;

export const MANIFOLDS = Object.freeze([
  Object.freeze({ id: 0, name: 'Sunlit Ripple', kidFriendly: true }),
  Object.freeze({ id: 1, name: 'Ocean Swell', kidFriendly: false }),
  Object.freeze({ id: 2, name: 'Orbital Plane', kidFriendly: false }),
  Object.freeze({ id: 3, name: 'Hyperbolic Saddle', kidFriendly: false }),
  Object.freeze({ id: 4, name: 'Toroidal Arch', kidFriendly: false }),
  Object.freeze({ id: 5, name: 'Vortex Twirl', kidFriendly: false }),
  Object.freeze({ id: 6, name: 'Floating Pavilion', kidFriendly: true }),
  Object.freeze({ id: 7, name: 'Prism Facet', kidFriendly: false }),
  Object.freeze({ id: 8, name: 'Gravity Well', kidFriendly: false }),
  Object.freeze({ id: 9, name: 'Harmonic Ribbon', kidFriendly: false }),
  Object.freeze({ id: 10, name: 'Gyroscopic Gimbal', kidFriendly: false }),
  Object.freeze({ id: 11, name: 'Quantum Procedural', kidFriendly: false }),
]);

export const WORLDS = Object.freeze([
  // Kid-friendly luminous worlds (indices 0, 1, 5, 9, 13) + rich Prism-Obsidian N-tropy worlds
  { id: 0, name: 'Sunlit Meadow', bg0: '#0d2226', bg1: '#153a3d', bg2: '#091518', accent: '#4de8b0', accent2: '#ffd166', wall: '#66f2c7', floor: 'rgba(28, 72, 74, 0.56)', motes: 'fireflies' },
  { id: 1, name: 'Coral Lagoon', bg0: '#0b1e30', bg1: '#123852', bg2: '#07131f', accent: '#38e4ff', accent2: '#ff8a65', wall: '#5be9ff', floor: 'rgba(22, 66, 94, 0.56)', motes: 'bubbles' },
  { id: 2, name: 'Obsidian Aurora', bg0: '#090d1a', bg1: '#141e38', bg2: '#050811', accent: '#48f5c8', accent2: '#9a7bff', wall: '#5ef2d6', floor: 'rgba(20, 32, 60, 0.58)', motes: 'aurora' },
  { id: 3, name: 'Bioluminescent Trench', bg0: '#05121d', bg1: '#0a263a', bg2: '#030a12', accent: '#00f0ff', accent2: '#48ff9b', wall: '#32ecff', floor: 'rgba(11, 40, 62, 0.6)', motes: 'spores' },
  { id: 4, name: 'Prism Nebula', bg0: '#120a24', bg1: '#241446', bg2: '#090514', accent: '#c084fc', accent2: '#38bdf8', wall: '#d8b4fe', floor: 'rgba(38, 22, 72, 0.56)', motes: 'nebula' },
  { id: 5, name: 'Starlight Orchard', bg0: '#101830', bg1: '#1e2c54', bg2: '#090e1e', accent: '#ffd166', accent2: '#6ee7b7', wall: '#fde08d', floor: 'rgba(32, 46, 86, 0.56)', motes: 'stars' },
  { id: 6, name: 'Copper Clockwork', bg0: '#1a110b', bg1: '#2e1d12', bg2: '#0e0906', accent: '#f59e0b', accent2: '#38bdf8', wall: '#fbbf24', floor: 'rgba(54, 34, 20, 0.58)', motes: 'rings' },
  { id: 7, name: 'Glacial Crystal', bg0: '#0a1826', bg1: '#15314a', bg2: '#060f19', accent: '#7dd3fc', accent2: '#e0f2fe', wall: '#93c5fd', floor: 'rgba(22, 54, 82, 0.56)', motes: 'shards' },
  { id: 8, name: 'Solar Corona', bg0: '#1c0c10', bg1: '#35161e', bg2: '#100609', accent: '#fb923c', accent2: '#fde047', wall: '#fdba74', floor: 'rgba(60, 24, 32, 0.58)', motes: 'embers' },
  { id: 9, name: 'Amber Lanterns', bg0: '#191410', bg1: '#2d2219', bg2: '#0d0a08', accent: '#fbbf24', accent2: '#34d399', wall: '#fcd34d', floor: 'rgba(52, 40, 28, 0.56)', motes: 'lanterns' },
  { id: 10, name: 'Quantum Lattice', bg0: '#081018', bg1: '#102234', bg2: '#04090e', accent: '#22d3ee', accent2: '#f472b6', wall: '#67e8f9', floor: 'rgba(18, 38, 56, 0.6)', motes: 'grid' },
  { id: 11, name: 'Emerald Canopy', bg0: '#071a14', bg1: '#0f3327', bg2: '#040e0b', accent: '#34d399', accent2: '#a7f3d0', wall: '#6ee7b7', floor: 'rgba(16, 54, 42, 0.58)', motes: 'fireflies' },
  { id: 12, name: 'Amethyst Drift', bg0: '#150b21', bg1: '#29153f', bg2: '#0b0613', accent: '#e879f9', accent2: '#38bdf8', wall: '#f0abfc', floor: 'rgba(46, 24, 68, 0.56)', motes: 'nebula' },
  { id: 13, name: 'Sky Garden', bg0: '#0c1f2e', bg1: '#183b56', bg2: '#07131e', accent: '#5eead4', accent2: '#fde047', wall: '#99f6e4', floor: 'rgba(26, 62, 88, 0.55)', motes: 'stars' },
  { id: 14, name: 'Horizon Dusk', bg0: '#161124', bg1: '#2a1f42', bg2: '#0b0814', accent: '#fb7185', accent2: '#60a5fa', wall: '#fda4af', floor: 'rgba(46, 34, 70, 0.58)', motes: 'aurora' },
  { id: 15, name: 'Obsidian Velvet', bg0: '#090b12', bg1: '#141928', bg2: '#05060a', accent: '#38f2c2', accent2: '#fbbf24', wall: '#5ef2d6', floor: 'rgba(22, 28, 46, 0.62)', motes: 'rings' },
]);

export function getWorld(worldId = 0) {
  const idx = ((Number(worldId) || 0) % WORLDS.length + WORLDS.length) % WORLDS.length;
  return WORLDS[idx];
}

export function createProceduralParams(seed = 1337) {
  let s = (Number(seed) >>> 0) || 0x9e3779b9;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    fx: 1.3 + next() * 2.1,
    fy: 1.3 + next() * 2.1,
    wx: 0.7 + next() * 1.1,
    wy: 0.6 + next() * 1.0,
    phase: next() * TAU,
    twist: (next() - 0.5) * 0.24,
    tiltX: (next() - 0.5) * 0.24,
    tiltY: (next() - 0.5) * 0.22,
    dome: (next() - 0.5) * 0.22,
  };
}

/**
 * Project normalized grid coordinate (u, v) in [-1, 1] onto 2D viewport pixel (x, y, depth, scale)
 * through a living 3D morphing manifold + optional live gameplay shockwave ripples.
 */
export function projectManifoldPoint(u, v, t, presentation, viewport, ripples = null, motionScale = 1) {
  const amp = (presentation?.morphAmplitude ?? 0.35) * motionScale;
  const mId = ((presentation?.manifoldId ?? 0) % 12 + 12) % 12;

  let x = u;
  let y = v;
  let z = 0;

  if (amp > 0.001) {
    const r = Math.hypot(u, v);
    const angle = Math.atan2(v, u);
    let pitch = 0;
    let roll = 0;
    let yaw = 0;

    switch (mId) {
      case 0: // Sunlit Ripple (gentle harmonic breath)
        z = Math.sin(u * 2.3 + t * 1.35) * Math.cos(v * 2.1 - t * 1.1) * 0.14 * amp;
        pitch = Math.sin(t * 0.65) * 0.12 * amp;
        roll = Math.cos(t * 0.55) * 0.08 * amp;
        break;
      case 1: // Ocean Swell
        z = (Math.sin(u * 2.6 + t * 1.55) * 0.16 + Math.cos(v * 2.2 - t * 1.2) * 0.13) * amp;
        pitch = 0.16 * amp + Math.sin(t * 0.7) * 0.1 * amp;
        roll = Math.cos(t * 0.55) * 0.12 * amp;
        break;
      case 2: // Orbital Plane
        pitch = Math.sin(t * 0.72) * 0.22 * amp;
        roll = Math.cos(t * 0.62) * 0.2 * amp;
        yaw = Math.sin(t * 0.44) * 0.09 * amp;
        z = Math.cos(r * 2.8 - t * 1.6) * 0.12 * amp;
        break;
      case 3: // Hyperbolic Saddle
        z = (u * u - v * v) * 0.24 * Math.sin(t * 0.95) * amp + Math.sin((u + v) * 2.0 + t * 1.3) * 0.08 * amp;
        pitch = 0.14 * amp;
        roll = Math.sin(t * 0.5) * 0.12 * amp;
        break;
      case 4: // Toroidal Arch
        z = (Math.cos(u * 1.45) * 0.22 + Math.cos(v * 1.35) * 0.14) * (0.65 + 0.35 * Math.sin(t * 1.1)) * amp;
        pitch = 0.18 * amp + Math.cos(t * 0.6) * 0.08 * amp;
        break;
      case 5: // Vortex Twirl
        {
          const tw = Math.sin(t * 0.85) * 0.15 * amp * (1 - r * 0.35);
          const ca = Math.cos(tw);
          const sa = Math.sin(tw);
          x = u * ca - v * sa;
          y = u * sa + v * ca;
          z = Math.sin(r * 3.6 - t * 2.1 + angle * 2) * 0.11 * amp;
          pitch = 0.12 * amp;
        }
        break;
      case 6: // Floating Pavilion (gentle levitation)
        z = (0.08 * Math.sin(t * 1.1) + 0.06 * Math.cos((u - v) * 1.8 + t * 0.9)) * amp;
        pitch = 0.11 * amp + Math.sin(t * 0.55) * 0.06 * amp;
        roll = Math.cos(t * 0.45) * 0.06 * amp;
        break;
      case 7: // Prism Facet
        z = (Math.abs(u) + Math.abs(v) - 0.85) * -0.18 * Math.cos(t * 0.9) * amp + Math.sin(u * 3 - v * 2 + t * 1.4) * 0.07 * amp;
        pitch = 0.15 * amp;
        yaw = Math.sin(t * 0.5) * 0.08 * amp;
        break;
      case 8: // Gravity Well
        z = (-0.28 * Math.exp(-r * r * 1.7) * (0.7 + 0.3 * Math.sin(t * 1.5)) + 0.08 * Math.sin(r * 4.5 - t * 2.2)) * amp;
        pitch = 0.2 * amp;
        roll = Math.sin(t * 0.52) * 0.1 * amp;
        break;
      case 9: // Harmonic Ribbon
        z = Math.sin((u * 1.9 + v * 1.9) * 1.4 - t * 1.8) * 0.17 * amp;
        pitch = Math.cos(t * 0.65) * 0.16 * amp;
        roll = Math.sin(t * 0.58) * 0.14 * amp;
        break;
      case 10: // Gyroscopic Gimbal
        pitch = Math.sin(t * 0.88) * 0.24 * amp;
        roll = Math.cos(t * 0.74) * 0.22 * amp;
        yaw = Math.sin(t * 0.48) * 0.1 * amp;
        z = Math.sin(u * 2.2 - t * 1.2) * Math.sin(v * 2.2 + t * 1.1) * 0.1 * amp;
        break;
      default: { // 11: Procedural Quantum Manifold
        const p = presentation?._proc || (presentation && (presentation._proc = createProceduralParams(presentation.proceduralSeed))) || createProceduralParams(1337);
        z = (
          Math.sin(u * p.fx + t * p.wx + p.phase) * 0.12
          + Math.cos(v * p.fy - t * p.wy) * 0.12
          + (1 - r * r) * p.dome
        ) * amp;
        const tw = Math.sin(t * 0.72 + p.phase) * p.twist * amp;
        const ca = Math.cos(tw);
        const sa = Math.sin(tw);
        x = u * ca - v * sa;
        y = u * sa + v * ca;
        pitch = p.tiltX * Math.sin(t * 0.6 + p.phase) * amp + 0.12 * amp;
        roll = p.tiltY * Math.cos(t * 0.52) * amp;
        break;
      }
    }

    // Apply live gameplay shockwave ripples directly to the 3D manifold elevation
    if (ripples && ripples.length) {
      for (let i = 0; i < ripples.length; i += 1) {
        const rp = ripples[i];
        const age = t - rp.birth;
        if (age < 0 || age > 1.35) continue;
        const dist = Math.hypot(u - rp.u, v - rp.v);
        const radius = age * 2.35;
        const band = Math.exp(-Math.pow((dist - radius) * 5.2, 2));
        const decay = (1 - age / 1.35);
        z += band * decay * rp.strength * 0.24;
      }
    }

    // 3D rotation (yaw, pitch, roll)
    if (yaw) {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const nx = x * cy - y * sy;
      const ny = x * sy + y * cy;
      x = nx;
      y = ny;
    }
    if (pitch) {
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const ny = y * cp - z * sp;
      const nz = y * sp + z * cp;
      y = ny;
      z = nz;
    }
    if (roll) {
      const cr = Math.cos(roll);
      const sr = Math.sin(roll);
      const nx = x * cr + z * sr;
      const nz = -x * sr + z * cr;
      x = nx;
      z = nz;
    }
  } else if (ripples && ripples.length) {
    // Even in flat/calm mode, give tiny subtle ripple elevation for tactile feel
    for (let i = 0; i < ripples.length; i += 1) {
      const rp = ripples[i];
      const age = t - rp.birth;
      if (age < 0 || age > 0.9) continue;
      const dist = Math.hypot(u - rp.u, v - rp.v);
      const band = Math.exp(-Math.pow((dist - age * 2.1) * 5.5, 2));
      z += band * (1 - age / 0.9) * rp.strength * 0.08;
    }
  }

  // Perspective camera projection (keep framing clean & crisp so the entire board always fits inside viewport)
  const camDist = 3.55;
  const persp = camDist / Math.max(1.4, camDist - z);
  const px = viewport.cx + x * viewport.half * persp;
  const py = viewport.cy + y * viewport.half * persp;
  return { x: px, y: py, z, scale: persp };
}

/**
 * Draw living 60fps world atmosphere backdrop with zero per-frame allocations.
 */
export function drawWorldBackdrop(ctx, width, height, t, world, motionScale = 1) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const rad = Math.hypot(cx, cy);

  // Rich radial atmosphere gradient
  const grad = ctx.createRadialGradient(
    cx + Math.sin(t * 0.35 * motionScale) * width * 0.09,
    cy + Math.cos(t * 0.28 * motionScale) * height * 0.08,
    rad * 0.06,
    cx,
    cy,
    rad * 1.05,
  );
  grad.addColorStop(0, world.bg1);
  grad.addColorStop(0.58, world.bg0);
  grad.addColorStop(1, world.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const phase = t * motionScale;

  // Ambient living kinetic motif per world type
  ctx.save();
  if (world.motes === 'aurora') {
    for (let band = 0; band < 3; band += 1) {
      ctx.beginPath();
      const baseY = height * (0.24 + band * 0.26);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= width; x += width / 12) {
        const y = baseY + Math.sin(x * 0.008 + phase * (0.55 + band * 0.2) + band * 1.7) * (28 + band * 10);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = band % 2 === 0 ? `${world.accent}1f` : `${world.accent2}1a`;
      ctx.lineWidth = 34 - band * 6;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  } else if (world.motes === 'rings') {
    for (let i = 0; i < 4; i += 1) {
      const r = Math.min(width, height) * (0.22 + i * 0.13) + Math.sin(phase * 0.7 + i) * 7;
      ctx.beginPath();
      ctx.arc(cx, cy, r, phase * (0.14 - i * 0.03), phase * (0.14 - i * 0.03) + Math.PI * 1.45);
      ctx.strokeStyle = i % 2 === 0 ? `${world.accent}22` : `${world.accent2}1a`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  } else if (world.motes === 'grid') {
    ctx.strokeStyle = `${world.accent}14`;
    ctx.lineWidth = 1;
    const step = Math.max(36, Math.min(width, height) / 10);
    const offset = (phase * 14) % step;
    for (let x = offset; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = offset; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (world.motes === 'nebula') {
    for (let i = 0; i < 3; i += 1) {
      const nx = cx + Math.cos(phase * 0.22 + i * 2.1) * width * 0.28;
      const ny = cy + Math.sin(phase * 0.19 + i * 1.7) * height * 0.26;
      const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, Math.min(width, height) * 0.36);
      ng.addColorStop(0, i % 2 === 0 ? `${world.accent}1c` : `${world.accent2}18`);
      ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // Deterministic luminous motes / stars / bubbles / embers (28 drifting particles)
  const count = 28;
  for (let i = 0; i < count; i += 1) {
    const h1 = ((i * 73 + world.id * 31) % 97) / 97;
    const h2 = ((i * 41 + world.id * 17) % 89) / 89;
    const speed = 0.015 + (i % 5) * 0.006;
    let mx;
    let my;
    if (world.motes === 'bubbles' || world.motes === 'embers' || world.motes === 'lanterns') {
      mx = ((h1 + Math.sin(phase * 0.6 + i) * 0.03) % 1 + 1) % 1 * width;
      my = ((h2 - phase * speed) % 1 + 1) % 1 * height;
    } else {
      mx = ((h1 + Math.cos(phase * (0.25 + (i % 3) * 0.12) + i) * 0.06) % 1 + 1) % 1 * width;
      my = ((h2 + Math.sin(phase * (0.22 + (i % 4) * 0.09) + i * 1.4) * 0.06) % 1 + 1) % 1 * height;
    }
    const pulse = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(phase * 1.9 + i * 1.3));
    const radius = (world.motes === 'lanterns' ? 3.2 : 1.5) + (i % 3) * 0.9;
    ctx.beginPath();
    ctx.arc(mx, my, radius, 0, TAU);
    ctx.fillStyle = i % 3 === 0 ? world.accent2 : world.accent;
    ctx.globalAlpha = pulse * 0.34;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Procedural Web Audio pentatonic synthesizer for responsive gameplay cues.
 */
export class MazeSound {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try { this.ctx = new AudioCtx(); } catch { return null; }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, { duration = 0.11, type = 'sine', gain = 0.06, slideTo = null, delay = 0 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(event) {
    if (!this.enabled) return;
    switch (event) {
      case 'step':
        this.tone(440, { duration: 0.075, type: 'triangle', gain: 0.045, slideTo: 523.25 });
        break;
      case 'switch':
        this.tone(523.25, { duration: 0.11, type: 'sine', gain: 0.06 });
        this.tone(659.25, { duration: 0.14, type: 'triangle', gain: 0.055, delay: 0.06 });
        break;
      case 'warp':
        this.tone(330, { duration: 0.22, type: 'sine', gain: 0.065, slideTo: 880 });
        this.tone(660, { duration: 0.18, type: 'triangle', gain: 0.04, slideTo: 1046.5, delay: 0.05 });
        break;
      case 'prism':
        this.tone(587.33, { duration: 0.16, type: 'triangle', gain: 0.06 });
        this.tone(880, { duration: 0.2, type: 'sine', gain: 0.05, delay: 0.05 });
        break;
      case 'energy':
        this.tone(659.25, { duration: 0.12, type: 'sine', gain: 0.055, slideTo: 783.99 });
        break;
      case 'drain':
        this.tone(260, { duration: 0.15, type: 'sawtooth', gain: 0.032, slideTo: 165 });
        break;
      case 'goal':
        this.tone(523.25, { duration: 0.14, type: 'triangle', gain: 0.065 });
        this.tone(659.25, { duration: 0.15, type: 'triangle', gain: 0.06, delay: 0.08 });
        this.tone(783.99, { duration: 0.18, type: 'sine', gain: 0.065, delay: 0.16 });
        this.tone(1046.5, { duration: 0.26, type: 'sine', gain: 0.06, delay: 0.24 });
        break;
      case 'hit':
        this.tone(587.33, { duration: 0.12, type: 'sine', gain: 0.065 });
        this.tone(880, { duration: 0.18, type: 'triangle', gain: 0.06, delay: 0.07 });
        break;
      case 'false':
        this.tone(220, { duration: 0.16, type: 'triangle', gain: 0.05, slideTo: 165 });
        break;
      case 'blocked':
        this.tone(185, { duration: 0.09, type: 'sine', gain: 0.04, slideTo: 130 });
        break;
      default:
        break;
    }
  }
}

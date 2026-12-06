/**
 * MazeVision v5 — 60fps HiDPI Animated Morphing Manifold Canvas Engine.
 *
 * Area-free, pure living strategic topology:
 *  - ZERO dashed area/zone boxes
 *  - 12 curated + infinite procedural 3D morphing manifolds with interactive shockwave ripples
 *  - 16 living animated world atmospheres & 12 distinct animated wall styles
 *  - Racing energy packets on Switch→Gate conduits, 3D Bezier warp portal arcs,
 *    2-beat/3-beat live Tide Gate phase dials, orbiting Energy pips, pulsing Rival rings,
 *    flowing directional Corridor Currents, Polarity Prism chromatic waves,
 *    coupled Dual Agents with harmonic tether, and gliding Sentinel with sweeping gaze cone.
 */

import { getWorld, projectManifoldPoint, drawWorldBackdrop } from './maze-worlds.mjs?v=cv6';

const TAU = Math.PI * 2;
const PARTICLE_POOL_SIZE = 240;

function cellToUV(cell, size) {
  const col = cell % size;
  const row = Math.floor(cell / size);
  const u = ((col + 0.5) / size) * 2 - 1;
  const v = ((row + 0.5) / size) * 2 - 1;
  return [u, v];
}

function cornerToUV(gx, gy, size) {
  return [(gx / size) * 2 - 1, (gy / size) * 2 - 1];
}

function drawStar(ctx, cx, cy, outerR, innerR, points = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export class MazeStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.maze = null;
    this.playState = null;
    this.route = [];
    this.partnerRoute = [];
    this.phase = 'ready';
    this.morphMode = 'living';
    this.level = 1;

    this.width = 480;
    this.height = 480;
    this.dpr = 1;
    this.rafId = 0;
    this.time = 0;
    this.lastFrame = 0;
    this.running = false;

    // Smooth avatar interpolation in normalized (u, v) space
    this.avatarUV = null;
    this.partnerUV = null;
    this.sentinelUV = null;
    this.lastMazeRef = null;

    // Interactive 3D manifold shockwave ripples + chromatic prism wave
    this.ripples = [];
    this.prismWave = null;
    this.hitFlash = null;

    // Zero-GC fixed particle pool
    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      alive: false, u: 0, v: 0, vu: 0, vv: 0, life: 0, maxLife: 1, size: 2, color: '#5ef2d6',
    }));
    this.particleCursor = 0;

    // Cached projected cell centers for inverse screenToCell hit-testing
    this.projectedCells = [];

    this.reducedMotion = typeof window !== 'undefined'
      && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    this.resize();
  }

  getMotionScale() {
    if (this.reducedMotion || this.morphMode === 'flat') return 0;
    if (this.morphMode === 'calm') return 0.4;
    return 1;
  }

  getViewport() {
    const pad = Math.min(this.width, this.height) * 0.115;
    const half = Math.max(40, (Math.min(this.width, this.height) * 0.5) - pad);
    return { cx: this.width * 0.5, cy: this.height * 0.5, half };
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(240, Math.round(rect.width || this.canvas.clientWidth || 480));
    const cssH = Math.max(240, Math.round(rect.height || this.canvas.clientHeight || 480));
    const dpr = Math.min(2, (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1);
    if (cssW === this.width && cssH === this.height && dpr === this.dpr) return;
    this.width = cssW;
    this.height = cssH;
    this.dpr = dpr;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
  }

  setState({ maze = null, playState = null, route = [], partnerRoute = [], phase = 'ready', morphMode = 'living', level = 1 } = {}) {
    this.maze = maze;
    this.playState = playState;
    this.route = route || [];
    this.partnerRoute = partnerRoute || [];
    this.phase = phase;
    this.morphMode = morphMode || 'living';
    this.level = level || maze?.level || 1;

    if (maze !== this.lastMazeRef) {
      this.lastMazeRef = maze;
      this.ripples.length = 0;
      this.prismWave = null;
      if (maze) {
        const [su, sv] = cellToUV(maze.start, maze.size);
        this.avatarUV = [su, sv];
        this.partnerUV = maze.mechanics?.partner ? cellToUV(maze.mechanics.partner.start, maze.size) : null;
        this.sentinelUV = maze.mechanics?.sentinel?.rail?.length ? cellToUV(maze.mechanics.sentinel.rail[0], maze.size) : null;
        this.spawnRipple(su, sv, 0.85, '#5ef2d6');
      } else {
        this.avatarUV = null;
        this.partnerUV = null;
        this.sentinelUV = null;
      }
    }
  }

  spawnRipple(u, v, strength = 1, color = '#5ef2d6') {
    this.ripples.push({ u, v, birth: this.time, strength, color });
    if (this.ripples.length > 8) this.ripples.shift();
  }

  spawnBurst(u, v, color, count = 16, speed = 0.65) {
    for (let i = 0; i < count; i += 1) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const a = (i / count) * TAU + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.35 + Math.random() * 0.85);
      p.alive = true;
      p.u = u;
      p.v = v;
      p.vu = Math.cos(a) * spd;
      p.vv = Math.sin(a) * spd;
      p.life = 0;
      p.maxLife = 0.42 + Math.random() * 0.42;
      p.size = 2 + Math.random() * 2.8;
      p.color = color;
    }
  }

  triggerEvent(kind, cell = null) {
    if (!this.maze) return;
    const targetCell = Number.isInteger(cell) ? cell : (this.playState?.cell ?? this.maze.start);
    const [u, v] = cellToUV(targetCell, this.maze.size);
    if (kind === 'step') {
      this.spawnRipple(u, v, 0.42, '#5ef2d6');
      this.spawnBurst(u, v, '#7efae2', 6, 0.35);
    } else if (kind === 'switch') {
      this.spawnRipple(u, v, 1.15, '#34d399');
      this.spawnBurst(u, v, '#4ade80', 22, 0.72);
    } else if (kind === 'warp') {
      this.spawnRipple(u, v, 1.25, '#c084fc');
      this.spawnBurst(u, v, '#e879f9', 26, 0.85);
    } else if (kind === 'prism') {
      this.spawnRipple(u, v, 1.35, this.playState?.polarity === 1 ? '#fbbf24' : '#38bdf8');
      this.prismWave = { u, v, birth: this.time, polarity: this.playState?.polarity ?? 0 };
      this.spawnBurst(u, v, this.playState?.polarity === 1 ? '#fbbf24' : '#38bdf8', 28, 0.85);
    } else if (kind === 'energy') {
      this.spawnRipple(u, v, 0.75, '#ffd166');
      this.spawnBurst(u, v, '#fde047', 16, 0.6);
    } else if (kind === 'drain') {
      this.spawnRipple(u, v, 0.85, '#c084fc');
      this.spawnBurst(u, v, '#a855f7', 16, 0.55);
    } else if (kind === 'goal') {
      this.spawnRipple(u, v, 1.4, '#ffd166');
      this.spawnBurst(u, v, '#ffd166', 34, 0.95);
      this.spawnBurst(u, v, '#4de8b0', 24, 0.75);
    } else if (kind === 'hit') {
      this.hitFlash = { birth: this.time, color: '#34d399' };
    } else if (kind === 'false') {
      this.hitFlash = { birth: this.time, color: '#fb7185' };
    }
  }

  screenToCell(clientX, clientY) {
    if (!this.canvas || !this.maze || !this.projectedCells.length) return null;
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let bestCell = null;
    let bestDist = Infinity;
    const maxRadius = (Math.min(this.width, this.height) / this.maze.size) * 0.72;
    for (let i = 0; i < this.projectedCells.length; i += 1) {
      const entry = this.projectedCells[i];
      const d = Math.hypot(entry.x - x, entry.y - y);
      if (d < bestDist && d <= maxRadius) {
        bestDist = d;
        bestCell = entry.cell;
      }
    }
    return bestCell;
  }

  start() {
    if (this.running || !this.ctx) return;
    this.running = true;
    this.lastFrame = performance.now();
    const tick = now => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.time += dt;
      this.updateSimulation(dt);
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  destroy() {
    this.stop();
  }

  updateSimulation(dt) {
    const lerpRate = Math.min(1, dt * 16);
    if (this.maze && this.playState) {
      const [tu, tv] = cellToUV(this.playState.cell, this.maze.size);
      if (!this.avatarUV) this.avatarUV = [tu, tv];
      else {
        this.avatarUV[0] += (tu - this.avatarUV[0]) * lerpRate;
        this.avatarUV[1] += (tv - this.avatarUV[1]) * lerpRate;
      }
      if (Number.isInteger(this.playState.partnerCell)) {
        const [pu, pv] = cellToUV(this.playState.partnerCell, this.maze.size);
        if (!this.partnerUV) this.partnerUV = [pu, pv];
        else {
          this.partnerUV[0] += (pu - this.partnerUV[0]) * lerpRate;
          this.partnerUV[1] += (pv - this.partnerUV[1]) * lerpRate;
        }
      }
      const rail = this.maze.mechanics?.sentinel?.rail;
      if (rail && rail.length && this.playState.sentinelPos >= 0) {
        const sc = rail[Math.min(rail.length - 1, this.playState.sentinelPos)];
        const [su, sv] = cellToUV(sc, this.maze.size);
        if (!this.sentinelUV) this.sentinelUV = [su, sv];
        else {
          this.sentinelUV[0] += (su - this.sentinelUV[0]) * lerpRate;
          this.sentinelUV[1] += (sv - this.sentinelUV[1]) * lerpRate;
        }
      }
    }

    // Expire old ripples
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      if (this.time - this.ripples[i].birth > 1.4) this.ripples.splice(i, 1);
    }

    // Update particle pool
    for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
      const p = this.particles[i];
      if (!p.alive) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.alive = false;
        continue;
      }
      p.u += p.vu * dt;
      p.v += p.vv * dt;
      p.vu *= 0.94;
      p.vv *= 0.94;
    }
  }

  renderFrame() {
    if (!this.ctx) return;
    this.resize();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const motionScale = this.getMotionScale();
    const t = this.time;

    if (!this.maze || this.phase === 'ready' || this.phase === 'countdown') {
      this.renderIdleShowcase(ctx, t, motionScale);
      ctx.restore();
      return;
    }

    const pres = this.maze.world || this.maze.presentation || { worldId: 2, manifoldId: 1, wallStyle: 0, morphAmplitude: 0.45 };
    const world = getWorld(pres.worldId);
    const vp = this.getViewport();

    // 1. Living 60fps world atmosphere
    drawWorldBackdrop(ctx, this.width, this.height, t, world, motionScale);

    // 2. Project all (size+1)^2 grid vertices through the 3D morphing manifold
    const size = this.maze.size;
    const verts = new Array((size + 1) * (size + 1));
    for (let gy = 0; gy <= size; gy += 1) {
      for (let gx = 0; gx <= size; gx += 1) {
        const [u, v] = cornerToUV(gx, gy, size);
        verts[gy * (size + 1) + gx] = projectManifoldPoint(u, v, t, pres, vp, this.ripples, motionScale);
      }
    }
    const vert = (gx, gy) => verts[gy * (size + 1) + gx];

    // 3. Project active cell centers (also stored for inverse hit-testing)
    const active = this.maze.activeCells || this.maze.cells.map((_, i) => i);
    const cellCenterMap = new Map();
    this.projectedCells.length = 0;
    for (let i = 0; i < active.length; i += 1) {
      const c = active[i];
      const [u, v] = cellToUV(c, size);
      const pt = projectManifoldPoint(u, v, t, pres, vp, this.ripples, motionScale);
      cellCenterMap.set(c, pt);
      this.projectedCells.push({ cell: c, x: pt.x, y: pt.y });
    }
    const projectUV = (u, v) => projectManifoldPoint(u, v, t, pres, vp, this.ripples, motionScale);

    // 4. Draw luminous floor quads (NO dashed area boxes — clean uniform topological tiles)
    const state = this.playState || { step: 0, switchMask: 0, polarity: 0, collectedMask: 0, sentinelPos: 0 };
    const m = this.maze.mechanics || {};
    const stepSize = (vp.half * 2) / size;

    for (let i = 0; i < active.length; i += 1) {
      const c = active[i];
      const col = c % size;
      const row = Math.floor(c / size);
      const p00 = vert(col, row);
      const p10 = vert(col + 1, row);
      const p11 = vert(col + 1, row + 1);
      const p01 = vert(col, row + 1);

      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y);
      ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y);
      ctx.lineTo(p01.x, p01.y);
      ctx.closePath();

      // Subtle checker shimmer + polarity atmosphere tint on L9/L12
      const shimmer = ((col + row) % 2 === 0) ? 1.06 : 0.94;
      ctx.fillStyle = world.floor;
      ctx.globalAlpha = shimmer;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `${world.accent}1f`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 5. Expanding chromatic shockwave on Polarity Prism flip
    if (this.prismWave) {
      const age = t - this.prismWave.birth;
      if (age < 1.1) {
        const origin = projectUV(this.prismWave.u, this.prismWave.v);
        const rad = age * vp.half * 2.5;
        ctx.save();
        ctx.beginPath();
        ctx.arc(origin.x, origin.y, rad, 0, TAU);
        ctx.strokeStyle = this.prismWave.polarity === 1 ? '#fbbf24' : '#38bdf8';
        ctx.globalAlpha = (1 - age / 1.1) * 0.72;
        ctx.lineWidth = 5 * (1 - age / 1.1) + 1.5;
        ctx.stroke();
        ctx.restore();
      } else {
        this.prismWave = null;
      }
    }

    // 6. Corridor Currents (animated flowing chevrons, reversing cleanly on invert)
    if (m.currents && m.currents.length) {
      const inv = Boolean(state.invertedCurrent);
      for (let i = 0; i < m.currents.length; i += 1) {
        const cur = m.currents[i];
        const pt = cellCenterMap.get(cur.cell);
        if (!pt) continue;
        const effDir = inv ? (cur.dir + 2) % 4 : cur.dir;
        const angle = (effDir - 1) * (Math.PI / 2); // E=0, S=PI/2, W=PI, N=-PI/2
        const r = stepSize * 0.28 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(angle);
        const flowColor = inv ? '#f472b6' : '#38e4ff';
        for (let k = -1; k <= 1; k += 1) {
          const drift = (((t * 1.9 + k * 0.33) % 1) - 0.5) * r * 1.4;
          const alpha = 1 - Math.abs(drift) / (r * 0.85);
          ctx.beginPath();
          ctx.moveTo(drift - r * 0.35, -r * 0.42);
          ctx.lineTo(drift + r * 0.25, 0);
          ctx.lineTo(drift - r * 0.35, r * 0.42);
          ctx.strokeStyle = flowColor;
          ctx.globalAlpha = Math.max(0.18, alpha * 0.9);
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 7. Switch -> Gate Energy Conduits with Racing Energy Packets!
    if (m.switches && m.switches.length) {
      for (let i = 0; i < m.switches.length; i += 1) {
        const sw = m.switches[i];
        const activeSw = (state.switchMask & (1 << i)) !== 0;
        const from = cellCenterMap.get(sw.cell);
        if (!from) continue;
        const targets = sw.gateCells || [];
        for (let j = 0; j < targets.length; j += 1) {
          const to = cellCenterMap.get(targets[j]);
          if (!to) continue;
          const midX = (from.x + to.x) * 0.5 + (to.y - from.y) * 0.12;
          const midY = (from.y + to.y) * 0.5 - (to.x - from.x) * 0.12;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.quadraticCurveTo(midX, midY, to.x, to.y);
          ctx.strokeStyle = activeSw ? 'rgba(52, 211, 153, 0.72)' : 'rgba(251, 191, 36, 0.36)';
          ctx.lineWidth = activeSw ? 2.6 : 1.8;
          ctx.setLineDash(activeSw ? [] : [5, 5]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Racing luminous energy packets along conduit
          const packetCount = activeSw ? 3 : 2;
          for (let p = 0; p < packetCount; p += 1) {
            const u = ((t * (activeSw ? 1.15 : 0.65) + p / packetCount) % 1);
            const invU = 1 - u;
            const px = invU * invU * from.x + 2 * invU * u * midX + u * u * to.x;
            const py = invU * invU * from.y + 2 * invU * u * midY + u * u * to.y;
            ctx.beginPath();
            ctx.arc(px, py, activeSw ? 3.5 : 2.6, 0, TAU);
            ctx.fillStyle = activeSw ? '#6ee7b7' : '#fde047';
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // 8. Polarity Barriers (Cyan vs Amber live phase walls/bridges)
    if (m.polarityBarriers && m.polarityBarriers.length) {
      for (let i = 0; i < m.polarityBarriers.length; i += 1) {
        const pb = m.polarityBarriers[i];
        const pt = cellCenterMap.get(pb.cell);
        if (!pt) continue;
        const blocked = pb.blocksPolarity === state.polarity;
        const color = pb.blocksPolarity === 0 ? '#38bdf8' : '#fbbf24';
        const r = stepSize * 0.34 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        if (blocked) {
          ctx.fillStyle = `${color}40`;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.roundRect(-r, -r, r * 2, r * 2, 6);
          ctx.fill();
          ctx.stroke();
          // Crystalline X lock
          ctx.beginPath();
          ctx.moveTo(-r * 0.55, -r * 0.55);
          ctx.lineTo(r * 0.55, r * 0.55);
          ctx.moveTo(r * 0.55, -r * 0.55);
          ctx.lineTo(-r * 0.55, r * 0.55);
          ctx.stroke();
        } else {
          // Walkable phase bridge
          ctx.strokeStyle = `${color}88`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 6);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }
    }

    // 9. Sentinel Rail, Bait Sensor, Cut-Off Breaker & Gliding Sentinel with Gaze Cone
    if (m.sentinel) {
      const s = m.sentinel;
      const rail = s.rail || [];
      if (rail.length > 1) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < rail.length; i += 1) {
          const rp = cellCenterMap.get(rail[i]);
          if (!rp) continue;
          if (i === 0) ctx.moveTo(rp.x, rp.y);
          else ctx.lineTo(rp.x, rp.y);
        }
        ctx.strokeStyle = state.sentinelDisabled ? 'rgba(148, 163, 184, 0.35)' : 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      // Lock cell warning diamond
      if (Number.isInteger(s.lockCell)) {
        const lp = cellCenterMap.get(s.lockCell);
        if (lp) {
          const locked = !state.sentinelDisabled && !state.baited && state.sentinelPos >= rail.length - 1;
          const r = stepSize * 0.32 * lp.scale;
          ctx.save();
          ctx.translate(lp.x, lp.y);
          ctx.strokeStyle = locked ? '#fb7185' : 'rgba(251, 113, 133, 0.5)';
          ctx.fillStyle = locked ? 'rgba(251, 113, 133, 0.32)' : 'rgba(251, 113, 133, 0.08)';
          ctx.lineWidth = locked ? 2.8 : 1.6;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r, 0);
          ctx.lineTo(0, r);
          ctx.lineTo(-r, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      // Bait Sensor ('B')
      if (Number.isInteger(s.baitCell)) {
        const bp = cellCenterMap.get(s.baitCell);
        if (bp) {
          const r = stepSize * 0.28 * bp.scale;
          const pulse = 1 + Math.sin(t * 4) * 0.14;
          ctx.save();
          ctx.translate(bp.x, bp.y);
          ctx.beginPath();
          ctx.arc(0, 0, r * pulse, 0, TAU);
          ctx.fillStyle = state.baited ? 'rgba(56, 189, 248, 0.45)' : 'rgba(56, 189, 248, 0.22)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.font = `700 ${Math.round(r * 0.95)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('B', 0, 1);
          ctx.restore();
        }
      }
      // Cut-Off Breaker ('×')
      if (Number.isInteger(s.cutSwitchCell)) {
        const cp = cellCenterMap.get(s.cutSwitchCell);
        if (cp) {
          const r = stepSize * 0.28 * cp.scale;
          ctx.save();
          ctx.translate(cp.x, cp.y);
          ctx.beginPath();
          ctx.roundRect(-r, -r, r * 2, r * 2, 6);
          ctx.fillStyle = state.sentinelDisabled ? 'rgba(52, 211, 153, 0.36)' : 'rgba(251, 191, 36, 0.24)';
          ctx.strokeStyle = state.sentinelDisabled ? '#34d399' : '#fbbf24';
          ctx.lineWidth = 2.2;
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef3c7';
          ctx.font = `800 ${Math.round(r * 1.1)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(state.sentinelDisabled ? '✓' : '×', 0, 1);
          ctx.restore();
        }
      }
    }

    // 10. Draw 12 Distinct Animated Wall Architectures
    this.drawWalls(ctx, size, active, vert, world, pres.wallStyle || 0, t);

    // 11. Draw Interactive Mechanics Nodes (Hazards, Rivals, Tide/Switch Gates, Switches, Energy, Prisms, Stars)
    this.drawMechanics(ctx, cellCenterMap, m, state, stepSize, t, world);

    // 12. Draw 3D Elevated Bezier Warp Portals arching physically above the grid
    if (m.portals && m.portals.length) {
      for (let i = 0; i < m.portals.length; i += 1) {
        const p = m.portals[i];
        const pa = cellCenterMap.get(p.a);
        const pb = cellCenterMap.get(p.b);
        if (!pa || !pb) continue;
        const onPortal = state.cell === p.a || state.cell === p.b;

        // Swirling vortex rings at endpoints
        for (const pt of [pa, pb]) {
          const r = stepSize * 0.31 * pt.scale;
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(t * 2.2);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 1.55);
          ctx.strokeStyle = onPortal ? '#f0abfc' : '#c084fc';
          ctx.lineWidth = onPortal ? 3.5 : 2.6;
          ctx.stroke();
          ctx.rotate(-t * 4.4);
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.62, 0, Math.PI * 1.35);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }

        // Elevated 3D Bezier arch curving above the board
        const dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
        const archLift = Math.max(44, dist * 0.36) + Math.sin(t * 2.6) * 6;
        const cpx = (pa.x + pb.x) * 0.5;
        const cpy = (pa.y + pb.y) * 0.5 - archLift;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(cpx, cpy, pb.x, pb.y);
        ctx.strokeStyle = onPortal ? 'rgba(240, 171, 252, 0.9)' : 'rgba(192, 132, 252, 0.55)';
        ctx.lineWidth = onPortal ? 3.2 : 2.2;
        ctx.stroke();

        // Traveling quantum spark along the 3D Bezier arch
        for (let k = 0; k < 2; k += 1) {
          const u = (t * 0.72 + k * 0.5) % 1;
          const inv = 1 - u;
          const sx = inv * inv * pa.x + 2 * inv * u * cpx + u * u * pb.x;
          const sy = inv * inv * pa.y + 2 * inv * u * cpy + u * u * pb.y;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.4, 0, TAU);
          ctx.fillStyle = k === 0 ? '#f0abfc' : '#38bdf8';
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 13. Draw Traced Luminous Ribbon Trail (Primary + Partner)
    this.drawTrail(ctx, this.route, cellCenterMap, '#5ef2d6', '#38bdf8', t, false);
    if (this.partnerRoute && this.partnerRoute.length > 1) {
      this.drawTrail(ctx, this.partnerRoute, cellCenterMap, '#f472b6', '#c084fc', t, true);
    }

    // 14. Start Marker & Rainbow Goal Beacon (OUT + Partner OUT β)
    this.drawStartAndGoals(ctx, cellCenterMap, stepSize, t, m);

    // 15. Gliding Sentinel Automaton + Sweeping Crimson Gaze Cone
    if (m.sentinel && this.sentinelUV) {
      const sp = projectUV(this.sentinelUV[0], this.sentinelUV[1]);
      const lp = Number.isInteger(m.sentinel.lockCell) ? cellCenterMap.get(m.sentinel.lockCell) : null;
      const r = stepSize * 0.28 * sp.scale;
      ctx.save();
      if (!state.sentinelDisabled && lp) {
        const aim = Math.atan2(lp.y - sp.y, lp.x - sp.x) + Math.sin(t * 2.8) * 0.16;
        const coneLen = Math.min(stepSize * 1.9, Math.hypot(lp.x - sp.x, lp.y - sp.y) + stepSize * 0.4);
        const coneGrad = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, coneLen);
        coneGrad.addColorStop(0, 'rgba(251, 113, 133, 0.36)');
        coneGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.arc(sp.x, sp.y, coneLen, aim - 0.32, aim + 0.32);
        ctx.closePath();
        ctx.fillStyle = coneGrad;
        ctx.fill();
      }
      ctx.translate(sp.x, sp.y);
      ctx.rotate(t * (state.sentinelDisabled ? 0.3 : 2.1));
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i * TAU) / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = state.sentinelDisabled ? '#475569' : '#f43f5e';
      ctx.strokeStyle = state.sentinelDisabled ? '#94a3b8' : '#fecdd3';
      ctx.lineWidth = 2.2;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, TAU);
      ctx.fillStyle = state.sentinelDisabled ? '#94a3b8' : '#fff1f2';
      ctx.fill();
      ctx.restore();
    }

    // 16. Dual-Agent Harmonic Coupling Tether (L10)
    if (m.partner && this.avatarUV && this.partnerUV) {
      const ap = projectUV(this.avatarUV[0], this.avatarUV[1]);
      const bp = projectUV(this.partnerUV[0], this.partnerUV[1]);
      const midX = (ap.x + bp.x) * 0.5;
      const midY = (ap.y + bp.y) * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ap.x, ap.y);
      ctx.lineTo(bp.x, bp.y);
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      // Coupling symbol medallion at midpoint
      const glyph = m.partner.coupling === 'parallel' ? '∥'
        : m.partner.coupling === 'inverse' ? '⟲'
          : m.partner.coupling === 'mirrorY' ? '⇅' : '⇄';
      ctx.beginPath();
      ctx.arc(midX, midY, 13, 0, TAU);
      ctx.fillStyle = 'rgba(13, 18, 34, 0.88)';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.8;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, midX, midY + 0.5);
      ctx.restore();
    }

    // 17. Explorer Avatar (Alpha + Beta)
    if (this.avatarUV) {
      const ap = projectUV(this.avatarUV[0], this.avatarUV[1]);
      this.drawAvatar(ctx, ap, stepSize, t, this.level === 1, '#ffd166', '#5ef2d6', m.partner ? 'α' : null);
    }
    if (m.partner && this.partnerUV) {
      const bp = projectUV(this.partnerUV[0], this.partnerUV[1]);
      this.drawAvatar(ctx, bp, stepSize, t, false, '#f472b6', '#c084fc', 'β');
    }

    // 18. Pooled Zero-GC Spark Particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i += 1) {
      const p = this.particles[i];
      if (!p.alive) continue;
      const pt = projectUV(p.u, p.v);
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, p.size * alpha * pt.scale, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // 19. Subtle hit / false-alarm border glow feedback
    if (this.hitFlash) {
      const age = t - this.hitFlash.birth;
      if (age < 0.45) {
        ctx.save();
        ctx.strokeStyle = this.hitFlash.color;
        ctx.globalAlpha = (1 - age / 0.45) * 0.7;
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, this.width - 8, this.height - 8);
        ctx.restore();
      } else {
        this.hitFlash = null;
      }
    }

    ctx.restore();
  }

  drawWalls(ctx, size, active, vert, world, wallStyle, t) {
    const activeSet = new Set(active);
    const drawn = new Set();
    const style = wallStyle % 12;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const shimmer = 0.78 + 0.22 * Math.sin(t * 2.4);
    const baseWidth = style === 2 ? 4.4 : style === 5 ? 2.8 : 3.4;

    for (let i = 0; i < active.length; i += 1) {
      const c = active[i];
      const col = c % size;
      const row = Math.floor(c / size);
      const walls = this.maze.cells[c].walls;
      const segs = [
        [col, row, col + 1, row],         // N
        [col + 1, row, col + 1, row + 1], // E
        [col, row + 1, col + 1, row + 1], // S
        [col, row, col, row + 1],         // W
      ];
      for (let d = 0; d < 4; d += 1) {
        if (!walls[d]) continue;
        const [x1, y1, x2, y2] = segs[d];
        const key = `${Math.min(x1, x2)},${Math.min(y1, y2)}:${Math.max(x1, x2)},${Math.max(y1, y2)}`;
        if (drawn.has(key)) continue;
        drawn.add(key);

        const a = vert(x1, y1);
        const b = vert(x2, y2);

        // Outer neon aura
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `${world.wall}42`;
        ctx.lineWidth = baseWidth + 4.5;
        ctx.stroke();

        // Core architectural wall beam (12 distinct styles)
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        if (style === 5 || style === 11) {
          ctx.setLineDash([8, 4]);
          ctx.lineDashOffset = -t * 14;
        }
        ctx.strokeStyle = style % 3 === 1 ? world.accent2 : world.wall;
        ctx.globalAlpha = shimmer;
        ctx.lineWidth = baseWidth;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        // Corner node jewel on crystalline / circuit styles
        if (style === 1 || style === 4 || style === 8) {
          ctx.beginPath();
          ctx.arc(a.x, a.y, 2.3, 0, TAU);
          ctx.fillStyle = '#e2f8ff';
          ctx.fill();
        }
      }
    }
    ctx.restore();
    void activeSet;
  }

  drawMechanics(ctx, cellCenterMap, m, state, stepSize, t, world) {
    // Hazards (Embers & Pulsing Rivals)
    if (m.hazards) {
      for (let i = 0; i < m.hazards.length; i += 1) {
        const h = m.hazards[i];
        const pt = cellCenterMap.get(h.cell);
        if (!pt) continue;
        const r = stepSize * 0.27 * pt.scale;
        const isPulsing = Boolean(h.period && h.period > 1);
        const nextBlocked = isPulsing ? ((state.step + 1) % h.period === (h.phase || 0)) : true;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        if (isPulsing) {
          // Live Rival Pulse ring showing SAFE vs ARMED for the NEXT step
          ctx.beginPath();
          ctx.arc(0, 0, r * (nextBlocked ? 1.15 : 0.95), 0, TAU);
          ctx.fillStyle = nextBlocked ? 'rgba(244, 63, 94, 0.32)' : 'rgba(52, 211, 153, 0.16)';
          ctx.strokeStyle = nextBlocked ? '#fb7185' : '#34d399';
          ctx.lineWidth = nextBlocked ? 2.8 : 2;
          ctx.fill();
          ctx.stroke();
          // Orbiting rival satellite
          const ang = t * (nextBlocked ? 3.8 : 1.8);
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * r * 0.85, Math.sin(ang) * r * 0.85, 3.4, 0, TAU);
          ctx.fillStyle = nextBlocked ? '#fda4af' : '#6ee7b7';
          ctx.fill();
          ctx.fillStyle = nextBlocked ? '#ffe4e6' : '#d1fae5';
          ctx.font = `700 ${Math.round(r * 0.62)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(nextBlocked ? 'HOT' : 'OPEN', 0, 1);
        } else {
          // Fiery Ember Hazard with crisp (!) warning badge (distinct from golden ★ Star Shortcut)
          const flicker = 1 + Math.sin(t * 7 + i * 2) * 0.1;
          const eg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.28 * flicker);
          eg.addColorStop(0, '#fb923c');
          eg.addColorStop(0.5, '#ef4444');
          eg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.28 * flicker, 0, TAU);
          ctx.fill();
          drawStar(ctx, 0, 0, r * 0.88 * flicker, r * 0.62, 8, t * 1.2);
          ctx.fillStyle = '#ea580c';
          ctx.strokeStyle = '#fed7aa';
          ctx.lineWidth = 1.6;
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${Math.round(r * 0.92)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', 0, 1);
        }
        ctx.restore();
      }
    }

    // Switches
    if (m.switches) {
      for (let i = 0; i < m.switches.length; i += 1) {
        const sw = m.switches[i];
        const pt = cellCenterMap.get(sw.cell);
        if (!pt) continue;
        const pressed = (state.switchMask & (1 << i)) !== 0;
        const r = stepSize * 0.27 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        const color = sw.kind === 'invert-current' ? '#f472b6' : (pressed ? '#34d399' : '#fbbf24');
        ctx.beginPath();
        ctx.arc(0, 0, r * (1 + Math.sin(t * 3.2 + i) * 0.08), 0, TAU);
        ctx.fillStyle = `${color}30`;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = `800 ${Math.round(r * 0.85)}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = sw.kind === 'invert-current' ? '⇄' : (pressed ? '✓' : `S${i + 1}`);
        ctx.fillText(label, 0, 1);
        ctx.restore();
      }
    }

    // Gates (Switch-locked & Rhythmic 2-beat / 3-beat Tide Gates)
    if (m.gates) {
      for (let i = 0; i < m.gates.length; i += 1) {
        const g = m.gates[i];
        const pt = cellCenterMap.get(g.cell);
        if (!pt) continue;
        const r = stepSize * 0.33 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        if (Number.isInteger(g.openOnSwitch)) {
          const isOpen = (state.switchMask & (1 << g.openOnSwitch)) !== 0;
          if (isOpen) {
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.78)';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
            ctx.setLineDash([]);
          } else {
            ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(-r, -r, r * 2, r * 2, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fef3c7';
            ctx.font = `800 ${Math.round(r * 0.72)}px ui-sans-serif, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`G${g.openOnSwitch + 1}`, 0, 1);
          }
        } else if (g.period && g.period > 1) {
          // Live 2-beat or 3-beat Tide Gate phase dial
          const nextBeat = (state.step + 1) % g.period;
          const openNext = g.openPhases.includes(nextBeat);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.fillStyle = openNext ? 'rgba(52, 211, 153, 0.24)' : 'rgba(251, 113, 133, 0.26)';
          ctx.fill();

          // Segmented dial arcs
          for (let seg = 0; seg < g.period; seg += 1) {
            const a0 = -Math.PI / 2 + (seg * TAU) / g.period + 0.08;
            const a1 = -Math.PI / 2 + ((seg + 1) * TAU) / g.period - 0.08;
            const isOpenBeat = g.openPhases.includes(seg);
            const isCurrentNext = seg === nextBeat;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.92, a0, a1);
            ctx.strokeStyle = isOpenBeat ? '#34d399' : '#fb7185';
            ctx.globalAlpha = isCurrentNext ? 1 : 0.36;
            ctx.lineWidth = isCurrentNext ? 4.2 : 2.2;
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          ctx.fillStyle = openNext ? '#d1fae5' : '#ffe4e6';
          ctx.font = `800 ${Math.round(r * 0.56)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const tag = g.period === 2 ? (g.openPhases[0] === 0 ? 'EVEN' : 'ODD') : `B${g.openPhases[0]}`;
          ctx.fillText(tag, 0, 1);
        }
        ctx.restore();
      }
    }

    // Energy Wells (+) & Drain Fields (-)
    if (m.energy) {
      for (let i = 0; i < m.energy.length; i += 1) {
        const e = m.energy[i];
        const pt = cellCenterMap.get(e.cell);
        if (!pt) continue;
        const collected = e.delta > 0 && (state.collectedMask & (1 << i)) !== 0;
        const r = stepSize * 0.27 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        if (collected) {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.6, 0, TAU);
          ctx.stroke();
        } else {
          const isWell = e.delta > 0;
          const color = isWell ? '#ffd166' : '#c084fc';
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, TAU);
          ctx.fillStyle = isWell ? 'rgba(255, 209, 102, 0.24)' : 'rgba(192, 132, 252, 0.24)';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.fill();
          ctx.stroke();
          // Orbiting energy pips
          const pips = Math.min(3, Math.abs(e.delta));
          for (let k = 0; k < pips; k += 1) {
            const a = t * (isWell ? 2.4 : -2.8) + (k * TAU) / pips;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15, 2.5, 0, TAU);
            ctx.fillStyle = color;
            ctx.fill();
          }
          ctx.fillStyle = '#ffffff';
          ctx.font = `800 ${Math.round(r * 0.85)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isWell ? `+${e.delta}` : `${e.delta}`, 0, 1);
        }
        ctx.restore();
      }
    }

    // Polarity Prisms (rotating octahedron crystal)
    if (m.prisms) {
      for (let i = 0; i < m.prisms.length; i += 1) {
        const pr = m.prisms[i];
        const pt = cellCenterMap.get(pr.cell);
        if (!pt) continue;
        const r = stepSize * 0.3 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(t * 1.45);
        const grad = ctx.createLinearGradient(-r, -r, r, r);
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(1, '#fbbf24');
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.85, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.85, 0);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Star Shortcuts (Level 1)
    if (m.stars) {
      for (let i = 0; i < m.stars.length; i += 1) {
        const st = m.stars[i];
        const pt = cellCenterMap.get(st.cell);
        if (!pt) continue;
        const r = stepSize * 0.28 * pt.scale;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        drawStar(ctx, 0, 0, r * (1 + Math.sin(t * 3.5) * 0.1), r * 0.45, 5, -Math.PI / 2 + Math.sin(t * 1.4) * 0.25);
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    void world;
  }

  drawTrail(ctx, route, cellCenterMap, c1, c2, t, isPartner) {
    if (!route || route.length < 2 || !this.maze) return;
    const size = this.maze.size;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let prevCell = null;
    let prevPt = null;
    for (let i = 0; i < route.length; i += 1) {
      const cell = route[i];
      const pt = cellCenterMap.get(cell);
      if (!pt) continue;
      if (prevPt === null) {
        ctx.moveTo(pt.x, pt.y);
      } else {
        const dist = Math.abs((cell % size) - (prevCell % size))
          + Math.abs(Math.floor(cell / size) - Math.floor(prevCell / size));
        if (dist > 1) {
          // Portal warp jump: trace elevated 3D Bezier arch matching portal curve
          const span = Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y);
          const archLift = Math.max(44, span * 0.36) + Math.sin(t * 2.6) * 6;
          ctx.quadraticCurveTo((prevPt.x + pt.x) * 0.5, (prevPt.y + pt.y) * 0.5 - archLift, pt.x, pt.y);
        } else if (dist === 1) {
          ctx.lineTo(pt.x, pt.y);
        }
      }
      prevCell = cell;
      prevPt = pt;
    }
    ctx.strokeStyle = `${c1}44`;
    ctx.lineWidth = isPartner ? 8 : 11;
    ctx.stroke();

    ctx.strokeStyle = c1;
    ctx.lineWidth = isPartner ? 3.2 : 4.2;
    ctx.stroke();

    // Animated flowing light dash along player trail
    ctx.strokeStyle = c2;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 11]);
    ctx.lineDashOffset = -t * 28;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawStartAndGoals(ctx, cellCenterMap, stepSize, t, m) {
    const startPt = cellCenterMap.get(this.maze.start);
    if (startPt) {
      const r = stepSize * 0.26 * startPt.scale;
      ctx.save();
      ctx.translate(startPt.x, startPt.y);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = 'rgba(56, 228, 255, 0.18)';
      ctx.strokeStyle = '#5ef2d6';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ccfbf1';
      ctx.font = `800 ${Math.round(r * 0.72)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.partner ? 'α' : 'IN', 0, 1);
      ctx.restore();
    }

    const drawGoalBeacon = (cell, label, primary, secondary) => {
      const pt = cellCenterMap.get(cell);
      if (!pt) return;
      const r = stepSize * 0.31 * pt.scale;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      // Rotating prism halo
      ctx.save();
      ctx.rotate(t * 1.1);
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.14, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const gg = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      gg.addColorStop(0, secondary);
      gg.addColorStop(1, primary);
      ctx.beginPath();
      ctx.roundRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64, 7);
      ctx.fillStyle = gg;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#07131a';
      ctx.font = `900 ${Math.round(r * 0.64)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      ctx.restore();
    };

    drawGoalBeacon(this.maze.end, m.partner ? 'α★' : 'OUT', '#34d399', '#fde047');
    if (m.partner) {
      drawGoalBeacon(m.partner.end, 'β★', '#e879f9', '#fbcfe8');
    }
  }

  drawAvatar(ctx, pt, stepSize, t, isKidStar, c1, c2, badge) {
    const r = stepSize * 0.29 * pt.scale;
    const pulse = 1 + Math.sin(t * 5) * 0.08;
    ctx.save();
    ctx.translate(pt.x, pt.y);

    // Outer luminous aura
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.55 * pulse);
    glow.addColorStop(0, `${c1}aa`);
    glow.addColorStop(1, `${c1}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.55 * pulse, 0, TAU);
    ctx.fill();

    if (isKidStar) {
      // Friendly radiant Cyan-White Explorer Orb with rotating orbital ring (distinct from golden ★ Shortcut)
      ctx.save();
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = '#5ef2d6';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96 * pulse, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const og = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r * 0.72);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.55, '#5ef2d6');
      og.addColorStop(1, '#0ea5e9');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72 * pulse, 0, TAU);
      ctx.fillStyle = og;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72 * pulse, 0, TAU);
      ctx.fillStyle = c1;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, TAU);
      ctx.fillStyle = c2;
      ctx.fill();
    }

    if (badge) {
      ctx.fillStyle = '#071018';
      ctx.font = `900 ${Math.round(r * 0.75)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge, 0, 1);
    }
    ctx.restore();
  }

  renderIdleShowcase(ctx, t, motionScale) {
    const world = getWorld(this.level === 1 ? 0 : 2);
    drawWorldBackdrop(ctx, this.width, this.height, t, world, motionScale);

    const vp = this.getViewport();
    const pres = {
      manifoldId: this.level === 1 ? 0 : 2,
      morphAmplitude: this.level === 1 ? 0.25 : 0.62,
      proceduralSeed: 4096,
    };
    const size = 6;
    ctx.save();
    for (let gy = 0; gy <= size; gy += 1) {
      ctx.beginPath();
      for (let gx = 0; gx <= size; gx += 1) {
        const [u, v] = cornerToUV(gx, gy, size);
        const pt = projectManifoldPoint(u, v, t * 0.8, pres, vp, null, motionScale);
        if (gx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = `${world.accent}38`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    for (let gx = 0; gx <= size; gx += 1) {
      ctx.beginPath();
      for (let gy = 0; gy <= size; gy += 1) {
        const [u, v] = cornerToUV(gx, gy, size);
        const pt = projectManifoldPoint(u, v, t * 0.8, pres, vp, null, motionScale);
        if (gy === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = `${world.accent2}2c`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Drifting preview star orbiting the showcase manifold
    const su = Math.cos(t * 0.75) * 0.56;
    const sv = Math.sin(t * 0.95) * 0.48;
    const sp = projectManifoldPoint(su, sv, t * 0.8, pres, vp, null, motionScale);
    drawStar(ctx, sp.x, sp.y, 13, 6, 5, t);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.restore();
  }
}

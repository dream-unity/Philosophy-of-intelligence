// Unified N-tropy Stage renderer:
// - Morphing 3D WebGL stage (MorphingLatticeStage) with translucent glass shell,
//   luminous curved 3x3x3 lattice, glowing nodes, and instant appear/vanish
//   live animated video-scene stimulus cells.
// - Classic Pure CSS 3D 12-plane cube, 2D static grid, Visual Pulse
//   (2x2), and Audio Pulse speaker — all supporting live animated video
//   scenes on every cube/tile face (or optional Classic Static icons).

import { createLehmerRng } from './engine.mjs';
import {
  computeSvgId,
  computeBoxColor,
  computeShapeOuterColor,
  getSvgUrl,
  preloadStimulus
} from './shapes.mjs';
import {
  resolveVideoSceneDescriptor,
  drawVideoSceneFrame
} from './video-scenes.mjs';

const FRAME_TRANSFORMS = [
  'translateZ(-30.15svmin)',
  'translateZ(-10.05svmin)',
  'translateZ(10.05svmin)',
  'translateZ(30.15svmin)',
  'translateY(-30.15svmin) rotateX(90deg)',
  'translateY(-10.05svmin) rotateX(90deg)',
  'translateY(10.05svmin) rotateX(90deg)',
  'translateY(30.15svmin) rotateX(90deg)',
  'translateX(-30.15svmin) rotateY(90deg)',
  'translateX(-10.05svmin) rotateY(90deg)',
  'translateX(10.05svmin) rotateY(90deg)',
  'translateX(30.15svmin) rotateY(90deg)'
];

const CUBE_FACE_TRANSFORMS = [
  'translateZ(10svmin)',
  'translateZ(-10svmin) rotateY(180deg)',
  'translateX(10svmin) rotateY(-90deg)',
  'translateX(-10svmin) rotateY(90deg)',
  'translateY(10svmin) rotateX(90deg)',
  'translateY(-10svmin) rotateX(-90deg)'
];

function createInitialRotation() {
  const bucket = Math.floor(Date.now() / 72e5) * 72e5;
  const rng = createLehmerRng(bucket);
  return {
    x: (rng() * 360).toFixed(2),
    z: (rng() * 360).toFixed(2),
    y: (rng() * 360).toFixed(2)
  };
}

function buildCellElement(is3D) {
  const cell = document.createElement('div');
  cell.className = is3D ? 'nt-cell hidden' : 'nt-cell2d hidden';
  if (is3D) {
    for (const tf of CUBE_FACE_TRANSFORMS) {
      const face = document.createElement('div');
      face.className = 'nt-face';
      face.style.transform = tf;
      cell.appendChild(face);
    }
  } else {
    const face = document.createElement('div');
    face.className = 'nt-face';
    cell.appendChild(face);
  }
  return cell;
}

function ensureFaceCanvases(cell) {
  const faces = cell.querySelectorAll('.nt-face');
  const canvases = [];
  for (const face of faces) {
    let cv = face.querySelector('.nt-video-canvas');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.className = 'nt-video-canvas';
      cv.width = 224;
      cv.height = 224;
      face.appendChild(cv);
    }
    canvases.push(cv);
  }
  return canvases;
}

function clearFaceCanvases(cell) {
  cell.querySelectorAll('.nt-video-canvas').forEach((cv) => cv.remove());
}

function applyCellStyle(cell, {
  is3D, isVisualCrank, show, flash, transparent, position,
  boxColor, svgId, shapeOuterColor, videoDesc
}) {
  const baseClass = isVisualCrank ? 'nt-visual-cell' : (is3D ? 'nt-cell' : 'nt-cell2d');
  if (!show) {
    cell.className = `${baseClass} hidden`;
    return null;
  }

  const classes = [baseClass];
  if (position && !isVisualCrank) {
    classes.push(`p${position}`);
  }
  if (!videoDesc && svgId) {
    if (svgId.includes('-bg-') || svgId.includes('-full_') || svgId.startsWith('voronoi_') || svgId.startsWith('generative_')) {
      classes.push('no-padding');
    } else if (svgId.includes('-big_')) {
      classes.push('little-padding');
    }
  }
  if (flash) classes.push('flash');
  if (transparent) classes.push('see-through');
  cell.className = classes.join(' ');

  if (videoDesc) {
    cell.style.removeProperty('--face-bg-color');
    cell.style.removeProperty('--shape-url');
    cell.style.removeProperty('--face-size');
    const canvases = ensureFaceCanvases(cell);
    return { canvases, desc: videoDesc, transparent };
  }

  clearFaceCanvases(cell);

  if (boxColor) {
    cell.style.setProperty('--face-bg-color', `${boxColor}${transparent ? '3A' : ''}`);
  } else if (shapeOuterColor) {
    cell.style.setProperty('--face-bg-color', `${shapeOuterColor}${transparent ? '2A' : ''}`);
  } else {
    cell.style.removeProperty('--face-bg-color');
  }

  if (svgId) {
    const url = getSvgUrl(svgId);
    if (url) cell.style.setProperty('--shape-url', `url('${url}')`);
    else cell.style.removeProperty('--shape-url');
  } else {
    cell.style.removeProperty('--shape-url');
  }

  if (transparent) {
    cell.style.setProperty('--face-size', '72%');
  } else {
    cell.style.removeProperty('--face-size');
  }
  return null;
}

export class NtropyScene {
  constructor(mountEl) {
    this.mountEl = mountEl;
    this.theme = 'light';
    this.mode = 'four';
    this.grid = 'rotate3D';
    this.rotationSpeed = 48;
    this.rotationChaos = 75;
    this.morphEnabled = true;
    this.morphSpeed = 45;
    this.morphFx = 'full';
    this.cubeVisuals = 'video';
    this.isMobile = false;
    this.rotStart = createInitialRotation();
    this.morphStage = null;

    // Shared lightweight RAF ticker for live DOM video-scene canvases (Classic 3D, 2D, Visual Pulse)
    this._domVideoTargets = [];
    this._domVideoRaf = 0;
    this._domVideoStartMs = 0;
    this._domEmblemCache = new Map();

    this._buildDOM();
  }

  _buildDOM() {
    this.mountEl.innerHTML = '';

    // Drift N giant digit overlay
    this.varNOverlay = document.createElement('div');
    this.varNOverlay.className = 'nt-var-n-overlay hidden';
    this.mountEl.appendChild(this.varNOverlay);

    // 0. Morphing 3D WebGL Stage container
    this.wrapMorph = document.createElement('div');
    this.wrapMorph.className = 'nt-stage-morph hidden';
    this.wrapMorph.dataset.testid = 'ntropy-morph-stage';
    this.mountEl.appendChild(this.wrapMorph);

    // Quiet unboxed morph topology caption (bottom-left)
    this.morphBadge = document.createElement('div');
    this.morphBadge.className = 'nt-morph-caption hidden';
    this.morphBadge.setAttribute('aria-live', 'off');
    this.morphBadge.dataset.testid = 'morph-shape-label';
    this.mountEl.appendChild(this.morphBadge);

    // 1. Classic CSS 3D Rotating Cube container
    this.wrap3D = document.createElement('div');
    this.wrap3D.className = 'nt-stage-3d';
    this.wrap3D.dataset.testid = 'ntropy-stage';

    this.offset3D = document.createElement('div');
    this.offset3D.className = 'nt-scene-offset';

    this.scene3D = document.createElement('div');
    this.scene3D.className = 'nt-scene';
    this.scene3D.style.setProperty('--rotation-start-x', `${this.rotStart.x}deg`);
    this.scene3D.style.setProperty('--rotation-start-y', `${this.rotStart.y}deg`);
    this.scene3D.style.setProperty('--rotation-start-z', `${this.rotStart.z}deg`);

    this.cells3D = [];
    for (let i = 0; i < 4; i++) {
      const cell = buildCellElement(true);
      this.cells3D.push(cell);
      this.scene3D.appendChild(cell);
    }

    this.frames3D = [];
    for (const tf of FRAME_TRANSFORMS) {
      const img = document.createElement('img');
      img.className = 'nt-frame-img';
      img.src = './frame-light.svg';
      img.alt = '';
      img.draggable = false;
      img.style.transform = tf;
      this.frames3D.push(img);
      this.scene3D.appendChild(img);
    }

    this.offset3D.appendChild(this.scene3D);
    this.wrap3D.appendChild(this.offset3D);
    this.mountEl.appendChild(this.wrap3D);

    // 2. 2D Static Grid container
    this.wrap2D = document.createElement('div');
    this.wrap2D.className = 'nt-stage-2d hidden';

    this.board2D = document.createElement('div');
    this.board2D.className = 'nt-board-2d';

    this.cells2D = [];
    for (let i = 0; i < 4; i++) {
      const cell = buildCellElement(false);
      this.cells2D.push(cell);
      this.board2D.appendChild(cell);
    }

    this.frame2D = document.createElement('img');
    this.frame2D.className = 'nt-frame-img';
    this.frame2D.src = './frame-light.svg';
    this.frame2D.alt = '';
    this.frame2D.draggable = false;
    this.board2D.appendChild(this.frame2D);
    this.wrap2D.appendChild(this.board2D);
    this.mountEl.appendChild(this.wrap2D);

    // 3. Visual Pulse 2x2 grid
    this.wrapCrank = document.createElement('div');
    this.wrapCrank.className = 'nt-visual-crank hidden';
    this.crankGrid = document.createElement('div');
    this.crankGrid.className = 'nt-visual-grid';
    this.wrapCrank.appendChild(this.crankGrid);
    this.mountEl.appendChild(this.wrapCrank);

    // 4. Audio Pulse pulsing speaker indicator
    this.wrapAudioTally = document.createElement('div');
    this.wrapAudioTally.className = 'nt-audio-tally hidden';
    this.wrapAudioTally.innerHTML = `
      <svg class="nt-audio-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
      </svg>
    `;
    this.audioIcon = this.wrapAudioTally.querySelector('.nt-audio-icon');
    this.mountEl.appendChild(this.wrapAudioTally);
  }

  _getDomEmblemImage(svgId) {
    if (!svgId) return null;
    if (this._domEmblemCache.has(svgId)) return this._domEmblemCache.get(svgId);
    const url = getSvgUrl(svgId);
    if (!url) return null;
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    this._domEmblemCache.set(svgId, img);
    return img;
  }

  _stopDomVideoLoop() {
    this._domVideoTargets = [];
    if (this._domVideoRaf) {
      cancelAnimationFrame(this._domVideoRaf);
      this._domVideoRaf = 0;
    }
  }

  _drawDomVideoTargets(elapsedSec) {
    for (const target of this._domVideoTargets) {
      const svgImg = target.desc.sceneType === 'living-emblem'
        ? this._getDomEmblemImage(target.desc.svgId)
        : null;
      const firstCanvas = target.canvases[0];
      if (!firstCanvas) continue;
      const firstCtx = firstCanvas.getContext('2d');
      drawVideoSceneFrame(firstCtx, firstCanvas.width, target.desc, elapsedSec, {
        transparent: target.transparent,
        svgImg
      });
      // Mirror rendered frame cheaply onto the other 5 faces of a CSS 3D cube
      for (let i = 1; i < target.canvases.length; i += 1) {
        const ctx = target.canvases[i].getContext('2d');
        ctx.clearRect(0, 0, target.canvases[i].width, target.canvases[i].height);
        ctx.drawImage(firstCanvas, 0, 0);
      }
    }
  }

  _startDomVideoLoop(targets) {
    this._stopDomVideoLoop();
    if (!targets.length) return;
    this._domVideoTargets = targets;
    this._domVideoStartMs = performance.now();
    // Draw frame 0 synchronously so there is zero blank flash
    this._drawDomVideoTargets(0.25);

    const step = () => {
      if (!this._domVideoTargets.length) {
        this._domVideoRaf = 0;
        return;
      }
      const elapsed = (performance.now() - this._domVideoStartMs) / 1000 + 0.25;
      this._drawDomVideoTargets(elapsed);
      this._domVideoRaf = requestAnimationFrame(step);
    };
    this._domVideoRaf = requestAnimationFrame(step);
  }

  _useMorphStage() {
    const showCrank = this.mode === 'visualPulse' || this.mode === 'vtally';
    const showAudioOnly = this.mode === 'audioPulse' || this.mode === 'atally';
    const show2D = !showCrank && !showAudioOnly && this.grid === 'static2D';
    const show3D = !showCrank && !showAudioOnly && !show2D;
    return show3D && this.morphEnabled && Boolean(this.morphStage);
  }

  // A 2D or pulse session never needs a WebGL context. Build one
  // on first use and preserve the existing CSS fallback if it fails.
  _ensureMorphStage() {
    if (this.morphAttempted || this.morphPending || this.lockRenderer) return;
    if (!this.MorphStage) {
      this.morphPending = import('./morph-stage.mjs').then(({ MorphingLatticeStage }) => {
        this.morphPending = null;
        this.MorphStage = MorphingLatticeStage;
        // Settings may have changed while fetching. Recheck the latest view.
        if (!this.lockRenderer) this.configure(this);
      }).catch(() => {
        this.morphPending = null;
        this.morphAttempted = true;
      });
      return;
    }
    this.morphAttempted = true;
    try {
      this.morphStage = new this.MorphStage(this.wrapMorph, {
        onShapeChange: (state) => {
          this.morphBadge.innerHTML = `<span class="nt-caption-kicker">Form</span><span class="nt-caption-sep" aria-hidden="true">&middot;</span><span class="nt-caption-value">${state.label}</span>`;
        }
      });
    } catch {
      this.morphStage = null;
    }
  }

  configure({ theme, mode, grid, rotationSpeed, rotationChaos, morphEnabled, morphSpeed, morphFx, cubeVisuals, isMobile }) {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    this.mode = mode || 'four';
    this.grid = grid === 'static2D' ? 'static2D' : 'rotate3D';
    this.rotationSpeed = Math.max(0, Math.min(200, Number(rotationSpeed) || 0));
    this.rotationChaos = Math.max(0, Math.min(100, Number(rotationChaos ?? 75)));
    this.morphEnabled = morphEnabled !== undefined ? Boolean(morphEnabled) : true;
    this.morphSpeed = Math.max(0, Math.min(100, Number(morphSpeed ?? 45)));
    this.morphFx = ['full', 'subtle', 'wireframe'].includes(morphFx) ? morphFx : 'full';
    this.cubeVisuals = cubeVisuals === 'static' ? 'static' : 'video';
    this.isMobile = Boolean(isMobile);

    const frameSrc = this.theme === 'dark' ? './frame-dark.svg' : './frame-light.svg';
    for (const img of this.frames3D) {
      if (img.getAttribute('src') !== frameSrc) img.setAttribute('src', frameSrc);
    }
    if (this.frame2D.getAttribute('src') !== frameSrc) {
      this.frame2D.setAttribute('src', frameSrc);
    }

    if (this.rotationSpeed <= 0) {
      this.scene3D.style.animationPlayState = 'paused';
    } else {
      const dur = Math.max(1, Math.round(3400 / this.rotationSpeed));
      this.scene3D.style.animationDuration = `${dur}s`;
      this.scene3D.style.animationPlayState = 'running';
    }

    this.offset3D.classList.toggle('is-mobile', this.isMobile);

    const showCrank = this.mode === 'visualPulse' || this.mode === 'vtally';
    const showAudioOnly = this.mode === 'audioPulse' || this.mode === 'atally';
    const show2D = !showCrank && !showAudioOnly && this.grid === 'static2D';
    const show3D = !showCrank && !showAudioOnly && !show2D;
    this.wantsMorph = show3D && this.morphEnabled;
    if (this.wantsMorph) this._ensureMorphStage();
    const useMorph = show3D && this.morphEnabled && Boolean(this.morphStage);

    this.wrapMorph.classList.toggle('hidden', !useMorph);
    this.morphBadge.classList.toggle('hidden', !useMorph);
    this.wrap3D.classList.toggle('hidden', !show3D || useMorph);
    this.wrap2D.classList.toggle('hidden', !show2D);
    this.wrapCrank.classList.toggle('hidden', !showCrank);
    this.wrapAudioTally.classList.toggle('hidden', !showAudioOnly);

    if (useMorph) this._stopDomVideoLoop();

    if (this.morphStage) {
      this.morphStage.configure({
        theme: this.theme,
        rotationSpeed: this.rotationSpeed,
        rotationChaos: this.rotationChaos,
        morphSpeed: this.morphSpeed,
        morphFx: this.morphFx,
        cubeVisuals: this.cubeVisuals,
        isMobile: this.isMobile,
        active: useMorph
      });
    }
  }

  renderTrial({ trial = {}, nextTrial = null, highlight = false, flash = false, trialIndex = 0 }) {
    const isVisualPulse = this.mode === 'visualPulse' || this.mode === 'vtally';
    const isAudioPulse = this.mode === 'audioPulse' || this.mode === 'atally';

    if (nextTrial && this.cubeVisuals === 'static') {
      if (isVisualPulse) {
        for (let i = 0; i < 4; i++) {
          if (`shape${i}` in nextTrial || `color${i}` in nextTrial || `image${i}` in nextTrial) {
            preloadStimulus(
              { shape: nextTrial[`shape${i}`], color: nextTrial[`color${i}`], image: nextTrial[`image${i}`] },
              this.theme
            );
          }
        }
      } else {
        preloadStimulus(nextTrial, this.theme);
      }
    }

    // Drift N giant digit overlay
    if (trial && trial.variableNBack) {
      this.varNOverlay.textContent = String(trial.variableNBack);
      this.varNOverlay.classList.remove('hidden');
    } else {
      this.varNOverlay.classList.add('hidden');
    }

    // Audio pulse
    if (isAudioPulse) {
      this._stopDomVideoLoop();
      this.audioIcon.classList.toggle('pulse', Boolean(flash));
      return;
    }

    const useVideo = this.cubeVisuals === 'video';

    // Visual pulse 2x2 crank grid
    if (isVisualPulse) {
      const items = [];
      for (let i = 0; i < 4; i++) {
        if (`shape${i}` in trial || `color${i}` in trial || `image${i}` in trial) {
          items.push({
            shape: trial[`shape${i}`],
            color: trial[`color${i}`],
            image: trial[`image${i}`]
          });
        }
      }
      if (this.rotationSpeed === 0 || items.length === 0) {
        this.crankGrid.style.transform = '';
      } else {
        const period = Math.max(1, Math.floor(2000 / this.rotationSpeed));
        const angle = ((trialIndex % period) * 2 * Math.PI) / period;
        const dx = (Math.cos(angle) * 7).toFixed(2);
        const dy = (Math.sin(angle) * 7).toFixed(2);
        this.crankGrid.style.transform = `translate(${dx}svmin, ${dy}svmin)`;
      }
      this.crankGrid.innerHTML = '';
      const domTargets = [];
      for (const item of items) {
        const wrapper = document.createElement('div');
        wrapper.className = 'nt-cell-wrapper';
        const cell = buildCellElement(false);
        const svgId = computeSvgId(item.shape, item.color, item.image, this.theme);
        const boxColor = computeBoxColor(item.shape, item.color, item.image, this.theme);
        const shapeOuterColor = computeShapeOuterColor(item.color, this.theme);
        const videoDesc = useVideo
          ? resolveVideoSceneDescriptor({ shape: item.shape, color: item.color, image: item.image, theme: this.theme, svgId })
          : null;
        const target = applyCellStyle(cell, {
          is3D: false,
          isVisualCrank: true,
          show: true,
          flash: false,
          transparent: false,
          position: '0',
          boxColor,
          svgId,
          shapeOuterColor,
          videoDesc
        });
        if (target) domTargets.push(target);
        wrapper.appendChild(cell);
        this.crankGrid.appendChild(wrapper);
      }
      this._startDomVideoLoop(domTargets);
      return;
    }

    const svgId = computeSvgId(trial.shape, trial.color, trial.image, this.theme);
    const boxColor = computeBoxColor(trial.shape, trial.color, trial.image, this.theme);
    const shapeOuterColor = computeShapeOuterColor(trial.color, this.theme);

    // Morphing WebGL 3D stage path (with INSTANT appear/vanish + live 60fps video scenes!)
    if (this._useMorphStage()) {
      this._stopDomVideoLoop();
      for (const c of this.cells3D) c.classList.add('hidden');
      for (const c of this.cells2D) c.classList.add('hidden');

      const items = [];
      if (trial.position0) {
        const transparent = Boolean(trial.position1);
        for (let i = 0; i < 4; i++) {
          const pos = trial[`position${i}`];
          items.push({
            show: Boolean(pos),
            position: pos || '1-1-1',
            transparent,
            shape: trial.shape,
            color: trial.color,
            image: trial.image,
            boxColor,
            svgId,
            shapeOuterColor
          });
        }
      } else {
        items.push({
          show: Boolean(trial.position && highlight),
          position: trial.position || '1-1-1',
          transparent: false,
          shape: trial.shape,
          color: trial.color,
          image: trial.image,
          boxColor,
          svgId,
          shapeOuterColor
        });
      }
      this.morphStage.renderStimuli({ items, nextTrial, flash });
      return;
    }

    if (this.morphStage) this.morphStage.clearStimuli();

    // Classic CSS 3D / 2D or Position Tally 3D / 2D
    const is3D = this.grid !== 'static2D';
    const cells = is3D ? this.cells3D : this.cells2D;
    const otherCells = is3D ? this.cells2D : this.cells3D;
    for (const c of otherCells) c.classList.add('hidden');

    const videoDesc = useVideo
      ? resolveVideoSceneDescriptor({
        shape: trial.shape,
        color: trial.color,
        image: trial.image,
        theme: this.theme,
        svgId
      })
      : null;

    const domTargets = [];
    if (trial.position0) {
      const transparent = is3D && Boolean(trial.position1);
      for (let i = 0; i < 4; i++) {
        const pos = trial[`position${i}`];
        const target = applyCellStyle(cells[i], {
          is3D,
          isVisualCrank: false,
          show: Boolean(pos),
          flash: Boolean(flash),
          transparent,
          position: pos || '0-0-0',
          boxColor,
          svgId,
          shapeOuterColor,
          videoDesc: pos ? videoDesc : null
        });
        if (target) domTargets.push(target);
      }
    } else {
      const show = Boolean(trial.position && highlight);
      const target = applyCellStyle(cells[0], {
        is3D,
        isVisualCrank: false,
        show,
        flash: false,
        transparent: false,
        position: trial.position || '0-0-0',
        boxColor,
        svgId,
        shapeOuterColor,
        videoDesc: show ? videoDesc : null
      });
      if (target) domTargets.push(target);
      for (let i = 1; i < 4; i++) {
        cells[i].classList.add('hidden');
      }
    }

    this._startDomVideoLoop(domTargets);
  }

  clearStimulus() {
    this._stopDomVideoLoop();
    if (this.morphStage) this.morphStage.clearStimuli();
    this.renderTrial({ trial: {}, highlight: false, flash: false });
  }

  setMorphTimeOverride(sec) {
    return this.morphStage ? this.morphStage.setMorphTimeOverride(sec) : null;
  }

  getMorphSnapshot() {
    return this.morphStage ? this.morphStage.getMorphSnapshot() : null;
  }
}

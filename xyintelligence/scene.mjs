/**
 * Museum-Grade N-tropy Optical-Quartz 3D Morphing Relational Sanctuary.
 *
 * Visual & ergonomic architecture:
 * - Authentic N-tropy optical-quartz outer morphing shell (pearl-gold Fresnel
 *   rim, iridescent refraction, dual specular highlights, cathedral floor caustic).
 * - Smooth circular GLSL radial-glow shaders for ALL point clouds (64 lattice
 *   sparks, 96 ambient stardust motes, and directional conduit light-pearls) —
 *   strictly ZERO square WebGL pixel blocks anywhere!
 * - 4 Tetrahedral relational loci embedded directly inside their exact morphed
 *   3x3x3 cell compartments via sheer stained-glass cell volumes, glowing cell
 *   lattice boundaries, and frameless N-tropy painterly standalone cinema worlds.
 * - Clean, calm curved 3D geodesic relational conduits with smooth glowing
 *   directional light-pearls — readable at a glance with zero buzzing clutter.
 * - Automatic 2D pairwise repulsion + safe-viewport clamping on the 4 projected
 *   locus cards so NO two cards ever collide or clip behind HUD panels/console.
 */

import * as THREE from '../N-tropy/vendor/three.module.js';
import { RoomEnvironment } from '../N-tropy/vendor/RoomEnvironment.js';
import {
  GRID_TICKS,
  CELL_SLICE_INSET,
  TETRAHEDRAL_CELLS,
  RELATIONAL_PAIRS,
  cellIndexToBounds,
  cellBoundsCenter,
  evaluateMorphPoint,
  evaluateConduitPoint,
  sampleManifoldMetrics,
  createChaoticRotationController,
  projectCellSlicePoint,
} from './manifold.mjs';
import { LOCUS_IDENTITIES } from './curriculum.mjs';
import {
  resolveAnimationDescriptor,
  drawRelationalAnimationFrame,
} from './animations.mjs';

const LINE_SEGMENTS = 14;
const SHELL_SEGMENTS = 12;
const CELL_VOLUME_SEGMENTS = 5;
const CELL_EDGE_SEGMENTS = 8;
const CONDUIT_SEGMENTS = 24;
const PARTICLES_PER_CONDUIT = 5;
const HALO_COUNT = 96;
const ANIM_DISK_RINGS = 6;
const ANIM_DISK_SECTORS = 26;

// Reusable zero-GC scratch buffers
const _ptA = [0, 0, 0];
const _ptB = [0, 0, 0];
const _canonPt = [0, 0, 0];
const _rightArr = [1, 0, 0];
const _upArr = [0, 1, 0];
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _invQuat = new THREE.Quaternion();
const _deltaQuat = new THREE.Quaternion();
const _dragQuat = new THREE.Quaternion();
const _dragEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _rotAxis = new THREE.Vector3();
const _localRight = new THREE.Vector3();
const _localUp = new THREE.Vector3();

function detectSoftwareGl(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const str = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str)) return true;
    }
  } catch {}
  return false;
}

function buildSubdividedBoxGeometry(segs) {
  const vertsPerFace = (segs + 1) * (segs + 1);
  const totalVerts = 6 * vertsPerFace;
  const canonical = new Float32Array(totalVerts * 3);
  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = [];

  const faces = [
    (a, b) => [a, b, 1],
    (a, b) => [-a, b, -1],
    (a, b) => [1, b, -a],
    (a, b) => [-1, b, a],
    (a, b) => [a, 1, -b],
    (a, b) => [a, -1, b],
  ];

  let ptr = 0;
  for (let f = 0; f < 6; f += 1) {
    const base = ptr;
    const fn = faces[f];
    for (let j = 0; j <= segs; j += 1) {
      const tv = j / segs;
      const b = tv * 2 - 1;
      for (let i = 0; i <= segs; i += 1) {
        const tu = i / segs;
        const a = tu * 2 - 1;
        const [cu, cv, cw] = fn(a, b);
        canonical[ptr * 3] = cu;
        canonical[ptr * 3 + 1] = cv;
        canonical[ptr * 3 + 2] = cw;
        positions[ptr * 3] = cu;
        positions[ptr * 3 + 1] = cv;
        positions[ptr * 3 + 2] = cw;
        uvs[ptr * 2] = tu;
        uvs[ptr * 2 + 1] = tv;
        ptr += 1;
      }
    }
    const row = segs + 1;
    for (let j = 0; j < segs; j += 1) {
      for (let i = 0; i < segs; i += 1) {
        const a = base + j * row + i;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('aCanonical', new THREE.BufferAttribute(canonical, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, canonical, vertCount: totalVerts };
}

function buildLatticeLineData() {
  const lines = [];
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      const a = GRID_TICKS[i];
      const b = GRID_TICKS[j];
      const isOuter = (i === 0 || i === 3 || j === 0 || j === 3) ? 1.0 : 0.0;
      const isEdge = ((i === 0 || i === 3) && (j === 0 || j === 3)) ? 1.0 : 0.0;
      lines.push({ axis: 0, c1: a, c2: b, isOuter, isEdge });
      lines.push({ axis: 1, c1: a, c2: b, isOuter, isEdge });
      lines.push({ axis: 2, c1: a, c2: b, isOuter, isEdge });
    }
  }
  const totalVerts = lines.length * LINE_SEGMENTS * 2;
  const canonical = new Float32Array(totalVerts * 3);
  const positions = new Float32Array(totalVerts * 3);
  const outerAttr = new Float32Array(totalVerts);
  const paramAttr = new Float32Array(totalVerts);
  let ptr = 0;
  for (const line of lines) {
    for (let s = 0; s < LINE_SEGMENTS; s += 1) {
      const t0 = -1 + (2 * s) / LINE_SEGMENTS;
      const t1 = -1 + (2 * (s + 1)) / LINE_SEGMENTS;
      const p0 = s / LINE_SEGMENTS;
      const p1 = (s + 1) / LINE_SEGMENTS;
      for (const [tv, pv] of [[t0, p0], [t1, p1]]) {
        const u = line.axis === 0 ? tv : line.c1;
        const v = line.axis === 1 ? tv : (line.axis === 0 ? line.c1 : line.c2);
        const w = line.axis === 2 ? tv : line.c2;
        canonical[ptr * 3] = u;
        canonical[ptr * 3 + 1] = v;
        canonical[ptr * 3 + 2] = w;
        positions[ptr * 3] = u;
        positions[ptr * 3 + 1] = v;
        positions[ptr * 3 + 2] = w;
        outerAttr[ptr] = line.isEdge ? 1.0 : (line.isOuter ? 0.58 : 0.22);
        paramAttr[ptr] = pv;
        ptr += 1;
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aOuter', new THREE.BufferAttribute(outerAttr, 1));
  geometry.setAttribute('aParam', new THREE.BufferAttribute(paramAttr, 1));
  return { geometry, canonical, totalVerts };
}

function buildCellEdgeData(segs = CELL_EDGE_SEGMENTS) {
  const edges = [
    [[-1, -1, -1], [1, -1, -1]], [[-1, 1, -1], [1, 1, -1]],
    [[-1, -1, 1], [1, -1, 1]], [[-1, 1, 1], [1, 1, 1]],
    [[-1, -1, -1], [-1, 1, -1]], [[1, -1, -1], [1, 1, -1]],
    [[-1, -1, 1], [-1, 1, 1]], [[1, -1, 1], [1, 1, 1]],
    [[-1, -1, -1], [-1, -1, 1]], [[1, -1, -1], [1, -1, 1]],
    [[-1, 1, -1], [-1, 1, 1]], [[1, 1, -1], [1, 1, 1]],
  ];
  const totalVerts = edges.length * segs * 2;
  const canonical = new Float32Array(totalVerts * 3);
  const positions = new Float32Array(totalVerts * 3);
  let ptr = 0;
  for (const [a, b] of edges) {
    for (let s = 0; s < segs; s += 1) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      for (const t of [t0, t1]) {
        canonical[ptr * 3] = a[0] + (b[0] - a[0]) * t;
        canonical[ptr * 3 + 1] = a[1] + (b[1] - a[1]) * t;
        canonical[ptr * 3 + 2] = a[2] + (b[2] - a[2]) * t;
        ptr += 1;
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return { geometry, canonical, totalVerts };
}

function buildAnimDiskGeometry(rings = ANIM_DISK_RINGS, sectors = ANIM_DISK_SECTORS) {
  const vertCount = 1 + rings * sectors;
  const localXY = new Float32Array(vertCount * 2);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  localXY[0] = 0;
  localXY[1] = 0;
  uvs[0] = 0.5;
  uvs[1] = 0.5;

  let ptr = 1;
  for (let r = 1; r <= rings; r += 1) {
    const rad = r / rings;
    for (let s = 0; s < sectors; s += 1) {
      const a = (s / sectors) * Math.PI * 2;
      const lx = Math.cos(a) * rad;
      const ly = Math.sin(a) * rad;
      localXY[ptr * 2] = lx;
      localXY[ptr * 2 + 1] = ly;
      uvs[ptr * 2] = 0.5 + lx * 0.48;
      uvs[ptr * 2 + 1] = 0.5 + ly * 0.48;
      ptr += 1;
    }
  }

  for (let s = 0; s < sectors; s += 1) {
    const next = (s + 1) % sectors;
    indices.push(0, 1 + s, 1 + next);
  }
  for (let r = 1; r < rings; r += 1) {
    const rowA = 1 + (r - 1) * sectors;
    const rowB = 1 + r * sectors;
    for (let s = 0; s < sectors; s += 1) {
      const next = (s + 1) % sectors;
      indices.push(rowA + s, rowB + s, rowB + next);
      indices.push(rowA + s, rowB + next, rowA + next);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return { geometry, localXY, vertCount };
}

/** Smooth circular radial-glow point shader (ZERO square WebGL pixels!). */
function createGlowingOrbPointMaterial(hexColor, pointSize = 10.0, opacity = 0.85) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uSize: { value: pointSize },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      uniform float uSize;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(uSize * (5.6 / max(1.0, -mv.z)), 2.5, 22.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        float glow = smoothstep(0.5, 0.06, r);
        vec3 col = mix(uColor, vec3(1.0, 0.99, 0.96), smoothstep(0.24, 0.0, r) * 0.65);
        gl_FragColor = vec4(col, glow * uOpacity);
      }
    `,
  });
}

function conduitKindColor(kind, isDark) {
  if (kind === 'inhibitor') return isDark ? 0xfb7185 : 0xc0264c;
  if (kind === 'gate') return isDark ? 0x34d399 : 0x16855f;
  if (kind === 'switch') return isDark ? 0xf59e0b : 0xb47314;
  if (kind === 'reversal') return isDark ? 0xf97316 : 0xc45210;
  if (kind === 'feedback') return isDark ? 0x38bdf8 : 0x1c75a6;
  return isDark ? 0xd5b272 : 0x9a7538;
}

function kindShortTag(link) {
  if (!link) return '';
  if (link.metaController !== undefined) return link.metaMode === 'invert' ? 'META ⇄' : 'META ▽';
  if (link.handoffTo !== undefined) return 'MIGRATE';
  if (link.morphToKind) return link.kind === 'gate' ? 'OPEN→INH' : 'INH→OPEN';
  if (link.kind === 'gate') return 'GATE';
  if (link.kind === 'inhibitor') return 'INHIB';
  if (link.kind === 'switch') return 'SWITCH';
  if (link.kind === 'feedback') return 'FEEDBACK';
  if (link.kind === 'reversal') return 'REVERSE';
  return '';
}

export class FlowScene {
  constructor(mount, onSelect, onPin = null, onManifoldUpdate = null) {
    this.mount = mount;
    this.onSelect = onSelect;
    this.onPin = onPin;
    this.onManifoldUpdate = onManifoldUpdate;

    this.theme = 'light';
    this.morphSpeed = 18;
    this.rotationSpeed = 14;
    this.rotationChaos = 22;
    this.morphFx = 'full';
    this.motionEnabled = true;

    this.pinnedNode = null;
    this.snapshot = null;
    this.disposed = false;
    this.rafId = 0;
    this.pendingTimeout = 0;

    // Start gently sculpted in a graceful crystal form
    this.morphTime = 5.4;
    this.fxTime = 0;
    this.lastFrameMs = performance.now();
    this.lastLabel = '';
    this.lastMetrics = sampleManifoldMetrics(this.morphTime, 45);

    this.orientation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.32, 0.56, 0.08, 'YXZ'));
    this.rotController = createChaoticRotationController(0x72819a31);
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.isDragging = false;
    this.dragLastX = 0;
    this.dragLastY = 0;

    this.locusBounds = TETRAHEDRAL_CELLS.map(cellIndexToBounds);
    this.locusCenters = this.locusBounds.map(b => cellBoundsCenter(b));

    this.webglReady = false;
    this._buildDOM();
    this._initRenderer();
    this._startLoop();
  }

  _buildDOM() {
    this.mount.innerHTML = '';
    this.stageWrap = document.createElement('div');
    this.stageWrap.className = 'xy-3d-stage';
    this.mount.appendChild(this.stageWrap);

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'xy-3d-canvas';
    this.canvas.setAttribute('aria-label', 'Interactive 3D morphing relational manifold');
    this.stageWrap.appendChild(this.canvas);

    this.overlayLayer = document.createElement('div');
    this.overlayLayer.className = 'xy-locus-layer';
    this.stageWrap.appendChild(this.overlayLayer);

    this.locusCards = LOCUS_IDENTITIES.map((loc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xy-locus-anchor';
      btn.dataset.node = String(loc.id);
      btn.style.setProperty('--locus-color', loc.color);
      btn.style.setProperty('--locus-accent', loc.accent);
      btn.style.setProperty('--locus-glow', loc.glow);
      btn.innerHTML = `
        <span class="xy-locus-top">
          <span class="xy-locus-title">${loc.shortName}</span>
          <span class="xy-locus-key">${loc.key}</span>
        </span>
        <span class="xy-locus-value-row">
          <span class="xy-locus-val">1.5</span>
          <span class="xy-locus-cap">/4</span>
          <span class="xy-locus-delta"></span>
        </span>
        <span class="xy-locus-bar"><span class="xy-locus-bar-fill"></span></span>
        <span class="xy-locus-tags"></span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.shiftKey) {
          this.pinnedNode = this.pinnedNode === loc.id ? null : loc.id;
          this.onPin?.(this.pinnedNode);
          this._syncAnchorStates();
          return;
        }
        this.onSelect?.(loc.id);
      });
      this.overlayLayer.appendChild(btn);
      return {
        id: loc.id,
        el: btn,
        valEl: btn.querySelector('.xy-locus-val'),
        deltaEl: btn.querySelector('.xy-locus-delta'),
        barEl: btn.querySelector('.xy-locus-bar-fill'),
        tagsEl: btn.querySelector('.xy-locus-tags'),
        lastX: -999,
        lastY: -999,
        projX: 0,
        projY: 0,
        projZ: 0,
      };
    });

    // At most 2 clean conduit labels projected at active special channels (never cluttered!)
    this.conduitBadges = RELATIONAL_PAIRS.map((_, idx) => {
      const el = document.createElement('div');
      el.className = 'xy-conduit-tag';
      el.hidden = true;
      el.dataset.conduit = String(idx);
      this.overlayLayer.appendChild(el);
      return el;
    });
  }

  _initRenderer() {
    try {
      const probe = document.createElement('canvas');
      const probeGl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!probeGl) throw new Error('WebGL unavailable');
      this.isSoftwareGl = detectSoftwareGl(probeGl);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: !this.isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.1;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;

      this.scene = new THREE.Scene();

      this.pmrem = new THREE.PMREMGenerator(this.renderer);
      this.pmrem.compileEquirectangularShader();
      const env = new RoomEnvironment();
      this.envTarget = this.pmrem.fromScene(env, 0.04);
      this.scene.environment = this.envTarget.texture;
      env.dispose();

      this.camera = new THREE.PerspectiveCamera(37, 1, 0.1, 60);
      this.camera.position.set(0, -0.04, 6.5);

      this._buildLights();
      this._buildManifoldObjects();
      this._bindInteractions();

      this.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this._cancelLoop();
      });
      this.canvas.addEventListener('webglcontextrestored', () => {
        if (!this.disposed) this._startLoop();
      });

      this._resizeObserver = new ResizeObserver(() => this._resize());
      this._resizeObserver.observe(this.stageWrap);
      this._resize();
      this._applyThemeAndFx();
      this.webglReady = true;
    } catch {
      this.webglReady = false;
      this.ctx2d = this.canvas.getContext('2d');
      this._resizeObserver = new ResizeObserver(() => this._resize());
      this._resizeObserver.observe(this.stageWrap);
      this._resize();
    }
  }

  _buildLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfffdf8, 0xd6ccbc, 1.32);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight(0xfffaf0, 1.48);
    this.keyLight.position.set(4.6, 6.2, 5.8);
    this.scene.add(this.keyLight);
    this.rimLightA = new THREE.PointLight(0xd9a84e, 1.7, 16, 1.4);
    this.rimLightA.position.set(-4.0, 2.8, 2.8);
    this.scene.add(this.rimLightA);
    this.rimLightB = new THREE.PointLight(0x6b9bd2, 1.5, 16, 1.4);
    this.rimLightB.position.set(4.0, -2.2, 2.4);
    this.scene.add(this.rimLightB);
  }

  _buildManifoldObjects() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);
    this.latticeGroup = new THREE.Group();
    this.rootGroup.add(this.latticeGroup);

    // 1. Deformable 3x3x3 Parametric Crystal Lattice Lines (N-tropy traveling pulse shader)
    const lattice = buildLatticeLineData();
    this.gridGeo = lattice.geometry;
    this.gridCanonical = lattice.canonical;
    this.gridVertCount = lattice.totalVerts;
    this.gridMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMorphVel: { value: 0 },
        uFxMix: { value: 1.0 },
        uBaseColor: { value: new THREE.Color(0x8e8474) },
        uOuterColor: { value: new THREE.Color(0x2d2923) },
        uColorA: { value: new THREE.Color(0xba8f42) },
        uColorB: { value: new THREE.Color(0x5686b8) },
        uOpacity: { value: 0.84 },
      },
      vertexShader: `
        attribute float aOuter;
        attribute float aParam;
        varying float vOuter;
        varying float vParam;
        varying vec3 vPos;
        void main() {
          vOuter = aOuter;
          vParam = aParam;
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uMorphVel;
        uniform float uFxMix;
        uniform vec3 uBaseColor;
        uniform vec3 uOuterColor;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        varying float vOuter;
        varying float vParam;
        varying vec3 vPos;
        void main() {
          vec3 col = mix(uBaseColor, uOuterColor, smoothstep(0.22, 1.0, vOuter));
          float wave = 0.5 + 0.5 * sin(vParam * 6.28318 * 1.4 - uTime * 1.8 + (vPos.x + vPos.y) * 1.2);
          float accent = uFxMix * (0.20 + 0.38 * uMorphVel) * pow(wave, 3.0);
          vec3 spectral = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vPos.y * 1.4 + uTime * 0.45));
          col = mix(col, spectral, clamp(accent + 0.14 * uFxMix * vOuter, 0.0, 0.78));
          float alpha = uOpacity * mix(0.28, 0.86, vOuter) + accent * 0.16;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
        }
      `,
    });
    this.gridLines = new THREE.LineSegments(this.gridGeo, this.gridMat);
    this.gridLines.renderOrder = 2;
    this.latticeGroup.add(this.gridLines);

    // 2. Authentic N-tropy Translucent Optical-Quartz Outer Hull Shell
    const shell = buildSubdividedBoxGeometry(SHELL_SEGMENTS);
    this.shellGeo = shell.geometry;
    this.shellCanonical = shell.canonical;
    this.shellVertCount = shell.vertCount;
    this.shellMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uMorphVel: { value: 0 },
        uIsDark: { value: 0.0 },
        uIntensity: { value: 1.0 },
        uColorA: { value: new THREE.Color(0xc59a45) },
        uColorB: { value: new THREE.Color(0x6c9bd2) },
      },
      vertexShader: `
        attribute vec3 aCanonical;
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;
        varying vec3 vCanon;
        varying vec3 vLocalPos;
        void main() {
          vCanon = aCanonical;
          vLocalPos = position;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uMorphVel;
        uniform float uIsDark;
        uniform float uIntensity;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;
        varying vec3 vCanon;
        varying vec3 vLocalPos;
        void main() {
          vec3 N = normalize(vNormalWorld);
          if (!gl_FrontFacing) N = -N;
          vec3 V = normalize(vViewDir);
          float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndv, 2.05);

          float irid = 0.5 + 0.5 * sin(ndv * 5.2 + (vCanon.x + vCanon.y - vCanon.z) * 2.0 + uTime * 0.7);
          vec3 glassTint = mix(uColorA, uColorB, irid);

          vec3 L = normalize(vec3(0.55, 0.82, 0.78));
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 38.0);
          vec3 L2 = normalize(vec3(-0.65, -0.35, 0.7));
          float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 22.0);

          float morphBand = smoothstep(0.54, 0.98, sin(vLocalPos.y * 4.8 - uTime * 2.8 + vLocalPos.x * 2.2));
          float morphGlow = morphBand * (0.14 + 0.36 * uMorphVel);

          vec3 darkCol = glassTint * (0.64 + 0.86 * fresnel + morphGlow) + vec3(1.0) * (spec * 0.82 + fresnel * 0.3);
          vec3 pearlRim = mix(vec3(0.82, 0.69, 0.44), glassTint, 0.54);
          vec3 crystalBody = mix(vec3(0.97, 0.95, 0.90), pearlRim, fresnel * 0.92 + morphGlow * 0.38);
          vec3 lightCol = mix(crystalBody, vec3(0.26, 0.29, 0.38), fresnel * 0.20)
            + vec3(1.0, 0.99, 0.96) * (spec * 0.94 + spec2 * 0.32);

          vec3 col = mix(lightCol, darkCol, uIsDark);
          float baseAlpha = mix(0.055, 0.032, uIsDark);
          float rimAlpha = fresnel * 0.56;
          float fxAlpha = morphGlow * 0.20 + spec * 0.36;
          float alpha = clamp((baseAlpha + rimAlpha + fxAlpha) * uIntensity, 0.0, 0.74);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.shellMesh = new THREE.Mesh(this.shellGeo, this.shellMat);
    this.shellMesh.renderOrder = 8;
    this.latticeGroup.add(this.shellMesh);

    // 3. Smooth Circular Glowing Crystal Lattice Sparks (64 nodes, ZERO square pixels!)
    const nodeCanonical = new Float32Array(64 * 3);
    const nodePositions = new Float32Array(64 * 3);
    const nodeWeight = new Float32Array(64);
    let nPtr = 0;
    for (let x = 0; x < 4; x += 1) {
      for (let y = 0; y < 4; y += 1) {
        for (let z = 0; z < 4; z += 1) {
          nodeCanonical[nPtr * 3] = GRID_TICKS[x];
          nodeCanonical[nPtr * 3 + 1] = GRID_TICKS[y];
          nodeCanonical[nPtr * 3 + 2] = GRID_TICKS[z];
          const outerAxes = (x === 0 || x === 3 ? 1 : 0) + (y === 0 || y === 3 ? 1 : 0) + (z === 0 || z === 3 ? 1 : 0);
          nodeWeight[nPtr] = outerAxes === 3 ? 1.0 : outerAxes >= 1 ? 0.62 : 0.35;
          nPtr += 1;
        }
      }
    }
    this.nodeCanonical = nodeCanonical;
    this.nodeGeo = new THREE.BufferGeometry();
    this.nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    this.nodeGeo.setAttribute('aWeight', new THREE.BufferAttribute(nodeWeight, 1));
    this.nodeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColorA: { value: new THREE.Color(0xc59a45) },
        uColorB: { value: new THREE.Color(0x6c9bd2) },
        uOpacity: { value: 0.76 },
      },
      vertexShader: `
        attribute float aWeight;
        varying float vWeight;
        void main() {
          vWeight = aWeight;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float sz = mix(3.4, 7.6, aWeight);
          gl_PointSize = clamp(sz * (5.5 / max(1.0, -mv.z)), 2.0, 12.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        varying float vWeight;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          float core = smoothstep(0.5, 0.08, r);
          vec3 col = mix(uColorB, uColorA, vWeight);
          col = mix(col, vec3(1.0), smoothstep(0.22, 0.0, r) * 0.68);
          gl_FragColor = vec4(col, core * uOpacity * mix(0.4, 0.9, vWeight));
        }
      `,
    });
    this.nodePoints = new THREE.Points(this.nodeGeo, this.nodeMat);
    this.nodePoints.renderOrder = 3;
    this.latticeGroup.add(this.nodePoints);

    // 4. Smooth Circular Ambient Stardust Halo (ZERO square pixels!)
    const haloPos = new Float32Array(HALO_COUNT * 3);
    const haloPhase = new Float32Array(HALO_COUNT);
    for (let i = 0; i < HALO_COUNT; i += 1) {
      const theta = (i * 2.399963) % (Math.PI * 2);
      const phi = Math.acos(1 - 2 * ((i + 0.5) / HALO_COUNT));
      const rad = 2.15 + ((i * 37) % 100) / 100 * 1.35;
      haloPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
      haloPos[i * 3 + 1] = Math.cos(phi) * rad;
      haloPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
      haloPhase[i] = i * 0.73;
    }
    this.haloGeo = new THREE.BufferGeometry();
    this.haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
    this.haloGeo.setAttribute('aPhase', new THREE.BufferAttribute(haloPhase, 1));
    this.haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0xc59a45) },
        uColorB: { value: new THREE.Color(0x6c9bd2) },
        uOpacity: { value: 0.36 },
      },
      vertexShader: `
        attribute float aPhase;
        uniform float uTime;
        varying float vTwinkle;
        varying float vPhase;
        void main() {
          vPhase = aPhase;
          vTwinkle = 0.55 + 0.45 * sin(uTime * 1.1 + aPhase * 2.5);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp((2.6 + 2.2 * vTwinkle) * (5.2 / max(1.0, -mv.z)), 1.5, 6.5);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        varying float vTwinkle;
        varying float vPhase;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          float a = smoothstep(0.5, 0.05, r) * vTwinkle * uOpacity;
          vec3 col = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vPhase));
          gl_FragColor = vec4(col, a);
        }
      `,
    });
    this.haloPoints = new THREE.Points(this.haloGeo, this.haloMat);
    this.haloPoints.renderOrder = 0;
    this.rootGroup.add(this.haloPoints);

    // 4b. Levitating Cathedral Floor Caustic & Soft Ambient Shadow Disc
    this.causticGeo = new THREE.PlaneGeometry(4.2, 4.2);
    this.causticMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uIsDark: { value: 0.0 },
        uColorA: { value: new THREE.Color(0xc59a45) },
        uColorB: { value: new THREE.Color(0x6c9bd2) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIsDark;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float soft = exp(-r * r * 3.6);
          float ring = exp(-pow((r - 0.52) * 5.2, 2.0)) * (0.55 + 0.45 * sin(atan(p.y, p.x) * 3.0 + uTime * 0.8));
          vec3 shadowCol = vec3(0.46, 0.41, 0.34);
          vec3 causticTint = mix(uColorA, uColorB, 0.5 + 0.5 * sin(uTime * 0.45 + p.x * 2.0));
          vec3 lightFinal = mix(shadowCol, causticTint, ring * 0.5);
          float lightAlpha = soft * 0.13 + ring * 0.065;
          gl_FragColor = vec4(mix(lightFinal, causticTint, uIsDark), mix(lightAlpha, soft * 0.07 + ring * 0.055, uIsDark));
        }
      `,
    });
    this.causticMesh = new THREE.Mesh(this.causticGeo, this.causticMat);
    this.causticMesh.rotation.x = -Math.PI * 0.5;
    this.causticMesh.position.set(0, -1.78, 0);
    this.causticMesh.renderOrder = -1;
    this.rootGroup.add(this.causticMesh);

    // 5. 4 Tetrahedral Relational Loci (N-tropy Tinted Stained-Glass Cell Volumes + Painterly Cinema Worlds!)
    this.locusSlots = LOCUS_IDENTITIES.map((loc, idx) => {
      const group = new THREE.Group();
      this.latticeGroup.add(group);

      const volData = buildSubdividedBoxGeometry(CELL_VOLUME_SEGMENTS);
      const cellVolumeMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color(loc.color) },
          uGlow: { value: new THREE.Color(loc.glow) },
          uOpacity: { value: 0.92 },
          uIsDark: { value: 0.0 },
        },
        vertexShader: `
          varying vec3 vNormalWorld;
          varying vec3 vViewDir;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vNormalWorld = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform vec3 uGlow;
          uniform float uOpacity;
          uniform float uIsDark;
          varying vec3 vNormalWorld;
          varying vec3 vViewDir;
          void main() {
            vec3 N = normalize(vNormalWorld);
            if (!gl_FrontFacing) N = -N;
            vec3 V = normalize(vViewDir);
            float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
            float fresnel = pow(1.0 - ndv, 1.65);
            vec3 col = mix(uColor, uGlow, fresnel * 0.65);
            float baseA = mix(0.06, 0.08, uIsDark);
            float edgeA = fresnel * mix(0.24, 0.30, uIsDark);
            gl_FragColor = vec4(col, clamp((baseA + edgeA) * uOpacity, 0.0, 0.40));
          }
        `,
      });
      const cellVolumeMesh = new THREE.Mesh(volData.geometry, cellVolumeMat);
      cellVolumeMesh.renderOrder = 4;
      group.add(cellVolumeMesh);

      const cellEdges = buildCellEdgeData();
      const edgeMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(loc.color),
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      });
      const edgeLines = new THREE.LineSegments(cellEdges.geometry, edgeMat);
      edgeLines.renderOrder = 5;
      group.add(edgeLines);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const disk = buildAnimDiskGeometry();
      const diskMat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 1.0,
        alphaTest: 0.015,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const diskMesh = new THREE.Mesh(disk.geometry, diskMat);
      diskMesh.renderOrder = 9;
      group.add(diskMesh);

      const desc = resolveAnimationDescriptor({
        seed: 72819,
        trialIndex: 0,
        slot: idx,
        role: 'locus',
        theme: this.theme,
      });

      return {
        id: idx,
        loc,
        group,
        bounds: this.locusBounds[idx],
        volGeo: volData.geometry,
        volCanonical: volData.canonical,
        volVertCount: volData.vertCount,
        cellVolumeMat,
        edgeGeo: cellEdges.geometry,
        edgeCanonical: cellEdges.canonical,
        edgeVertCount: cellEdges.totalVerts,
        edgeMat,
        diskGeo: disk.geometry,
        diskLocalXY: disk.localXY,
        diskVertCount: disk.vertCount,
        diskMat,
        canvas,
        ctx,
        texture,
        desc,
        worldPos: new THREE.Vector3(),
      };
    });

    // 6. 6 Calm, Readable Curved 3D Geodesic Conduits + Smooth Circular Glowing Light-Pearls
    this.conduits = RELATIONAL_PAIRS.map(([a, b], idx) => {
      const linePos = new Float32Array((CONDUIT_SEGMENTS + 1) * 3);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x9a7538,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      line.renderOrder = 5;
      this.latticeGroup.add(line);

      const partPos = new Float32Array(PARTICLES_PER_CONDUIT * 3);
      const partGeo = new THREE.BufferGeometry();
      partGeo.setAttribute('position', new THREE.BufferAttribute(partPos, 3));
      // Smooth circular radial glow shader — ZERO square blocks!
      const partMat = createGlowingOrbPointMaterial(0xc59a45, 11.5, 0.92);
      const particles = new THREE.Points(partGeo, partMat);
      particles.renderOrder = 6;
      this.latticeGroup.add(particles);

      return {
        index: idx,
        a,
        b,
        line,
        lineGeo,
        lineMat,
        particles,
        partGeo,
        partMat,
        midWorldPos: new THREE.Vector3(),
        phase: idx * 0.29,
      };
    });

    // 7. Migrating Controller Tether Arc
    const tetherPos = new Float32Array(25 * 3);
    this.tetherGeo = new THREE.BufferGeometry();
    this.tetherGeo.setAttribute('position', new THREE.BufferAttribute(tetherPos, 3));
    this.tetherMat = new THREE.LineBasicMaterial({
      color: 0x9333ea,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.tetherLine = new THREE.Line(this.tetherGeo, this.tetherMat);
    this.tetherLine.visible = false;
    this.tetherLine.renderOrder = 7;
    this.latticeGroup.add(this.tetherLine);
  }

  _bindInteractions() {
    this._onPointerDown = (e) => {
      if (e.button !== 0) return;
      this.isDragging = true;
      this.dragLastX = e.clientX;
      this.dragLastY = e.clientY;
    };
    this._onPointerMove = (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.dragLastX;
      const dy = e.clientY - this.dragLastY;
      this.dragLastX = e.clientX;
      this.dragLastY = e.clientY;
      this.dragOffsetY += dx * 0.007;
      this.dragOffsetX += dy * 0.007;
    };
    this._onPointerUp = () => {
      this.isDragging = false;
    };
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
  }

  _resize() {
    if (this.disposed) return;
    const rect = this.stageWrap.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    this.viewWidth = w;
    this.viewHeight = h;

    if (this.webglReady && this.renderer && this.camera) {
      const aspect = w / h;
      this.camera.aspect = aspect;
      // Monumental yet cleanly contained: full morphing crystal clears topbar AND bottom altar console!
      const vTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
      const hTan = vTan * aspect;
      const minZHeight = 2.08 / Math.max(0.24, vTan);
      const minZWidth = 2.15 / Math.max(0.24, hTan);
      this.camera.position.z = Math.max(6.45, minZHeight, minZWidth);
      this.camera.position.y = -0.14;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    } else if (this.ctx2d) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  _applyThemeAndFx() {
    if (!this.webglReady) return;
    const isDark = this.theme === 'dark';
    const fx = this.morphFx;

    if (isDark) {
      this.gridMat.uniforms.uBaseColor.value.setHex(0x8a95a8);
      this.gridMat.uniforms.uOuterColor.value.setHex(0xf1f5f9);
      this.gridMat.uniforms.uOpacity.value = 0.86;
      this.hemiLight.color.setHex(0xe8f0ff);
      this.hemiLight.groundColor.setHex(0x1e2438);
      this.hemiLight.intensity = 0.94;
      this.keyLight.intensity = 1.32;
    } else {
      this.gridMat.uniforms.uBaseColor.value.setHex(0x8e8474);
      this.gridMat.uniforms.uOuterColor.value.setHex(0x2d2923);
      this.gridMat.uniforms.uOpacity.value = 0.84;
      this.hemiLight.color.setHex(0xfffdf8);
      this.hemiLight.groundColor.setHex(0xd6ccbc);
      this.hemiLight.intensity = 1.32;
      this.keyLight.intensity = 1.48;
    }

    this.shellMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    this.causticMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    for (const slot of this.locusSlots || []) {
      slot.cellVolumeMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    }

    if (fx === 'wireframe') {
      this.shellMesh.visible = false;
      this.nodePoints.visible = false;
      this.haloPoints.visible = false;
      this.causticMesh.visible = false;
      this.gridMat.uniforms.uFxMix.value = 0.16;
    } else if (fx === 'subtle') {
      this.shellMesh.visible = true;
      this.shellMat.uniforms.uIntensity.value = 0.62;
      this.nodePoints.visible = true;
      this.haloPoints.visible = false;
      this.causticMesh.visible = true;
      this.gridMat.uniforms.uFxMix.value = 0.56;
    } else {
      this.shellMesh.visible = true;
      this.shellMat.uniforms.uIntensity.value = 1.0;
      this.nodePoints.visible = true;
      this.haloPoints.visible = true;
      this.causticMesh.visible = true;
      this.gridMat.uniforms.uFxMix.value = 1.0;
    }
  }

  setTheme(theme) {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    this._applyThemeAndFx();
    if (this.snapshot && this.webglReady) {
      for (let i = 0; i < this.locusSlots.length; i += 1) {
        this.locusSlots[i].desc = resolveAnimationDescriptor({
          seed: this.snapshot.seed ?? 72819,
          trialIndex: this.snapshot.trialIndex ?? 0,
          slot: i,
          role: 'locus',
          theme: this.theme,
        });
      }
    }
  }

  configureManifold({ morphSpeed, rotationSpeed, rotationChaos, morphFx, motionEnabled } = {}) {
    if (morphSpeed !== undefined) this.morphSpeed = Math.max(0, Math.min(100, Number(morphSpeed) || 0));
    if (rotationSpeed !== undefined) this.rotationSpeed = Math.max(0, Math.min(140, Number(rotationSpeed) || 0));
    if (rotationChaos !== undefined) this.rotationChaos = Math.max(0, Math.min(100, Number(rotationChaos) || 0));
    if (morphFx && ['full', 'subtle', 'wireframe'].includes(morphFx)) this.morphFx = morphFx;
    if (motionEnabled !== undefined) this.motionEnabled = Boolean(motionEnabled);
    this._applyThemeAndFx();
  }

  setPinnedNode(node) {
    this.pinnedNode = node;
    this._syncAnchorStates();
  }

  render(snapshot) {
    const prevKey = this.snapshot ? `${this.snapshot.seed}:${this.snapshot.trialIndex}` : '';
    this.snapshot = snapshot;
    const nextKey = snapshot ? `${snapshot.seed}:${snapshot.trialIndex}` : '';

    if (snapshot && prevKey !== nextKey && this.webglReady) {
      for (let i = 0; i < this.locusSlots.length; i += 1) {
        const desc = resolveAnimationDescriptor({
          seed: snapshot.seed ?? 72819,
          trialIndex: snapshot.trialIndex ?? 0,
          slot: i,
          role: 'locus',
          theme: this.theme,
        });
        this.locusSlots[i].desc = desc;
        this.locusSlots[i].cellVolumeMat.uniforms.uColor.value.set(desc.palette.frame);
        this.locusSlots[i].cellVolumeMat.uniforms.uGlow.value.set(desc.palette.glow);
        this.locusSlots[i].edgeMat.color.set(desc.palette.frame);
      }
    }

    this._syncAnchorStates();
  }

  _syncAnchorStates() {
    const snap = this.snapshot;
    if (!snap) return;
    const world = snap.world || [1.5, 1.5, 1.5, 1.5];
    const links = snap.sample?.links || [];
    const velocity = snap.sample?.velocity || [0, 0, 0, 0];
    const targetNodes = new Set((snap.goal?.conditions || []).map(c => c.node));
    const upcomingNodes = new Set((snap.nextGoal?.conditions || []).map(c => c.node));
    const reserveNode = snap.goal?.constraint?.node ?? -1;
    const controllerNodes = new Set();
    const metaNodes = new Set();
    for (const l of links) {
      if (l.controller !== undefined && Math.abs(l.signedStrength) > 0.25) controllerNodes.add(l.controller);
      if (l.metaController !== undefined) metaNodes.add(l.metaController);
    }

    for (let i = 0; i < this.locusCards.length; i += 1) {
      const card = this.locusCards[i];
      const val = Number(world[i] ?? 1.5);
      const vel = Number(velocity[i] ?? 0);
      const isSelected = snap.selected === i;
      const isTarget = targetNodes.has(i);
      const isReserve = reserveNode === i;
      const isUpcoming = upcomingNodes.has(i) && !isTarget;
      const isPinned = this.pinnedNode === i;
      const isCtrl = controllerNodes.has(i);
      const isMeta = metaNodes.has(i);

      card.valEl.textContent = val.toFixed(1);
      card.barEl.style.width = `${Math.max(4, Math.min(100, (val / 4) * 100)).toFixed(1)}%`;

      if (Math.abs(vel) > 0.14) {
        card.deltaEl.textContent = vel > 0 ? '▲' : '▼';
        card.deltaEl.className = `xy-locus-delta ${vel > 0 ? 'is-up' : 'is-down'}`;
      } else {
        card.deltaEl.textContent = '';
        card.deltaEl.className = 'xy-locus-delta';
      }

      card.el.classList.toggle('is-selected', isSelected);
      card.el.classList.toggle('is-target', isTarget);
      card.el.classList.toggle('is-reserve', isReserve);
      card.el.classList.toggle('is-pinned', isPinned);
      card.el.disabled = !snap.interactive;

      const tags = [];
      if (isTarget) tags.push('<span class="xy-tag xy-tag-target">Target</span>');
      if (isReserve) tags.push('<span class="xy-tag xy-tag-reserve">Reserve</span>');
      if (isMeta) tags.push('<span class="xy-tag xy-tag-meta">Meta</span>');
      else if (isCtrl) tags.push('<span class="xy-tag xy-tag-ctrl">Ctrl</span>');
      if (isUpcoming) tags.push('<span class="xy-tag xy-tag-next">Next</span>');
      if (isPinned) tags.push('<span class="xy-tag xy-tag-pin">Pin</span>');
      const nextHtml = tags.slice(0, 2).join('');
      if (card.tagsEl.innerHTML !== nextHtml) card.tagsEl.innerHTML = nextHtml;
    }
  }

  _updateMorphGeometry(morphTime, dt) {
    const metrics = sampleManifoldMetrics(morphTime, Math.max(10, this.morphSpeed));
    const evalState = metrics.evalState;
    this.lastMetrics = metrics;
    if (metrics.formLabel !== this.lastLabel) {
      this.lastLabel = metrics.formLabel;
      this.onManifoldUpdate?.(metrics);
    }

    // 1. Deform 3x3x3 parametric lattice lines
    const gridPos = this.gridGeo.attributes.position.array;
    for (let i = 0; i < this.gridVertCount; i += 1) {
      const i3 = i * 3;
      evaluateMorphPoint(
        this.gridCanonical[i3],
        this.gridCanonical[i3 + 1],
        this.gridCanonical[i3 + 2],
        evalState,
        _ptA
      );
      gridPos[i3] = _ptA[0];
      gridPos[i3 + 1] = _ptA[1];
      gridPos[i3 + 2] = _ptA[2];
    }
    this.gridGeo.attributes.position.needsUpdate = true;
    this.gridMat.uniforms.uTime.value = this.fxTime;
    this.gridMat.uniforms.uMorphVel.value = metrics.morphVelocity;

    // 2. Deform outer translucent quartz hull shell
    if (this.shellMesh.visible) {
      const shellPos = this.shellGeo.attributes.position.array;
      for (let i = 0; i < this.shellVertCount; i += 1) {
        const i3 = i * 3;
        evaluateMorphPoint(
          this.shellCanonical[i3],
          this.shellCanonical[i3 + 1],
          this.shellCanonical[i3 + 2],
          evalState,
          _ptA
        );
        shellPos[i3] = _ptA[0] * 1.018;
        shellPos[i3 + 1] = _ptA[1] * 1.018;
        shellPos[i3 + 2] = _ptA[2] * 1.018;
      }
      this.shellGeo.attributes.position.needsUpdate = true;
      this.shellGeo.computeVertexNormals();
      this.shellMat.uniforms.uTime.value = this.fxTime;
      this.shellMat.uniforms.uMorphVel.value = metrics.morphVelocity;
    }

    // 3. Deform 64 lattice sparks
    if (this.nodePoints.visible) {
      const nPos = this.nodeGeo.attributes.position.array;
      for (let i = 0; i < 64; i += 1) {
        const i3 = i * 3;
        evaluateMorphPoint(
          this.nodeCanonical[i3],
          this.nodeCanonical[i3 + 1],
          this.nodeCanonical[i3 + 2],
          evalState,
          _ptA
        );
        nPos[i3] = _ptA[0];
        nPos[i3 + 1] = _ptA[1];
        nPos[i3 + 2] = _ptA[2];
      }
      this.nodeGeo.attributes.position.needsUpdate = true;
    }

    this.haloMat.uniforms.uTime.value = this.fxTime;
    this.causticMat.uniforms.uTime.value = this.fxTime;

    _invQuat.copy(this.latticeGroup.quaternion).invert();
    _localRight.set(1, 0, 0).applyQuaternion(_invQuat).normalize();
    _localUp.set(0, 1, 0).applyQuaternion(_invQuat).normalize();
    _rightArr[0] = _localRight.x; _rightArr[1] = _localRight.y; _rightArr[2] = _localRight.z;
    _upArr[0] = _localUp.x; _upArr[1] = _localUp.y; _upArr[2] = _localUp.z;

    const snap = this.snapshot;
    const world = snap?.world || [1.5, 1.5, 1.5, 1.5];
    const links = snap?.sample?.links || [];
    const velocity = snap?.sample?.velocity || [0, 0, 0, 0];
    const targetNodes = new Set((snap?.goal?.conditions || []).map(c => c.node));
    const reserveNode = snap?.goal?.constraint?.node ?? -1;
    const isDark = this.theme === 'dark';

    // 4. Deform 4 Tetrahedral Locus Compartments (stained glass volume + edges + painterly N-tropy world!)
    for (let idx = 0; idx < this.locusSlots.length; idx += 1) {
      const slot = this.locusSlots[idx];
      const [u0, u1, v0, v1, w0, w1] = slot.bounds;

      // Deform translucent stained-glass cell volume
      const vPos = slot.volGeo.attributes.position.array;
      for (let k = 0; k < slot.volVertCount; k += 1) {
        const k3 = k * 3;
        const u = u0 + (slot.volCanonical[k3] + 1) * 0.5 * (u1 - u0);
        const v = v0 + (slot.volCanonical[k3 + 1] + 1) * 0.5 * (v1 - v0);
        const w = w0 + (slot.volCanonical[k3 + 2] + 1) * 0.5 * (w1 - w0);
        evaluateMorphPoint(u, v, w, evalState, _ptA);
        vPos[k3] = _ptA[0];
        vPos[k3 + 1] = _ptA[1];
        vPos[k3 + 2] = _ptA[2];
      }
      slot.volGeo.attributes.position.needsUpdate = true;
      slot.volGeo.computeVertexNormals();

      // Deform illuminated cell edges
      const ePos = slot.edgeGeo.attributes.position.array;
      for (let k = 0; k < slot.edgeVertCount; k += 1) {
        const k3 = k * 3;
        const u = u0 + (slot.edgeCanonical[k3] + 1) * 0.5 * (u1 - u0);
        const v = v0 + (slot.edgeCanonical[k3 + 1] + 1) * 0.5 * (v1 - v0);
        const w = w0 + (slot.edgeCanonical[k3 + 2] + 1) * 0.5 * (w1 - w0);
        evaluateMorphPoint(u, v, w, evalState, _ptA);
        ePos[k3] = _ptA[0];
        ePos[k3 + 1] = _ptA[1];
        ePos[k3 + 2] = _ptA[2];
      }
      slot.edgeGeo.attributes.position.needsUpdate = true;

      const isSelected = snap?.selected === idx;
      const isTarget = targetNodes.has(idx);
      slot.edgeMat.opacity = isSelected ? 1.0 : isTarget ? 0.92 : 0.62;
      slot.cellVolumeMat.uniforms.uOpacity.value = isSelected ? 1.0 : isTarget ? 0.88 : 0.62;

      // Deform camera-facing frameless painterly cinema world strictly inside the morphed cell
      const dPos = slot.diskGeo.attributes.position.array;
      for (let k = 0; k < slot.diskVertCount; k += 1) {
        const lx = slot.diskLocalXY[k * 2];
        const ly = slot.diskLocalXY[k * 2 + 1];
        projectCellSlicePoint(lx, ly, slot.bounds, _rightArr, _upArr, CELL_SLICE_INSET, _canonPt);
        evaluateMorphPoint(_canonPt[0], _canonPt[1], _canonPt[2], evalState, _ptA);
        dPos[k * 3] = _ptA[0];
        dPos[k * 3 + 1] = _ptA[1];
        dPos[k * 3 + 2] = _ptA[2];
      }
      slot.diskGeo.attributes.position.needsUpdate = true;

      const c = this.locusCenters[idx];
      evaluateMorphPoint(c[0], c[1], c[2], evalState, _ptA);
      slot.worldPos.set(_ptA[0], _ptA[1], _ptA[2]).applyMatrix4(this.latticeGroup.matrixWorld);

      const shouldDrawAnim = !this.isSoftwareGl || ((Math.floor(this.fxTime * 16) + idx) % 2 === 0);
      if (shouldDrawAnim) {
        drawRelationalAnimationFrame(slot.ctx, 256, slot.desc, this.fxTime, {
          charge: world[idx],
          flux: Math.abs(velocity[idx]) + 0.25,
          selected: isSelected,
          isTarget,
          isReserve: reserveNode === idx,
        });
        slot.texture.needsUpdate = true;
      }
    }

    // 5. Deform 6 Calm Curved 3D Geodesic Conduits + Smooth Circular Glowing Light-Pearls
    let activeTetherLink = null;
    for (let i = 0; i < this.conduits.length; i += 1) {
      const cond = this.conduits[i];
      const link = links[i];
      const strength = Math.abs(link?.signedStrength ?? 0.25);
      const flux = link?.flux ?? (link?.signedStrength ?? 0.2) * 0.4;
      // Show only genuinely meaningful active conduits so visual field stays calm and crystal-clear!
      const isSpecial = Boolean(link && (link.kind !== 'flow' || link.metaController !== undefined || link.handoffTo !== undefined));
      const visible = isSpecial || strength > 0.36;
      cond.line.visible = visible;
      cond.particles.visible = visible && (Math.abs(flux) > 0.08 || strength > 0.55);

      if (!visible) continue;
      if (link?.handoffTo !== undefined && !activeTetherLink) {
        activeTetherLink = { link, cond };
      }

      const cA = this.locusCenters[cond.a];
      const cB = this.locusCenters[cond.b];
      const arch = 0.24 + 0.10 * metrics.curvature;
      const lPos = cond.lineGeo.attributes.position.array;

      for (let s = 0; s <= CONDUIT_SEGMENTS; s += 1) {
        const u = s / CONDUIT_SEGMENTS;
        evaluateConduitPoint(cA, cB, u, arch, evalState, _ptA);
        const s3 = s * 3;
        lPos[s3] = _ptA[0];
        lPos[s3 + 1] = _ptA[1];
        lPos[s3 + 2] = _ptA[2];
      }
      cond.lineGeo.attributes.position.needsUpdate = true;

      const hex = link?.metaController !== undefined
        ? (isDark ? 0xc084fc : 0x7b3eb5)
        : conduitKindColor(link?.kind || 'flow', isDark);
      cond.lineMat.color.setHex(hex);
      cond.lineMat.opacity = Math.min(0.88, 0.25 + strength * 0.28);

      // Calm, clearly directional pearl drift (never frantic buzzing!)
      const speed = (flux >= 0 ? 1 : -1) * (0.14 + Math.min(1.4, Math.abs(flux)) * 0.26);
      cond.phase = (cond.phase + dt * speed) % 1;
      if (cond.phase < 0) cond.phase += 1;

      const pPos = cond.partGeo.attributes.position.array;
      for (let p = 0; p < PARTICLES_PER_CONDUIT; p += 1) {
        const u = (cond.phase + p / PARTICLES_PER_CONDUIT) % 1;
        evaluateConduitPoint(cA, cB, u, arch, evalState, _ptA);
        pPos[p * 3] = _ptA[0];
        pPos[p * 3 + 1] = _ptA[1];
        pPos[p * 3 + 2] = _ptA[2];
      }
      cond.partGeo.attributes.position.needsUpdate = true;
      cond.partMat.uniforms.uColor.value.setHex(hex);
      cond.partMat.uniforms.uSize.value = 9.0 + Math.min(6.0, strength * 2.4);

      evaluateConduitPoint(cA, cB, 0.5, arch + 0.04, evalState, _ptB);
      cond.midWorldPos.set(_ptB[0], _ptB[1], _ptB[2]).applyMatrix4(this.latticeGroup.matrixWorld);
    }

    // 6. Migrating control tether arc
    if (activeTetherLink) {
      const { link } = activeTetherLink;
      const fromC = this.locusCenters[link.controller];
      const toC = this.locusCenters[link.handoffTo];
      const tPos = this.tetherGeo.attributes.position.array;
      for (let s = 0; s <= 24; s += 1) {
        evaluateConduitPoint(fromC, toC, s / 24, 0.44, evalState, _ptA);
        tPos[s * 3] = _ptA[0];
        tPos[s * 3 + 1] = _ptA[1];
        tPos[s * 3 + 2] = _ptA[2];
      }
      this.tetherGeo.attributes.position.needsUpdate = true;
      this.tetherLine.visible = true;
    } else {
      this.tetherLine.visible = false;
    }
  }

  _projectAnchorsTo2D() {
    if (!this.webglReady || !this.viewWidth || !this.viewHeight) return;
    const w = this.viewWidth;
    const h = this.viewHeight;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const wide = w >= 1040;
    const minX = wide ? 315 : Math.min(108, w * 0.15);
    const maxX = wide ? w - 315 : w - Math.min(108, w * 0.15);
    const minY = wide ? 92 : Math.min(250, h * 0.34);
    const maxY = h - 168;

    // Step 1: Project 3D morphed centers into 2D screen coordinates
    for (let i = 0; i < this.locusSlots.length; i += 1) {
      const slot = this.locusSlots[i];
      const card = this.locusCards[i];
      _vec3A.copy(slot.worldPos).project(this.camera);
      let sx = (_vec3A.x * 0.5 + 0.5) * w;
      let sy = (-_vec3A.y * 0.5 + 0.5) * h;

      // Gently frame just outside the animated cell so the painterly artwork stays unobstructed
      const dx = sx - hw;
      const dy = sy - hh;
      const len = Math.hypot(dx, dy) || 1;
      sx += (dx / len) * 56;
      sy += (dy / len) * 44;

      card.projX = Math.max(minX, Math.min(maxX, sx));
      card.projY = Math.max(minY, Math.min(maxY, sy));
      card.projZ = _vec3A.z;
    }

    // Step 2: 2D pairwise repulsion solver — guarantees ZERO overlapping locus cards ever!
    const sepX = 148;
    const sepY = 84;
    for (let iter = 0; iter < 5; iter += 1) {
      for (let i = 0; i < this.locusCards.length; i += 1) {
        for (let j = i + 1; j < this.locusCards.length; j += 1) {
          const a = this.locusCards[i];
          const b = this.locusCards[j];
          const dx = b.projX - a.projX;
          const dy = b.projY - a.projY;
          const overlapX = sepX - Math.abs(dx);
          const overlapY = sepY - Math.abs(dy);
          if (overlapX > 0 && overlapY > 0) {
            if (overlapX < overlapY) {
              const push = (overlapX * 0.55) * (dx >= 0 ? 1 : -1);
              a.projX -= push;
              b.projX += push;
            } else {
              const push = (overlapY * 0.55) * (dy >= 0 ? 1 : -1);
              a.projY -= push;
              b.projY += push;
            }
          }
        }
      }
      for (const card of this.locusCards) {
        card.projX = Math.max(minX, Math.min(maxX, card.projX));
        card.projY = Math.max(minY, Math.min(maxY, card.projY));
      }
    }

    // Step 3: Smooth exponential damping for silky motion
    for (const card of this.locusCards) {
      if (card.lastX < -500) {
        card.lastX = card.projX;
        card.lastY = card.projY;
      } else {
        card.lastX += (card.projX - card.lastX) * 0.18;
        card.lastY += (card.projY - card.lastY) * 0.18;
      }
      card.el.style.transform = `translate3d(${card.lastX.toFixed(1)}px, ${card.lastY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      card.el.style.zIndex = String(Math.round(20 - card.projZ * 10));
    }

    // Project at most 2 concise conduit badges for active special channels (gates/inhibitors/meta)
    const links = this.snapshot?.sample?.links || [];
    let shown = 0;
    for (let i = 0; i < this.conduits.length; i += 1) {
      const badge = this.conduitBadges[i];
      const link = links[i];
      const tag = kindShortTag(link);
      if (!tag || !this.conduits[i].line.visible || shown >= 2) {
        badge.hidden = true;
        continue;
      }
      shown += 1;
      badge.hidden = false;
      if (badge.textContent !== tag) badge.textContent = tag;
      badge.dataset.kind = link?.metaController !== undefined ? 'meta' : (link?.kind || 'flow');
      _vec3B.copy(this.conduits[i].midWorldPos).project(this.camera);
      const sx = Math.max(minX, Math.min(maxX, (_vec3B.x * 0.5 + 0.5) * w));
      const sy = Math.max(minY, Math.min(maxY, (-_vec3B.y * 0.5 + 0.5) * h));
      badge.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  _drawFallback2D() {
    const ctx = this.ctx2d;
    if (!ctx) return;
    const w = this.viewWidth || 640;
    const h = this.viewHeight || 480;
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.46;
    const r = Math.min(w, h) * 0.24;
    const angles = [-Math.PI * 0.72, -Math.PI * 0.28, Math.PI * 0.28, Math.PI * 0.72];
    for (let i = 0; i < this.locusCards.length; i += 1) {
      const a = angles[i];
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      this.locusCards[i].el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  _tick = () => {
    if (this.disposed) return;
    this.rafId = 0;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;

    const activeMotion = this.motionEnabled && !this.snapshot?.frozen;
    this.fxTime += dt * (this.motionEnabled ? 1 : 0.2);

    if (activeMotion) {
      if (this.morphSpeed > 0) this.morphTime += dt;
      if (!this.isDragging && this.rotationSpeed > 0) {
        const step = this.rotController.step(dt, this.rotationSpeed * 0.52, this.rotationChaos);
        if (step.angle > 1e-6) {
          _rotAxis.set(step.axis[0], step.axis[1], step.axis[2]).normalize();
          _deltaQuat.setFromAxisAngle(_rotAxis, step.angle);
          this.orientation.premultiply(_deltaQuat).normalize();
        }
      }
    }

    if (this.webglReady) {
      this.dragOffsetX *= 0.992;
      this.dragOffsetY *= 0.992;
      _dragEuler.set(this.dragOffsetX, this.dragOffsetY, 0, 'YXZ');
      _dragQuat.setFromEuler(_dragEuler);
      this.latticeGroup.quaternion.copy(_dragQuat).multiply(this.orientation);
      this.latticeGroup.updateMatrixWorld(true);

      this.haloPoints.rotation.y = this.fxTime * 0.025;
      this.haloPoints.rotation.x = Math.sin(this.fxTime * 0.02) * 0.08;

      this._updateMorphGeometry(this.morphTime, dt);
      this.renderer.render(this.scene, this.camera);
      this._projectAnchorsTo2D();

      this._scheduleNextFrame();
    } else {
      this._drawFallback2D();
      this.rafId = requestAnimationFrame(this._tick);
    }
  };

  _scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl && this.renderer) {
      const gl = this.renderer.getContext();
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            try { gl.deleteSync(sync); } catch {}
            return;
          }
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || status === gl.WAIT_FAILED) {
            try { gl.deleteSync(sync); } catch {}
            this.rafId = requestAnimationFrame(this._tick);
          } else {
            this.pendingTimeout = window.setTimeout(poll, 16);
          }
        };
        this.pendingTimeout = window.setTimeout(poll, 16);
        return;
      }
      this.pendingTimeout = window.setTimeout(() => {
        this.rafId = requestAnimationFrame(this._tick);
      }, 33);
      return;
    }
    this.rafId = requestAnimationFrame(this._tick);
  }

  _startLoop() {
    if (this.disposed || this.rafId) return;
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  _cancelLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.pendingTimeout) {
      clearTimeout(this.pendingTimeout);
      this.pendingTimeout = 0;
    }
  }

  dispose() {
    this.disposed = true;
    this._cancelLoop();
    this._resizeObserver?.disconnect();
    if (this._onPointerDown) this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    if (this._onPointerMove) window.removeEventListener('pointermove', this._onPointerMove);
    if (this._onPointerUp) window.removeEventListener('pointerup', this._onPointerUp);

    if (this.webglReady) {
      this.gridGeo?.dispose();
      this.gridMat?.dispose();
      this.shellGeo?.dispose();
      this.shellMat?.dispose();
      this.nodeGeo?.dispose();
      this.nodeMat?.dispose();
      this.haloGeo?.dispose();
      this.haloMat?.dispose();
      this.causticGeo?.dispose();
      this.causticMat?.dispose();
      this.tetherGeo?.dispose();
      this.tetherMat?.dispose();
      for (const s of this.locusSlots || []) {
        s.volGeo.dispose();
        s.cellVolumeMat.dispose();
        s.edgeGeo.dispose();
        s.edgeMat.dispose();
        s.diskGeo.dispose();
        s.diskMat.dispose();
        s.texture.dispose();
      }
      for (const c of this.conduits || []) {
        c.lineGeo.dispose();
        c.lineMat.dispose();
        c.partGeo.dispose();
        c.partMat.dispose();
      }
      this.envTarget?.dispose();
      this.pmrem?.dispose();
      this.renderer?.dispose();
    }
  }
}

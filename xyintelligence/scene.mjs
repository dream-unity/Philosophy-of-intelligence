/**
 * N-tropy-Grade Three.js WebGL 3D Morphing Relational Sanctuary for Xytelligence.
 *
 * Features:
 * - Full-bleed translucent optical-quartz outer morphing hull (Hyper-Cube, Glass
 *   Sphere, Crystal Pyramid, Origami Fold, Octa-Crystal, Helix Prism, Hyperbolic
 *   Saddle, Toroidal Lens, Glass Hourglass, and infinite procedural manifolds).
 * - Luminous 3x3x3 parametric lattice wireframe with traveling morph-wave shader,
 *   64 glowing crystal intersection nodes, and 128 sanctuary dust motes.
 * - 4 Tetrahedral relational loci embedded inside their exact morphed 3x3x3
 *   lattice compartments, each hosting a live frameless 256x256 procedural
 *   animated world from our 320-world catalog.
 * - 6 Deformed 3D relational geodesic conduits with streaming directional flux
 *   particles + 6 mid-conduit live-animated satellite kinetic glyphs (10 live
 *   simultaneous animations morphing coherently inside the 3D crystal!).
 * - Migrating controller tethers, meta-rule apertures, and crisp 3D->2D projected
 *   editorial locus anchors with click-to-select and Shift+Click plan pinning.
 * - Strictly Software-WebGL safe (isSoftwareGl probe, fenceSync afterDraw pacing,
 *   pixelRatio=1 on SwiftShader/llvmpipe, RoomEnvironment PMREM, zero per-frame GC).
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
const CELL_EDGE_SEGMENTS = 8;
const CONDUIT_SEGMENTS = 22;
const PARTICLES_PER_CONDUIT = 8;
const HALO_COUNT = 120;
const ANIM_DISK_RINGS = 6;
const ANIM_DISK_SECTORS = 24;

// Zero-GC scratch buffers
const _ptA = [0, 0, 0];
const _ptB = [0, 0, 0];
const _ptC = [0, 0, 0];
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
const _colorTmp = new THREE.Color();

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
        outerAttr[ptr] = line.isEdge ? 1.0 : (line.isOuter ? 0.62 : 0.25);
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

function conduitKindColor(kind, isDark) {
  if (kind === 'inhibitor') return isDark ? 0xfb7185 : 0xc0264c;
  if (kind === 'gate') return isDark ? 0x34d399 : 0x16855f;
  if (kind === 'switch') return isDark ? 0xf59e0b : 0xb47314;
  if (kind === 'reversal') return isDark ? 0xf97316 : 0xc45210;
  if (kind === 'feedback') return isDark ? 0x38bdf8 : 0x1c75a6;
  return isDark ? 0xd5b272 : 0x8f6b2e;
}

function kindShortTag(link) {
  if (!link) return '';
  if (link.metaController !== undefined) return link.metaMode === 'invert' ? 'META ⇄' : 'META ▽';
  if (link.handoffTo !== undefined) return 'MIGRATE';
  if (link.morphToKind) return `${link.kind === 'gate' ? 'OPEN→INH' : 'INH→OPEN'}`;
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
    this.morphSpeed = 42;
    this.rotationSpeed = 38;
    this.rotationChaos = 58;
    this.morphFx = 'full';
    this.motionEnabled = true;

    this.pinnedNode = null;
    this.snapshot = null;
    this.disposed = false;
    this.rafId = 0;
    this.pendingTimeout = 0;

    // Continuous 3D morph & chaotic rotation state
    this.morphTime = 4.6;
    this.fxTime = 0;
    this.lastFrameMs = performance.now();
    this.lastLabel = '';
    this.lastMetrics = sampleManifoldMetrics(this.morphTime);

    this.orientation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.38, 0.62, 0.14, 'YXZ'));
    this.rotController = createChaoticRotationController(0x72819a31);
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.isDragging = false;
    this.dragMoved = false;
    this.dragLastX = 0;
    this.dragLastY = 0;

    // Tetrahedral bounds & canonical centers for the 4 loci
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

    // Crisp projected 2D editorial anchors over the 4 tetrahedral 3D loci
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
      };
    });

    // Subtle projected conduit tags for active conditional/meta rules (max 3 shown to prevent clutter)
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

      // Studio RoomEnvironment PMREM lighting
      this.pmrem = new THREE.PMREMGenerator(this.renderer);
      this.pmrem.compileEquirectangularShader();
      const env = new RoomEnvironment();
      this.envTarget = this.pmrem.fromScene(env, 0.04);
      this.scene.environment = this.envTarget.texture;
      env.dispose();

      this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
      this.camera.position.set(0, -0.14, 5.75);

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
      // Graceful 2D Canvas fallback only if WebGL fails
      this.webglReady = false;
      this.ctx2d = this.canvas.getContext('2d');
      this._resizeObserver = new ResizeObserver(() => this._resize());
      this._resizeObserver.observe(this.stageWrap);
      this._resize();
    }
  }

  _buildLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfffdf7, 0xd8cfc0, 1.25);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight(0xfffaf0, 1.45);
    this.keyLight.position.set(4.6, 6.2, 5.8);
    this.scene.add(this.keyLight);
    this.rimLightA = new THREE.PointLight(0xd9a84e, 1.7, 16, 1.4);
    this.rimLightA.position.set(-4.0, 2.8, 2.8);
    this.scene.add(this.rimLightA);
    this.rimLightB = new THREE.PointLight(0x5b8ec4, 1.5, 16, 1.4);
    this.rimLightB.position.set(4.0, -2.2, 2.4);
    this.scene.add(this.rimLightB);
  }

  _buildManifoldObjects() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);
    this.latticeGroup = new THREE.Group();
    this.rootGroup.add(this.latticeGroup);

    // 1. Deformable 3x3x3 Parametric Crystal Lattice Lines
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
        uOpacity: { value: 0.78 },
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
          vec3 col = mix(uBaseColor, uOuterColor, smoothstep(0.25, 1.0, vOuter));
          float wave = 0.5 + 0.5 * sin(vParam * 6.28318 * 1.5 - uTime * 2.1 + (vPos.x + vPos.y) * 1.3);
          float accent = uFxMix * (0.24 + 0.42 * uMorphVel) * pow(wave, 3.0);
          vec3 spectral = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vPos.y * 1.4 + uTime * 0.55));
          col = mix(col, spectral, clamp(accent + 0.14 * uFxMix * vOuter, 0.0, 0.8));
          float alpha = uOpacity * mix(0.26, 0.76, vOuter) + accent * 0.2;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
        }
      `,
    });
    this.gridLines = new THREE.LineSegments(this.gridGeo, this.gridMat);
    this.gridLines.renderOrder = 1;
    this.latticeGroup.add(this.gridLines);

    // 2. Translucent Optical-Quartz Outer Morphing Hull Shell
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
        uIsDark: { value: 0.0 },
        uIntensity: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vViewPos;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalW = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIsDark;
        uniform float uIntensity;
        varying vec3 vNormalW;
        varying vec3 vViewPos;
        void main() {
          vec3 N = normalize(gl_FrontFacing ? vNormalW : -vNormalW);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - abs(dot(N, V)), 2.35);
          vec3 lightTint = mix(vec3(0.99, 0.97, 0.93), vec3(0.84, 0.72, 0.48), fresnel * 0.75);
          vec3 darkTint = mix(vec3(0.16, 0.22, 0.34), vec3(0.76, 0.64, 0.40), fresnel * 0.85);
          vec3 col = mix(lightTint, darkTint, uIsDark);
          float alpha = uIntensity * (0.045 + fresnel * mix(0.24, 0.32, uIsDark));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.shellMesh = new THREE.Mesh(this.shellGeo, this.shellMat);
    this.shellMesh.renderOrder = 2;
    this.latticeGroup.add(this.shellMesh);

    // 3. 64 Glowing Crystal Lattice Intersection Sparks
    const nodeCanonical = new Float32Array(64 * 3);
    const nodePositions = new Float32Array(64 * 3);
    let nPtr = 0;
    for (let x = 0; x < 4; x += 1) {
      for (let y = 0; y < 4; y += 1) {
        for (let z = 0; z < 4; z += 1) {
          nodeCanonical[nPtr * 3] = GRID_TICKS[x];
          nodeCanonical[nPtr * 3 + 1] = GRID_TICKS[y];
          nodeCanonical[nPtr * 3 + 2] = GRID_TICKS[z];
          nPtr += 1;
        }
      }
    }
    this.nodeCanonical = nodeCanonical;
    this.nodeGeo = new THREE.BufferGeometry();
    this.nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    this.nodeMat = new THREE.PointsMaterial({
      size: 0.065,
      color: 0xb68d40,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.nodePoints = new THREE.Points(this.nodeGeo, this.nodeMat);
    this.nodePoints.renderOrder = 3;
    this.latticeGroup.add(this.nodePoints);

    // 4. 120 Ambient Champagne Sanctuary Motes
    const haloPos = new Float32Array(HALO_COUNT * 3);
    for (let i = 0; i < HALO_COUNT; i += 1) {
      const theta = (i * 2.399963) % (Math.PI * 2);
      const phi = Math.acos(1 - 2 * ((i + 0.5) / HALO_COUNT));
      const rad = 2.0 + ((i * 37) % 100) / 100 * 1.45;
      haloPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
      haloPos[i * 3 + 1] = Math.cos(phi) * rad;
      haloPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
    }
    this.haloGeo = new THREE.BufferGeometry();
    this.haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
    this.haloMat = new THREE.PointsMaterial({
      size: 0.036,
      color: 0xc29e59,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.haloPoints = new THREE.Points(this.haloGeo, this.haloMat);
    this.rootGroup.add(this.haloPoints);

    // 5. 4 Tetrahedral Relational Loci (Morphed Cell Edges + Live Frameless Animated Cinema Worlds!)
    this.locusSlots = LOCUS_IDENTITIES.map((loc, idx) => {
      const group = new THREE.Group();
      this.latticeGroup.add(group);

      const cellEdges = buildCellEdgeData();
      const edgeMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(loc.color),
        transparent: true,
        opacity: 0.85,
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
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const diskMesh = new THREE.Mesh(disk.geometry, diskMat);
      diskMesh.renderOrder = 8;
      group.add(diskMesh);

      const desc = resolveAnimationDescriptor({
        seed: 72819,
        trialIndex: 0,
        slot: idx,
        role: 'locus',
        paletteIndex: idx,
      });

      return {
        id: idx,
        loc,
        group,
        bounds: this.locusBounds[idx],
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

    // 6. 6 Deformed 3D Relational Geodesic Conduits + Streaming Particles + Satellite Animated Glyphs
    this.conduits = RELATIONAL_PAIRS.map(([a, b], idx) => {
      const linePos = new Float32Array((CONDUIT_SEGMENTS + 1) * 3);
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x9a7538,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      line.renderOrder = 4;
      this.latticeGroup.add(line);

      // Parallel braided twin-ribbon strand for richer visual thickness when strength is high
      const ribbonPos = new Float32Array((CONDUIT_SEGMENTS + 1) * 3);
      const ribbonGeo = new THREE.BufferGeometry();
      ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPos, 3));
      const ribbonMat = new THREE.LineBasicMaterial({
        color: 0x9a7538,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const ribbon = new THREE.Line(ribbonGeo, ribbonMat);
      ribbon.renderOrder = 4;
      this.latticeGroup.add(ribbon);

      // Streaming directional flux particles along the conduit
      const partPos = new Float32Array(PARTICLES_PER_CONDUIT * 3);
      const partGeo = new THREE.BufferGeometry();
      partGeo.setAttribute('position', new THREE.BufferAttribute(partPos, 3));
      const partMat = new THREE.PointsMaterial({
        size: 0.095,
        color: 0xd9a44a,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        sizeAttenuation: true,
      });
      const particles = new THREE.Points(partGeo, partMat);
      particles.renderOrder = 6;
      this.latticeGroup.add(particles);

      // Mid-conduit satellite live-animated kinetic glyph (so 10 live animations run together!)
      const satCanvas = document.createElement('canvas');
      satCanvas.width = 128;
      satCanvas.height = 128;
      const satCtx = satCanvas.getContext('2d');
      const satTex = new THREE.CanvasTexture(satCanvas);
      satTex.colorSpace = THREE.SRGBColorSpace;
      const satMat = new THREE.SpriteMaterial({
        map: satTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      });
      const satSprite = new THREE.Sprite(satMat);
      satSprite.scale.set(0.36, 0.36, 1);
      satSprite.renderOrder = 7;
      this.latticeGroup.add(satSprite);

      const desc = resolveAnimationDescriptor({
        seed: 72819,
        trialIndex: 0,
        slot: idx + 4,
        role: 'conduit',
        paletteIndex: idx % 6,
      });

      return {
        index: idx,
        a,
        b,
        line,
        lineGeo,
        lineMat,
        ribbon,
        ribbonGeo,
        ribbonMat,
        particles,
        partGeo,
        partMat,
        satSprite,
        satMat,
        satCanvas,
        satCtx,
        satTex,
        desc,
        midWorldPos: new THREE.Vector3(),
        phase: idx * 0.37,
      };
    });

    // 7. Migrating Controller / Intervention Tether Arc
    const tetherPos = new Float32Array(25 * 3);
    this.tetherGeo = new THREE.BufferGeometry();
    this.tetherGeo.setAttribute('position', new THREE.BufferAttribute(tetherPos, 3));
    this.tetherMat = new THREE.LineBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.85,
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
      this.dragMoved = false;
      this.dragLastX = e.clientX;
      this.dragLastY = e.clientY;
    };
    this._onPointerMove = (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.dragLastX;
      const dy = e.clientY - this.dragLastY;
      if (Math.abs(dx) + Math.abs(dy) > 2) this.dragMoved = true;
      this.dragLastX = e.clientX;
      this.dragLastY = e.clientY;
      this.dragOffsetY += dx * 0.0075;
      this.dragOffsetX += dy * 0.0075;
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
      const hTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * aspect;
      const minZ = 1.92 / Math.max(0.24, hTan);
      this.camera.position.z = Math.max(5.65, minZ);
      this.camera.position.y = -0.12;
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
      this.gridMat.uniforms.uColorA.value.setHex(0xe4b86a);
      this.gridMat.uniforms.uColorB.value.setHex(0x6ec7f2);
      this.gridMat.uniforms.uOpacity.value = 0.74;
      this.hemiLight.color.setHex(0xe8f0ff);
      this.hemiLight.groundColor.setHex(0x1e2438);
      this.hemiLight.intensity = 0.95;
      this.nodeMat.color.setHex(0xe4b86a);
      this.haloMat.color.setHex(0xd5b272);
    } else {
      this.gridMat.uniforms.uBaseColor.value.setHex(0x9a9080);
      this.gridMat.uniforms.uOuterColor.value.setHex(0x3a342c);
      this.gridMat.uniforms.uColorA.value.setHex(0xb48234);
      this.gridMat.uniforms.uColorB.value.setHex(0x2c7ea8);
      this.gridMat.uniforms.uOpacity.value = 0.72;
      this.hemiLight.color.setHex(0xfffdf8);
      this.hemiLight.groundColor.setHex(0xd6ccbc);
      this.hemiLight.intensity = 1.3;
      this.nodeMat.color.setHex(0xa87c32);
      this.haloMat.color.setHex(0xb39154);
    }

    this.shellMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    if (fx === 'wireframe') {
      this.shellMesh.visible = false;
      this.nodePoints.visible = false;
      this.haloPoints.visible = false;
      this.gridMat.uniforms.uFxMix.value = 0.18;
    } else if (fx === 'subtle') {
      this.shellMesh.visible = true;
      this.shellMat.uniforms.uIntensity.value = 0.58;
      this.nodePoints.visible = true;
      this.haloPoints.visible = false;
      this.gridMat.uniforms.uFxMix.value = 0.58;
    } else {
      this.shellMesh.visible = true;
      this.shellMat.uniforms.uIntensity.value = 1.0;
      this.nodePoints.visible = true;
      this.haloPoints.visible = true;
      this.gridMat.uniforms.uFxMix.value = 1.0;
    }
  }

  setTheme(theme) {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    this._applyThemeAndFx();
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

    // Refresh procedural 320-world animation identities deterministically per trial!
    if (snapshot && prevKey !== nextKey && this.webglReady) {
      const links = snapshot.sample?.links || [];
      for (let i = 0; i < this.locusSlots.length; i += 1) {
        const dominantLink = links.find(l => l.controller === i || l.metaController === i || l.a === i || l.b === i);
        this.locusSlots[i].desc = resolveAnimationDescriptor({
          seed: snapshot.seed ?? 72819,
          trialIndex: snapshot.trialIndex ?? 0,
          slot: i,
          role: 'locus',
          familyHint: dominantLink?.kind || null,
          paletteIndex: i,
        });
      }
      for (let i = 0; i < this.conduits.length; i += 1) {
        const link = links[i];
        const palIdx = link?.metaController !== undefined ? 5 : link?.kind === 'inhibitor' ? 4 : i % 4;
        this.conduits[i].desc = resolveAnimationDescriptor({
          seed: snapshot.seed ?? 72819,
          trialIndex: snapshot.trialIndex ?? 0,
          slot: i + 4,
          role: 'conduit',
          familyHint: link?.kind || 'flow',
          paletteIndex: palIdx,
        });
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
      if (l.controller !== undefined && Math.abs(l.signedStrength) > 0.14) controllerNodes.add(l.controller);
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

      if (Math.abs(vel) > 0.12) {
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
    const metrics = sampleManifoldMetrics(morphTime, Math.max(12, this.morphSpeed));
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
        shellPos[i3] = _ptA[0] * 1.015;
        shellPos[i3 + 1] = _ptA[1] * 1.015;
        shellPos[i3 + 2] = _ptA[2] * 1.015;
      }
      this.shellGeo.attributes.position.needsUpdate = true;
      this.shellGeo.computeVertexNormals();
      this.shellMat.uniforms.uTime.value = this.fxTime;
    }

    // 3. Deform 64 lattice intersection nodes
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

    // Compute camera-facing tangent vectors in lattice local space for frameless cinema disks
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

    // 4. Deform 4 Tetrahedral Locus Compartments + redraw their live procedural animations
    for (let idx = 0; idx < this.locusSlots.length; idx += 1) {
      const slot = this.locusSlots[idx];
      const [u0, u1, v0, v1, w0, w1] = slot.bounds;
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
      slot.edgeMat.opacity = isSelected ? 1.0 : isTarget ? 0.92 : 0.65;

      // Deform camera-facing frameless cinema disk cleanly inside the morphed cell compartment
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

      // Store morphed cell center in world space for 3D->2D HUD projection
      const c = this.locusCenters[idx];
      evaluateMorphPoint(c[0], c[1], c[2], evalState, _ptA);
      slot.worldPos.set(_ptA[0], _ptA[1], _ptA[2]).applyMatrix4(this.latticeGroup.matrixWorld);

      // Update live procedural animation canvas texture (throttled cleanly on software GL)
      const shouldDrawAnim = !this.isSoftwareGl || ((Math.floor(this.fxTime * 20) + idx) % 2 === 0);
      if (shouldDrawAnim) {
        const isMeta = links.some(l => l.metaController === idx);
        drawRelationalAnimationFrame(slot.ctx, 256, slot.desc, this.fxTime, {
          theme: this.theme,
          charge: world[idx],
          velocity: velocity[idx],
          flux: Math.abs(velocity[idx]) + 0.45,
          curvature: metrics.curvature,
          selected: isSelected,
          isTarget,
          isReserve: reserveNode === idx,
          isMeta,
        });
        slot.texture.needsUpdate = true;
      }
    }

    // 5. Deform 6 Relational Geodesic Conduits + Streaming Particles + Satellite Kinetic Glyphs
    let activeTetherLink = null;
    for (let i = 0; i < this.conduits.length; i += 1) {
      const cond = this.conduits[i];
      const link = links[i];
      const strength = Math.abs(link?.signedStrength ?? 0.25);
      const flux = link?.flux ?? (link?.signedStrength ?? 0.2) * 0.4;
      const visible = strength > 0.08 || Math.abs(flux) > 0.04;
      cond.line.visible = visible;
      cond.ribbon.visible = visible && strength > 0.45;
      cond.particles.visible = visible;

      if (!visible) {
        cond.satSprite.visible = false;
        continue;
      }

      if (link?.handoffTo !== undefined && !activeTetherLink) {
        activeTetherLink = { link, cond };
      }

      const cA = this.locusCenters[cond.a];
      const cB = this.locusCenters[cond.b];
      const arch = 0.26 + 0.14 * metrics.curvature;
      const lPos = cond.lineGeo.attributes.position.array;
      const rPos = cond.ribbonGeo.attributes.position.array;

      for (let s = 0; s <= CONDUIT_SEGMENTS; s += 1) {
        const u = s / CONDUIT_SEGMENTS;
        evaluateConduitPoint(cA, cB, u, arch, evalState, _ptA);
        const s3 = s * 3;
        lPos[s3] = _ptA[0];
        lPos[s3 + 1] = _ptA[1];
        lPos[s3 + 2] = _ptA[2];

        evaluateConduitPoint(cA, cB, u, arch + 0.09 + strength * 0.03, evalState, _ptB);
        rPos[s3] = _ptB[0];
        rPos[s3 + 1] = _ptB[1];
        rPos[s3 + 2] = _ptB[2];
      }
      cond.lineGeo.attributes.position.needsUpdate = true;
      cond.ribbonGeo.attributes.position.needsUpdate = true;

      const hex = link?.metaController !== undefined
        ? (isDark ? 0xc084fc : 0x7b3eb5)
        : conduitKindColor(link?.kind || 'flow', isDark);
      cond.lineMat.color.setHex(hex);
      cond.lineMat.opacity = Math.min(0.95, 0.28 + strength * 0.34);
      cond.ribbonMat.color.setHex(hex);
      cond.ribbonMat.opacity = Math.min(0.75, 0.14 + strength * 0.26);

      // Advance streaming directional flux particles along the morphed geodesic!
      const speed = (flux >= 0 ? 1 : -1) * (0.28 + Math.min(2.2, Math.abs(flux)) * 0.55);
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
      cond.partMat.color.setHex(hex);
      cond.partMat.size = 0.068 + Math.min(0.065, strength * 0.025);

      // Mid-conduit satellite live-animated glyph (renders for active special/strong channels)
      evaluateConduitPoint(cA, cB, 0.5, arch + 0.05, evalState, _ptC);
      cond.satSprite.position.set(_ptC[0], _ptC[1], _ptC[2]);
      cond.midWorldPos.set(_ptC[0], _ptC[1], _ptC[2]).applyMatrix4(this.latticeGroup.matrixWorld);

      const isSpecial = link && (link.kind !== 'flow' || link.metaController !== undefined || link.handoffTo !== undefined);
      const showSat = isSpecial || strength > 1.05;
      cond.satSprite.visible = showSat;
      if (showSat) {
        const scale = isSpecial ? 0.42 : 0.28;
        cond.satSprite.scale.set(scale, scale, 1);
        const shouldDrawSat = !this.isSoftwareGl || ((Math.floor(this.fxTime * 12) + i) % 3 === 0);
        if (shouldDrawSat) {
          drawRelationalAnimationFrame(cond.satCtx, 128, cond.desc, this.fxTime * 1.15, {
            theme: this.theme,
            charge: Math.min(4, strength * 1.6),
            velocity: flux,
            flux: Math.abs(flux) + 0.5,
            curvature: metrics.curvature,
            isMeta: link?.metaController !== undefined,
          });
          cond.satTex.needsUpdate = true;
        }
      }
    }

    // 6. Migrating control tether arc (from primary controller to handoffTo controller)
    if (activeTetherLink) {
      const { link } = activeTetherLink;
      const fromC = this.locusCenters[link.controller];
      const toC = this.locusCenters[link.handoffTo];
      const tPos = this.tetherGeo.attributes.position.array;
      for (let s = 0; s <= 24; s += 1) {
        evaluateConduitPoint(fromC, toC, s / 24, 0.48, evalState, _ptA);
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
    const hw = this.viewWidth * 0.5;
    const hh = this.viewHeight * 0.5;
    const padX = Math.min(115, this.viewWidth * 0.14);
    const padTop = 92;
    const padBot = 148;

    for (let i = 0; i < this.locusSlots.length; i += 1) {
      const slot = this.locusSlots[i];
      const card = this.locusCards[i];
      _vec3A.copy(slot.worldPos).project(this.camera);
      let sx = (_vec3A.x * 0.5 + 0.5) * this.viewWidth;
      let sy = (-_vec3A.y * 0.5 + 0.5) * this.viewHeight;

      // Gently nudge outward from center so the card frames its 3D animated world without covering it!
      const dx = sx - hw;
      const dy = sy - hh;
      const len = Math.hypot(dx, dy) || 1;
      sx += (dx / len) * 52;
      sy += (dy / len) * 44;

      sx = Math.max(padX, Math.min(this.viewWidth - padX, sx));
      sy = Math.max(padTop, Math.min(this.viewHeight - padBot, sy));

      // Smooth exponential damping prevents micro-jitter during fast morphs
      if (card.lastX < -500) {
        card.lastX = sx;
        card.lastY = sy;
      } else {
        card.lastX += (sx - card.lastX) * 0.24;
        card.lastY += (sy - card.lastY) * 0.24;
      }
      const depthScale = Math.max(0.88, Math.min(1.06, 1.02 - (_vec3A.z - 0.5) * 0.35));
      card.el.style.transform = `translate3d(${card.lastX.toFixed(1)}px, ${card.lastY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${depthScale.toFixed(3)})`;
      card.el.style.zIndex = String(Math.round(20 - _vec3A.z * 10));
    }

    // Project up to 3 special conduit tags cleanly
    const links = this.snapshot?.sample?.links || [];
    let shown = 0;
    for (let i = 0; i < this.conduits.length; i += 1) {
      const badge = this.conduitBadges[i];
      const link = links[i];
      const tag = kindShortTag(link);
      if (!tag || !this.conduits[i].satSprite.visible || shown >= 3) {
        badge.hidden = true;
        continue;
      }
      shown += 1;
      badge.hidden = false;
      if (badge.textContent !== tag) badge.textContent = tag;
      badge.dataset.kind = link?.metaController !== undefined ? 'meta' : (link?.kind || 'flow');
      _vec3B.copy(this.conduits[i].midWorldPos).project(this.camera);
      const sx = (_vec3B.x * 0.5 + 0.5) * this.viewWidth;
      const sy = (-_vec3B.y * 0.5 + 0.5) * this.viewHeight - 24;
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
    const cy = h * 0.48;
    const r = Math.min(w, h) * 0.25;
    const angles = [-Math.PI * 0.72, -Math.PI * 0.28, Math.PI * 0.28, Math.PI * 0.72];
    const pts = angles.map((a, i) => [
      cx + Math.cos(a + Math.sin(this.fxTime * 0.4 + i) * 0.08) * r,
      cy + Math.sin(a + Math.cos(this.fxTime * 0.35 + i) * 0.08) * r,
    ]);
    for (let i = 0; i < this.locusCards.length; i += 1) {
      const card = this.locusCards[i];
      card.el.style.transform = `translate3d(${pts[i][0].toFixed(1)}px, ${pts[i][1].toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  _tick = () => {
    if (this.disposed) return;
    this.rafId = 0;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;

    const activeMotion = this.motionEnabled && !this.snapshot?.frozen;
    this.fxTime += dt * (this.motionEnabled ? 1 : 0.22);

    if (activeMotion) {
      if (this.morphSpeed > 0) {
        this.morphTime += dt;
      }

      if (!this.isDragging && this.rotationSpeed > 0) {
        const step = this.rotController.step(dt, this.rotationSpeed * 0.65, this.rotationChaos);
        if (step.angle > 1e-6) {
          _rotAxis.set(step.axis[0], step.axis[1], step.axis[2]).normalize();
          _deltaQuat.setFromAxisAngle(_rotAxis, step.angle);
          this.orientation.premultiply(_deltaQuat).normalize();
        }
      }
    }

    if (this.webglReady) {
      // Smoothly incorporate pointer orbit drag
      this.dragOffsetX *= 0.992;
      this.dragOffsetY *= 0.992;
      _dragEuler.set(this.dragOffsetX, this.dragOffsetY, 0, 'YXZ');
      _dragQuat.setFromEuler(_dragEuler);
      this.latticeGroup.quaternion.copy(_dragQuat).multiply(this.orientation);
      this.latticeGroup.updateMatrixWorld(true);

      this.haloPoints.rotation.y = this.fxTime * 0.04;
      this.haloPoints.rotation.x = Math.sin(this.fxTime * 0.03) * 0.12;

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
      this.tetherGeo?.dispose();
      this.tetherMat?.dispose();
      for (const s of this.locusSlots || []) {
        s.edgeGeo.dispose();
        s.edgeMat.dispose();
        s.diskGeo.dispose();
        s.diskMat.dispose();
        s.texture.dispose();
      }
      for (const c of this.conduits || []) {
        c.lineGeo.dispose();
        c.lineMat.dispose();
        c.ribbonGeo.dispose();
        c.ribbonMat.dispose();
        c.partGeo.dispose();
        c.partMat.dispose();
        c.satMat.dispose();
        c.satTex.dispose();
      }
      this.envTarget?.dispose();
      this.pmrem?.dispose();
      this.renderer?.dispose();
    }
  }
}

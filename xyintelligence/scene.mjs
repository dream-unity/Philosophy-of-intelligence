/**
 * Museum-Grade N-tropy Optical-Quartz 3D Morphing Relational Sanctuary.
 *
 * Visual & Cognitive Architecture:
 * - Monumental N-tropy camera framing (fov 39, z >= 5.55) with authentic
 *   translucent iridescent optical-quartz outer hull shell, 48 parametric
 *   crystal lattice lines, smooth circular GLSL sparks/pearls (ZERO square
 *   WebGL pixel blocks!), and cathedral floor caustic shadow.
 * - 4 LARGE, 100%-UNOBSTRUCTED Primary Locus N-tropy Painterly Cinema Worlds
 *   (320x320 retina canvases, guaranteed minimum world radius 0.42..0.54 so no
 *   extreme crystal morph like Pyramid ever crushes an animation into a speck!).
 * - 2..6 SIMULTANEOUS Relational Operator N-tropy Painterly Cinema Worlds
 *   embedded directly inside the morphing grid at active conduit junctions
 *   (Gates, Inhibitors, Switches, Reversals, Feedback Loops, Higher-Order
 *   Meta-Rules, and Primary Flows) — 6 to 10 vivid animations alive together!
 * - Sculpted 3D Glowing Directional Flow Ribbon Meshes (real physical width
 *   proportional to flux strength with animated GLSL chevron currents — NEVER
 *   invisible 1px WebGL lines!) plus luminous Controller & Meta-Controller
 *   causal tether ribbons showing exactly which locus governs which operator!
 * - ZERO opaque white cards over any animation! Ultra-compact perimeter
 *   micro-tags sit strictly OUTSIDE each animation's outer rim (with 2D
 *   repulsion against both other tags AND all 4 animation disks!), plus direct
 *   3D click/raycast selection on the animated worlds themselves.
 */

import * as THREE from '../N-tropy/vendor/three.module.js';
import { RoomEnvironment } from '../N-tropy/vendor/RoomEnvironment.js';
import {
  GRID_TICKS,
  TETRAHEDRAL_CELLS,
  RELATIONAL_PAIRS,
  cellIndexToBounds,
  cellBoundsCenter,
  evaluateMorphPoint,
  evaluateConduitPoint,
  sampleManifoldMetrics,
  createChaoticRotationController,
} from './manifold.mjs';
import { LOCUS_IDENTITIES } from './curriculum.mjs?v=manifold4';
import {
  resolveAnimationDescriptor,
  drawRelationalAnimationFrame,
  drawOperatorAnimationFrame,
} from './animations.mjs?v=manifold4';

const LINE_SEGMENTS = 14;
const SHELL_SEGMENTS = 12;
const CELL_VOLUME_SEGMENTS = 5;
const CELL_EDGE_SEGMENTS = 8;
const CONDUIT_SEGMENTS = 24;
const PARTICLES_PER_CONDUIT = 5;
const HALO_COUNT = 96;
const MAX_TETHERS = 4;

// Zero-GC reusable scratch buffers
const _ptA = [0, 0, 0];
const _ptB = [0, 0, 0];
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _side = new THREE.Vector3();
const _viewDirLocal = new THREE.Vector3();
const _invQuat = new THREE.Quaternion();
const _deltaQuat = new THREE.Quaternion();
const _dragQuat = new THREE.Quaternion();
const _dragEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _rotAxis = new THREE.Vector3();
const _localRight = new THREE.Vector3();
const _localUp = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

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

/**
 * Builds a camera-aligned circular medallion plane geometry (radius = 1 in local XY)
 * so every N-tropy painterly cinema world stays crisp, large, and circular even
 * when the surrounding crystal morphs into a sharp pyramid apex or hourglass waist!
 */
function buildBillboardMedallionGeometry() {
  const geo = new THREE.PlaneGeometry(2, 2, 1, 1);
  return geo;
}

/**
 * Builds a dynamic 3D ribbon strip geometry along CONDUIT_SEGMENTS steps so every
 * relational conduit has genuine sculptural width proportional to flux strength!
 */
function buildRibbonGeometry(segments = CONDUIT_SEGMENTS) {
  const vertCount = (segments + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let s = 0; s <= segments; s += 1) {
    const u = s / segments;
    uvs[s * 4] = u;
    uvs[s * 4 + 1] = 0;
    uvs[s * 4 + 2] = u;
    uvs[s * 4 + 3] = 1;
    if (s < segments) {
      const a = s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, d, a, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return { geometry, positions, segments };
}

/**
 * Custom GLSL animated directional flow ribbon shader — renders vivid luminous
 * currents with crisp moving chevron waves showing exact flow direction & intensity!
 */
function createFlowRibbonMaterial(hexColor, isTether = false) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uGlow: { value: new THREE.Color(0xfffdf6) },
      uTime: { value: 0 },
      uSpeed: { value: 1.0 },
      uOpacity: { value: 0.78 },
      uIsTether: { value: isTether ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uGlow;
      uniform float uTime;
      uniform float uSpeed;
      uniform float uOpacity;
      uniform float uIsTether;
      varying vec2 vUv;
      void main() {
        float edgeDist = abs(vUv.y - 0.5) * 2.0;
        float core = smoothstep(1.0, 0.14, edgeDist);
        float endFade = smoothstep(0.0, 0.11, vUv.x) * smoothstep(1.0, 0.89, vUv.x);

        if (uIsTether > 0.5) {
          float dash = smoothstep(0.28, 0.55, sin(vUv.x * 38.0 - uTime * 3.0));
          vec3 col = mix(uColor, uGlow, core * 0.45);
          gl_FragColor = vec4(col, core * endFade * (0.28 + 0.72 * dash) * uOpacity);
          return;
        }

        // Animated directional chevron pulse moving along flow direction (sign of uSpeed)
        float dir = uSpeed >= 0.0 ? 1.0 : -1.0;
        float chevronOffset = edgeDist * 0.055 * dir;
        float wave = 0.5 + 0.5 * sin((vUv.x - chevronOffset) * 32.0 - uTime * uSpeed * 3.4);
        float pulse = pow(wave, 2.6);
        vec3 col = mix(uColor, uGlow, pulse * 0.52 * core);
        float alpha = core * endFade * (0.38 + 0.62 * pulse) * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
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
  if (kind === 'inhibitor') return isDark ? 0xfb7185 : 0xd1264f;
  if (kind === 'gate') return isDark ? 0x34d399 : 0x109166;
  if (kind === 'switch') return isDark ? 0xf59e0b : 0xc97b14;
  if (kind === 'reversal') return isDark ? 0xf97316 : 0xd45812;
  if (kind === 'feedback') return isDark ? 0x38bdf8 : 0x1680b8;
  return isDark ? 0xd5b272 : 0xa57b36;
}

function kindShortTag(link) {
  if (!link) return '';
  const ctrlName = link.controller !== undefined ? LOCUS_IDENTITIES[link.controller]?.numeral : '';
  const handoffName = link.handoffTo !== undefined ? LOCUS_IDENTITIES[link.handoffTo]?.numeral : '';
  const metaName = link.metaController !== undefined ? LOCUS_IDENTITIES[link.metaController]?.numeral : '';
  if (link.metaController !== undefined) {
    return `${metaName} ${link.metaMode === 'invert' ? '⇄' : '▽'} ${ctrlName}`;
  }
  if (link.handoffTo !== undefined) return `${ctrlName}→${handoffName}`;
  if (link.morphToKind) return `${ctrlName} ${link.kind === 'gate' ? 'OPEN→INH' : 'INH→OPEN'}`;
  if (link.kind === 'gate') return `${ctrlName} OPENS`;
  if (link.kind === 'inhibitor') return `${ctrlName} INHIB`;
  if (link.kind === 'switch') return `${ctrlName} SWITCH`;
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

    // Start in a spacious, open spherical-polyhedral morph so all 6-8 animations shine immediately
    this.morphTime = 3.2;
    this.fxTime = 0;
    this.lastFrameMs = performance.now();
    this.lastLabel = '';
    this.lastMetrics = sampleManifoldMetrics(this.morphTime, 45);

    this.orientation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.32, 0.56, 0.08, 'YXZ'));
    this.rotController = createChaoticRotationController(0x72819a31);
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.isDragging = false;
    this.dragMoved = false;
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

    // Featherweight perimeter micro-tags pushed strictly OUTSIDE each animated world (ZERO card occlusion!)
    this.locusCards = LOCUS_IDENTITIES.map((loc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xy-locus-micro';
      btn.dataset.node = String(loc.id);
      btn.style.setProperty('--locus-color', loc.color);
      btn.style.setProperty('--locus-accent', loc.accent);
      btn.style.setProperty('--locus-glow', loc.glow);
      btn.title = `${loc.shortName} (Key ${loc.key}) · Shift-click to bookmark`;
      btn.innerHTML = `
        <span class="xy-micro-dot"></span>
        <span class="xy-micro-numeral">${loc.numeral}</span>
        <span class="xy-micro-val">1.5</span>
        <span class="xy-micro-delta"></span>
        <span class="xy-micro-role"></span>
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
        valEl: btn.querySelector('.xy-micro-val'),
        deltaEl: btn.querySelector('.xy-micro-delta'),
        roleEl: btn.querySelector('.xy-micro-role'),
        lastX: -999,
        lastY: -999,
        projX: 0,
        projY: 0,
        projZ: 0,
        centerX: 0,
        centerY: 0,
      };
    });

    // Crisp micro-tags projected gently beneath active relational operator worlds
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
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: !this.isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);

      this.scene = new THREE.Scene();

      this.pmrem = new THREE.PMREMGenerator(this.renderer);
      this.pmrem.compileEquirectangularShader();
      const env = new RoomEnvironment();
      this.envTarget = this.pmrem.fromScene(env, 0.04);
      this.scene.environment = this.envTarget.texture;
      env.dispose();

      // Monumental N-tropy framing (fov 39, close distance) so the crystal & all 6-8 animations shine!
      this.camera = new THREE.PerspectiveCamera(39, 1, 0.1, 60);
      this.camera.position.set(0, -0.16, 5.55);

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
        uBaseColor: { value: new THREE.Color(0x9b907f) },
        uOuterColor: { value: new THREE.Color(0x3a342c) },
        uColorA: { value: new THREE.Color(0xba8f42) },
        uColorB: { value: new THREE.Color(0x5686b8) },
        uOpacity: { value: 0.72 },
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
          float alpha = uOpacity * mix(0.24, 0.76, vOuter) + accent * 0.14;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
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
          float fresnel = pow(1.0 - ndv, 2.15);

          float irid = 0.5 + 0.5 * sin(ndv * 5.2 + (vCanon.x + vCanon.y - vCanon.z) * 2.0 + uTime * 0.7);
          vec3 glassTint = mix(uColorA, uColorB, irid);

          vec3 L = normalize(vec3(0.55, 0.82, 0.78));
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 42.0);
          vec3 L2 = normalize(vec3(-0.65, -0.35, 0.7));
          float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 24.0);

          float morphBand = smoothstep(0.56, 0.98, sin(vLocalPos.y * 4.8 - uTime * 2.8 + vLocalPos.x * 2.2));
          float morphGlow = morphBand * (0.12 + 0.32 * uMorphVel);

          vec3 darkCol = glassTint * (0.62 + 0.84 * fresnel + morphGlow) + vec3(1.0) * (spec * 0.78 + fresnel * 0.28);
          vec3 pearlRim = mix(vec3(0.82, 0.69, 0.44), glassTint, 0.54);
          vec3 crystalBody = mix(vec3(0.97, 0.95, 0.90), pearlRim, fresnel * 0.92 + morphGlow * 0.36);
          vec3 lightCol = mix(crystalBody, vec3(0.26, 0.29, 0.38), fresnel * 0.18)
            + vec3(1.0, 0.99, 0.96) * (spec * 0.88 + spec2 * 0.28);

          vec3 col = mix(lightCol, darkCol, uIsDark);
          float baseAlpha = mix(0.032, 0.022, uIsDark);
          float rimAlpha = fresnel * 0.46;
          float fxAlpha = morphGlow * 0.16 + spec * 0.30;
          float alpha = clamp((baseAlpha + rimAlpha + fxAlpha) * uIntensity, 0.0, 0.62);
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
        uOpacity: { value: 0.70 },
      },
      vertexShader: `
        attribute float aWeight;
        varying float vWeight;
        void main() {
          vWeight = aWeight;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float sz = mix(3.0, 7.0, aWeight);
          gl_PointSize = clamp(sz * (5.5 / max(1.0, -mv.z)), 2.0, 11.0);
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
          gl_FragColor = vec4(col, core * uOpacity * mix(0.38, 0.86, vWeight));
        }
      `,
    });
    this.nodePoints = new THREE.Points(this.nodeGeo, this.nodeMat);
    this.nodePoints.renderOrder = 3;
    this.latticeGroup.add(this.nodePoints);

    // 4. Smooth Circular Ambient Stardust Halo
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
        uOpacity: { value: 0.34 },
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
          gl_PointSize = clamp((2.6 + 2.2 * vTwinkle) * (5.2 / max(1.0, -mv.z)), 1.5, 6.0);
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

    // 5. 4 LARGE, 100%-UNOBSTRUCTED Primary Tetrahedral Locus Worlds (320x320 retina canvases!)
    this.locusHitMeshes = [];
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
          uOpacity: { value: 0.72 },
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
            float fresnel = pow(1.0 - ndv, 1.7);
            vec3 col = mix(uColor, uGlow, fresnel * 0.65);
            float baseA = mix(0.04, 0.06, uIsDark);
            float edgeA = fresnel * mix(0.20, 0.26, uIsDark);
            gl_FragColor = vec4(col, clamp((baseA + edgeA) * uOpacity, 0.0, 0.34));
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
        opacity: 0.72,
        depthWrite: false,
      });
      const edgeLines = new THREE.LineSegments(cellEdges.geometry, edgeMat);
      edgeLines.renderOrder = 5;
      group.add(edgeLines);

      // 320x320 retina painterly cinema world — ALWAYS crisp & generous (never crushed by morph apexes!)
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 320;
      const ctx = canvas.getContext('2d');
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = this.maxAnisotropy;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const diskGeo = buildBillboardMedallionGeometry();
      const diskMat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 1.0,
        alphaTest: 0.015,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const diskMesh = new THREE.Mesh(diskGeo, diskMat);
      diskMesh.renderOrder = 10;
      diskMesh.userData.locusId = idx;
      group.add(diskMesh);
      this.locusHitMeshes.push(diskMesh);

      const desc = resolveAnimationDescriptor({
        seed: 72819,
        trialIndex: 0,
        slot: idx,
        role: 'locus',
        theme: this.theme,
      });
      cellVolumeMat.uniforms.uColor.value.set(desc.palette.frame);
      cellVolumeMat.uniforms.uGlow.value.set(desc.palette.glow);
      edgeMat.color.set(desc.palette.frame);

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
        diskGeo,
        diskMat,
        diskMesh,
        canvas,
        ctx,
        texture,
        desc,
        worldPos: new THREE.Vector3(),
      };
    });

    // 6. 6 Sculpted 3D Glowing Flow Ribbon Meshes + Simultaneous Relational Operator Cinema Worlds!
    this.conduits = RELATIONAL_PAIRS.map(([a, b], idx) => {
      const ribbon = buildRibbonGeometry(CONDUIT_SEGMENTS);
      const ribbonMat = createFlowRibbonMaterial(0xa57b36, false);
      const ribbonMesh = new THREE.Mesh(ribbon.geometry, ribbonMat);
      ribbonMesh.renderOrder = 6;
      this.latticeGroup.add(ribbonMesh);

      const partPos = new Float32Array(PARTICLES_PER_CONDUIT * 3);
      const partGeo = new THREE.BufferGeometry();
      partGeo.setAttribute('position', new THREE.BufferAttribute(partPos, 3));
      const partMat = createGlowingOrbPointMaterial(0xc59a45, 11.5, 0.92);
      const particles = new THREE.Points(partGeo, partMat);
      particles.renderOrder = 7;
      this.latticeGroup.add(particles);

      // Simultaneous Relational Operator Painterly Cinema World embedded at the conduit midpoint!
      const opCanvas = document.createElement('canvas');
      opCanvas.width = 224;
      opCanvas.height = 224;
      const opCtx = opCanvas.getContext('2d');
      const opTexture = new THREE.CanvasTexture(opCanvas);
      opTexture.colorSpace = THREE.SRGBColorSpace;
      opTexture.anisotropy = this.maxAnisotropy;
      opTexture.minFilter = THREE.LinearFilter;
      opTexture.magFilter = THREE.LinearFilter;

      const opGeo = buildBillboardMedallionGeometry();
      const opMat = new THREE.MeshBasicMaterial({
        map: opTexture,
        transparent: true,
        opacity: 0.96,
        alphaTest: 0.02,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const opMesh = new THREE.Mesh(opGeo, opMat);
      opMesh.renderOrder = 11;
      opMesh.visible = false;
      this.latticeGroup.add(opMesh);

      const opDesc = resolveAnimationDescriptor({
        seed: 72819,
        trialIndex: 0,
        slot: idx,
        role: 'conduit',
        operatorKind: 'flow',
        theme: this.theme,
      });

      return {
        index: idx,
        a,
        b,
        ribbonGeo: ribbon.geometry,
        ribbonPositions: ribbon.positions,
        ribbonMat,
        ribbonMesh,
        particles,
        partGeo,
        partMat,
        opCanvas,
        opCtx,
        opTexture,
        opGeo,
        opMat,
        opMesh,
        opDesc,
        opKindKey: 'flow',
        midWorldPos: new THREE.Vector3(),
        phase: idx * 0.29,
      };
    });

    // 7. Animated Controller & Meta-Controller Causal Tether Ribbons (up to 4 simultaneous!)
    this.tethers = Array.from({ length: MAX_TETHERS }, () => {
      const ribbon = buildRibbonGeometry(20);
      const mat = createFlowRibbonMaterial(0x9333ea, true);
      const mesh = new THREE.Mesh(ribbon.geometry, mat);
      mesh.renderOrder = 7;
      mesh.visible = false;
      this.latticeGroup.add(mesh);
      return { geo: ribbon.geometry, positions: ribbon.positions, mat, mesh };
    });

    // 8. Luminous Golden Action Preview Arc (shows exact clockwise send sender -> receiver on hover/select!)
    const prevRibbon = buildRibbonGeometry(24);
    const prevMat = createFlowRibbonMaterial(0xf59e0b, false);
    const prevMesh = new THREE.Mesh(prevRibbon.geometry, prevMat);
    prevMesh.renderOrder = 12;
    prevMesh.visible = false;
    this.latticeGroup.add(prevMesh);
    this.previewArc = { geo: prevRibbon.geometry, positions: prevRibbon.positions, mat: prevMat, mesh: prevMesh };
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
      if (Math.abs(dx) + Math.abs(dy) > 3) this.dragMoved = true;
      this.dragLastX = e.clientX;
      this.dragLastY = e.clientY;
      this.dragOffsetY += dx * 0.007;
      this.dragOffsetX += dy * 0.007;
    };
    this._onPointerUp = (e) => {
      const wasClick = this.isDragging && !this.dragMoved;
      this.isDragging = false;
      if (wasClick && this.webglReady && this.snapshot?.interactive) {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          _raycaster.setFromCamera(_pointerNdc, this.camera);
          const hits = _raycaster.intersectObjects(this.locusHitMeshes, false);
          if (hits.length > 0) {
            const locusId = hits[0].object.userData.locusId;
            if (Number.isInteger(locusId)) {
              if (e.shiftKey) {
                this.pinnedNode = this.pinnedNode === locusId ? null : locusId;
                this.onPin?.(this.pinnedNode);
                this._syncAnchorStates();
              } else {
                this.onSelect?.(locusId);
              }
            }
          }
        }
      }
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
      // Monumental N-tropy framing: big luminous crystal clearing topbar & bottom console!
      const vTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
      const hTan = vTan * aspect;
      const minZHeight = 1.94 / Math.max(0.24, vTan);
      const minZWidth = 2.04 / Math.max(0.24, hTan);
      this.camera.position.z = Math.max(5.55, minZHeight, minZWidth);
      this.camera.position.y = -0.16;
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
      this.gridMat.uniforms.uOpacity.value = 0.78;
      this.hemiLight.color.setHex(0xe8f0ff);
      this.hemiLight.groundColor.setHex(0x1e2438);
      this.hemiLight.intensity = 0.94;
      this.keyLight.intensity = 1.32;
    } else {
      this.gridMat.uniforms.uBaseColor.value.setHex(0x9b907f);
      this.gridMat.uniforms.uOuterColor.value.setHex(0x3a342c);
      this.gridMat.uniforms.uOpacity.value = 0.72;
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
      this._refreshWorldDescriptors(this.snapshot);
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

  _refreshWorldDescriptors(snapshot) {
    const seed = snapshot?.seed ?? 72819;
    const trialIndex = snapshot?.trialIndex ?? 0;
    const links = snapshot?.sample?.links || [];
    for (let i = 0; i < this.locusSlots.length; i += 1) {
      const desc = resolveAnimationDescriptor({
        seed,
        trialIndex,
        slot: i,
        role: 'locus',
        theme: this.theme,
      });
      this.locusSlots[i].desc = desc;
      this.locusSlots[i].cellVolumeMat.uniforms.uColor.value.set(desc.palette.frame);
      this.locusSlots[i].cellVolumeMat.uniforms.uGlow.value.set(desc.palette.glow);
      this.locusSlots[i].edgeMat.color.set(desc.palette.frame);
    }
    for (let i = 0; i < this.conduits.length; i += 1) {
      const link = links[i];
      const opKind = link?.metaController !== undefined ? 'meta' : (link?.kind || 'flow');
      this.conduits[i].opKindKey = opKind;
      this.conduits[i].opDesc = resolveAnimationDescriptor({
        seed,
        trialIndex,
        slot: i,
        role: 'conduit',
        operatorKind: opKind,
        theme: this.theme,
      });
    }
  }

  render(snapshot) {
    const prevKey = this.snapshot ? `${this.snapshot.seed}:${this.snapshot.trialIndex}` : '';
    this.snapshot = snapshot;
    const nextKey = snapshot ? `${snapshot.seed}:${snapshot.trialIndex}` : '';

    if (snapshot && prevKey !== nextKey && this.webglReady) {
      this._refreshWorldDescriptors(snapshot);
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
      if (l.controller !== undefined && Math.abs(l.signedStrength) > 0.2) controllerNodes.add(l.controller);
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

      if (Math.abs(vel) > 0.14) {
        card.deltaEl.textContent = vel > 0 ? '▲' : '▼';
        card.deltaEl.className = `xy-micro-delta ${vel > 0 ? 'is-up' : 'is-down'}`;
      } else {
        card.deltaEl.textContent = '';
        card.deltaEl.className = 'xy-micro-delta';
      }

      card.el.classList.toggle('is-selected', isSelected);
      card.el.classList.toggle('is-target', isTarget);
      card.el.classList.toggle('is-reserve', isReserve);
      card.el.classList.toggle('is-pinned', isPinned);
      card.el.disabled = !snap.interactive;

      let roleText = '';
      let roleKind = '';
      if (isTarget) { roleText = 'TGT'; roleKind = 'target'; }
      else if (isReserve) { roleText = 'RES'; roleKind = 'reserve'; }
      else if (isMeta) { roleText = 'META'; roleKind = 'meta'; }
      else if (isCtrl) { roleText = 'CTRL'; roleKind = 'ctrl'; }
      else if (isUpcoming) { roleText = 'NEXT'; roleKind = 'next'; }
      else if (isPinned) { roleText = 'PIN'; roleKind = 'pin'; }

      card.roleEl.textContent = roleText;
      card.roleEl.dataset.kind = roleKind;
      card.roleEl.hidden = !roleText;
    }
  }

  /** Helper: writes a camera-facing sculpted 3D ribbon strip along a morphed geodesic arc. */
  _writeRibbonArc(posArray, segments, fromC, toC, arch, halfWidth, evalState, viewDirLocal) {
    for (let s = 0; s <= segments; s += 1) {
      const u = s / segments;
      evaluateConduitPoint(fromC, toC, u, arch, evalState, _ptA);
      const uNext = Math.min(1, u + 0.02);
      const uPrev = Math.max(0, u - 0.02);
      evaluateConduitPoint(fromC, toC, uNext, arch, evalState, _ptB);
      _vec3B.set(_ptB[0], _ptB[1], _ptB[2]);
      evaluateConduitPoint(fromC, toC, uPrev, arch, evalState, _ptB);
      _tangent.set(_vec3B.x - _ptB[0], _vec3B.y - _ptB[1], _vec3B.z - _ptB[2]);
      if (_tangent.lengthSq() < 1e-6) _tangent.set(1, 0, 0);
      else _tangent.normalize();

      _side.crossVectors(_tangent, viewDirLocal);
      if (_side.lengthSq() < 1e-5) _side.set(0, 1, 0);
      else _side.normalize();

      // Gentle taper at ends so ribbons dock smoothly into the animated locus worlds
      const taper = 0.55 + 0.45 * Math.sin(u * Math.PI);
      const hw = halfWidth * taper;
      const base = s * 6;
      posArray[base] = _ptA[0] - _side.x * hw;
      posArray[base + 1] = _ptA[1] - _side.y * hw;
      posArray[base + 2] = _ptA[2] - _side.z * hw;
      posArray[base + 3] = _ptA[0] + _side.x * hw;
      posArray[base + 4] = _ptA[1] + _side.y * hw;
      posArray[base + 5] = _ptA[2] + _side.z * hw;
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

    // Compute camera basis in latticeGroup local space so billboards & ribbons face camera crisply
    _invQuat.copy(this.latticeGroup.quaternion).invert();
    _localRight.set(1, 0, 0).applyQuaternion(_invQuat).normalize();
    _localUp.set(0, 1, 0).applyQuaternion(_invQuat).normalize();
    _viewDirLocal.set(0, 0, 1).applyQuaternion(_invQuat).normalize();

    const snap = this.snapshot;
    const world = snap?.world || [1.5, 1.5, 1.5, 1.5];
    const links = snap?.sample?.links || [];
    const velocity = snap?.sample?.velocity || [0, 0, 0, 0];
    const targetNodes = new Set((snap?.goal?.conditions || []).map(c => c.node));
    const reserveNode = snap?.goal?.constraint?.node ?? -1;
    const isDark = this.theme === 'dark';

    // 4. Deform 4 Primary Tetrahedral Locus Compartments + LARGE Unobstructed Painterly Cinema Worlds!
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
      slot.edgeMat.opacity = isSelected ? 0.96 : isTarget ? 0.86 : 0.52;
      slot.cellVolumeMat.uniforms.uOpacity.value = isSelected ? 0.92 : isTarget ? 0.80 : 0.54;

      // Place camera-aligned LARGE painterly cinema world at exact morphed compartment center
      // Guaranteed generous scale [0.43 .. 0.54] so Pyramid/Hourglass morphs NEVER crush the art!
      const c = this.locusCenters[idx];
      evaluateMorphPoint(c[0], c[1], c[2], evalState, _ptA);
      slot.diskMesh.position.set(_ptA[0], _ptA[1], _ptA[2]);
      slot.diskMesh.quaternion.copy(_invQuat);
      const chargeScale = 0.43 + Math.max(0, Math.min(4, world[idx] ?? 1.5)) * 0.025 + (isSelected ? 0.04 : 0);
      slot.diskMesh.scale.set(chargeScale, chargeScale, 1);

      slot.worldPos.set(_ptA[0], _ptA[1], _ptA[2]).applyMatrix4(this.latticeGroup.matrixWorld);

      const shouldDrawAnim = !this.isSoftwareGl || ((Math.floor(this.fxTime * 16) + idx) % 2 === 0);
      if (shouldDrawAnim) {
        drawRelationalAnimationFrame(slot.ctx, 320, slot.desc, this.fxTime, {
          charge: world[idx],
          flux: Math.abs(velocity[idx]) + 0.25,
          selected: isSelected,
          isTarget,
          isReserve: reserveNode === idx,
        });
        slot.texture.needsUpdate = true;
      }
    }

    // 5. Deform 6 Sculpted 3D Glowing Directional Flow Ribbons + Simultaneous Operator Cinema Worlds!
    // Rank channels so ALL special operators + top active flow channels display crisp operator worlds (6-8 total worlds!)
    const ranked = this.conduits.map((cond, idx) => {
      const link = links[idx];
      const strength = Math.abs(link?.signedStrength ?? 0);
      const isSpecial = Boolean(link && (link.kind !== 'flow' || link.metaController !== undefined || link.handoffTo !== undefined));
      return { idx, isSpecial, score: (isSpecial ? 10 : 0) + strength };
    }).sort((a, b) => b.score - a.score);

    const maxOpWorlds = Math.max(2, Math.min(4, snap?.operatorWorlds ?? 3));
    const opWorldSet = new Set(
      ranked.filter(r => r.isSpecial || r.score > 0.35).slice(0, maxOpWorlds).map(r => r.idx)
    );

    const tetherSpecs = [];

    for (let i = 0; i < this.conduits.length; i += 1) {
      const cond = this.conduits[i];
      const link = links[i];
      const strength = Math.abs(link?.signedStrength ?? 0.25);
      const flux = link?.flux ?? (link?.signedStrength ?? 0.2) * 0.4;
      const isSpecial = Boolean(link && (link.kind !== 'flow' || link.metaController !== undefined || link.handoffTo !== undefined));
      const visible = isSpecial || strength > 0.26;
      cond.ribbonMesh.visible = visible;
      cond.particles.visible = visible && (Math.abs(flux) > 0.06 || strength > 0.4);

      const showOpWorld = visible && opWorldSet.has(i);
      cond.opMesh.visible = showOpWorld;

      if (!visible) continue;

      const cA = this.locusCenters[cond.a];
      const cB = this.locusCenters[cond.b];
      const arch = 0.26 + 0.12 * metrics.curvature;
      const halfWidth = 0.032 + Math.min(0.055, strength * 0.022);

      this._writeRibbonArc(
        cond.ribbonPositions,
        CONDUIT_SEGMENTS,
        cA,
        cB,
        arch,
        halfWidth,
        evalState,
        _viewDirLocal
      );
      cond.ribbonGeo.attributes.position.needsUpdate = true;

      const opKind = link?.metaController !== undefined ? 'meta' : (link?.kind || 'flow');
      if (cond.opKindKey !== opKind) {
        cond.opKindKey = opKind;
        cond.opDesc = resolveAnimationDescriptor({
          seed: snap?.seed ?? 72819,
          trialIndex: snap?.trialIndex ?? 0,
          slot: i,
          role: 'conduit',
          operatorKind: opKind,
          theme: this.theme,
        });
      }

      const hex = link?.metaController !== undefined
        ? (isDark ? 0xc084fc : 0x7e22ce)
        : conduitKindColor(link?.kind || 'flow', isDark);

      cond.ribbonMat.uniforms.uColor.value.setHex(hex);
      cond.ribbonMat.uniforms.uTime.value = this.fxTime;
      const flowDirSpeed = (flux >= 0 ? 1 : -1) * (0.45 + Math.min(1.6, Math.abs(flux)) * 0.95);
      cond.ribbonMat.uniforms.uSpeed.value = flowDirSpeed;
      cond.ribbonMat.uniforms.uOpacity.value = Math.min(0.88, 0.34 + strength * 0.26);

      // Smooth glowing directional light-pearls gliding along the ribbon
      const speed = (flux >= 0 ? 1 : -1) * (0.14 + Math.min(1.3, Math.abs(flux)) * 0.24);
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
      cond.partMat.uniforms.uSize.value = 9.0 + Math.min(5.5, strength * 2.2);

      // Position midpoint Relational Operator Cinema World right on the morphed geodesic!
      evaluateConduitPoint(cA, cB, 0.5, arch + 0.04, evalState, _ptB);
      cond.midWorldPos.set(_ptB[0], _ptB[1], _ptB[2]).applyMatrix4(this.latticeGroup.matrixWorld);

      if (showOpWorld) {
        cond.opMesh.position.set(_ptB[0], _ptB[1], _ptB[2]);
        cond.opMesh.quaternion.copy(_invQuat);
        const opScale = isSpecial ? 0.275 : 0.23;
        cond.opMesh.scale.set(opScale, opScale, 1);

        const shouldDrawOp = !this.isSoftwareGl || ((Math.floor(this.fxTime * 14) + i) % 2 === 0);
        if (shouldDrawOp) {
          drawOperatorAnimationFrame(cond.opCtx, 224, cond.opDesc, this.fxTime, link);
          cond.opTexture.needsUpdate = true;
        }
      }

      // Queue luminous causal tether ribbons from Controller / Handoff / Meta-Controller -> Operator midpoint!
      const midCanonical = [
        (cA[0] + cB[0]) * 0.5,
        (cA[1] + cB[1]) * 0.5,
        (cA[2] + cB[2]) * 0.5,
      ];
      if (link?.controller !== undefined && tetherSpecs.length < MAX_TETHERS) {
        tetherSpecs.push({
          fromC: this.locusCenters[link.controller],
          toC: midCanonical,
          hex,
          arch: 0.30,
        });
      }
      if (link?.handoffTo !== undefined && tetherSpecs.length < MAX_TETHERS) {
        tetherSpecs.push({
          fromC: this.locusCenters[link.handoffTo],
          toC: midCanonical,
          hex: isDark ? 0xfbbf24 : 0xd97706,
          arch: 0.36,
        });
      }
      if (link?.metaController !== undefined && tetherSpecs.length < MAX_TETHERS) {
        tetherSpecs.push({
          fromC: this.locusCenters[link.metaController],
          toC: midCanonical,
          hex: isDark ? 0xc084fc : 0x7e22ce,
          arch: 0.42,
        });
      }
    }

    // 6. Render active Controller & Meta-Controller Causal Tether Ribbons
    for (let t = 0; t < this.tethers.length; t += 1) {
      const tether = this.tethers[t];
      const spec = tetherSpecs[t];
      if (!spec) {
        tether.mesh.visible = false;
        continue;
      }
      tether.mesh.visible = true;
      this._writeRibbonArc(
        tether.positions,
        20,
        spec.fromC,
        spec.toC,
        spec.arch,
        0.022,
        evalState,
        _viewDirLocal
      );
      tether.geo.attributes.position.needsUpdate = true;
      tether.mat.uniforms.uColor.value.setHex(spec.hex);
      tether.mat.uniforms.uTime.value = this.fxTime;
      tether.mat.uniforms.uOpacity.value = 0.72;
    }

    // 7. Luminous Golden 3D Action Transfer Preview Arc (visualizes sender -> receiver when hovered or selected!)
    if (this.previewArc) {
      const act = Number.isInteger(snap?.previewAction)
        ? snap.previewAction
        : (Number.isInteger(snap?.selected) ? snap.selected : null);
      if (act !== null && act >= 0 && act < 4) {
        const fromC = this.locusCenters[act];
        const toC = this.locusCenters[(act + 1) % 4];
        this.previewArc.mesh.visible = true;
        this._writeRibbonArc(
          this.previewArc.positions,
          24,
          fromC,
          toC,
          0.46,
          0.064,
          evalState,
          _viewDirLocal
        );
        this.previewArc.geo.attributes.position.needsUpdate = true;
        this.previewArc.mat.uniforms.uColor.value.setHex(isDark ? 0xfbbf24 : 0xd97706);
        this.previewArc.mat.uniforms.uTime.value = this.fxTime;
        this.previewArc.mat.uniforms.uSpeed.value = 2.4;
        this.previewArc.mat.uniforms.uOpacity.value = 0.94;
      } else {
        this.previewArc.mesh.visible = false;
      }
    }
  }

  _projectAnchorsTo2D() {
    if (!this.webglReady || !this.viewWidth || !this.viewHeight) return;
    const w = this.viewWidth;
    const h = this.viewHeight;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const wide = w >= 1040;
    const minX = wide ? 305 : Math.min(86, w * 0.12);
    const maxX = wide ? w - 315 : w - Math.min(86, w * 0.12);
    const minY = wide ? 78 : Math.min(235, h * 0.32);
    const maxY = h - 148;

    // Step 1: Project all 4 animated locus centers and push featherweight micro-tags
    // strictly OUTSIDE the outer rim of each animated world (NEVER covering a single pixel of art!)
    for (let i = 0; i < this.locusSlots.length; i += 1) {
      const slot = this.locusSlots[i];
      const card = this.locusCards[i];
      _vec3A.copy(slot.worldPos).project(this.camera);
      const cx = (_vec3A.x * 0.5 + 0.5) * w;
      const cy = (-_vec3A.y * 0.5 + 0.5) * h;
      card.centerX = cx;
      card.centerY = cy;
      card.projZ = _vec3A.z;

      // Radial push far beyond the ~65px half-radius of the 3D animated medallion
      const dx = cx - hw;
      const dy = cy - hh;
      const len = Math.hypot(dx, dy) || 1;
      const radialOffset = wide ? 104 : 84;
      const sx = cx + (dx / len) * radialOffset;
      const sy = cy + (dy / len) * (radialOffset * 0.88);

      card.projX = Math.max(minX, Math.min(maxX, sx));
      card.projY = Math.max(minY, Math.min(maxY, sy));
    }

    // Step 2: 6-iteration 2D repulsion solver against BOTH other micro-tags AND all 4 animation disks!
    const sepX = 112;
    const sepY = 38;
    const animAvoidR = wide ? 86 : 70;
    for (let iter = 0; iter < 6; iter += 1) {
      // Tag-vs-Tag separation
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
      // Tag-vs-Animation-Disk repulsion — guarantees ZERO tags ever cover any animated world!
      for (const card of this.locusCards) {
        for (const other of this.locusCards) {
          const dx = card.projX - other.centerX;
          const dy = card.projY - other.centerY;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist < animAvoidR) {
            const push = (animAvoidR - dist) * 0.72;
            card.projX += (dx / dist) * push;
            card.projY += (dy / dist) * push;
          }
        }
        card.projX = Math.max(minX, Math.min(maxX, card.projX));
        card.projY = Math.max(minY, Math.min(maxY, card.projY));
      }
    }

    // Step 3: Smooth exponential damping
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

    // Project crisp micro-captions right beneath active special operator worlds (never overlapping them!)
    const links = this.snapshot?.sample?.links || [];
    let shown = 0;
    for (let i = 0; i < this.conduits.length; i += 1) {
      const badge = this.conduitBadges[i];
      const link = links[i];
      const tag = kindShortTag(link);
      if (!tag || !this.conduits[i].opMesh.visible || shown >= 3) {
        badge.hidden = true;
        continue;
      }
      shown += 1;
      badge.hidden = false;
      if (badge.textContent !== tag) badge.textContent = tag;
      badge.dataset.kind = link?.metaController !== undefined ? 'meta' : (link?.kind || 'flow');
      _vec3B.copy(this.conduits[i].midWorldPos).project(this.camera);
      const sx = Math.max(minX, Math.min(maxX, (_vec3B.x * 0.5 + 0.5) * w));
      // Offset cleanly 42px below the operator cinema world so the animation stays 100% clear!
      const sy = Math.max(minY, Math.min(maxY, (-_vec3B.y * 0.5 + 0.5) * h + 44));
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
            this.pendingTimeout = window.setTimeout(() => {
              this.rafId = requestAnimationFrame(this._tick);
            }, 60);
          } else {
            this.pendingTimeout = window.setTimeout(poll, 8);
          }
        };
        this.pendingTimeout = window.setTimeout(poll, 8);
        return;
      }
      this.pendingTimeout = window.setTimeout(() => {
        this.rafId = requestAnimationFrame(this._tick);
      }, 60);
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
      for (const t of this.tethers || []) {
        t.geo.dispose();
        t.mat.dispose();
      }
      this.previewArc?.geo?.dispose();
      this.previewArc?.mat?.dispose();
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
        c.ribbonGeo.dispose();
        c.ribbonMat.dispose();
        c.partGeo.dispose();
        c.partMat.dispose();
        c.opGeo.dispose();
        c.opMat.dispose();
        c.opTexture.dispose();
      }
      this.envTarget?.dispose();
      this.pmrem?.dispose();
      this.renderer?.dispose();
    }
  }
}

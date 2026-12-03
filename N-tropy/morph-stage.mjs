/**
 * Three.js WebGL Morphing 3D Stage with Translucent Iridescent Glass Hull,
 * Luminous Parametric 3x3x3 Lattice, Node Sparks, and Instant-Appear/Vanish
 * Deformable Stimulus Cells.
 *
 * Strictly preserves N-tropy playability & instant stimulus transitions:
 * - Zero shrink/fade-out on stimulus vanish (`group.visible = false` immediately).
 * - All 27 cells, 48 curved grid lines, 64 lattice nodes, and the translucent
 *   outer glass shell deform in lockstep via `evaluateMorphPoint()`.
 * - Software-WebGL safe (`isSoftwareGl` detection + `gl.fenceSync` pacing).
 */

import * as THREE from './vendor/three.module.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import {
  GRID_TICKS,
  evaluateMorphPoint,
  getMorphCycleState,
} from './morph.mjs';
import {
  computeSvgId,
  computeBoxColor,
  computeShapeOuterColor,
  getSvgUrl,
} from './shapes.mjs';
import { createLehmerRng } from './engine.mjs';
import {
  resolveVideoSceneDescriptor,
  drawVideoSceneFrame,
} from './video-scenes.mjs';

const LINE_SEGMENTS = 14;
const SHELL_SEGMENTS = 12;
const CELL_SEGMENTS = 4;
const CAGE_SEGMENTS = 6;
const HALO_COUNT = 120;

// Reusable scratch buffers (zero per-frame GC inside _tick)
const _ptA = [0, 0, 0];
const _ptB = [0, 0, 0];
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _baseGridColor = new THREE.Color();
const _outerGridColor = new THREE.Color();
const _warmGold = new THREE.Color(0xba8f42);
const _opalBlue = new THREE.Color(0x5686b8);

function detectSoftwareGl(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr)) {
        return true;
      }
    }
  } catch {
    // Ignore probe errors
  }
  return false;
}

function createInitialAngles() {
  const bucket = Math.floor(Date.now() / 72e5) * 72e5;
  const rng = createLehmerRng(bucket);
  return {
    x: 0.36 + rng() * 0.45,
    y: 0.55 + rng() * 0.9,
    z: 0.12 + rng() * 0.25,
  };
}

/**
 * Parses N-tropy 3D position string 'x-y-z' (0..2) into canonical bounds [u0,u1,v0,v1,w0,w1].
 * Note: CSS Y goes downward (0=top, 2=bottom), while Three.js Y goes upward (+1=top, -1=bottom).
 */
function parsePositionBounds(posStr) {
  const parts = String(posStr || '1-1-1').split('-').map((n) => Number(n));
  const ix = Number.isFinite(parts[0]) ? Math.max(0, Math.min(2, parts[0])) : 1;
  const iy = Number.isFinite(parts[1]) ? Math.max(0, Math.min(2, parts[1])) : 1;
  const iz = Number.isFinite(parts[2]) ? Math.max(0, Math.min(2, parts[2])) : 1;

  const cellStep = 2 / 3;
  const u0 = -1 + ix * cellStep;
  const u1 = u0 + cellStep;
  // Invert iy so iy=0 is top (+1) and iy=2 is bottom (-1)
  const v1 = 1 - iy * cellStep;
  const v0 = v1 - cellStep;
  const w0 = -1 + iz * cellStep;
  const w1 = w0 + cellStep;
  return [u0, u1, v0, v1, w0, w1];
}

/**
 * Builds canonical geometry for a subdivided 6-face box in [-1, 1]^3 with clean [0..1] UVs per face.
 * Returns { geometry, canonical (Float32Array of u,v,w per vertex) }.
 */
function buildSubdividedBoxGeometry(segs) {
  const vertsPerFace = (segs + 1) * (segs + 1);
  const totalVerts = 6 * vertsPerFace;
  const canonical = new Float32Array(totalVerts * 3);
  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = [];

  // 6 faces: [fixedAxis, fixedVal, uAxis, uDir, vAxis, vDir]
  // Winding guarantees outward-facing normals for right-handed coordinates.
  const faces = [
    // +Z front
    { fn: (a, b) => [a, b, 1] },
    // -Z back
    { fn: (a, b) => [-a, b, -1] },
    // +X right
    { fn: (a, b) => [1, b, -a] },
    // -X left
    { fn: (a, b) => [-1, b, a] },
    // +Y top
    { fn: (a, b) => [a, 1, -b] },
    // -Y bottom
    { fn: (a, b) => [a, -1, b] },
  ];

  let vIdx = 0;
  for (let f = 0; f < 6; f += 1) {
    const faceBase = vIdx;
    const { fn } = faces[f];
    for (let j = 0; j <= segs; j += 1) {
      const tv = j / segs; // 0..1 bottom to top
      const b = tv * 2 - 1;
      for (let i = 0; i <= segs; i += 1) {
        const tu = i / segs; // 0..1 left to right
        const a = tu * 2 - 1;
        const [cu, cv, cw] = fn(a, b);
        canonical[vIdx * 3] = cu;
        canonical[vIdx * 3 + 1] = cv;
        canonical[vIdx * 3 + 2] = cw;
        positions[vIdx * 3] = cu;
        positions[vIdx * 3 + 1] = cv;
        positions[vIdx * 3 + 2] = cw;
        uvs[vIdx * 2] = tu;
        uvs[vIdx * 2 + 1] = tv;
        vIdx += 1;
      }
    }

    const row = segs + 1;
    for (let j = 0; j < segs; j += 1) {
      for (let i = 0; i < segs; i += 1) {
        const a = faceBase + j * row + i;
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
  return { geometry, canonical };
}

/**
 * Builds the 48 subdivided lines of the 3x3x3 lattice (16 along each of U, V, W).
 */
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

      const writeVert = (tVal, pVal) => {
        let u; let v; let w;
        if (line.axis === 0) { u = tVal; v = line.c1; w = line.c2; }
        else if (line.axis === 1) { u = line.c1; v = tVal; w = line.c2; }
        else { u = line.c1; v = line.c2; w = tVal; }
        canonical[ptr * 3] = u;
        canonical[ptr * 3 + 1] = v;
        canonical[ptr * 3 + 2] = w;
        positions[ptr * 3] = u;
        positions[ptr * 3 + 1] = v;
        positions[ptr * 3 + 2] = w;
        outerAttr[ptr] = line.isEdge ? 1.0 : (line.isOuter ? 0.62 : 0.25);
        paramAttr[ptr] = pVal;
        ptr += 1;
      };

      writeVert(t0, p0);
      writeVert(t1, p1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aOuter', new THREE.BufferAttribute(outerAttr, 1));
  geometry.setAttribute('aParam', new THREE.BufferAttribute(paramAttr, 1));
  return { geometry, canonical, totalVerts };
}

/**
 * Builds the 12 subdivided edges of a single cell locator wireframe cage in local [-1, 1]^3.
 */
function buildCellCageData() {
  const edges = [
    [-1, -1, -1, 1, -1, -1], [-1, 1, -1, 1, 1, -1],
    [-1, -1, 1, 1, -1, 1], [-1, 1, 1, 1, 1, 1],
    [-1, -1, -1, -1, 1, -1], [1, -1, -1, 1, 1, -1],
    [-1, -1, 1, -1, 1, 1], [1, -1, 1, 1, 1, 1],
    [-1, -1, -1, -1, -1, 1], [1, -1, -1, 1, -1, 1],
    [-1, 1, -1, -1, 1, 1], [1, 1, -1, 1, 1, 1],
  ];
  const totalVerts = edges.length * CAGE_SEGMENTS * 2;
  const localPts = new Float32Array(totalVerts * 3);
  const positions = new Float32Array(totalVerts * 3);

  let ptr = 0;
  for (const [x0, y0, z0, x1, y1, z1] of edges) {
    for (let s = 0; s < CAGE_SEGMENTS; s += 1) {
      const f0 = s / CAGE_SEGMENTS;
      const f1 = (s + 1) / CAGE_SEGMENTS;
      localPts[ptr * 3] = x0 + (x1 - x0) * f0;
      localPts[ptr * 3 + 1] = y0 + (y1 - y0) * f0;
      localPts[ptr * 3 + 2] = z0 + (z1 - z0) * f0;
      ptr += 1;
      localPts[ptr * 3] = x0 + (x1 - x0) * f1;
      localPts[ptr * 3 + 1] = y0 + (y1 - y0) * f1;
      localPts[ptr * 3 + 2] = z0 + (z1 - z0) * f1;
      ptr += 1;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return { geometry, localPts, totalVerts };
}

/**
 * Cached 256x256 CanvasTexture rasterizer for N-tropy SVG shapes, solid colors,
 * gradients, Voronoi, and generative art so every stimulus face is razor sharp.
 */
class StimulusTextureCache {
  constructor(maxAnisotropy = 4) {
    this.maxAnisotropy = maxAnisotropy;
    this.cache = new Map();
    this.maxSize = 96;
  }

  getTexture({ svgId, boxColor, shapeOuterColor, transparent, theme }) {
    const key = `${svgId || ''}|${boxColor || ''}|${shapeOuterColor || ''}|${transparent ? '1' : '0'}|${theme}`;
    if (this.cache.has(key)) {
      const tex = this.cache.get(key);
      this.cache.delete(key);
      this.cache.set(key, tex);
      return tex;
    }

    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      const oldTex = this.cache.get(oldestKey);
      oldTex?.dispose();
      this.cache.delete(oldestKey);
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const drawBase = () => {
      ctx.clearRect(0, 0, size, size);
      const fill = boxColor || shapeOuterColor || (theme === 'dark' ? '#FDFDFD' : '#313131');
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, size, size);
    };

    const drawBorder = () => {
      ctx.strokeStyle = theme === 'dark' ? 'rgba(0, 0, 0, 0.42)' : 'rgba(0, 0, 0, 0.28)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, size - 4, size - 4);
    };

    drawBase();
    drawBorder();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.maxAnisotropy;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;

    if (svgId) {
      const url = getSvgUrl(svgId);
      if (url) {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          drawBase();
          let frac = 0.82;
          if (svgId.includes('-bg-') || svgId.includes('-full_') || svgId.startsWith('voronoi_') || svgId.startsWith('generative_')) {
            frac = 1.0;
          } else if (svgId.includes('-big_')) {
            frac = 0.95;
          }
          if (transparent) frac = Math.min(frac, 0.72);
          const drawSize = size * frac;
          const offset = (size - drawSize) * 0.5;
          ctx.drawImage(img, offset, offset, drawSize, drawSize);
          drawBorder();
          texture.needsUpdate = true;
        };
        img.src = url;
      }
    }

    this.cache.set(key, texture);
    return texture;
  }

  preload(stim, theme) {
    if (!stim) return;
    const svgId = computeSvgId(stim.shape, stim.color, stim.image, theme);
    const boxColor = computeBoxColor(stim.shape, stim.color, stim.image, theme);
    const shapeOuterColor = computeShapeOuterColor(stim.color, theme);
    this.getTexture({ svgId, boxColor, shapeOuterColor, transparent: false, theme });
  }

  dispose() {
    for (const tex of this.cache.values()) tex.dispose();
    this.cache.clear();
  }
}

export class MorphingLatticeStage {
  constructor(containerEl, { onShapeChange = null } = {}) {
    this.containerEl = containerEl;
    this.onShapeChange = onShapeChange;

    this.theme = 'light';
    this.rotationSpeed = 35;
    this.morphSpeed = 45;
    this.morphFx = 'full';
    this.isMobile = false;
    this.active = false;
    this.disposed = false;

    // Continuous time accumulators — open gracefully sculpted inside a curved crystal morph
    this.morphTime = 5.4;
    this.morphTimeOverride = null;
    this.fxTime = 0;
    this.pulseEnergy = 0;
    this.lastLabel = '';
    this.lastFrameMs = performance.now();

    // Rotation state (continuous N-tropy tumble + optional user drag orbit)
    this.angles = createInitialAngles();
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.isDragging = false;
    this.dragLastX = 0;
    this.dragLastY = 0;

    // Build renderer + scene
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'nt-morph-canvas';
    this.canvas.dataset.testid = 'ntropy-morph-canvas';
    this.containerEl.appendChild(this.canvas);
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this._cancelPendingFrame();
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      if (this.active && !this.disposed) this._scheduleNextFrame();
    });

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    this.isSoftwareGl = probeGl ? detectSoftwareGl(probeGl) : false;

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

    this.scene = new THREE.Scene();

    // Real studio environment lighting via RoomEnvironment PMREM
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    this.envTarget = this.pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envTarget.texture;
    roomEnv.dispose();

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    this.camera.position.set(0, 0, 6.2);

    this.texCache = new StimulusTextureCache(
      Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4)
    );

    this._buildLights();
    this._buildMorphScene();
    this._bindInteractions();

    this._resizeObserver = new ResizeObserver(() => this._resize());
    this._resizeObserver.observe(this.containerEl);
    this._resize();

    // Initial morph frame so first paint is never empty
    this._updateMorphGeometry(this._getEffectiveMorphTime());
    this._applyThemeAndFx();
  }

  _buildLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfffdf7, 0xd8cfc0, 1.25);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffaf0, 1.45);
    this.keyLight.position.set(4.6, 6.2, 5.8);
    this.scene.add(this.keyLight);

    this.rimLightA = new THREE.PointLight(0xd9a84e, 1.8, 16, 1.4);
    this.rimLightA.position.set(-4.0, 2.8, 2.8);
    this.scene.add(this.rimLightA);

    this.rimLightB = new THREE.PointLight(0x6b9bd2, 1.6, 16, 1.4);
    this.rimLightB.position.set(4.0, -2.2, 2.4);
    this.scene.add(this.rimLightB);
  }

  _buildMorphScene() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.latticeGroup = new THREE.Group();
    this.rootGroup.add(this.latticeGroup);

    // 1. Deformable 3x3x3 Lattice Wireframe with Traveling Morph Pulse Shader
    const latticeData = buildLatticeLineData();
    this.gridGeo = latticeData.geometry;
    this.gridCanonical = latticeData.canonical;
    this.gridVertCount = latticeData.totalVerts;

    this.gridMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMorphVel: { value: 0 },
        uPulse: { value: 0 },
        uFxMix: { value: 1.0 },
        uBaseColor: { value: new THREE.Color(0x9ca3af) },
        uOuterColor: { value: new THREE.Color(0xf3f4f6) },
        uColorA: { value: new THREE.Color(0x38bdf8) },
        uColorB: { value: new THREE.Color(0xc084fc) },
        uOpacity: { value: 0.92 },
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
        uniform float uPulse;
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
          // Traveling energy wave along the curved 3x3x3 grid lines
          float wave = 0.5 + 0.5 * sin(vParam * 6.28318 * 1.5 - uTime * 2.4 + (vPos.x + vPos.y) * 1.4);
          float accentStrength = uFxMix * (0.28 + 0.45 * uMorphVel + 0.35 * uPulse) * pow(wave, 3.0);
          vec3 spectral = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vPos.y * 1.4 + uTime * 0.6));
          col = mix(col, spectral, clamp(accentStrength + 0.16 * uFxMix * vOuter, 0.0, 0.85));
          float alpha = uOpacity * mix(0.42, 0.95, vOuter) + accentStrength * 0.22;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });

    this.gridLines = new THREE.LineSegments(this.gridGeo, this.gridMat);
    this.gridLines.renderOrder = 2;
    this.latticeGroup.add(this.gridLines);

    // 2. Translucent Iridescent Fresnel Glass Outer Hull Shell
    const shellData = buildSubdividedBoxGeometry(SHELL_SEGMENTS);
    this.shellGeo = shellData.geometry;
    this.shellCanonical = shellData.canonical;
    this.shellVertCount = this.shellCanonical.length / 3;

    this.shellMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uMorphVel: { value: 0 },
        uPulse: { value: 0 },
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
        uniform float uPulse;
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
          float fresnel = pow(1.0 - ndv, 1.95);

          // Thin-film mother-of-pearl & optical quartz dispersion
          float irid = 0.5 + 0.5 * sin(ndv * 5.6 + (vCanon.x + vCanon.y - vCanon.z) * 2.1 + uTime * 0.85);
          vec3 glassTint = mix(uColorA, uColorB, irid);

          // Crisp sunlit cathedral clerestory specular highlight
          vec3 L = normalize(vec3(0.55, 0.82, 0.78));
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 38.0);
          vec3 L2 = normalize(vec3(-0.65, -0.35, 0.7));
          float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 22.0);

          // Morph caustic wave sweeping across the translucent crystal + trial onset ripple
          float morphBand = smoothstep(0.52, 0.98, sin(vLocalPos.y * 5.2 - uTime * 3.6 + vLocalPos.x * 2.4));
          float morphGlow = morphBand * (0.16 + 0.44 * uMorphVel);
          float ripple = smoothstep(0.62, 1.0, sin(length(vLocalPos) * 7.2 - uTime * 7.2)) * uPulse * 0.5;

          // Night Nave dark glass vs Cathedral White sculpted optical quartz
          vec3 darkCol = glassTint * (0.64 + 0.88 * fresnel + morphGlow + ripple) + vec3(1.0) * (spec * 0.82 + fresnel * 0.3);

          vec3 pearlRim = mix(vec3(0.82, 0.69, 0.44), glassTint, 0.56);
          vec3 crystalBody = mix(vec3(0.97, 0.95, 0.90), pearlRim, fresnel * 0.92 + morphGlow * 0.42);
          vec3 lightCol = mix(crystalBody, vec3(0.26, 0.29, 0.38), fresnel * 0.22)
            + vec3(1.0, 0.99, 0.96) * (spec * 0.96 + spec2 * 0.36)
            + glassTint * (ripple * 0.58);

          vec3 col = mix(lightCol, darkCol, uIsDark);

          float baseAlpha = mix(0.065, 0.035, uIsDark);
          float rimAlpha = fresnel * mix(0.62, 0.60, uIsDark);
          float fxAlpha = (morphGlow * 0.26 + ripple * 0.32 + spec * 0.42);
          float alpha = clamp((baseAlpha + rimAlpha + fxAlpha) * uIntensity, 0.0, 0.80);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.shellMesh = new THREE.Mesh(this.shellGeo, this.shellMat);
    this.shellMesh.renderOrder = 4;
    this.latticeGroup.add(this.shellMesh);

    // 3. Luminous Lattice Intersection Nodes (64 vertices)
    const nodeCanonical = new Float32Array(64 * 3);
    const nodePositions = new Float32Array(64 * 3);
    const nodeWeight = new Float32Array(64);
    let nPtr = 0;
    for (let ix = 0; ix < 4; ix += 1) {
      for (let iy = 0; iy < 4; iy += 1) {
        for (let iz = 0; iz < 4; iz += 1) {
          nodeCanonical[nPtr * 3] = GRID_TICKS[ix];
          nodeCanonical[nPtr * 3 + 1] = GRID_TICKS[iy];
          nodeCanonical[nPtr * 3 + 2] = GRID_TICKS[iz];
          const outerAxes = (ix === 0 || ix === 3 ? 1 : 0) + (iy === 0 || iy === 3 ? 1 : 0) + (iz === 0 || iz === 3 ? 1 : 0);
          nodeWeight[nPtr] = outerAxes === 3 ? 1.0 : outerAxes >= 1 ? 0.65 : 0.4;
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
        uColorA: { value: new THREE.Color(0x38bdf8) },
        uColorB: { value: new THREE.Color(0xc084fc) },
        uMorphVel: { value: 0 },
        uPulse: { value: 0 },
        uScale: { value: 1.0 },
        uOpacity: { value: 0.85 },
      },
      vertexShader: `
        attribute float aWeight;
        uniform float uMorphVel;
        uniform float uPulse;
        uniform float uScale;
        varying float vWeight;
        void main() {
          vWeight = aWeight;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float baseSize = mix(4.0, 9.5, aWeight) * (1.0 + 0.35 * uMorphVel + 0.35 * uPulse) * uScale;
          gl_PointSize = clamp(baseSize * (5.8 / max(1.0, -mv.z)), 2.0, 18.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        varying float vWeight;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = smoothstep(0.5, 0.08, r);
          vec3 col = mix(uColorB, uColorA, vWeight);
          col = mix(col, vec3(1.0), smoothstep(0.24, 0.0, r) * 0.72);
          gl_FragColor = vec4(col, core * uOpacity * mix(0.45, 0.95, vWeight));
        }
      `,
    });

    this.nodePoints = new THREE.Points(this.nodeGeo, this.nodeMat);
    this.nodePoints.renderOrder = 3;
    this.latticeGroup.add(this.nodePoints);

    // 4. Ambient Spatial Stardust Halo
    const haloPos = new Float32Array(HALO_COUNT * 3);
    const haloPhase = new Float32Array(HALO_COUNT);
    const rng = createLehmerRng(88421);
    for (let i = 0; i < HALO_COUNT; i += 1) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const rad = 2.18 + rng() * 1.55;
      haloPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      haloPos[i * 3 + 1] = rad * Math.cos(phi);
      haloPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
      haloPhase[i] = rng() * Math.PI * 2;
    }
    this.haloGeo = new THREE.BufferGeometry();
    this.haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
    this.haloGeo.setAttribute('aPhase', new THREE.BufferAttribute(haloPhase, 1));

    this.haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0x38bdf8) },
        uColorB: { value: new THREE.Color(0xc084fc) },
        uOpacity: { value: 0.42 },
      },
      vertexShader: `
        attribute float aPhase;
        uniform float uTime;
        varying float vTwinkle;
        varying float vPhase;
        void main() {
          vPhase = aPhase;
          vTwinkle = 0.55 + 0.45 * sin(uTime * 1.4 + aPhase * 3.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp((3.2 + 2.6 * vTwinkle) * (5.8 / max(1.0, -mv.z)), 1.5, 8.0);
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

    // 4b. Levitating Cathedral Floor Caustic & Ambient Shadow Disc
    this.causticGeo = new THREE.PlaneGeometry(3.8, 3.8);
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
          float ring = exp(-pow((r - 0.52) * 5.2, 2.0)) * (0.55 + 0.45 * sin(atan(p.y, p.x) * 3.0 + uTime * 0.9));
          // Cathedral White: warm travertine grounding shadow + delicate sunlit gold-prism caustic
          vec3 shadowCol = vec3(0.46, 0.41, 0.34);
          vec3 causticTint = mix(uColorA, uColorB, 0.5 + 0.5 * sin(uTime * 0.5 + p.x * 2.0));
          vec3 lightFinal = mix(shadowCol, causticTint, ring * 0.55);
          float lightAlpha = soft * 0.14 + ring * 0.075;
          // Night Nave: faint celestial floor glow
          vec3 darkFinal = causticTint;
          float darkAlpha = (soft * 0.07 + ring * 0.06);
          gl_FragColor = vec4(mix(lightFinal, darkFinal, uIsDark), mix(lightAlpha, darkAlpha, uIsDark));
        }
      `,
    });
    this.causticMesh = new THREE.Mesh(this.causticGeo, this.causticMat);
    this.causticMesh.rotation.x = -Math.PI * 0.5;
    this.causticMesh.position.set(0, -1.92, 0);
    this.causticMesh.renderOrder = -1;
    this.rootGroup.add(this.causticMesh);

    // 5. Pool of 4 Deformable Instant-Appear / Instant-Vanish Stimulus Cells
    this.cubeVisuals = 'video';
    this.lastVideoDrawMs = 0;
    this.emblemImgCache = new Map();
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);

    this.stimulusSlots = [];
    for (let i = 0; i < 4; i += 1) {
      const boxData = buildSubdividedBoxGeometry(CELL_SEGMENTS);
      // toneMapped: false preserves vibrant OLED-like cinema colors & crisp SVG shapes
      const mat = new THREE.MeshLambertMaterial({
        color: 0xc8c8c8,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.62,
        toneMapped: false,
        transparent: false,
        opacity: 1.0,
      });
      const mesh = new THREE.Mesh(boxData.geometry, mat);
      mesh.renderOrder = 1;

      const cageData = buildCellCageData();
      const cageMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
      });
      const cageLines = new THREE.LineSegments(cageData.geometry, cageMat);
      cageLines.renderOrder = 3;

      const group = new THREE.Group();
      group.visible = false; // Strictly binary instant appear/vanish!
      group.add(mesh);
      group.add(cageLines);
      this.latticeGroup.add(group);

      // Dedicated live 256x256 CanvasTexture for real-time animated video scene streaming
      const videoCanvas = document.createElement('canvas');
      videoCanvas.width = 256;
      videoCanvas.height = 256;
      const videoCtx = videoCanvas.getContext('2d');
      const videoTexture = new THREE.CanvasTexture(videoCanvas);
      videoTexture.colorSpace = THREE.SRGBColorSpace;
      videoTexture.anisotropy = maxAniso;
      videoTexture.minFilter = THREE.LinearFilter;
      videoTexture.magFilter = THREE.LinearFilter;

      this.stimulusSlots.push({
        group,
        mesh,
        mat,
        geo: boxData.geometry,
        canonical: boxData.canonical,
        vertCount: boxData.canonical.length / 3,
        cageLines,
        cageGeo: cageData.geometry,
        cageMat,
        cageLocalPts: cageData.localPts,
        cageVertCount: cageData.totalVerts,
        bounds: [-1 / 3, 1 / 3, -1 / 3, 1 / 3, -1 / 3, 1 / 3],
        inset: 0.87,
        flash: false,
        transparent: false,
        videoCanvas,
        videoCtx,
        videoTexture,
        videoDesc: null,
        videoStartTime: 0,
      });
    }
  }

  _getEmblemImage(svgId) {
    if (!svgId) return null;
    if (this.emblemImgCache.has(svgId)) return this.emblemImgCache.get(svgId);
    const url = getSvgUrl(svgId);
    if (!url) return null;
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    if (this.emblemImgCache.size > 64) {
      const oldest = this.emblemImgCache.keys().next().value;
      this.emblemImgCache.delete(oldest);
    }
    this.emblemImgCache.set(svgId, img);
    return img;
  }

  _redrawVisibleVideoSlots(nowMs, force = false) {
    if (this.cubeVisuals !== 'video') return;
    const minInterval = this.isSoftwareGl ? 28 : 16; // ~35fps cinema on software GL, 60fps on GPU
    if (!force && nowMs - this.lastVideoDrawMs < minInterval) return;
    let drewAny = false;
    for (const slot of this.stimulusSlots) {
      if (!slot.group.visible || !slot.videoDesc) continue;
      const elapsed = Math.max(0, this.fxTime - slot.videoStartTime) + 0.35;
      drawVideoSceneFrame(slot.videoCtx, 256, slot.videoDesc, elapsed, {
        transparent: slot.transparent,
      });
      slot.videoTexture.needsUpdate = true;
      drewAny = true;
    }
    if (drewAny) this.lastVideoDrawMs = nowMs;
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
      this.dragOffsetY += dx * 0.008;
      this.dragOffsetX += dy * 0.008;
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
    const rect = this.containerEl.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const aspect = w / h;
    this.camera.aspect = aspect;
    // Guarantee full sculpture envelope (~1.78 radius) fits cleanly on narrow portrait screens
    const hTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * aspect;
    const minZForWidth = 1.92 / Math.max(0.18, hTan);
    this.camera.position.z = Math.max(6.85, minZForWidth);
    this.camera.position.y = this.isMobile ? -0.34 : -0.30;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _getEffectiveMorphTime() {
    return this.morphTimeOverride !== null ? this.morphTimeOverride : this.morphTime;
  }

  _applyThemeAndFx() {
    const isDark = this.theme === 'dark';
    const fx = this.morphFx;

    // Grid & lighting choreography per theme
    if (isDark) {
      _baseGridColor.setHex(0x8a95a8);
      _outerGridColor.setHex(0xf1f5f9);
      this.gridMat.uniforms.uOpacity.value = 0.9;
      this.hemiLight.color.setHex(0xe8f0ff);
      this.hemiLight.groundColor.setHex(0x1e2438);
      this.hemiLight.intensity = 0.92;
      this.keyLight.intensity = 1.32;
    } else {
      // Cathedral White: brushed warm bronze-obsidian outer skeleton + stone-pewter inner lattice
      _baseGridColor.setHex(0x8e8474);
      _outerGridColor.setHex(0x2d2923);
      this.gridMat.uniforms.uOpacity.value = 0.92;
      this.hemiLight.color.setHex(0xfffdf8);
      this.hemiLight.groundColor.setHex(0xd6ccbc);
      this.hemiLight.intensity = 1.32;
      this.keyLight.intensity = 1.48;
    }
    this.gridMat.uniforms.uBaseColor.value.copy(_baseGridColor);
    this.gridMat.uniforms.uOuterColor.value.copy(_outerGridColor);
    this.shellMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    if (this.causticMat) {
      this.causticMat.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    }

    // FX mode layers
    if (fx === 'wireframe') {
      this.shellMesh.visible = false;
      this.nodePoints.visible = false;
      this.haloPoints.visible = false;
      if (this.causticMesh) this.causticMesh.visible = false;
      this.gridMat.uniforms.uFxMix.value = 0.15;
    } else if (fx === 'subtle') {
      this.shellMesh.visible = true;
      this.shellMat.uniforms.uIntensity.value = 0.62;
      this.nodePoints.visible = true;
      this.nodeMat.uniforms.uOpacity.value = isDark ? 0.55 : 0.58;
      this.haloPoints.visible = false;
      if (this.causticMesh) this.causticMesh.visible = true;
      this.gridMat.uniforms.uFxMix.value = 0.55;
    } else {
      // 'full'
      this.shellMesh.visible = true;
      this.shellMat.uniforms.uIntensity.value = 1.0;
      this.nodePoints.visible = true;
      this.nodeMat.uniforms.uOpacity.value = isDark ? 0.92 : 0.84;
      this.haloPoints.visible = true;
      this.haloMat.uniforms.uOpacity.value = isDark ? 0.46 : 0.34;
      if (this.causticMesh) this.causticMesh.visible = true;
      this.gridMat.uniforms.uFxMix.value = 1.0;
    }

    for (const slot of this.stimulusSlots) {
      slot.cageMat.color.setHex(isDark ? 0xffffff : 0x2a241d);
    }
  }

  configure({ theme, rotationSpeed, morphSpeed, morphFx, cubeVisuals, isMobile, active }) {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    this.rotationSpeed = Math.max(0, Math.min(140, Number(rotationSpeed) || 0));
    this.morphSpeed = Math.max(0, Math.min(100, Number(morphSpeed ?? 45)));
    this.morphFx = ['full', 'subtle', 'wireframe'].includes(morphFx) ? morphFx : 'full';
    this.cubeVisuals = cubeVisuals === 'static' ? 'static' : 'video';
    const mobileChanged = this.isMobile !== Boolean(isMobile);
    this.isMobile = Boolean(isMobile);

    this._applyThemeAndFx();
    if (mobileChanged) this._resize();

    const shouldRun = Boolean(active);
    if (shouldRun && !this.active) {
      this.active = true;
      this.lastFrameMs = performance.now();
      this._resize();
      this._scheduleNextFrame();
    } else if (!shouldRun && this.active) {
      this.active = false;
      this._cancelPendingFrame();
    }
  }

  /**
   * Renders active 3D stimulus cell(s) with INSTANT appear & INSTANT vanish.
   */
  renderStimuli({ items = [], nextTrial = null, flash = false }) {
    if (nextTrial && this.cubeVisuals === 'static') {
      this.texCache.preload(nextTrial, this.theme);
    }

    let anyShown = false;
    const nowMs = performance.now();
    for (let i = 0; i < this.stimulusSlots.length; i += 1) {
      const slot = this.stimulusSlots[i];
      const item = items[i];
      if (!item || !item.show) {
        // INSTANT vanish — zero shrinking or opacity fade!
        slot.group.visible = false;
        slot.videoDesc = null;
        continue;
      }

      anyShown = true;
      slot.bounds = parsePositionBounds(item.position);
      slot.inset = item.transparent ? 0.74 : 0.89;
      slot.flash = Boolean(flash);
      slot.transparent = Boolean(item.transparent);

      if (this.cubeVisuals === 'video') {
        const desc = resolveVideoSceneDescriptor({
          shape: item.shape,
          color: item.color,
          image: item.image,
          theme: this.theme,
          svgId: item.svgId,
        });
        const isNewScene = !slot.videoDesc || slot.videoDesc.key !== desc.key || !slot.group.visible;
        slot.videoDesc = desc;
        if (isNewScene) {
          slot.videoStartTime = this.fxTime;
        }
        // Draw frame 0 synchronously so there is ZERO blank flash on appear!
        drawVideoSceneFrame(slot.videoCtx, 256, desc, Math.max(0, this.fxTime - slot.videoStartTime) + 0.35, {
          transparent: slot.transparent,
        });
        slot.videoTexture.needsUpdate = true;

        if (slot.mat.map !== slot.videoTexture) {
          slot.mat.map = slot.videoTexture;
          slot.mat.emissiveMap = slot.videoTexture;
          slot.mat.needsUpdate = true;
        }
        slot.mat.emissiveIntensity = flash ? 0.96 : 0.84;
        slot.cageMat.color.set(desc.palette.frame);
      } else {
        slot.videoDesc = null;
        const tex = this.texCache.getTexture({
          svgId: item.svgId,
          boxColor: item.boxColor,
          shapeOuterColor: item.shapeOuterColor,
          transparent: item.transparent,
          theme: this.theme,
        });

        if (slot.mat.map !== tex) {
          slot.mat.map = tex;
          slot.mat.emissiveMap = tex;
          slot.mat.needsUpdate = true;
        }
        slot.mat.emissiveIntensity = flash ? 0.85 : (this.theme === 'dark' ? 0.56 : 0.48);
        slot.cageMat.color.setHex(this.theme === 'dark' ? 0xffffff : 0x111827);
      }

      const wantTransparent = Boolean(item.transparent);
      if (slot.mat.transparent !== wantTransparent) {
        slot.mat.transparent = wantTransparent;
        slot.mat.opacity = wantTransparent ? 0.66 : 1.0;
        slot.mat.depthWrite = !wantTransparent;
        slot.mat.needsUpdate = true;
      }

      slot.cageMat.opacity = flash ? 1.0 : 0.92;
      // INSTANT appear — immediately visible at full deformed cell geometry!
      slot.group.visible = true;
    }

    if (anyShown) {
      this.lastVideoDrawMs = nowMs;
      // Trigger a subtle outer shell ripple FX without altering the crisp cube itself
      this.pulseEnergy = 1.0;
      this._updateVisibleStimulusGeometry(this._currentMorphState, this._getEffectiveMorphTime());
    }
  }

  clearStimuli() {
    for (const slot of this.stimulusSlots) {
      slot.group.visible = false;
      slot.videoDesc = null;
    }
  }

  /**
   * Deterministic test/inspection hook to jump to any morph timestamp (in seconds).
   */
  setMorphTimeOverride(sec) {
    this.morphTimeOverride = sec === null || sec === undefined ? null : Number(sec);
    const t = this._getEffectiveMorphTime();
    this._updateMorphGeometry(t);
    this._redrawVisibleVideoSlots(performance.now(), true);
    if (this.active && !this.disposed) {
      this.renderer.render(this.scene, this.camera);
    }
    return this._currentMorphState;
  }

  getMorphSnapshot() {
    const st = this._currentMorphState || getMorphCycleState(this._getEffectiveMorphTime(), this.morphSpeed);
    const visibleSlots = this.stimulusSlots.filter((s) => s.group.visible);
    return {
      label: st.label,
      shapeA: st.shapeA.id,
      shapeB: st.shapeB.id,
      blend: Number(st.blend.toFixed(3)),
      isProcedural: st.isProcedural,
      cubeVisuals: this.cubeVisuals,
      visibleStimuli: visibleSlots.length,
      activeVideoScene: visibleSlots[0]?.videoDesc?.title || null,
    };
  }

  _updateVisibleStimulusGeometry(state, t) {
    if (!state) return;
    const { shapeA, shapeB, blend } = state;

    for (const slot of this.stimulusSlots) {
      if (!slot.group.visible) continue;
      const [u0, u1, v0, v1, w0, w1] = slot.bounds;
      const cu = (u0 + u1) * 0.5;
      const cv = (v0 + v1) * 0.5;
      const cw = (w0 + w1) * 0.5;
      const hu = (u1 - u0) * 0.5 * slot.inset;
      const hv = (v1 - v0) * 0.5 * slot.inset;
      const hw = (w1 - w0) * 0.5 * slot.inset;

      // Deform stimulus cube vertices inside its warped cell
      const posArr = slot.geo.attributes.position.array;
      const can = slot.canonical;
      for (let i = 0; i < slot.vertCount; i += 1) {
        const i3 = i * 3;
        const u = cu + can[i3] * hu;
        const v = cv + can[i3 + 1] * hv;
        const w = cw + can[i3 + 2] * hw;
        evaluateMorphPoint(u, v, w, shapeA, shapeB, blend, t, _ptA);
        posArr[i3] = _ptA[0];
        posArr[i3 + 1] = _ptA[1];
        posArr[i3 + 2] = _ptA[2];
      }
      slot.geo.attributes.position.needsUpdate = true;
      slot.geo.computeVertexNormals();

      // Deform cell locator wireframe cage along the exact cell walls
      const cagePos = slot.cageGeo.attributes.position.array;
      const cageLoc = slot.cageLocalPts;
      const chu = (u1 - u0) * 0.5 * 0.96;
      const chv = (v1 - v0) * 0.5 * 0.96;
      const chw = (w1 - w0) * 0.5 * 0.96;
      for (let i = 0; i < slot.cageVertCount; i += 1) {
        const i3 = i * 3;
        const u = cu + cageLoc[i3] * chu;
        const v = cv + cageLoc[i3 + 1] * chv;
        const w = cw + cageLoc[i3 + 2] * chw;
        evaluateMorphPoint(u, v, w, shapeA, shapeB, blend, t, _ptB);
        cagePos[i3] = _ptB[0];
        cagePos[i3 + 1] = _ptB[1];
        cagePos[i3 + 2] = _ptB[2];
      }
      slot.cageGeo.attributes.position.needsUpdate = true;
    }
  }

  _updateMorphGeometry(t) {
    const state = getMorphCycleState(t, this.morphSpeed);
    this._currentMorphState = state;
    const { shapeA, shapeB, blend, morphVelocity, hueA, hueB, label } = state;

    if (label !== this.lastLabel) {
      this.lastLabel = label;
      if (typeof this.onShapeChange === 'function') {
        this.onShapeChange(state);
      }
    }

    // Update spectral palette colors: gilded champagne & celestial prism in Cathedral White,
    // luminous sapphire & violet in Night Nave dark mode
    if (this.theme === 'dark') {
      _colorA.setHSL(hueA / 360, 0.86, 0.64);
      _colorB.setHSL(hueB / 360, 0.86, 0.64);
    } else {
      // Blend morph hue subtly toward champagne-gold & cerulean-opal cathedral glass
      _colorA.setHSL(hueA / 360, 0.58, 0.48).lerp(_warmGold, 0.48);
      _colorB.setHSL(hueB / 360, 0.55, 0.52).lerp(_opalBlue, 0.45);
    }

    this.shellMat.uniforms.uColorA.value.copy(_colorA);
    this.shellMat.uniforms.uColorB.value.copy(_colorB);
    this.shellMat.uniforms.uMorphVel.value = morphVelocity;
    this.shellMat.uniforms.uPulse.value = this.pulseEnergy;
    this.shellMat.uniforms.uTime.value = this.fxTime;

    this.gridMat.uniforms.uColorA.value.copy(_colorA);
    this.gridMat.uniforms.uColorB.value.copy(_colorB);
    this.gridMat.uniforms.uMorphVel.value = morphVelocity;
    this.gridMat.uniforms.uPulse.value = this.pulseEnergy;
    this.gridMat.uniforms.uTime.value = this.fxTime;

    this.nodeMat.uniforms.uColorA.value.copy(_colorA);
    this.nodeMat.uniforms.uColorB.value.copy(_colorB);
    this.nodeMat.uniforms.uMorphVel.value = morphVelocity;
    this.nodeMat.uniforms.uPulse.value = this.pulseEnergy;

    this.haloMat.uniforms.uColorA.value.copy(_colorA);
    this.haloMat.uniforms.uColorB.value.copy(_colorB);
    this.haloMat.uniforms.uTime.value = this.fxTime;

    if (this.causticMat) {
      this.causticMat.uniforms.uColorA.value.copy(_colorA);
      this.causticMat.uniforms.uColorB.value.copy(_colorB);
      this.causticMat.uniforms.uTime.value = this.fxTime;
    }

    this.rimLightA.color.copy(_colorA);
    this.rimLightB.color.copy(_colorB);

    // 1. Deform 48 lattice gridlines in-place
    const gPos = this.gridGeo.attributes.position.array;
    const gCan = this.gridCanonical;
    for (let i = 0; i < this.gridVertCount; i += 1) {
      const i3 = i * 3;
      evaluateMorphPoint(gCan[i3], gCan[i3 + 1], gCan[i3 + 2], shapeA, shapeB, blend, t, _ptA);
      gPos[i3] = _ptA[0];
      gPos[i3 + 1] = _ptA[1];
      gPos[i3 + 2] = _ptA[2];
    }
    this.gridGeo.attributes.position.needsUpdate = true;

    // 2. Deform translucent Fresnel glass outer shell
    if (this.shellMesh.visible) {
      const sPos = this.shellGeo.attributes.position.array;
      const sCan = this.shellCanonical;
      for (let i = 0; i < this.shellVertCount; i += 1) {
        const i3 = i * 3;
        evaluateMorphPoint(sCan[i3], sCan[i3 + 1], sCan[i3 + 2], shapeA, shapeB, blend, t, _ptA);
        sPos[i3] = _ptA[0];
        sPos[i3 + 1] = _ptA[1];
        sPos[i3 + 2] = _ptA[2];
      }
      this.shellGeo.attributes.position.needsUpdate = true;
      this.shellGeo.computeVertexNormals();
    }

    // 3. Deform 64 glowing lattice intersection nodes
    if (this.nodePoints.visible) {
      const nPos = this.nodeGeo.attributes.position.array;
      const nCan = this.nodeCanonical;
      for (let i = 0; i < 64; i += 1) {
        const i3 = i * 3;
        evaluateMorphPoint(nCan[i3], nCan[i3 + 1], nCan[i3 + 2], shapeA, shapeB, blend, t, _ptA);
        nPos[i3] = _ptA[0];
        nPos[i3 + 1] = _ptA[1];
        nPos[i3 + 2] = _ptA[2];
      }
      this.nodeGeo.attributes.position.needsUpdate = true;
    }

    // 4. Deform any currently visible stimulus cell(s)
    this._updateVisibleStimulusGeometry(state, t);
  }

  _tick() {
    if (!this.active || this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;

    this.fxTime += dt;
    if (this.morphTimeOverride === null) {
      this.morphTime += dt;
    }
    if (this.pulseEnergy > 0.001) {
      this.pulseEnergy = Math.max(0, this.pulseEnergy - dt * 2.2);
    } else {
      this.pulseEnergy = 0;
    }

    // Smooth N-tropy continuous 3D tumble
    if (this.rotationSpeed > 0 && !this.isDragging) {
      const omega = (2 * Math.PI) / Math.max(4, 3400 / this.rotationSpeed);
      this.angles.x += omega * dt * 0.78;
      this.angles.y += omega * dt * 1.0;
      this.angles.z += omega * dt * 0.42;
    }

    // Gentle ease-back on drag offset when released
    if (!this.isDragging) {
      this.dragOffsetX *= Math.pow(0.94, dt * 60);
      this.dragOffsetY *= Math.pow(0.94, dt * 60);
    }

    this.latticeGroup.rotation.set(
      this.angles.x + this.dragOffsetX,
      this.angles.y + this.dragOffsetY,
      this.angles.z
    );

    if (this.haloPoints.visible) {
      this.haloPoints.rotation.y = this.fxTime * 0.06;
      this.haloPoints.rotation.x = Math.sin(this.fxTime * 0.12) * 0.18;
    }

    this._updateMorphGeometry(this._getEffectiveMorphTime());
    this._redrawVisibleVideoSlots(now, false);
    this.renderer.render(this.scene, this.camera);

    this._afterDraw(() => this._tick());
  }

  _afterDraw(next) {
    if (!this.active || this.disposed) return;
    if (!this.isSoftwareGl) {
      this._rafId = requestAnimationFrame(next);
      return;
    }
    const gl = this.renderer.getContext();
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!this.active || this.disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.WAIT_FAILED || status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
          gl.deleteSync(sync);
          this._rafId = requestAnimationFrame(next);
        } else {
          this._timeoutId = window.setTimeout(poll, 16);
        }
      };
      this._timeoutId = window.setTimeout(poll, 16);
    } else {
      this._rafId = requestAnimationFrame(next);
    }
  }

  _scheduleNextFrame() {
    this._cancelPendingFrame();
    this._rafId = requestAnimationFrame(() => this._tick());
  }

  _cancelPendingFrame() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
    if (this._timeoutId) {
      clearTimeout(this._timeoutId);
      this._timeoutId = 0;
    }
  }

  dispose() {
    this.disposed = true;
    this.active = false;
    this._cancelPendingFrame();
    this._resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.texCache.dispose();
    this.gridGeo.dispose();
    this.gridMat.dispose();
    this.shellGeo.dispose();
    this.shellMat.dispose();
    this.nodeGeo.dispose();
    this.nodeMat.dispose();
    this.haloGeo.dispose();
    this.haloMat.dispose();
    this.causticGeo?.dispose();
    this.causticMat?.dispose();
    for (const slot of this.stimulusSlots) {
      slot.geo.dispose();
      slot.mat.dispose();
      slot.cageGeo.dispose();
      slot.cageMat.dispose();
      slot.videoTexture?.dispose();
    }
    this.envTarget?.dispose();
    this.pmrem?.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}

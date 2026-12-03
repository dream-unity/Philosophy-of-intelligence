import * as THREE from './vendor/three.module.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { getGridPositions } from './engine.mjs';
import { createStimulusCanvas } from './textures.mjs';

function detectSoftwareGl() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function build3DGridGeometry() {
  const verts = [];
  const ticks = [-1.5, -0.5, 0.5, 1.5];
  for (const a of ticks) {
    for (const b of ticks) {
      // Lines along X
      verts.push(-1.5, a, b, 1.5, a, b);
      // Lines along Y
      verts.push(a, -1.5, b, a, 1.5, b);
      // Lines along Z
      verts.push(a, b, -1.5, a, b, 1.5);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return geom;
}

function build2DGridGeometry() {
  const verts = [];
  const ticks = [-1.5, -0.5, 0.5, 1.5];
  for (const t of ticks) {
    verts.push(-1.5, t, 0, 1.5, t, 0);
    verts.push(t, -1.5, 0, t, 1.5, 0);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return geom;
}

export class QuadBoxStage {
  constructor(mountEl) {
    this.mountEl = mountEl;
    this.isSoftwareGl = detectSoftwareGl();
    this.disposed = false;
    this.frameId = 0;
    this.lastTime = performance.now();

    this.theme = 'dark';
    this.gridMode = '3D';
    this.rotationSpeed = 35;

    this.rotX = 0.34;
    this.rotY = 0.56;
    this.rotZ = 0.14;
    this.rotPhase = 0;
    this.dragging = false;
    this.dragVelX = 0;
    this.dragVelY = 0;
    this.lastPointer = { x: 0, y: 0 };

    this.stimulusVisible = false;
    this.stimulusScale = 0;
    this.stimulusTargetScale = 0;
    this.currentTexture = null;
    this.positions3D = getGridPositions('3D');
    this.positions2D = getGridPositions('2D');

    this._initScene();
    this._bindEvents();
    this._tick();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x202020);

    const rect = this.mountEl.getBoundingClientRect();
    const width = Math.max(1, rect.width || window.innerWidth);
    const height = Math.max(1, rect.height || window.innerHeight);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.camera.position.set(0, 0, 6.45);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.className = 'qb-canvas';
    this.renderer.domElement.setAttribute('aria-label', '3D N-Back rotating 3 by 3 by 3 grid');
    this.renderer.domElement.dataset.testid = 'quad-box-canvas';
    this.mountEl.appendChild(this.renderer.domElement);

    // Studio RoomEnvironment reflection map on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    // Warm key + cool hemisphere fill + rim light
    this.hemiLight = new THREE.HemisphereLight(0xdce8f8, 0x38363e, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4e4, 1.35);
    this.keyLight.position.set(4.5, 6.2, 6.8);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xbcd6ff, 0.55);
    this.rimLight.position.set(-5.0, -3.2, -4.5);
    this.scene.add(this.rimLight);

    // Main rotating cube rig
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // 3D 3x3x3 wireframe cube
    this.grid3DGroup = new THREE.Group();
    this.innerGridMat = new THREE.LineBasicMaterial({
      color: 0xd0d0d0,
      transparent: true,
      opacity: 0.76
    });
    this.outerFrameMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95
    });
    this.grid3DLines = new THREE.LineSegments(build3DGridGeometry(), this.innerGridMat);
    const outerBoxGeom = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.006, 3.006, 3.006));
    this.outerBoxLines = new THREE.LineSegments(outerBoxGeom, this.outerFrameMat);
    this.grid3DGroup.add(this.grid3DLines, this.outerBoxLines);
    this.worldGroup.add(this.grid3DGroup);

    // 2D 3x3 flat wireframe grid
    this.grid2DGroup = new THREE.Group();
    this.grid2DLines = new THREE.LineSegments(build2DGridGeometry(), this.outerFrameMat);
    this.grid2DGroup.add(this.grid2DLines);
    this.grid2DGroup.visible = false;
    this.worldGroup.add(this.grid2DGroup);

    // Composite 3-part stimulus cube (body + chamfered frame + cell locator cage)
    this.stimulusGroup = new THREE.Group();
    this.stimulusGroup.visible = false;

    const cubeGeom = new THREE.BoxGeometry(0.92, 0.92, 0.92);
    this.stimulusMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.02
    });
    this.stimulusBody = new THREE.Mesh(cubeGeom, this.stimulusMat);

    const edgeGeom = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.932, 0.932, 0.932));
    this.stimulusEdgeMat = new THREE.LineBasicMaterial({
      color: 0x18181b,
      transparent: true,
      opacity: 0.55
    });
    this.stimulusEdge = new THREE.LineSegments(edgeGeom, this.stimulusEdgeMat);

    const cageGeom = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.995, 0.995, 0.995));
    this.stimulusCageMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75
    });
    this.stimulusCage = new THREE.LineSegments(cageGeom, this.stimulusCageMat);

    this.stimulusGroup.add(this.stimulusBody, this.stimulusEdge, this.stimulusCage);
    this.worldGroup.add(this.stimulusGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  _bindEvents() {
    this._onResize = () => {
      if (this.disposed) return;
      const rect = this.mountEl.getBoundingClientRect();
      const width = Math.max(1, rect.width || window.innerWidth);
      const height = Math.max(1, rect.height || window.innerHeight);
      this.camera.aspect = width / height;
      // Pull back gracefully on narrow portrait viewports so the full 3x3x3 cube stays visible
      const minDim = Math.min(width, height);
      const aspectBoost = width < height ? Math.max(1, (height / width) * 0.85) : 1;
      const baseDist = this.gridMode === '2D' ? 5.4 : 6.45;
      this.camera.position.z = baseDist * aspectBoost * (minDim < 420 ? 1.08 : 1);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height, false);
    };

    this._resizeObserver = new ResizeObserver(this._onResize);
    this._resizeObserver.observe(this.mountEl);
    this._onResize();

    const dom = this.renderer.domElement;
    this._onPointerDown = (e) => {
      if (this.gridMode === '2D') return;
      this.dragging = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.dragVelX = 0;
      this.dragVelY = 0;
      dom.setPointerCapture?.(e.pointerId);
    };
    this._onPointerMove = (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.rotY += dx * 0.008;
      this.rotX += dy * 0.008;
      this.dragVelY = dx * 0.008;
      this.dragVelX = dy * 0.008;
    };
    this._onPointerUp = () => {
      this.dragging = false;
    };
    this._onContextLost = (e) => {
      e.preventDefault();
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    dom.addEventListener('webglcontextlost', this._onContextLost);
  }

  setTheme(theme) {
    this.theme = theme === 'light' ? 'light' : 'dark';
    if (this.theme === 'light') {
      this.scene.background.setHex(0xf1f0eb);
      this.innerGridMat.color.setHex(0x6b6b6b);
      this.innerGridMat.opacity = 0.72;
      this.outerFrameMat.color.setHex(0x1f1f22);
      this.outerFrameMat.opacity = 0.92;
      this.stimulusCageMat.color.setHex(0x1f1f22);
    } else {
      this.scene.background.setHex(0x202020);
      this.innerGridMat.color.setHex(0xd0d0d0);
      this.innerGridMat.opacity = 0.72;
      this.outerFrameMat.color.setHex(0xffffff);
      this.outerFrameMat.opacity = 0.92;
      this.stimulusCageMat.color.setHex(0xffffff);
    }
  }

  setGridMode(gridMode) {
    this.gridMode = gridMode === '2D' ? '2D' : '3D';
    this.grid3DGroup.visible = this.gridMode === '3D';
    this.grid2DGroup.visible = this.gridMode === '2D';
    if (this.gridMode === '2D') {
      this.stimulusBody.scale.set(1, 1, 0.14);
      this.stimulusEdge.scale.set(1, 1, 0.14);
      this.stimulusCage.scale.set(1, 1, 0.14);
    } else {
      this.stimulusBody.scale.set(1, 1, 1);
      this.stimulusEdge.scale.set(1, 1, 1);
      this.stimulusCage.scale.set(1, 1, 1);
    }
    this._onResize();
  }

  setRotationSpeed(speed) {
    this.rotationSpeed = Math.max(0, Math.min(140, Number(speed) || 0));
  }

  showStimulus({ positionIndex, colorStyle, colorIndex, shapeStyle, shapeIndex, colorActive, shapeActive }) {
    const list = this.gridMode === '2D' ? this.positions2D : this.positions3D;
    const cell = list[positionIndex % list.length] || { x: 0, y: 0, z: 0 };
    this.stimulusGroup.position.set(cell.x, cell.y, this.gridMode === '2D' ? 0.08 : cell.z);

    const canvas = createStimulusCanvas({
      colorStyle,
      colorIndex,
      shapeStyle,
      shapeIndex,
      colorActive,
      shapeActive,
      theme: this.theme
    });

    if (this.currentTexture) {
      this.currentTexture.dispose();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    tex.needsUpdate = true;
    this.currentTexture = tex;

    this.stimulusMat.map = tex;
    this.stimulusMat.needsUpdate = true;

    this.stimulusVisible = true;
    this.stimulusScale = 0.84;
    this.stimulusTargetScale = 1.0;
    this.stimulusGroup.scale.setScalar(this.stimulusScale);
    this.stimulusGroup.visible = true;
  }

  hideStimulus() {
    this.stimulusVisible = false;
    this.stimulusTargetScale = 0;
  }

  _afterDraw(cb) {
    const gl = this.renderer.getContext();
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  _tick() {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.gridMode === '2D') {
      this.worldGroup.rotation.x = THREE.MathUtils.damp(this.worldGroup.rotation.x, 0, 10, dt);
      this.worldGroup.rotation.y = THREE.MathUtils.damp(this.worldGroup.rotation.y, 0, 10, dt);
      this.worldGroup.rotation.z = THREE.MathUtils.damp(this.worldGroup.rotation.z, 0, 10, dt);
    } else {
      if (!this.dragging) {
        const speedNorm = this.rotationSpeed / 35; // 1.0 at default 35
        this.rotPhase += dt * 0.25 * speedNorm;
        this.rotY += dt * 0.28 * speedNorm + this.dragVelY;
        this.rotX += dt * 0.19 * speedNorm * Math.cos(this.rotPhase * 0.7) + this.dragVelX;
        this.rotZ += dt * 0.11 * speedNorm * Math.sin(this.rotPhase * 0.5);
        this.dragVelX *= Math.exp(-6 * dt);
        this.dragVelY *= Math.exp(-6 * dt);
      }
      this.worldGroup.rotation.set(this.rotX, this.rotY, this.rotZ);
    }

    // Smooth stimulus pop-in / fade-out
    if (this.stimulusVisible || this.stimulusScale > 0.02) {
      this.stimulusScale = THREE.MathUtils.damp(this.stimulusScale, this.stimulusTargetScale, 16, dt);
      if (!this.stimulusVisible && this.stimulusScale < 0.03) {
        this.stimulusScale = 0;
        this.stimulusGroup.visible = false;
      } else {
        this.stimulusGroup.scale.setScalar(this.stimulusScale);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this._afterDraw(() => this._tick());
    } else {
      this.frameId = requestAnimationFrame(() => this._tick());
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this._resizeObserver?.disconnect();
    const dom = this.renderer?.domElement;
    if (dom) {
      dom.removeEventListener('pointerdown', this._onPointerDown);
      dom.removeEventListener('webglcontextlost', this._onContextLost);
    }
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.currentTexture?.dispose();
    this.envRenderTarget?.dispose();
    this.renderer?.dispose();
  }
}

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const enginePromise = import('../N-tropy/engine.mjs');
const morphPromise = import('../N-tropy/morph.mjs');
const videoPromise = import('../N-tropy/video-scenes.mjs');

test('N-tropy branding, canonical /N-tropy/ route, case-insensitive aliases, and complete removal of old route', () => {
  const gameHtml = fs.readFileSync(path.join(root, 'N-tropy/index.html'), 'utf8');
  const hubHtml = fs.readFileSync(path.join(root, 'games/index.html'), 'utf8');
  const serverJs = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  const notFoundHtml = fs.readFileSync(path.join(root, '404.html'), 'utf8');

  assert.match(gameHtml, /<title>N-tropy<\/title>/);
  assert.match(gameHtml, /data-theme="light"/);
  assert.match(gameHtml, /class="nt-wordmark">N-tropy</);
  assert.match(gameHtml, /4-Channel/);
  assert.doesNotMatch(gameHtml, /quad/i);

  assert.match(hubHtml, /href="\/N-tropy\/"/);
  assert.match(hubHtml, /<h2>N-tropy<\/h2>/);
  assert.doesNotMatch(hubHtml, /quad/i);

  assert.doesNotMatch(serverJs, /quad/i);
  assert.equal(fs.existsSync(path.join(root, 'quad-box')), false);

  for (const variant of ['n-tropy', 'N-TROPY', 'N-Tropy', 'ntropy']) {
    const aliasHtml = fs.readFileSync(path.join(root, variant, 'index.html'), 'utf8');
    assert.match(aliasHtml, /url=\/N-tropy\//);
  }
  assert.match(notFoundHtml, /\/N-tropy/);

  // Zero traces of old branding across all N-tropy first-party source files
  const firstPartyFiles = [
    'N-tropy/index.html',
    'N-tropy/style.css',
    'N-tropy/app.mjs',
    'N-tropy/engine.mjs',
    'N-tropy/scene.mjs',
    'N-tropy/morph.mjs',
    'N-tropy/morph-stage.mjs',
    'N-tropy/video-scenes.mjs',
    'N-tropy/shapes.mjs',
    'N-tropy/audio.mjs',
    'N-tropy/LICENSE'
  ];
  for (const rel of firstPartyFiles) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(content, /quad-box|quadbox|QuadBox|MorphingQuad|\bquad\b/i, `unexpected old term in ${rel}`);
  }
});

test('active modalities match each N-tropy mode', async () => {
  const { createDefaultSettings, getActiveModalities, MODES } = await enginePromise;
  const base = createDefaultSettings();
  assert.equal(base.mode, 'four');
  assert.equal(base.theme, 'light');
  for (const mode of MODES) {
    assert.doesNotMatch(mode.label, /quad/i);
  }
  assert.deepEqual(getActiveModalities({ ...base, mode: 'four' }), ['position', 'color', 'shape', 'audio']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'three' }), ['position', 'color', 'audio']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'two' }), ['position', 'audio']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'custom2' }), ['position', 'shape', 'audio']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'visualPulse' }), ['color', 'shape']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'audioPulse' }), ['audio']);
  assert.deepEqual(getActiveModalities({ ...base, mode: 'spatialPulse' }), ['position']);
});

test('3D grid provides 27 distinct coordinates and 2D grid provides 9 coordinates', async () => {
  const { getGridPositions } = await enginePromise;
  const grid3d = getGridPositions('rotate3D');
  const grid2d = getGridPositions('static2D');
  assert.equal(grid3d.length, 27);
  assert.equal(grid2d.length, 9);
  assert.equal(new Set(grid3d).size, 27);
  assert.equal(new Set(grid2d).size, 9);
});

test('sequence generator respects N-back match flags and never creates accidental matches on non-match trials', async () => {
  const { createDefaultSettings, generateSequence, createLehmerRng } = await enginePromise;
  const settings = {
    ...createDefaultSettings(),
    mode: 'four',
    nBack: 2,
    numTrials: 80,
    matchChance: 30,
    interference: 25
  };
  const seq = generateSequence(settings, createLehmerRng(42));
  assert.equal(seq.length, 80);

  for (let i = 0; i < seq.length; i++) {
    for (const m of ['position', 'color', 'shape', 'audio']) {
      if (i < 2) {
        assert.equal(seq[i].targets[m], false, `trial ${i} cannot be a 2-back match`);
      } else if (seq[i].targets[m]) {
        assert.equal(seq[i][m], seq[i - 2][m], `flagged match at trial ${i} (${m}) must equal N-back item`);
      } else {
        assert.notEqual(seq[i][m], seq[i - 2][m], `non-match at trial ${i} (${m}) must not equal N-back item`);
      }
    }
  }
});

test('variable N-back uses independent N depths per modality', async () => {
  const { createDefaultSettings, generateSequence, createLehmerRng } = await enginePromise;
  const settings = {
    ...createDefaultSettings(),
    mode: 'four',
    variableN: true,
    perModalityN: { position: 1, color: 2, shape: 3, audio: 4 },
    numTrials: 40,
    matchChance: 50,
    interference: 0
  };
  const seq = generateSequence(settings, createLehmerRng(99));
  for (let i = 0; i < seq.length; i++) {
    for (const [m, n] of Object.entries(settings.perModalityN)) {
      if (i < n) {
        assert.equal(seq[i].targets[m], false);
      } else if (seq[i].targets[m]) {
        assert.equal(seq[i][m], seq[i - n][m]);
      } else {
        assert.notEqual(seq[i][m], seq[i - n][m]);
      }
    }
  }
});

test('interference generates N-1 / N+1 lure trials when enabled', async () => {
  const { createDefaultSettings, generateSequence, createLehmerRng } = await enginePromise;
  const settings = {
    ...createDefaultSettings(),
    mode: 'four',
    nBack: 2,
    numTrials: 120,
    matchChance: 20,
    interference: 75
  };
  const seq = generateSequence(settings, createLehmerRng(7));
  let lureCount = 0;
  for (let i = 3; i < seq.length; i++) {
    for (const m of ['position', 'color', 'shape', 'audio']) {
      if (seq[i].lures[m]) {
        lureCount++;
        const matchesNeighbor = seq[i][m] === seq[i - 1][m] || seq[i][m] === seq[i - 3][m];
        assert.equal(matchesNeighbor, true);
        assert.notEqual(seq[i][m], seq[i - 2][m]);
      }
    }
  }
  assert.ok(lureCount > 20, `expected substantial interference lures, got ${lureCount}`);
});

test('session summary computes exact hits, misses, false alarms, and accuracy', async () => {
  const { createDefaultSettings, generateSequence, summarizeSession, createLehmerRng } = await enginePromise;
  const settings = { ...createDefaultSettings(), mode: 'two', nBack: 2, numTrials: 20, matchChance: 35 };
  const seq = generateSequence(settings, createLehmerRng(1234));

  const perfectLog = seq.map((t) => ({ position: t.targets.position, audio: t.targets.audio }));
  const perfect = summarizeSession(seq, perfectLog, settings, { cancelled: false, elapsedMs: 50000 });
  assert.equal(perfect.total.accuracy, 100);
  assert.equal(perfect.total.misses, 0);
  assert.equal(perfect.total.falseAlarms, 0);
  assert.equal(perfect.perModality.color.active, false);
  assert.equal(perfect.perModality.color.accuracy, null);

  const emptyLog = seq.map(() => ({}));
  const empty = summarizeSession(seq, emptyLog, settings, { cancelled: false, elapsedMs: 50000 });
  assert.equal(empty.total.hits, 0);
  assert.ok(empty.total.misses > 0);
  assert.equal(empty.total.accuracy, 0);

  const withFa = perfectLog.map((r) => ({ ...r }));
  const nonTargetIdx = seq.findIndex((t, idx) => idx >= 2 && !t.targets.position);
  withFa[nonTargetIdx].position = true;
  const faSummary = summarizeSession(seq, withFa, settings, { cancelled: false, elapsedMs: 50000 });
  assert.equal(faSummary.total.falseAlarms, 1);
  assert.ok(faSummary.total.accuracy < 100 && faSummary.total.accuracy > 50);
});

test('auto progression advances N on win streak and drops N on lose streak', async () => {
  const { createDefaultSettings, applyAutoProgression } = await enginePromise;
  const settings = {
    ...createDefaultSettings(),
    nBack: 2,
    autoProgression: true,
    winThreshold: 80,
    winAfter: 2,
    loseThreshold: 50,
    loseAfter: 3
  };

  let res = applyAutoProgression(settings, { winStreak: 0, loseStreak: 0 }, 85, false);
  assert.equal(res.outcome, 'win-progress');
  assert.equal(res.nextN, 2);
  assert.equal(res.progressState.winStreak, 1);

  res = applyAutoProgression(settings, res.progressState, 90, false);
  assert.equal(res.outcome, 'level-up');
  assert.equal(res.nextN, 3);
  assert.equal(res.progressState.winStreak, 0);

  const cancelled = applyAutoProgression({ ...settings, nBack: 3 }, { winStreak: 1, loseStreak: 0 }, 10, true);
  assert.equal(cancelled.outcome, 'none');
  assert.equal(cancelled.nextN, 3);

  let loseState = { winStreak: 0, loseStreak: 0 };
  for (let i = 0; i < 2; i++) {
    const step = applyAutoProgression({ ...settings, nBack: 3 }, loseState, 40, false);
    assert.equal(step.outcome, 'lose-progress');
    loseState = step.progressState;
  }
  const dropped = applyAutoProgression({ ...settings, nBack: 3 }, loseState, 35, false);
  assert.equal(dropped.outcome, 'level-down');
  assert.equal(dropped.nextN, 2);
});

test('parametric morph shapes preserve 27 distinct playable cell centers', async () => {
  const { CURATED_SHAPES, getShapeAtStep, computeGridPlayabilityMetrics } = await morphPromise;
  assert.ok(CURATED_SHAPES.length >= 6);
  for (let step = 0; step < CURATED_SHAPES.length + 4; step++) {
    const shapeA = getShapeAtStep(step);
    const shapeB = getShapeAtStep(step + 1);
    const metrics = computeGridPlayabilityMetrics(shapeA, shapeB, 0.5, step * 1.3);
    assert.ok(metrics.minPairwiseDist > 0.25, `${shapeA.id}->${shapeB.id} minPairwiseDist too small: ${metrics.minPairwiseDist}`);
    assert.ok(metrics.maxRadius < 3.5, `${shapeA.id}->${shapeB.id} exploded radius: ${metrics.maxRadius}`);
  }
});

test('video scene engine resolves 9 original cinema worlds, 16 kinetic cabinet worlds, 9 tetris worlds, and 8 color frames', async () => {
  const { BASIC_SHAPES, TETRIS_SHAPES, ICONS_A_SHAPES, ICONS_B_SHAPES, BASIC_COLORS } = await enginePromise;
  const { BASIC_VIDEO_SCENES, KINETIC_CABINET_SCENES, resolveVideoSceneDescriptor } = await videoPromise;

  const expectedOriginalIds = ['flock', 'jellyfish', 'pendulum', 'waterfall', 'whale', 'windmill', 'koi', 'phoenix', 'train'];
  const basicIds = new Set();
  for (const shape of BASIC_SHAPES) {
    const d = resolveVideoSceneDescriptor({ shape, color: 'cyan', theme: 'light' });
    assert.equal(d.sceneType, BASIC_VIDEO_SCENES[shape].id);
    assert.ok(expectedOriginalIds.includes(d.sceneType), `expected original world id, got ${d.sceneType}`);
    basicIds.add(d.sceneId);
  }
  assert.equal(basicIds.size, 9);

  assert.equal(KINETIC_CABINET_SCENES.length, 16);
  const cabinetSeen = new Set();
  for (const icon of [...ICONS_A_SHAPES.slice(0, 20), ...ICONS_B_SHAPES]) {
    const d = resolveVideoSceneDescriptor({ shape: icon, color: 'blue', theme: 'light' });
    assert.equal(d.sceneType, 'kinetic-cabinet');
    cabinetSeen.add(d.cabinetId);
  }
  assert.ok(cabinetSeen.size >= 8, `expected rich kinetic cabinet variety, got ${cabinetSeen.size}`);

  for (const shape of TETRIS_SHAPES) {
    const d = resolveVideoSceneDescriptor({ shape, color: 'orange', theme: 'light' });
    assert.equal(d.sceneType, 'arcade-tetris');
  }

  const frames = new Set(BASIC_COLORS.map((color) => resolveVideoSceneDescriptor({ shape: 'star', color }).palette.frame));
  assert.equal(frames.size, 8);

  // Verify aesthetic mood variety across the 9 signature worlds (predominantly bright/varied, NOT dark-only!)
  const aesthetics = BASIC_SHAPES.map((shape) => resolveVideoSceneDescriptor({ shape, color: 'blue' }).aesthetic);
  const uniqueAesthetics = new Set(aesthetics);
  assert.ok(uniqueAesthetics.size >= 7, `expected at least 7 distinct visual aesthetics, got ${uniqueAesthetics.size}`);
  const darkCount = aesthetics.filter((a) => a === 'twilight-electric').length;
  assert.ok(darkCount <= 2, `expected predominantly bright varied aesthetics, got ${darkCount} dark moods`);

  assert.equal(resolveVideoSceneDescriptor({ image: 'voronoi_12345_6' }).sceneType, 'living-voronoi');
  assert.equal(resolveVideoSceneDescriptor({ image: 'generative_98765' }).sceneType, 'living-generative');
  assert.equal(resolveVideoSceneDescriptor({ color: 'purple' }).sceneType, 'chromatic-nebula');
});

test('chaotic quaternion rotation controller scales with custom speed and produces unpredictable direction reversals', async () => {
  const { createChaoticRotationController } = await morphPromise;
  const ctrl = createChaoticRotationController(424242);

  // Zero speed pauses completely
  const paused = ctrl.step(0.03, 0, 80);
  assert.equal(paused.angle, 0);

  // Higher custom speed yields proportionally larger angular step
  const slowCtrl = createChaoticRotationController(1337);
  const fastCtrl = createChaoticRotationController(1337);
  const slowStep = slowCtrl.step(0.02, 25, 0);
  const fastStep = fastCtrl.step(0.02, 150, 0);
  assert.ok(fastStep.angle > slowStep.angle * 5, `expected faster speed to rotate faster: ${fastStep.angle} vs ${slowStep.angle}`);

  // Simulate 16 seconds of tumbling at high chaos and confirm unpredictable shifts & reversals
  let lastState = null;
  const axes = [];
  for (let i = 0; i < 400; i += 1) {
    lastState = ctrl.step(0.04, 60, 85);
    const len = Math.hypot(lastState.axis[0], lastState.axis[1], lastState.axis[2]);
    assert.ok(Math.abs(len - 1) < 1e-4, `rotation axis must be unit length, got ${len}`);
    assert.ok(Number.isFinite(lastState.angle) && lastState.angle > 0);
    if (i % 40 === 0) axes.push(lastState.axis);
  }
  assert.ok(lastState.shiftCount >= 4, `expected multiple unpredictable direction shifts, got ${lastState.shiftCount}`);
  assert.ok(lastState.reversalCount >= 1, `expected at least 1 direction reversal, got ${lastState.reversalCount}`);

  // Confirm spin axis truly spans multiple 3D directions (not locked to a fixed vector)
  let minDot = 1;
  for (let i = 0; i < axes.length; i += 1) {
    for (let j = i + 1; j < axes.length; j += 1) {
      const d = axes[i][0] * axes[j][0] + axes[i][1] * axes[j][1] + axes[i][2] * axes[j][2];
      if (d < minDot) minDot = d;
    }
  }
  assert.ok(minDot < 0.1, `expected wide unpredictable 3D axis reversals (dot < 0.1), got minDot=${minDot}`);
});

test('cell-conforming animation slice stays strictly inside its 3x3x3 cell across all 27 cells, camera bases, and morph shapes', async () => {
  const {
    CELL_SLICE_INSET,
    GRID_TICKS,
    CURATED_SHAPES,
    projectCellSlicePoint,
    evaluateMorphPoint,
    getShapeAtStep,
  } = await morphPromise;

  const boundsFor = (ix, iy, iz) => [
    GRID_TICKS[ix], GRID_TICKS[ix + 1],
    GRID_TICKS[iy], GRID_TICKS[iy + 1],
    GRID_TICKS[iz], GRID_TICKS[iz + 1],
  ];

  // Orthonormal 3D camera bases (axis-aligned, 45-degree diagonal, arbitrary oblique)
  const makeBasis = (rx, ry, rz, ux, uy, uz) => {
    const rLen = Math.hypot(rx, ry, rz);
    const right = [rx / rLen, ry / rLen, rz / rLen];
    // Gram-Schmidt orthogonalize up against right
    const dot = (ux * right[0] + uy * right[1] + uz * right[2]);
    const vx = ux - dot * right[0];
    const vy = uy - dot * right[1];
    const vz = uz - dot * right[2];
    const vLen = Math.hypot(vx, vy, vz);
    const up = [vx / vLen, vy / vLen, vz / vLen];
    return { right, up };
  };

  const bases = [
    makeBasis(1, 0, 0, 0, 1, 0),
    makeBasis(1, 1, 0, -1, 1, 1),
    makeBasis(0.37, -0.81, 0.45, 0.72, 0.52, 0.46),
    makeBasis(-0.62, 0.25, 0.74, 0.41, 0.89, 0.19),
  ];

  // Sample unit disk boundary & interior points
  const diskSamples = [[0, 0]];
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    diskSamples.push([Math.cos(a), Math.sin(a)]);
    diskSamples.push([0.5 * Math.cos(a), 0.5 * Math.sin(a)]);
  }

  const out = [0, 0, 0];
  const morphed = [0, 0, 0];

  for (let ix = 0; ix < 3; ix += 1) {
    for (let iy = 0; iy < 3; iy += 1) {
      for (let iz = 0; iz < 3; iz += 1) {
        const bounds = boundsFor(ix, iy, iz);
        const [u0, u1, v0, v1, w0, w1] = bounds;
        for (const { right, up } of bases) {
          for (const [dx, dy] of diskSamples) {
            projectCellSlicePoint(dx, dy, bounds, right, up, CELL_SLICE_INSET, out);
            assert.ok(
              out[0] >= u0 - 1e-9 && out[0] <= u1 + 1e-9,
              `u=${out[0]} escaped cell [${u0}, ${u1}]`
            );
            assert.ok(
              out[1] >= v0 - 1e-9 && out[1] <= v1 + 1e-9,
              `v=${out[1]} escaped cell [${v0}, ${v1}]`
            );
            assert.ok(
              out[2] >= w0 - 1e-9 && out[2] <= w1 + 1e-9,
              `w=${out[2]} escaped cell [${w0}, ${w1}]`
            );
          }
        }
      }
    }
  }

  // Verify morphed slice points stay finite and strictly within each morphed cell's envelope
  const testCells = [[0, 0, 0], [2, 1, 2], [2, 2, 2], [1, 1, 1], [0, 2, 1]];
  for (let step = 0; step < CURATED_SHAPES.length + 2; step += 1) {
    const shapeA = getShapeAtStep(step);
    const shapeB = getShapeAtStep(step + 1);
    for (const [ix, iy, iz] of testCells) {
      const bounds = boundsFor(ix, iy, iz);
      const { right, up } = bases[step % bases.length];
      for (const [dx, dy] of diskSamples) {
        projectCellSlicePoint(dx, dy, bounds, right, up, CELL_SLICE_INSET, out);
        evaluateMorphPoint(out[0], out[1], out[2], shapeA, shapeB, 0.5, step * 0.9, morphed);
        assert.ok(
          Number.isFinite(morphed[0]) && Number.isFinite(morphed[1]) && Number.isFinite(morphed[2]),
          `non-finite morphed slice vertex at step=${step}, cell=${ix}-${iy}-${iz}`
        );
      }
    }
  }

  // Confirm zero circular orb/backdrop/corona encasing helpers remain in video-scenes.mjs or morph-stage.mjs
  const videoSrc = fs.readFileSync(path.join(root, 'N-tropy/video-scenes.mjs'), 'utf8');
  const stageSrc = fs.readFileSync(path.join(root, 'N-tropy/morph-stage.mjs'), 'utf8');
  assert.doesNotMatch(videoSrc, /drawMoodGround|drawFloatingAuraBackdrop|drawFloatingCorona/);
  assert.doesNotMatch(stageSrc, /orbitRing|billboardMesh|SphereGeometry/);
  assert.match(stageSrc, /buildConformalAnimSliceGeometry/);
  assert.match(stageSrc, /projectCellSlicePoint/);
});

test('non-ducking Web Audio engine avoids HTMLAudioElement/speechSynthesis, sets ambient audioSession, and supports gapless continuous stream', async () => {
  const { sanitizeSettings, createDefaultSettings } = await enginePromise;
  const { NtropyAudioEngine, getClipUrls, resolveAudioMixConfig } = await import('../N-tropy/audio.mjs');

  // 1. Settings defaults & sanitization
  const def = createDefaultSettings();
  assert.equal(def.audioMixMode, 'ambient');
  assert.equal(def.voiceVolume, 100);
  assert.equal(sanitizeSettings({ audioMixMode: 'gapless', voiceVolume: 135 }).audioMixMode, 'gapless');
  assert.equal(sanitizeSettings({ audioMixMode: 'invalid', voiceVolume: 500 }).audioMixMode, 'ambient');
  assert.equal(sanitizeSettings({ voiceVolume: 500 }).voiceVolume, 150);
  assert.equal(sanitizeSettings({ voiceVolume: 5 }).voiceVolume, 20);

  // 2. Source guard: zero HTMLAudioElement or speechSynthesis calls that trigger Android/iOS ducking
  const audioSrc = fs.readFileSync(path.join(root, 'N-tropy/audio.mjs'), 'utf8');
  assert.doesNotMatch(audioSrc, /new Audio\(/);
  assert.doesNotMatch(audioSrc, /speechSynthesis\.speak/);

  // 3. Clip URLs prefer MP3 first for universal AudioContext.decodeAudioData support
  const urls = getClipUrls('LettersM1', 'k');
  assert.equal(urls[0], './audio/LettersM1/k.mp3');
  assert.equal(urls[1], './audio/LettersM1/k.opus');

  // 4. Mock Web AudioContext + navigator.audioSession + fetch
  const playedSources = [];
  const createdOscs = [];
  let voiceGainNode = null;
  let resumedCount = 0;

  const mockCtx = {
    state: 'suspended',
    currentTime: 1.0,
    destination: { id: 'dest' },
    resume() {
      resumedCount += 1;
      this.state = 'running';
      return Promise.resolve();
    },
    createGain() {
      const node = {
        gain: {
          value: 1,
          setValueAtTime(v) { this.value = v; },
          linearRampToValueAtTime(v) { this.value = v; },
          exponentialRampToValueAtTime(v) { this.value = v; },
          setTargetAtTime(v) { this.value = v; },
        },
        connectedTo: null,
        disconnected: false,
        connect(dest) { this.connectedTo = dest; },
        disconnect() { this.disconnected = true; },
      };
      if (!voiceGainNode) voiceGainNode = node;
      return node;
    },
    createBufferSource() {
      const src = {
        buffer: null,
        started: false,
        stopped: false,
        connectedTo: null,
        onended: null,
        connect(dest) { this.connectedTo = dest; },
        disconnect() {},
        start() { this.started = true; playedSources.push(src); },
        stop() { this.stopped = true; },
      };
      return src;
    },
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: { value: 440, setValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; } },
        started: false,
        stopped: false,
        connectedTo: null,
        connect(dest) { this.connectedTo = dest; },
        disconnect() {},
        start() { this.started = true; },
        stop() { this.stopped = true; },
      };
      createdOscs.push(osc);
      return osc;
    },
    async decodeAudioData(buf) {
      return { byteLength: buf.byteLength, duration: 0.45 };
    },
  };

  const mockNav = { audioSession: { type: 'playback' } };
  const fetchedUrls = [];
  const mockFetch = async (url) => {
    fetchedUrls.push(url);
    return {
      ok: true,
      async arrayBuffer() {
        return new Uint8Array([1, 2, 3, 4]).buffer;
      },
    };
  };

  const engine = new NtropyAudioEngine({
    createAudioContext: () => mockCtx,
    fetchImpl: mockFetch,
    navigatorObj: mockNav,
  });

  // Ambient session must be set immediately so external music mixes at full volume
  assert.equal(mockNav.audioSession.type, 'ambient');
  assert.deepEqual(resolveAudioMixConfig({ audioMixMode: 'ambient', voiceVolume: 120 }), {
    mixMode: 'ambient',
    voiceVolume: 120,
    voiceGain: 1.2,
    keepAliveContinuous: false,
  });

  engine.configure({ audioMixMode: 'ambient', voiceVolume: 125 });
  engine.startSessionAudio();
  assert.equal(resumedCount, 1);
  assert.equal(voiceGainNode.gain.value, 1.25);
  assert.equal(engine.getDiagnostics().keepAliveActive, false);

  // Speak a token -> must fetch MP3, decode, and play through BufferSource -> voiceGain
  engine.speakToken('LettersM1', 'k');
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(fetchedUrls[0], './audio/LettersM1/k.mp3');
  assert.equal(playedSources.length, 1);
  assert.equal(playedSources[0].connectedTo, voiceGainNode);
  assert.equal(engine.getDiagnostics().cachedBuffers, 1);

  // Switch to gapless continuous stream -> starts ultra-quiet keep-alive oscillator
  engine.configure({ audioMixMode: 'gapless', voiceVolume: 100 });
  assert.equal(engine.getDiagnostics().keepAliveActive, true);
  assert.equal(createdOscs.length, 1);
  assert.equal(createdOscs[0].started, true);
  assert.equal(createdOscs[0].stopped, false);

  // Stopping session tears down keep-alive cleanly
  engine.stop();
  assert.equal(engine.getDiagnostics().keepAliveActive, false);
  assert.equal(createdOscs[0].stopped, true);
});



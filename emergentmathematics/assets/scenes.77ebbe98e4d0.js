(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.EMScene = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const COLORS = {
    bg: '#101c1a', panel: '#152522', grid: '#29413a', dim: '#789b8d',
    muted: '#a8bfb3', white: '#edf4e9', mint: '#9cdec3', gold: '#e7bb74', blue: '#91c6ef'
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
  const call = (fn, x, fallback = 0) => {
    try { return typeof fn === 'function' ? finite(fn(x), fallback) : fallback; }
    catch (_) { return fallback; }
  };
  function format(n, places = 2) {
    if (!Number.isFinite(n)) return '—';
    if (Math.abs(n) < 1e-10) return '0';
    if (Math.abs(n) >= 100000 || Math.abs(n) < 0.001) return n.toExponential(1).replace('e+', 'e');
    return Number(n.toFixed(places)).toLocaleString('en', { maximumFractionDigits: places });
  }
  function niceTicks(lo, hi, count = 4) {
    const span = hi - lo;
    if (!(span > 0)) return [lo];
    const rough = span / count;
    const power = Math.pow(10, Math.floor(Math.log10(rough)));
    const scale = rough / power;
    const step = (scale <= 1 ? 1 : scale <= 2 ? 2 : scale <= 2.5 ? 2.5 : scale <= 5 ? 5 : 10) * power;
    const ticks = [];
    for (let x = Math.ceil(lo / step) * step, i = 0; x <= hi + step / 1000 && i < 30; x += step, i++) ticks.push(Math.abs(x) < step / 1000 ? 0 : x);
    return ticks;
  }
  function pointAt(fn, parameter, fallback) {
    try {
      const point = fn(parameter);
      return Array.isArray(point) && point.length >= 2 && point.every(Number.isFinite) ? point : fallback;
    } catch (_) { return fallback; }
  }

  const INSTRUMENT_META = {
    'sketch-deriv': { id: 'sketch-deriv', label: 'Sketch f′(x)', paramLabel: 'Direct canvas sketch', description: 'Drag directly across the graph to sketch the gradient curve f′(x) above/below the zero line, then check your intuition.' },
    secant: { id: 'secant', label: 'Secant → Tangent', paramLabel: 'Step width Δx', description: 'Shrink the chord width Δx (slider or drag gold handle on graph) and watch the secant settle onto the tangent.' },
    riemann: { id: 'riemann', label: 'Area strips', paramLabel: 'Subintervals N', description: 'Refine trapezium strips under the curve to see accumulated signed area converge.' },
    slopefield: { id: 'slopefield', label: 'Slope field', paramLabel: 'Field density', description: 'Inspect the local tangent direction field that guides the trajectory.' },
    matrix: { id: 'matrix', label: 'Matrix grid', paramLabel: 'Transform blend t', description: 'Drag the e₁ (mint) or e₂ (gold) arrowheads directly on the grid — or slide t — to feel determinant area scaling and orientation.' },
    space3d: { id: 'space3d', label: '3D space', paramLabel: 'Vector elevation', description: 'Drag directly across the 3D coordinate frame (or use arrow keys) to orbit yaw & pitch and inspect cross-product orthogonality a × b.' },
    argand: { id: 'argand', label: 'Argand locus', paramLabel: 'Locus type', description: 'Drag z = a + bi directly on the Argand plane to see |z|, arg(z), z², and live locus membership update.' },
    threshold: { id: 'threshold', label: 'Threshold split', paramLabel: 'Cutoff c', description: 'Drag directly across the distribution or slide c to partition lower and upper probability.' }
  };

  function availableInstruments(problem) {
    if (!problem || !problem.scene) return [];
    const s = problem.scene;
    const p = s.params || {};
    const textBlob = `${problem.id || ''} ${problem.section || ''} ${problem.sectionId || ''} ${problem.title || ''}`.toLowerCase();
    const list = [];
    const push = id => {
      if (INSTRUMENT_META[id] && !list.some(item => item.id === id)) list.push(INSTRUMENT_META[id]);
    };
    if (s.kind === 'distribution') {
      push('threshold');
      if (!p.discrete) {
        push('riemann');
        push('sketch-deriv');
      }
      return list;
    }
    if (s.kind === 'complex' || /complex|argand|locus|loci|polar|de moivre|9709-3\.9|9231-2\.2/.test(textBlob)) {
      push('argand');
      push('matrix');
      if (s.curves && s.curves.length) push('sketch-deriv');
      return list;
    }
    if (s.kind === 'vectors' || /matrix|matrices|eigen|vector|transform|determinant|plane|skew|9709-3\.7|9231-1\.[234]/.test(textBlob)) {
      push('space3d');
      push('matrix');
      if (s.curves && s.curves.length) {
        push('secant');
        push('sketch-deriv');
      }
      return list;
    }
    if (s.kind === 'force' || /force|equilibrium|friction|tension|9709-4\.|9231-3\./.test(textBlob)) {
      push('sketch-deriv');
      push('secant');
      push('space3d');
      push('riemann');
      return list;
    }
    if (s.kind === 'decay' || s.kind === 'flow' || /differential|exponential|logarithm|cooling|growth|rate/.test(textBlob)) {
      push('sketch-deriv');
      push('slopefield');
      push('secant');
      push('riemann');
      return list;
    }
    if (s.curves && s.curves.length) {
      push('sketch-deriv');
      push('secant');
      push('riemann');
      push('slopefield');
      if (/trig|sin|cos|quadrat|9709-1\.[15]/.test(textBlob)) push('argand');
    }
    return list;
  }

  function matrixForProblem(problem) {
    const id = String(problem?.id || 'default');
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = ((hash * 31) + id.charCodeAt(i)) >>> 0;
    const presets = [
      [[1.35, 0.55], [0.25, 1.15]],
      [[0.85, -0.55], [0.55, 0.85]],
      [[1.4, -0.35], [0.45, 0.9]],
      [[1.15, 0.7], [-0.2, 1.2]]
    ];
    return presets[hash % presets.length];
  }

  function parseScenarioVectors3D(problem) {
    const texts = [
      ...(Array.isArray(problem?.givens) ? problem.givens : []),
      problem?.question || '',
      problem?.scene?.caption || ''
    ].map(t => String(t || '').replace(/[−–]/g, '-'));
    const found = [];
    const seen = new Set();
    const re = /\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)/g;
    for (const txt of texts) {
      let m;
      while ((m = re.exec(txt)) !== null) {
        const vec = [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
        if (vec.every(Number.isFinite) && Math.hypot(...vec) > 1e-6) {
          const key = vec.map(v => Number(v.toFixed(3))).join(',');
          if (!seen.has(key)) {
            seen.add(key);
            found.push(vec);
          }
        }
        if (found.length >= 2) break;
      }
      if (found.length >= 2) break;
    }
    return found.length >= 2 ? { a: found[0], b: found[1], bound: true } : null;
  }

  function parseScenarioComplex(problem) {
    const texts = [
      ...(Array.isArray(problem?.givens) ? problem.givens : []),
      problem?.question || ''
    ].map(t => String(t || '')
      .replace(/[−–]/g, '-')
      .replace(/\+\s*\(\s*-\s*(\d+(?:\.\d+)?)\s*\)\s*i/gi, '- $1i')
      .replace(/-\s*\(\s*-\s*(\d+(?:\.\d+)?)\s*\)\s*i/gi, '+ $1i')
      .replace(/\+\s*\(\s*\+?\s*(\d+(?:\.\d+)?)\s*\)\s*i/gi, '+ $1i'));
    const re = /([+-]?\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)?\s*i\b/i;
    for (const txt of texts) {
      const m = txt.match(re);
      if (m) {
        const rePart = parseFloat(m[1]);
        const sign = m[2] === '-' ? -1 : 1;
        const imMag = m[3] !== undefined && m[3] !== '' ? parseFloat(m[3]) : 1;
        const imPart = sign * imMag;
        if (Number.isFinite(rePart) && Number.isFinite(imPart)) {
          const maxCoord = Math.max(Math.abs(rePart), Math.abs(imPart));
          const scale = maxCoord > 2.4 ? Math.ceil(maxCoord / 2.2) : 1;
          return { re: rePart, im: imPart, scale, bound: true };
        }
      }
    }
    return null;
  }

  function create(canvas, onFrame) {
    if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('A canvas is required.');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas rendering is unavailable.');
    let problem = null;
    let comparison = null;
    let instrument = { mode: 'none', param: 0.5 };
    let instrumentReadout = null;
    let progress = 0;
    let playing = false;
    let speed = 1;
    let reveal = false;
    let destroyed = false;
    let width = 700;
    let height = 500;
    let previous = 0;
    let lastNotify = -Infinity;
    let frame = 0;
    let dirty = true;
    let readouts = [];
    let resizeObserver;
    let lastPlotBox = null;
    let lastMatrixGeo = null;
    let lastSecantGeo = null;
    let lastArgandGeo = null;
    let lastForceGeo = null;
    let customMatrix = null;
    let space3dView = { yaw: 0.64, pitch: 0.42 };
    let space3dScenario = null;
    let argandZ = { re: 1.4, im: 1.1 };
    let argandScenario = null;
    let argandScale = 1;
    let dragStartPt = null;
    let dragStartView = null;
    let stepFocus = null;
    let synthesisOverlay = null;
    let veil = null;
    let sketchPoints = [];
    let sketchRevealed = false;
    let sketchResult = null;
    let dragMode = null;
    let scrubbing = false;

    function text(value, x, y, options = {}) {
      ctx.save();
      ctx.font = `${options.weight || 400} ${options.size || 13}px ${options.mono ? 'ui-monospace, SFMono-Regular, Consolas, monospace' : 'system-ui, -apple-system, sans-serif'}`;
      ctx.textAlign = options.align || 'left';
      ctx.textBaseline = options.baseline || 'middle';
      ctx.fillStyle = options.color || COLORS.muted;
      ctx.globalAlpha = options.alpha === undefined ? 1 : options.alpha;
      if (options.maxWidth) {
        let str = String(value);
        while (ctx.measureText(str).width > options.maxWidth && str.length > 3) str = str.slice(0, -2).replace(/…$/, '') + '…';
        ctx.fillText(str, x, y);
      } else ctx.fillText(String(value), x, y);
      ctx.restore();
    }
    function line(x1, y1, x2, y2, color = COLORS.grid, lineWidth = 1, dash = []) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lineWidth; ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
    }
    function circle(x, y, radius, fill, stroke, lineWidth = 1) {
      if (!(radius >= 0) || !Number.isFinite(x + y + radius)) return;
      ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
    }
    function rounded(x, y, w, h, r, fill, stroke) {
      if (!(w >= 0 && h >= 0)) return;
      const rr = Math.max(0, Math.min(r, w / 2, h / 2));
      ctx.beginPath();
      ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr); ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
    }
    function dot(x, y, color = COLORS.mint, radius = 5) {
      circle(x, y, radius + 8, color + '13');
      circle(x, y, radius + 3, color + '24');
      circle(x, y, radius, color, COLORS.bg, 2);
    }
    function arrow(x1, y1, x2, y2, color, thickness = 2) {
      line(x1, y1, x2, y2, color, thickness);
      const angle = Math.atan2(y2 - y1, x2 - x1), size = 7;
      line(x2, y2, x2 - size * Math.cos(angle - .45), y2 - size * Math.sin(angle - .45), color, thickness);
      line(x2, y2, x2 - size * Math.cos(angle + .45), y2 - size * Math.sin(angle + .45), color, thickness);
    }
    function currentTime() {
      const s = problem && problem.scene;
      return s ? finite(s.tMin) + (finite(s.tMax, 1) - finite(s.tMin)) * progress : 0;
    }
    function currentGraphX() {
      if (!problem || !problem.scene) return 0;
      const s = problem.scene, b = bounds(s);
      const iterations = s.params && s.params.iterations;
      if (s.kind === 'root' && reveal && Array.isArray(iterations) && iterations.length) return clamp(iterations[Math.min(iterations.length - 1, Math.floor(progress * iterations.length))], b.xMin, b.xMax);
      return b.xMin + (b.xMax - b.xMin) * progress;
    }
    function surveyPaths(s, parameter) {
      const p = s.params || {};
      if (s.kind !== 'vectors' || p.complex) return null;
      const paths = [{ origin: p.origin || [0, 0], position: p.position, curve: s.curves?.[0], label: 'Path A' }];
      if (p.secondPosition) paths.push({ origin: p.secondOrigin || [0, 0], position: p.secondPosition, curve: s.curves?.[1], label: 'Path B' });
      return paths.map(path => ({ ...path, point: pointAt(path.position, parameter, path.origin) }));
    }
    function parameterReadout() {
      const s = problem && problem.scene;
      return s?.kind === 'vectors' && !s.params?.complex
        ? { parameterLabel: 'Path scan', parameterValue: currentTime() }
        : {};
    }
    function bounds(scene) {
      let xMin = finite(scene.xMin, finite(scene.tMin));
      let xMax = Math.max(xMin + 1e-6, finite(scene.xMax, finite(scene.tMax, 1)));
      let yMin = finite(scene.yMin, 0);
      let yMax = Math.max(yMin + 1e-6, finite(scene.yMax, 1));
      if (comparison) {
        if (Number.isFinite(comparison.xMin)) xMin = Math.min(xMin, comparison.xMin);
        if (Number.isFinite(comparison.xMax)) xMax = Math.max(xMax, comparison.xMax);
        if (Number.isFinite(comparison.yMin)) yMin = Math.min(yMin, comparison.yMin);
        if (Number.isFinite(comparison.yMax)) yMax = Math.max(yMax, comparison.yMax);
      }
      return { xMin, xMax, yMin, yMax };
    }
    function getReadouts(s, t) {
      if (s.concealReadouts && !reveal) return [];
      const p = s.params || {};
      const paths = surveyPaths(s, t);
      if (paths) return paths.map(path => ({ label: `${path.label} (x, y)`, value: `(${format(path.point[0])}, ${format(path.point[1])})`, unit: '' }));
      if (s.kind === 'arc') return [{ label: 'Height', value: call(p.height, t, call(s.curves?.[0]?.fn, t)), unit: p.unit || 'm' }];
      if (s.kind === 'flow') {
        const result = [{ label: p.radius ? 'Volume' : 'Amount', value: call(p.amount, t), unit: p.unit || 'L' }];
        if (p.rate) result.push({ label: 'Flow rate', value: call(p.rate, t), unit: `${p.unit || 'L'}/s` });
        return result;
      }
      if (s.kind === 'orbit') {
        const result = [{ label: 'Angle', value: call(p.angle, t), unit: 'rad' }];
        if (p.height) result.push({ label: 'Height', value: call(p.height, t), unit: p.unit || 'm' });
        return result;
      }
      if (s.kind === 'sequence') {
        const n = clamp(Math.floor(t), 0, finite(p.count, 10));
        return [{ label: 'Term', value: n, unit: '' }, { label: 'Term value', value: n ? call(p.term, n) : 0, unit: p.unit || '' }];
      }
      if (s.kind === 'decay') return [{ label: 'Quantity', value: call(p.value, t), unit: p.unit || 'units' }];
      if (s.kind === 'force') {
        const result = [{ label: p.vertical ? 'Height' : 'Position', value: call(p.position, t), unit: p.unit || 'm' }];
        if (p.velocity) result.push({ label: 'Velocity', value: call(p.velocity, t), unit: `${p.unit || 'm'}/s` });
        return result;
      }
      if (s.kind === 'distribution') {
        const b = bounds(s), x = b.xMin + (b.xMax - b.xMin) * progress;
        const value = p.discrete ? Math.round(x) : x;
        return [{ label: 'Value', value, unit: '' }, { label: p.discrete ? 'Probability' : 'Density', value: call(p.probability, value, call(s.curves?.[0]?.fn, value)), unit: '' }];
      }
      const graphX = currentGraphX();
      return (s.curves || []).slice(0, 2).map(curve => ({ label: curve.label || 'Value', value: call(curve.fn, graphX, NaN), unit: '' }));
    }

    function drawInstrument(s, b, x, y, w, h, mapX, mapY, currentX) {
      const mode = instrument.mode;
      if (!mode || mode === 'none') return null;
      const p = s.params || {};
      const discrete = s.kind === 'distribution' && p.discrete;
      const curves = s.curves || [];
      const fn = curves[0]?.fn;
      const concealed = !!(s.concealReadouts && !reveal);
      const param = clamp(finite(instrument.param, 0.5), 0, 1);
      const xSpan = Math.max(1e-6, b.xMax - b.xMin);
      const ySpan = Math.max(1e-6, b.yMax - b.yMin);

      lastMatrixGeo = null;
      lastSecantGeo = null;

      if (mode === 'sketch-deriv' && fn && !discrete) {
        const midY = y + h * 0.5;
        const bandH = h * 0.42;
        // Horizontal zero-gradient baseline for the derivative sketch
        line(x, midY, x + w, midY, COLORS.dim + 'aa', 1.2, [5, 4]);
        text('f′ = 0', x + w - 6, midY - 9, { align: 'right', size: 10.5, mono: true, color: COLORS.dim });
        text('+ rising', x + 8, y + 14, { size: 10.5, mono: true, color: COLORS.mint + 'b0' });
        text('− falling', x + 8, y + h - 12, { size: 10.5, mono: true, color: COLORS.gold + 'b0' });

        // Overlay true derivative once learner checks their sketch
        if (sketchRevealed) {
          const eps = Math.max(1e-5, xSpan * 1e-4);
          const samples = 72;
          const derivPts = [];
          let maxD = 1e-6;
          for (let i = 0; i <= samples; i++) {
            const u = i / samples;
            const gx = b.xMin + u * xSpan;
            const xa = Math.max(b.xMin, gx - eps), xb = Math.min(b.xMax, gx + eps);
            const ya = call(fn, xa, NaN), yb = call(fn, xb, NaN);
            const d = Number.isFinite(ya) && Number.isFinite(yb) && xb > xa ? (yb - ya) / (xb - xa) : NaN;
            derivPts.push({ u, d });
            if (Number.isFinite(d) && Math.abs(d) > maxD) maxD = Math.abs(d);
          }
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          let pen = false;
          for (const pt of derivPts) {
            if (!Number.isFinite(pt.d)) { pen = false; continue; }
            const px = x + pt.u * w;
            const py = midY - clamp(pt.d / maxD, -1, 1) * bandH;
            if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = COLORS.blue;
          ctx.lineWidth = 2.2;
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
          text('True f′(x) shape', x + w - 6, y + 14, { align: 'right', size: 10.5, mono: true, color: COLORS.blue });
        }

        // Draw learner's freehand gold sketch
        if (sketchPoints.length >= 2) {
          ctx.save();
          ctx.beginPath();
          sketchPoints.forEach((pt, idx) => {
            const px = x + clamp(pt.u, 0, 1) * w;
            const py = midY - clamp(pt.v, -1, 1) * bandH;
            if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.strokeStyle = COLORS.gold;
          ctx.lineWidth = 2.6;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
          const first = sketchPoints[0], last = sketchPoints[sketchPoints.length - 1];
          circle(x + first.u * w, midY - first.v * bandH, 3.5, COLORS.gold, COLORS.bg, 1.2);
          circle(x + last.u * w, midY - last.v * bandH, 3.5, COLORS.gold, COLORS.bg, 1.2);
        } else {
          text('Drag across graph to sketch f′(x)', x + w / 2, midY - 18, { align: 'center', size: 12, color: COLORS.gold + 'd8' });
        }

        return {
          mode: 'sketch-deriv',
          paramText: sketchPoints.length ? `${sketchPoints.length} pts` : 'Ready to draw',
          summary: sketchRevealed && sketchResult
            ? sketchResult.message
            : sketchPoints.length >= 4
              ? 'Sketch captured — click “Check sketch” below to compare against the true derivative f′(x).'
              : 'Drag directly across the graph above (positive where the curve rises, zero at peaks/troughs, negative where it falls).',
          metrics: { points: sketchPoints.length, revealed: sketchRevealed, score: sketchResult?.score ?? null }
        };
      }

      if (mode === 'secant' && fn && !discrete) {
        const dxMag = xSpan * (0.015 + Math.pow(param, 1.4) * 0.34);
        const x0 = clamp(currentX, b.xMin + xSpan * 0.02, b.xMax - xSpan * 0.02);
        const x1 = x0 + dxMag <= b.xMax ? x0 + dxMag : Math.max(b.xMin, x0 - dxMag);
        const dx = x1 - x0;
        if (Math.abs(dx) < 1e-9) return null;
        const y0 = call(fn, x0, NaN), y1 = call(fn, x1, NaN);
        if (!Number.isFinite(y0) || !Number.isFinite(y1)) return null;
        const mSec = (y1 - y0) / dx;
        const eps = Math.max(1e-5, xSpan * 1e-4);
        const yPlus = call(fn, Math.min(b.xMax, x0 + eps), y0);
        const yMinus = call(fn, Math.max(b.xMin, x0 - eps), y0);
        const denom = Math.min(b.xMax, x0 + eps) - Math.max(b.xMin, x0 - eps);
        const mTan = denom > 1e-9 ? (yPlus - yMinus) / denom : mSec;

        // Rise / run right triangle
        line(mapX(x0), mapY(y0), mapX(x1), mapY(y0), COLORS.gold + '80', 1.2, [3, 3]);
        line(mapX(x1), mapY(y0), mapX(x1), mapY(y1), COLORS.gold + 'aa', 1.2, [3, 3]);
        // Tangent preview as Δx tightens
        if (param < 0.28 || reveal) {
          const txA = x0 - xSpan * 0.3, txB = x0 + xSpan * 0.3;
          line(mapX(txA), mapY(y0 + mTan * (txA - x0)), mapX(txB), mapY(y0 + mTan * (txB - x0)), COLORS.blue + '99', 1.4, [4, 4]);
        }
        // Extended secant chord
        const sxA = x0 - xSpan * 0.35, sxB = x0 + xSpan * 0.35;
        line(mapX(sxA), mapY(y0 + mSec * (sxA - x0)), mapX(sxB), mapY(y0 + mSec * (sxB - x0)), COLORS.gold, 1.9);
        const x0Px = mapX(x0), y0Px = mapY(y0), x1Px = mapX(x1), y1Px = mapY(y1);
        circle(x0Px, y0Px, 4, COLORS.mint, COLORS.bg, 1.5);
        circle(x1Px, y1Px, 9, COLORS.gold + '26');
        circle(x1Px, y1Px, 4.5, COLORS.gold, COLORS.bg, 1.5);
        lastSecantGeo = { x0, x0Px, y0Px, x1Px, y1Px, xMin: b.xMin, xMax: b.xMax, xSpan };
        return {
          mode: 'secant',
          paramText: `Δx = ${format(Math.abs(dx), 3)}`,
          summary: concealed
            ? `Chord spans Δx = ${format(Math.abs(dx), 3)} — drag the gold handle or shrink Δx toward zero`
            : `Secant Δy/Δx = ${format(mSec, 3)}  ·  Local tangent ≈ ${format(mTan, 3)}`,
          metrics: { x0, x1, dx, dy: y1 - y0, secantSlope: mSec, tangentSlope: mTan }
        };
      }

      if (mode === 'riemann' && fn && !discrete) {
        const n = Math.round(4 + param * 32);
        const dx = xSpan / n;
        let leftSum = 0, rightSum = 0, trapSum = 0;
        const zeroY = clamp(mapY(0), y, y + h);
        for (let i = 0; i < n; i++) {
          const xa = b.xMin + i * dx, xb = xa + dx;
          const ya = call(fn, xa, NaN), yb = call(fn, xb, NaN);
          if (!Number.isFinite(ya) || !Number.isFinite(yb)) continue;
          leftSum += ya * dx;
          rightSum += yb * dx;
          trapSum += 0.5 * (ya + yb) * dx;
          const midPositive = (ya + yb) >= 0;
          ctx.beginPath();
          ctx.moveTo(mapX(xa), zeroY);
          ctx.lineTo(mapX(xa), mapY(ya));
          ctx.lineTo(mapX(xb), mapY(yb));
          ctx.lineTo(mapX(xb), zeroY);
          ctx.closePath();
          ctx.fillStyle = midPositive ? COLORS.mint + '22' : COLORS.gold + '22';
          ctx.fill();
          ctx.strokeStyle = midPositive ? COLORS.mint + '66' : COLORS.gold + '66';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        return {
          mode: 'riemann',
          paramText: `${n} strips`,
          summary: concealed
            ? `${n} trapezium strips approximate signed area (exact value reveals after checking)`
            : `Trapezium ≈ ${format(trapSum, 3)}  ·  Left ${format(leftSum, 3)}  ·  Right ${format(rightSum, 3)}`,
          metrics: { n, dx, trapSum, leftSum, rightSum }
        };
      }

      if (mode === 'slopefield' && fn && !discrete) {
        const cols = Math.round(7 + param * 8);
        const rows = Math.max(5, Math.round(cols * 0.62));
        const eps = Math.max(1e-5, xSpan * 1e-4);
        const slopeOf = gx => {
          const xa = Math.max(b.xMin, gx - eps), xb = Math.min(b.xMax, gx + eps);
          const ya = call(fn, xa, NaN), yb = call(fn, xb, NaN);
          return Number.isFinite(ya) && Number.isFinite(yb) && xb > xa ? (yb - ya) / (xb - xa) : NaN;
        };
        const segLen = Math.min(w / cols, h / rows) * 0.34;
        const pxPerX = w / xSpan, pxPerY = h / ySpan;
        const isExponentialLike = s.kind === 'decay' || /differential|exponential|cooling/.test(`${problem?.title || ''} ${problem?.section || ''}`.toLowerCase());
        const yStart = call(fn, b.xMin, NaN), yMid = call(fn, b.xMin + xSpan * 0.5, NaN);
        const kEst = isExponentialLike && yStart > 0 && yMid > 0 && yMid !== yStart
          ? Math.log(yMid / yStart) / (0.5 * xSpan)
          : null;

        for (let ci = 0; ci < cols; ci++) {
          const gx = b.xMin + (ci + 0.5) * (xSpan / cols);
          const curveY = call(fn, gx, NaN);
          const baseSlope = slopeOf(gx);
          for (let ri = 0; ri < rows; ri++) {
            const gy = b.yMin + (ri + 0.5) * (ySpan / rows);
            const m = Number.isFinite(kEst) ? kEst * gy : baseSlope;
            if (!Number.isFinite(m)) continue;
            const vx = pxPerX, vy = -m * pxPerY;
            const len = Math.hypot(vx, vy) || 1;
            const dxPx = (vx / len) * segLen, dyPx = (vy / len) * segLen;
            const px = mapX(gx), py = mapY(gy);
            const nearCurve = Number.isFinite(curveY) && Math.abs(gy - curveY) < ySpan * 0.13;
            line(px - dxPx, py - dyPx, px + dxPx, py + dyPx, nearCurve ? COLORS.gold + 'd0' : COLORS.blue + '68', nearCurve ? 1.5 : 1.1);
          }
        }
        const localSlope = slopeOf(currentX);
        return {
          mode: 'slopefield',
          paramText: `${cols}×${rows} grid`,
          summary: concealed
            ? `Direction segments show local gradient across the plane (${cols}×${rows})`
            : `Local gradient at x = ${format(currentX, 2)} is ${format(localSlope, 3)}`,
          metrics: { cols, rows, slopeAtCursor: localSlope }
        };
      }

      if (mode === 'matrix') {
        const target = matrixForProblem(problem);
        const m00 = customMatrix ? customMatrix[0][0] : (1 + param * (target[0][0] - 1));
        const m01 = customMatrix ? customMatrix[0][1] : (param * target[0][1]);
        const m10 = customMatrix ? customMatrix[1][0] : (param * target[1][0]);
        const m11 = customMatrix ? customMatrix[1][1] : (1 + param * (target[1][1] - 1));
        const det = m00 * m11 - m01 * m10;
        const trace = m00 + m11;
        const disc = trace * trace - 4 * det;
        const orient = det > 1e-3 ? 'Orientation preserved' : det < -1e-3 ? 'Orientation reversed' : 'Singular (collapsed)';

        const pad = 10;
        const bx = x + pad, by = y + pad, bw = Math.max(80, w - pad * 2), bh = Math.max(80, h - pad * 2);
        rounded(bx, by, bw, bh, 8, '#101c1ae8', COLORS.grid + 'cc');
        const cx = bx + bw / 2, cy = by + bh / 2;
        const unit = Math.min(bw, bh) / 5.4;
        const toPx = (u, v) => [cx + u * unit, cy - v * unit];
        const apply = (u, v) => [m00 * u + m01 * v, m10 * u + m11 * v];

        // Faint original integer grid
        for (let k = -2; k <= 2; k++) {
          const [ax, ay] = toPx(k, -2), [ex, ey] = toPx(k, 2);
          line(ax, ay, ex, ey, COLORS.grid + '55', 1);
          const [hx1, hy1] = toPx(-2, k), [hx2, hy2] = toPx(2, k);
          line(hx1, hy1, hx2, hy2, COLORS.grid + '55', 1);
        }
        // Transformed grid lines
        for (let k = -2; k <= 2; k++) {
          const a1 = apply(k, -2), a2 = apply(k, 2);
          const p1 = toPx(a1[0], a1[1]), p2 = toPx(a2[0], a2[1]);
          line(p1[0], p1[1], p2[0], p2[1], k === 0 ? COLORS.blue + '95' : COLORS.blue + '48', k === 0 ? 1.4 : 1);
          const b1 = apply(-2, k), b2 = apply(2, k);
          const q1 = toPx(b1[0], b1[1]), q2 = toPx(b2[0], b2[1]);
          line(q1[0], q1[1], q2[0], q2[1], k === 0 ? COLORS.blue + '95' : COLORS.blue + '48', k === 0 ? 1.4 : 1);
        }
        // Transformed unit square area
        const o = toPx(0, 0);
        const e1 = toPx(m00, m10);
        const e2 = toPx(m01, m11);
        const e12 = toPx(m00 + m01, m10 + m11);
        ctx.beginPath();
        ctx.moveTo(o[0], o[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e12[0], e12[1]); ctx.lineTo(e2[0], e2[1]);
        ctx.closePath();
        ctx.fillStyle = det >= 0 ? COLORS.mint + '28' : COLORS.gold + '28';
        ctx.fill();
        ctx.strokeStyle = det >= 0 ? COLORS.mint + '85' : COLORS.gold + '85';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        arrow(o[0], o[1], e1[0], e1[1], COLORS.mint, 2.2);
        arrow(o[0], o[1], e2[0], e2[1], COLORS.gold, 2.2);
        // Draggable arrowhead halos
        circle(e1[0], e1[1], 10, COLORS.mint + '25', COLORS.mint + 'aa', 1.2);
        circle(e2[0], e2[1], 10, COLORS.gold + '25', COLORS.gold + 'aa', 1.2);
        text('e₁', e1[0] + 13, e1[1], { size: 11, mono: true, color: COLORS.mint });
        text('e₂', e2[0] + 13, e2[1], { size: 11, mono: true, color: COLORS.gold });
        text(`det = ${format(det, 2)}`, bx + bw - 10, by + 16, { align: 'right', size: 11.5, mono: true, color: COLORS.white });
        text('Drag e₁ or e₂ tips', bx + 10, by + 16, { size: 10.5, color: COLORS.dim });
        lastMatrixGeo = { cx, cy, unit, e1, e2, m00, m01, m10, m11 };

        const eigenText = disc >= -1e-6
          ? `  ·  λ = ${format((trace + Math.sqrt(Math.max(0, disc))) / 2, 2)}, ${format((trace - Math.sqrt(Math.max(0, disc))) / 2, 2)}`
          : '  ·  Complex eigenvalues (rotation)';
        return {
          mode: 'matrix',
          paramText: customMatrix ? 'Custom basis' : `t = ${format(param, 2)}`,
          summary: `det = ${format(det, 2)} (${orient})  ·  e₁(${format(m00, 2)}, ${format(m10, 2)})  e₂(${format(m01, 2)}, ${format(m11, 2)})${eigenText}`,
          metrics: { blend: param, det, trace, custom: !!customMatrix, matrix: [[m00, m01], [m10, m11]] }
        };
      }

      if (mode === 'threshold' && (fn || p.probability)) {
        const rawCut = b.xMin + param * xSpan;
        if (discrete) {
          const nLo = Math.ceil(b.xMin), nHi = Math.floor(b.xMax);
          const cutoff = clamp(Math.round(rawCut), nLo, nHi);
          let leftProb = 0, rightProb = 0;
          for (let n = nLo; n <= nHi && n < nLo + 200; n++) {
            const prob = Math.max(0, call(p.probability, n, call(fn, n, 0)));
            if (n <= cutoff) leftProb += prob;
            else rightProb += prob;
          }
          const cutX = mapX(cutoff + 0.5);
          line(cutX, y, cutX, y + h, COLORS.gold, 1.8, [5, 4]);
          text(`X ≤ ${cutoff}`, Math.max(x + 34, cutX - 10), y + 14, { align: 'right', size: 11, mono: true, color: COLORS.mint });
          return {
            mode: 'threshold',
            paramText: `k = ${cutoff}`,
            summary: concealed
              ? `Cutoff at k = ${cutoff} splits lower and upper tails (exact split reveals after checking)`
              : `P(X ≤ ${cutoff}) = ${format(leftProb, 4)}  ·  P(X > ${cutoff}) = ${format(rightProb, 4)}`,
            metrics: { cutoff, leftProb, rightProb }
          };
        }
        const cutoff = clamp(rawCut, b.xMin, b.xMax);
        const integrate = (lo, hi) => {
          const steps = 80;
          if (!(hi > lo)) return 0;
          const step = (hi - lo) / steps;
          let sum = 0;
          for (let i = 0; i < steps; i++) {
            const xa = lo + i * step, xb = xa + step;
            sum += 0.5 * (Math.max(0, call(fn, xa, 0)) + Math.max(0, call(fn, xb, 0))) * step;
          }
          return sum;
        };
        const leftProb = integrate(b.xMin, cutoff);
        const rightProb = integrate(cutoff, b.xMax);
        const zeroY = mapY(0);
        // Shade lower tail in mint
        ctx.beginPath();
        ctx.moveTo(mapX(b.xMin), zeroY);
        for (let i = 0; i <= 60; i++) {
          const xx = b.xMin + (cutoff - b.xMin) * i / 60;
          ctx.lineTo(mapX(xx), mapY(call(fn, xx, 0)));
        }
        ctx.lineTo(mapX(cutoff), zeroY);
        ctx.closePath();
        ctx.fillStyle = COLORS.mint + '24';
        ctx.fill();
        // Shade upper tail in gold
        ctx.beginPath();
        ctx.moveTo(mapX(cutoff), zeroY);
        for (let i = 0; i <= 60; i++) {
          const xx = cutoff + (b.xMax - cutoff) * i / 60;
          ctx.lineTo(mapX(xx), mapY(call(fn, xx, 0)));
        }
        ctx.lineTo(mapX(b.xMax), zeroY);
        ctx.closePath();
        ctx.fillStyle = COLORS.gold + '1c';
        ctx.fill();
        line(mapX(cutoff), y, mapX(cutoff), y + h, COLORS.gold, 1.8, [5, 4]);
        return {
          mode: 'threshold',
          paramText: `c = ${format(cutoff, 2)}`,
          summary: concealed
            ? `Cutoff at c = ${format(cutoff, 2)} partitions the density (exact area reveals after checking)`
            : `Lower area (≤ c) = ${format(leftProb, 4)}  ·  Upper (> c) = ${format(rightProb, 4)}`,
          metrics: { cutoff, leftProb, rightProb }
        };
      }

      if (mode === 'space3d') {
        const bx = x + 8, by = y + 8, bw = w - 16, bh = h - 16;
        const cx = bx + bw / 2, cy = by + bh / 2 + 6;
        const scale = Math.min(bw, bh) * 0.24;
        rounded(bx, by, bw, bh, 9, '#0d1a17ee', COLORS.grid);

        const yaw = space3dView.yaw, pitch = space3dView.pitch;
        const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
        const cpitch = Math.cos(pitch), spitch = Math.sin(pitch);
        const project = (vx, vy, vz) => {
          const rx = vx * cyaw - vy * syaw;
          const ry = vx * syaw + vy * cyaw;
          const rz = vz * cpitch - ry * spitch;
          const depth = ry * cpitch + vz * spitch;
          const persp = 4.8 / Math.max(1.8, 4.8 - depth * 0.45);
          return { x: cx + rx * scale * persp, y: cy - rz * scale * persp, depth };
        };

        const o = project(0, 0, 0);
        // Subtle XY floor grid
        for (let g = -2; g <= 2; g++) {
          const a1 = project(g, -2, 0), a2 = project(g, 2, 0);
          const b1 = project(-2, g, 0), b2 = project(2, g, 0);
          line(a1.x, a1.y, a2.x, a2.y, COLORS.grid + '55', 0.9);
          line(b1.x, b1.y, b2.x, b2.y, COLORS.grid + '55', 0.9);
        }
        // XYZ coordinate axes
        const axes = [
          { tip: project(2.3, 0, 0), neg: project(-1.6, 0, 0), label: 'x', color: COLORS.dim },
          { tip: project(0, 2.3, 0), neg: project(0, -1.6, 0), label: 'y', color: COLORS.dim },
          { tip: project(0, 0, 2.2), neg: project(0, 0, -1.2), label: 'z', color: COLORS.dim }
        ];
        for (const ax of axes) {
          line(ax.neg.x, ax.neg.y, ax.tip.x, ax.tip.y, ax.color + '85', 1.1, [3, 4]);
          text(ax.label, ax.tip.x + 7, ax.tip.y, { size: 11, mono: true, color: COLORS.muted });
        }

        // Two 3D vectors a (mint) and b (gold) + cross product a x b (blue)
        // Bind to real scenario 3D vectors from givens when present!
        const tilt = Math.abs(param - 0.5) < 0.015 ? 0 : (param - 0.5) * 2.0;
        const bound3d = Boolean(space3dScenario && space3dScenario.bound);
        const rawA = bound3d ? [...space3dScenario.a] : [1.7, 0.5, 0.6];
        const rawB = bound3d
          ? [space3dScenario.b[0], space3dScenario.b[1], Number((space3dScenario.b[2] + tilt).toFixed(2))]
          : [-0.4, 1.5, Number((0.4 + (param - 0.5) * 1.4).toFixed(2))];
        const dotAB = rawA[0] * rawB[0] + rawA[1] * rawB[1] + rawA[2] * rawB[2];
        const vcrossRaw = [
          rawA[1] * rawB[2] - rawA[2] * rawB[1],
          rawA[2] * rawB[0] - rawA[0] * rawB[2],
          rawA[0] * rawB[1] - rawA[1] * rawB[0]
        ];
        const crossMag = Math.hypot(...vcrossRaw);
        const magA = Math.hypot(...rawA), magB = Math.hypot(...rawB);
        const angleDeg = Math.acos(clamp(dotAB / Math.max(1e-6, magA * magB), -1, 1)) * 180 / Math.PI;

        const visScale = bound3d ? 1.85 / Math.max(1.85, magA, magB) : 1;
        const va = rawA.map(c => c * visScale);
        const vb = rawB.map(c => c * visScale);
        const vsum = [va[0] + vb[0], va[1] + vb[1], va[2] + vb[2]];
        const crossScale = crossMag > 1e-6 ? Math.min(2.05, crossMag * visScale) / crossMag : 0;
        const vcross = vcrossRaw.map(c => c * crossScale);

        const pa = project(...va), pb = project(...vb), psum = project(...vsum), pcross = project(...vcross);
        // Parallelogram spanned by a and b
        ctx.beginPath();
        ctx.moveTo(o.x, o.y); ctx.lineTo(pa.x, pa.y); ctx.lineTo(psum.x, psum.y); ctx.lineTo(pb.x, pb.y);
        ctx.closePath();
        ctx.fillStyle = COLORS.mint + '1f';
        ctx.fill();
        ctx.strokeStyle = COLORS.mint + '66';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Depth-ordered vector arrows
        const fmtVec = v => `(${v.map(c => format(c, Math.abs(c - Math.round(c)) < 1e-4 ? 0 : 1)).join(', ')})`;
        const vecs = [
          { tip: pa, label: bound3d ? `a ${fmtVec(rawA)}` : 'a', color: COLORS.mint, depth: pa.depth },
          { tip: pb, label: bound3d ? `b ${fmtVec(rawB)}` : 'b', color: COLORS.gold, depth: pb.depth },
          { tip: pcross, label: 'a × b', color: COLORS.blue, depth: pcross.depth }
        ].sort((u, v) => u.depth - v.depth);
        for (const vec of vecs) {
          arrow(o.x, o.y, vec.tip.x, vec.tip.y, vec.color, 2.3);
          const dyOff = vec.label === 'a × b' ? 11 : -4;
          text(vec.label, vec.tip.x + 11, vec.tip.y + dyOff, { size: 10.5, mono: true, weight: 600, color: vec.color });
        }
        circle(o.x, o.y, 3.2, COLORS.white);
        text(bound3d ? 'Scenario 3D vectors · drag to orbit' : 'Drag to orbit 3D view', bx + 10, by + 16, { size: 10.5, color: bound3d ? COLORS.mint : COLORS.dim });
        text(`θ = ${format(angleDeg, 1)}°`, bx + bw - 10, by + 16, { align: 'right', size: 11.5, mono: true, color: COLORS.white });
        return {
          mode: 'space3d',
          paramText: `yaw ${Math.round(yaw * 180 / Math.PI)}° · pitch ${Math.round(pitch * 180 / Math.PI)}°`,
          summary: bound3d
            ? `a = ${fmtVec(rawA)}, b = ${fmtVec(rawB)}  ·  a·b = ${format(dotAB, 2)}  ·  |a × b| = ${format(crossMag, 2)}  ·  θ = ${format(angleDeg, 1)}°`
            : `a·b = ${format(dotAB, 2)}  ·  |a × b| (plane area) = ${format(crossMag, 2)}  ·  angle θ = ${format(angleDeg, 1)}°`,
          metrics: { yaw, pitch, dot: dotAB, crossMag, angleDeg, bound: bound3d, a: rawA, b: rawB, cross: vcrossRaw }
        };
      }

      if (mode === 'argand') {
        const bx = x + 8, by = y + 8, bw = w - 16, bh = h - 16;
        const cx = bx + bw / 2, cy = by + bh / 2;
        const sc = argandScale || 1;
        const unit = Math.min(bw, bh) / (6.2 * sc);
        rounded(bx, by, bw, bh, 9, '#0d1a17ee', COLORS.grid);
        const toPx = (re, im) => [cx + re * unit, cy - im * unit];

        // Argand grid + reference circle
        for (let k = -3; k <= 3; k++) {
          const val = k * sc;
          const [gx] = toPx(val, 0), [, gy] = toPx(0, val);
          if (gx >= bx + 6 && gx <= bx + bw - 6) line(gx, by + 6, gx, by + bh - 6, COLORS.grid + (k === 0 ? 'cc' : '45'), k === 0 ? 1.3 : 0.9);
          if (gy >= by + 6 && gy <= by + bh - 6) line(bx + 6, gy, bx + bw - 6, gy, COLORS.grid + (k === 0 ? 'cc' : '45'), k === 0 ? 1.3 : 0.9);
        }
        circle(cx, cy, unit * sc, null, COLORS.dim + '50', 1);
        text('Re(z)', bx + bw - 8, cy - 10, { align: 'right', size: 10.5, mono: true, color: COLORS.dim });
        text('Im(z)', cx + 8, by + 16, { size: 10.5, mono: true, color: COLORS.dim });

        // Select locus type via slider param
        const locusKind = param < 0.34 ? 'circle' : param < 0.67 ? 'bisector' : 'ray';
        const zr = argandZ.re, zi = argandZ.im;
        let locusText = '';
        let onLocus = false;
        if (locusKind === 'circle') {
          const c0 = { re: Number((0.6 * sc).toFixed(2)), im: Number((0.4 * sc).toFixed(2)) }, rad = Number((1.4 * sc).toFixed(2));
          const [lx, ly] = toPx(c0.re, c0.im);
          const dist = Math.hypot(zr - c0.re, zi - c0.im);
          onLocus = Math.abs(dist - rad) <= 0.16 * sc;
          circle(lx, ly, rad * unit, COLORS.mint + '12', onLocus ? COLORS.mint : COLORS.mint + '88', onLocus ? 2.2 : 1.5);
          circle(lx, ly, 3, COLORS.mint);
          locusText = `Circle |z − (${format(c0.re, 1)}+${format(c0.im, 1)}i)| = ${format(rad, 1)} (dist = ${format(dist, 2)}${onLocus ? ' · ON LOCUS' : ''})`;
        } else if (locusKind === 'bisector') {
          const span = Number((1.2 * sc).toFixed(2));
          const aPt = { re: -span, im: 0 }, bPt = { re: span, im: 0 };
          const [ax, ay] = toPx(aPt.re, aPt.im), [bxx, byy] = toPx(bPt.re, bPt.im);
          const dA = Math.hypot(zr - aPt.re, zi - aPt.im), dB = Math.hypot(zr - bPt.re, zi - bPt.im);
          onLocus = Math.abs(dA - dB) <= 0.18 * sc;
          line(cx, by + 10, cx, by + bh - 10, onLocus ? COLORS.mint : COLORS.mint + '88', onLocus ? 2.4 : 1.6, [5, 4]);
          circle(ax, ay, 3.5, COLORS.blue); circle(bxx, byy, 3.5, COLORS.blue);
          text(`−${format(span, 1)}`, ax, ay + 12, { align: 'center', size: 10, mono: true, color: COLORS.blue });
          text(`+${format(span, 1)}`, bxx, byy + 12, { align: 'center', size: 10, mono: true, color: COLORS.blue });
          locusText = `Bisector |z + ${format(span, 1)}| = |z − ${format(span, 1)}| (|d₁−d₂| = ${format(Math.abs(dA - dB), 2)}${onLocus ? ' · ON LOCUS' : ''})`;
        } else {
          const oPt = { re: Number((-0.5 * sc).toFixed(2)), im: Number((-0.5 * sc).toFixed(2)) }, ang = Math.PI / 4;
          const [ox, oy] = toPx(oPt.re, oPt.im), [rx, ry] = toPx(oPt.re + 3.2 * sc * Math.cos(ang), oPt.im + 3.2 * sc * Math.sin(ang));
          const curAng = Math.atan2(zi - oPt.im, zr - oPt.re);
          onLocus = Math.hypot(zr - oPt.re, zi - oPt.im) > 0.15 * sc && Math.abs(curAng - ang) <= 0.12;
          line(ox, oy, rx, ry, onLocus ? COLORS.mint : COLORS.mint + '88', onLocus ? 2.4 : 1.6);
          circle(ox, oy, 3.5, COLORS.bg, COLORS.mint, 1.5);
          locusText = `Half-line arg(z − (${format(oPt.re, 1)}${format(oPt.im, 1)}i)) = π/4 (arg = ${format(curAng, 2)} rad${onLocus ? ' · ON LOCUS' : ''})`;
        }

        // z, conjugate z*, and z^2
        const zPx = toPx(zr, zi);
        const conjPx = toPx(zr, -zi);
        const sqRe = zr * zr - zi * zi, sqIm = 2 * zr * zi;
        const sqPx = toPx(clamp(sqRe, -3.1 * sc, 3.1 * sc), clamp(sqIm, -2.9 * sc, 2.9 * sc));
        const modZ = Math.hypot(zr, zi);
        const argZ = Math.atan2(zi, zr);

        line(cx, cy, conjPx[0], conjPx[1], COLORS.dim + '85', 1.2, [3, 4]);
        circle(conjPx[0], conjPx[1], 3.5, COLORS.dim);
        text('z*', conjPx[0] + 9, conjPx[1], { size: 10.5, mono: true, color: COLORS.dim });

        arrow(cx, cy, sqPx[0], sqPx[1], COLORS.blue + 'cc', 1.8);
        text('z²', sqPx[0] + 9, sqPx[1], { size: 10.5, mono: true, color: COLORS.blue });

        arrow(cx, cy, zPx[0], zPx[1], COLORS.gold, 2.3);
        circle(zPx[0], zPx[1], 11, COLORS.gold + '26', COLORS.gold, 1.3);
        text('z', zPx[0] + 13, zPx[1] - 4, { size: 11.5, mono: true, weight: 600, color: COLORS.gold });

        const boundArgand = Boolean(argandScenario && argandScenario.bound);
        text(boundArgand ? 'Scenario z loaded · drag on Argand plane' : 'Drag z on Argand plane', bx + 10, by + 16, { size: 10.5, color: boundArgand ? COLORS.mint : COLORS.dim });
        lastArgandGeo = { cx, cy, unit, zPx, bx, by, bw, bh, scale: sc };
        return {
          mode: 'argand',
          paramText: locusKind === 'circle' ? 'Circle locus' : locusKind === 'bisector' ? 'Perp. bisector' : 'Half-line ray',
          summary: `z = ${format(zr, 2)} ${zi >= 0 ? '+' : '−'} ${format(Math.abs(zi), 2)}i  ·  |z| = ${format(modZ, 2)}, arg = ${format(argZ, 2)} rad  ·  ${locusText}`,
          metrics: { re: zr, im: zi, mod: modZ, arg: argZ, locusKind, onLocus, bound: boundArgand }
        };
      }
      return null;
    }

    function drawSynthesisAndStepFocus(s, b, x, y, w, h, mapX, mapY) {
      lastForceGeo = null;
      // 1. Live Step-to-Canvas Geometric Focus
      if (stepFocus && !synthesisOverlay && instrument.mode !== 'matrix' && instrument.mode !== 'space3d' && instrument.mode !== 'argand') {
        const cue = stepFocus;
        const fn = s.curves?.[0]?.fn;
        if (cue.kind === 'area' && fn && Number.isFinite(cue.x) && Number.isFinite(cue.x2)) {
          const xA = clamp(cue.x, b.xMin, b.xMax), xB = clamp(cue.x2, b.xMin, b.xMax);
          const zeroY = clamp(mapY(0), y, y + h);
          ctx.beginPath();
          ctx.moveTo(mapX(xA), zeroY);
          for (let i = 0; i <= 50; i++) {
            const xx = xA + (xB - xA) * (i / 50);
            ctx.lineTo(mapX(xx), clamp(mapY(call(fn, xx, 0)), y, y + h));
          }
          ctx.lineTo(mapX(xB), zeroY);
          ctx.closePath();
          ctx.fillStyle = COLORS.blue + '33';
          ctx.fill();
          line(mapX(xA), y, mapX(xA), y + h, COLORS.blue + 'aa', 1.4, [4, 3]);
          line(mapX(xB), y, mapX(xB), y + h, COLORS.blue + 'aa', 1.4, [4, 3]);
          if (cue.label) {
            const lx = clamp(mapX((xA + xB) / 2), x + 78, x + w - 78);
            rounded(lx - 74, y + 8, 148, 22, 6, '#0f201ae8', COLORS.blue + '99');
            text(cue.label, lx, y + 19, { align: 'center', size: 10.5, mono: true, color: COLORS.blue, maxWidth: 140 });
          }
        } else if (Number.isFinite(cue.x) && Number.isFinite(cue.y)) {
          const px = mapX(clamp(cue.x, b.xMin, b.xMax));
          const py = mapY(clamp(cue.y, b.yMin, b.yMax));
          if (cue.kind === 'tangent' || cue.kind === 'stationary') {
            const sl = Number.isFinite(cue.slope) ? cue.slope : 0;
            const spanX = (b.xMax - b.xMin) * 0.22;
            const xa = cue.x - spanX, xb = cue.x + spanX;
            line(mapX(xa), mapY(cue.y + sl * (xa - cue.x)), mapX(xb), mapY(cue.y + sl * (xb - cue.x)), COLORS.gold, 2, cue.kind === 'stationary' ? [5, 3] : []);
          }
          line(px, py, px, y + h, COLORS.gold + '66', 1.1, [3, 4]);
          line(x, py, px, py, COLORS.gold + '66', 1.1, [3, 4]);
          circle(px, py, 11, COLORS.gold + '26', COLORS.gold, 1.8);
          circle(px, py, 4, COLORS.gold, COLORS.bg, 1.5);
          if (Number.isFinite(cue.compareX)) {
            const cpx = mapX(clamp(cue.compareX, b.xMin, b.xMax));
            line(cpx, y + 6, cpx, y + h, COLORS.blue + 'cc', 1.6, [5, 4]);
            const cyVal = fn ? call(fn, cue.compareX, cue.y) : cue.y;
            const cpy = mapY(clamp(cyVal, b.yMin, b.yMax));
            circle(cpx, cpy, 7, COLORS.bg, COLORS.blue, 2);
            const clx = clamp(cpx, x + 64, x + w - 64);
            const cly = Math.abs(cpx - px) < 95 ? y + h - 18 : y + 18;
            rounded(clx - 58, cly - 10, 116, 20, 5, '#0f201af0', COLORS.blue + 'aa');
            text('Your mental mark', clx, cly, { align: 'center', size: 10, mono: true, color: COLORS.blue, maxWidth: 108 });
          }
          if (cue.label) {
            const lx = clamp(px, x + 72, x + w - 72);
            const ly = py - 22 < y + 14 ? py + 24 : py - 22;
            rounded(lx - 68, ly - 10, 136, 20, 5, '#0f201af0', COLORS.gold + 'b0');
            text(cue.label, lx, ly, { align: 'center', size: 10.5, mono: true, color: COLORS.gold, maxWidth: 128 });
          }
        }
      }

      // 2. Inverse Synthesis Overlay ("Shape a model to fit")
      if (!synthesisOverlay) return;
      const ov = synthesisOverlay;
      if (ov.kind === 'force-equilibrium' && ov.force) {
        const bx = x + 6, by = y + 6, bw = w - 12, bh = h - 12;
        const cx = bx + bw / 2, cy = by + bh * 0.50;
        const scale = Math.min(bw, bh) / 39;
        rounded(bx, by, bw, bh, 9, '#0d1b17f2', COLORS.grid);
        line(bx + 12, cy, bx + bw - 12, cy, COLORS.grid + '80', 1, [3, 4]);
        line(cx, by + 12, cx, by + bh - 12, COLORS.grid + '80', 1, [3, 4]);

        const f1Tip = [cx + ov.force.f1[0] * scale, cy - ov.force.f1[1] * scale];
        const f2Tip = [cx + ov.force.f2[0] * scale, cy - ov.force.f2[1] * scale];
        const wTip = [cx, cy + ov.force.weight * scale];
        const rTip = [cx + ov.force.resultant[0] * scale, cy - ov.force.resultant[1] * scale];

        arrow(cx, cy, wTip[0], wTip[1], COLORS.blue, 2.4);
        text(`W = ${ov.force.weight} N`, wTip[0] + 10, wTip[1] - 4, { size: 11, mono: true, color: COLORS.blue });

        arrow(cx, cy, f1Tip[0], f1Tip[1], COLORS.mint, 2.5);
        circle(f1Tip[0], f1Tip[1], 11, COLORS.mint + '28', COLORS.mint, 1.4);
        text('F₁', f1Tip[0] - 16, f1Tip[1] - 6, { size: 11.5, mono: true, weight: 600, color: COLORS.mint });

        arrow(cx, cy, f2Tip[0], f2Tip[1], COLORS.gold, 2.5);
        circle(f2Tip[0], f2Tip[1], 11, COLORS.gold + '28', COLORS.gold, 1.4);
        text('F₂', f2Tip[0] + 15, f2Tip[1] - 6, { size: 11.5, mono: true, weight: 600, color: COLORS.gold });

        if (ov.force.mag > 0.65) {
          line(cx, cy, rTip[0], rTip[1], '#e68c6c', 2.2, [5, 4]);
          circle(rTip[0], rTip[1], 4, '#e68c6c');
          text(`Resultant |R| = ${format(ov.force.mag, 1)} N`, bx + bw - 10, by + 16, { align: 'right', size: 11, mono: true, color: '#e68c6c' });
        } else {
          circle(cx, cy, 18, COLORS.mint + '26', COLORS.mint, 2);
          text('EQUILIBRIUM  ΣF ≈ 0', bx + bw - 10, by + 16, { align: 'right', size: 11, mono: true, weight: 600, color: COLORS.mint });
        }
        circle(cx, cy, 5, COLORS.white, COLORS.bg, 1.5);
        text('Drag F₁ or F₂ arrowheads to balance W', bx + 10, by + 16, { size: 10.5, color: COLORS.dim });
        lastForceGeo = { cx, cy, scale, f1Tip, f2Tip };
        return;
      }

      if (ov.kind === 'matrix-fit' && Array.isArray(ov.matrix)) {
        const bx = x + 6, by = y + 6, bw = w - 12, bh = h - 12;
        const cx = bx + bw / 2, cy = by + bh / 2;
        const unit = Math.min(bw, bh) / 7.2;
        rounded(bx, by, bw, bh, 9, '#0d1b17f2', COLORS.grid);
        const [[m00, m01], [m10, m11]] = ov.matrix;
        const det = m00 * m11 - m01 * m10;
        const tr = m00 + m11;
        const tx = (u, v) => [cx + (m00 * u + m01 * v) * unit, cy - (m10 * u + m11 * v) * unit];
        for (let k = -2; k <= 2; k++) {
          const a = tx(k, -2), b2 = tx(k, 2), c = tx(-2, k), d = tx(2, k);
          line(a[0], a[1], b2[0], b2[1], COLORS.blue + '40', 1);
          line(c[0], c[1], d[0], d[1], COLORS.blue + '40', 1);
        }
        const o = tx(0, 0), e1 = tx(1, 0), e2 = tx(0, 1), e12 = tx(1, 1);
        ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e12[0], e12[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath();
        ctx.fillStyle = det >= 0 ? COLORS.mint + '2e' : COLORS.gold + '2e'; ctx.fill();
        ctx.strokeStyle = det >= 0 ? COLORS.mint : COLORS.gold; ctx.lineWidth = 1.4; ctx.stroke();
        arrow(o[0], o[1], e1[0], e1[1], COLORS.mint, 2.3);
        arrow(o[0], o[1], e2[0], e2[1], COLORS.gold, 2.3);
        text(`det = ${format(det, 2)} · tr = ${format(tr, 2)}`, bx + bw - 10, by + 16, { align: 'right', size: 11.5, mono: true, color: COLORS.white });
        text('Inverse matrix synthesis', bx + 10, by + 16, { size: 10.5, color: COLORS.dim });
        return;
      }

      if (ov.kind === 'curve-fit' && typeof ov.fn === 'function') {
        const bx = x + 6, by = y + 6, bw = w - 12, bh = h - 12;
        const dom = ov.domain || b;
        rounded(bx, by, bw, bh, 9, '#0d1b17f2', COLORS.grid);
        const padL = 34, padR = 14, padT = 26, padB = 22;
        const px0 = bx + padL, py0 = by + padT, pw = Math.max(40, bw - padL - padR), ph = Math.max(40, bh - padT - padB);
        const mx = v => px0 + (v - dom.xMin) / Math.max(1e-6, dom.xMax - dom.xMin) * pw;
        const my = v => py0 + ph - (v - dom.yMin) / Math.max(1e-6, dom.yMax - dom.yMin) * ph;
        for (const yy of niceTicks(dom.yMin, dom.yMax, 3)) {
          line(px0, my(yy), px0 + pw, my(yy), COLORS.grid + '66', 1, yy === 0 ? [] : [2, 4]);
          text(format(yy, 2), px0 - 6, my(yy), { align: 'right', size: 10, color: COLORS.dim });
        }
        for (const xx of niceTicks(dom.xMin, dom.xMax, 4)) {
          line(mx(xx), py0, mx(xx), py0 + ph, COLORS.grid + '55', 1, [2, 4]);
          text(format(xx, 2), mx(xx), py0 + ph + 11, { align: 'center', size: 10, color: COLORS.dim });
        }
        // User's live gold curve
        ctx.save();
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= 120; i++) {
          const xx = dom.xMin + (dom.xMax - dom.xMin) * (i / 120);
          const yy = call(ov.fn, xx, NaN);
          if (!Number.isFinite(yy) || yy < dom.yMin - 20 || yy > dom.yMax + 20) { pen = false; continue; }
          const cxp = mx(xx), cyp = clamp(my(yy), py0 - 6, py0 + ph + 6);
          if (!pen) { ctx.moveTo(cxp, cyp); pen = true; } else ctx.lineTo(cxp, cyp);
        }
        ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
        // Mint target pins
        for (const pin of (ov.targetPins || [])) {
          const px = mx(pin.x), py = my(pin.y);
          line(px - 8, py, px + 8, py, COLORS.mint + 'cc', 1.3);
          line(px, py - 8, px, py + 8, COLORS.mint + 'cc', 1.3);
          circle(px, py, 6, COLORS.mint + '28', COLORS.mint, 1.8);
          if (pin.label) {
            const lx = clamp(px, px0 + 48, px0 + pw - 48);
            const ly = py - 16 < py0 + 8 ? py + 16 : py - 16;
            text(pin.label, lx, ly, { align: 'center', size: 10.5, mono: true, color: COLORS.mint });
          }
        }
        text('YOUR LIVE MODEL (GOLD) vs TARGET PINS (MINT)', bx + 10, by + 13, { size: 10, weight: 600, color: COLORS.gold });
      }
    }

    function plot(s, rect, t) {
      const b = bounds(s), p = s.params || {};
      const discrete = s.kind === 'distribution' && p.discrete;
      const compact = rect.w < 360;
      const inset = { left: compact ? 47 : 57, right: 20, top: 52, bottom: 48 };
      const x = rect.x + inset.left, y = rect.y + inset.top;
      const w = Math.max(40, rect.w - inset.left - inset.right), h = Math.max(40, rect.h - inset.top - inset.bottom);
      lastPlotBox = { x, y, w, h };
      const displayXMin = discrete ? b.xMin - .5 : b.xMin;
      const displayXMax = discrete ? b.xMax + .5 : b.xMax;
      const mapX = v => x + (v - displayXMin) / (displayXMax - displayXMin) * w;
      const mapY = v => y + h - (v - b.yMin) / (b.yMax - b.yMin) * h;
      const currentX = currentGraphX();
      const curves = s.curves || [];
      const paths = surveyPaths(s, t);
      const activeInstMeta = instrument.mode !== 'none' ? INSTRUMENT_META[instrument.mode] : null;
      const headerLabel = comparison
        ? 'MODEL TRACE · WHAT-IF COMPARISON'
        : activeInstMeta
          ? `MODEL TRACE · ${activeInstMeta.label.toUpperCase()}`
          : 'MODEL TRACE';
      text(headerLabel, x, rect.y + 18, { size: 11, weight: 600, color: comparison || activeInstMeta ? COLORS.gold : COLORS.dim });
      if (comparison && Array.isArray(comparison.curves) && comparison.curves.length) {
        const legendEntries = [
          { label: (curves[0]?.label || 'Original') + ' (base)', color: COLORS.mint, dash: true },
          { label: comparison.curves[comparison.curves.length - 1]?.label || 'Perturbed', color: COLORS.gold, dash: false }
        ];
        let lx = x;
        for (const entry of legendEntries) {
          line(lx, rect.y + 37, lx + 16, rect.y + 37, entry.color, 2, entry.dash ? [3, 3] : []);
          const maxWidth = Math.min(160, w / 2 - 28);
          text(entry.label, lx + 22, rect.y + 37, { size: 12, color: COLORS.muted, maxWidth });
          lx += Math.min(190, w / 2);
        }
      } else if (curves.length <= 2) {
        let lx = x;
        for (const c of curves) {
          const color = COLORS[c.color] || COLORS.mint;
          line(lx, rect.y + 37, lx + 16, rect.y + 37, color, 2);
          const maxWidth = Math.min(125, w / curves.length - 30);
          text(c.label || 'Model', lx + 23, rect.y + 37, { size: 12, color: COLORS.muted, maxWidth });
          lx += Math.min(155, w / curves.length);
        }
      }
      const yTicks = niceTicks(b.yMin, b.yMax, h < 200 ? 3 : 4);
      const xTicks = niceTicks(b.xMin, b.xMax, w < 300 ? 3 : 5).filter(v => (!discrete && s.kind !== 'sequence') || Math.abs(v - Math.round(v)) < 1e-9);
      for (const yy of yTicks) {
        line(x, mapY(yy), x + w, mapY(yy), COLORS.grid + 'a0', 1, yy === 0 ? [] : [2, 4]);
        text(format(yy, 3), x - 10, mapY(yy), { align: 'right', size: 12, color: COLORS.dim });
      }
      for (const xx of xTicks) {
        line(mapX(xx), y, mapX(xx), y + h, COLORS.grid + '70', 1, [2, 4]);
        text(format(xx, 3), mapX(xx), y + h + 18, { align: 'center', size: 12, color: COLORS.dim });
      }
      line(x, y, x, y + h, COLORS.dim + '80');
      line(x, y + h, x + w, y + h, COLORS.dim + '80');
      text(s.xLabel || 'Input', x + w / 2, rect.y + rect.h - 10, { align: 'center', size: 13, maxWidth: w });
      ctx.save();
      ctx.translate(rect.x + 12, y + h / 2); ctx.rotate(-Math.PI / 2);
      text(s.yLabel || 'Output', 0, 0, { align: 'center', size: 13, maxWidth: h + 10 });
      ctx.restore();

      ctx.save();
      ctx.beginPath(); ctx.rect(x - 2, y - 2, w + 4, h + 4); ctx.clip();
      if (s.kind === 'distribution' && Number.isFinite(p.threshold) && instrument.mode !== 'threshold') {
        const threshold = clamp(p.threshold, b.xMin, b.xMax);
        const densityFn = comparison?.curves?.[0]?.fn || curves[0]?.fn;
        if (!discrete && densityFn) {
          ctx.beginPath(); ctx.moveTo(mapX(threshold), mapY(0));
          for (let i = 0; i <= 100; i++) {
            const xx = threshold + (b.xMax - threshold) * i / 100;
            ctx.lineTo(mapX(xx), mapY(call(densityFn, xx)));
          }
          ctx.lineTo(mapX(b.xMax), mapY(0)); ctx.closePath(); ctx.fillStyle = COLORS.gold + '18'; ctx.fill();
        }
        line(mapX(threshold), y, mapX(threshold), y + h, COLORS.gold + '90', 1, [4, 5]);
      }
      // Subtle settled equilibrium asymptote or shaded integral region (never shown before reveal)
      if (reveal && Number.isFinite(p.asymptote) && p.asymptote >= b.yMin && p.asymptote <= b.yMax) {
        const ay = mapY(p.asymptote);
        line(x, ay, x + w, ay, COLORS.gold + '70', 1, [5, 5]);
        text(`L = ${format(p.asymptote, 1)}`, x + w - 6, ay - 9, { align: 'right', size: 11, mono: true, color: COLORS.gold });
      }
      if (discrete) {
        const nLo = Math.ceil(b.xMin), nHi = Math.floor(b.xMax);
        const barW = Math.min(38, w / (nHi - nLo + 1) * .65);
        const active = Math.round(currentX);
        const compCurve = comparison?.curves?.[0];
        const cutoffDisc = instrument.mode === 'threshold'
          ? clamp(Math.round(b.xMin + clamp(finite(instrument.param, 0.5), 0, 1) * (b.xMax - b.xMin)), nLo, nHi)
          : null;
        for (let n = nLo; n <= nHi && n < nLo + 200; n++) {
          const value = call(p.probability, n, call(curves[0]?.fn, n));
          const xx = mapX(n), yy = mapY(value), zero = mapY(0);
          if (compCurve) {
            const halfW = Math.max(4, barW * 0.46);
            rounded(xx - halfW - 1, Math.min(yy, zero), halfW, Math.max(1, Math.abs(zero - yy)), 2, COLORS.mint + '32', COLORS.mint + '85');
            const cv = call(compCurve.fn, n, 0), cyy = mapY(cv);
            rounded(xx + 1, Math.min(cyy, zero), halfW, Math.max(1, Math.abs(zero - cyy)), 2, COLORS.gold + '90', COLORS.gold);
          } else if (cutoffDisc !== null) {
            const inLower = n <= cutoffDisc;
            rounded(xx - barW / 2, Math.min(yy, zero), barW, Math.max(1, Math.abs(zero - yy)), 3,
              inLower ? COLORS.mint + '78' : COLORS.gold + '32', inLower ? COLORS.mint : COLORS.gold + '80');
          } else {
            rounded(xx - barW / 2, Math.min(yy, zero), barW, Math.max(1, Math.abs(zero - yy)), 3,
              n === active ? COLORS.mint + 'a8' : COLORS.mint + '27', n === active ? COLORS.mint : COLORS.mint + '55');
          }
        }
      } else {
        const drawPathCurve = (curveObj, from, to, alpha, lineWidth, dash = []) => {
          const color = COLORS[curveObj.color] || COLORS.mint;
          const samples = Math.max(50, Math.ceil(w / 2));
          ctx.save();
          ctx.setLineDash(dash);
          ctx.beginPath(); let pen = false, lastX = null, lastY = null;
          for (let i = 0; i <= samples; i++) {
            const xx = from + (to - from) * i / samples;
            let yy;
            try { yy = curveObj.fn(xx); } catch (_) { yy = NaN; }
            const cut=(s.breaks||[]).some(cut=>lastX!==null&&((lastX<cut&&xx>=cut)||(lastX>cut&&xx<=cut)||xx===cut));
            if (!Number.isFinite(yy)) { pen = false; lastX=xx;lastY=null;continue; }
            const px = mapX(xx), py = mapY(yy);
            if(cut||(lastY!==null&&Math.abs(py-lastY)>h*2))pen=false;
            if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
            lastX=xx;lastY=py;
          }
          ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = lineWidth; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
          ctx.restore();
        };
        for (const [index, curve] of curves.entries()) {
          if (comparison) {
            drawPathCurve(curve, b.xMin, b.xMax, .42, 1.8, [5, 4]);
          } else {
            drawPathCurve(curve, b.xMin, b.xMax, .18, 1.6);
            // Survey paths use independent parameters. Their moving markers can
            // have different x-coordinates at the same replay position.
            const path = paths && paths[index];
            drawPathCurve(curve, path ? path.origin[0] : b.xMin, path ? path.point[0] : currentX, .95, 2.4);
          }
        }
        if (comparison && Array.isArray(comparison.curves)) {
          for (const compCurve of comparison.curves) {
            drawPathCurve(compCurve, b.xMin, b.xMax, .95, 2.5);
          }
        }
      }
      // Interactive visual discovery instruments (never use ctx.rect inside plot clip)
      instrumentReadout = drawInstrument(s, b, x, y, w, h, mapX, mapY, currentX);

      // Settled geometric landmarks (peak tangent or intersection markers)
      if (reveal && !comparison) {
        if (s.kind === 'arc' && Number.isFinite(p.peakTime)) {
          const py = call(p.height, p.peakTime, call(curves[0]?.fn, p.peakTime));
          if (Number.isFinite(py)) {
            const px = mapX(p.peakTime), qy = mapY(py);
            line(px - 34, qy, px + 34, qy, COLORS.gold + 'cc', 1.5, [4, 3]);
            circle(px, qy, 3.5, COLORS.gold, COLORS.bg, 1.5);
            text('h′(t) = 0', px, Math.max(y + 12, qy - 12), { align: 'center', size: 11, mono: true, color: COLORS.gold });
          }
        }
        if (Array.isArray(p.intersections)) {
          for (const pt of p.intersections) {
            if (!Array.isArray(pt) || pt.length < 2) continue;
            const [ix, iy] = pt;
            if (ix >= b.xMin && ix <= b.xMax && iy >= b.yMin && iy <= b.yMax) {
              const px = mapX(ix), py = mapY(iy);
              line(px - 8, py, px + 8, py, COLORS.gold + '99', 1.2);
              line(px, py - 8, px, py + 8, COLORS.gold + '99', 1.2);
              circle(px, py, 3.5, COLORS.gold, COLORS.bg, 1.5);
            }
          }
        }
      }
      // Highlight markers for active comparison perturbation
      if (comparison && Array.isArray(comparison.highlights)) {
        for (const hl of comparison.highlights) {
          if (!hl || !Number.isFinite(hl.x) || !Number.isFinite(hl.y)) continue;
          if (hl.x < b.xMin || hl.x > b.xMax || hl.y < b.yMin || hl.y > b.yMax) continue;
          const px = mapX(hl.x), py = mapY(hl.y);
          dot(px, py, COLORS.gold, 4.5);
          if (hl.label) {
            const labelX = clamp(px, x + 52, x + w - 52);
            const labelY = py - 16 < y + 12 ? py + 18 : py - 16;
            rounded(labelX - 48, labelY - 10, 96, 20, 5, '#12221ce8', COLORS.gold + '80');
            text(hl.label, labelX, labelY, { align: 'center', size: 10.5, mono: true, color: COLORS.gold, maxWidth: 90 });
          }
        }
      }
      const overlayOccupiesPlot = Boolean(synthesisOverlay) || instrument.mode === 'matrix' || instrument.mode === 'space3d' || instrument.mode === 'argand';
      if (!paths && !overlayOccupiesPlot) {
        const mx = mapX(discrete ? Math.round(currentX) : currentX);
        line(mx, y, mx, y + h, COLORS.mint + '75', 1, [3, 5]);
      }
      if (!overlayOccupiesPlot) {
        for (const [index, curve] of curves.entries()) {
          const path = paths && paths[index];
          const xx = path ? path.point[0] : discrete ? Math.round(currentX) : currentX;
          const yy = path ? path.point[1] : call(curve.fn, xx, NaN);
          if (Number.isFinite(yy) && xx >= b.xMin && xx <= b.xMax && yy >= b.yMin && yy <= b.yMax) dot(mapX(xx), mapY(yy), COLORS[curve.color] || COLORS.mint, 4.5);
        }
      }
      drawSynthesisAndStepFocus(s, b, x, y, w, h, mapX, mapY);
      ctx.restore();
    }

    function physical(s, rect, t) {
      const p = s.params || {};
      if (s.kind === 'force' && p.vertical) {
        physical({ ...s, kind: 'arc', params: { ...p, height: p.position, maxHeight: call(p.position, finite(s.tMax, 1), finite(s.yMax, 1)), ground: 0 } }, rect, t);
        return;
      }
      const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
      const pad = 21;
      const compact = rect.h < 220;
      text(s.kind === 'distribution' ? 'DISTRIBUTION SCAN' : s.kind === 'root' ? 'SEARCH THE CURVE' : s.kind === 'vectors' && !p.complex ? 'INDEPENDENT PATH SCANS' : 'THE MOVING SYSTEM', rect.x + pad, rect.y + 18, { size: 11, weight: 600, color: COLORS.dim });
      const body = { x: rect.x + pad, y: rect.y + 46, w: rect.w - 2 * pad, h: Math.max(40, rect.h - 90) };
      const bx = body.x + body.w / 2, by = body.y + body.h / 2;
      const valueSize = compact ? 23 : 28;
      const curves = s.curves || [];
      const primary = call(curves[0]?.fn, t);
      if (s.kind === 'arc') {
        const h = call(p.height, t, primary), maxH = Math.max(1, finite(p.maxHeight, finite(s.yMax, 20)));
        const ground = body.y + body.h - 15;
        const top = body.y + 20;
        const yp = ground - clamp(h / maxH, 0, 1) * (ground - top);
        const trackX = bx - 9;
        line(trackX - 31, top - 9, trackX - 31, ground, COLORS.grid, 2);
        line(trackX + 31, top - 9, trackX + 31, ground, COLORS.grid, 2);
        for (let i = 0; i <= 4; i++) {
          const ty = ground - (ground - top) * i / 4;
          line(trackX - 42, ty, trackX + 42, ty, COLORS.grid + 'b0', 1);
        }
        line(body.x, ground + 12, body.x + body.w, ground + 12, COLORS.dim + '70', 1.5);
        for (let i = 5; i >= 1; i--) {
          const pastT = Math.max(finite(s.tMin), t - (finite(s.tMax, 1) - finite(s.tMin)) * i * .012);
          const py = ground - clamp(call(p.height, pastT, call(curves[0]?.fn, pastT)) / maxH, 0, 1) * (ground - top);
          circle(trackX, py, 3, COLORS.mint + Math.floor((6 - i) * 13).toString(16).padStart(2, '0'));
        }
        rounded(trackX - 17, yp - 16, 34, 32, 9, '#203f34', COLORS.mint);
        rounded(trackX - 9, yp - 10, 18, 12, 4, COLORS.mint + '35');
        line(trackX - 8, yp + 10, trackX + 8, yp + 10, COLORS.gold, 2);
        const measureX = trackX + 54;
        line(measureX, ground, measureX, yp, COLORS.gold + '8a', 1, [3, 4]);
        line(measureX - 5, yp, measureX + 5, yp, COLORS.gold, 1.5);
        text(`${format(h)} ${p.unit || 'm'}`, bx, rect.y + rect.h - 27, { align: 'center', size: valueSize, mono: true, color: COLORS.white });
      } else if (s.kind === 'flow') {
        const amount = Math.max(0, call(p.amount, t, primary));
        const cap = Math.max(amount, finite(p.capacity, 100), 1);
        if (p.radius) {
          const radius = Math.max(0, call(p.radius, t));
          const maxRadius = Math.max(1e-6, call(p.radius, finite(s.tMax, 1), 1));
          const rr = Math.max(3, Math.min(body.h * .42, body.w * .34) * radius / maxRadius);
          circle(bx, by, rr, COLORS.mint + '0e', COLORS.mint, 1.5);
          ctx.beginPath(); ctx.ellipse(bx, by, rr, rr * .32, 0, 0, Math.PI * 2); ctx.strokeStyle = COLORS.mint + '70'; ctx.stroke();
          line(bx, by, bx + rr, by, COLORS.gold, 1.5);
          dot(bx, by, COLORS.gold, 2);
          text(`r = ${format(radius)} cm`, bx, rect.y + rect.h - 27, { align: 'center', size: compact ? 17 : 21, mono: true, color: COLORS.white });
        } else {
          const tw = Math.min(120, body.w * .58), th = Math.min(body.h - 10, compact ? 78 : 200);
          const tx = bx - tw / 2, ty = by - th / 2;
          const level = clamp(amount / cap, 0, 1), wy = ty + th * (1 - level);
          rounded(tx, ty, tw, th, 10, '#162c25', COLORS.dim + '90');
          ctx.save(); ctx.beginPath(); ctx.rect(tx + 3, ty + 3, tw - 6, th - 6); ctx.clip();
          ctx.beginPath(); ctx.moveTo(tx + 2, ty + th);
          ctx.lineTo(tx + 2, wy);
          for (let i = 0; i <= tw; i += 3) ctx.lineTo(tx + i, wy + Math.sin(i * .07 + progress * 16) * Math.min(2, th * level * .1));
          ctx.lineTo(tx + tw, ty + th); ctx.closePath(); ctx.fillStyle = COLORS.mint + '4a'; ctx.fill();
          line(tx, wy, tx + tw, wy, COLORS.mint, 1.4); ctx.restore();
          for (let i = 1; i <= 3; i++) line(tx + tw + 6, ty + th * i / 4, tx + tw + 13, ty + th * i / 4, COLORS.dim);
          line(tx - 16, ty - 14, bx, ty - 14, COLORS.dim, 3);
          line(bx, ty - 14, bx, ty + 5, COLORS.dim, 3);
          if (playing && amount < cap) for (let i = 0; i < 3; i++) {
            const drop = ((progress * 15 + i / 3) % 1) * Math.max(2, wy - ty);
            circle(bx, ty + 5 + drop, 2, COLORS.mint + 'b0');
          }
          text(`${format(amount)} ${p.unit || 'L'}`, bx, rect.y + rect.h - 27, { align: 'center', size: valueSize, mono: true, color: COLORS.white });
        }
      } else if (s.kind === 'orbit') {
        const theta = call(p.angle, t), radius = Math.min(body.w * .34, body.h * .44);
        const ox = bx - (p.height ? 10 : 0), oy = by;
        line(ox - radius - 13, oy, ox + radius + 13, oy, COLORS.grid);
        line(ox, oy - radius - 13, ox, oy + radius + 13, COLORS.grid);
        circle(ox, oy, radius, undefined, COLORS.mint + '3d', 1.5);
        if (p.sector && theta > 0) {
          ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, radius, 0, -Math.min(theta, Math.PI * 2), true); ctx.closePath();
          ctx.fillStyle = COLORS.mint + '16'; ctx.fill();
        }
        const px = ox + radius * Math.cos(theta), py = oy - radius * Math.sin(theta);
        line(ox, oy, px, py, COLORS.mint, 2);
        if (p.height) {
          line(px, py, ox + radius + 22, py, COLORS.gold + '80', 1, [3, 4]);
          line(ox + radius + 22, oy - radius, ox + radius + 22, oy + radius, COLORS.grid, 2);
          dot(ox + radius + 22, py, COLORS.gold, 4);
        }
        dot(px, py, COLORS.mint, 5); circle(ox, oy, 3, COLORS.gold);
        text(p.height ? `${format(call(p.height, t))} ${p.unit || 'm'}` : `θ = ${format(theta)} rad`, bx, rect.y + rect.h - 27, { align: 'center', size: compact ? 19 : 23, mono: true, color: COLORS.white });
      } else if (s.kind === 'sequence') {
        const count = Math.max(1, finite(p.count, 8)), active = clamp(Math.floor(t), 0, count);
        const visible = Math.min(count, compact ? 7 : 8);
        const start = clamp(active - Math.floor(visible / 2), 1, Math.max(1, count - visible + 1));
        const values = Array.from({ length: visible }, (_, i) => call(p.term, start + i));
        const max = Math.max(...values.map(Math.abs), 1e-6);
        const gap = 8, bw = Math.max(8, (body.w - (visible - 1) * gap) / visible);
        const baseline = body.y + body.h - 20, maxHeight = Math.max(14, body.h - 45);
        values.forEach((v, i) => {
          const n = start + i, bh = Math.max(2, Math.abs(v) / max * maxHeight), xx = body.x + i * (bw + gap);
          rounded(xx, baseline - bh, bw, bh, 3, n === active ? COLORS.mint + 'a0' : COLORS.mint + '25', n === active ? COLORS.mint : COLORS.mint + '40');
          text(n, xx + bw / 2, baseline + 15, { align: 'center', size: 12, color: n === active ? COLORS.white : COLORS.dim });
        });
        text(active ? `u${String(active).split('').map(n => '₀₁₂₃₄₅₆₇₈₉'[Number(n)]).join('')} = ${format(call(p.term, active))}` : 'No terms yet', bx, rect.y + rect.h - 27, { align: 'center', size: valueSize, mono: true, color: COLORS.white });
      } else if (s.kind === 'decay') {
        const value = Math.max(0, call(p.value, t, primary)), initial = Math.max(1e-9, finite(p.initial, call(p.value, finite(s.tMin), 1)));
        const fraction = clamp(value / initial, 0, 1);
        const radius = Math.min(body.w * .36, body.h * .42);
        circle(bx, by, radius, COLORS.mint + '07', COLORS.grid, 9);
        ctx.beginPath(); ctx.arc(bx, by, radius, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2); ctx.strokeStyle = COLORS.mint; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
        text(`${format(fraction * 100, 1)}%`, bx, by, { align: 'center', size: compact ? 21 : 30, mono: true, color: COLORS.white });
        if (!compact) text('of the initial quantity', bx, by + 27, { align: 'center', size: 12, color: COLORS.dim });
        text(`${format(value)} ${p.unit || 'units'}`, bx, rect.y + rect.h - 27, { align: 'center', size: compact ? 19 : 23, mono: true, color: COLORS.white });
      } else if (s.kind === 'vectors') {
        const origin = p.origin || [0, 0], secondOrigin = p.secondOrigin || [0, 0];
        const end = pointAt(p.position, finite(s.tMax, 1), origin);
        const secondEnd = p.secondPosition ? pointAt(p.secondPosition, finite(s.tMax, 1), secondOrigin) : secondOrigin;
        const samples = Array.from({ length: 41 }, (_, i) => pointAt(p.position, finite(s.tMin) + (finite(s.tMax, 1) - finite(s.tMin)) * i / 40, origin));
        const all = [origin, end, ...samples, ...(p.secondPosition ? [secondOrigin, secondEnd] : []), [0, 0]];
        const xmin = Math.min(...all.map(a => a[0])), xmax = Math.max(...all.map(a => a[0]));
        const ymin = Math.min(...all.map(a => a[1])), ymax = Math.max(...all.map(a => a[1]));
        const scale = Math.min((body.w - 22) / Math.max(1, xmax - xmin), (body.h - 20) / Math.max(1, ymax - ymin));
        const px = v => bx + (v - (xmax + xmin) / 2) * scale;
        const py = v => by - (v - (ymax + ymin) / 2) * scale;
        line(body.x, py(0), body.x + body.w, py(0), COLORS.grid);
        line(px(0), body.y, px(0), body.y + body.h, COLORS.grid);
        const a = pointAt(p.position, t, origin);
        if (p.complex) {
          ctx.beginPath(); samples.forEach((q, i) => i ? ctx.lineTo(px(q[0]), py(q[1])) : ctx.moveTo(px(q[0]), py(q[1])));
          ctx.strokeStyle = COLORS.mint + '4a'; ctx.lineWidth = 1.5; ctx.stroke();
        } else line(px(origin[0]), py(origin[1]), px(end[0]), py(end[1]), COLORS.mint + '4a', 1, [3, 5]);
        arrow(px(origin[0]), py(origin[1]), px(a[0]), py(a[1]), COLORS.mint, 2);
        dot(px(a[0]), py(a[1]), COLORS.mint, 4.5);
        if (p.secondPosition) {
          const bb = pointAt(p.secondPosition, t, secondOrigin);
          line(px(secondOrigin[0]), py(secondOrigin[1]), px(secondEnd[0]), py(secondEnd[1]), COLORS.gold + '4a', 1, [3, 5]);
          arrow(px(secondOrigin[0]), py(secondOrigin[1]), px(bb[0]), py(bb[1]), COLORS.gold, 2);
          dot(px(bb[0]), py(bb[1]), COLORS.gold, 4.5);
        }
        if (!p.complex && p.secondPosition) {
          const bb = pointAt(p.secondPosition, t, secondOrigin);
          text(`A: (${format(a[0])}, ${format(a[1])})`, bx, rect.y + rect.h - 39, { align: 'center', size: compact ? 14 : 16, mono: true, color: COLORS.mint, maxWidth: body.w });
          text(`B: (${format(bb[0])}, ${format(bb[1])})`, bx, rect.y + rect.h - 18, { align: 'center', size: compact ? 14 : 16, mono: true, color: COLORS.gold, maxWidth: body.w });
        } else text(`(${format(a[0])}, ${format(a[1])})`, bx, rect.y + rect.h - 27, { align: 'center', size: compact ? 20 : 24, mono: true, color: COLORS.white });
      } else if (s.kind === 'force') {
        const times = Array.from({ length: 31 }, (_, i) => finite(s.tMin) + (finite(s.tMax, 1) - finite(s.tMin)) * i / 30);
        const values = times.map(x => call(p.position, x));
        if (p.secondPosition) values.push(...times.map(x => call(p.secondPosition, x)));
        const min = Math.min(...values, 0), max = Math.max(...values, 1), span = Math.max(1, max - min);
        const tx = position => body.x + 17 + (position - min) / span * (body.w - 34);
        const trackY = by + 20;
        line(body.x, trackY + 18, body.x + body.w, trackY + 18, COLORS.dim + '80', 2);
        for (let i = 0; i <= 8; i++) line(body.x + i * body.w / 8, trackY + 22, body.x + i * body.w / 8 - 5, trackY + 28, COLORS.grid, 1.5);
        function cart(position, color) {
          const xx = tx(position), yy = trackY - 6;
          rounded(xx - 14, yy - 13, 28, 20, 5, color + '28', color);
          circle(xx - 8, yy + 11, 4, COLORS.bg, color, 1.5); circle(xx + 8, yy + 11, 4, COLORS.bg, color, 1.5);
          return [xx, yy];
        }
        const pos = call(p.position, t, primary);
        let loc;
        if (p.secondPosition && Number.isFinite(p.collisionTime) && t >= p.collisionTime) {
          const xx = tx(pos), yy = trackY - 6;
          rounded(xx - 28, yy - 13, 28, 20, 4, COLORS.mint + '28', COLORS.mint);
          rounded(xx, yy - 13, 28, 20, 4, COLORS.gold + '28', COLORS.gold);
          for (const dx of [-21, -8, 8, 21]) circle(xx + dx, yy + 11, 4, COLORS.bg, dx < 0 ? COLORS.mint : COLORS.gold, 1.5);
          text('Joined', xx, yy - 28, { align: 'center', size: 12, color: COLORS.muted });
          loc = [xx, yy];
        } else {
          loc = cart(pos, COLORS.mint);
          if (p.secondPosition) cart(call(p.secondPosition, t), COLORS.gold);
        }
        const velocity = call(p.velocity, t);
        if (Math.abs(velocity) > .01 && !p.secondPosition) arrow(loc[0], loc[1] - 24, loc[0] + Math.sign(velocity) * Math.min(40, body.w * .2), loc[1] - 24, COLORS.gold, 1.5);
        if (!compact && p.mass) text(p.secondMass ? `${format(p.mass)} kg  +  ${format(p.secondMass)} kg` : `mass ${format(p.mass)} kg`, bx, body.y + 20, { align: 'center', size: 13 });
        text(`${format(pos)} ${p.unit || 'm'}`, bx, rect.y + rect.h - 27, { align: 'center', size: valueSize, mono: true, color: COLORS.white });
      } else if (s.kind === 'distribution') {
        const b = bounds(s), scan = b.xMin + (b.xMax - b.xMin) * progress;
        const v = p.discrete ? Math.round(scan) : scan;
        const probability = call(p.probability, v, call(curves[0]?.fn, v));
        if (p.discrete) {
          const n = Math.min(20, Math.max(1, finite(p.trials, finite(p.draws, Math.ceil(b.xMax)))));
          const columns = compact ? Math.min(8, n) : Math.min(5, n), rows = Math.ceil(n / columns);
          const spacing = Math.min(29, body.w / columns, body.h / (rows + .5));
          const sx = bx - (columns - 1) * spacing / 2, sy = by - (rows - 1) * spacing / 2;
          for (let i = 0; i < n; i++) circle(sx + (i % columns) * spacing, sy + Math.floor(i / columns) * spacing, Math.max(3, spacing * .22), i < v ? COLORS.mint : COLORS.grid, i < v ? COLORS.mint : COLORS.dim + '60');
          text(`X = ${format(v, 0)}`, bx, rect.y + rect.h - 27, { align: 'center', size: valueSize, mono: true, color: COLORS.white });
        } else {
          const radius = Math.min(body.w * .37, body.h * .7);
          const oy = by + radius * .25;
          ctx.beginPath(); ctx.arc(bx, oy, radius, Math.PI, 2 * Math.PI); ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 7; ctx.stroke();
          const theta = Math.PI + progress * Math.PI;
          line(bx, oy, bx + Math.cos(theta) * radius * .84, oy + Math.sin(theta) * radius * .84, COLORS.mint, 2);
          dot(bx, oy, COLORS.mint, 4);
          text(format(v), bx, rect.y + rect.h - 27, { align: 'center', size: valueSize, mono: true, color: COLORS.white });
        }
        if (!compact) text(p.discrete ? `P(X = ${format(v, 0)}) = ${format(probability, 4)}` : `density = ${format(probability, 4)}`, bx, rect.y + rect.h - 59, { align: 'center', size: 12, mono: true, color: COLORS.dim });
      } else if (s.kind === 'root') {
        const b = bounds(s), x = b.xMin + (b.xMax - b.xMin) * progress;
        const iterations = p.iterations || [];
        const at = reveal && iterations.length ? iterations[Math.min(iterations.length - 1, Math.floor(progress * iterations.length))] : x;
        const fx = call(p.equation, at, call(curves[0]?.fn, at));
        const size = Math.min(60, body.h * .4);
        const markerY = by - clamp(fx / Math.max(Math.abs(b.yMin), Math.abs(b.yMax), 1), -1, 1) * size;
        line(bx, by - size, bx, by + size, COLORS.grid, 2);
        line(bx - 50, by, bx + 50, by, COLORS.dim + '70', 1, [3, 4]);
        dot(bx, markerY, fx >= 0 ? COLORS.mint : COLORS.gold, 7);
        text(`f(x) ${fx < 0 ? '<' : fx > 0 ? '>' : '='} 0`, bx, rect.y + rect.h - 54, { align: 'center', size: 13, color: fx >= 0 ? COLORS.mint : COLORS.gold });
        text(`x = ${format(at, 3)}`, bx, rect.y + rect.h - 27, { align: 'center', size: compact ? 21 : 25, mono: true, color: COLORS.white });
      } else {
        const small = Math.min(104, body.w - 8), bh = compact ? 34 : 44;
        const spacing = compact ? 26 : 36;
        const y1 = by - bh - spacing / 2, y2 = by + spacing / 2;
        const input = typeof p.transformInput === 'function' ? call(p.transformInput, t, t) : t;
        const output = typeof p.transformOutput === 'function' ? call(p.transformOutput, input, primary) : primary;
        rounded(bx - small / 2, y1, small, bh, 8, COLORS.mint + '10', COLORS.mint + '65');
        rounded(bx - small / 2, y2, small, bh, 8, COLORS.gold + '10', COLORS.gold + '65');
        text(format(input), bx, y1 + bh / 2, { align: 'center', mono: true, size: 20, color: COLORS.mint });
        text(format(output), bx, y2 + bh / 2, { align: 'center', mono: true, size: 20, color: COLORS.gold });
        line(bx, y1 + bh, bx, y2, COLORS.dim + '70', 1.5);
        const transit = playing ? progress * 6 % 1 : .5;
        circle(bx, y1 + bh + transit * spacing, 3, COLORS.mint);
        text('input', bx - small / 2 - 8, y1 + bh / 2, { align: 'right', size: 12, color: COLORS.dim });
        text('output', bx - small / 2 - 8, y2 + bh / 2, { align: 'right', size: 12, color: COLORS.dim });
        text('Watch the relationship change', bx, rect.y + rect.h - 27, { align: 'center', size: 12, color: COLORS.dim, maxWidth: body.w });
      }
    }
    function drawMindsEyeVeil(s) {
      if (!veil || !veil.active) return;
      const pad = 6, vx = pad, vy = pad, vw = width - pad * 2, vh = height - pad * 2;
      rounded(vx, vy, vw, vh, 12, '#0b1814', COLORS.grid);
      const cx = vx + vw / 2, cy = vy + vh * 0.44;
      const maxR = Math.min(vw, vh) * 0.34;
      for (let k = 1; k <= 3; k++) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * (k / 3), 0, Math.PI * 2);
        ctx.strokeStyle = k === 2 ? COLORS.gold + '30' : COLORS.mint + '22';
        ctx.lineWidth = 1.2;
        ctx.setLineDash(k === 2 ? [5, 5] : [2, 6]);
        ctx.stroke();
        ctx.restore();
      }
      text('MIND’S EYE  ·  VISUALISATION VEIL', cx, vy + Math.max(44, vh * 0.16), { align: 'center', size: 11, mono: true, weight: 600, color: COLORS.gold });
      text('Build the graph in your mind first', cx, cy - 12, { align: 'center', size: width < 520 ? 18 : 22, weight: 600, color: COLORS.white, maxWidth: vw - 48 });
      text(veil.prompt || 'Read the givens and equations, commit your mental forecast, then lift the veil.', cx, cy + 20, { align: 'center', size: 13, color: COLORS.muted, maxWidth: vw - 60 });

      // Interactive mental landmark domain ruler
      const b = bounds(s);
      const rx1 = vx + Math.max(36, vw * 0.14), rx2 = vx + vw - Math.max(36, vw * 0.14);
      const ry = vy + vh - Math.max(58, vh * 0.18);
      line(rx1, ry, rx2, ry, COLORS.grid, 2);
      line(rx1, ry - 6, rx1, ry + 6, COLORS.dim, 1.5);
      line(rx2, ry - 6, rx2, ry + 6, COLORS.dim, 1.5);
      text(`${s.xLabel || 'x'} = ${format(b.xMin, 2)}`, rx1, ry + 18, { align: 'left', size: 11, mono: true, color: COLORS.dim });
      text(`${s.xLabel || 'x'} = ${format(b.xMax, 2)}`, rx2, ry + 18, { align: 'right', size: 11, mono: true, color: COLORS.dim });
      const u = clamp(finite(veil.predU, 0.5), 0, 1);
      const mx = rx1 + (rx2 - rx1) * u;
      line(rx1, ry, mx, ry, COLORS.gold + '99', 2.4);
      circle(mx, ry, 7, COLORS.gold, COLORS.bg, 2);
      text(veil.predText || `Mental landmark: ${format(b.xMin + (b.xMax - b.xMin) * u, 2)}`, mx, ry - 18, { align: 'center', size: 11.5, mono: true, color: COLORS.gold, maxWidth: vw - 48 });
    }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, width, height);
      if (!problem || !problem.scene) {
        text('Choose a mathematical scene', width / 2, height / 2, { align: 'center', size: 16 });
        return;
      }
      const s = problem.scene, t = currentTime();
      if(s.fullPlot){
        plot(s,{x:10,y:12,w:width-20,h:height-24},t);
        readouts=getReadouts(s,t);
        drawMindsEyeVeil(s);
        return;
      }
      const sideBySide = width >= 600;
      let art, chart;
      if (sideBySide) {
        const split = Math.min(264, Math.max(205, width * .33));
        art = { x: 0, y: 12, w: split, h: height - 24 };
        chart = { x: split + 1, y: 12, w: width - split - 14, h: height - 24 };
        line(split, 32, split, height - 32, COLORS.grid + 'b0');
      } else {
        const split = Math.max(170, Math.min(190, height * .37));
        art = { x: 0, y: 5, w: width, h: split };
        chart = { x: 2, y: split + 9, w: width - 8, h: height - split - 14 };
        line(23, split + 4, width - 23, split + 4, COLORS.grid + 'b0');
      }
      physical(s, art, t);
      plot(s, chart, t);
      readouts = getReadouts(s, t);
      drawMindsEyeVeil(s);
    }
    function notify(now = performance.now(), force = false) {
      if (typeof onFrame !== 'function' || (!force && now - lastNotify < 100)) return;
      lastNotify = now;
      onFrame({
        progress,
        time: currentTime(),
        graphX: currentGraphX(),
        playing,
        readouts: readouts.map(v => ({ ...v })),
        instrument: { ...instrument },
        instrumentReadout: instrumentReadout ? { ...instrumentReadout } : null,
        sketchCount: sketchPoints.length,
        sketchRevealed,
        hasCustomMatrix: !!customMatrix,
        hasVeil: Boolean(veil && veil.active),
        ...parameterReadout()
      });
    }
    function loop(now) {
      if (destroyed) return;
      const elapsed = previous ? Math.min(100, now - previous) : 0;
      previous = now;
      if (playing && problem) {
        progress = clamp(progress + elapsed * speed / 10000, 0, 1);
        if (progress >= 1) playing = false;
        dirty = true;
      }
      if (dirty) { draw(); dirty = false; notify(now, !playing); }
      frame = requestAnimationFrame(loop);
    }
    function resize() {
      if (destroyed) return;
      const box = canvas.getBoundingClientRect();
      width = Math.max(280, box.width || canvas.parentElement?.clientWidth || 700);
      height = Math.max(350, box.height || 500);
      const dpr = Math.min(2, Math.max(1, root.devicePixelRatio || 1));
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dirty = true;
    }
    function canvasCoords(clientX, clientY) {
      const box = canvas.getBoundingClientRect();
      if (!(box.width > 0 && box.height > 0)) return null;
      return {
        x: (clientX - box.left) * (width / box.width),
        y: (clientY - box.top) * (height / box.height)
      };
    }
    function handleDirectDrag(clientX, clientY, isStart) {
      if (!lastPlotBox || !problem || (veil && veil.active)) return false;
      const pt = canvasCoords(clientX, clientY);
      if (!pt) return false;
      const inPlot = pt.x >= lastPlotBox.x - 10 && pt.x <= lastPlotBox.x + lastPlotBox.w + 10
        && pt.y >= lastPlotBox.y - 12 && pt.y <= lastPlotBox.y + lastPlotBox.h + 18;

      if (isStart) {
        if (synthesisOverlay && synthesisOverlay.kind === 'force-equilibrium' && lastForceGeo) {
          const df1 = Math.hypot(pt.x - lastForceGeo.f1Tip[0], pt.y - lastForceGeo.f1Tip[1]);
          const df2 = Math.hypot(pt.x - lastForceGeo.f2Tip[0], pt.y - lastForceGeo.f2Tip[1]);
          if (df1 <= 34 || df2 <= 34) {
            dragMode = df1 <= df2 ? 'force-f1' : 'force-f2';
          }
        }
        if (!dragMode && instrument.mode === 'space3d' && inPlot) {
          dragMode = 'space3d';
          dragStartPt = { ...pt };
          dragStartView = { ...space3dView };
        }
        if (!dragMode && instrument.mode === 'argand' && lastArgandGeo && inPlot) {
          dragMode = 'argand-z';
        }
        if (!dragMode && instrument.mode === 'matrix' && lastMatrixGeo) {
          const d1 = Math.hypot(pt.x - lastMatrixGeo.e1[0], pt.y - lastMatrixGeo.e1[1]);
          const d2 = Math.hypot(pt.x - lastMatrixGeo.e2[0], pt.y - lastMatrixGeo.e2[1]);
          if (d1 <= 32 || d2 <= 32) {
            dragMode = d1 <= d2 ? 'matrix-e1' : 'matrix-e2';
            if (!customMatrix) customMatrix = [[lastMatrixGeo.m00, lastMatrixGeo.m01], [lastMatrixGeo.m10, lastMatrixGeo.m11]];
          }
        }
        if (!dragMode && instrument.mode === 'sketch-deriv' && inPlot) {
          dragMode = 'sketch';
          sketchPoints = [];
          sketchRevealed = false;
          sketchResult = null;
        }
        if (!dragMode && instrument.mode === 'secant' && lastSecantGeo) {
          if (Math.hypot(pt.x - lastSecantGeo.x1Px, pt.y - lastSecantGeo.y1Px) <= 28) {
            dragMode = 'secant-x1';
          }
        }
        if (!dragMode && instrument.mode === 'threshold' && inPlot) {
          dragMode = 'threshold';
        }
        if (!dragMode && inPlot) {
          dragMode = 'scrub';
        }
        if (!dragMode) return false;
      }

      if ((dragMode === 'force-f1' || dragMode === 'force-f2') && lastForceGeo && synthesisOverlay?.onForceDrag) {
        const dx = (pt.x - lastForceGeo.cx) / Math.max(4, lastForceGeo.scale);
        const dy = (lastForceGeo.cy - pt.y) / Math.max(4, lastForceGeo.scale);
        const mag = clamp(Math.round(Math.hypot(dx, dy) * 2) / 2, 2, 20);
        const degRaw = dragMode === 'force-f1'
          ? Math.atan2(Math.max(0.2, dy), Math.max(0.2, -dx)) * 180 / Math.PI
          : Math.atan2(Math.max(0.2, dy), Math.max(0.2, dx)) * 180 / Math.PI;
        const deg = clamp(Math.round(degRaw / 5) * 5, 15, 75);
        synthesisOverlay.onForceDrag(dragMode === 'force-f1' ? 'f1' : 'f2', mag, deg);
        return true;
      }
      if (dragMode === 'space3d' && dragStartPt && dragStartView) {
        space3dView = {
          yaw: dragStartView.yaw + (pt.x - dragStartPt.x) * 0.011,
          pitch: clamp(dragStartView.pitch + (pt.y - dragStartPt.y) * 0.011, -1.15, 1.15)
        };
        playing = false; dirty = true; draw(); notify(performance.now(), true);
        return true;
      }
      if (dragMode === 'argand-z' && lastArgandGeo) {
        const sc = lastArgandGeo.scale || 1;
        const re = clamp((pt.x - lastArgandGeo.cx) / Math.max(10, lastArgandGeo.unit), -2.8 * sc, 2.8 * sc);
        const im = clamp((lastArgandGeo.cy - pt.y) / Math.max(10, lastArgandGeo.unit), -2.5 * sc, 2.5 * sc);
        const snap = v => Math.abs(v - Math.round(v * 5) / 5) < 0.05 ? Math.round(v * 5) / 5 : Number(v.toFixed(2));
        argandZ = { re: snap(re), im: snap(im) };
        playing = false; dirty = true; draw(); notify(performance.now(), true);
        return true;
      }
      if (dragMode === 'matrix-e1' || dragMode === 'matrix-e2') {
        if (!lastMatrixGeo) return false;
        const u = clamp((pt.x - lastMatrixGeo.cx) / Math.max(10, lastMatrixGeo.unit), -2.2, 2.2);
        const v = clamp((lastMatrixGeo.cy - pt.y) / Math.max(10, lastMatrixGeo.unit), -2.2, 2.2);
        const snap = val => Math.abs(val - Math.round(val * 4) / 4) < 0.06 ? Math.round(val * 4) / 4 : Number(val.toFixed(2));
        if (!customMatrix) customMatrix = [[lastMatrixGeo.m00, lastMatrixGeo.m01], [lastMatrixGeo.m10, lastMatrixGeo.m11]];
        if (dragMode === 'matrix-e1') { customMatrix[0][0] = snap(u); customMatrix[1][0] = snap(v); }
        else { customMatrix[0][1] = snap(u); customMatrix[1][1] = snap(v); }
        playing = false; dirty = true; draw(); notify(performance.now(), true);
        return true;
      }
      if (dragMode === 'sketch') {
        const u = clamp((pt.x - lastPlotBox.x) / Math.max(1, lastPlotBox.w), 0, 1);
        const midY = lastPlotBox.y + lastPlotBox.h * 0.5;
        const v = clamp((midY - pt.y) / Math.max(1, lastPlotBox.h * 0.42), -1, 1);
        const prev = sketchPoints[sketchPoints.length - 1];
        if (!prev || Math.hypot(u - prev.u, v - prev.v) > 0.012) {
          sketchPoints.push({ u, v });
          if (sketchPoints.length > 260) sketchPoints.shift();
        }
        playing = false; dirty = true; draw(); notify(performance.now(), true);
        return true;
      }
      if (dragMode === 'secant-x1' && lastSecantGeo) {
        const u = clamp((pt.x - lastPlotBox.x) / Math.max(1, lastPlotBox.w), 0, 1);
        const targetX = lastSecantGeo.xMin + u * lastSecantGeo.xSpan;
        const dxFrac = Math.abs(targetX - lastSecantGeo.x0) / Math.max(1e-6, lastSecantGeo.xSpan);
        const nextParam = clamp(Math.pow(Math.max(0, (dxFrac - 0.015) / 0.34), 1 / 1.4), 0, 1);
        instrument = { ...instrument, param: nextParam };
        playing = false; dirty = true; draw(); notify(performance.now(), true);
        return true;
      }
      if (dragMode === 'threshold') {
        const u = clamp((pt.x - lastPlotBox.x) / Math.max(1, lastPlotBox.w), 0, 1);
        instrument = { ...instrument, param: u };
        playing = false; dirty = true; draw(); notify(performance.now(), true);
        return true;
      }
      if (dragMode === 'scrub') {
        const next = clamp((pt.x - lastPlotBox.x) / Math.max(1, lastPlotBox.w), 0, 1);
        playing = false; progress = next; previous = 0; dirty = true; draw(); notify(performance.now(), true);
        return true;
      }
      return false;
    }
    function updateHoverCursor(clientX, clientY) {
      if (!canvas.style) return;
      if (scrubbing) { canvas.style.cursor = dragMode === 'sketch' ? 'crosshair' : 'grabbing'; return; }
      const pt = canvasCoords(clientX, clientY);
      if (!pt || !lastPlotBox) { canvas.style.cursor = ''; return; }
      const inPlot = pt.x >= lastPlotBox.x - 10 && pt.x <= lastPlotBox.x + lastPlotBox.w + 10 && pt.y >= lastPlotBox.y - 10 && pt.y <= lastPlotBox.y + lastPlotBox.h + 10;
      if (synthesisOverlay && synthesisOverlay.kind === 'force-equilibrium' && lastForceGeo) {
        if (Math.hypot(pt.x - lastForceGeo.f1Tip[0], pt.y - lastForceGeo.f1Tip[1]) <= 34 || Math.hypot(pt.x - lastForceGeo.f2Tip[0], pt.y - lastForceGeo.f2Tip[1]) <= 34) {
          canvas.style.cursor = 'grab'; return;
        }
      }
      if (instrument.mode === 'space3d' && inPlot) { canvas.style.cursor = 'grab'; return; }
      if (instrument.mode === 'argand' && inPlot) { canvas.style.cursor = 'grab'; return; }
      if (instrument.mode === 'matrix' && lastMatrixGeo) {
        const d1 = Math.hypot(pt.x - lastMatrixGeo.e1[0], pt.y - lastMatrixGeo.e1[1]);
        const d2 = Math.hypot(pt.x - lastMatrixGeo.e2[0], pt.y - lastMatrixGeo.e2[1]);
        if (d1 <= 32 || d2 <= 32) { canvas.style.cursor = 'grab'; return; }
      }
      if (instrument.mode === 'sketch-deriv' && inPlot) { canvas.style.cursor = 'crosshair'; return; }
      if (instrument.mode === 'secant' && lastSecantGeo && Math.hypot(pt.x - lastSecantGeo.x1Px, pt.y - lastSecantGeo.y1Px) <= 28) { canvas.style.cursor = 'grab'; return; }
      if (instrument.mode === 'threshold' && inPlot) { canvas.style.cursor = 'ew-resize'; return; }
      canvas.style.cursor = inPlot ? 'ew-resize' : '';
    }
    function onKeyDown(e) {
      if (veil && veil.active) return;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (instrument.mode === 'space3d') {
        e.preventDefault();
        space3dView = { yaw: space3dView.yaw + dx * 0.14, pitch: clamp(space3dView.pitch - dy * 0.12, -1.15, 1.15) };
        dirty = true; draw(); notify(performance.now(), true);
      } else if (instrument.mode === 'argand') {
        e.preventDefault();
        const sc = argandScale || 1;
        argandZ = { re: clamp(Number((argandZ.re + dx * 0.2 * sc).toFixed(2)), -2.8 * sc, 2.8 * sc), im: clamp(Number((argandZ.im + dy * 0.2 * sc).toFixed(2)), -2.5 * sc, 2.5 * sc) };
        dirty = true; draw(); notify(performance.now(), true);
      } else if (instrument.mode === 'matrix' && lastMatrixGeo) {
        e.preventDefault();
        if (!customMatrix) customMatrix = [[lastMatrixGeo.m00, lastMatrixGeo.m01], [lastMatrixGeo.m10, lastMatrixGeo.m11]];
        customMatrix[0][0] = clamp(Number((customMatrix[0][0] + dx * 0.2).toFixed(2)), -2.2, 2.2);
        customMatrix[1][0] = clamp(Number((customMatrix[1][0] + dy * 0.2).toFixed(2)), -2.2, 2.2);
        dirty = true; draw(); notify(performance.now(), true);
      } else if (dx !== 0) {
        e.preventDefault();
        playing = false; progress = clamp(progress + dx * 0.04, 0, 1); previous = 0;
        dirty = true; draw(); notify(performance.now(), true);
      }
    }
    function onPointerDown(e) {
      if (e.button && e.button !== 0) return;
      dragMode = null;
      if (handleDirectDrag(e.clientX, e.clientY, true)) {
        scrubbing = true;
        if (canvas.style) canvas.style.cursor = dragMode === 'sketch' ? 'crosshair' : 'grabbing';
        canvas.setPointerCapture?.(e.pointerId);
      }
    }
    function onPointerMove(e) {
      if (scrubbing) handleDirectDrag(e.clientX, e.clientY, false);
      else updateHoverCursor(e.clientX, e.clientY);
    }
    function onPointerUp(e) {
      if (!scrubbing) return;
      scrubbing = false;
      dragMode = null;
      dragStartPt = null;
      dragStartView = null;
      if (canvas.style) canvas.style.cursor = '';
      canvas.releasePointerCapture?.(e.pointerId);
    }
    if (typeof canvas.addEventListener === 'function') {
      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      canvas.addEventListener('keydown', onKeyDown);
    }
    function visibility() {
      if (document.hidden && playing) { playing = false; previous = 0; dirty = true; notify(performance.now(), true); }
    }
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas);
    } else root.addEventListener?.('resize', resize);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visibility);
    resize(); frame = requestAnimationFrame(loop);
    return {
      setProblem(next) {
        problem = next; comparison = null; stepFocus = null; synthesisOverlay = null; veil = null;
        space3dScenario = parseScenarioVectors3D(next);
        argandScenario = parseScenarioComplex(next);
        argandScale = argandScenario ? argandScenario.scale : 1;
        argandZ = argandScenario ? { re: argandScenario.re, im: argandScenario.im } : { re: 1.4, im: 1.1 };
        instrument = { mode: 'none', param: 0.5 }; instrumentReadout = null; customMatrix = null; sketchPoints = []; sketchRevealed = false; sketchResult = null; progress = 0; playing = false; reveal = false; previous = 0; dirty = true; draw(); notify(performance.now(), true);
      },
      setComparison(next) { comparison = next || null; dirty = true; draw(); notify(performance.now(), true); },
      setStepFocus(cue) { stepFocus = cue || null; dirty = true; draw(); notify(performance.now(), true); },
      setSynthesisOverlay(overlay) { synthesisOverlay = overlay || null; dirty = true; draw(); notify(performance.now(), true); },
      setVeil(next) { veil = next && next.active ? { ...next, active: true } : null; dirty = true; draw(); notify(performance.now(), true); },
      setSpace3dView(yaw, pitch) {
        if (Number.isFinite(yaw)) space3dView.yaw = yaw;
        if (Number.isFinite(pitch)) space3dView.pitch = clamp(pitch, -1.15, 1.15);
        dirty = true; draw(); notify(performance.now(), true);
      },
      setArgandZ(re, im) {
        if (Number.isFinite(re) && Number.isFinite(im)) {
          const sc = argandScale || 1;
          argandZ = { re: clamp(re, -2.8 * sc, 2.8 * sc), im: clamp(im, -2.5 * sc, 2.5 * sc) };
          dirty = true; draw(); notify(performance.now(), true);
        }
      },
      setInstrument(next) {
        if (!next || next === 'none' || next.mode === 'none') {
          instrument = { mode: 'none', param: 0.5 };
          customMatrix = null;
        } else if (typeof next === 'string') {
          const mode = INSTRUMENT_META[next] ? next : 'none';
          if (mode !== instrument.mode) { customMatrix = null; sketchRevealed = false; sketchResult = null; }
          instrument = { mode, param: instrument.mode === mode ? instrument.param : 0.5 };
        } else {
          const mode = INSTRUMENT_META[next.mode] ? next.mode : 'none';
          if (mode !== instrument.mode) { customMatrix = null; sketchRevealed = false; sketchResult = null; }
          else if (mode === 'matrix' && next.param !== undefined) { customMatrix = null; }
          const param = next.param !== undefined ? clamp(finite(Number(next.param), 0.5), 0, 1) : (mode === instrument.mode ? instrument.param : 0.5);
          instrument = { mode, param };
        }
        dirty = true; draw(); notify(performance.now(), true);
      },
      getSketchPoints() { return sketchPoints.map(p => ({ ...p })); },
      setSketchPoints(pts) {
        sketchPoints = Array.isArray(pts) ? pts.filter(p => p && Number.isFinite(p.u) && Number.isFinite(p.v)).map(p => ({ u: clamp(p.u, 0, 1), v: clamp(p.v, -1, 1) })) : [];
        sketchRevealed = false; sketchResult = null;
        dirty = true; draw(); notify(performance.now(), true);
      },
      clearSketch() { sketchPoints = []; sketchRevealed = false; sketchResult = null; dirty = true; draw(); notify(performance.now(), true); },
      revealSketch(result) { sketchRevealed = true; sketchResult = result || null; dirty = true; draw(); notify(performance.now(), true); },
      setMatrixBasis(e1, e2) {
        if (Array.isArray(e1) && Array.isArray(e2) && e1.length >= 2 && e2.length >= 2) {
          customMatrix = [[clamp(finite(e1[0], 1), -2.2, 2.2), clamp(finite(e2[0], 0), -2.2, 2.2)], [clamp(finite(e1[1], 0), -2.2, 2.2), clamp(finite(e2[1], 1), -2.2, 2.2)]];
          dirty = true; draw(); notify(performance.now(), true);
        }
      },
      resetMatrixBasis() { customMatrix = null; dirty = true; draw(); notify(performance.now(), true); },
      seek(value) { progress = clamp(finite(Number(value)), 0, 1); previous = 0; dirty = true; draw(); notify(performance.now(), true); },
      setPlaying(value) { if (!problem) return; playing = !!value; if (playing && progress >= 1) progress = 0; previous = 0; dirty = true; notify(performance.now(), true); },
      setSpeed(value) { speed = clamp(finite(Number(value), 1), .1, 4); },
      setReveal(value) { reveal = !!value; dirty = true; draw(); notify(performance.now(), true); },
      getState() { return { progress, time: currentTime(), graphX: currentGraphX(), playing, speed, reveal, hasComparison: !!comparison, hasStepFocus: !!stepFocus, hasSynthesis: !!synthesisOverlay, hasVeil: Boolean(veil && veil.active), space3dView: { ...space3dView }, space3dBound: Boolean(space3dScenario && space3dScenario.bound), argandZ: { ...argandZ }, argandBound: Boolean(argandScenario && argandScenario.bound), instrument: { ...instrument }, instrumentReadout: instrumentReadout ? { ...instrumentReadout } : null, sketchCount: sketchPoints.length, sketchRevealed, hasCustomMatrix: !!customMatrix, readouts: readouts.map(v => ({ ...v })), ...parameterReadout() }; },
      destroy() {
        destroyed = true; cancelAnimationFrame(frame); resizeObserver?.disconnect(); root.removeEventListener?.('resize', resize);
        if (typeof canvas.removeEventListener === 'function') {
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          canvas.removeEventListener('keydown', onKeyDown);
        }
        if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility);
      }
    };
  }
  return { create, format, niceTicks, availableInstruments, INSTRUMENT_META };
});

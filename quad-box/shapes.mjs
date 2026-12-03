// Exact SVG Shape, Gradient, Voronoi, and Generative Art renderer for Quad Box.
// Loads the local sprites/shapes.html SVG library and caches rendered SVG Blob URLs.

import { COLORS_DARK, COLORS_LIGHT, createLehmerRng } from './engine.mjs';

const STROKE_DARK = '#121212';
const STROKE_LIGHT = '#030303';
const GRADIENT_RANGE = 1e8;
const VORONOI_RANGE = 1e8;
const GENERATIVE_RANGE = 1e8;

class ShapeLibrary {
  constructor() {
    this.shapes = new Map();
    this.loaded = false;
    this.loadPromise = null;
    this.defaultSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.defaultSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    this.defaultSvg.setAttribute('viewBox', '0 0 400 400');
    this.defaultSvg.innerHTML = '<rect x="0" y="0" width="400" height="400"></rect>';
  }

  async load() {
    if (this.loaded) return;
    if (this.loadPromise) return this.loadPromise;
    this.loadPromise = (async () => {
      try {
        const res = await fetch('./sprites/shapes.html');
        if (!res.ok) return;
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        doc.querySelectorAll('svg').forEach((svg) => {
          const id = svg.getAttribute('id');
          if (id) this.shapes.set(id, svg);
        });
        this.loaded = true;
      } catch {
        // Fallback default square if offline fetch fails
      }
    })();
    return this.loadPromise;
  }

  getShapeSvg(id) {
    const found = this.shapes.get(id);
    return found ? found.cloneNode(true) : this.defaultSvg.cloneNode(true);
  }
}

class SvgBlobCache {
  constructor(maxSize = 256) {
    this.maxSize = maxSize;
    this.cache = new Map();
  }

  has(key) {
    return this.cache.has(key);
  }

  get(key) {
    const url = this.cache.get(key);
    if (url) {
      this.cache.delete(key);
      this.cache.set(key, url);
    }
    return url;
  }

  store(key, svgMarkup) {
    if (this.cache.has(key)) {
      this.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      const oldest = this.cache.keys().next().value;
      this.delete(oldest);
    }
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    this.cache.set(key, url);
    return url;
  }

  delete(key) {
    const url = this.cache.get(key);
    if (url) {
      URL.revokeObjectURL(url);
      this.cache.delete(key);
    }
  }

  clear() {
    for (const url of this.cache.values()) URL.revokeObjectURL(url);
    this.cache.clear();
  }
}

export const shapeLibrary = new ShapeLibrary();
const svgCache = new SvgBlobCache(256);

function strokeForTheme(theme) {
  return theme === 'dark' ? STROKE_DARK : STROKE_LIGHT;
}

function buildShapeSvgElement(shapeId, fill, stroke) {
  const svg = shapeLibrary.getShapeSvg(shapeId);
  if (fill) svg.setAttribute('fill', fill);
  if (stroke) {
    svg.setAttribute('stroke', stroke);
    svg.setAttribute('stroke-width', '1%');
  }
  svg.setAttribute('width', '400');
  svg.setAttribute('height', '400');
  return svg;
}

function svgToSymbol(svgEl) {
  const sym = document.createElementNS('http://www.w3.org/2000/svg', 'symbol');
  for (const attr of Array.from(svgEl.attributes)) {
    sym.setAttribute(attr.name, attr.value);
  }
  while (svgEl.firstChild) {
    sym.appendChild(svgEl.firstChild);
  }
  return sym;
}

function wrapSvg(inner, width = 400, height = 400) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${inner}</svg>`;
}

function maskArtworkInShape(shapeId, innerSvg, theme) {
  if (shapeId === 'bg') return wrapSvg(innerSvg);
  const mask = document.createElementNS('http://www.w3.org/2000/svg', 'mask');
  mask.setAttribute('id', 'mask');

  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.appendChild(svgToSymbol(buildShapeSvgElement(shapeId, null, null)));

  const useMask = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  useMask.setAttribute('href', `#${shapeId}`);
  useMask.setAttribute('fill', '#FFF');
  mask.appendChild(useMask);
  defs.appendChild(mask);

  const useOutline = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  useOutline.setAttribute('href', `#${shapeId}`);

  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('mask', 'url(#mask)');
  g.insertAdjacentHTML('beforeend', innerSvg);

  const root = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  root.setAttribute('width', '400');
  root.setAttribute('height', '400');
  root.setAttribute('stroke', strokeForTheme(theme));
  root.setAttribute('stroke-width', '1%');
  root.setAttribute('stroke-linecap', 'round');
  root.appendChild(defs);
  root.appendChild(useOutline);
  root.appendChild(g);
  return root.outerHTML;
}

function makeHslColorPicker(rng, seed, range, theme, mode = 'gradient') {
  let count = 0;
  let hue0 = 0;
  let hue1 = 0;
  const randInt = (lo, hi) => {
    if (hi === undefined) { hi = lo; lo = 0; }
    return lo + Math.round(rng() * (hi - lo));
  };

  const sampleHsl = () => {
    const h = Math.floor(randInt(360));
    let s;
    let l;
    const roll = rng();
    if (theme === 'dark') {
      const low = roll < (mode === 'gradient' ? 0.1 : 0.18);
      const high = roll > 0.9;
      if (low) {
        s = randInt(3, 15);
        l = randInt(mode === 'gradient' ? 3 : 0, 30);
      } else if (high) {
        s = randInt(80, 90);
        l = randInt(60, 80);
      } else {
        s = randInt(mode === 'gradient' ? 65 : 55, 95);
        l = randInt(20, 85);
      }
    } else {
      const low = roll < (mode === 'gradient' ? 0.1 : 0.15);
      const high = roll > (mode === 'gradient' ? 0.9 : 0.8);
      if (low) {
        s = randInt(mode === 'voronoi' ? 0 : 5, mode === 'voronoi' ? 12 : 17);
        l = randInt(3, 21);
      } else if (high) {
        s = randInt(80, 90);
        l = randInt(mode === 'voronoi' ? 90 : 80, mode === 'voronoi' ? 100 : 90);
      } else {
        s = randInt(mode === 'gradient' ? 75 : 58, 95);
        l = randInt(mode === 'voronoi' ? 45 : 35, mode === 'voronoi' ? 80 : 70);
      }
    }
    return [h, Math.floor(s), Math.floor(l)];
  };

  return () => {
    let [h, s, l] = sampleHsl();
    if (h > 90 && h < 150 && (s < 50 || l < 40)) {
      [h, s, l] = sampleHsl();
    }
    if (count === 0) {
      hue0 = (360 * seed) / range;
      h = hue0;
    } else if (count === 1) {
      if (mode === 'gradient') {
        for (let k = 0; k < 10; k++) {
          const diff = Math.abs(h - hue0);
          if (diff > 50 && diff < 310) break;
          [h, s, l] = sampleHsl();
        }
        hue1 = h;
      } else {
        const diff = Math.abs(h - hue0);
        if (diff < 20 || diff > 340) {
          l = rng() < 0.5 ? randInt(0, 2) : randInt(98, 100);
        }
      }
    } else if (count === 2 && mode === 'gradient') {
      for (let k = 0; k < 10; k++) {
        const diff = Math.abs(h - hue1);
        if (diff > 50 && diff < 310) break;
        [h, s, l] = sampleHsl();
      }
    }
    count++;
    return `hsl(${Math.floor(h)}, ${Math.floor(s)}%, ${Math.floor(l)}%)`;
  };
}

function generateGradientDef(gradientId, theme) {
  const seed = parseInt(gradientId.replace('gradient_', ''), 10) || 1;
  const rng = createLehmerRng(seed);
  const nextColor = makeHslColorPicker(rng, seed, GRADIENT_RANGE, theme, 'gradient');

  const stops = rng() < 0.3
    ? `<stop offset="0%" stop-color="${nextColor()}"/><stop offset="33%" stop-color="${nextColor()}"/><stop offset="66%" stop-color="${nextColor()}"/><stop offset="100%" stop-color="${nextColor()}"/>`
    : `<stop offset="0%" stop-color="${nextColor()}"/><stop offset="50%" stop-color="${nextColor()}"/><stop offset="100%" stop-color="${nextColor()}"/>`;

  const candidates = [
    `<linearGradient id="${gradientId}" x1="0%" y1="0%" x2="0%" y2="100%">${stops}</linearGradient>`,
    `<linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="0%">${stops}</linearGradient>`,
    `<radialGradient id="${gradientId}" cx="50%" cy="50%" r="50%">${stops}</radialGradient>`,
    `<linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="100%">${stops}</linearGradient>`
  ];
  return candidates[Math.floor(rng() * candidates.length)];
}

// Exact half-plane polygon clipping for Voronoi cell computation in [0..400, 0..400]
function clipPolygonByBisector(poly, px, py, qx, qy) {
  const mx = (px + qx) * 0.5;
  const my = (py + qy) * 0.5;
  const nx = qx - px;
  const ny = qy - py;
  const inside = (pt) => (pt[0] - mx) * nx + (pt[1] - my) * ny <= 0;

  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const aIn = inside(a);
    const bIn = inside(b);
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const da = (a[0] - mx) * nx + (a[1] - my) * ny;
      const db = (b[0] - mx) * nx + (b[1] - my) * ny;
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    } else if (!aIn && bIn) {
      const da = (a[0] - mx) * nx + (a[1] - my) * ny;
      const db = (b[0] - mx) * nx + (b[1] - my) * ny;
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      out.push(b);
    }
  }
  return out;
}

function generateVoronoiInner(seedStr, cellCountStr, theme, margin = 0) {
  const seed = parseInt(seedStr, 10) || 1;
  const numCells = Math.max(3, parseInt(cellCountStr, 10) || 4);
  const rng = createLehmerRng(seed);
  const randRange = (lo, hi) => lo + rng() * (hi - lo);
  const nextColor = makeHslColorPicker(rng, seed, VORONOI_RANGE, theme, 'voronoi');

  const pts = [];
  const alignAxis = rng() < 0.2;
  const alignX = rng() < 0.25;
  for (let i = 0; i < numCells; i++) {
    let pt;
    let tries = 0;
    let tooClose = false;
    do {
      pt = [randRange(margin + 8, 400 - margin - 8), randRange(margin + 12, 400 - margin - 12)];
      if (alignAxis && pts.length > 0) {
        pt = alignX || rng() < 0.5 ? [pts[pts.length - 1][0], pt[1]] : [pt[0], pts[pts.length - 1][1]];
      }
      tooClose = pts.some(([x, y]) => Math.hypot(x - pt[0], y - pt[1]) < 30);
      tries++;
    } while (tooClose && tries < 100);
    pts.push(pt);
  }

  let paths = '';
  for (let i = 0; i < pts.length; i++) {
    let poly = [[0, 0], [400, 0], [400, 400], [0, 400]];
    const [px, py] = pts[i];
    for (let j = 0; j < pts.length; j++) {
      if (i === j) continue;
      poly = clipPolygonByBisector(poly, px, py, pts[j][0], pts[j][1]);
      if (poly.length === 0) break;
    }
    if (poly.length >= 3) {
      const d = `M${poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
      paths += `<path d="${d}" fill="${nextColor()}" stroke="#000A" stroke-width="1"></path>`;
    }
  }
  return paths;
}

function generateGenerativeInner(seedStr, theme, w = 400, h = 400) {
  const seed = parseInt(seedStr, 10) || 1;
  const rng = createLehmerRng(seed);
  const randInt = (lo, hi) => lo + Math.round(rng() * (hi - lo));
  const nextColor = makeHslColorPicker(rng, seed, GENERATIVE_RANGE, theme, 'generative');

  const bg0 = nextColor();
  const useGrad = rng() < 0.65;
  const gradId = `gen-bg-${seed}`;
  let defs = '';
  if (useGrad) {
    defs = `<defs><linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${bg0}"/><stop offset="100%" stop-color="${nextColor()}"/></linearGradient></defs>`;
  }

  const shapes = [];
  const styleBucket = Math.floor((seed / GENERATIVE_RANGE) * 8);

  const addCircleRings = () => {
    const cx = randInt(70, w - 70);
    const cy = randInt(70, h - 70);
    const rings = randInt(2, 5);
    const maxR = randInt(60, 170);
    for (let i = rings; i >= 1; i--) {
      const r = (maxR * i) / rings;
      shapes.push(`<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${nextColor()}" fill-opacity="${(0.65 + rng() * 0.35).toFixed(2)}" stroke="#111" stroke-width="1.5"/>`);
    }
  };

  const addPolygon = () => {
    const cx = randInt(70, w - 70);
    const cy = randInt(70, h - 70);
    const sides = randInt(3, 8);
    const radius = randInt(55, 160);
    const rot = rng() * Math.PI * 2;
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * Math.PI * 2) / sides;
      pts.push(`${(cx + Math.cos(a) * radius).toFixed(1)},${(cy + Math.sin(a) * radius).toFixed(1)}`);
    }
    shapes.push(`<polygon points="${pts.join(' ')}" fill="${nextColor()}" fill-opacity="${(0.75 + rng() * 0.25).toFixed(2)}" stroke="#111" stroke-width="1.5"/>`);
  };

  const addStripes = () => {
    const count = randInt(3, 6);
    const vertical = rng() < 0.5;
    const step = (vertical ? w : h) / count;
    const color = nextColor();
    for (let i = 0; i < count; i += 2) {
      if (vertical) {
        shapes.push(`<rect x="${(i * step).toFixed(1)}" y="0" width="${(step * 0.72).toFixed(1)}" height="${h}" fill="${color}" fill-opacity="0.72"/>`);
      } else {
        shapes.push(`<rect x="0" y="${(i * step).toFixed(1)}" width="${w}" height="${(step * 0.72).toFixed(1)}" fill="${color}" fill-opacity="0.72"/>`);
      }
    }
  };

  const addWaveCurve = () => {
    const y0 = randInt(80, h - 80);
    const amp = randInt(35, 110);
    const c1 = randInt(60, 180);
    const c2 = randInt(220, 340);
    shapes.push(`<path d="M0,${y0} C${c1},${y0 - amp} ${c2},${y0 + amp} ${w},${y0} L${w},${h} L0,${h} Z" fill="${nextColor()}" fill-opacity="0.82" stroke="#111" stroke-width="1.5"/>`);
  };

  const addGridDots = () => {
    const cols = randInt(3, 5);
    const stepX = w / (cols + 1);
    const stepY = h / (cols + 1);
    const r = Math.min(stepX, stepY) * 0.3;
    const color = nextColor();
    for (let gx = 1; gx <= cols; gx++) {
      for (let gy = 1; gy <= cols; gy++) {
        if (rng() < 0.7) {
          shapes.push(`<circle cx="${(gx * stepX).toFixed(1)}" cy="${(gy * stepY).toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" stroke="#111" stroke-width="1.2"/>`);
        }
      }
    }
  };

  const addStarburst = () => {
    const cx = randInt(90, w - 90);
    const cy = randInt(90, h - 90);
    const rays = randInt(5, 10);
    const rOut = randInt(90, 175);
    const rIn = rOut * (0.35 + rng() * 0.25);
    const pts = [];
    for (let i = 0; i < rays * 2; i++) {
      const a = (i * Math.PI) / rays;
      const r = i % 2 === 0 ? rOut : rIn;
      pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
    }
    shapes.push(`<polygon points="${pts.join(' ')}" fill="${nextColor()}" stroke="#111" stroke-width="1.5"/>`);
  };

  const recipes = [
    () => { addWaveCurve(); addCircleRings(); addPolygon(); },
    () => { addStripes(); addPolygon(); addPolygon(); },
    () => { addGridDots(); addStarburst(); },
    () => { addCircleRings(); addCircleRings(); },
    () => { addPolygon(); addWaveCurve(); addStarburst(); },
    () => { addStripes(); addCircleRings(); addGridDots(); },
    () => { addStarburst(); addPolygon(); addWaveCurve(); },
    () => { addPolygon(); addPolygon(); addCircleRings(); }
  ];
  recipes[styleBucket % recipes.length]();

  return `${defs}<rect width="100%" height="100%" fill="${useGrad ? `url(#${gradId})` : bg0}"/>${shapes.join('')}`;
}

function renderSvgById(svgId) {
  const parts = svgId.split('-');
  let kind = parts[0];
  let args = parts.slice(1);
  if (kind.includes('_')) {
    const sub = kind.split('_');
    kind = sub[0];
    args = sub.slice(1).concat(args);
  }

  switch (kind) {
    case 'basicShape': {
      const [shapeId, colorKey, theme] = args;
      const palette = theme === 'dark' ? COLORS_DARK : COLORS_LIGHT;
      const fill = palette[colorKey] || palette.inner;
      return buildShapeSvgElement(shapeId, fill, strokeForTheme(theme)).outerHTML;
    }
    case 'gradientShape': {
      const [shapeId, gradId, theme] = args;
      const el = buildShapeSvgElement(shapeId, `url(#${gradId})`, strokeForTheme(theme));
      el.insertAdjacentHTML('beforeend', `<defs>${generateGradientDef(gradId, theme)}</defs>`);
      return el.outerHTML;
    }
    case 'voronoiShape': {
      const [shapeId, vorId, theme] = args;
      const [seed, count] = vorId.replace('voronoi_', '').split('_');
      const inner = generateVoronoiInner(seed, count, theme, shapeId === 'bg' ? 0 : 100);
      return maskArtworkInShape(shapeId, inner, theme);
    }
    case 'generativeShape': {
      const [shapeId, genId, theme] = args;
      const seed = genId.replace('generative_', '');
      const inner = generateGenerativeInner(seed, theme, 400, 400);
      return maskArtworkInShape(shapeId, inner, theme);
    }
    case 'voronoi': {
      const [seed, count, theme] = args;
      return wrapSvg(generateVoronoiInner(seed, count, theme, 0));
    }
    case 'generative': {
      const [seed, theme] = args;
      return wrapSvg(generateGenerativeInner(seed, theme, 400, 400));
    }
    default:
      return '';
  }
}

export function getSvgUrl(svgId) {
  if (!svgId) return '';
  if (svgCache.has(svgId)) return svgCache.get(svgId);
  const markup = renderSvgById(svgId);
  if (!markup) return '';
  return svgCache.store(svgId, markup);
}

export function computeSvgId(shape, color, image, theme) {
  if (image) return `${image}-${theme}`;
  if (shape && !color) return `basicShape-${shape}-inner-${theme}`;
  if (shape) {
    if (color.startsWith('gradient')) return `gradientShape-${shape}-${color}-${theme}`;
    if (color.startsWith('generative')) return `generativeShape-${shape}-${color}-${theme}`;
    if (color.startsWith('voronoi')) return `voronoiShape-${shape}-${color}-${theme}`;
    return `basicShape-${shape}-${color}-${theme}`;
  }
  if (!shape && color) {
    if (color.startsWith('gradient')) return `gradientShape-bg-${color}-${theme}`;
    if (color.startsWith('generative')) return `generativeShape-bg-${color}-${theme}`;
    if (color.startsWith('voronoi')) return `voronoiShape-bg-${color}-${theme}`;
  }
  return '';
}

export function computeBoxColor(shape, color, image, theme) {
  if (shape || image) return '';
  if (color) {
    if (color.startsWith('gradient') || color.startsWith('generative') || color.startsWith('voronoi')) {
      return '';
    }
    return theme === 'dark' ? COLORS_DARK[color] : COLORS_LIGHT[color];
  }
  return theme === 'dark' ? '#FDFDFD' : '#313131';
}

export function computeShapeOuterColor(color, theme) {
  return theme === 'dark' ? (color ? '#FDFDFD' : '#EEEEEE') : '#FAFAFA';
}

export function preloadStimulus(stim, theme) {
  if (!stim) return;
  window.setTimeout(() => {
    const id = computeSvgId(stim.shape, stim.color, stim.image, theme);
    if (id) getSvgUrl(id);
  }, 0);
}

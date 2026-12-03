import { COLOR_PALETTES, SHAPE_SETS } from './engine.mjs';

const TEXTURE_SIZE = 256;
const canvasCache = new Map();

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawVoronoi(ctx, size, palette) {
  const rand = seededRand(palette.seed * 9973);
  const points = [];
  const count = 14;
  for (let i = 0; i < count; i++) {
    points.push({
      x: rand() * size,
      y: rand() * size,
      color: palette.colors[i % palette.colors.length]
    });
  }
  const step = 4;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      let bestDist = Infinity;
      let secondDist = Infinity;
      let bestColor = palette.colors[0];
      for (let i = 0; i < points.length; i++) {
        const dx = x - points[i].x;
        const dy = y - points[i].y;
        const d = dx * dx + dy * dy;
        if (d < bestDist) {
          secondDist = bestDist;
          bestDist = d;
          bestColor = points[i].color;
        } else if (d < secondDist) {
          secondDist = d;
        }
      }
      const edge = Math.sqrt(secondDist) - Math.sqrt(bestDist);
      ctx.fillStyle = edge < 4.5 ? 'rgba(15, 15, 18, 0.72)' : bestColor;
      ctx.fillRect(x, y, step, step);
    }
  }
}

function drawGenerativeArt(ctx, size, palette) {
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, size, size);
  const mid = size / 2;

  ctx.save();
  if (palette.id === 'a-rings') {
    for (let r = size * 0.65; r > 10; r -= 24) {
      ctx.beginPath();
      ctx.arc(mid, mid, r, 0, Math.PI * 2);
      ctx.strokeStyle = Math.round(r / 24) % 2 === 0 ? palette.fg : palette.hi;
      ctx.lineWidth = 10;
      ctx.stroke();
    }
  } else if (palette.id === 'a-chevron') {
    ctx.lineWidth = 14;
    for (let y = -32; y < size + 64; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(mid, y + 30);
      ctx.lineTo(size, y);
      ctx.strokeStyle = Math.round(y / 36) % 2 === 0 ? palette.fg : palette.hi;
      ctx.stroke();
    }
  } else if (palette.id === 'a-grid') {
    ctx.fillStyle = palette.fg;
    ctx.fillRect(0, 0, mid, mid);
    ctx.fillStyle = palette.hi;
    ctx.fillRect(mid, mid, mid, mid);
    ctx.fillStyle = palette.bg;
    ctx.beginPath();
    ctx.arc(mid, mid, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (palette.id === 'a-waves') {
    ctx.lineWidth = 11;
    for (let row = 0; row < 8; row++) {
      ctx.beginPath();
      const baseY = 18 + row * 32;
      for (let x = 0; x <= size; x += 8) {
        const y = baseY + Math.sin((x / size) * Math.PI * 4 + row) * 10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = row % 2 === 0 ? palette.fg : palette.hi;
      ctx.stroke();
    }
  } else if (palette.id === 'a-burst') {
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2;
      const a1 = ((i + 0.5) / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(mid, mid);
      ctx.arc(mid, mid, size * 0.75, a0, a1);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? palette.fg : palette.hi;
      ctx.fill();
    }
  } else if (palette.id === 'a-checker') {
    const step = size / 6;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? palette.fg : palette.hi;
        if ((r + c) % 3 === 0) ctx.fillStyle = palette.bg;
        ctx.fillRect(c * step, r * step, step, step);
      }
    }
  } else if (palette.id === 'a-prism') {
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(mid, 14 + i * 16);
      ctx.lineTo(size - 16 - i * 12, size - 16 - i * 12);
      ctx.lineTo(16 + i * 12, size - 16 - i * 12);
      ctx.closePath();
      ctx.strokeStyle = i % 2 === 0 ? palette.fg : palette.hi;
      ctx.lineWidth = 8;
      ctx.stroke();
    }
  } else {
    ctx.lineWidth = 10;
    for (let i = -size; i < size * 2; i += 34) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.strokeStyle = palette.fg;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + size, 0);
      ctx.lineTo(i, size);
      ctx.strokeStyle = palette.hi;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawRegularPolygon(ctx, cx, cy, r, sides, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawStar(ctx, cx, cy, outerR, innerR, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawTetrisBlocks(ctx, cells, cx, cy, cellSize) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [gx, gy] of cells) {
    if (gx < minX) minX = gx;
    if (gx > maxX) maxX = gx;
    if (gy < minY) minY = gy;
    if (gy > maxY) maxY = gy;
  }
  const w = (maxX - minX + 1) * cellSize;
  const h = (maxY - minY + 1) * cellSize;
  const ox = cx - w / 2;
  const oy = cy - h / 2;
  ctx.beginPath();
  for (const [gx, gy] of cells) {
    ctx.rect(ox + (gx - minX) * cellSize + 2, oy + (gy - minY) * cellSize + 2, cellSize - 4, cellSize - 4);
  }
}

function drawShapePath(ctx, shapeName, size) {
  const c = size / 2;
  const r = size * 0.34;

  switch (shapeName) {
    case 'cross': {
      const arm = size * 0.34;
      const thick = size * 0.115;
      ctx.beginPath();
      ctx.moveTo(c - thick, c - arm);
      ctx.lineTo(c + thick, c - arm);
      ctx.lineTo(c + thick, c - thick);
      ctx.lineTo(c + arm, c - thick);
      ctx.lineTo(c + arm, c + thick);
      ctx.lineTo(c + thick, c + thick);
      ctx.lineTo(c + thick, c + arm);
      ctx.lineTo(c - thick, c + arm);
      ctx.lineTo(c - thick, c + thick);
      ctx.lineTo(c - arm, c + thick);
      ctx.lineTo(c - arm, c - thick);
      ctx.lineTo(c - thick, c - thick);
      ctx.closePath();
      return 'fill';
    }
    case 'circle':
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      return 'fill';
    case 'ring':
      ctx.beginPath();
      ctx.arc(c, c, r * 0.88, 0, Math.PI * 2);
      return 'stroke';
    case 'triangle':
      drawRegularPolygon(ctx, c, c + size * 0.05, r * 1.12, 3, -Math.PI / 2);
      return 'fill';
    case 'square':
      ctx.beginPath();
      ctx.rect(c - r * 0.86, c - r * 0.86, r * 1.72, r * 1.72);
      return 'fill';
    case 'diamond':
      drawRegularPolygon(ctx, c, c, r * 1.08, 4, -Math.PI / 2);
      return 'fill';
    case 'star':
      drawStar(ctx, c, c + 4, r * 1.1, r * 0.46, 5);
      return 'fill';
    case 'pentagon':
      drawRegularPolygon(ctx, c, c + 4, r * 1.04, 5, -Math.PI / 2);
      return 'fill';

    // Tetris pieces
    case 'tet-i':
      drawTetrisBlocks(ctx, [[0, 0], [1, 0], [2, 0], [3, 0]], c, c, 44);
      return 'fill';
    case 'tet-o':
      drawTetrisBlocks(ctx, [[0, 0], [1, 0], [0, 1], [1, 1]], c, c, 58);
      return 'fill';
    case 'tet-t':
      drawTetrisBlocks(ctx, [[0, 0], [1, 0], [2, 0], [1, 1]], c, c, 52);
      return 'fill';
    case 'tet-s':
      drawTetrisBlocks(ctx, [[1, 0], [2, 0], [0, 1], [1, 1]], c, c, 52);
      return 'fill';
    case 'tet-z':
      drawTetrisBlocks(ctx, [[0, 0], [1, 0], [1, 1], [2, 1]], c, c, 52);
      return 'fill';
    case 'tet-j':
      drawTetrisBlocks(ctx, [[0, 0], [0, 1], [1, 1], [2, 1]], c, c, 52);
      return 'fill';
    case 'tet-l':
      drawTetrisBlocks(ctx, [[2, 0], [0, 1], [1, 1], [2, 1]], c, c, 52);
      return 'fill';
    case 'tet-plus':
      drawTetrisBlocks(ctx, [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], c, c, 48);
      return 'fill';

    // Icons A
    case 'moon':
      ctx.beginPath();
      ctx.arc(c, c, r, 0.35 * Math.PI, 1.85 * Math.PI, false);
      ctx.arc(c + r * 0.42, c - r * 0.16, r * 0.78, 1.72 * Math.PI, 0.48 * Math.PI, true);
      ctx.closePath();
      return 'fill';
    case 'sun':
      drawStar(ctx, c, c, r * 1.08, r * 0.66, 8);
      return 'fill';
    case 'bolt':
      ctx.beginPath();
      ctx.moveTo(c + 14, c - r * 1.08);
      ctx.lineTo(c - 44, c + 8);
      ctx.lineTo(c + 2, c + 8);
      ctx.lineTo(c - 16, c + r * 1.08);
      ctx.lineTo(c + 44, c - 12);
      ctx.lineTo(c - 4, c - 12);
      ctx.closePath();
      return 'fill';
    case 'anchor':
      ctx.beginPath();
      ctx.arc(c, c - r * 0.65, 18, 0, Math.PI * 2);
      ctx.moveTo(c, c - r * 0.44);
      ctx.lineTo(c, c + r * 0.85);
      ctx.moveTo(c - r * 0.55, c - r * 0.12);
      ctx.lineTo(c + r * 0.55, c - r * 0.12);
      ctx.moveTo(c - r * 0.78, c + r * 0.32);
      ctx.quadraticCurveTo(c, c + r * 1.15, c + r * 0.78, c + r * 0.32);
      return 'stroke';
    case 'crown':
      ctx.beginPath();
      ctx.moveTo(c - r * 0.92, c + r * 0.65);
      ctx.lineTo(c - r * 0.96, c - r * 0.52);
      ctx.lineTo(c - r * 0.36, c + r * 0.04);
      ctx.lineTo(c, c - r * 0.78);
      ctx.lineTo(c + r * 0.36, c + r * 0.04);
      ctx.lineTo(c + r * 0.96, c - r * 0.52);
      ctx.lineTo(c + r * 0.92, c + r * 0.65);
      ctx.closePath();
      return 'fill';
    case 'eye':
      ctx.beginPath();
      ctx.moveTo(c - r * 1.05, c);
      ctx.quadraticCurveTo(c, c - r * 0.92, c + r * 1.05, c);
      ctx.quadraticCurveTo(c, c + r * 0.92, c - r * 1.05, c);
      ctx.closePath();
      return 'eye';
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(c, c - r * 1.08);
      ctx.bezierCurveTo(c + r * 0.95, c - r * 0.2, c + r * 0.92, c + r * 0.88, c, c + r * 0.98);
      ctx.bezierCurveTo(c - r * 0.92, c + r * 0.88, c - r * 0.95, c - r * 0.2, c, c - r * 1.08);
      ctx.closePath();
      return 'fill';
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(c, c + r * 0.92);
      ctx.bezierCurveTo(c - r * 1.25, c + r * 0.2, c - r * 1.08, c - r * 0.98, c, c - r * 0.32);
      ctx.bezierCurveTo(c + r * 1.08, c - r * 0.98, c + r * 1.25, c + r * 0.2, c, c + r * 0.92);
      ctx.closePath();
      return 'fill';

    // Icons B
    case 'leaf':
      ctx.beginPath();
      ctx.moveTo(c - r * 0.86, c + r * 0.86);
      ctx.quadraticCurveTo(c - r * 0.88, c - r * 0.72, c + r * 0.86, c - r * 0.86);
      ctx.quadraticCurveTo(c + r * 0.72, c + r * 0.88, c - r * 0.86, c + r * 0.86);
      ctx.closePath();
      return 'fill';
    case 'key':
      ctx.beginPath();
      ctx.arc(c - r * 0.46, c, r * 0.42, 0, Math.PI * 2);
      ctx.moveTo(c - r * 0.04, c);
      ctx.lineTo(c + r * 0.96, c);
      ctx.moveTo(c + r * 0.56, c);
      ctx.lineTo(c + r * 0.56, c + r * 0.36);
      ctx.moveTo(c + r * 0.86, c);
      ctx.lineTo(c + r * 0.86, c + r * 0.36);
      return 'stroke';
    case 'gear':
      drawStar(ctx, c, c, r * 1.02, r * 0.76, 8);
      return 'gear';
    case 'bell':
      ctx.beginPath();
      ctx.moveTo(c - r * 0.78, c + r * 0.58);
      ctx.quadraticCurveTo(c - r * 0.62, c + r * 0.34, c - r * 0.56, c - r * 0.2);
      ctx.arc(c, c - r * 0.2, r * 0.56, Math.PI, 0, false);
      ctx.quadraticCurveTo(c + r * 0.62, c + r * 0.34, c + r * 0.78, c + r * 0.58);
      ctx.closePath();
      return 'bell';
    case 'hourglass':
      ctx.beginPath();
      ctx.moveTo(c - r * 0.76, c - r * 0.92);
      ctx.lineTo(c + r * 0.76, c - r * 0.92);
      ctx.lineTo(c + r * 0.14, c);
      ctx.lineTo(c + r * 0.76, c + r * 0.92);
      ctx.lineTo(c - r * 0.76, c + r * 0.92);
      ctx.lineTo(c - r * 0.14, c);
      ctx.closePath();
      return 'fill';
    case 'compass':
      drawStar(ctx, c, c, r * 1.12, r * 0.28, 4);
      return 'fill';
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(c, c - r * 0.98);
      ctx.lineTo(c + r * 0.84, c - r * 0.6);
      ctx.lineTo(c + r * 0.76, c + r * 0.12);
      ctx.quadraticCurveTo(c + r * 0.52, c + r * 0.78, c, c + r * 1.02);
      ctx.quadraticCurveTo(c - r * 0.52, c + r * 0.78, c - r * 0.76, c + r * 0.12);
      ctx.lineTo(c - r * 0.84, c - r * 0.6);
      ctx.closePath();
      return 'fill';
    case 'arrow':
    default:
      ctx.beginPath();
      ctx.moveTo(c, c - r * 1.0);
      ctx.lineTo(c + r * 0.86, c - r * 0.04);
      ctx.lineTo(c + r * 0.34, c - r * 0.04);
      ctx.lineTo(c + r * 0.34, c + r * 0.95);
      ctx.lineTo(c - r * 0.34, c + r * 0.95);
      ctx.lineTo(c - r * 0.34, c - r * 0.04);
      ctx.lineTo(c - r * 0.86, c - r * 0.04);
      ctx.closePath();
      return 'fill';
  }
}

export function createStimulusCanvas({
  colorStyle = 'Basic',
  colorIndex = 0,
  shapeStyle = 'Basic',
  shapeIndex = 0,
  colorActive = true,
  shapeActive = true,
  theme = 'dark'
}) {
  const key = `${colorStyle}|${colorIndex}|${shapeStyle}|${shapeIndex}|${colorActive ? 1 : 0}|${shapeActive ? 1 : 0}|${theme}`;
  if (canvasCache.has(key)) return canvasCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');
  const size = TEXTURE_SIZE;

  const paletteList = COLOR_PALETTES[colorStyle] || COLOR_PALETTES.Basic;
  const palette = paletteList[colorIndex % paletteList.length];
  const shapes = SHAPE_SETS[shapeStyle] || SHAPE_SETS.Basic;
  const shapeName = shapes[shapeIndex % shapes.length];

  // Background fill
  if (!colorActive) {
    ctx.fillStyle = theme === 'light' ? '#ecebe6' : '#f4f4f2';
    ctx.fillRect(0, 0, size, size);
  } else if (colorStyle === 'Basic') {
    if (shapeActive) {
      // Exact Quad Box look: crisp white cube face with bold colored shape on all 6 faces
      ctx.fillStyle = '#f8f8f6';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = palette.hex;
      ctx.fillRect(0, 0, size, size);
    }
  } else if (colorStyle === 'Gradient') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, palette.stops[0]);
    grad.addColorStop(1, palette.stops[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (colorStyle === 'Voronoi') {
    drawVoronoi(ctx, size, palette);
  } else {
    drawGenerativeArt(ctx, size, palette);
  }

  // Shape overlay
  if (shapeActive) {
    ctx.save();
    const isPatternBg = colorActive && colorStyle !== 'Basic';
    const fillStyle = !colorActive
      ? '#222428'
      : colorStyle === 'Basic'
        ? palette.hex
        : '#ffffff';

    const mode = drawShapePath(ctx, shapeName, size);

    if (isPatternBg) {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(12, 12, 16, 0.85)';
      ctx.lineWidth = mode === 'stroke' ? 34 : 18;
      ctx.stroke();
    }

    if (mode === 'stroke') {
      ctx.strokeStyle = fillStyle;
      ctx.lineWidth = 22;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (mode === 'eye') {
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.13, 0, Math.PI * 2);
      ctx.fillStyle = isPatternBg ? '#121218' : '#f8f8f6';
      ctx.fill();
    } else if (mode === 'gear') {
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.13, 0, Math.PI * 2);
      ctx.fillStyle = isPatternBg ? '#121218' : '#f8f8f6';
      ctx.fill();
    } else if (mode === 'bell') {
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(size / 2, size * 0.74, size * 0.085, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    ctx.restore();
  }

  // Subtle architectural edge framing so cube faces read cleanly against the wireframe
  ctx.strokeStyle = colorActive && colorStyle === 'Basic' && !shapeActive
    ? 'rgba(255,255,255,0.22)'
    : 'rgba(20,20,24,0.18)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, size - 6, size - 6);

  if (canvasCache.size > 128) {
    const firstKey = canvasCache.keys().next().value;
    canvasCache.delete(firstKey);
  }
  canvasCache.set(key, canvas);
  return canvas;
}

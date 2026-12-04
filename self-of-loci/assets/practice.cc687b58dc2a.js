/* Source: src/geometry.js */
/* Philosophy of Intelligence — original geometric engravings. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FormGeometry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STAGE_IDS = Object.freeze(['circle', 'half-circle', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'prism', 'cube', 'dodecahedron', 'icosahedron', 'geodesic', 'sphere']);
  const NAMES = { circle: 'Circle', 'half-circle': 'Half-circle', triangle: 'Triangle', square: 'Square', pentagon: 'Pentagon', hexagon: 'Hexagon', prism: 'Triangular prism', heptagon: 'Heptagon', octagon: 'Octagon', cube: 'Cube', dodecahedron: 'Dodecahedron', icosahedron: 'Icosahedron', geodesic: 'Geodesic sphere', sphere: 'Sphere' };
  const SIDES = { triangle: 3, square: 4, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8 };
  const INK = '#363227';
  const PROGRESS_INK = '#211e18';
  const PARCHMENT = '#eee7d5';
  const TAU = Math.PI * 2;
  const meshCache = Object.create(null);
  let nextId = 0;

  function escape(value) {
    return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  }

  function text(value, fallback, maxLength) {
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') return fallback;
    return String(value).slice(0, maxLength || 320);
  }

  function bounded(value, fallback, min, max) {
    const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
    return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
  }

  function safeColor(value) {
    const color = text(value, INK, 80).trim();
    return /^(?:#[\da-f]{3}|#[\da-f]{4}|#[\da-f]{6}|#[\da-f]{8}|[a-z]{1,24}|(?:rgb|rgba|hsl|hsla)\([\d\s.,%+\-/]+\))$/i.test(color) ? color : INK;
  }

  function stageName(id) {
    if (id === 'triangular-prism') return 'prism';
    if (id === 'semicircle') return 'half-circle';
    if (id === 'geodesic-sphere') return 'geodesic';
    return typeof id === 'string' && STAGE_IDS.includes(id) ? id : 'circle';
  }

  const add = (a, b) => a.map((value, i) => value + b[i]);
  const subtract = (a, b) => a.map((value, i) => value - b[i]);
  const multiply = (a, scale) => a.map(value => value * scale);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const magnitude = a => Math.hypot(...a);
  const normalise = a => multiply(a, 1 / (magnitude(a) || 1));
  const edgeKey = (a, b) => a < b ? a + ':' + b : b + ':' + a;
  const number = value => Number(value.toFixed(3));

  // Outward-facing vertex indices in the order used by makeMesh. The shapes
  // have fixed topology, so the browser need only project their vertices.
  const SOLID_FACES = {
    prism: [[1,0,2], [3,0,1,4], [2,0,3,5], [4,1,2,5], [5,3,4]],
    cube: [[2,0,1,3], [1,0,4,5], [4,0,2,6], [3,1,5,7], [6,2,3,7], [5,4,6,7]],
    dodecahedron: [
      [13,10,0,9,1], [14,8,0,10,2], [15,9,0,8,4], [3,13,1,11,17],
      [5,11,1,9,15], [3,12,2,10,13], [6,14,2,12,18], [18,12,3,17,7],
      [5,15,4,16,19], [6,16,4,8,14], [17,11,5,19,7], [19,16,6,18,7]
    ],
    icosahedron: [
      [2,0,1], [1,0,7], [6,0,2], [8,0,6], [7,0,8], [2,1,5], [5,1,3],
      [3,1,7], [4,2,5], [6,2,4], [5,3,9], [11,3,7], [9,3,11], [9,4,5],
      [6,4,10], [10,4,9], [8,6,10], [11,7,8], [11,8,10], [10,9,11]
    ]
  };

  function edgesFromFaces(faces) {
    const edges = new Map();
    faces.forEach(face => face.forEach((a, index) => {
      const b = face[(index + 1) % face.length];
      const key = edgeKey(a, b);
      if (!edges.has(key)) edges.set(key, a < b ? [a, b] : [b, a]);
    }));
    return Array.from(edges.values()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }

  function solid(vertices, faces) {
    return { kind: 'solid', vertices, edges: edgesFromFaces(faces), faces };
  }

  function makeMesh(id) {
    if (SIDES[id]) {
      const sides = SIDES[id];
      const angle = sides === 4 ? Math.PI / 4 : Math.PI / 2;
      const vertices = Array.from({ length: sides }, (_, index) => [Math.cos(angle + index * TAU / sides), Math.sin(angle + index * TAU / sides), 0]);
      return { kind: 'polygon', vertices, edges: vertices.map((_, i) => [i, (i + 1) % sides]), faces: [vertices.map((_, i) => i)] };
    }
    if (id === 'prism') {
      const vertices = [];
      [-0.62, 0.62].forEach(z => {
        for (let i = 0; i < 3; i++) vertices.push([Math.cos(Math.PI / 2 + i * TAU / 3), Math.sin(Math.PI / 2 + i * TAU / 3), z]);
      });
      return solid(vertices, SOLID_FACES[id]);
    }
    if (id === 'cube') {
      const vertices = [];
      [-1, 1].forEach(x => [-1, 1].forEach(y => [-1, 1].forEach(z => vertices.push([x, y, z]))));
      return solid(vertices, SOLID_FACES[id]);
    }
    if (id === 'dodecahedron' || id === 'icosahedron') {
      const phi = (1 + Math.sqrt(5)) / 2;
      const vertices = [];
      if (id === 'dodecahedron') {
        [-1, 1].forEach(x => [-1, 1].forEach(y => [-1, 1].forEach(z => vertices.push([x, y, z]))));
        [-1, 1].forEach(a => [-1, 1].forEach(b => {
          vertices.push([0, a / phi, b * phi], [a / phi, b * phi, 0], [a * phi, 0, b / phi]);
        }));
      } else {
        [-1, 1].forEach(a => [-1, 1].forEach(b => {
          vertices.push([0, a, b * phi], [a, b * phi, 0], [a * phi, 0, b]);
        }));
      }
      return solid(vertices, SOLID_FACES[id]);
    }
    if (id === 'geodesic') {
      const base = internalMesh('icosahedron');
      const vertices = base.vertices.map(normalise);
      const midpoints = new Map();
      const midpoint = (a, b) => {
        const key = edgeKey(a, b);
        if (!midpoints.has(key)) {
          midpoints.set(key, vertices.length);
          vertices.push(normalise(add(vertices[a], vertices[b])));
        }
        return midpoints.get(key);
      };
      const faces = [];
      base.faces.forEach(([a, b, c]) => {
        const ab = midpoint(a, b);
        const bc = midpoint(b, c);
        const ca = midpoint(c, a);
        faces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
      });
      return solid(vertices, faces);
    }
    return { kind: id === 'sphere' ? 'surface' : 'curve', vertices: [], edges: [], faces: [] };
  }

  function internalMesh(id) {
    if (!meshCache[id]) meshCache[id] = makeMesh(id);
    return meshCache[id];
  }

  /** A detached copy is useful for topology verification and future views. */
  function meshFor(stageId) {
    const mesh = internalMesh(stageName(stageId));
    return { kind: mesh.kind, vertices: mesh.vertices.map(vertex => vertex.slice()), edges: mesh.edges.map(edge => edge.slice()), faces: mesh.faces.map(face => face.slice()) };
  }

  function rotate(vertex, angles) {
    const [ax, ay, az] = angles;
    let [x, y, z] = vertex;
    [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
    [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
    return [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az), z];
  }

  function projection(mesh, id) {
    const angles = id === 'prism' ? [-0.3, 0.61, -0.08] : id === 'cube' ? [-0.43, 0.61, 0] : [0.28, 0.4, 0.13];
    const rotated = mesh.vertices.map(vertex => mesh.kind === 'polygon' ? vertex.slice() : rotate(vertex, angles));
    const xs = rotated.map(vertex => vertex[0]);
    const ys = rotated.map(vertex => vertex[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const scale = 172 / Math.max(maxX - minX, maxY - minY, 0.01);
    const centreX = (minX + maxX) / 2, centreY = (minY + maxY) / 2;
    const vertices = rotated.map(([x, y, z]) => [120 + (x - centreX) * scale, 120 - (y - centreY) * scale, z]);
    const frontEdges = new Set();
    const frontFaces = [];
    if (mesh.kind === 'solid') {
      mesh.faces.forEach(face => {
        const [a, b, c] = face.map(i => rotated[i]);
        const normal = cross(subtract(b, a), subtract(c, a));
        if (normal[2] <= 0.00001) return;
        frontFaces.push(face);
        face.forEach((index, i) => frontEdges.add(edgeKey(index, face[(i + 1) % face.length])));
      });
    } else mesh.edges.forEach(([a, b]) => frontEdges.add(edgeKey(a, b)));
    return { vertices, frontEdges, frontFaces };
  }

  function line(a, b, attributes) {
    return '<line x1="' + number(a[0]) + '" y1="' + number(a[1]) + '" x2="' + number(b[0]) + '" y2="' + number(b[1]) + '"' + (attributes ? ' ' + attributes : '') + '/>';
  }

  /* Ornament is deterministic and separate from the exact mathematical mesh. */
  function drawnArc(radius, start, end, seed) {
    const count = Math.max(12, Math.ceil((end - start) / TAU * 144));
    return Array.from({ length: count + 1 }, (_, index) => {
      const angle = start + (end - start) * index / count;
      const offset = 0.22 * Math.sin(angle * 7 + seed) + 0.14 * Math.sin(angle * 13 - seed * 0.7);
      return (index ? 'L' : 'M') + number(120 + (radius + offset) * Math.cos(angle)) + ' ' + number(120 + (radius + offset) * Math.sin(angle));
    }).join('');
  }

  function draftingOrbit(id, color) {
    const seed = Array.from(id).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) / 13;
    const circles = [96.8, 99.1, 108.8, 112.4].map((radius, index) => '<circle cx="120" cy="120" r="' + radius + '" stroke-width="' + (index === 2 ? '0.65' : '0.32') + '" opacity="' + (index === 2 ? '0.58' : '0.29') + '"/>').join('');
    const ticks = Array.from({ length: 60 }, (_, index) => {
      const angle = index * TAU / 60;
      const inner = index % 5 === 0 ? 109.5 : 112.4;
      const outer = index % 5 === 0 ? 117.2 : 114.4;
      return line([120 + Math.cos(angle) * inner, 120 + Math.sin(angle) * inner], [120 + Math.cos(angle) * outer, 120 + Math.sin(angle) * outer]);
    }).join('');
    const arcs = [[100.3, -2.8, -0.6], [107.2, 0.2, 2.1], [111.1, 2.8, 4.9], [98.1, 0.7, 2.6]].map(([radius, start, end], index) => '<path d="' + drawnArc(radius, start, end, seed + index) + '" opacity="' + (index % 2 ? '0.38' : '0.22') + '" stroke-width="0.38"/>').join('');
    const crosshairs = '<path d="M3 120H30 M210 120H237 M120 3V30 M120 210V237" opacity="0.33" stroke-width="0.42"/><path d="M17 120H223 M120 17V223" opacity="0.13" stroke-width="0.3" stroke-dasharray="17 3 1 3"/>';
    return '<g class="form-geometry-drafting" aria-hidden="true" fill="none" stroke="' + color + '" stroke-linecap="round">' + circles + arcs + '<g stroke-width="0.36" opacity="0.39">' + ticks + '</g>' + crosshairs + '</g>';
  }

  function etchedEdges(edges, vertices, frontEdges, color) {
    const paths = edges.map(([a, b], index) => {
      if (!frontEdges.has(edgeKey(a, b))) return '';
      const from = vertices[a], to = vertices[b];
      const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy) || 1;
      const nx = -dy / length, ny = dx / length;
      const offset = 0.45 + Math.sin(index * 2.13) * 0.2;
      const start = [from[0] + nx * offset - dx / length * 0.7, from[1] + ny * offset - dy / length * 0.7];
      const end = [to[0] + nx * offset + dx / length * 0.8, to[1] + ny * offset + dy / length * 0.8];
      return '<path d="M' + number(start[0]) + ' ' + number(start[1]) + 'Q' + number((start[0] + end[0]) / 2 + nx * 0.3) + ' ' + number((start[1] + end[1]) / 2 + ny * 0.3) + ' ' + number(end[0]) + ' ' + number(end[1]) + '"/>';
    }).join('');
    return '<g class="form-geometry-etch" aria-hidden="true" fill="none" stroke="' + color + '" stroke-width="0.36" opacity="0.37">' + paths + '</g>';
  }

  function faceHatching(vertices, faces, color, uid) {
    if (!faces.length) return '';
    const face = faces.reduce((best, candidate) => {
      const centre = candidate.reduce((sum, index) => sum + vertices[index][0], 0) / candidate.length;
      return centre > best.centre ? { centre, face: candidate } : best;
    }, { centre: -Infinity, face: faces[0] }).face;
    const points = face.map(index => vertices[index]);
    const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const slant = (maxY - minY) * 0.58;
    const strokes = [];
    for (let x = minX - slant; x <= maxX; x += 5.2) strokes.push(line([x, minY], [x + slant, maxY]));
    const clipId = uid + '-hatching';
    return '<defs><clipPath id="' + clipId + '"><polygon points="' + points.map(point => number(point[0]) + ',' + number(point[1])).join(' ') + '"/></clipPath></defs><g class="form-geometry-hatching" aria-hidden="true" clip-path="url(#' + clipId + ')" fill="none" stroke="' + color + '" stroke-width="0.35" opacity="0.18">' + strokes.join('') + '</g>';
  }

  function progressLines(edges, vertices, progress, frontEdges, width) {
    const sorted = edges.slice().sort((a, b) => {
      const aFront = frontEdges.has(edgeKey(a[0], a[1])) ? 1 : 0;
      const bFront = frontEdges.has(edgeKey(b[0], b[1])) ? 1 : 0;
      return bFront - aFront;
    });
    const coverage = progress * sorted.length;
    return sorted.map(([a, b], index) => {
      const fraction = Math.max(0, Math.min(1, coverage - index));
      if (!fraction) return '';
      const end = add(vertices[a], multiply(subtract(vertices[b], vertices[a]), fraction));
      return line(vertices[a], end, 'opacity="' + (frontEdges.has(edgeKey(a, b)) ? '0.95' : '0.4') + '"');
    }).join('').replace(/^(.+)$/, '<g class="form-geometry-progress" fill="none" stroke="' + PROGRESS_INK + '" stroke-width="' + width + '" stroke-linecap="round">$1</g>');
  }

  function drawMesh(id, mesh, color, progress, compact, detailed, uid) {
    const { vertices, frontEdges, frontFaces } = projection(mesh, id);
    const width = compact ? 5.5 : id === 'geodesic' ? 0.72 : 0.98;
    const hidden = [], visible = [];
    mesh.edges.forEach(([a, b]) => (frontEdges.has(edgeKey(a, b)) ? visible : hidden).push(line(vertices[a], vertices[b])));
    const fill = mesh.kind === 'polygon'
      ? '<polygon points="' + vertices.map(vertex => number(vertex[0]) + ',' + number(vertex[1])).join(' ') + '" fill="' + color + '" opacity="0.012"/>'
      : frontFaces.map((face, index) => '<polygon points="' + face.map(i => number(vertices[i][0]) + ',' + number(vertices[i][1])).join(' ') + '" fill="' + color + '" opacity="' + (index % 3 === 0 ? '0.03' : '0.012') + '"/>').join('');
    const vertexDots = compact || id === 'geodesic' ? '' : vertices.map((vertex, index) => {
      const isFront = mesh.edges.some(([a, b]) => (a === index || b === index) && frontEdges.has(edgeKey(a, b)));
      if (!isFront) return '';
      return (detailed ? '<path d="M' + number(vertex[0] - 3.1) + ' ' + number(vertex[1]) + 'h6.2M' + number(vertex[0]) + ' ' + number(vertex[1] - 3.1) + 'v6.2" fill="none" stroke="' + color + '" stroke-width="0.36" opacity="0.32"/>' : '')
        + '<circle cx="' + number(vertex[0]) + '" cy="' + number(vertex[1]) + '" r="1.35" fill="' + PARCHMENT + '" stroke="' + color + '" stroke-width="0.72"/>';
    }).join('');
    return fill + (detailed && mesh.kind === 'solid' && id !== 'geodesic' ? faceHatching(vertices, frontFaces, color, uid) : '')
      + (detailed ? etchedEdges(mesh.edges, vertices, frontEdges, color) : '')
      + '<g fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linejoin="round" stroke-linecap="round">'
      + '<g class="form-geometry-hidden" opacity="0.2" stroke-dasharray="' + (compact ? '9 12' : '2.5 5') + '">' + hidden.join('') + '</g>'
      + '<g class="form-geometry-visible" opacity="0.88">' + visible.join('') + '</g></g>'
      + progressLines(mesh.edges, vertices, progress, frontEdges, compact ? 6.7 : 1.45) + vertexDots;
  }

  function drawCurve(id, color, progress, compact, detailed) {
    const width = compact ? 5.8 : 1.02;
    const curve = id === 'circle' ? 'M120 34 A86 86 0 1 1 119.999 34 Z' : 'M34 155 A86 86 0 0 1 206 155 L34 155 Z';
    const length = id === 'circle' ? TAU * 86 : Math.PI * 86 + 172;
    const path = '<path d="' + curve + '"';
    const etching = !detailed ? '' : id === 'circle'
      ? '<g class="form-geometry-etch" aria-hidden="true" fill="none" stroke="' + color + '"><path d="' + drawnArc(84.7, 0, TAU, 2.7) + '" stroke-width="0.36" opacity="0.42"/><path d="' + drawnArc(87.1, 0, TAU, 5.1) + '" stroke-width="0.4" opacity="0.35"/><path d="M120 30v8M120 202v8M30 120h8M202 120h8" stroke-width="0.4" opacity="0.42"/></g>'
      : '<g class="form-geometry-etch" aria-hidden="true" fill="none" stroke="' + color + '" stroke-width="0.36" opacity="0.36">' + path + ' transform="translate(-0.65 0.4)"/>' + path + ' transform="translate(0.7 -0.35)"/></g>';
    return etching + path + ' fill="' + color + '" fill-opacity="0.012" stroke="' + color + '" stroke-width="' + width + '" stroke-linejoin="round"/>'
      + (progress > 0 ? path + ' class="form-geometry-progress" fill="none" stroke="' + PROGRESS_INK + '" stroke-width="' + (compact ? 6.8 : 1.5) + '" stroke-dasharray="' + number(progress * length) + ' ' + number(length + 1) + '" stroke-linecap="round"/>' : '');
  }

  function curvePaths(points) {
    const segments = { front: [], back: [] };
    let currentSide = null, current = '';
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const side = (a[2] + b[2]) / 2 >= 0 ? 'front' : 'back';
      if (side !== currentSide) {
        if (currentSide) segments[currentSide].push(current);
        currentSide = side;
        current = 'M' + number(120 + a[0] * 86) + ' ' + number(120 - a[1] * 86);
      }
      current += 'L' + number(120 + b[0] * 86) + ' ' + number(120 - b[1] * 86);
    }
    if (currentSide) segments[currentSide].push(current);
    return segments;
  }

  function drawSphere(color, progress, compact, detailed, uid) {
    const front = [], back = [];
    const angles = [-0.28, 0.38, -0.13];
    const addCurve = points => {
      const paths = curvePaths(points.map(point => rotate(point, angles)));
      front.push(...paths.front);
      back.push(...paths.back);
    };
    const samples = 96;
    const meridians = compact ? 3 : 6;
    for (let m = 0; m < meridians; m++) {
      const longitude = m * Math.PI / meridians;
      addCurve(Array.from({ length: samples + 1 }, (_, i) => {
        const angle = i * TAU / samples;
        return [Math.cos(angle) * Math.cos(longitude), Math.sin(angle), Math.cos(angle) * Math.sin(longitude)];
      }));
    }
    const parallels = compact ? [-Math.PI / 6, Math.PI / 6] : [-Math.PI / 3, -Math.PI / 6, 0, Math.PI / 6, Math.PI / 3];
    parallels.forEach(latitude => addCurve(Array.from({ length: samples + 1 }, (_, i) => {
      const angle = i * TAU / samples;
      return [Math.cos(latitude) * Math.cos(angle), Math.sin(latitude), Math.cos(latitude) * Math.sin(angle)];
    })));
    const paths = array => array.map(path => '<path d="' + path + '"/>').join('');
    const width = compact ? 4.8 : 0.64;
    const etching = detailed ? '<g class="form-geometry-etch" aria-hidden="true" fill="none" stroke="' + color + '" stroke-width="0.34" opacity="0.22"><path d="' + drawnArc(87.1, 0, TAU, 3.2) + '"/><path d="' + drawnArc(84.8, 0, TAU, 6.8) + '"/><g transform="translate(0.55 -0.3)">' + paths(front) + '</g></g>' : '';
    return '<defs><radialGradient id="' + uid + '-surface" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="' + PARCHMENT + '" stop-opacity="0"/><stop offset="1" stop-color="' + color + '" stop-opacity="0.075"/></radialGradient></defs>'
      + '<circle cx="120" cy="120" r="86" fill="url(#' + uid + '-surface)"/>'
      + etching + '<g fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round"><g opacity="0.15" stroke-dasharray="' + (compact ? '9 12' : '2 5') + '">' + paths(back) + '</g><g opacity="0.68">' + paths(front) + '</g></g>'
      + '<circle cx="120" cy="120" r="86" fill="none" stroke="' + color + '" stroke-width="' + (compact ? 5.7 : 1.02) + '"/>'
      + (progress > 0 ? '<g class="form-geometry-progress" fill="none" stroke="' + PROGRESS_INK + '" stroke-width="' + (compact ? 5.5 : 1.05) + '" opacity="0.85">' + front.map((path, i) => {
        const fraction = Math.max(0, Math.min(1, progress * front.length - i));
        if (!fraction) return '';
        const coordinates = path.match(/-?\d+(?:\.\d+)?/g).map(Number);
        let length = 0;
        for (let j = 2; j < coordinates.length; j += 2) length += Math.hypot(coordinates[j] - coordinates[j - 2], coordinates[j + 1] - coordinates[j - 1]);
        return '<path d="' + path + '" stroke-dasharray="' + number(fraction * length) + ' ' + number(length + 1) + '"/>';
      }).join('') + '</g>' : '');
  }

  /** Accessible, standalone SVG. No timers, network requests or event handlers. */
  function shapeSVG(stageId, options) {
    const config = options && typeof options === 'object' ? options : {};
    const id = stageName(stageId);
    const size = bounded(config.size, 240, 12, 1200);
    const progress = bounded(config.progress, 0, 0, 1);
    const color = escape(safeColor(config.color));
    const uid = 'form-geometry-' + (++nextId);
    const compact = size < 64;
    const detailed = size >= 120;
    const plate = size >= 320;
    const label = escape(text(config.label, NAMES[id], 320));
    const mesh = internalMesh(id);
    const description = mesh.kind === 'solid'
      ? NAMES[id] + ', with ' + mesh.vertices.length + ' vertices, ' + mesh.edges.length + ' edges and ' + mesh.faces.length + ' faces. Faint dashed lines show the rear edges.'
      : id === 'sphere' ? 'A smooth sphere, drawn with curved meridians and parallels.' : NAMES[id] + ', a geometric representation of this stage.';
    const body = mesh.kind === 'solid' || mesh.kind === 'polygon' ? drawMesh(id, mesh, color, progress, compact, detailed, uid) : id === 'sphere' ? drawSphere(color, progress, compact, detailed, uid) : drawCurve(id, color, progress, compact, detailed);
    return '<svg xmlns="http://www.w3.org/2000/svg" class="form-shape form-shape--' + id + (config.animated ? ' is-animated' : '') + '" data-stage="' + id + '" width="' + size + '" height="' + size + '" viewBox="0 0 240 240" role="img" aria-labelledby="' + uid + '-title" aria-describedby="' + uid + '-description" focusable="false">'
      + '<title id="' + uid + '-title">' + label + '</title><desc id="' + uid + '-description">' + escape(description) + '</desc>'
      + (config.animated ? '<style>@media (prefers-reduced-motion: reduce){#' + uid + '-motion{animation:none!important;transition:none!important}}</style>' : '')
      + (plate ? draftingOrbit(id, color) : '')
      + '<g id="' + uid + '-motion" class="form-geometry-motion"' + (plate ? ' transform="translate(120 120) scale(0.79) translate(-120 -120)"' : '') + '>' + body + '</g></svg>';
  }

  function miniIcon(stageId, size) {
    return shapeSVG(stageId, { size: size === undefined ? 24 : size });
  }

  function wrapLabel(label, limit) {
    const words = label.trim().split(/\s+/);
    const lines = [];
    let current = '';
    words.forEach(word => {
      if (current && (current + ' ' + word).length > limit) {
        lines.push(current);
        current = word;
      } else current += (current ? ' ' : '') + word;
    });
    if (current) lines.push(current);
    return lines.slice(0, 3).map((line, i) => line.length > limit + 4 ? line.slice(0, limit + 1) + '…' : i === 2 && lines.length > 3 ? line.slice(0, limit) + '…' : line);
  }

  function relationshipNodes(nodes, width, height, layoutMode) {
    const seen = new Set();
    const safe = (Array.isArray(nodes) ? nodes : []).slice(0, 24).filter(node => {
      if (!node || typeof node !== 'object') return false;
      const id = text(node.id, '', 160);
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    }).map(node => ({ id: text(node.id, '', 160), label: text(node.label, text(node.id, '', 160), 180), column: node.column === 'left' || node.column === 'right' ? node.column : null }));
    if (layoutMode === 'columns' && safe.length && safe.every(node => node.column)) {
      const groups = [safe.filter(node => node.column === 'left'), safe.filter(node => node.column === 'right')];
      const rowCount = Math.max(1, groups[0].length, groups[1].length);
      const boxWidth = Math.min(170, Math.max(42, (width - 76) / 2));
      const boxHeight = Math.min(62, Math.max(28, (height - 24) / rowCount - 12));
      return groups.flatMap((group, column) => group.map((node, index) => ({
        ...node,
        x: width * (column ? 0.75 : 0.25),
        y: 12 + (height - 24) * ((index + 0.5) / rowCount),
        width: boxWidth,
        height: boxHeight
      })));
    }
    const columns = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(safe.length * width / height / 1.8))));
    const rows = Math.ceil(safe.length / columns);
    const boxWidth = Math.min(118, Math.max(42, (width - 32) / Math.min(columns, safe.length || 1) - 20));
    const boxHeight = Math.min(54, Math.max(28, (height - 28) / Math.max(1, rows) - 14));
    return safe.map((node, index) => {
      let x, y;
      if (safe.length === 1) { x = width / 2; y = height / 2; }
      else if (safe.length === 2) { x = width * (index ? 0.75 : 0.25); y = height / 2; }
      else if (safe.length === 3) {
        x = [width / 2, width * 0.22, width * 0.78][index];
        y = [height * 0.25, height * 0.72, height * 0.72][index];
      } else {
        const row = Math.floor(index / columns);
        const count = Math.min(columns, safe.length - row * columns);
        x = width * ((index % columns + 0.5) / count);
        y = height * ((row + 0.5) / rows);
      }
      return { ...node, x, y, width: boxWidth, height: boxHeight };
    });
  }

  function borderPoint(node, towards, padding) {
    const dx = towards.x - node.x, dy = towards.y - node.y;
    const scale = Math.min((node.width / 2 + padding) / (Math.abs(dx) || 0.0001), (node.height / 2 + padding) / (Math.abs(dy) || 0.0001));
    return { x: node.x + dx * scale, y: node.y + dy * scale };
  }

  function relationSVG(nodes, edges, options) {
    const config = options && typeof options === 'object' ? options : {};
    const width = bounded(config.width, 500, 160, 1600);
    const height = bounded(config.height, 200, 120, 1200);
    const uid = 'form-relations-' + (++nextId);
    const layout = relationshipNodes(nodes, width, height, config.layout);
    const lookup = new Map(layout.map(node => [node.id, node]));
    const safeEdges = (Array.isArray(edges) ? edges : []).slice(0, 96).filter(edge => edge && typeof edge === 'object' && lookup.has(text(edge.from, '', 160)) && lookup.has(text(edge.to, '', 160)));
    const edgeMarkup = safeEdges.map((edge, index) => {
      const from = lookup.get(text(edge.from, '', 160)), to = lookup.get(text(edge.to, '', 160));
      const label = text(edge.label, '', 100);
      let path, labelX, labelY;
      if (from.id === to.id) {
        const left = from.x - from.width * 0.28, right = from.x + from.width * 0.28, top = from.y - from.height / 2 - 3;
        const lift = Math.min(34, Math.max(15, top - 8));
        path = 'M' + number(left) + ' ' + number(top) + 'C' + number(left - 25) + ' ' + number(top - lift) + ' ' + number(right + 25) + ' ' + number(top - lift) + ' ' + number(right) + ' ' + number(top);
        labelX = from.x; labelY = top - lift + 2;
      } else if (config.layout === 'columns' && from.column && to.column && from.column !== to.column) {
        const direction = from.column === 'left' ? 1 : -1;
        const startX = from.x + direction * (from.width / 2 + 5);
        const endX = to.x - direction * (to.width / 2 + 9);
        const middleX = (startX + endX) / 2;
        path = 'M' + number(startX) + ' ' + number(from.y) + 'C' + number(middleX) + ' ' + number(from.y) + ' ' + number(middleX) + ' ' + number(to.y) + ' ' + number(endX) + ' ' + number(to.y);
        labelX = middleX; labelY = (from.y + to.y) / 2 - 8;
      } else {
        const start = borderPoint(from, to, 5), end = borderPoint(to, from, 9);
        const duplicate = safeEdges.some((other, i) => i !== index && text(other.from, '', 160) === to.id && text(other.to, '', 160) === from.id);
        const dx = end.x - start.x, dy = end.y - start.y, length = Math.hypot(dx, dy) || 1;
        const bend = duplicate ? 23 : 0;
        const controlX = (start.x + end.x) / 2 - dy / length * bend;
        const controlY = (start.y + end.y) / 2 + dx / length * bend;
        path = 'M' + number(start.x) + ' ' + number(start.y) + 'Q' + number(controlX) + ' ' + number(controlY) + ' ' + number(end.x) + ' ' + number(end.y);
        labelX = (start.x + 2 * controlX + end.x) / 4;
        labelY = (start.y + 2 * controlY + end.y) / 4 - 8;
      }
      const displayLabel = label.length > 32 ? label.slice(0, 29) + '…' : label;
      const labelWidth = Math.min(width - 12, displayLabel.length * 5.8 + 12);
      return '<g class="form-relation-edge"><title>' + escape(from.label + ' → ' + to.label + (label ? ': ' + label : '')) + '</title><path d="' + path + '" fill="none" stroke="' + INK + '" stroke-opacity="0.22" stroke-width="0.35" transform="translate(0.55 -0.35)" aria-hidden="true"/><path d="' + path + '" fill="none" stroke="' + INK + '" stroke-opacity="0.65" stroke-width="1.05" marker-end="url(#' + uid + '-arrow)"/>'
        + (label ? '<rect x="' + number(labelX - labelWidth / 2) + '" y="' + number(labelY - 11) + '" width="' + number(labelWidth) + '" height="17" rx="1.5" fill="' + PARCHMENT + '"/><text x="' + number(labelX) + '" y="' + number(labelY + 1) + '" text-anchor="middle" fill="' + INK + '" font-size="10.5" font-family="Georgia,serif">' + escape(displayLabel) + '</text>' : '') + '</g>';
    }).join('');
    const nodeMarkup = layout.map((node, index) => {
      const lines = wrapLabel(node.label, Math.max(6, Math.floor(node.width / 6.1)));
      const lineHeight = Math.min(13, (node.height - 10) / Math.max(1, lines.length));
      const firstY = node.y - (lines.length - 1) * lineHeight / 2 + 3.5;
      const isSource = safeEdges.some(edge => text(edge.from, '', 160) === node.id);
      return '<g class="form-relation-node" role="group" aria-label="' + escape(node.label) + '" data-relation-node="' + escape(node.id) + '"><rect x="' + number(node.x - node.width / 2) + '" y="' + number(node.y - node.height / 2) + '" width="' + number(node.width) + '" height="' + number(node.height) + '" rx="2.5" fill="' + PARCHMENT + '" stroke="' + (isSource ? PROGRESS_INK : INK) + '" stroke-opacity="0.65" stroke-width="0.85"/>'
        + '<rect x="' + number(node.x - node.width / 2 + 1.4) + '" y="' + number(node.y - node.height / 2 + 1.1) + '" width="' + number(node.width - 2.9) + '" height="' + number(node.height - 2.3) + '" rx="1.5" fill="none" stroke="' + INK + '" stroke-width="0.3" opacity="0.23" aria-hidden="true"/>'
        + '<text text-anchor="middle" fill="' + INK + '" font-size="11" font-family="Georgia,serif">' + lines.map((content, lineIndex) => '<tspan x="' + number(node.x) + '" y="' + number(firstY + lineIndex * lineHeight) + '">' + escape(content) + '</tspan>').join('') + '</text></g>';
    }).join('');
    const description = layout.length ? layout.length + ' nodes and ' + safeEdges.length + ' directed relationships. Nodes: ' + layout.map(node => node.label).join('; ') + '. '
      + (safeEdges.length ? 'Connections: ' + safeEdges.map(edge => lookup.get(text(edge.from, '', 160)).label + ' to ' + lookup.get(text(edge.to, '', 160)).label + (text(edge.label, '', 100) ? ', ' + text(edge.label, '', 100) : '')).join('; ') + '.' : 'No connections selected.') : 'No relationships to display.';
    return '<svg xmlns="http://www.w3.org/2000/svg" class="form-relation-map" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-labelledby="' + uid + '-title" aria-describedby="' + uid + '-description" focusable="false"><title id="' + uid + '-title">' + escape(text(config.label, 'Relationship map', 320)) + '</title><desc id="' + uid + '-description">' + escape(description) + '</desc><defs><marker id="' + uid + '-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M1 1L9 5L1 9" fill="none" stroke="' + INK + '" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>' + edgeMarkup + nodeMarkup + '</svg>';
  }

  return Object.freeze({ shapeSVG, miniIcon, relationSVG, meshFor, STAGE_IDS });
});
;

/* Source: src/exercises.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.FormExercises = factory(root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  // Adapted from Project Meaning, index.html, commit
  // fb0553e87b840775438fa3107490b0085b067192:
  // https://github.com/o0oooooOooooo0o/Project-Meaning
  // Preserve its exercise order, cadence, durations and recognizable bowl/pad
  // audio. Sensations and feelings are observations, not physiological measures.
  const HEART_DURATIONS = Object.freeze([15, 30, 60, 120, 180]);
  const BODY_DURATIONS = Object.freeze([15, 30, 60]);
  const STREAM_DURATIONS = Object.freeze([15, 30, 60]);
  const FREQUENCIES = Object.freeze([0, 1, 2, 3, 8, 10, 12]);
  const BREATH_SECONDS = 5;
  const BODY_STEP_SECONDS = 30;

  function validBreathTiming(inhaleSeconds, exhaleSeconds) {
    return [inhaleSeconds, exhaleSeconds].every(value => Number.isFinite(value) && value >= 0.1) &&
      (inhaleSeconds * 1000 + exhaleSeconds * 1000) <= Number.MAX_SAFE_INTEGER;
  }

  const HEART_PRACTICE = Object.freeze({
    label: 'Heart activation',
    instruction: 'Rest your attention in the centre of your heart. Soften your chest and let a sincere feeling of love come forward as a felt experience. Breathe gently in and out through the heart, sustaining the feeling and gradually deepening it without forcing it.'
  });

  const BODY_STEPS = Object.freeze([
  {
    "id": "awareness",
    "label": "Awareness",
    "prompt": "Sit for a moment. What can you feel in your body? You can notice it before you know its name.",
    "pairing": "One line goes all the way around the circle. Let it remind you to notice your whole body before you pick one spot.",
    "example": "I can feel my feet inside my shoes and my back against the chair.",
    "questions": [
      "Does my awareness feel expanded or contracted?",
      "Is my awareness high, low or somewhere in between?",
      "What sensations are present across my body as a whole?",
      "What changes in my awareness when I notice several sensations together?"
    ]
  },
  {
    "id": "attention",
    "label": "Attention",
    "prompt": "Pick one feeling to notice for a moment. Then see what else you can feel.",
    "pairing": "Imagine folding a paper circle in half. You can look at just one half. You can pay attention to one part of your body in the same way.",
    "example": "I can feel both shoes. This time I notice just where my left sock touches my big toe.",
    "questions": [
      "Where is my attention resting right now?",
      "Is my focus narrow or broad?",
      "Can I shift attention to another sensation and return?",
      "What changes when I attend to one sensation rather than the whole body?"
    ]
  },
  {
    "id": "location",
    "label": "Location and boundary",
    "prompt": "Where do you feel it? Can you tell where that feeling ends?",
    "pairing": "Run your eyes around the three sides of the triangle. They show where its inside ends. See if you can find the edge of a feeling, too.",
    "example": "A soft rug tickles the bottoms of my feet. I can feel the tickle under my toes. By my ankles it fades away.",
    "questions": [
      "Where in my body do I notice the sensation?",
      "Is it close to the surface or deeper inside?",
      "Does it have a clear boundary or fade gradually?",
      "Is it in one place or present across several areas?"
    ]
  },
  {
    "id": "quality",
    "label": "Quality",
    "prompt": "What does it feel like? You might pick a word like warm, itchy, soft or prickly.",
    "pairing": "Think of the square as a little picture frame. Pick one feeling to put in it and describe how it feels.",
    "example": "My woolly sleeve feels soft on my arm, but its label feels scratchy on my neck.",
    "questions": [
      "What words best describe this sensation?",
      "Is it warm or cool, smooth or rough, steady or tingling?",
      "Does its texture change as I stay with it?",
      "Are there different qualities within the same area?"
    ]
  },
  {
    "id": "intensity",
    "label": "Intensity",
    "prompt": "How strong is the feeling? Does it feel tiny, big or somewhere in between?",
    "pairing": "The pentagon has five corners. Imagine them as five steps, from a very small feeling to a very strong one. Which step would you choose?",
    "example": "A feather brushes my hand. I know just where it touched, but the tickle is tiny. I'd pick the first step.",
    "questions": [
      "How strong or subtle is the sensation?",
      "Is it the same intensity throughout the area?",
      "Does it grow, lessen or remain steady?",
      "How does its intensity compare with another sensation?"
    ]
  },
  {
    "id": "rhythm",
    "label": "Time and rhythm",
    "prompt": "Stay with one feeling for a little while. Does it keep going, stop, or come back?",
    "pairing": "Follow the six sides of the hexagon with your eyes. Each time you go around, you come back to the start. Some feelings come back like that too.",
    "example": "When I drum on the table, my fingertips feel tap, tap, tap. When I rest my hand there, I feel the table the whole time.",
    "questions": [
      "Is the sensation continuous or intermittent?",
      "Does it pulse or repeat in a pattern?",
      "How quickly or slowly does it change?",
      "Does its rhythm relate to my breathing or another sensation?"
    ]
  },
  {
    "id": "movement",
    "label": "Movement",
    "prompt": "Does the feeling stay in one spot, move to a new spot, or spread out?",
    "pairing": "Let your eyes move from one corner of the heptagon to the next. Now see whether a feeling moves across your skin or stays put.",
    "example": "A drop of water rolls down my arm. I feel the cool spot travel from my elbow toward my hand.",
    "questions": [
      "Does the sensation stay still, move or spread?",
      "Does it move as one whole or in separate parts?",
      "Is its movement smooth, sudden or wave-like?",
      "What happens to nearby sensations as it moves?"
    ]
  },
  {
    "id": "direction",
    "label": "Direction",
    "prompt": "If the feeling moves, which way does it go? If it stays in one spot, you can say “still.”",
    "pairing": "Imagine an arrow from the middle of the octagon to any one of its eight corners. Which way would an arrow point for your feeling?",
    "example": "The cool drop on my arm moves toward my thumb. That's the way I'd point my arrow.",
    "questions": [
      "If the sensation moves, which way does it travel?",
      "Does it move toward or away from the centre of my body?",
      "Does its direction stay the same or change?",
      "If it feels still, is there an impulse or tendency toward movement?"
    ]
  },
  {
    "id": "tone",
    "label": "Felt tone",
    "prompt": "Do you like the feeling, dislike it, feel a bit of both, or have no strong feeling about it?",
    "pairing": "The prism joins two triangles together. They can remind you that two feelings can go together, too.",
    "example": "My scarf feels cosy, but one bit tickles my chin. I like the warmth and wish the tickle would stop.",
    "questions": [
      "Does the sensation feel pleasant, unpleasant, neutral or mixed?",
      "Does its felt tone change as I attend to it?",
      "Do different parts of it have different tones?",
      "How does its tone relate to my overall state?"
    ]
  },
  {
    "id": "impulse",
    "label": "Impulse",
    "prompt": "What do you feel like doing next? You can notice the wish before you choose what to do.",
    "pairing": "At a corner of the cube, you can follow more than one edge. Think of each way out as a different thing you could do.",
    "example": "My nose tickles and I want to rub it. I can feel that wish even while my hands are still.",
    "questions": [
      "Does this sensation bring an urge to act or move?",
      "Where do I notice that urge in my body?",
      "Does the urge grow, fade or change if I observe it?",
      "What choices are available before I respond?"
    ]
  },
  {
    "id": "coherence",
    "label": "Coherence",
    "prompt": "Notice a body feeling, a thought and something you want to do. Do they seem to fit together?",
    "pairing": "The flat sides of a dodecahedron fit together to make one shape. Look for things in your own experience that fit together, too.",
    "example": "I see my friend, feel a grin spread across my face and want to wave. All three fit together for me.",
    "questions": [
      "Do my sensations, thoughts and impulses seem to fit together?",
      "Which parts of my experience support one another?",
      "Is anything pulling in a different direction?",
      "What changes in the whole when I attend to one part?"
    ]
  },
  {
    "id": "meaning",
    "label": "Meaning",
    "prompt": "Say what you feel in your body. Then ask, “What might this feeling mean?” You can have more than one guess.",
    "pairing": "You can turn an icosahedron to look at a different triangle. Try looking at the same body feeling in a different way.",
    "example": "My tummy flutters before the school play. Maybe I'm excited to go on stage. Maybe I'm worried I'll forget my line.",
    "questions": [
      "What meaning am I giving this sensation?",
      "What else might the same sensation mean?",
      "How does the situation shape my interpretation?",
      "Does a different interpretation change how I experience it?"
    ]
  },
  {
    "id": "confidence",
    "label": "Confidence and uncertainty",
    "prompt": "What can you tell for sure about a feeling? Which part are you still guessing about?",
    "pairing": "The geodesic sphere has lots of little triangles. Imagine looking closely at just one. Pick one small thing you know, then one thing you're still wondering about.",
    "example": "I'm sure my cheeks feel warm. Maybe it's the sunshine. Maybe it's from running. I don't know yet.",
    "questions": [
      "What can I directly notice about the sensation?",
      "What am I interpreting or guessing?",
      "How certain am I about that interpretation?",
      "What else could I notice before deciding what it means?"
    ]
  },
  {
    "id": "responsiveness",
    "label": "Responsiveness",
    "prompt": "Think about how you feel now. Shift a little if you'd like. What feels different? What feels the same?",
    "pairing": "Picture turning a ball in your hands. You can see a new side and still hold the whole ball. Check in with your whole body again after you move.",
    "example": "My backpack strap pressed on one shoulder. After I took it off, I could still feel the spot for a little while. Then the feeling faded.",
    "questions": [
      "How does the sensation respond when my attention shifts?",
      "What changes if I gently adjust my posture or breathing?",
      "What stays the same after that change?",
      "Does the response appear immediately or gradually?"
    ]
  }
].map(step => Object.freeze(step)));

  class ExerciseClock {
    constructor(options) {
      const settings = options || {};
      if (!['stream', 'frequency', 'heart', 'body', 'unitive', 'open'].includes(settings.exercise)) throw new TypeError('Choose a practice.');
      if (!Number.isFinite(settings.duration) || settings.duration <= 0) throw new TypeError('Duration must be positive seconds.');
      this.exercise = settings.exercise;
      this.duration = settings.duration;
      this.inhaleSeconds = settings.inhaleSeconds === undefined ? BREATH_SECONDS : settings.inhaleSeconds;
      this.exhaleSeconds = settings.exhaleSeconds === undefined ? BREATH_SECONDS : settings.exhaleSeconds;
      if (!validBreathTiming(this.inhaleSeconds, this.exhaleSeconds)) throw new TypeError('Inhale and exhale must each be at least 0.1 seconds.');
      this._breathAnchorMilliseconds = 0;
      this._breathIndexBase = 0;
      this._now = typeof settings.now === 'function' ? settings.now : function () {
        return root.performance && typeof root.performance.now === 'function' ? root.performance.now() : Date.now();
      };
      this._onTick = typeof settings.onTick === 'function' ? settings.onTick : function () {};
      this._onComplete = typeof settings.onComplete === 'function' ? settings.onComplete : function () {};
      this._elapsedMilliseconds = 0;
      this._lastNow = 0;
      this._status = 'idle';
    }

    _update() {
      if (this._status !== 'running') return false;
      const time = this._now();
      if (Number.isFinite(time)) {
        // Ignore backwards readings without counting the same interval twice.
        this._elapsedMilliseconds = Math.min(this.duration * 1000, this._elapsedMilliseconds + Math.max(0, time - this._lastNow));
        this._lastNow = Math.max(this._lastNow, time);
      }
      if (this._elapsedMilliseconds >= this.duration * 1000) {
        this._elapsedMilliseconds = this.duration * 1000;
        this._status = 'completed';
        return true;
      }
      return false;
    }

    _breathData() {
      // Derive every phase from active elapsed time, not from UI tick counts.
      // Milliseconds preserve common decimal durations at their boundaries.
      const elapsed = Math.max(0, this._elapsedMilliseconds - this._breathAnchorMilliseconds);
      const inhale = this.inhaleSeconds * 1000;
      const exhale = this.exhaleSeconds * 1000;
      const cycle = inhale + exhale;
      let cycleIndex = Math.floor(elapsed / cycle);
      let position = elapsed - cycleIndex * cycle;
      // Snap only floating-point noise at exact boundaries; a late UI tick still
      // advances directly to the current phase, never replaying missed phases.
      const tolerance = Math.max(1, this._elapsedMilliseconds) * Number.EPSILON * 8;
      if (cycle - position <= tolerance) { cycleIndex++; position = 0; }
      else if (position <= tolerance) position = 0;
      else if (Math.abs(position - inhale) <= tolerance) position = inhale;
      const inhaling = position < inhale;
      const phaseElapsed = inhaling ? position : position - inhale;
      const phaseDuration = inhaling ? inhale : exhale;
      return {
        breathPhase: inhaling ? 'inhale' : 'exhale',
        breathCycleIndex: cycleIndex,
        breathPhaseIndex: this._breathIndexBase + cycleIndex * 2 + (inhaling ? 0 : 1),
        breathDuration: phaseDuration / 1000,
        breathProgress: Math.min(1, Math.max(0, phaseElapsed / phaseDuration)),
        breathRemaining: this._status === 'completed' ? 0 : (phaseDuration - phaseElapsed) / 1000
      };
    }

    _restartBreath() {
      this._breathIndexBase = this._breathData().breathPhaseIndex + 1;
      this._breathAnchorMilliseconds = this._elapsedMilliseconds;
    }

    setBreathTiming(inhaleSeconds, exhaleSeconds) {
      if (!validBreathTiming(inhaleSeconds, exhaleSeconds)) throw new TypeError('Inhale and exhale must each be at least 0.1 seconds.');
      const completed = this._update();
      if (inhaleSeconds !== this.inhaleSeconds || exhaleSeconds !== this.exhaleSeconds) {
        this._restartBreath();
        this.inhaleSeconds = inhaleSeconds;
        this.exhaleSeconds = exhaleSeconds;
      }
      return this._emit(completed);
    }

    restartBreath() {
      const completed = this._update();
      this._restartBreath();
      return this._emit(completed);
    }

    _data() {
      const elapsed = this._elapsedMilliseconds / 1000;
      const progress = elapsed / this.duration;
      const finished = this._status === 'completed';
      return {
        exercise: this.exercise,
        status: this._status,
        duration: this.duration,
        elapsedSeconds: elapsed,
        remainingSeconds: Math.max(0, this.duration - elapsed),
        progress: progress,
        // Match the source's 0.33 / 0.66 transitions, rather than rounded minutes.
        heartPhaseIndex: progress < 0.33 ? 0 : (progress < 0.66 ? 1 : 2),
        ...this._breathData(),
        bodyStepIndex: Math.floor(elapsed / BODY_STEP_SECONDS) % BODY_STEPS.length,
        stepRemaining: finished ? 0 : BODY_STEP_SECONDS - (elapsed % BODY_STEP_SECONDS)
      };
    }

    _emit(completed) {
      const state = this._data();
      this._onTick(state);
      if (completed) this._onComplete(state);
      return state;
    }

    start() {
      if (this._status === 'running' || this._status === 'paused') return this.snapshot();
      this._elapsedMilliseconds = 0;
      this._breathAnchorMilliseconds = 0;
      this._breathIndexBase = 0;
      this._lastNow = this._now();
      this._status = 'running';
      return this._emit(false);
    }

    tick() { return this._emit(this._update()); }

    snapshot() {
      const completed = this._update();
      const state = this._data();
      if (completed) this._onComplete(state);
      return state;
    }

    pause() {
      const completed = this._update();
      if (this._status === 'running') this._status = 'paused';
      return this._emit(completed);
    }

    resume() {
      if (this._status === 'paused') {
        this._lastNow = this._now();
        this._status = 'running';
      }
      return this._emit(false);
    }

    end() {
      const completed = this._update();
      if (this._status !== 'completed') this._status = 'ended';
      return this._emit(completed);
    }
  }

  class ExerciseAudio {
    constructor(options) {
      const settings = options || {};
      this._factory = settings.audioContextFactory || function () {
        const AudioContext = root.AudioContext || root.webkitAudioContext;
        return AudioContext ? new AudioContext() : null;
      };
      this._setTimeout = settings.setTimeout || root.setTimeout.bind(root);
      this._clearTimeout = settings.clearTimeout || root.clearTimeout.bind(root);
      this._context = null;
      this._verb = null;
      this._verbNodes = [];
      this._strikes = new Set();
      this._pads = new Set();
      this._timers = new Set();
      this._enabled = false;
      this._ready = false;
      this._pendingResume = false;
      this._pendingSound = null;
      this._generation = 0;
      this._onError = typeof settings.onError === 'function' ? settings.onError : function () {};
      this.frequency = 0;
      this.bellVolume = 1;
    }

    _schedule(callback, delay) {
      const id = this._setTimeout(() => { this._timers.delete(id); callback(); }, delay);
      this._timers.add(id);
      return id;
    }

    _dispose(group) {
      group.osc.forEach(function (osc) { try { osc.stop(); } catch (_) {} });
      group.nodes.forEach(function (node) { try { node.disconnect(); } catch (_) {} });
    }

    _reverb() {
      if (this._verb) return this._verb;
      const ac = this._context;
      const length = Math.floor(ac.sampleRate * 4.5);
      const buffer = ac.createBuffer(2, length, ac.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        let last = 0;
        for (let i = 0; i < length; i++) {
          last += 0.10 * ((Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.5) - last);
          data[i] = last;
        }
      }
      const convolver = ac.createConvolver(); convolver.buffer = buffer;
      const lowpass = ac.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.frequency.value = 1800; lowpass.Q.value = 0.2;
      const wet = ac.createGain(); wet.gain.value = 0.55;
      const dry = ac.createGain(); dry.gain.value = 0.90;
      const send = ac.createGain(); send.gain.value = 1;
      send.connect(dry); send.connect(convolver); convolver.connect(lowpass); lowpass.connect(wet);
      dry.connect(ac.destination); wet.connect(ac.destination);
      this._verbNodes = [send, convolver, lowpass, wet, dry];
      this._verb = send;
      return send;
    }

    _bowl(fundamental, peak, decay) {
      if (!this._enabled || !this._ready || !this._context || this._context.state !== 'running' || this.bellVolume <= 0) return false;
      const ac = this._context;
      const time = ac.currentTime;
      const volume = this.bellVolume <= 1 ? this.bellVolume : 1 + (this.bellVolume - 1) * 3;
      const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 0.3;
      filter.frequency.setValueAtTime(2600, time);
      filter.frequency.exponentialRampToValueAtTime(1100, time + decay * 0.5);
      filter.connect(this._reverb());
      const group = { osc: [], nodes: [filter] };
      [[1, 1, 1, -0.3], [1.003, 0.70, 1, 0.3], [2, 0.26, 0.78, 0], [2.76, 0.07, 0.45, 0.18]].forEach(function (partial) {
        const duration = decay * partial[2];
        const osc = ac.createOscillator(); osc.type = 'sine'; osc.frequency.value = fundamental * partial[0];
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * volume * partial[1]), time + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
        osc.connect(gain);
        let tail = gain;
        if (partial[3] && ac.createStereoPanner) {
          const pan = ac.createStereoPanner(); pan.pan.value = partial[3]; gain.connect(pan); tail = pan; group.nodes.push(pan);
        }
        tail.connect(filter);
        osc.start(time); osc.stop(time + duration + 0.1);
        group.osc.push(osc); group.nodes.push(osc, gain);
      });
      this._strikes.add(group);
      this._schedule(() => { this._dispose(group); this._strikes.delete(group); }, (decay + 0.4) * 1000);
      return true;
    }

    _startPad() {
      if (!this.frequency) return;
      const ac = this._context;
      const time = ac.currentTime;
      const target = this.frequency;
      const delta = target < 5;
      const initial = Math.min(delta ? 4 : 12, target + 2);
      const mix = ac.createGain(); mix.gain.value = 1;
      const tremolo = ac.createGain(); tremolo.gain.value = 0.5;
      const highpass = ac.createBiquadFilter(); highpass.type = 'highpass'; highpass.frequency.value = delta ? 45 : 110; highpass.Q.value = 0.5;
      const lowpass = ac.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.frequency.value = delta ? 480 : 1000; lowpass.Q.value = 0.4;
      const envelope = ac.createGain(); envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(1.8, time + (delta ? 13 : 4.5));
      mix.connect(tremolo); tremolo.connect(highpass); highpass.connect(lowpass); lowpass.connect(envelope); envelope.connect(ac.destination);
      const group = { osc: [], nodes: [mix, tremolo, highpass, lowpass, envelope], envelope: envelope };
      const voice = function (frequency, volume, position) {
        const osc = ac.createOscillator(); osc.type = 'sine'; osc.frequency.value = frequency;
        const gain = ac.createGain(); gain.gain.value = volume;
        osc.connect(gain);
        if (position && ac.createStereoPanner) {
          const pan = ac.createStereoPanner(); pan.pan.value = position; gain.connect(pan); pan.connect(mix); group.nodes.push(pan);
        } else gain.connect(mix);
        osc.start(time); group.osc.push(osc); group.nodes.push(osc, gain);
        return osc;
      };
      const center = delta ? 110 : 220;
      let left; let right;
      if (delta) {
        voice(73.42, 0.052, -0.25); voice(110, 0.070, 0.25);
        left = voice(center - initial / 2, 0.084, -1); right = voice(center + initial / 2, 0.084, 1);
        voice(146.83, 0.054, 0); voice(220, 0.030, -0.20);
        const length = Math.floor(ac.sampleRate * 4);
        const noise = ac.createBuffer(1, length, ac.sampleRate);
        const data = noise.getChannelData(0); let last = 0;
        for (let i = 0; i < length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 2; }
        const source = ac.createBufferSource(); source.buffer = noise; source.loop = true;
        const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 210; filter.Q.value = 0.3;
        const gain = ac.createGain(); gain.gain.value = 0.07;
        source.connect(filter); filter.connect(gain); gain.connect(mix); source.start(time);
        group.osc.push(source); group.nodes.push(source, filter, gain);
      } else {
        voice(146.83, 0.080, -0.4); voice(293.66, 0.042, 0.4);
        left = voice(center - initial / 2, 0.058, -1); right = voice(center + initial / 2, 0.058, 1);
        voice(440, 0.050, -0.25); voice(587.33, 0.034, 0.25);
      }
      left.frequency.setValueAtTime(center - initial / 2, time);
      left.frequency.linearRampToValueAtTime(center - target / 2, time + 60);
      right.frequency.setValueAtTime(center + initial / 2, time);
      right.frequency.linearRampToValueAtTime(center + target / 2, time + 60);
      const pulse = ac.createOscillator(); pulse.type = 'sine';
      pulse.frequency.setValueAtTime(initial, time); pulse.frequency.linearRampToValueAtTime(target, time + 60);
      const pulseGain = ac.createGain(); pulseGain.gain.value = delta ? 0.22 : 0.26;
      pulse.connect(pulseGain); pulseGain.connect(tremolo.gain); pulse.start(time);
      const drift = ac.createOscillator(); drift.type = 'sine'; drift.frequency.value = delta ? 0.045 : 0.07;
      const driftGain = ac.createGain(); driftGain.gain.value = delta ? 0.18 : 0.03;
      drift.connect(driftGain); driftGain.connect(envelope.gain); drift.start(time);
      group.osc.push(pulse, drift); group.nodes.push(pulse, pulseGain, drift, driftGain);
      this._pads.add(group);
    }

    _stopPads(fade) {
      this._pads.forEach(group => {
        if (!fade || !this._context) { this._dispose(group); this._pads.delete(group); return; }
        const time = this._context.currentTime;
        try {
          group.envelope.gain.cancelScheduledValues(time);
          group.envelope.gain.setValueAtTime(Math.max(group.envelope.gain.value, 0.0001), time);
          group.envelope.gain.exponentialRampToValueAtTime(0.0001, time + fade);
        } catch (_) {}
        this._schedule(() => { this._dispose(group); this._pads.delete(group); }, (fade + 0.3) * 1000);
      });
    }

    _stop(fade) {
      this._enabled = false;
      this._ready = false;
      this._pendingResume = false;
      this._pendingSound = null;
      this._generation++;
      this._timers.forEach(id => this._clearTimeout(id)); this._timers.clear();
      this._strikes.forEach(group => this._dispose(group)); this._strikes.clear();
      this._stopPads(fade);
      // Disconnect the reverb as well, so no residual bell continues after stop.
      this._verbNodes.forEach(function (node) { try { node.disconnect(); } catch (_) {} });
      this._verbNodes = []; this._verb = null;
    }

    _fail(error) {
      this._stop(0);
      try { this._onError(error); } catch (_) {}
      return false;
    }

    _activate() {
      this._pendingResume = false;
      this._ready = true;
      if (!this._pads.size) this._startPad();
      const sound = this._pendingSound;
      this._pendingSound = null;
      if (sound) sound();
    }

    _resumeAudio() {
      if (this._pendingResume) return true;
      const context = this._context, generation = this._generation;
      try {
        if (context.state === 'running') { this._activate(); return true; }
        // Resume inside the click handler, but build the sound only after the
        // context runs. Wall-clock cleanup must not expire a suspended bell.
        this._ready = false;
        this._pendingResume = true;
        const pending = context.resume();
        Promise.resolve(pending).then(() => {
          if (!this._enabled || generation !== this._generation || context !== this._context) return;
          if (context.state !== 'running') throw new Error('Audio is still suspended.');
          this._activate();
        }).catch(error => {
          if (this._enabled && generation === this._generation && context === this._context) this._fail(error);
        });
        return true;
      } catch (error) { return this._fail(error); }
    }

    _whenReady(sound) {
      if (!this._enabled || !this._context) return false;
      if (this._ready && this._context.state === 'running') {
        try { return sound(); } catch (error) { return this._fail(error); }
      }
      // Keep only the latest cue: resuming must never play a backlog of bells.
      this._pendingSound = sound;
      return this._resumeAudio();
    }

    start(options) {
      const settings = options || {};
      this._stop(0);
      this.frequency = FREQUENCIES.includes(Number(settings.frequency)) ? Number(settings.frequency) : 0;
      this.bellVolume = Number.isFinite(Number(settings.bellVolume)) ? Math.max(0, Math.min(1.5, Number(settings.bellVolume))) : 1;
      try {
        if (!this._context || this._context.state === 'closed') this._context = this._factory();
        if (!this._context) return false;
        this._enabled = true;
        return this._resumeAudio();
      } catch (error) { return this._fail(error); }
    }

    cue(inhale, breathingCue = true) {
      if (this.bellVolume <= 0) return false;
      // The lower-pitched exhale needs extra gain to be clearly audible on small speakers.
      const peak = !inhale && breathingCue ? 0.16 : 0.08;
      return this._whenReady(() => this._bowl(inhale ? 392 : 293.66, peak, 3.3));
    }

    preview() {
      if (this.bellVolume <= 0) return false;
      return this._whenReady(() => {
        // Match Project Meaning's test: inhale, then exhale 650 ms later.
        if (!this._bowl(392, 0.08, 3.3)) return false;
        this._schedule(() => this.cue(false), 650);
        return true;
      });
    }

    complete() {
      return this._whenReady(() => {
        this._stopPads(3);
        this._bowl(392, 0.13, 8.5);
        this._schedule(() => this._bowl(293.66, 0.11, 9.5), 3000);
        return true;
      });
    }

    stop() { this._stop(3); }

    destroy() {
      this._stop(0);
      const context = this._context; this._context = null;
      if (context && typeof context.close === 'function') {
        try { const pending = context.close(); if (pending && pending.catch) pending.catch(function () {}); } catch (_) {}
      }
    }
  }

  return Object.freeze({ HEART_DURATIONS, BODY_DURATIONS, STREAM_DURATIONS, FREQUENCIES, BREATH_SECONDS, BODY_STEP_SECONDS, HEART_PRACTICE, BODY_STEPS, validBreathTiming, ExerciseClock, ExerciseAudio });
});
;

/* Source: self-of-loci/content.js */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else if (typeof define === "function" && define.amd) {
    define([], factory);
  } else {
    root.SelfLociContent = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const content = {
    intro: "Build a place in your mind, keep meaningful experiences accessible, and practise how you want to respond.",
    guidance: [
      "Begin with three distinct stops and one real memory. You can leave stops empty.",
      "Start begins the rhythm and the guided sequence. Prompts move forward automatically through each stage.",
      "Choose Stay here when you want more time with an instruction. It pauses the instructions, not your breathing; keep breathing comfortably.",
      "Writing is optional. You can complete every practice by listening, imagining and reflecting.",
      "An invented symbol can remind you of a real event. Keep the symbol, the event and your interpretation distinct.",
      "Feelings may be pleasant, difficult, mixed or quiet. No particular feeling is required.",
      "You can keep a memory and revise what it means. Return to a palace or build a new one when you choose.",
      "Shapes offer different ways to attend to experience. Their sides do not determine the number of palace stops."
    ],
    routes: [
      {
        id: "familiar",
        label: "A familiar place",
        description: "Learn the method with somewhere you already know. Recommended for your first session.",
        placePrompt: "Choose a familiar place that feels comfortable to use: a room, garden, library or ordinary walk.",
        routePrompt: "Begin at its entrance. Choose three distinct stops and visit them in the same order."
      },
      {
        id: "extend",
        label: "Extend your place",
        description: "Add an imagined room or outdoor area to a route you can already recall.",
        placePrompt: "Bring a familiar route to mind, then imagine one doorway leading to a new room or outdoor area.",
        routePrompt: "Keep the original route recognisable. Add a few distinct landmarks beyond the doorway and walk to them in order."
      },
      {
        id: "imagined",
        label: "An imagined palace",
        description: "Construct an original place with a clear entrance and a route you can revisit.",
        placePrompt: "Choose a setting for your palace. Picture its entrance, overall layout and one recognisable feature.",
        routePrompt: "Create three distinct stops to begin with. Walk the same route twice before placing a memory."
      }
    ],
    modes: [
      {
        id: "build",
        label: "Build and encode",
        description: "Create a short route, place one real memory and practise bringing it back to mind.",
        steps: [
          {
            id: "arrive",
            title: "Arrive",
            prompt: "Notice where you are now.",
            detail: "Feel your contact with the chair or floor, or look at something nearby. Let your breathing stay comfortable. You can keep your eyes open.",
            inhale: "Notice the present.",
            exhale: "Allow yourself time.",
            own: "Notice your surroundings at your own pace."
          },
          {
            id: "place",
            title: "Choose your place",
            prompt: "Bring your chosen place to mind.",
            detail: "Use the place guidance for your selected route. Begin with a clear entrance and one feature you can recognise. A simple impression is enough.",
            inhale: "Find the entrance.",
            exhale: "Notice one feature.",
            own: "Let the place take shape without rushing.",
            example: "A familiar library: the entrance, a reading table and a window."
          },
          {
            id: "route",
            title: "Make a short route",
            prompt: "Choose three distinct stops.",
            detail: "Visit the stops in the same order. Give each one a recognisable feature. You can leave stops empty and add memories later.",
            inhale: "Locate this stop.",
            exhale: "Notice the route onward.",
            own: "Visit each stop in order; take the time you need.",
            example: "Entrance, table, window. The table has a green lamp; the window overlooks a tree."
          },
          {
            id: "moment",
            title: "Choose a real moment",
            prompt: "Remember one specific moment that matters to you.",
            detail: "Choose an ordinary, manageable event involving curiosity, connection, kindness, persistence, rest, repair or asking for help. Notice what happened and what you feel now.",
            inhale: "Bring the event to mind.",
            exhale: "Make room for what you notice.",
            own: "Recall a specific event without requiring a particular feeling.",
            example: "A time you returned to a task after a break, listened carefully or asked a useful question."
          },
          {
            id: "encode",
            title: "Give it a location",
            prompt: "Place a reminder at your first stop.",
            detail: "Choose an object or small scene that points to the event. Let it interact with the location. The reminder may be invented; keep the event as you actually remember it.",
            inhale: "Find the reminder.",
            exhale: "Link it with this place.",
            own: "Connect the location, the reminder and the real event.",
            example: "A notebook opening on the table reminds you of returning to a difficult task."
          },
          {
            id: "recall",
            title: "Step away and return",
            prompt: "Follow your route and retrieve the memory.",
            detail: "Begin at the entrance. What does the first stop bring to mind? Recall the event, then what it means to you today. Check a note only after trying, if you kept one.",
            inhale: "Return to the location.",
            exhale: "Let the memory come to mind.",
            own: "Try the route without a prompt, then check anything you need."
          },
          {
            id: "carry",
            title: "Carry it forward",
            prompt: "Choose one small way to practise this today.",
            detail: "Complete this in your mind: When ___ happens, I will ___. Choose something manageable, then notice your actual surroundings again. A change in mood is optional.",
            inhale: "Notice the opportunity.",
            exhale: "Choose one small action.",
            own: "Choose an action and return your attention to the room.",
            example: "When I open my study materials, I will try one question."
          }
        ]
      },
      {
        id: "recall",
        label: "Recall and use",
        description: "Return to a palace, retrieve its memories and consider what is useful today.",
        steps: [
          {
            id: "arrive",
            title: "Choose a route to revisit",
            prompt: "Find the entrance to a palace you know.",
            detail: "Notice your actual surroundings first, then bring the route to mind. If this is your first palace, use Build and encode to create a few stops.",
            inhale: "Notice where you are.",
            exhale: "Find the imagined entrance.",
            own: "Orient yourself, then bring a familiar route to mind."
          },
          {
            id: "tour",
            title: "Walk the route",
            prompt: "What does each stop remind you of?",
            detail: "Visit your stops in order and try recalling before checking notes. If something is missing, move on and return later. Empty stops can stay empty.",
            inhale: "Notice the location.",
            exhale: "Recall its reminder.",
            own: "Visit the stops at your own pace; check reminders after trying."
          },
          {
            id: "context",
            title: "Bring back the context",
            prompt: "What happened, and what does it mean to you now?",
            detail: "Choose one retrieved event. Keep its details separate from your interpretation. Notice any feeling that is present; it does not have to match how you felt then.",
            inhale: "Recall the actual event.",
            exhale: "Notice its meaning today.",
            own: "Let the memory add context while your present experience stays welcome."
          },
          {
            id: "use",
            title: "Use what fits",
            prompt: "What could this help you choose today?",
            detail: "Choose one useful response, or revise an earlier intention. You can also decide that this memory is not relevant right now. Notice your surroundings alongside your chosen response.",
            inhale: "Consider what is useful.",
            exhale: "Choose your response.",
            own: "Take what fits the situation and return to the present.",
            example: "Remembering a time you asked for help may prompt one clear question today."
          }
        ]
      },
      {
        id: "observe",
        label: "Observe and allow",
        description: "Practise noticing present experience. This is a brief mindfulness-inspired exercise, separate from constructing images.",
        steps: [
          {
            id: "arrive",
            title: "Orient to the present",
            prompt: "Let the palace image recede for a moment.",
            detail: "Notice the room, a nearby sound, or your contact with the chair or floor. Choose whichever feels comfortable to attend to.",
            inhale: "Notice the present.",
            exhale: "Let the image recede.",
            own: "Choose one comfortable point of contact with the present."
          },
          {
            id: "notice",
            title: "Notice what is here",
            prompt: "What sensation, feeling or thought is present?",
            detail: "Notice one thing without searching for a special experience. You may use a simple word, or leave it unnamed. Quiet, mixed and unclear experiences are welcome.",
            inhale: "Notice one thing.",
            exhale: "Give it some space.",
            own: "Notice without needing to explain or name the experience."
          },
          {
            id: "allow",
            title: "Allow its course",
            prompt: "Does it change, remain, or become less clear?",
            detail: "There is no required outcome. You do not need to intensify the experience or make it disappear. You can return attention to the room or finish whenever you choose.",
            inhale: "Notice what is happening.",
            exhale: "Allow it to be as it is.",
            own: "Observe at a comfortable pace, with permission to pause."
          },
          {
            id: "respond",
            title: "Choose what comes next",
            prompt: "What would be a useful response now?",
            detail: "You might choose action, rest, more time, information or support. The feeling can remain while you choose. Include your surroundings in your attention.",
            inhale: "Notice what you need.",
            exhale: "Choose a response.",
            own: "Choose what fits now and return your attention to the room."
          }
        ]
      },
      {
        id: "reflect",
        label: "Examine a thought",
        description: "Use a CBT-inspired sequence to examine a manageable situation and choose a proportionate next step.",
        steps: [
          {
            id: "situation",
            title: "What happened?",
            prompt: "Choose one specific, manageable situation.",
            detail: "Describe the event as plainly as you can. Keep what you observed separate from what you inferred. You can think it through or keep a short note.",
            inhale: "Recall the situation.",
            exhale: "Keep to what happened.",
            own: "Describe one event at your own pace.",
            example: "I forgot one task I had intended to do."
          },
          {
            id: "feelings",
            title: "What am I feeling?",
            prompt: "Notice your response to the situation.",
            detail: "There may be more than one feeling, or it may be hard to name. A simple description is enough. The feeling is part of your experience; it is not a mistake to correct.",
            inhale: "Notice your response.",
            exhale: "Allow room for it.",
            own: "Notice how the situation affects you without forcing a label.",
            example: "Frustration, disappointment, or a tense feeling."
          },
          {
            id: "thought",
            title: "What am I concluding?",
            prompt: "What thought or prediction is attached to this event?",
            detail: "Notice the sentence your mind is offering. Treat it as a conclusion you can examine. It may be accurate, partly accurate or uncertain.",
            inhale: "Notice the thought.",
            exhale: "Hold it open to examination.",
            own: "Identify the conclusion without deciding its accuracy yet.",
            example: "I forgot this, so I cannot be relied on."
          },
          {
            id: "support",
            title: "What supports it?",
            prompt: "What actual evidence supports that conclusion?",
            detail: "Include relevant facts, even when they are uncomfortable. Try to be specific about what the evidence establishes, rather than treating a feeling as proof.",
            inhale: "Consider the evidence.",
            exhale: "Keep it specific.",
            own: "Give supporting evidence fair attention.",
            example: "I did forget the task, and it has happened before."
          },
          {
            id: "limits",
            title: "What limits it?",
            prompt: "What evidence or context points to a fuller picture?",
            detail: "Consider exceptions, other explanations and information you do not yet have. A real memory from your palace can be relevant evidence; an invented symbol is only its reminder.",
            inhale: "Look for other relevant facts.",
            exhale: "Allow uncertainty.",
            own: "Consider what supports another interpretation, without inventing reassurance.",
            example: "I remembered several other commitments and have followed through reliably on many occasions."
          },
          {
            id: "balanced",
            title: "What interpretation fits?",
            prompt: "What account is fair to all the available evidence?",
            detail: "Aim for a realistic or neutral view that you can believe. A concern may be justified and require a boundary or practical action. You do not have to replace it with a positive thought.",
            inhale: "Consider the whole picture.",
            exhale: "Choose a fair interpretation.",
            own: "Form an interpretation that leaves room for facts and uncertainty.",
            example: "I missed a task. That is a problem I can address, and it does not describe everything I do."
          },
          {
            id: "action",
            title: "What will I do next?",
            prompt: "Choose one proportionate, manageable response.",
            detail: "You might act, seek information or support, or give yourself more time. Notice how you feel now without requiring improvement. Return to your surroundings when you are ready.",
            inhale: "Notice the available choices.",
            exhale: "Choose one next step.",
            own: "Choose a response you can try and notice your actual surroundings.",
            example: "I will complete the missed task and put a reminder where I will see it."
          }
        ]
      }
    ],
    shapes: [
      {
        id: "circle",
        name: "Circle",
        dimension: "Awareness",
        practice: "Notice that an experience is present before deciding what it means.",
        pairing: "A remembered event and your awareness of the present.",
        example: "I am remembering a conversation, and I also notice the chair beneath me."
      },
      {
        id: "half-circle",
        name: "Half-circle",
        dimension: "Attention",
        practice: "Choose one feature of a palace stop, then deliberately return attention to the room.",
        pairing: "Keep awareness while practising where you direct attention.",
        example: "I attend to the imagined doorway, then to a sound around me."
      },
      {
        id: "triangle",
        name: "Triangle",
        dimension: "Location and boundary",
        practice: "Give a memory a distinct address and notice where its scene begins and ends.",
        pairing: "Add a clear location to awareness and chosen attention.",
        example: "The conversation belongs at the window in my palace; I am here in the present room."
      },
      {
        id: "square",
        name: "Square",
        dimension: "Quality",
        practice: "Notice one recognisable quality, such as texture, sound or colour, without requiring vivid imagery.",
        pairing: "Let a clear quality help distinguish one location or memory from another.",
        example: "A rough wooden table and a soft voice help me recognise this memory."
      },
      {
        id: "pentagon",
        name: "Pentagon",
        dimension: "Intensity",
        practice: "Notice how strong, faint or unclear an experience feels. Let its current intensity be enough.",
        pairing: "Attend to qualities and their strength while keeping the memory manageable.",
        example: "The memory is faint today, but I can still recognise the kindness it involved."
      },
      {
        id: "hexagon",
        name: "Hexagon",
        dimension: "Time and rhythm",
        practice: "Distinguish what happened then, what is present now and what you may choose next.",
        pairing: "Add time to the earlier dimensions; let the rhythm offer space rather than a deadline.",
        example: "I asked for help then. I feel uncertain now. I can ask one useful question next."
      },
      {
        id: "heptagon",
        name: "Heptagon",
        dimension: "Movement",
        practice: "Notice whether attention or feeling shifts while the palace location stays recognisable.",
        pairing: "Observe movement within the place, qualities, intensity and time you have noticed.",
        example: "The reminder stays at the table while my feeling changes from tense to mixed."
      },
      {
        id: "octagon",
        name: "Octagon",
        dimension: "Direction",
        practice: "Notice where an experience draws your attention and choose where to direct it next.",
        pairing: "Give movement a direction while keeping your options open.",
        example: "My attention moves toward a mistake; I choose also to recall how I repaired it."
      },
      {
        id: "prism",
        name: "Triangular prism",
        dimension: "Felt tone",
        practice: "Notice whether experience feels pleasant, unpleasant, mixed, neutral or unclear.",
        pairing: "Include felt tone alongside the earlier dimensions without requiring a positive state.",
        example: "Remembering an apology feels uncomfortable and meaningful at the same time."
      },
      {
        id: "cube",
        name: "Cube",
        dimension: "Impulse",
        practice: "Notice an urge to act, withdraw, explain or continue. Consider whether following it would help.",
        pairing: "Connect felt tone with an impulse while preserving a choice of response.",
        example: "I want to abandon the task. I can choose a pause, a smaller step or help."
      },
      {
        id: "dodecahedron",
        name: "Dodecahedron",
        dimension: "Coherence",
        practice: "Consider how the event, feeling, interpretation and possible action fit together. Notice gaps without forcing a tidy story.",
        pairing: "Bring the earlier dimensions into a connected account that can still contain uncertainty.",
        example: "I value learning, feel frustrated, and can take a break before trying a different approach."
      },
      {
        id: "icosahedron",
        name: "Icosahedron",
        dimension: "Meaning",
        practice: "Choose a believable meaning supported by the event, and allow that meaning to change with experience.",
        pairing: "Let the connected account suggest a capacity or value without making it a fixed identity.",
        example: "This event shows that I have practised persistence; I can practise it again."
      },
      {
        id: "geodesic",
        name: "Geodesic sphere",
        dimension: "Confidence and uncertainty",
        practice: "Distinguish what you remember, what you infer and what remains unknown.",
        pairing: "Calibrate confidence in the meanings you draw from all the earlier dimensions.",
        example: "I remember making the call. I am less certain how the other person interpreted it."
      },
      {
        id: "sphere",
        name: "Sphere",
        dimension: "Responsiveness",
        practice: "Use what you have noticed to choose a response that fits the current situation, then learn from what happens.",
        pairing: "Bring the dimensions together in a flexible response: act, pause, ask, revise or seek support.",
        example: "A memory reminds me that I can ask for help; I choose one clear question for this situation."
      }
    ]
  };

  function cue(title, prompt, inhale, exhale, own, stop) {
    const item = { title, prompt, inhale, exhale, own };
    if (stop === "target" || (Number.isInteger(stop) && stop >= 0)) item.stop = stop;
    return item;
  }

  function stopNames(stops) {
    const source = Array.isArray(stops) && stops.length ? stops.slice(0, 12) : [
      { name: "Entrance" }, { name: "Table" }, { name: "Window" }
    ];
    return Array.from(source, function (stop, index) {
      const value = typeof stop === "string" ? stop :
        stop && typeof stop.name === "string" ? stop.name : "";
      return value.slice(0, 120).replace(/[\u0000-\u001f\u007f]/g, " ").trim() || "Stop " + (index + 1);
    });
  }

  function courseStep(mode, index, breaths, cues, overrides) {
    return Object.assign({}, mode.steps[index], { breaths, cues }, overrides || {});
  }

  function placeCues(kind) {
    if (kind === "extend") return [
      cue("Recall your familiar route", "Bring a route you already know to mind.", "Find the familiar entrance.", "Recall the way through.", "Bring the existing route to mind."),
      cue("Choose an extension point", "Choose where a new room or outdoor area could connect.", "Locate one existing stop.", "Imagine a way beyond it.", "Choose a clear connection to the new space."),
      cue("Imagine the doorway", "Give the connection a recognisable entrance.", "Find the new doorway.", "Notice one distinct feature.", "Make the doorway easy to recognise."),
      cue("Step into the new space", "Imagine the layout beyond the doorway.", "Notice the space ahead.", "Choose a simple layout.", "Let the new area have a simple, clear layout."),
      cue("Find the way back", "Mentally return through the doorway to the familiar route.", "Locate the way back.", "Reconnect with the familiar place.", "Retrace how the new space joins the familiar route.")
    ];
    if (kind === "imagined") return [
      cue("Choose a setting", "Imagine one setting for your palace.", "Bring a possible place to mind.", "Settle on one setting.", "Choose a setting without needing a perfect image."),
      cue("Create an entrance", "Give the palace a clear way in.", "Imagine the entrance.", "Notice its position.", "Make the entrance easy to find again."),
      cue("Set the layout", "Choose a simple arrangement of spaces beyond the entrance.", "Look into the imagined space.", "Decide how its parts connect.", "Choose a layout you could retrace."),
      cue("Add a landmark", "Give one part of the place a distinctive feature.", "Find one landmark.", "Notice its colour, shape or texture.", "Make one feature recognisable; vividness is optional."),
      cue("Retrace the entrance", "Return mentally to the entrance by the same route.", "Recall the way back.", "Find the entrance again.", "Check that the entrance and layout still fit together.")
    ];
    return [
      cue("Choose somewhere known", "Bring a comfortable, familiar place to mind.", "Recall a place you know.", "Settle on one place.", "Choose one familiar place to use."),
      cue("Find the entrance", "Locate the usual way into this place.", "Find the entrance.", "Notice where it sits.", "Find the place where your route begins."),
      cue("Notice a landmark", "Notice one recognisable feature near the entrance.", "Find a familiar feature.", "Notice one detail.", "Choose a feature that makes this place recognisable."),
      cue("Recall the layout", "Recall how the nearby parts of the place connect.", "Notice the space beyond the entrance.", "Recall the way through.", "Bring the familiar layout to mind."),
      cue("Return to the beginning", "Mentally retrace the route to its entrance.", "Follow the way back.", "Find the entrance again.", "Check that you can return to the starting point.")
    ];
  }

  function buildCourse(mode, kind, names) {
    const firstStops = names.slice(0, 3);
    const route = content.routes.find(item => item.id === kind);
    const routeCues = [];
    firstStops.forEach(function (name, index) {
      routeCues.push(
        cue("Find stop " + (index + 1), "Bring " + name + " to mind.", "Locate " + name + ".", "Notice where it sits.", "Find this location in your palace.", index),
        cue("Give this stop a feature", "Notice one detail that makes " + name + " distinct.", "Attend to this location.", "Notice a colour, texture or object.", "Choose one recognisable feature for this stop.", index),
        cue("Connect this stop", index === 0 ? "Begin your route here, at " + name + "." : "Notice how you reach " + name + " from " + firstStops[index - 1] + ".", "Notice where you arrived from.", "Keep this place in the route.", "Connect this location with its position in the route.", index)
      );
    });
    const retrievalCues = [
      cue("Step away briefly", "Notice the actual room around you before revisiting the palace.", "Notice your present surroundings.", "Let the palace image recede.", "Briefly return attention to your actual surroundings.")
    ];
    firstStops.forEach(function (name, index) {
      retrievalCues.push(cue("Revisit stop " + (index + 1), "Follow your route to " + name + ".", "Find this location.", "Notice what it brings to mind.", "Visit this stop without checking a written reminder.", index));
    });
    retrievalCues.push(
      cue("Return to your memory", "Return to the chosen stop and see what event comes to mind.", "Find your memory location.", "Let the event come to mind.", "Try retrieving the event before revealing a reminder.", "target"),
      cue("Recall what happened", "Recall one actual detail of the event.", "Notice a remembered detail.", "Keep it distinct from the symbol.", "Recall the event itself; the imagined symbol is its reminder.", "target"),
      cue("Notice its meaning now", "What does this event bring into view today?", "Consider what mattered.", "Leave its meaning open to revision.", "Notice a present meaning without needing a particular feeling.", "target")
    );

    return [
      courseStep(mode, 0, 3, [
        cue("Notice the room", "Notice one thing in your actual surroundings.", "Notice where you are.", "Allow yourself to arrive.", "Notice a nearby object or sound."),
        cue("Feel your support", "Notice contact with the chair or floor.", "Notice a point of contact.", "Let your posture settle.", "Choose a comfortable point of contact."),
        cue("Join the rhythm", "Let your breathing stay comfortable as the guide begins.", "Allow a comfortable breath in.", "Let the breath out finish naturally.", "Breathe naturally while the guide continues.")
      ]),
      courseStep(mode, 1, 5, placeCues(kind), { detail: route.placePrompt }),
      courseStep(mode, 2, 9, routeCues, {
        title: "Build your route",
        prompt: "Visit " + firstStops.length + " distinct " + (firstStops.length === 1 ? "stop" : "stops") + " in order.",
        detail: "The guide visits " + firstStops.join(", ") + ". Give each location one recognisable feature. You can leave locations empty."
      }),
      courseStep(mode, 3, 8, [
        cue("Choose a real moment", "Recall one specific, manageable event that matters to you.", "Bring a real moment to mind.", "Settle on one event.", "An ordinary moment of kindness, curiosity or persistence is enough.", "target"),
        cue("Locate the event", "Recall where and roughly when it happened.", "Notice the original setting.", "Recall its place in time.", "Recall the event's setting without inventing missing details.", "target"),
        cue("Recall the action", "What did you or someone else actually do?", "Notice one real action.", "Recall what followed.", "Keep your attention on what happened in this event.", "target"),
        cue("Notice what is here now", "Notice your present response to remembering it.", "Notice a feeling or sensation.", "Allow it to be mixed, quiet or unclear.", "The feeling now does not have to match the feeling then.", "target")
      ]),
      courseStep(mode, 4, 10, [
        cue("Find your chosen stop", "Return to the palace location that will hold this reminder.", "Locate your chosen stop.", "Notice its distinctive feature.", "Bring your memory location clearly to mind.", "target"),
        cue("Choose a reminder", "Choose an object or small scene that points to the event.", "Let a possible symbol come to mind.", "Choose one simple reminder.", "The symbol may be imagined; the event remains a real memory.", "target"),
        cue("Connect symbol and place", "Let the symbol interact with this palace location.", "Find the symbol at this stop.", "Imagine one interaction.", "For example, a notebook might open on the table.", "target"),
        cue("Link back to the event", "Let the symbol remind you of what actually happened.", "Notice the reminder.", "Recall the real event it points to.", "Keep invented imagery separate from the facts of the event.", "target"),
        cue("Choose a meaning for today", "What capacity, value or connection does the event suggest?", "Notice what mattered to you.", "Keep the meaning believable and revisable.", "A memory may show a capacity you have practised, without defining you completely.", "target")
      ]),
      courseStep(mode, 5, 7, retrievalCues),
      courseStep(mode, 6, 6, [
        cue("Name what you can practise", "Choose one capacity or value this event brings to mind.", "Recall what mattered.", "Choose one thing to practise.", "Choose a quality that feels credible to you.", "target"),
        cue("Find an opportunity", "Where could this be useful in your day?", "Notice a likely situation.", "Choose one opportunity.", "Connect the memory with an ordinary situation you may encounter."),
        cue("Make the action small", "Choose a manageable response within your control.", "Consider one small action.", "Make it practical.", "A question, a brief attempt or a considered pause can be enough."),
        cue("Choose the occasion", "Identify when or where you could try that action.", "Picture the occasion.", "Notice its cue.", "Choose a situation that will remind you to act."),
        cue("Form your intention", "Complete: When ___ happens, I will ___.", "Recall the situation.", "Connect it with your chosen action.", "Form one specific intention; the outcome can remain uncertain."),
        cue("Include the present", "Notice your actual surroundings alongside the intention you have chosen.", "Notice where you are now.", "Let attention include the room.", "Orient to the present while keeping your intention available.")
      ])
    ];
  }

  function recallCourse(mode, names) {
    const tour = [];
    names.forEach(function (name, index) {
      tour.push(
        cue("Find stop " + (index + 1), "Follow your route to " + name + ".", "Locate " + name + ".", "Notice its distinctive feature.", "Bring this location to mind before looking for a reminder.", index),
        cue("Try recalling", "What, if anything, does this location bring to mind?", "Attend to the location.", "Let a memory come to mind.", "Try recalling before revealing notes; an empty stop is fine.", index),
        cue("Recall one real detail", "If an event comes to mind, recall one thing that actually happened.", "Notice the remembered event.", "Recall a real detail.", "Keep the actual event distinct from an invented symbol.", index),
        cue("Keep what you found", "Notice what you could retrieve before the route continues.", "Notice what came to mind.", "Leave room for anything unclear.", "You can revisit an unclear reminder later.", index)
      );
    });
    return [
      courseStep(mode, 0, 3, [
        cue("Notice the present", "Notice your actual room before entering the palace.", "Notice your surroundings.", "Allow yourself to arrive.", "Choose a comfortable point of contact with the present."),
        cue("Choose your palace", "Bring the selected palace to mind.", "Recall its overall setting.", "Locate the beginning of its route.", "Bring a palace you have used before to mind."),
        cue("Find its entrance", "Locate the entrance and prepare to follow the familiar order.", "Find the entrance.", "Recall the first stop.", "Begin the route without revealing your reminders.", 0)
      ]),
      courseStep(mode, 1, 4 * names.length, tour, {
        detail: "The guide visits all " + names.length + " " + (names.length === 1 ? "stop" : "stops") + " in order. Try recalling before choosing Reveal reminder. Empty stops can stay empty."
      }),
      courseStep(mode, 2, 9, [
        cue("Choose one retrieved event", "Choose one event from your route to consider more closely.", "Recall a real event.", "Notice one concrete detail.", "Choose one memory that feels useful to consider now."),
        cue("Separate event and interpretation", "What happened, and what are you making of it today?", "Recall what you observed.", "Notice the meaning you are adding.", "Keep the event distinct from the interpretation you give it."),
        cue("Bring in the present", "Notice how this memory fits your situation now.", "Notice what is different today.", "Keep only the meaning that still fits.", "Let the memory add context without overriding your present experience.")
      ]),
      courseStep(mode, 3, 6, [
        cue("Consider what is useful", "What capacity, value or relationship could be useful to remember?", "Notice what the event offers.", "Leave aside what does not fit.", "You can decide that a memory is not relevant to the current situation."),
        cue("Choose a response", "Choose one manageable response for a real situation today.", "Notice an opportunity.", "Choose a small action.", "Form an intention you can try and later revise."),
        cue("Include your surroundings", "Notice the actual room with the memory's context in mind.", "Notice where you are now.", "Let attention include the room.", "Notice the present with whatever context was useful.")
      ])
    ];
  }

  function observeCourse(mode) {
    return [
      courseStep(mode, 0, 3, [
        cue("Let the image recede", "Let any palace scene move out of the foreground.", "Notice the present.", "Let the imagined scene recede.", "Bring attention back to your actual surroundings."),
        cue("Choose an anchor", "Notice a nearby sound, object or point of contact.", "Notice one comfortable anchor.", "Let attention rest there.", "Choose an external or bodily point of contact that feels comfortable."),
        cue("Stay with the present", "Notice this anchor as the rhythm continues.", "Notice it again.", "Give yourself time.", "Keep breathing comfortably while noticing the present.")
      ]),
      courseStep(mode, 1, 6, [
        cue("Notice one experience", "What sensation, feeling or thought is here now?", "Notice one experience.", "Allow it some space.", "Notice without searching for a special experience."),
        cue("Notice its qualities", "Notice one quality, such as texture, tone or clarity.", "Attend to one quality.", "Let it be as clear or faint as it is.", "A simple impression is enough."),
        cue("Leave naming optional", "You may use a simple word or leave the experience unnamed.", "Notice what is present.", "Let naming be optional.", "Mixed, quiet and unclear experiences all belong in the practice.")
      ]),
      courseStep(mode, 2, 12, [
        cue("Check for change", "Does the experience shift, remain or become less clear?", "Notice its current form.", "Allow its own course.", "Observe without needing a particular change."),
        cue("Allow what remains", "An experience may remain much as it was.", "Notice what is still present.", "Make room for it.", "Remaining the same is an observation, not a failure."),
        cue("Notice attention moving", "If attention has wandered, notice where it went.", "Notice the shift in attention.", "Return gently if you choose.", "You can return to the anchor without criticising the wandering."),
        cue("Recognise a thought", "If a thought is present, notice it as something occurring now.", "Notice the thought arriving.", "Let it be a thought you can observe.", "You do not have to settle its meaning during this observation."),
        cue("Include the surroundings", "Notice a nearby sound or object again.", "Notice the actual room.", "Let attention widen.", "Include your surroundings alongside the inner experience."),
        cue("Choose where to attend", "Stay with what is comfortable to observe, or return to your anchor.", "Notice your options.", "Choose where attention rests.", "You can pause or finish this exercise whenever you choose.")
      ]),
      courseStep(mode, 3, 3, [
        cue("Notice what would help", "Would action, rest, information, support or more time be useful?", "Notice what you need.", "Consider a fitting response.", "Consider what is useful in the actual situation."),
        cue("Choose one response", "Choose a manageable response without requiring the feeling to disappear.", "Notice an available choice.", "Choose one response.", "The feeling can remain while you choose what to do."),
        cue("Include your surroundings", "Notice the room alongside the response you are considering.", "Notice where you are.", "Let attention include the room.", "Orient to the room without needing to preserve or change the experience.")
      ])
    ];
  }

  function reflectCourse(mode) {
    return [
      courseStep(mode, 0, 4, [
        cue("Choose one situation", "Bring one specific, manageable situation to mind.", "Recall the situation.", "Settle on one event.", "Choose one event rather than several concerns at once."),
        cue("Keep to what happened", "What did you actually observe?", "Recall an observable detail.", "Set interpretations aside for a moment.", "Describe the event plainly, without filling in missing facts.")
      ]),
      courseStep(mode, 1, 4, [
        cue("Notice your response", "Notice your feelings about this situation.", "Notice how it affects you.", "Allow room for the feeling.", "The feeling is part of your experience, not a mistake to correct."),
        cue("Allow a mixed response", "There may be several feelings, or an unclear impression.", "Notice what else is present.", "Leave naming optional.", "A simple description is enough; you need not analyse every feeling.")
      ]),
      courseStep(mode, 2, 4, [
        cue("Find the conclusion", "What sentence or prediction is your mind offering?", "Notice the thought.", "Identify its main claim.", "Notice the conclusion attached to the event."),
        cue("Hold the conclusion open", "Treat this thought as something you can examine.", "Notice what it assumes.", "Allow its accuracy to remain open.", "It may be accurate, partly accurate or uncertain.")
      ]),
      courseStep(mode, 3, 6, [
        cue("Find supporting evidence", "What actual facts support the conclusion?", "Recall one relevant fact.", "Keep it specific.", "Give supporting evidence fair attention."),
        cue("Check what the fact establishes", "What does this fact show, and how far does it reach?", "Notice what is established.", "Avoid adding more than it shows.", "Separate a specific difficulty from a conclusion about your whole identity."),
        cue("Include real concerns", "Allow evidence that points to a genuine problem.", "Notice any justified concern.", "Let the facts remain part of the picture.", "The exercise does not require dismissing a real problem.")
      ]),
      courseStep(mode, 4, 6, [
        cue("Look for other facts", "What evidence limits the conclusion or gives another perspective?", "Recall an exception or relevant fact.", "Include it fairly.", "A real memory may add evidence; an imagined symbol is only a reminder."),
        cue("Consider another explanation", "Is there another explanation supported by what you know?", "Consider an alternative.", "Keep it grounded in evidence.", "Consider other explanations without inventing reassurance."),
        cue("Name what remains unknown", "What information do you not yet have?", "Notice an uncertainty.", "Allow it to remain unresolved.", "Distinguish what you know from what you would need to find out.")
      ]),
      courseStep(mode, 5, 6, [
        cue("Bring the evidence together", "Consider the supporting facts, limiting facts and unknowns together.", "Notice the whole picture.", "Give each part its proper weight.", "Let the interpretation fit the available evidence."),
        cue("Form a fair interpretation", "What realistic or neutral account can you believe?", "Consider a balanced sentence.", "Let it remain specific.", "A concern may be justified; a positive thought is not required."),
        cue("Keep it revisable", "Leave room for your interpretation to change with new information.", "Notice what could change your view.", "Keep the conclusion open to learning.", "You can hold a useful interpretation without treating it as a permanent identity.")
      ]),
      courseStep(mode, 6, 6, [
        cue("Choose a proportionate response", "What practical response fits what you now understand?", "Notice the available choices.", "Choose a manageable response.", "You might act, ask, set a boundary, seek support or allow more time."),
        cue("Connect it to an occasion", "Complete: When ___ happens, I will ___.", "Identify the situation.", "Connect it with your chosen action.", "Choose something within your control that you can try."),
        cue("Notice and orient", "Notice how you feel now and your actual surroundings.", "Notice your present response.", "Let attention include the room.", "A change in feeling is optional. Keep the present situation in view.")
      ])
    ];
  }

  // Counts are curriculum weights, not claims about a learning or health dose.
  // The controller may distribute a chosen session length across these stages.
  // Each cue is plain text. Stop addresses only direct attention; they do not
  // create reminders, reveal answers, or indicate that learning has occurred.
  function getCourse(modeId, routeKind, stops) {
    const mode = content.modes.find(item => item.id === modeId) || content.modes[0];
    const kind = content.routes.some(item => item.id === routeKind) ? routeKind : "familiar";
    const names = stopNames(stops);
    if (mode.id === "recall") return recallCourse(mode, names);
    if (mode.id === "observe") return observeCourse(mode);
    if (mode.id === "reflect") return reflectCourse(mode);
    return buildCourse(mode, kind, names);
  }

  content.getCourse = getCourse;
  return content;
});
;

/* Source: self-of-loci/core.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'self-of-loci-v1';
  const SHAPE_IDS = Object.freeze(['circle', 'half-circle', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'prism', 'cube', 'dodecahedron', 'icosahedron', 'geodesic', 'sphere']);
  const KINDS = Object.freeze(['familiar', 'extend', 'imagined']);
  const MODES = Object.freeze(['build', 'recall', 'observe', 'reflect']);
  const FREQUENCIES = Object.freeze([0, 1, 2, 3, 8, 10, 12]);
  const LIMITS = Object.freeze({ palaces: 30, stops: 12, name: 120, note: 4000, storedCharacters: 8000000 });
  const MAX_BREATH_SECONDS = Number.MAX_SAFE_INTEGER / 2000;
  const DEFAULT_SETTINGS = Object.freeze({
    shape: 'square', mode: 'build', minutes: 15, rhythm: 'paced',
    inhale: 5, exhale: 5, bell: true, ambient: true,
    frequency: 10, volume: 1, cycleFocus: true
  });
  let serial = 0;
  const seed = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  // Only own data properties are accepted: imported keys cannot supply a
  // prototype, and getters are never invoked while normalizing a model.
  function own(value, key) {
    if (!isRecord(value)) return undefined;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor && Object.prototype.hasOwnProperty.call(descriptor, 'value') ? descriptor.value : undefined;
  }

  function text(value, limit, fallback) {
    if (typeof value !== 'string') return fallback === undefined ? '' : fallback;
    // Plain text, not HTML. Callers render through textContent or input.value;
    // preserving literal <, > and & avoids corrupting the user's writing.
    return value.slice(0, limit).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  }

  function label(value, fallback) {
    return text(value, LIMITS.name).trim() || fallback;
  }

  function number(value, fallback, minimum, maximum, integer) {
    const candidate = typeof value === 'number' ? value :
      typeof value === 'string' && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(candidate)) return fallback;
    const bounded = Math.min(maximum, Math.max(minimum, candidate));
    return integer ? Math.floor(bounded) : bounded;
  }

  function choice(value, options, fallback) {
    return options.includes(value) ? value : fallback;
  }

  function id(prefix) {
    serial += 1;
    return prefix + '-' + seed + '-' + serial.toString(36);
  }

  function uniqueId(value, prefix, used) {
    let candidate = typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value) ? value : id(prefix);
    while (used.has(candidate)) candidate = id(prefix);
    used.add(candidate);
    return candidate;
  }

  function createStop(name) {
    return { id: id('stop'), name: label(name, 'New stop'), cue: '', event: '', meaning: '', action: '' };
  }

  function createPalace(kind, name) {
    return {
      id: id('palace'),
      name: label(name, 'My first place'),
      kind: choice(kind, KINDS, 'familiar'),
      stops: ['Entrance', 'Table', 'Window'].map(createStop)
    };
  }

  function createState() {
    const palace = createPalace();
    return {
      version: 2, palaces: [palace], activePalaceId: palace.id,
      settings: { ...DEFAULT_SETTINGS }, sessions: 0, lastPractised: null
    };
  }

  function normalizeSettings(input, legacy) {
    const boolean = key => typeof own(input, key) === 'boolean' ? own(input, key) : DEFAULT_SETTINGS[key];
    return {
      shape: choice(own(input, 'shape'), SHAPE_IDS, DEFAULT_SETTINGS.shape),
      mode: choice(own(input, 'mode'), MODES, DEFAULT_SETTINGS.mode),
      minutes: legacy ? 15 : number(own(input, 'minutes'), 15, 1, 180, true),
      rhythm: choice(own(input, 'rhythm'), ['paced', 'natural'], DEFAULT_SETTINGS.rhythm),
      inhale: number(own(input, 'inhale'), 5, 0.1, MAX_BREATH_SECONDS),
      exhale: number(own(input, 'exhale'), 5, 0.1, MAX_BREATH_SECONDS),
      bell: legacy ? true : boolean('bell'),
      ambient: legacy ? true : boolean('ambient'),
      frequency: legacy ? 10 : choice(number(own(input, 'frequency'), 10, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER), FREQUENCIES, 10),
      volume: legacy ? 1 : number(own(input, 'volume'), 1, 0, 1.5),
      cycleFocus: legacy ? true : boolean('cycleFocus')
    };
  }

  function normalizeStop(input, used, index) {
    return {
      id: uniqueId(own(input, 'id'), 'stop', used),
      name: label(own(input, 'name'), 'Stop ' + (index + 1)),
      cue: text(own(input, 'cue'), LIMITS.note),
      event: text(own(input, 'event'), LIMITS.note),
      meaning: text(own(input, 'meaning'), LIMITS.note),
      action: text(own(input, 'action'), LIMITS.note)
    };
  }

  function normalizePalace(input, used) {
    const palaceId = uniqueId(own(input, 'id'), 'palace', used);
    const entries = own(input, 'stops');
    const validStops = Array.isArray(entries) ? entries.filter(isRecord).slice(0, LIMITS.stops) : [];
    const stops = (validStops.length ? validStops : ['Entrance', 'Table', 'Window'].map(name => ({ name })))
      .map((stop, index) => normalizeStop(stop, used, index));
    return {
      id: palaceId,
      name: label(own(input, 'name'), 'My first place'),
      kind: choice(own(input, 'kind'), KINDS, 'familiar'),
      stops
    };
  }

  function normalizeState(input) {
    const entries = own(input, 'palaces');
    const validPalaces = Array.isArray(entries) ? entries.filter(isRecord).slice(0, LIMITS.palaces) : [];
    const used = new Set();
    const palaces = (validPalaces.length ? validPalaces : [{}]).map(palace => normalizePalace(palace, used));
    const requestedActive = own(input, 'activePalaceId');
    const savedDate = own(input, 'lastPractised');
    const timestamp = typeof savedDate === 'string' && savedDate.length <= 64 ? Date.parse(savedDate) : NaN;
    return {
      version: 2,
      palaces,
      activePalaceId: palaces.some(palace => palace.id === requestedActive) ? requestedActive : palaces[0].id,
      settings: normalizeSettings(own(input, 'settings'), own(input, 'version') === 1),
      sessions: number(own(input, 'sessions'), 0, 0, Number.MAX_SAFE_INTEGER, true),
      lastPractised: Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null
    };
  }

  // Restoring a backup replaces user work, so validate the entire saved
  // content before normalization. Recovery defaults suitable for localStorage
  // must never turn a malformed imported stop into an apparently valid blank.
  // The size limit applies to decoded JS characters, as it does when saving;
  // UTF-8 file bytes may legitimately exceed that number for Unicode notes.
  function parseBackup(source) {
    if (typeof source !== 'string') throw new Error('Choose a JSON backup file.');
    if (source.length > LIMITS.storedCharacters) throw new Error('This backup exceeds the supported text size.');
    let input;
    try { input = JSON.parse(source); }
    catch (error) { throw new Error('This file is not valid JSON.'); }
    if (!isRecord(input) || ![1, 2].includes(own(input, 'version'))) throw new Error('This backup has an unsupported or missing version.');
    const palaces = own(input, 'palaces');
    if (!Array.isArray(palaces) || palaces.length < 1 || palaces.length > LIMITS.palaces) {
      throw new Error('A backup must contain between 1 and ' + LIMITS.palaces + ' palaces.');
    }
    function checkText(value, limit, field, isName) {
      if (typeof value !== 'string') throw new Error(field + ' must be text.');
      if (value.length > limit) throw new Error(field + ' exceeds ' + limit + ' characters.');
      if (isName && !text(value, limit).trim()) throw new Error(field + ' must not be blank.');
    }
    palaces.forEach((palace, palaceIndex) => {
      const where = 'Palace ' + (palaceIndex + 1);
      if (!isRecord(palace)) throw new Error(where + ' is not a valid palace.');
      checkText(own(palace, 'name'), LIMITS.name, where + ' name', true);
      const stops = own(palace, 'stops');
      if (!Array.isArray(stops) || stops.length < 1 || stops.length > LIMITS.stops) {
        throw new Error(where + ' must contain between 1 and ' + LIMITS.stops + ' stops.');
      }
      stops.forEach((stop, stopIndex) => {
        const stopWhere = where + ', stop ' + (stopIndex + 1);
        if (!isRecord(stop)) throw new Error(stopWhere + ' is not a valid stop.');
        checkText(own(stop, 'name'), LIMITS.name, stopWhere + ' name', true);
        ['cue', 'event', 'meaning', 'action'].forEach(field => {
          checkText(own(stop, field), LIMITS.note, stopWhere + ' ' + field, false);
        });
      });
    });
    return normalizeState(input);
  }

  // Reads never write or erase storage. A blocked/malformed store gives the UI
  // a usable session plus an error, so it can show the actual persistence state.
  function readState(storage) {
    try {
      if (!storage || typeof storage.getItem !== 'function') throw new Error('Storage is unavailable.');
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === null || raw === undefined) {
        const state = createState();
        // Use the original metronome's rhythm for a first visit only. An older
        // or newer Self of Loci save always retains its own custom timing.
        try {
          const original = JSON.parse(storage.getItem('form-breath-timing-v1') || 'null');
          const inhale = own(original, 'inhaleSeconds'), exhale = own(original, 'exhaleSeconds');
          if ([inhale, exhale].every(value => Number.isFinite(value) && value >= 0.1 && value <= MAX_BREATH_SECONDS)) {
            state.settings.inhale = inhale;
            state.settings.exhale = exhale;
          }
        } catch (_) { /* A missing or invalid original preference is optional. */ }
        return { state };
      }
      if (typeof raw !== 'string' || raw.length > LIMITS.storedCharacters) throw new Error('Saved data is invalid.');
      const parsed = JSON.parse(raw);
      if (!isRecord(parsed)) throw new Error('Saved data is invalid.');
      const result = { state: normalizeState(parsed) };
      if (own(parsed, 'version') === 1) result.migrated = true;
      return result;
    } catch (error) {
      return { state: createState(), error: 'Saved palaces could not be read on this device.' };
    }
  }

  // Returns {ok:true} or {ok:false,error:string}; never mutates the supplied
  // state and never throws for unavailable or full browser storage.
  function writeState(storage, state) {
    try {
      if (!storage || typeof storage.setItem !== 'function') throw new Error('Storage is unavailable.');
      const serialized = JSON.stringify(normalizeState(state));
      if (serialized.length > LIMITS.storedCharacters) throw new Error('Saved data is too large.');
      storage.setItem(STORAGE_KEY, serialized);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: 'Your changes could not be saved on this device. Keep this page open or export a copy.' };
    }
  }

  // The nth form includes dimensions 0..n. This selects attention only: no
  // timer or focus change creates notes, changes a palace stop, or saves data.
  function focusIndex(shapeIndex, base, cycleIndex) {
    const count = number(shapeIndex, 0, 0, SHAPE_IDS.length - 1, true) + 1;
    const start = number(base, 0, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, true);
    const cycle = number(cycleIndex, 0, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, true);
    return (((start % count) + (cycle % count)) % count + count) % count;
  }

  function formatTime(seconds) {
    const total = number(seconds, 0, 0, Number.MAX_SAFE_INTEGER, true);
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  return Object.freeze({
    STORAGE_KEY, SHAPE_IDS, KINDS, MODES, FREQUENCIES, LIMITS, MAX_BREATH_SECONDS, DEFAULT_SETTINGS,
    createState, createPalace, createStop, normalizeState, parseBackup,
    readState, writeState, focusIndex, formatTime
  });
});
;

/* Source: self-of-loci/sequence.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociSequence = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function integer(value, fallback, minimum, maximum) {
    return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, Math.floor(value))) : fallback;
  }

  function courseSteps(course) {
    const steps = Array.isArray(course) ? course : course && course.steps;
    if (!Array.isArray(steps) || !steps.length || steps.some(step => !step || typeof step !== 'object' || Array.isArray(step))) {
      throw new TypeError('A guided course needs at least one valid step.');
    }
    return steps;
  }

  function cuesFor(step) {
    return Array.isArray(step.cues) && step.cues.length ? step.cues : [step];
  }

  function weightFor(step) {
    return Number.isFinite(step.breaths) && step.breaths > 0 ? step.breaths : 1;
  }

  // Reserve one complete cycle for every stage. Allocate the remaining cycles
  // by weight using largest remainders; equal remainders keep course order.
  function allocate(segments, totalCycles) {
    const total = integer(totalCycles, segments.length, segments.length, Number.MAX_SAFE_INTEGER);
    const maximum = Math.max(...segments.map(segment => segment.weight));
    const weights = segments.map(segment => segment.weight / maximum);
    const sum = weights.reduce((value, weight) => value + weight, 0);
    const available = total - segments.length;
    const shares = weights.map(weight => available * (weight / sum));
    const counts = shares.map(share => 1 + Math.floor(share));
    let remaining = total - counts.reduce((value, count) => value + count, 0);
    const order = shares.map((share, index) => ({ index, fraction: share - Math.floor(share) }))
      .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
    // Ordinary course sizes leave fewer than one spare cycle per stage. The
    // reverse correction also protects exact totals at very large numbers.
    for (let index = 0; remaining > 0; index++, remaining--) counts[order[index % order.length].index]++;
    for (let index = order.length - 1; remaining < 0; index--) {
      const target = order[(index % order.length + order.length) % order.length].index;
      if (counts[target] > 1) { counts[target]--; remaining++; }
    }
    return segments.map((segment, index) => ({ ...segment, cycles: counts[index] }));
  }

  function layout(segments) {
    let end = 0;
    const steps = segments.map(segment => {
      const start = end;
      end += segment.cycles;
      return { ...segment, start, end };
    });
    return { steps, totalCycles: end };
  }

  function createPlan(course, totalCycles) {
    const segments = courseSteps(course).map((step, stepIndex) => ({
      stepIndex, step, firstCue: 0, weight: weightFor(step)
    }));
    return layout(allocate(segments, totalCycles));
  }

  class Sequence {
    constructor(course, totalCycles) {
      this._course = courseSteps(course).slice();
      this._plan = createPlan(this._course, totalCycles);
      this._position = 0;
      this._lastCycle = 0;
      this._held = false;
    }

    frame() {
      const totalCycles = this._plan.totalCycles;
      const done = this._position >= totalCycles;
      const entry = this._plan.steps.find(step => this._position < step.end) || this._plan.steps[this._plan.steps.length - 1];
      const stepCycle = Math.min(entry.cycles, Math.max(0, this._position - entry.start));
      const cues = cuesFor(entry.step);
      const availableCues = cues.length - entry.firstCue;
      const activeCycle = Math.min(stepCycle, entry.cycles - 1);
      const relativeCue = entry.cycles >= availableCues
        ? activeCycle % availableCues
        : Math.floor(activeCycle * availableCues / entry.cycles);
      const cueIndex = Math.min(cues.length - 1, entry.firstCue + relativeCue);
      return {
        stepIndex: entry.stepIndex,
        stepCycle,
        stepCycles: entry.cycles,
        cueIndex,
        cue: cues[cueIndex],
        step: entry.step,
        position: this._position,
        totalCycles,
        done,
        held: this._held
      };
    }

    update(cycleIndex) {
      const next = integer(cycleIndex, this._lastCycle, 0, Number.MAX_SAFE_INTEGER);
      const delta = Math.max(0, next - this._lastCycle);
      // A restarted breathing clock establishes a new anchor. It never rewinds
      // the course, and held cycles are observed without accumulating a backlog.
      this._lastCycle = next;
      if (!this._held) this._position = Math.min(this._plan.totalCycles, this._position + delta);
      return this.frame();
    }

    hold(value) {
      this._held = value === true;
      return this.frame();
    }

    jump(stepIndex) {
      const index = integer(stepIndex, 0, 0, this._course.length - 1);
      // A manual jump starts at that stage's first prompt, including after a
      // previous retiming had shortened the remaining cue sequence.
      this._plan = layout(this._plan.steps.map(entry => ({
        ...entry, firstCue: entry.stepIndex >= index ? 0 : entry.firstCue
      })));
      this._position = this._plan.steps[index].start;
      return this.frame();
    }

    rebase(cycleIndex = 0) {
      this._lastCycle = integer(cycleIndex, 0, 0, Number.MAX_SAFE_INTEGER);
      return this.frame();
    }

    retime(remainingCycles) {
      const current = this.frame();
      const prefix = this._plan.steps.slice(0, current.stepIndex);
      const prefixCycles = prefix.reduce((sum, entry) => sum + entry.cycles, 0);
      const remaining = this._course.slice(current.stepIndex).map((step, relativeIndex) => {
        const firstCue = relativeIndex === 0 ? current.cueIndex : 0;
        const cueCount = cuesFor(step).length;
        return {
          stepIndex: current.stepIndex + relativeIndex,
          step,
          firstCue,
          weight: weightFor(step) * (cueCount - firstCue) / cueCount
        };
      });
      const budget = integer(remainingCycles, remaining.length, remaining.length, Number.MAX_SAFE_INTEGER - prefixCycles);
      this._plan = layout(prefix.concat(allocate(remaining, budget)));
      this._position = prefixCycles;
      // Keep _lastCycle: a caller can change the budget independently of the
      // clock. When the clock is restarted, explicitly call rebase(0).
      return this.frame();
    }
  }

  return Object.freeze({ createPlan, Sequence });
});
;

/* Source: self-of-loci/self-of-loci.js */
(function () {
  'use strict';

  const C = window.SelfLociCore;
  const D = window.SelfLociContent;
  const G = window.FormGeometry;
  const E = window.FormExercises;
  const Q = window.SelfLociSequence;
  const $ = id => document.getElementById(id);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const put = (id, value) => { const node = $(id); if (node.textContent !== String(value)) node.textContent = value; };
  const option = (value, label) => '<option value="' + escape(value) + '">' + escape(label) + '</option>';

  if (!C || !D || !G || !E || !Q) {
    put('timer-message', 'The practice could not load. Please refresh this page to try again.');
    return;
  }

  let storage = null;
  try { storage = window.localStorage; } catch (_) { /* A usable practice remains available without storage. */ }
  const loaded = C.readState(storage);
  let state = loaded.state;
  let savingBlocked = Boolean(loaded.error);
  let stepIndex = 0;
  let stopIndex = 0;
  let focus = 0;
  let focusBase = 0;
  let guidance = state.settings.mode === 'observe' ? 'signal' : 'loci';
  let memoryRevealed = false;
  let previousRecall = false;
  let clock = null;
  let snapshot = null;
  let ticker = null;
  let lastSoundPhase = null;
  let lastVisualPhase = null;
  let counted = false;
  let previewTimer = null;
  let soundAvailable = true;
  let course = [];
  let sequence = null;
  let guideFrame = null;
  let lastGuidePosition = null;
  let targetStopId = null;
  let guideHeld = false;
  let editingHold = false;
  let rhythmDirty = false;
  let bellAnimation = null;
  let bellCount = 0;
  let lastControlStatus = null;
  const presetVolumes = new Map([[state.settings.frequency, state.settings.volume]]);
  const audio = new E.ExerciseAudio({ onError: () => {
    soundAvailable = false;
    put('timer-message', 'Sound is unavailable in this browser right now. The visual metronome is still running; you can try Test bell again.');
  } });
  const testAudio = new E.ExerciseAudio({ onError: () => {
    put('timer-message', 'The test bell could not play. You can continue with the visual rhythm.');
  } });

  const currentPalace = () => state.palaces.find(p => p.id === state.activePalaceId) || state.palaces[0];
  const currentStop = () => currentPalace().stops[stopIndex] || currentPalace().stops[0];
  const currentMode = () => D.modes.find(mode => mode.id === state.settings.mode);
  const currentStep = () => course[stepIndex] || currentMode().steps[stepIndex];
  const currentCue = () => guideFrame && guideFrame.stepIndex === stepIndex ? guideFrame.cue : (currentStep().cues || [currentStep()])[0];
  const currentRoute = () => D.routes.find(route => route.id === currentPalace().kind);
  const shapeIndex = () => G.STAGE_IDS.indexOf(state.settings.shape);
  const isActive = () => snapshot && (snapshot.status === 'running' || snapshot.status === 'paused');
  const isRunning = () => snapshot && snapshot.status === 'running';
  const isRecall = () => state.settings.mode === 'recall' || (state.settings.mode === 'build' && currentStep().id === 'recall');
  const hasNote = stop => ['cue', 'event', 'meaning', 'action'].some(key => stop[key].trim());

  function refreshCourse() {
    course = D.getCourse(state.settings.mode, currentPalace().kind, currentPalace().stops);
    sequence = null; guideFrame = null; lastGuidePosition = null;
    stepIndex = Math.min(stepIndex, course.length - 1);
  }

  function previewFrame() {
    const cycles = Math.floor(state.settings.minutes * 60 / (state.settings.inhale + state.settings.exhale));
    const plan = Q.createPlan(course, cycles);
    const item = plan.steps[stepIndex];
    return { stepIndex, step: item.step, stepCycle: 0, stepCycles: item.cycles, cueIndex: 0, cue: item.step.cues[0], held: guideHeld };
  }

  function save(message) {
    if (savingBlocked) {
      put('save-status', 'This copy is kept for this visit only. Download a backup before leaving. Restore a backup or reload to use saved notes.');
      $('save-status').classList.add('storage-error');
      return;
    }
    const result = C.writeState(storage, state);
    $('save-status').classList.toggle('storage-error', !result.ok);
    put('save-status', result.ok ? (message || 'Saved in this browser. Download a backup to keep a separate copy.') : 'These changes could not be saved in this browser. Download a backup before leaving.');
  }

  function renderModes() {
    if (!isActive()) refreshCourse();
    $('practice-modes').innerHTML = D.modes.map(mode => '<button type="button" data-mode="' + mode.id + '" aria-pressed="' + (mode.id === state.settings.mode) + '"' + (isActive() ? ' disabled' : '') + '>' + escape(mode.label) + '</button>').join('');
    put('mode-description', currentMode().description);
  }

  function renderStep(moveFocus) {
    const mode = currentMode();
    stepIndex = Math.min(stepIndex, mode.steps.length - 1);
    const step = currentStep();
    const frame = guideFrame || previewFrame();
    const cue = frame.cue;
    const route = currentRoute();
    put('step-number', 'Step ' + (stepIndex + 1) + ' of ' + mode.steps.length + ' · ' + mode.label);
    put('step-title', cue.title || step.title);
    put('guide-progress', step.title + ' · ' + (state.settings.rhythm === 'paced' ? 'Breath ' : 'Timed prompt ') + Math.min(frame.stepCycle + 1, frame.stepCycles) + ' of ' + frame.stepCycles);
    put('step-prompt', cue.prompt || step.prompt);
    put('step-detail', mode.id === 'build' && step.id === 'place' ? route.placePrompt : mode.id === 'build' && step.id === 'route' ? route.routePrompt : step.detail);
    $('step-example').parentElement.hidden = !step.example;
    put('step-example', step.example || '');
    $('step-example').parentElement.open = false;
    $('step-dots').innerHTML = mode.steps.map((item, index) => '<button type="button" data-step="' + index + '" aria-label="Step ' + (index + 1) + ': ' + escape(item.title) + '" title="' + escape(item.title) + '"' + (index === stepIndex ? ' aria-current="step"' : '') + '></button>').join('');
    $('previous-step').disabled = stepIndex === 0;
    put('next-step', stepIndex === mode.steps.length - 1 ? 'Finish now' : 'Skip ahead');
    put('guide-hold', guideHeld ? 'Continue guide' : 'Stay here');
    $('guide-hold').setAttribute('aria-pressed', String(guideHeld));
    put('guide-status', editingHold ? 'Guidance is staying here while you edit. The breathing rhythm continues.' : guideHeld ? 'Staying with this instruction. Keep breathing normally; Continue guide resumes progression.' : isActive() ? 'Instructions advance automatically. Stay here gives you more time with an instruction.' : 'Start begins the bells, breathing rhythm and automatic guidance together.');
    renderCue();
    renderMemory();
    if (moveFocus) $('step-title').focus({ preventScroll: true });
  }

  function renderCue() {
    const step = currentCue();
    const paced = state.settings.rhythm === 'paced';
    const running = isRunning();
    const phase = (running || (snapshot && snapshot.status === 'paused')) && paced ? snapshot.breathPhase : 'own';
    put('cue-label', paced && isActive() ? (phase === 'inhale' ? 'Inhale' : 'Exhale') : 'At your pace');
    put('step-cue', step[phase]);
  }

  function labelPoint(index, count, svg) {
    const id = state.settings.shape;
    if (id === 'circle') return [50, 5];
    if (id === 'half-circle') return index === 0 ? [50, 2] : [50, 91];
    // Intersect a ray with the actual projected edges, as the original Signal
    // controller does, using the same unscaled shape viewport.
    const lines = [...svg.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/g)].map(match => match.slice(1).map(Number));
    const angle = -Math.PI / 2 + Math.PI * 2 * index / count;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let far = 0;
    for (const [x1, y1, x2, y2] of lines) {
      const ex = x2 - x1, ey = y2 - y1, denominator = dx * ey - dy * ex;
      if (Math.abs(denominator) < 1e-7) continue;
      const x = x1 - 120, y = y1 - 120;
      const distance = (x * ey - y * ex) / denominator;
      const along = (x * dy - y * dx) / denominator;
      if (distance > far && along >= -0.001 && along <= 1.001) far = distance;
    }
    const radius = far || 86;
    return [(120 + dx * radius - 24) / 192 * 100, (120 + dy * radius - 24) / 192 * 100];
  }

  function renderShape() {
    const index = shapeIndex();
    focus = C.focusIndex(index, focus, 0);
    const shape = D.shapes[index];
    $('shape-select').value = shape.id;
    $('shape-picker').querySelectorAll('[data-shape]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.shape === shape.id)));
    const svg = G.miniIcon(shape.id, 65);
    $('shape-stage').dataset.shape = shape.id;
    $('shape-art').innerHTML = svg;
    $('shape-art').querySelector('svg').setAttribute('viewBox', shape.id === 'half-circle' ? '24 59 192 106' : '24 24 192 192');
    const dimensions = E.BODY_STEPS.slice(0, index + 1);
    $('shape-labels').innerHTML = dimensions.map((dimension, i) => {
      const point = labelPoint(i, dimensions.length, svg);
      return '<button type="button" class="shape-label signal-shape-label" data-focus="' + i + '" style="left:' + point[0].toFixed(2) + '%;top:' + point[1].toFixed(2) + '%" aria-label="' + escape(dimension.label) + '" title="' + escape(dimension.label) + '" aria-pressed="' + (focus === i) + '">' + escape(dimension.label) + '</button>';
    }).join('');
    $('dimension-select').innerHTML = dimensions.map((dimension, i) => option(i, (i + 1) + '. ' + dimension.label)).join('');
    put('shape-caption', String(index + 1).padStart(2, '0') + ' / ' + shape.name);
    put('shape-count', dimensions.length + (dimensions.length === 1 ? ' quality to explore' : ' qualities to explore'));
    $('original-practice-link').href = '../#practice/' + shape.id;
    renderDimension();
  }

  function renderDimension() {
    const shape = D.shapes[focus];
    const original = E.BODY_STEPS[focus];
    put('dimension-pair', shape.name + ' · ' + String(focus + 1).padStart(2, '0'));
    put('dimension-title', original.label);
    put('dimension-prompt', guidance === 'loci' ? shape.practice : original.prompt);
    $('dimension-questions').hidden = guidance !== 'signal';
    $('dimension-questions').innerHTML = guidance === 'signal' ? original.questions.map(question => '<li>' + escape(question) + '</li>').join('') : '';
    put('dimension-pairing', guidance === 'loci' ? shape.pairing : original.pairing);
    put('dimension-example', 'Example · ' + (guidance === 'loci' ? shape.example : original.example));
    $('dimension-select').value = String(focus);
    $('shape-labels').querySelectorAll('[data-focus]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.focus) === focus)));
    $('loci-guidance').setAttribute('aria-pressed', String(guidance === 'loci'));
    $('signal-guidance').setAttribute('aria-pressed', String(guidance === 'signal'));
  }

  function selectFocus(value) {
    focus = C.focusIndex(shapeIndex(), value, 0);
    focusBase = focus - (snapshot ? snapshot.breathCycleIndex : 0);
    renderDimension();
  }

  function selectShape(id) {
    if (!G.STAGE_IDS.includes(id) || id === state.settings.shape) return;
    if (isActive()) endTimer();
    clock = null; snapshot = null; sequence = null; guideFrame = null;
    lastGuidePosition = null; guideHeld = false; editingHold = false;
    state.settings.shape = id;
    focus = 0; focusBase = 0; stepIndex = 0;
    refreshCourse();
    renderShape();
    renderStep(false);
    resetTimerDisplay();
    $('completion').hidden = true;
    put('timer-message', 'Shape selected. Choose your rhythm, then Start the practice.');
    save();
  }

  function rhythmValue() {
    if (state.settings.rhythm === 'natural') return 'natural';
    const pair = state.settings.inhale + '-' + state.settings.exhale;
    return ['5-5', '4-6', '4-4'].includes(pair) ? pair : 'custom';
  }

  function renderSettings() {
    const s = state.settings;
    const draft = rhythmDirty ? { rhythm: $('breathing-rhythm').value, inhale: $('inhale-seconds').value, exhale: $('exhale-seconds').value } : null;
    if (!$('session-length').querySelector('option[value="' + s.minutes + '"]')) $('session-length').insertAdjacentHTML('beforeend', option(s.minutes, s.minutes + ' minutes'));
    $('session-length').value = String(s.minutes);
    $('breathing-rhythm').value = rhythmValue();
    $('inhale-seconds').value = s.inhale;
    $('exhale-seconds').value = s.exhale;
    $('inhale-seconds').disabled = s.rhythm === 'natural';
    $('exhale-seconds').disabled = s.rhythm === 'natural';
    $('cycle-focus').checked = s.cycleFocus;
    $('cycle-focus').disabled = s.rhythm === 'natural';
    put('rhythm-note', s.rhythm === 'natural' ? 'Breathe naturally. Timed instructions advance every ' + (s.inhale + s.exhale) + ' seconds.' : s.cycleFocus ? 'Each full breath advances the instruction and the selected quality.' : 'Instructions advance each breath; your chosen quality stays selected.');
    $('bell-enabled').checked = s.bell;
    $('ambient-enabled').checked = s.ambient;
    $('ambient-frequency').value = String(s.frequency);
    $('bell-volume').value = String(s.volume);
    put('volume-output', Math.round(s.volume * 100) + '%');
    put('quick-bell-text', s.bell ? 'Bell on' : 'Bell off');
    $('quick-bell').setAttribute('aria-pressed', String(s.bell));
    $('quick-bell').setAttribute('aria-label', s.bell ? 'Mute bell sound' : 'Enable bell sound');
    $('quick-bell').title = s.bell ? 'Mute bell sound' : 'Enable bell sound';
    put('sound-status', (s.bell ? 'Bell on' : 'Bell off') + ' · ' + (s.ambient ? 'Ambient on' : 'Ambient off'));
    rhythmDirty = false;
    $('apply-rhythm').disabled = true;
    if (draft) {
      $('breathing-rhythm').value = draft.rhythm;
      $('inhale-seconds').value = draft.inhale;
      $('exhale-seconds').value = draft.exhale;
      $('inhale-seconds').disabled = draft.rhythm === 'natural';
      $('exhale-seconds').disabled = draft.rhythm === 'natural';
      rhythmDirty = true;
      $('apply-rhythm').disabled = false;
    }
    if (!snapshot) put('session-time', C.formatTime(s.minutes * 60));
    renderCue();
  }

  function clearPreview() {
    if (previewTimer !== null) window.clearTimeout(previewTimer);
    previewTimer = null;
    testAudio.stop();
  }

  function startAudio() {
    clearPreview();
    const s = state.settings;
    if (!s.bell && !s.ambient) { audio.stop(); return; }
    soundAvailable = true;
    const started = audio.start({ frequency: s.ambient ? s.frequency : 0, bellVolume: s.bell ? s.volume : 0 });
    if (!started) {
      soundAvailable = false;
      put('timer-message', 'Sound is unavailable in this browser. You can continue with the visual metronome.');
    }
  }

  function soundPhase(phase, phaseIndex) {
    if (!state.settings.bell || !soundAvailable) return;
    if (audio.cue(phase === 'inhale', state.settings.rhythm === 'paced')) {
      bellCount++;
      $('quick-bell').dataset.bellCount = String(bellCount);
      $('quick-bell').dataset.bellPhase = phase;
      $('quick-bell').classList.remove('is-ringing');
      void $('quick-bell').offsetWidth;
      $('quick-bell').classList.add('is-ringing');
      if (bellAnimation !== null) window.clearTimeout(bellAnimation);
      bellAnimation = window.setTimeout(() => { $('quick-bell').classList.remove('is-ringing'); bellAnimation = null; }, 650);
      lastSoundPhase = phaseIndex;
    }
  }

  function syncActiveControls() {
    const status = snapshot ? snapshot.status : 'idle';
    if (status === lastControlStatus) return;
    lastControlStatus = status;
    const active = Boolean(isActive());
    $('practice-modes').querySelectorAll('button').forEach(button => { button.disabled = active; });
    $('palace-select').disabled = active;
    $('place-kind').disabled = active;
    $('palace-name').disabled = active;
    $('new-palace').disabled = active || state.palaces.length >= C.LIMITS.palaces;
    $('add-stop').disabled = active || currentPalace().stops.length >= C.LIMITS.stops;
    $('delete-palace').disabled = active;
    $('stop-editors').querySelectorAll('input,button').forEach(input => { input.disabled = active || (input.tagName === 'BUTTON' && currentPalace().stops.length === 1); });
  }

  function applyGuideFrame(frame) {
    guideFrame = frame;
    const key = [frame.position, frame.stepIndex, frame.cueIndex, frame.stepCycles, frame.held, editingHold].join(':');
    if (key === lastGuidePosition) return;
    const oldStep = stepIndex;
    stepIndex = frame.stepIndex;
    const target = frame.cue.stop === 'target'
      ? currentPalace().stops.findIndex(stop => stop.id === targetStopId)
      : Number.isInteger(frame.cue.stop) ? frame.cue.stop : -1;
    if (!editingHold && target >= 0 && target < currentPalace().stops.length && target !== stopIndex) {
      stopIndex = target;
      memoryRevealed = false;
      $('notes-panel').open = false;
      renderStops();
    }
    if (oldStep !== stepIndex) memoryRevealed = false;
    lastGuidePosition = key;
    renderStep(false);
  }

  function onTick(next) {
    snapshot = next;
    const running = next.status === 'running';
    const paced = state.settings.rhythm === 'paced';
    const paused = next.status === 'paused';
    put('session-status', running ? 'Practising' : paused ? 'Paused' : next.status === 'completed' ? 'Time complete' : next.status === 'ended' ? 'Ended' : 'Ready');
    put('session-time', C.formatTime(Math.ceil(next.remainingSeconds)));
    $('session-progress').value = next.progress;
    $('session-length').disabled = running || paused;
    $('timer-end').disabled = !running && !paused;
    put('timer-toggle', running ? 'Pause' : paused ? 'Resume' : 'Start');
    put('orb-label', running ? (paced ? (next.breathPhase === 'inhale' ? 'Inhale' : 'Exhale') : 'Your rhythm') : paused ? 'Resume' : 'Start');
    put('orb-detail', (running || paused) && paced ? (paused ? (next.breathPhase === 'inhale' ? 'Inhale · ' : 'Exhale · ') : '') + next.breathRemaining.toFixed(1) + ' seconds' : running ? 'Breathe naturally' : paused ? 'Practice paused' : '');
    $('breath-orb').setAttribute('aria-label', running ? 'Pause practice' : paused ? 'Resume practice' : 'Start practice');
    const scale = (running || paused) ? paced
      ? 1 + 0.18 * (next.breathPhase === 'inhale' ? next.breathProgress : 1 - next.breathProgress)
      : 1 + 0.18 * ((1 - Math.cos(next.elapsedSeconds * Math.PI / 6)) / 2)
      : 1;
    $('breath-orb').style.setProperty('--breath-scale', scale.toFixed(4));
    if (sequence) applyGuideFrame(sequence.update(next.breathCycleIndex));
    if (running && paced && state.settings.cycleFocus) {
      const nextFocus = C.focusIndex(shapeIndex(), focusBase, next.breathCycleIndex);
      if (focus !== nextFocus) { focus = nextFocus; renderDimension(); }
    }
    const phaseKey = next.status + '-' + (paced ? next.breathPhaseIndex : 'natural-' + next.breathCycleIndex);
    if (phaseKey !== lastVisualPhase) { lastVisualPhase = phaseKey; renderCue(); }
    if (running && next.breathPhaseIndex !== lastSoundPhase) {
      lastSoundPhase = next.breathPhaseIndex;
      if (paced) soundPhase(next.breathPhase, next.breathPhaseIndex);
    }
    syncActiveControls();
  }

  function stopTicker() {
    if (ticker !== null) window.clearInterval(ticker);
    ticker = null;
  }

  function startTicker() {
    stopTicker();
    ticker = window.setInterval(() => clock && clock.tick(), 50);
  }

  function timerComplete(finalState) {
    if (finalState && snapshot !== finalState) onTick(finalState);
    stopTicker();
    clearPreview();
    if (state.settings.bell && soundAvailable) audio.complete(); else audio.stop();
    finishPractice(true);
    put('timer-message', guideFrame && !guideFrame.done ? 'Your interval is complete. You can return to this instruction or start another practice.' : 'Guided practice complete. Rest in your own rhythm.');
    $('session-length').disabled = false;
  }

  function toggleTimer() {
    if (!isRunning() && rhythmDirty) {
      applyDraftTiming();
      if (rhythmDirty) return;
    }
    $('completion').hidden = true;
    if (isRunning()) {
      clock.pause(); stopTicker(); clearPreview(); audio.stop();
      put('timer-message', 'Paused. Your step, location and breathing phase are kept for when you resume.');
      return;
    }
    if (snapshot && snapshot.status === 'paused') {
      lastSoundPhase = null;
      startAudio(); clock.resume(); startTicker();
    } else {
      refreshCourse();
      focus = 0; focusBase = 0; stepIndex = 0;
      guideHeld = false; editingHold = false; counted = false;
      targetStopId = currentStop().id;
      const cycleSeconds = state.settings.inhale + state.settings.exhale;
      const duration = Math.max(state.settings.minutes * 60, course.length * cycleSeconds);
      sequence = new Q.Sequence(course, Math.floor(duration / cycleSeconds));
      guideFrame = sequence.frame();
      lastGuidePosition = null;
      lastSoundPhase = null;
      lastVisualPhase = null;
      clock = new E.ExerciseClock({ exercise: 'body', duration, inhaleSeconds: state.settings.inhale, exhaleSeconds: state.settings.exhale, onTick, onComplete: timerComplete });
      renderDimension();
      startAudio(); clock.start(); startTicker();
    }
    if (soundAvailable) put('timer-message', state.settings.rhythm === 'natural' ? 'Breathe naturally. Timed prompts guide the practice automatically; the bell marks the end of the interval.' : 'Bells mark inhale and exhale. Each full breath advances the guidance automatically.');
  }

  function endTimer() {
    stopTicker(); clearPreview();
    if (clock) clock.end();
    audio.stop();
    $('session-length').disabled = false;
    syncActiveControls();
  }

  function redistributeRemainingGuide(at) {
    if (!clock || !sequence) return;
    const current = at || clock.snapshot();
    if (current.status !== 'running' && current.status !== 'paused') return;
    sequence.update(current.breathCycleIndex);
    const cycleSeconds = clock.inhaleSeconds + clock.exhaleSeconds;
    const phaseElapsed = (current.breathPhase === 'exhale' ? clock.inhaleSeconds : 0) + current.breathProgress * current.breathDuration;
    // A skip or released hold keeps the current breathing phase. Count the
    // actual upcoming cycle boundaries, including the rest of this cycle.
    const available = (current.remainingSeconds + phaseElapsed) / cycleSeconds;
    const tolerance = Math.max(1, available) * Number.EPSILON * 8;
    sequence.retime(Math.floor(available + tolerance));
    guideFrame = sequence.frame();
    lastGuidePosition = null;
    const remaining = guideFrame.totalCycles - guideFrame.position;
    // Only extend when the remaining stages cannot each receive a cycle.
    // Both the duration and the guide use this same clock-cycle boundary.
    clock.duration = Math.max(clock.duration, current.elapsedSeconds - phaseElapsed + remaining * cycleSeconds);
    applyGuideFrame(guideFrame);
  }

  function setTiming(inhale, exhale, rhythm) {
    if (!E.validBreathTiming(inhale, exhale) || inhale > C.MAX_BREATH_SECONDS || exhale > C.MAX_BREATH_SECONDS) {
      put('timer-message', 'Enter a finite duration of at least 0.1 seconds for both inhale and exhale.');
      return;
    }
    const changed = inhale !== state.settings.inhale || exhale !== state.settings.exhale;
    const rhythmChanged = rhythm !== state.settings.rhythm;
    state.settings.inhale = inhale;
    state.settings.exhale = exhale;
    state.settings.rhythm = rhythm;
    rhythmDirty = false;
    if (clock && (changed || rhythmChanged)) {
      const before = clock.snapshot();
      focusBase = focus;
      if (sequence && isActive()) {
        sequence.update(before.breathCycleIndex);
        sequence.retime(Math.floor(before.remainingSeconds / (inhale + exhale)));
        sequence.rebase(0);
        guideFrame = sequence.frame();
        lastGuidePosition = null;
        // Preserve enough complete cycles to visit every remaining stage.
        const remaining = guideFrame.totalCycles - guideFrame.position;
        clock.duration = Math.max(clock.duration, before.elapsedSeconds + remaining * (inhale + exhale));
      }
      const restarted = changed ? clock.setBreathTiming(inhale, exhale) : clock.restartBreath();
      if (sequence && (restarted.status === 'running' || restarted.status === 'paused')) {
        const remaining = guideFrame.totalCycles - guideFrame.position;
        // Restarting updates active elapsed time before anchoring its inhale.
        // Use that actual anchor so the final full cycle cannot be cut short
        // by time spent between the earlier snapshot and the restart itself.
        clock.duration = Math.max(clock.duration, restarted.elapsedSeconds + remaining * (inhale + exhale));
      }
    }
    lastVisualPhase = null;
    renderSettings();
    if (clock) clock.tick();
    save();
    try { if (storage) storage.setItem('form-breath-timing-v1', JSON.stringify({ inhaleSeconds: inhale, exhaleSeconds: exhale })); } catch (_) {}
    if (!clock) renderStep(false);
    put('timer-message', rhythm === 'natural' ? 'Your own rhythm selected. Prompts advance on the displayed timing, without counting your actual breaths.' : 'Rhythm applied. A new inhale begins; the guide continues from the current instruction.');
  }

  function changeSound(confirmBell) {
    renderSettings(); save();
    if (isRunning()) {
      startAudio();
      if (confirmBell && state.settings.bell && soundAvailable && state.settings.rhythm === 'paced') soundPhase(snapshot.breathPhase, snapshot.breathPhaseIndex);
    } else { clearPreview(); audio.stop(); }
  }

  function renderPalaceList() {
    $('palace-select').innerHTML = state.palaces.map(palace => option(palace.id, palace.name)).join('');
    $('palace-select').value = currentPalace().id;
  }

  function renderStops() {
    const palace = currentPalace();
    stopIndex = Math.min(stopIndex, palace.stops.length - 1);
    $('palace-stops').innerHTML = palace.stops.map((stop, index) => '<button type="button" class="palace-stop" data-stop="' + index + '" aria-pressed="' + (index === stopIndex) + '" aria-label="Stop ' + (index + 1) + ': ' + escape(stop.name) + '"><span class="stop-number">' + String(index + 1).padStart(2, '0') + '</span><span class="stop-title">' + escape(stop.name) + '</span>' + (hasNote(stop) ? '<span class="stop-mark" aria-label="Has a saved reminder">◦</span>' : '') + '</button>').join('');
    put('current-stop-label', 'Stop ' + (stopIndex + 1) + ' of ' + palace.stops.length + ' · ' + currentStop().name);
  }

  function renderMemory() {
    const stop = currentStop();
    const recall = isRecall();
    if (recall !== previousRecall) { memoryRevealed = false; $('notes-panel').open = false; }
    previousRecall = recall;
    $('recall-instruction').hidden = !recall;
    $('reveal-reminder').hidden = !recall;
    put('reveal-reminder', memoryRevealed ? 'Hide reminder' : 'Reveal reminder');
    $('notes-panel').hidden = recall && !memoryRevealed;
    $('memory-reveal').hidden = !recall || !memoryRevealed;
    for (const key of ['cue', 'event', 'meaning', 'action']) $('note-' + key).value = stop[key];
    renderRevealedMemory();
  }

  function renderRevealedMemory() {
    const stop = currentStop();
    if (isRecall() && memoryRevealed) {
      if (!hasNote(stop)) {
        $('memory-reveal').innerHTML = '<p>No written reminder at this stop yet. You can keep the practice in your mind or add a note below.</p>';
      } else {
        const entries = [['event', 'The event'], ['meaning', 'Meaning today'], ['action', 'Next action']];
        $('memory-reveal').innerHTML = '<h3>' + escape(stop.cue || 'Your reminder') + '</h3><dl>' + entries.filter(([key]) => stop[key]).map(([key, label]) => '<dt>' + label + '</dt><dd>' + escape(stop[key]) + '</dd>').join('') + '</dl>';
      }
    }
  }

  function renderRouteEditors() {
    $('palace-name').value = currentPalace().name;
    $('stop-editors').innerHTML = currentPalace().stops.map((stop, index) => '<div class="stop-editor"><label for="stop-name-' + index + '">Stop ' + (index + 1) + '<input id="stop-name-' + index + '" data-stop-name="' + index + '" type="text" maxlength="120" value="' + escape(stop.name) + '"></label><button type="button" data-remove-stop="' + index + '" aria-label="Remove stop ' + (index + 1) + '" title="Remove this stop"' + (currentPalace().stops.length === 1 ? ' disabled' : '') + '>×</button></div>').join('');
    $('add-stop').disabled = currentPalace().stops.length >= C.LIMITS.stops;
    $('new-palace').disabled = state.palaces.length >= C.LIMITS.palaces;
  }

  function renderPalace() {
    if (!isActive()) refreshCourse();
    renderPalaceList();
    $('place-kind').value = currentPalace().kind;
    put('route-description', currentRoute().description);
    put('practice-place', currentPalace().name + ' · ' + currentRoute().label);
    renderStops(); renderMemory(); renderRouteEditors();
  }

  function chooseMode(id) {
    if (isActive()) return;
    if (!D.modes.some(mode => mode.id === id)) return;
    state.settings.mode = id;
    guidance = id === 'observe' ? 'signal' : 'loci';
    stepIndex = 0; memoryRevealed = false; counted = false;
    $('completion').hidden = true;
    renderModes(); renderDimension(); renderStep(true); save();
  }

  function finishPractice(timed) {
    if (!timed) endTimer();
    if (!counted) { state.sessions++; state.lastPractised = new Date().toISOString(); counted = true; save(); }
    const messages = {
      build: 'Your practice interval has ended. If you placed a memory, revisit its location next time. Choose one manageable action to carry into your day, or return to a stage you want to explore further.',
      recall: 'Notice what you could retrieve and what you might revisit. Keep the event separate from its meaning today, and choose a response that fits your situation.',
      observe: 'Return to the room around you. You can remember the observation skill without needing to preserve or change the feeling you just noticed.',
      reflect: 'Keep the interpretation that best fits the available evidence, and choose a useful response. You can revise it when more information arrives.'
    };
    put('completion-message', messages[state.settings.mode]);
    put('completion-title', timed && guideFrame && guideFrame.done ? 'Guided practice complete' : 'Carry one small thing forward.');
    $('completion').hidden = false;
    $('completion-title').focus();
    put('timer-message', 'Practice finished. Your palace and any notes remain available below.');
  }

  function moveStep(index) {
    stepIndex = Math.max(0, Math.min(currentMode().steps.length - 1, index));
    if (sequence) {
      const current = clock ? clock.snapshot() : null;
      if (current) sequence.update(current.breathCycleIndex);
      guideFrame = sequence.jump(stepIndex);
      if (current && (current.status === 'running' || current.status === 'paused')) redistributeRemainingGuide(current);
      else {
        lastGuidePosition = null;
        applyGuideFrame(guideFrame);
      }
    } else guideFrame = null;
    memoryRevealed = false;
    $('completion').hidden = true;
    renderStep(true);
  }

  function downloadBackup() {
    const backup = JSON.stringify(C.normalizeState(state), null, 2);
    const url = URL.createObjectURL(new Blob([backup], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'self-of-loci-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function restoreBackup(file) {
    if (!file) return;
    try {
      if (file.size > C.LIMITS.storedCharacters * 4) throw new Error('This file is too large.');
      const restored = C.parseBackup(await file.text());
      if (!window.confirm('Restore ' + restored.palaces.length + ' palace(s) from this backup? This replaces the palaces currently open here. Download your current backup first if you want to keep both.')) return;
      endTimer(); clock = null; snapshot = null; sequence = null; guideFrame = null;
      state = restored; savingBlocked = false;
      stepIndex = 0; stopIndex = 0; focus = 0; focusBase = 0; counted = false; memoryRevealed = false;
      renderModes(); renderSettings(); renderShape(); renderPalace(); renderStep(false);
      resetTimerDisplay(); save('Backup restored and saved in this browser.');
      $('completion').hidden = true;
    } catch (error) {
      put('save-status', 'Could not restore the backup. ' + (error instanceof SyntaxError ? 'Choose a valid Self of Loci JSON file.' : error.message));
      $('save-status').classList.add('storage-error');
    } finally { $('import-file').value = ''; }
  }

  function resetTimerDisplay() {
    put('session-status', 'Ready');
    put('session-time', C.formatTime(state.settings.minutes * 60));
    put('timer-toggle', 'Start');
    put('orb-label', 'Start'); put('orb-detail', '');
    $('breath-orb').setAttribute('aria-label', 'Start practice');
    $('breath-orb').style.setProperty('--breath-scale', '1');
    $('session-progress').value = 0;
    $('timer-end').disabled = true; $('session-length').disabled = false;
    renderCue();
    syncActiveControls();
  }

  function updateHold() {
    if (sequence) {
      const wasHeld = sequence.frame().held;
      const held = guideHeld || editingHold;
      // Freeze the visible instruction before consuming any late clock tick.
      // On release, consume held cycles while still held so none are replayed.
      if (held) sequence.hold(true);
      const current = clock && isActive() ? clock.snapshot() : null;
      if (current) sequence.update(current.breathCycleIndex);
      sequence.hold(held);
      if (wasHeld && !held && current && (current.status === 'running' || current.status === 'paused')) redistributeRemainingGuide(current);
    }
    put('guide-hold', guideHeld ? 'Continue guide' : 'Stay here');
    $('guide-hold').setAttribute('aria-pressed', String(guideHeld));
    put('guide-status', editingHold ? 'Guidance is staying here while you edit. The breathing rhythm continues.' : guideHeld ? 'Staying with this instruction. Breathe normally; the session timer continues.' : isActive() ? 'Instructions advance automatically with each full breath.' : 'Start begins the bells, breathing rhythm and automatic guidance together.');
  }

  function applyDraftTiming() {
    setTiming(Number($('inhale-seconds').value), Number($('exhale-seconds').value), $('breathing-rhythm').value === 'natural' ? 'natural' : 'paced');
  }

  function markRhythmDraft() {
    rhythmDirty = true;
    $('apply-rhythm').disabled = false;
    put('timer-message', isActive() ? 'Edit both durations, then Apply rhythm to begin a new inhale. The current rhythm continues until you apply.' : 'Apply rhythm or press Start to use these durations.');
  }

  $('shape-select').innerHTML = D.shapes.map(shape => option(shape.id, shape.name)).join('');
  $('shape-picker').innerHTML = D.shapes.map((shape, index) => '<button type="button" class="shape-choice" data-shape="' + shape.id + '" aria-label="' + escape(shape.name) + '" title="' + escape(shape.name) + '" aria-pressed="false">' + G.miniIcon(shape.id, 36) + '<span aria-hidden="true">' + String(index + 1).padStart(2, '0') + '</span></button>').join('');
  $('shape-reference').innerHTML = D.shapes.map(shape => '<div><span>' + escape(shape.name) + '</span><span>' + escape(shape.dimension) + '</span></div>').join('');
  $('place-kind').innerHTML = D.routes.map(route => option(route.id, route.label)).join('');
  renderModes(); renderSettings(); renderShape(); renderPalace(); renderStep(false);
  if (loaded.error) {
    put('save-status', 'Saved notes could not be loaded. This visit will not overwrite them. Download any new notes before leaving, or restore a backup.');
    $('save-status').classList.add('storage-error');
  } else if (loaded.migrated) save('Metronome settings updated. Your palaces and reminders are preserved.');

  $('practice-modes').addEventListener('click', event => { const button = event.target.closest('[data-mode]'); if (button) chooseMode(button.dataset.mode); });
  $('shape-select').addEventListener('change', event => selectShape(event.target.value));
  $('shape-picker').addEventListener('click', event => { const button = event.target.closest('[data-shape]'); if (button) selectShape(button.dataset.shape); });
  $('shape-labels').addEventListener('click', event => { const button = event.target.closest('[data-focus]'); if (button) selectFocus(Number(button.dataset.focus)); });
  $('dimension-select').addEventListener('change', event => selectFocus(Number(event.target.value)));
  $('loci-guidance').addEventListener('click', () => { guidance = 'loci'; renderDimension(); });
  $('signal-guidance').addEventListener('click', () => { guidance = 'signal'; renderDimension(); });
  $('cycle-focus').addEventListener('change', event => {
    state.settings.cycleFocus = event.target.checked;
    focusBase = focus - (snapshot ? snapshot.breathCycleIndex : 0);
    renderSettings(); save();
  });
  $('step-dots').addEventListener('click', event => { const button = event.target.closest('[data-step]'); if (button) moveStep(Number(button.dataset.step)); });
  $('previous-step').addEventListener('click', () => moveStep(stepIndex - 1));
  $('next-step').addEventListener('click', () => stepIndex === currentMode().steps.length - 1 ? finishPractice() : moveStep(stepIndex + 1));
  $('guide-hold').addEventListener('click', () => { guideHeld = !guideHeld; updateHold(); });
  $('breath-orb').addEventListener('click', toggleTimer);
  $('timer-toggle').addEventListener('click', toggleTimer);
  $('timer-end').addEventListener('click', () => { endTimer(); put('timer-message', 'Interval ended. You can continue the guide at your own pace or start a new interval.'); });
  $('session-length').addEventListener('change', event => {
    state.settings.minutes = Number(event.target.value);
    if (!isActive()) { clock = null; snapshot = null; sequence = null; guideFrame = null; refreshCourse(); resetTimerDisplay(); renderStep(false); }
    save();
  });
  $('breathing-rhythm').addEventListener('change', event => {
    const value = event.target.value;
    if (value !== 'natural' && value !== 'custom') {
      const parts = value.split('-');
      $('inhale-seconds').value = parts[0]; $('exhale-seconds').value = parts[1];
    }
    $('inhale-seconds').disabled = value === 'natural';
    $('exhale-seconds').disabled = value === 'natural';
    markRhythmDraft();
    if (value === 'custom') $('inhale-seconds').focus();
  });
  for (const id of ['inhale-seconds', 'exhale-seconds']) $(id).addEventListener('input', () => { $('breathing-rhythm').value = 'custom'; markRhythmDraft(); });
  $('apply-rhythm').addEventListener('click', applyDraftTiming);
  $('bell-enabled').addEventListener('change', event => { state.settings.bell = event.target.checked; changeSound(state.settings.bell); });
  $('quick-bell').addEventListener('click', () => { state.settings.bell = !state.settings.bell; changeSound(state.settings.bell); });
  $('ambient-enabled').addEventListener('change', event => {
    state.settings.ambient = event.target.checked;
    if (state.settings.ambient && !state.settings.frequency) state.settings.frequency = 10;
    changeSound();
  });
  $('ambient-frequency').addEventListener('change', event => {
    presetVolumes.set(state.settings.frequency, state.settings.volume);
    state.settings.frequency = Number(event.target.value);
    state.settings.ambient = state.settings.frequency !== 0;
    state.settings.volume = presetVolumes.has(state.settings.frequency) ? presetVolumes.get(state.settings.frequency) : state.settings.frequency > 0 && state.settings.frequency < 5 ? 0.48 : 1;
    changeSound();
  });
  $('bell-volume').addEventListener('input', event => {
    state.settings.volume = Number(event.target.value);
    presetVolumes.set(state.settings.frequency, state.settings.volume);
    put('volume-output', Math.round(state.settings.volume * 100) + '%');
    audio.bellVolume = state.settings.bell ? state.settings.volume : 0;
  });
  $('bell-volume').addEventListener('change', () => save());
  $('test-bell').addEventListener('click', () => {
    clearPreview();
    if (state.settings.volume <= 0) { put('timer-message', 'Bell volume is at zero. Raise it to hear a test.'); return; }
    if (isRunning() && !soundAvailable) startAudio();
    if (testAudio.start({ frequency: 0, bellVolume: state.settings.volume })) {
      testAudio.preview();
      put('timer-message', 'Playing the inhale and exhale bells. Adjust the volume to suit your surroundings.');
      previewTimer = window.setTimeout(() => { previewTimer = null; testAudio.stop(); }, 4500);
    } else put('timer-message', 'Sound could not start. The visual practice remains available.');
  });
  $('palace-select').addEventListener('change', event => {
    state.activePalaceId = event.target.value; stopIndex = 0; memoryRevealed = false;
    $('notes-panel').open = false; renderPalace(); renderStep(false); save();
  });
  $('place-kind').addEventListener('change', event => { currentPalace().kind = event.target.value; refreshCourse(); put('route-description', currentRoute().description); put('practice-place', currentPalace().name + ' · ' + currentRoute().label); renderStep(false); save(); });
  $('new-palace').addEventListener('click', () => {
    if (state.palaces.length >= C.LIMITS.palaces) return;
    const kind = currentPalace().kind;
    const palace = C.createPalace(kind, (kind === 'imagined' ? 'Imagined palace ' : kind === 'extend' ? 'Extended place ' : 'My place ') + (state.palaces.length + 1));
    state.palaces.push(palace); state.activePalaceId = palace.id; stopIndex = 0; memoryRevealed = false;
    chooseMode('build'); renderPalace();
    $('palace-name').closest('details').open = true;
    $('palace-name').focus(); $('palace-name').select(); save();
  });
  $('palace-stops').addEventListener('click', event => {
    const button = event.target.closest('[data-stop]');
    if (!button) return;
    stopIndex = Number(button.dataset.stop); memoryRevealed = false; $('notes-panel').open = false;
    renderStops(); renderMemory(); renderStep(false);
  });
  $('reveal-reminder').addEventListener('click', () => { memoryRevealed = !memoryRevealed; renderMemory(); });
  for (const key of ['cue', 'event', 'meaning', 'action']) $('note-' + key).addEventListener('input', event => {
    currentStop()[key] = event.target.value;
    renderStops(); renderRevealedMemory(); save();
  });
  $('notes-panel').addEventListener('focusin', event => {
    if (!isActive() || !event.target.matches('input,textarea')) return;
    editingHold = true;
    updateHold();
  });
  $('notes-panel').addEventListener('focusout', event => {
    if ($('notes-panel').contains(event.relatedTarget)) return;
    editingHold = false;
    updateHold();
  });
  $('clear-reminder').addEventListener('click', () => {
    if (!hasNote(currentStop()) || !window.confirm('Clear the written reminder at this stop? The location stays in your route.')) return;
    for (const key of ['cue', 'event', 'meaning', 'action']) currentStop()[key] = '';
    renderStops(); renderMemory(); save();
  });
  $('palace-name').addEventListener('input', event => {
    currentPalace().name = event.target.value.trim() || 'Untitled palace';
    put('practice-place', currentPalace().name + ' · ' + currentRoute().label);
    renderPalaceList(); save();
  });
  $('stop-editors').addEventListener('input', event => {
    if (!event.target.matches('[data-stop-name]')) return;
    const index = Number(event.target.dataset.stopName);
    currentPalace().stops[index].name = event.target.value.trim() || 'Stop ' + (index + 1);
    renderStops();
    if (!isActive()) { refreshCourse(); renderStep(false); }
    save();
  });
  $('stop-editors').addEventListener('click', event => {
    const button = event.target.closest('[data-remove-stop]');
    if (!button || currentPalace().stops.length === 1) return;
    const index = Number(button.dataset.removeStop);
    if (hasNote(currentPalace().stops[index]) && !window.confirm('Remove this stop and its written reminder?')) return;
    const activeId = currentStop().id;
    currentPalace().stops.splice(index, 1);
    stopIndex = Math.max(0, currentPalace().stops.findIndex(stop => stop.id === activeId));
    memoryRevealed = false; renderPalace(); renderStep(false); save();
  });
  $('add-stop').addEventListener('click', () => {
    if (currentPalace().stops.length >= C.LIMITS.stops) return;
    currentPalace().stops.push(C.createStop('Stop ' + (currentPalace().stops.length + 1)));
    renderStops(); renderRouteEditors(); save();
    const input = $('stop-name-' + (currentPalace().stops.length - 1)); input.focus(); input.select();
  });
  $('delete-palace').addEventListener('click', () => {
    if (!window.confirm('Remove “' + currentPalace().name + '” and its reminders? Download a backup first if you want to keep it.')) return;
    state.palaces = state.palaces.filter(palace => palace.id !== state.activePalaceId);
    if (!state.palaces.length) state.palaces.push(C.createPalace());
    state.activePalaceId = state.palaces[0].id; stopIndex = 0; memoryRevealed = false;
    renderPalace(); renderStep(false); save();
  });
  $('practice-again').addEventListener('click', () => { counted = false; moveStep(0); $('practice').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  $('recall-next').addEventListener('click', () => { chooseMode('recall'); $('practice').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  $('export-notes').addEventListener('click', downloadBackup);
  $('import-notes').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', event => restoreBackup(event.target.files[0]));
  document.addEventListener('visibilitychange', () => {
    // Deliberately continue an intentional session when visibility changes.
    // The monotonic clock catches up once,
    // without replaying missed bells, if the browser throttles its UI timer.
    if (!document.hidden && isRunning()) clock.tick();
  });
  window.addEventListener('pagehide', () => {
    if (isRunning()) clock.pause();
    stopTicker(); clearPreview(); audio.destroy(); testAudio.destroy();
    if (bellAnimation !== null) window.clearTimeout(bellAnimation);
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted || !clock) return;
    onTick(clock.snapshot());
    if (snapshot.status === 'paused') put('timer-message', 'Practice paused while you left this page. Resume to continue from the same breath and instruction.');
  });
  window.addEventListener('storage', event => {
    if (event.key !== C.STORAGE_KEY || event.storageArea !== storage) return;
    savingBlocked = true;
    $('save-status').classList.add('storage-error');
    put('save-status', 'Another tab changed the saved notes. Download this copy if needed, then reload to use the latest saved version. This tab will not overwrite it.');
  });
})();
;

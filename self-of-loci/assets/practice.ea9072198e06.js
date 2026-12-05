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
      this.ambientVolume = Number.isFinite(Number(settings.ambientVolume)) ? Math.max(0, Math.min(1.5, Number(settings.ambientVolume))) : 1;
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
      const padScale = Math.max(0.0001, 1.8 * this.ambientVolume);
      envelope.gain.exponentialRampToValueAtTime(padScale, time + (delta ? 13 : 4.5));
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
      if (settings.ambientVolume !== undefined && Number.isFinite(Number(settings.ambientVolume))) {
        this.ambientVolume = Math.max(0, Math.min(1.5, Number(settings.ambientVolume)));
      }
      try {
        if (!this._context || this._context.state === 'closed') this._context = this._factory();
        if (!this._context) return false;
        this._enabled = true;
        return this._resumeAudio();
      } catch (error) { return this._fail(error); }
    }

    setAmbientVolume(value) {
      const clamped = Number.isFinite(Number(value)) ? Math.max(0, Math.min(1.5, Number(value))) : 1;
      this.ambientVolume = clamped;
      if (!this._context) return;
      const time = this._context.currentTime;
      const target = Math.max(0.0001, 1.8 * clamped);
      this._pads.forEach(group => {
        try {
          group.envelope.gain.cancelScheduledValues(time);
          group.envelope.gain.setValueAtTime(Math.max(group.envelope.gain.value, 0.0001), time);
          group.envelope.gain.linearRampToValueAtTime(target, time + 0.35);
        } catch (_) {}
      });
    }

    cue(inhale, breathingCue = true) {
      if (this.bellVolume <= 0) return false;
      // The lower-pitched exhale needs extra gain to be clearly audible on small speakers.
      const peak = !inhale && breathingCue ? 0.16 : 0.08;
      return this._whenReady(() => this._bowl(inhale ? 392 : 293.66, peak, 3.3));
    }

    transition() {
      if (this.bellVolume <= 0) return false;
      return this._whenReady(() => {
        if (!this._bowl(392, 0.075, 2.8)) return false;
        this._schedule(() => this._bowl(587.33, 0.055, 3.2), 220);
        return true;
      });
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

/* Source: self-of-loci/learning.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociLearning = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'self-of-loci-learning-v1';
  const PRESENTATIONS = Object.freeze(['studio', 'focused', 'minimal']);
  const FOCUS_MODES = Object.freeze(['paired', 'cycle', 'manual']);
  const CUE_PACES = Object.freeze([1, 2, 3]);
  const VOICE_MODES = Object.freeze(['off', 'stages', 'all']);
  const VOICE_NAMES = Object.freeze(['Kore', 'Zephyr', 'Charon', 'Puck']);
  const ENTRY_KINDS = Object.freeze(['event', 'procedure', 'rehearsal']);
  const CERTAINTIES = Object.freeze(['', 'clear', 'partial', 'uncertain']);
  const ACTION_STATUSES = Object.freeze(['planned', 'helped', 'adjusted', 'skipped']);
  const REVIEW_OUTCOMES = Object.freeze(['', 'recalled', 'partial', 'revealed']);

  // Gentle spacing schedule in days. Framed as a starting structure for
  // autobiographical recall rather than a rigid clinical prescription.
  const INTERVAL_STEPS = Object.freeze([1, 3, 7, 14, 30, 60]);
  const MS_PER_DAY = 86400000;

  const MASTERY_STAGES = Object.freeze(['A', 'B', 'C', 'D', 'E']);
  const IDENTITY_AREAS = Object.freeze(['', 'agency', 'connection', 'self-respect', 'repair', 'curiosity', 'enjoyment', 'cbt', 'drill']);
  const STAGE_TAGS = Object.freeze(['', 'A', 'B', 'C', 'D', 'E', 'cbt']);

  const LIMITS = Object.freeze({
    purpose: 240,
    doorSymbol: 40,
    dateLabel: 80,
    feelingThen: 400,
    uncertainty: 600,
    history: 40,
    actionLog: 40,
    outcomeNote: 1000,
    storedCharacters: 4000000
  });

  const DEFAULT_PREFERENCES = Object.freeze({
    presentation: 'studio',
    focusMode: 'paired',
    masteryStage: 'A',
    cuePace: 1,
    ambientVolume: 0.75,
    stageChime: true,
    voice: 'off',
    voiceRate: 0.9,
    voiceName: 'Kore'
  });

  // Authored correspondence between each course stage and the Signal quality
  // (0..13) that best supports its mental task. Each entry lists an ordered
  // preference chain so simpler shapes (e.g. Circle or Square) gracefully
  // receive the closest available cumulative dimension.
  const STAGE_FOCUS_MAP = Object.freeze({
    // Build and encode: arrive, place, route, moment, encode, recall, carry
    arrive: Object.freeze({
      targets: Object.freeze([0]),
      note: 'Paired with Awareness: orient to the present before imagining a place.'
    }),
    place: Object.freeze({
      targets: Object.freeze([1, 0]),
      note: 'Paired with Attention: settle on one clear entrance and recognisable feature.'
    }),
    route: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: give each stop a distinct place in order.'
    }),
    moment: Object.freeze({
      targets: Object.freeze([8, 4, 3, 0]),
      note: 'Paired with Felt tone / Quality: allow whatever feeling accompanies the event.'
    }),
    encode: Object.freeze({
      targets: Object.freeze([11, 10, 3, 2, 0]),
      note: 'Paired with Meaning / Quality: connect the symbol, event and present meaning.'
    }),
    recall: Object.freeze({
      targets: Object.freeze([12, 1, 0]),
      note: 'Paired with Confidence and uncertainty: test what returns before checking notes.'
    }),
    carry: Object.freeze({
      targets: Object.freeze([13, 9, 7, 3, 0]),
      note: 'Paired with Responsiveness: choose one realistic step to try outside this session.'
    }),

    // Recall and use: arrive, tour, context, use
    tour: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: walk each stop in order before revealing notes.'
    }),
    context: Object.freeze({
      targets: Object.freeze([11, 12, 3, 0]),
      note: 'Paired with Meaning: notice how the memory fits alongside what is happening now.'
    }),
    use: Object.freeze({
      targets: Object.freeze([13, 9, 3, 0]),
      note: 'Paired with Responsiveness: select a practical next response and observe its result.'
    }),

    // Observe and allow: arrive, notice, allow, respond
    notice: Object.freeze({
      targets: Object.freeze([4, 3, 1, 0]),
      note: 'Paired with Intensity / Quality: notice sensations and feelings directly as they are.'
    }),
    allow: Object.freeze({
      targets: Object.freeze([6, 5, 3, 0]),
      note: 'Paired with Movement / Time: watch experience shift without forcing or clinging.'
    }),
    respond: Object.freeze({
      targets: Object.freeze([13, 9, 7, 0]),
      note: 'Paired with Responsiveness: choose a measured response without self-criticism.'
    }),

    // Examine a thought: situation, feelings, thought, support, limits, balanced, action
    situation: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: separate observable facts from interpretation.'
    }),
    feelings: Object.freeze({
      targets: Object.freeze([8, 4, 3, 0]),
      note: 'Paired with Felt tone: name the emotion and where it appears in the body.'
    }),
    thought: Object.freeze({
      targets: Object.freeze([11, 3, 1, 0]),
      note: 'Paired with Meaning: state the conclusion your mind drew in plain words.'
    }),
    support: Object.freeze({
      targets: Object.freeze([12, 10, 1, 0]),
      note: 'Paired with Confidence and uncertainty: examine what evidence supports the thought.'
    }),
    limits: Object.freeze({
      targets: Object.freeze([12, 7, 1, 0]),
      note: 'Paired with Confidence and uncertainty: check what contradicts it or remains unknown.'
    }),
    balanced: Object.freeze({
      targets: Object.freeze([10, 11, 3, 0]),
      note: 'Paired with Coherence: form a proportionate interpretation that fits the evidence.'
    }),
    action: Object.freeze({
      targets: Object.freeze([13, 9, 7, 0]),
      note: 'Paired with Responsiveness: decide on one small test or realistic step forward.'
    })
  });

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function own(value, key) {
    if (!isRecord(value)) return undefined;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor && Object.prototype.hasOwnProperty.call(descriptor, 'value') ? descriptor.value : undefined;
  }

  function cleanText(value, limit) {
    if (typeof value !== 'string') return '';
    return value.slice(0, limit).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  }

  function validIso(value) {
    if (typeof value !== 'string' || value.length > 64) return null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
  }

  function boundedNumber(value, fallback, min, max, integer) {
    const candidate = typeof value === 'number' ? value :
      typeof value === 'string' && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(candidate)) return fallback;
    const clamped = Math.min(max, Math.max(min, candidate));
    return integer ? Math.floor(clamped) : clamped;
  }

  function choice(value, list, fallback) {
    return list.includes(value) ? value : fallback;
  }

  function createStopMeta() {
    return {
      kind: 'event',
      identityArea: '',
      feelingThen: '',
      eventDate: '',
      certainty: '',
      uncertaintyNote: '',
      meaningHistory: [],
      actionLog: [],
      review: {
        attempts: 0,
        recalled: 0,
        partial: 0,
        revealed: 0,
        streak: 0,
        intervalDays: 0,
        lastOutcome: '',
        lastReviewedAt: null,
        nextDueAt: null
      }
    };
  }

  function createPalaceMeta() {
    return {
      purpose: '',
      doorSymbol: '',
      stageTag: '',
      routeChecks: 0,
      lastRouteCheckAt: null
    };
  }

  function normalizeReview(input) {
    if (!isRecord(input)) return createStopMeta().review;
    return {
      attempts: boundedNumber(own(input, 'attempts'), 0, 0, 100000, true),
      recalled: boundedNumber(own(input, 'recalled'), 0, 0, 100000, true),
      partial: boundedNumber(own(input, 'partial'), 0, 0, 100000, true),
      revealed: boundedNumber(own(input, 'revealed'), 0, 0, 100000, true),
      streak: boundedNumber(own(input, 'streak'), 0, 0, 1000, true),
      intervalDays: boundedNumber(own(input, 'intervalDays'), 0, 0, 365, true),
      lastOutcome: choice(own(input, 'lastOutcome'), REVIEW_OUTCOMES, ''),
      lastReviewedAt: validIso(own(input, 'lastReviewedAt')),
      nextDueAt: validIso(own(input, 'nextDueAt'))
    };
  }

  function normalizeMeaningHistory(input) {
    if (!Array.isArray(input)) return [];
    const list = [];
    for (const item of input) {
      if (list.length >= LIMITS.history) break;
      if (!isRecord(item)) continue;
      const text = cleanText(own(item, 'text'), 4000).trim();
      if (!text) continue;
      list.push({
        text,
        recordedAt: validIso(own(item, 'recordedAt')) || new Date(0).toISOString()
      });
    }
    return list;
  }

  function normalizeActionLog(input) {
    if (!Array.isArray(input)) return [];
    const list = [];
    for (const item of input) {
      if (list.length >= LIMITS.actionLog) break;
      if (!isRecord(item)) continue;
      const action = cleanText(own(item, 'action'), 4000).trim();
      const outcome = cleanText(own(item, 'outcome'), LIMITS.outcomeNote).trim();
      if (!action && !outcome) continue;
      list.push({
        action,
        outcome,
        status: choice(own(item, 'status'), ACTION_STATUSES, 'planned'),
        triedAt: validIso(own(item, 'triedAt')) || new Date(0).toISOString()
      });
    }
    return list;
  }

  function normalizeStopMeta(input) {
    if (!isRecord(input)) return createStopMeta();
    return {
      kind: choice(own(input, 'kind'), ENTRY_KINDS, 'event'),
      identityArea: choice(own(input, 'identityArea'), IDENTITY_AREAS, ''),
      feelingThen: cleanText(own(input, 'feelingThen'), LIMITS.feelingThen).trim(),
      eventDate: cleanText(own(input, 'eventDate'), LIMITS.dateLabel).trim(),
      certainty: choice(own(input, 'certainty'), CERTAINTIES, ''),
      uncertaintyNote: cleanText(own(input, 'uncertaintyNote'), LIMITS.uncertainty).trim(),
      meaningHistory: normalizeMeaningHistory(own(input, 'meaningHistory')),
      actionLog: normalizeActionLog(own(input, 'actionLog')),
      review: normalizeReview(own(input, 'review'))
    };
  }

  function normalizePalaceMeta(input) {
    if (!isRecord(input)) return createPalaceMeta();
    return {
      purpose: cleanText(own(input, 'purpose'), LIMITS.purpose).trim(),
      doorSymbol: cleanText(own(input, 'doorSymbol'), LIMITS.doorSymbol).trim(),
      stageTag: choice(own(input, 'stageTag'), STAGE_TAGS, ''),
      routeChecks: boundedNumber(own(input, 'routeChecks'), 0, 0, 10000, true),
      lastRouteCheckAt: validIso(own(input, 'lastRouteCheckAt'))
    };
  }

  function normalizePreferences(input) {
    const raw = isRecord(input) ? input : {};
    const voiceVal = own(raw, 'voice');
    const paceVal = boundedNumber(own(raw, 'cuePace'), DEFAULT_PREFERENCES.cuePace, 1, 3, true);
    return {
      presentation: choice(own(raw, 'presentation'), PRESENTATIONS, DEFAULT_PREFERENCES.presentation),
      focusMode: choice(own(raw, 'focusMode'), FOCUS_MODES, DEFAULT_PREFERENCES.focusMode),
      masteryStage: choice(own(raw, 'masteryStage'), MASTERY_STAGES, DEFAULT_PREFERENCES.masteryStage),
      cuePace: choice(paceVal, CUE_PACES, DEFAULT_PREFERENCES.cuePace),
      ambientVolume: boundedNumber(own(raw, 'ambientVolume'), DEFAULT_PREFERENCES.ambientVolume, 0, 1.5, false),
      stageChime: typeof own(raw, 'stageChime') === 'boolean' ? own(raw, 'stageChime') : DEFAULT_PREFERENCES.stageChime,
      voice: choice(voiceVal, VOICE_MODES, DEFAULT_PREFERENCES.voice),
      voiceRate: boundedNumber(own(raw, 'voiceRate'), DEFAULT_PREFERENCES.voiceRate, 0.75, 1.15, false),
      voiceName: choice(own(raw, 'voiceName'), VOICE_NAMES, DEFAULT_PREFERENCES.voiceName)
    };
  }

  function createPracticeState() {
    return {
      version: 1,
      preferences: { ...DEFAULT_PREFERENCES },
      palaces: {},
      stops: {}
    };
  }

  function normalizePracticeState(input, coreState) {
    const base = createPracticeState();
    if (!isRecord(input)) return base;
    base.preferences = normalizePreferences(own(input, 'preferences'));
    const validPalaceIds = coreState && Array.isArray(coreState.palaces)
      ? new Set(coreState.palaces.map(p => p && p.id).filter(Boolean))
      : null;
    const validStopIds = coreState && Array.isArray(coreState.palaces)
      ? new Set(coreState.palaces.flatMap(p => (p && Array.isArray(p.stops) ? p.stops.map(s => s && s.id) : [])).filter(Boolean))
      : null;

    const rawPalaces = own(input, 'palaces');
    if (isRecord(rawPalaces)) {
      for (const key of Object.keys(rawPalaces)) {
        if (validPalaceIds && !validPalaceIds.has(key)) continue;
        if (!/^[A-Za-z0-9_-]{1,80}$/.test(key)) continue;
        base.palaces[key] = normalizePalaceMeta(own(rawPalaces, key));
      }
    }
    const rawStops = own(input, 'stops');
    if (isRecord(rawStops)) {
      for (const key of Object.keys(rawStops)) {
        if (validStopIds && !validStopIds.has(key)) continue;
        if (!/^[A-Za-z0-9_-]{1,80}$/.test(key)) continue;
        base.stops[key] = normalizeStopMeta(own(rawStops, key));
      }
    }
    return base;
  }

  function readPractice(storage, coreState) {
    try {
      if (!storage || typeof storage.getItem !== 'function') return createPracticeState();
      const raw = storage.getItem(STORAGE_KEY);
      if (typeof raw !== 'string' || !raw || raw.length > LIMITS.storedCharacters) return createPracticeState();
      const parsed = JSON.parse(raw);
      return normalizePracticeState(parsed, coreState);
    } catch (_) {
      return createPracticeState();
    }
  }

  function writePractice(storage, practice, coreState) {
    try {
      if (!storage || typeof storage.setItem !== 'function') return { ok: false };
      const normalized = normalizePracticeState(practice, coreState);
      const serialized = JSON.stringify(normalized);
      if (serialized.length > LIMITS.storedCharacters) return { ok: false };
      storage.setItem(STORAGE_KEY, serialized);
      return { ok: true };
    } catch (_) {
      return { ok: false };
    }
  }

  function ensureStopMeta(practice, stopId) {
    if (!practice.stops[stopId]) practice.stops[stopId] = createStopMeta();
    return practice.stops[stopId];
  }

  function ensurePalaceMeta(practice, palaceId) {
    if (!practice.palaces[palaceId]) practice.palaces[palaceId] = createPalaceMeta();
    return practice.palaces[palaceId];
  }

  function hasStopContent(stop) {
    if (!stop) return false;
    return ['cue', 'event', 'meaning', 'action'].some(k => typeof stop[k] === 'string' && stop[k].trim().length > 0);
  }

  // Record a delayed-recall self-assessment and compute the next gentle spacing interval.
  function recordRecallOutcome(meta, outcome, nowInput) {
    const validOutcome = choice(outcome, ['recalled', 'partial', 'revealed'], 'revealed');
    const nowMs = nowInput ? Date.parse(nowInput) : Date.now();
    const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
    const nowIso = new Date(safeNow).toISOString();
    const current = normalizeReview(meta && meta.review);

    const next = {
      ...current,
      attempts: current.attempts + 1,
      lastOutcome: validOutcome,
      lastReviewedAt: nowIso
    };

    if (validOutcome === 'recalled') {
      next.recalled += 1;
      next.streak += 1;
      const stepIndex = Math.min(INTERVAL_STEPS.length - 1, Math.max(0, next.streak - 1));
      next.intervalDays = INTERVAL_STEPS[stepIndex];
    } else if (validOutcome === 'partial') {
      next.partial += 1;
      next.streak = Math.max(0, next.streak - 1);
      next.intervalDays = current.intervalDays >= 3 ? 2 : 1;
    } else {
      next.revealed += 1;
      next.streak = 0;
      next.intervalDays = 1;
    }

    next.nextDueAt = new Date(safeNow + next.intervalDays * MS_PER_DAY).toISOString();
    return {
      ...normalizeStopMeta(meta),
      review: next
    };
  }

  function describeDueState(review, nowInput) {
    const r = normalizeReview(review);
    const nowMs = nowInput ? Date.parse(nowInput) : Date.now();
    const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();

    if (!r.attempts || !r.nextDueAt) {
      return { isDue: true, daysDelta: 0, label: 'Ready for first recall', urgency: 1 };
    }
    const dueMs = Date.parse(r.nextDueAt);
    const diffDays = Math.floor((dueMs - safeNow) / MS_PER_DAY);
    if (dueMs <= safeNow) {
      const overdue = Math.max(0, Math.floor((safeNow - dueMs) / MS_PER_DAY));
      return {
        isDue: true,
        daysDelta: -overdue,
        label: overdue === 0 ? 'Due today' : 'Due (' + overdue + (overdue === 1 ? ' day' : ' days') + ' ago)',
        urgency: 2 + overdue
      };
    }
    const daysUntil = Math.max(1, Math.ceil((dueMs - safeNow) / MS_PER_DAY));
    return {
      isDue: false,
      daysDelta: daysUntil,
      label: 'Next recall in ' + daysUntil + (daysUntil === 1 ? ' day' : ' days'),
      urgency: -daysUntil
    };
  }

  function getDueStops(palaces, practice, nowInput) {
    if (!Array.isArray(palaces)) return [];
    const stopsMap = (practice && practice.stops) || {};
    const items = [];
    palaces.forEach((palace, palaceIndex) => {
      if (!palace || !Array.isArray(palace.stops)) return;
      palace.stops.forEach((stop, stopIndex) => {
        if (!hasStopContent(stop)) return;
        const meta = normalizeStopMeta(stopsMap[stop.id]);
        const due = describeDueState(meta.review, nowInput);
        if (due.isDue) {
          items.push({
            palaceId: palace.id,
            palaceName: palace.name,
            palaceIndex,
            stopId: stop.id,
            stopName: stop.name,
            stopIndex,
            due,
            review: meta.review
          });
        }
      });
    });
    return items.sort((a, b) => b.due.urgency - a.due.urgency || a.palaceIndex - b.palaceIndex || a.stopIndex - b.stopIndex);
  }

  function getPalaceStats(palace, practice, nowInput) {
    const stops = (palace && Array.isArray(palace.stops)) ? palace.stops : [];
    const stopsMap = (practice && practice.stops) || {};
    const pMeta = normalizePalaceMeta(practice && practice.palaces && palace ? practice.palaces[palace.id] : null);
    let encoded = 0;
    let dueCount = 0;
    let recalledCount = 0;
    let actionCount = 0;
    let outcomesLogged = 0;
    for (const stop of stops) {
      if (!hasStopContent(stop)) continue;
      encoded += 1;
      const meta = normalizeStopMeta(stopsMap[stop.id]);
      if (describeDueState(meta.review, nowInput).isDue) dueCount += 1;
      if (meta.review.recalled > 0) recalledCount += 1;
      if (typeof stop.action === 'string' && stop.action.trim()) actionCount += 1;
      outcomesLogged += meta.actionLog.length;
    }
    return {
      totalStops: stops.length,
      encoded,
      dueCount,
      recalledCount,
      actionCount,
      outcomesLogged,
      routeChecks: pMeta.routeChecks,
      purpose: pMeta.purpose,
      readyToExtend: pMeta.routeChecks >= 1 && encoded >= 1
    };
  }

  // Append a dated meaning revision without overwriting or erasing the event.
  function addMeaningRevision(meta, text, nowInput) {
    const cleaned = cleanText(text, 4000).trim();
    const base = normalizeStopMeta(meta);
    if (!cleaned) return base;
    if (base.meaningHistory.length && base.meaningHistory[0].text === cleaned) return base;
    const nowIso = validIso(nowInput) || new Date().toISOString();
    return {
      ...base,
      meaningHistory: [{ text: cleaned, recordedAt: nowIso }, ...base.meaningHistory].slice(0, LIMITS.history)
    };
  }

  // Record what happened when the user tried (or adjusted) their planned action.
  function addActionOutcome(meta, entry, nowInput) {
    const base = normalizeStopMeta(meta);
    if (!isRecord(entry)) return base;
    const action = cleanText(own(entry, 'action'), 4000).trim();
    const outcome = cleanText(own(entry, 'outcome'), LIMITS.outcomeNote).trim();
    const status = choice(own(entry, 'status'), ACTION_STATUSES, 'helped');
    if (!action && !outcome) return base;
    const triedAt = validIso(nowInput) || new Date().toISOString();
    return {
      ...base,
      actionLog: [{ action, outcome, status, triedAt }, ...base.actionLog].slice(0, LIMITS.actionLog)
    };
  }

  // Resolve the semantically paired quality index for a stage within the
  // cumulative dimensions (0..shapeIndex) of the selected shape.
  function resolvePairedFocus(stepId, shapeIndex) {
    const maxIndex = boundedNumber(shapeIndex, 0, 0, 13, true);
    const entry = STAGE_FOCUS_MAP[stepId];
    if (!entry) return { index: 0, note: '' };
    const matched = entry.targets.find(idx => idx <= maxIndex);
    return {
      index: matched !== undefined ? matched : 0,
      note: entry.note
    };
  }

  // Convert raw breath cycle index into effective guide cycle index according
  // to prompt pacing (1, 2, or 3 breaths per prompt).
  function pacedCycleIndex(breathCycleIndex, cuePace) {
    const cycle = boundedNumber(breathCycleIndex, 0, 0, Number.MAX_SAFE_INTEGER, true);
    const pace = choice(boundedNumber(cuePace, 1, 1, 3, true), CUE_PACES, 1);
    return Math.floor(cycle / pace);
  }

  // Pure unaided route check helper: tracks concealed landmark verification in order.
  function createRouteCheck(stops) {
    const items = Array.isArray(stops) ? stops : [];
    return {
      total: items.length,
      revealed: items.map(() => false),
      checked: items.map(() => null), // null | 'recalled' | 'peeked'
      completed: false
    };
  }

  function revealRouteStop(check, index) {
    if (!check || !Array.isArray(check.revealed) || index < 0 || index >= check.total) return check;
    const revealed = check.revealed.slice();
    revealed[index] = true;
    return { ...check, revealed };
  }

  function markRouteStop(check, index, result) {
    if (!check || !Array.isArray(check.checked) || index < 0 || index >= check.total) return check;
    const revealed = check.revealed.slice();
    const checked = check.checked.slice();
    revealed[index] = true;
    checked[index] = result === 'recalled' ? 'recalled' : 'peeked';
    const allChecked = checked.length > 0 && checked.every(v => v !== null);
    return { ...check, revealed, checked, completed: allChecked };
  }

  function routeCheckPassed(check) {
    return Boolean(check && check.completed && check.checked.length > 0 && check.checked.every(v => v === 'recalled'));
  }

  // Extract practice data from an imported backup JSON string (if present).
  function parsePracticeBackup(source, coreState) {
    try {
      const parsed = typeof source === 'string' ? JSON.parse(source) : source;
      if (!isRecord(parsed)) return createPracticeState();
      const section = own(parsed, 'practice');
      return section ? normalizePracticeState(section, coreState) : createPracticeState();
    } catch (_) {
      return createPracticeState();
    }
  }

  return Object.freeze({
    STORAGE_KEY, PRESENTATIONS, FOCUS_MODES, MASTERY_STAGES, IDENTITY_AREAS, STAGE_TAGS,
    CUE_PACES, VOICE_MODES, ENTRY_KINDS, CERTAINTIES, ACTION_STATUSES, REVIEW_OUTCOMES,
    INTERVAL_STEPS, LIMITS, DEFAULT_PREFERENCES, STAGE_FOCUS_MAP,
    createStopMeta, createPalaceMeta, createPracticeState,
    normalizeStopMeta, normalizePalaceMeta, normalizePreferences, normalizePracticeState,
    readPractice, writePractice, ensureStopMeta, ensurePalaceMeta,
    hasStopContent, recordRecallOutcome, describeDueState, getDueStops, getPalaceStats,
    addMeaningRevision, addActionOutcome, resolvePairedFocus, pacedCycleIndex,
    createRouteCheck, revealRouteStop, markRouteStop, routeCheckPassed,
    parsePracticeBackup
  });
});
;

/* Source: self-of-loci/curriculum.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCurriculum = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STAGES = Object.freeze([
    {
      id: 'A',
      code: 'Stage A',
      shortLabel: 'A · Imagine a New Palace',
      title: 'Imagine & Hold a Brand-New Palace',
      summary: 'Generate a completely new environment of any kind, sculpt 5 distinct landmarks in order, walk it forward and backward, and confirm you can hold it in memory.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    },
    {
      id: 'B',
      code: 'Stage B',
      shortLabel: 'B · Vivid Loci Symbols',
      title: 'Anchor & Recall Vivid Symbols',
      summary: 'Learn the pure Method of Loci mechanic inside your palace: attach vivid, touching, moving symbols to each landmark and let space pull them back.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    },
    {
      id: 'C',
      code: 'Stage C',
      shortLabel: 'C · 8-Breath Emotion',
      title: 'Encode Emotional Memory & Identity (8 Breaths)',
      summary: 'Encode one real emotional memory onto your breath: arrive, recall the moment, feel then and now without denial, bind symbol and identity truth, then test recall.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    },
    {
      id: 'D',
      code: 'Stage D',
      shortLabel: 'D · Known Place → Extend',
      title: 'Start with a Known Place & Extend It',
      summary: 'Optional bridge for warming up with a familiar real-world space, opening a threshold at its edge, and extending straight into an imagined continuation.',
      routeKind: 'extend',
      recommendedMinutes: 2
    },
    {
      id: 'E',
      code: 'Stage E',
      shortLabel: 'E · New Palace Each Time',
      title: 'Permanent Hub + Fresh Palace Each Session',
      summary: 'Enter one steady hub, touch an older pathway, open a fresh emblem-marked portal into today’s new imaginary palace, and encode today’s emotional truth.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    }
  ]);

  const MODES = Object.freeze([
    {
      id: 'build',
      number: '01',
      label: 'Learn & Build (A–E)',
      description: 'Generate and hold an imaginary palace, master Method of Loci binding, encode emotional memories on the breath, and expand your emotional architecture.'
    },
    {
      id: 'recall',
      number: '02',
      label: 'Recall & Identity',
      description: 'Walk your emotional architecture from memory to bring wider context and agency to consciousness without denying novel present emotions.'
    },
    {
      id: 'reflect',
      number: '03',
      label: 'CBT Spatial Method',
      description: 'Map 8 universal cognitive-restructuring principles onto any 8 landmarks in your palace: facts, feelings, thoughts, evidence, wider view, and action.'
    },
    {
      id: 'observe',
      number: '04',
      label: 'Vipassana Interval',
      description: 'Let all imagined environments dissolve so you can observe raw breath, bodily sensation, and present emotion honestly without denial.'
    }
  ]);

  const IDENTITY_AREAS = Object.freeze([
    { id: 'agency', label: 'Agency', hint: 'A moment you followed through or solved something.' },
    { id: 'connection', label: 'Connection', hint: 'A moment you felt understood or cared for someone.' },
    { id: 'self-respect', label: 'Self-respect', hint: 'A moment you kept a boundary or acted by your values.' },
    { id: 'repair', label: 'Repair', hint: 'A moment you owned a mistake and recovered.' },
    { id: 'curiosity', label: 'Curiosity', hint: 'A moment you stayed open and learned.' },
    { id: 'enjoyment', label: 'Enjoyment & care', hint: 'A simple moment of calm, joy, or care.' },
    { id: 'cbt', label: 'CBT principle', hint: 'A cognitive-restructuring step anchored in space.' },
    { id: 'drill', label: 'Spatial symbol drill', hint: 'A vivid interacting image practicing pure Loci.' }
  ]);

  // Universal Loci binding principles (work in any real or imaginary environment)
  const STAGE_A_DRILL_OBJECTS = Object.freeze([
    { object: 'Vivid motion', shortAction: 'Place a vivid, moving symbol.', recallAsk: 'Let its symbol appear alone.', action: 'Give your chosen symbol unmistakable movement.' },
    { object: 'Physical contact', shortAction: 'Make a symbol touch the space.', recallAsk: 'Watch the image return.', action: 'Let the symbol physically interact with the landmark.' },
    { object: 'Weight or sound', shortAction: 'Add motion, weight, or sound.', recallAsk: 'Notice what arises there.', action: 'Add a sensory detail like heft, resonance, or texture.' },
    { object: 'Scale & contrast', shortAction: 'Make the symbol bold and clear.', recallAsk: 'Let space pull memory back.', action: 'Make the symbol boldly distinct from its surroundings.' },
    { object: 'Clean anchor', shortAction: 'Lock the symbol into place.', recallAsk: 'See the whole route clearly.', action: 'Let the landmark itself hold the symbol effortlessly.' }
  ]);

  // Open place-agnostic starter + optional example templates in the drawer
  const PALACE_PRESETS = Object.freeze([
    {
      id: 'open-palace',
      label: 'Blank 5-Landmark Palace (Any Place)',
      name: 'My First Palace',
      kind: 'imagined',
      stageTag: 'A',
      doorSymbol: 'Star',
      purpose: 'Use any newly imagined world or known place—rename each landmark to match what you picture.',
      stops: [
        { name: 'Landmark 1' },
        { name: 'Landmark 2' },
        { name: 'Landmark 3' },
        { name: 'Landmark 4' },
        { name: 'Landmark 5' }
      ]
    },
    {
      id: 'extended-annex',
      label: 'Example · Known Place + Imagined Annex',
      name: 'Known & Imagined Annex',
      kind: 'extend',
      stageTag: 'D',
      doorSymbol: 'Arch',
      purpose: 'Start in a place you know, open a threshold at its edge, and step into an imagined continuation.',
      stops: [
        { name: 'Known start' },
        { name: 'Known midpoint' },
        { name: 'Outer threshold' },
        { name: 'Imagined landmark 1' },
        { name: 'Imagined landmark 2' },
        { name: 'Imagined landmark 3' }
      ]
    },
    {
      id: 'coastal-observatory',
      label: 'Example · Coastal Observatory (Imaginary)',
      name: 'Coastal Observatory',
      kind: 'imagined',
      stageTag: 'A',
      doorSymbol: 'Compass',
      purpose: 'Optional example of a wholly imaginary cliffside palace with 5 distinct landmarks.',
      stops: [
        { name: 'Cliff threshold' },
        { name: 'Spiral ascent' },
        { name: 'Round map hall' },
        { name: 'Sky dome' },
        { name: 'Sea overlook' }
      ]
    },
    {
      id: 'woodland-path',
      label: 'Example · Woodland Clearing (Imaginary)',
      name: 'Woodland Clearing',
      kind: 'imagined',
      stageTag: 'A',
      doorSymbol: 'Leaf',
      purpose: 'Optional example of an open outdoor imaginary palace for emotional memories.',
      stops: [
        { name: 'Mossy trailhead' },
        { name: 'Fallen cedar' },
        { name: 'Sunlit clearing' },
        { name: 'High ridge' },
        { name: 'Quiet stream' }
      ]
    },
    {
      id: 'underground-archive',
      label: 'Example · Quiet Archive (Imaginary)',
      name: 'Quiet Archive',
      kind: 'imagined',
      stageTag: 'E',
      doorSymbol: 'Lamp',
      purpose: 'Optional example of a sheltered imaginary palace for agency and self-respect memories.',
      stops: [
        { name: 'Stone arch' },
        { name: 'Lantern gallery' },
        { name: 'Echo alcove' },
        { name: 'Still pool' },
        { name: 'Daylight rise' }
      ]
    },
    {
      id: 'cbt-palace',
      label: '8-Landmark CBT Processing Route',
      name: 'CBT Spatial Route',
      kind: 'imagined',
      stageTag: 'cbt',
      doorSymbol: 'Scale',
      purpose: 'Map the 8 universal cognitive-restructuring principles onto any 8 landmarks in your chosen palace.',
      stops: [
        { name: '1. Plain facts', event: 'What happened? State only observable facts.', meaning: 'Facts steady the mind before stories take over.', action: 'Name one plain observable fact first.' },
        { name: '2. Real feeling', event: 'What feelings arose in my body?', meaning: 'Feelings are honest signals, not flaws.', action: '' },
        { name: '3. Automatic thought', event: 'What quick conclusion did my mind jump to?', meaning: 'A thought can be examined instead of obeyed.', action: '' },
        { name: '4. Evidence for', event: 'What real facts support that thought?', meaning: 'Facing real concerns keeps thinking honest.', action: '' },
        { name: '5. Evidence against', event: 'What real facts limit or contradict it?', meaning: 'One event never defines my whole identity.', action: '' },
        { name: '6. Wider view', event: 'What fairer, wider view fits all the facts?', meaning: 'A wider view holds both honesty and self-respect.', action: '' },
        { name: '7. Present check', event: 'How do I actually feel right now?', meaning: 'I do not have to force instant relief to act well.', action: '' },
        { name: '8. Next agency step', event: 'What small useful action comes next?', meaning: 'Small honest actions build real self-trust.', action: 'Walk Facts → Thought → Wider View → Next Step when spiralling.' }
      ]
    }
  ]);

  const EIGHT_BREATH_PHASES = Object.freeze([
    { id: 'locate', breaths: 'Breaths 1–2', label: 'Arrive & recall moment' },
    { id: 'feel', breaths: 'Breaths 3–4', label: 'Feel then & now' },
    { id: 'bind', breaths: 'Breaths 5–6', label: 'Bind symbol & truth' },
    { id: 'retrieve', breaths: 'Breaths 7–8', label: 'Clear & test recall' }
  ]);

  // Universal, place-agnostic CBT spatial principles (fit any real or imaginary environment)
  const CBT_LOCATIONS = Object.freeze([
    {
      landmark: 'Landmark 1 · Plain facts',
      question: 'What actually happened?',
      symbol: 'Any clear surface holding bare facts only',
      inhale: 'Arrive at landmark one.',
      exhale: 'Place only the plain facts.',
      own: 'Landmark 1: state only what actually happened.'
    },
    {
      landmark: 'Landmark 2 · Real feeling',
      question: 'What emotion is present?',
      symbol: 'A physical sensation or weight resting here',
      inhale: 'Move to landmark two.',
      exhale: 'Name the real feeling here.',
      own: 'Landmark 2: name the emotion without judging it.'
    },
    {
      landmark: 'Landmark 3 · Raw thought',
      question: 'What automatic story appeared?',
      symbol: 'The thought displayed outside yourself',
      inhale: 'Move to landmark three.',
      exhale: 'See the raw thought clearly.',
      own: 'Landmark 3: view the automatic thought as a hypothesis.'
    },
    {
      landmark: 'Landmark 4 · Evidence for',
      question: 'What facts support it?',
      symbol: 'Solid pieces representing real concerns',
      inhale: 'Move to landmark four.',
      exhale: 'Place real facts supporting it.',
      own: 'Landmark 4: list genuine facts supporting the thought.'
    },
    {
      landmark: 'Landmark 5 · Evidence against',
      question: 'What facts contradict or limit it?',
      symbol: 'Light revealing what the harsh story missed',
      inhale: 'Move to landmark five.',
      exhale: 'Place facts that challenge it.',
      own: 'Landmark 5: recall real evidence that limits the claim.'
    },
    {
      landmark: 'Landmark 6 · Wider view',
      question: 'What fairer view fits everything?',
      symbol: 'An open expanse or horizon',
      inhale: 'Move to landmark six.',
      exhale: 'Form a fairer, wider view.',
      own: 'Landmark 6: synthesize one balanced, honest perspective.'
    },
    {
      landmark: 'Landmark 7 · Present check',
      question: 'How do I feel right now?',
      symbol: 'A steady rhythm marking present time',
      inhale: 'Move to landmark seven.',
      exhale: 'Notice how you feel now.',
      own: 'Landmark 7: check your present feeling honestly without forcing.'
    },
    {
      landmark: 'Landmark 8 · Grounded agency',
      question: 'What small useful step follows?',
      symbol: 'A forward path leading back into life',
      inhale: 'Move to landmark eight.',
      exhale: 'Choose one grounded next step.',
      own: 'Landmark 8: commit to one small real-world action.'
    }
  ]);

  function cue(title, inhale, exhale, own, extra) {
    return Object.assign({
      title,
      prompt: inhale,
      inhale,
      exhale,
      own: own || `${inhale} ${exhale}`
    }, extra || {});
  }

  // ---- Stage A: Imagine, Visualize & Hold a Brand-New Palace (12 breaths, 100% universal) ----
  function buildStageA() {
    return [
      {
        id: 'imagine-world',
        title: 'Imagine a brand-new environment',
        prompt: 'Generate a completely new place of any kind and stabilize its atmosphere, light, and ground.',
        detail: 'Your palace can be indoors, outdoors, natural, cosmic, or abstract—only clear sensory atmosphere and path direction matter. (If you prefer warming up with a familiar place first, select Stage D anytime.)',
        example: 'Any imagined world works: a quiet forest trail, sunlit courtyard, cliffside tower, vessel in space, or calm stone sanctuary.',
        cues: [
          cue('Create the place', 'Picture a brand-new place.', 'Let it appear around you.', 'Let a completely new environment take form.', { phase: 'route' }),
          cue('Sense atmosphere', 'Sense its light and air.', 'Feel the ground beneath you.', 'Make the light, air, and surfaces vivid.', { phase: 'route' }),
          cue('Hold scene & start', 'Hold the whole scene steady.', 'Choose where your path starts.', 'Stabilize the scene and mark your starting point.', { phase: 'route' })
        ]
      },
      {
        id: 'sculpt-landmarks',
        title: 'Shape five distinct landmarks',
        prompt: 'Build five unmistakable landmarks in one clear order along your imagined path.',
        detail: 'Give each landmark a distinct form, height, texture, or lighting so no two spots ever blur together.',
        example: 'Keep every landmark boldly different from the last so moving 1 → 5 feels natural.',
        cues: [
          cue('Landmark 1', 'Shape your first landmark.', 'See its clear form.', 'Sculpt Landmark 1 with unmistakable visual form.', { stop: 0, phase: 'route' }),
          cue('Landmark 2', 'Move to your second landmark.', 'Make it clearly different.', 'Give Landmark 2 distinct shape, height, or texture.', { stop: 1, phase: 'route' }),
          cue('Landmark 3', 'Move to your third landmark.', 'Notice its light or height.', 'Establish Landmark 3 cleanly along your path.', { stop: 2, phase: 'route' }),
          cue('Landmark 4', 'Move to your fourth landmark.', 'Keep the path simple.', 'Make Landmark 4 unmistakable along the route.', { stop: 3, phase: 'route' }),
          cue('Landmark 5', 'Move to your fifth landmark.', 'See all five in order.', 'Complete the path and see all five landmarks clearly.', { stop: 4, phase: 'route' })
        ]
      },
      {
        id: 'maintain-palace',
        title: 'Maintain your palace in memory',
        prompt: 'Walk your new palace forward, backward, clear your mind, and re-enter so it stays solid.',
        detail: 'Dropping the image and summoning it back proves your brain can maintain this new palace on demand.',
        example: 'Walk 1 → 5, reverse 5 → 1, feel one real breath, and step cleanly back inside.',
        cues: [
          cue('Walk forward', 'Walk forward, one to five.', 'Keep your new world steady.', 'Walk all five landmarks forward smoothly.', { phase: 'retrieve', concealStops: true }),
          cue('Walk backward', 'Walk back, five to one.', 'Feel the space hold firm.', 'Retrace backward to lock spatial order.', { phase: 'retrieve', concealStops: true }),
          cue('Clear your mind', 'Clear your mind completely.', 'Feel only your real breath.', 'Drop the scene completely for one breath.', { phase: 'retrieve', concealStops: true }),
          cue('Summon it back', 'Step back into your palace.', 'See it return cleanly.', 'Re-enter your imagined world and feel it hold.', { phase: 'retrieve', concealStops: true })
        ]
      }
    ];
  }

  // ---- Stage B: Pure Method of Loci — Bind & Recall Vivid Symbols (9 breaths, 100% universal) ----
  function buildStageB() {
    return [
      {
        id: 'bind-symbols',
        title: 'Place vivid interacting symbols',
        prompt: 'Attach one bold, moving, touching symbol to each landmark in your palace.',
        detail: 'Space locks memory effortlessly when an image physically touches, moves, or sounds inside the landmark.',
        example: 'Any vivid symbol works—exaggerate its movement, weight, texture, or light against the spot.',
        cues: [
          cue('Enter palace', 'Enter your palace.', 'Arrive at landmark one.', 'Step cleanly into your palace at Landmark 1.', { stop: 0, phase: 'route' }),
          cue('Bind landmark 1', 'Place a vivid, moving symbol.', 'Make it touch landmark one.', 'Bind a moving symbol physically onto Landmark 1.', { stop: 0, phase: 'bind' }),
          cue('Bind landmark 2', 'Move to landmark two.', 'Add motion, weight, or sound.', 'Attach a vivid sensory symbol at Landmark 2.', { stop: 1, phase: 'bind' }),
          cue('Bind landmark 3', 'Move to landmark three.', 'Make the symbol bold and clear.', 'Bind a distinct contrasting symbol at Landmark 3.', { stop: 2, phase: 'bind' }),
          cue('Bind landmark 4', 'Move to landmark four.', 'Link image straight to space.', 'Make the symbol interact physically with Landmark 4.', { stop: 3, phase: 'bind' }),
          cue('Bind landmark 5', 'Move to landmark five.', 'Lock the symbol into place.', 'Anchor the final symbol cleanly onto Landmark 5.', { stop: 4, phase: 'bind' })
        ]
      },
      {
        id: 'recall-space',
        title: 'Recall from space alone',
        prompt: 'Walk back through your landmarks and let the space pull each symbol back unaided.',
        detail: 'Immediate retrieval trains your brain to trust spatial memory instead of repeating words.',
        example: 'Simply arrive at each landmark and watch its symbol return on its own.',
        cues: [
          cue('Recall spot 1', 'Return to landmark one.', 'Let its symbol reappear alone.', 'Retrieve Landmark 1 from space alone.', { stop: 0, phase: 'retrieve', concealStops: true }),
          cue('Recall spots 2–3', 'Walk landmarks two and three.', 'Watch each image return.', 'Retrieve Landmarks 2 and 3 unaided.', { stop: 2, phase: 'retrieve', concealStops: true }),
          cue('Recall spots 4–5', 'Walk landmarks four and five.', 'Feel space pull memory back.', 'Retrieve Landmarks 4 and 5 and sense the whole route.', { stop: 4, phase: 'retrieve', concealStops: true })
        ]
      }
    ];
  }

  // ---- Stage C: 8-Breath Emotional Memory & Identity Encoding (10 breaths, 100% universal) ----
  function buildStageC() {
    return [
      {
        id: 'encode-8-breaths',
        title: 'Encode an emotional memory (8 breaths)',
        prompt: 'Inside any palace landmark, encode one real emotional memory across 8 steady breaths.',
        detail: '1–2 Locate & recall · 3–4 Feel then & welcome now without denial · 5–6 Bind symbol & identity truth · 7–8 Clear & test retrieval.',
        example: 'Choose a real moment of agency, self-respect, connection, repair, curiosity, or quiet resilience.',
        cues: [
          cue('Breath 1 · Arrive', 'Enter your palace.', 'Arrive at one chosen landmark.', 'Enter your palace and stand clearly at one landmark.', { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Breath 2 · Real moment', 'Recall one real, meaningful moment.', 'See it plainly as it happened.', 'Bring one specific real memory cleanly to mind.', { stop: 'target', phase: 'locate', breathOf8: 2 }),
          cue('Breath 3 · Feel then', 'Feel what you felt then.', 'Let that emotion come alive.', 'Reconnect honestly with the emotion of that moment.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Breath 4 · Feel now', 'Notice what you feel right now.', 'Welcome today’s feeling honestly.', 'Allow whatever emotion is present today without denying it.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Breath 5 · Bind symbol', 'Turn the moment into a symbol.', 'Make it touch this landmark.', 'Place a vivid touching symbol onto this landmark.', { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Breath 6 · Identity truth', 'Name what this shows about you.', 'Breathe that truth into place.', 'Link one grounded, revisable truth about who you are.', { stop: 'target', phase: 'bind', breathOf8: 6 }),
          cue('Breath 7 · Clear mind', 'Clear the picture completely.', 'Feel only your real breath.', 'Drop the visualization completely for one breath.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
          cue('Breath 8 · Test recall', 'Return to that same landmark.', 'Let symbol and feeling return.', 'Step back to the spot and retrieve memory unaided.', { stop: 'target', phase: 'retrieve', breathOf8: 8 })
        ]
      },
      {
        id: 'turn-into-agency',
        title: 'Turn memory into living agency',
        prompt: 'Connect this encoded truth to one small real-world choice so it shapes thought and action.',
        detail: 'Emotional architecture transforms identity when recalled memories inform real decisions.',
        example: 'When self-doubt or rush appears today, recall this landmark and act from steadiness.',
        cues: [
          cue('Link to action', 'Link this truth to real life.', 'Choose one small action today.', 'Pair this anchor with a concrete choice in daily life.', { stop: 'target', phase: 'action' }),
          cue('Close gently', 'Let the scene settle gently.', 'Carry this steadiness forward.', 'Return to your surroundings carrying wider context.', { stop: 'target', phase: 'action' })
        ]
      }
    ];
  }

  // ---- Stage D: Known Place Warm-Up → Extend into Imagination (8 breaths, 100% universal) ----
  function buildStageD() {
    return [
      {
        id: 'known-to-imagined',
        title: 'Bridge a known place into imagination',
        prompt: 'Start from any real environment you already know, then open its edge into a newly imagined space.',
        detail: 'Great warm-up whenever you want the effortless stability of a known space before crossing into pure imagination.',
        example: 'Begin anywhere familiar, create an opening at its boundary, and let a new space unfold beyond it.',
        cues: [
          cue('Recall known place', 'Recall a place you know.', 'Let it appear effortlessly.', 'Step into any familiar place you remember easily.', { stop: 0, phase: 'route' }),
          cue('Open threshold', 'Walk toward its outer edge.', 'Create an opening there.', 'Approach a boundary and open a clear threshold.', { stop: 1, phase: 'route' }),
          cue('Cross into new space', 'Step beyond what you know.', 'Let an imagined space form.', 'Cross into brand-new imagined territory.', { stop: 2, phase: 'route' }),
          cue('Set 3 new landmarks', 'Sense its air, light, and ground.', 'Set three distinct new landmarks.', 'Establish three unmistakable spots beyond the boundary.', { stop: 3, phase: 'route' })
        ]
      },
      {
        id: 'lock-and-anchor',
        title: 'Connect & test the extended space',
        prompt: 'Walk forward and backward across the boundary, then anchor and recall one meaningful symbol.',
        detail: 'Moving both ways locks familiar and imagined space into one stable palace.',
        example: 'Walk known → imagined, reverse back to start, bind one symbol, clear, and retrieve.',
        cues: [
          cue('Walk forward', 'Walk from known into imagined.', 'Notice each landmark clearly.', 'Walk forward across your threshold cleanly.', { phase: 'retrieve', concealStops: true }),
          cue('Walk backward', 'Walk backward to your start.', 'Feel both worlds connect.', 'Reverse back to solidify the connection.', { phase: 'retrieve', concealStops: true }),
          cue('Anchor symbol', 'Place one meaningful symbol.', 'Let it touch a new landmark.', 'Bind a vivid symbol inside the imagined space.', { stop: 'target', phase: 'bind' }),
          cue('Clear & recall', 'Clear your mind, then return.', 'Watch the symbol reappear.', 'Verify retrieval unaided in the imagined extension.', { stop: 'target', phase: 'retrieve' })
        ]
      }
    ];
  }

  // ---- Stage E: Permanent Hub + Fresh Imaginary Palace Each Session (9 breaths, 100% universal) ----
  function buildStageE() {
    return [
      {
        id: 'entrance-hall',
        title: 'Enter your permanent hub',
        prompt: 'Begin in one steady Entrance Hall or hub holding portals to every palace you build.',
        detail: 'Revisit one older pathway briefly so past growth stays alive, then open a brand-new portal for today.',
        example: 'Your hub can be a hall of doors, a starlit crossroads, a courtyard of arches, or any gathering place you choose.',
        cues: [
          cue('Enter your hub', 'Enter your permanent hub.', 'Sense the paths you keep here.', 'Arrive in your steady Entrance Hall holding all past palaces.', { phase: 'route' }),
          cue('Revisit older path', 'Touch one older pathway.', 'Let a past anchor resurface.', 'Briefly touch a previous palace so nothing gets lost.', { phase: 'retrieve' }),
          cue('Open fresh portal', 'Create one brand-new portal.', 'Mark it with today’s emblem.', 'Place a clear symbol marking today’s new imaginary palace.', { phase: 'route' })
        ]
      },
      {
        id: 'build-fresh-palace',
        title: 'Generate today’s new palace',
        prompt: 'Step through today’s portal and generate a fresh imaginary environment on the breath.',
        detail: 'Generating a new palace each session keeps imagination flexible and prevents memory crowding.',
        example: 'Let three distinct landmarks form cleanly, then walk them forward and backward.',
        cues: [
          cue('Enter fresh world', 'Step into a completely new world.', 'Sense its light, air, and ground.', 'Let today’s unique imaginary environment form effortlessly.', { phase: 'route' }),
          cue('Shape & walk', 'Shape three distinct landmarks.', 'Walk them in one clear order.', 'Establish three unmistakable landmarks along one path.', { stop: 0, phase: 'route' }),
          cue('Lock fresh route', 'Walk backward, three to one.', 'Feel today’s new world hold.', 'Reverse the path so today’s palace stabilizes.', { phase: 'retrieve', concealStops: true })
        ]
      },
      {
        id: 'encode-and-close',
        title: 'Encode emotional truth & close',
        prompt: 'Anchor today’s emotional truth inside your new palace, then return to your permanent hub.',
        detail: 'Seeing today’s emblem back in your hub makes the new palace easy to revisit anytime.',
        example: 'Leave today’s portal clearly marked so your emotional architecture keeps expanding.',
        cues: [
          cue('Bind today’s truth', 'Hold a real emotional truth.', 'Bind its symbol to a landmark.', 'Anchor today’s meaningful feeling and symbol in this palace.', { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Context & openness', 'Notice how this shapes you.', 'Keep present feelings welcome too.', 'Grow identity agency without suppressing novel emotions.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Return to hub', 'Step back into your hub.', 'Remember today’s emblem clearly.', 'Step back to your Entrance Hall and note the new portal.', { phase: 'action' })
        ]
      }
    ];
  }

  // ---- Mode 2: Recall & Identity Feedback Loop (10 breaths, 100% universal) ----
  function recallCourse() {
    return [
      {
        id: 'walk-recall',
        title: 'Walk your emotional architecture',
        prompt: 'Revisit your chosen palace and let each landmark bring its stored memory back unaided.',
        detail: 'Recalling real evidence of agency, growth, and self-respect widens consciousness and counters narrow reactive habits.',
        example: 'Move cleanly from landmark to landmark, letting each space pull its feeling and meaning into view.',
        cues: [
          cue('Enter palace', 'Enter your chosen palace.', 'Arrive at landmark one.', 'Step smoothly into the palace you want to recall.', { stop: 0, phase: 'retrieve' }),
          cue('Recall landmark 1', 'Let landmark one speak first.', 'Recall the feeling and truth there.', 'Retrieve your first emotional anchor unaided.', { stop: 0, phase: 'retrieve' }),
          cue('Recall landmark 2', 'Move along to landmark two.', 'Let its stored anchor arise.', 'Allow the second landmark to pull its memory back.', { stop: 1, phase: 'retrieve' }),
          cue('Recall landmark 3', 'Visit landmark three calmly.', 'Feel your past growth clearly.', 'Sense the concrete evidence of your own growth.', { stop: 2, phase: 'retrieve' }),
          cue('Sense whole route', 'Complete the rest of your route.', 'Sense the full architecture.', 'Hold the whole sequence of anchors in quiet awareness.', { stop: 4, phase: 'retrieve' })
        ]
      },
      {
        id: 'identity-loop',
        title: 'Wider context without denial',
        prompt: 'Welcome whatever novel emotion is present right now while letting your architecture widen perspective.',
        detail: 'This feedback loop never forces fake positivity—it gives consciousness wider autobiographical context so you can respond with agency.',
        example: 'Notice both what feels raw right now AND the wider trajectory of who you are becoming.',
        cues: [
          cue('Welcome present', 'Notice what you feel right now.', 'Welcome novel feelings honestly.', 'Meet your present emotional state without suppression.', { phase: 'feel' }),
          cue('Hold wider context', 'Never deny what hurts or shifts.', 'Hold this moment in wider context.', 'See this feeling as one true moment inside a larger life.', { phase: 'bind' }),
          cue('Update identity', 'See who you are becoming.', 'Update any outgrown story.', 'Let your identity construction stay living and honest.', { phase: 'bind' }),
          cue('Claim agency', 'Feel your own quiet agency.', 'Choose one grounded next step.', 'Translate self-awareness into one real action.', { phase: 'action' }),
          cue('Ground in breath', 'Return to your real breath.', 'Carry this context into life.', 'Close calmly with grounded presence.', { phase: 'action' })
        ]
      }
    ];
  }

  // ---- Mode 3: CBT Spatial Method (10 breaths, 100% universal principles) ----
  function cbtPalaceCourse() {
    return [
      {
        id: 'cbt-facts-feelings',
        title: 'Landmarks 1–3 · Facts, Feeling & Thought',
        prompt: 'Use the first three landmarks of any palace to separate bare facts, real feelings, and automatic thoughts.',
        detail: 'Giving each cognitive step its own physical spot slows reactive loops and makes CBT second nature under stress.',
        example: 'Any three landmarks work—assign Spot 1 to plain facts, Spot 2 to real feeling, Spot 3 to raw thought.',
        cues: CBT_LOCATIONS.slice(0, 3).map((loc, i) =>
          cue(loc.landmark, loc.inhale, loc.exhale, loc.own, { stop: i, phase: 'bind' })
        )
      },
      {
        id: 'cbt-evidence-window',
        title: 'Landmarks 4–6 · Evidence & Wider View',
        prompt: 'Use landmarks four through six to test supporting facts, limiting facts, and a fairer wider view.',
        detail: 'Honest counter-evidence grounded in reality transforms thought patterns far more reliably than forced optimism.',
        example: 'Spot 4 holds facts supporting the worry, Spot 5 holds facts limiting it, Spot 6 holds the balanced whole.',
        cues: CBT_LOCATIONS.slice(3, 6).map((loc, idx) => {
          const i = idx + 3;
          return cue(loc.landmark, loc.inhale, loc.exhale, loc.own, { stop: i, phase: 'bind' });
        })
      },
      {
        id: 'cbt-clock-exit',
        title: 'Landmarks 7–8 · Check, Repair & Act',
        prompt: 'Check how you honestly feel now, choose one useful next step, and encode repair without harshness.',
        detail: 'You do not have to erase a difficult feeling before taking a wise, self-respecting step.',
        example: 'Spot 7 checks present reality honestly; Spot 8 commits to one small concrete action.',
        cues: [
          ...CBT_LOCATIONS.slice(6, 8).map((loc, idx) => {
            const i = idx + 6;
            return cue(loc.landmark, loc.inhale, loc.exhale, loc.own, { stop: i, phase: 'action' });
          }),
          cue('Honest repair', 'Hold mistakes without harshness.', 'Choose repair and self-respect.', 'Practice grounded accountability without shame.', { phase: 'action' }),
          cue('Lock CBT method', 'Glance across all eight spots.', 'Feel this thinking tool stick.', 'Lock all eight cognitive steps into spatial memory.', { phase: 'retrieve' })
        ]
      }
    ];
  }

  // ---- Mode 4: Vipassana Observation Interval (8 breaths, 100% universal) ----
  function vipassanaCourse() {
    return [
      {
        id: 'release-imagery',
        title: 'Dissolve all imagined spaces',
        prompt: 'Let every memory palace fade completely so awareness returns to direct reality.',
        detail: 'Constructing a palace and observing raw present experience are complementary skills—letting imagery go prevents emotional bypassing.',
        example: 'Drop every picture and feel only the natural rhythm of breath.',
        cues: [
          cue('Release imagery', 'Let every imagined place fade.', 'Drop all mental pictures.', 'Switch out of visualization completely.', { phase: 'observe' }),
          cue('Natural breath', 'Feel breath entering naturally.', 'Feel breath leaving naturally.', 'Observe the real breath without controlling it.', { phase: 'observe' })
        ]
      },
      {
        id: 'direct-sensation',
        title: 'Observe raw sensation & emotion',
        prompt: 'Scan bodily sensation and welcome novel emotions with calm equanimity—never denying what is here.',
        detail: 'Watching sensations arise, shift, and pass builds deep emotional clarity and resilience.',
        example: 'Notice warmth, tightness, pressure, or ease anywhere in the body without fighting it.',
        cues: [
          cue('Scan body', 'Scan your body gently.', 'Notice tension, warmth, or weight.', 'Observe physical sensation directly.', { phase: 'observe' }),
          cue('Allow as-is', 'Feel sensation without fixing it.', 'Let it exist just as it is.', 'Meet bodily experience without resistance.', { phase: 'observe' }),
          cue('Welcome novel emotion', 'Welcome whatever emotion is here.', 'Even if raw or unfamiliar.', 'Allow novel emotions honestly without denial.', { phase: 'observe' }),
          cue('Watch change', 'Watch sensation rise and shift.', 'Notice nothing stays frozen.', 'Observe impermanence with steady equanimity.', { phase: 'observe' })
        ]
      },
      {
        id: 'integrate-reality',
        title: 'Let present reality update you',
        prompt: 'Sense what is actually present right now and let honest reality keep your palace grounded.',
        detail: 'Your emotional architecture serves living truth—present experience continually refines and matures self-awareness.',
        example: 'Ask plainly what is actually true now and bring that clear awareness back.',
        cues: [
          cue('Honest presence', 'Sense what is actually present now.', 'Listen honestly to reality.', 'Check what is truly happening in this moment.', { phase: 'observe' }),
          cue('Integrate & return', 'Let truth update your palace.', 'Return with clear awareness.', 'Close grounded in real-world clarity.', { phase: 'observe' })
        ]
      }
    ];
  }

  function getCourse(options) {
    const cfg = options || {};
    const modeId = MODES.some(m => m.id === cfg.mode) ? cfg.mode : 'build';
    const stageId = STAGES.some(s => s.id === cfg.stage) ? cfg.stage : 'A';

    if (modeId === 'recall') return recallCourse();
    if (modeId === 'reflect') return cbtPalaceCourse();
    if (modeId === 'observe') return vipassanaCourse();
    if (stageId === 'B') return buildStageB();
    if (stageId === 'C') return buildStageC();
    if (stageId === 'D') return buildStageD();
    if (stageId === 'E') return buildStageE();
    return buildStageA();
  }

  // Flatten a course into exact 1-breath-per-cue timeline slots
  function flattenCourse(course) {
    const list = [];
    const steps = Array.isArray(course) ? course : [];
    steps.forEach((step, stepIndex) => {
      const cues = Array.isArray(step.cues) && step.cues.length
        ? step.cues
        : [{ title: step.title, prompt: step.prompt, inhale: step.prompt, exhale: step.prompt, own: step.prompt }];
      cues.forEach((c, cueIndex) => {
        list.push({
          globalIndex: list.length,
          stepIndex,
          totalSteps: steps.length,
          cueIndex,
          stepCueCount: cues.length,
          step,
          cue: c
        });
      });
    });
    return list;
  }

  // Exact breath-cycle resolver: 1 cue per `cuePace` complete breaths.
  function resolveBreathFrame(course, breathCycleIndex, cuePace) {
    const slots = flattenCourse(course);
    if (!slots.length) return null;
    const pace = Math.max(1, Math.min(3, Math.floor(Number(cuePace) || 1)));
    const totalBreaths = slots.length * pace;
    const rawBreath = Math.max(0, Math.floor(Number(breathCycleIndex) || 0));
    const slotIndex = Math.min(slots.length - 1, Math.floor(rawBreath / pace));
    const slot = slots[slotIndex];
    const done = rawBreath >= totalBreaths;
    return {
      slotIndex,
      totalSlots: slots.length,
      breathNumber: Math.min(totalBreaths, rawBreath + 1),
      totalBreaths,
      stepIndex: slot.stepIndex,
      totalSteps: slot.totalSteps,
      cueIndex: slot.cueIndex,
      stepCueCount: slot.stepCueCount,
      step: slot.step,
      cue: slot.cue,
      done
    };
  }

  // Natural next stage progression for seamless automatic stage-to-stage flow
  function nextStageInPath(mode, stage) {
    if (mode === 'build') {
      const order = ['A', 'B', 'C', 'D', 'E'];
      const idx = order.indexOf(stage);
      if (idx >= 0 && idx < order.length - 1) {
        return { mode: 'build', stage: order[idx + 1] };
      }
      return { mode: 'recall', stage: 'E' };
    }
    if (mode === 'recall') return { mode: 'reflect', stage: stage || 'E' };
    if (mode === 'reflect') return { mode: 'observe', stage: stage || 'E' };
    return null;
  }

  return Object.freeze({
    STAGES,
    MODES,
    IDENTITY_AREAS,
    STAGE_A_DRILL_OBJECTS,
    PALACE_PRESETS,
    EIGHT_BREATH_PHASES,
    CBT_LOCATIONS,
    getCourse,
    flattenCourse,
    resolveBreathFrame,
    nextStageInPath
  });
});
;

/* Source: self-of-loci/voice.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociVoice = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VOICE_NAMES = Object.freeze(['Kore', 'Zephyr', 'Charon', 'Puck']);
  const DEFAULT_VOICE_NAME = 'Kore';
  const MAX_CLIENT_CACHE = 120;
  const MAX_CONCURRENT_PREFETCH = 2;

  function scoreBrowserVoice(voice) {
    if (!voice || typeof voice.name !== 'string') return -100;
    const name = voice.name;
    const lang = String(voice.lang || '').toLowerCase();
    let score = 0;
    if (lang.startsWith('en')) score += 40;
    else return -50;

    if (lang === 'en-gb' || lang === 'en-au' || lang === 'en-ie') score += 8;
    if (lang === 'en-us') score += 6;

    if (/\b(natural|neural|premium|enhanced)\b/i.test(name)) score += 60;
    if (/\b(serena|samantha|ava|allison|moira|karen|martha|tessa|daniel|arthur|oliver|kate)\b/i.test(name)) score += 35;
    if (/google uk english female/i.test(name)) score += 45;
    if (/google us english/i.test(name)) score += 28;
    if (voice.localService) score += 4;
    if (/\b(espeak|zarvox|trinoids|bells|boing|bubbles|cellos|bad news|good news|albert|fred|ralph)\b/i.test(name)) score -= 80;
    return score;
  }

  function pickBestBrowserVoice(voices) {
    if (!Array.isArray(voices) || !voices.length) return null;
    let best = null;
    let bestScore = -Infinity;
    for (const v of voices) {
      const s = scoreBrowserVoice(v);
      if (s > bestScore) {
        bestScore = s;
        best = v;
      }
    }
    return bestScore > 0 ? best : null;
  }

  function studioPlaybackRate(rate) {
    const r = Number.isFinite(Number(rate)) ? Number(rate) : 0.9;
    return Math.max(0.84, Math.min(1.22, r / 0.9));
  }

  class VoiceGuide {
    constructor(options) {
      const cfg = options || {};
      const inBrowser = typeof window !== 'undefined';

      this._synth = cfg.speechSynthesis !== undefined
        ? cfg.speechSynthesis
        : (inBrowser && 'speechSynthesis' in window ? window.speechSynthesis : null);
      this._Utterance = cfg.SpeechSynthesisUtterance !== undefined
        ? cfg.SpeechSynthesisUtterance
        : (inBrowser && typeof window.SpeechSynthesisUtterance === 'function' ? window.SpeechSynthesisUtterance : null);

      this._fetch = cfg.fetch !== undefined
        ? cfg.fetch
        : (inBrowser && typeof window.fetch === 'function' ? window.fetch.bind(window) : null);
      this._Audio = cfg.Audio !== undefined
        ? cfg.Audio
        : (inBrowser && typeof window.Audio === 'function' ? window.Audio : null);
      this._URL = cfg.URL !== undefined
        ? cfg.URL
        : (inBrowser && window.URL && typeof window.URL.createObjectURL === 'function' ? window.URL : null);

      this.endpoint = typeof cfg.endpoint === 'string'
        ? cfg.endpoint
        : (this._fetch && this._Audio && this._URL ? '/api/tts' : '');
      this.statusEndpoint = typeof cfg.statusEndpoint === 'string'
        ? cfg.statusEndpoint
        : (cfg.fetch === undefined && this.endpoint === '/api/tts' ? '/api/tts/status' : '');
      this.mode = cfg.mode === 'stages' || cfg.mode === 'all' ? cfg.mode : 'off';
      this.rate = Number.isFinite(Number(cfg.rate)) ? Math.max(0.75, Math.min(1.15, Number(cfg.rate))) : 0.9;
      this.voiceName = VOICE_NAMES.includes(cfg.voiceName) ? cfg.voiceName : DEFAULT_VOICE_NAME;
      this.onStatus = typeof cfg.onStatus === 'function' ? cfg.onStatus : null;

      this._lastSpoken = '';
      this._playToken = 0;
      this._activeAudio = null;
      this._fadeTimer = 0;
      this._audioCache = new Map();
      this._inflight = new Map();
      this._prefetchQueue = [];
      this._activePrefetches = 0;
      this._studioRetryAfter = 0;
      this._studioAvailable = null; // null = unknown, true/false = probed
      this._studioProbePromise = null;
      this._lastEngine = 'idle';
    }

    isStudioEnabled() {
      return Boolean(this.endpoint && this._fetch && this._Audio && this._URL);
    }

    isSupported() {
      return Boolean(this.isStudioEnabled() || (this._synth && this._Utterance));
    }

    _emitStatus(engine, message) {
      this._lastEngine = engine;
      if (this.onStatus) {
        try { this.onStatus({ engine, message, voiceName: this.voiceName }); } catch (_) {}
      }
    }

    configure(options) {
      const cfg = options || {};
      if (cfg.mode === 'off' || cfg.mode === 'stages' || cfg.mode === 'all') this.mode = cfg.mode;
      if (Number.isFinite(Number(cfg.rate))) this.rate = Math.max(0.75, Math.min(1.15, Number(cfg.rate)));
      if (VOICE_NAMES.includes(cfg.voiceName) && cfg.voiceName !== this.voiceName) {
        this.voiceName = cfg.voiceName;
        this._studioRetryAfter = 0;
      }
      if (this.mode === 'off') this.stop();
    }

    unlock() {
      if (this._synth && typeof this._synth.getVoices === 'function') {
        try { this._synth.getVoices(); } catch (_) {}
      }
      if (this._Audio) {
        try {
          const primer = new this._Audio();
          primer.muted = true;
          primer.volume = 0;
          if (typeof primer.load === 'function') primer.load();
        } catch (_) {}
      }
    }

    _cacheKey(text, phase) {
      const cleanPhase = phase === 'inhale' || phase === 'exhale' ? phase : 'neutral';
      return `${this.voiceName}|${cleanPhase}|${text}`;
    }

    _cacheSet(key, url) {
      if (this._audioCache.has(key)) this._audioCache.delete(key);
      this._audioCache.set(key, url);
      while (this._audioCache.size > MAX_CLIENT_CACHE) {
        const oldestKey = this._audioCache.keys().next().value;
        const oldestUrl = this._audioCache.get(oldestKey);
        this._audioCache.delete(oldestKey);
        if (oldestUrl && this._URL && typeof this._URL.revokeObjectURL === 'function') {
          try { this._URL.revokeObjectURL(oldestUrl); } catch (_) {}
        }
      }
    }

    _ensureStudioAvailable() {
      if (!this.isStudioEnabled()) return Promise.resolve(false);
      if (Date.now() < this._studioRetryAfter) return Promise.resolve(false);
      if (!this.statusEndpoint) return Promise.resolve(true);
      if (this._studioAvailable === true) return Promise.resolve(true);
      if (this._studioAvailable === false) return Promise.resolve(false);
      if (this._studioProbePromise) return this._studioProbePromise;

      this._studioProbePromise = (async () => {
        try {
          const res = await this._fetch(this.statusEndpoint, { method: 'GET' });
          if (!res || !res.ok) {
            this._studioAvailable = false;
            this._studioRetryAfter = Date.now() + 60_000;
            return false;
          }
          const data = await res.json();
          const ok = Boolean(data && data.available);
          this._studioAvailable = ok;
          if (!ok) {
            this._studioRetryAfter = Date.now() + 60_000;
            this._emitStatus('device', 'Calm device voice active');
          } else {
            this._emitStatus('studio', `Studio voice ready (${this.voiceName})`);
          }
          return ok;
        } catch (_) {
          this._studioAvailable = false;
          this._studioRetryAfter = Date.now() + 60_000;
          return false;
        } finally {
          this._studioProbePromise = null;
        }
      })();
      return this._studioProbePromise;
    }

    _fetchStudioUrl(cleanText, phase) {
      if (!this.isStudioEnabled()) return Promise.resolve(null);
      if (Date.now() < this._studioRetryAfter) return Promise.resolve(null);

      const cleanPhase = phase === 'inhale' || phase === 'exhale' ? phase : 'neutral';
      const key = this._cacheKey(cleanText, cleanPhase);
      if (this._audioCache.has(key)) {
        const hit = this._audioCache.get(key);
        this._audioCache.delete(key);
        this._audioCache.set(key, hit);
        return Promise.resolve(hit);
      }
      if (this._inflight.has(key)) return this._inflight.get(key);

      const promise = (async () => {
        try {
          const available = await this._ensureStudioAvailable();
          if (!available) return null;
          const res = await this._fetch(this.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: cleanText,
              voice: this.voiceName,
              phase: cleanPhase
            })
          });
          if (!res || !res.ok) {
            if (res && (res.status === 503 || res.status === 429 || res.status >= 500)) {
              this._studioRetryAfter = Date.now() + 30_000;
            }
            return null;
          }
          const blob = await res.blob();
          if (!blob || !blob.size) return null;
          const objectUrl = this._URL.createObjectURL(blob);
          this._cacheSet(key, objectUrl);
          return objectUrl;
        } catch (_) {
          this._studioRetryAfter = Date.now() + 30_000;
          return null;
        } finally {
          this._inflight.delete(key);
        }
      })();

      this._inflight.set(key, promise);
      return promise;
    }

    _drainPrefetchQueue() {
      if (!this.isStudioEnabled() || Date.now() < this._studioRetryAfter) {
        this._prefetchQueue.length = 0;
        return;
      }
      while (this._activePrefetches < MAX_CONCURRENT_PREFETCH && this._prefetchQueue.length > 0) {
        const next = this._prefetchQueue.shift();
        const key = this._cacheKey(next.text, next.phase);
        if (this._audioCache.has(key) || this._inflight.has(key)) continue;
        this._activePrefetches++;
        this._fetchStudioUrl(next.text, next.phase).finally(() => {
          this._activePrefetches = Math.max(0, this._activePrefetches - 1);
          this._drainPrefetchQueue();
        });
      }
    }

    prefetch(items) {
      if (!this.isStudioEnabled() || !Array.isArray(items) || !items.length) return 0;
      if (Date.now() < this._studioRetryAfter) return 0;
      let queued = 0;
      for (const item of items) {
        const raw = typeof item === 'string' ? item : item && item.text;
        const phase = typeof item === 'object' && item ? item.phase : 'neutral';
        const clean = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
        if (!clean) continue;
        const key = this._cacheKey(clean, phase);
        if (this._audioCache.has(key) || this._inflight.has(key)) continue;
        if (this._prefetchQueue.some(q => this._cacheKey(q.text, q.phase) === key)) continue;
        this._prefetchQueue.push({ text: clean, phase: phase || 'neutral' });
        queued++;
      }
      if (this._prefetchQueue.length > 24) {
        this._prefetchQueue.length = 24;
      }
      this._drainPrefetchQueue();
      return queued;
    }

    _stopAudioElement() {
      if (this._fadeTimer) {
        clearInterval(this._fadeTimer);
        this._fadeTimer = 0;
      }
      const prev = this._activeAudio;
      this._activeAudio = null;
      if (!prev) return;
      try {
        // Soft quick fade to avoid any click or pop when pausing or advancing
        if (!prev.paused && typeof prev.volume === 'number' && prev.volume > 0.05) {
          let vol = prev.volume;
          const fading = prev;
          const stepTimer = setInterval(() => {
            vol = Math.max(0, vol - 0.24);
            try { fading.volume = vol; } catch (_) {}
            if (vol <= 0.01) {
              clearInterval(stepTimer);
              try { fading.pause(); fading.currentTime = 0; } catch (_) {}
            }
          }, 22);
        } else {
          prev.pause();
          prev.currentTime = 0;
        }
      } catch (_) {}
    }

    _playStudioUrl(url, token) {
      if (token !== this._playToken || !url || !this._Audio) return false;
      try {
        const audio = new this._Audio(url);
        audio.preload = 'auto';
        audio.volume = 0.94;
        if ('preservesPitch' in audio) audio.preservesPitch = true;
        if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = true;
        audio.playbackRate = studioPlaybackRate(this.rate);
        this._activeAudio = audio;
        const playResult = audio.play();
        if (playResult && typeof playResult.catch === 'function') {
          playResult.catch(() => {
            // Autoplay blocked or decoding failed; keep silent fail-safe
          });
        }
        this._emitStatus('studio', `Studio voice active (${this.voiceName})`);
        return true;
      } catch (_) {
        return false;
      }
    }

    _speakLocal(clean) {
      if (!this._synth || !this._Utterance) return false;
      try {
        this._synth.cancel();
        const utterance = new this._Utterance(clean);
        if (typeof this._synth.getVoices === 'function') {
          const best = pickBestBrowserVoice(this._synth.getVoices());
          if (best) utterance.voice = best;
        }
        utterance.rate = this.rate;
        utterance.pitch = 0.96;
        utterance.volume = 0.92;
        this._lastSpoken = clean;
        this._synth.speak(utterance);
        this._emitStatus('device', 'Calm device voice active');
        return true;
      } catch (_) {
        return false;
      }
    }

    speak(text, options) {
      const opts = options || {};
      if (!this.isSupported()) return false;
      const clean = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
      if (!clean) return false;
      if (!opts.force && this.mode === 'off') return false;

      const phase = opts.phase === 'inhale' || opts.phase === 'exhale' ? opts.phase : 'neutral';
      const token = ++this._playToken;
      this._lastSpoken = clean;
      this._stopAudioElement();
      if (this._synth) {
        try { this._synth.cancel(); } catch (_) {}
      }

      // Studio Gemini TTS path (browser with /api/tts)
      if (this.isStudioEnabled() && Date.now() >= this._studioRetryAfter) {
        const key = this._cacheKey(clean, phase);
        const cachedUrl = this._audioCache.get(key);
        if (cachedUrl) {
          this._audioCache.delete(key);
          this._audioCache.set(key, cachedUrl);
          return this._playStudioUrl(cachedUrl, token);
        }

        // Not cached yet: fetch studio WAV with short timeout, falling back smoothly if needed
        let settled = false;
        const fallbackTimer = setTimeout(() => {
          if (!settled && token === this._playToken) {
            settled = true;
            this._speakLocal(clean);
          }
        }, 1800);

        this._fetchStudioUrl(clean, phase).then(url => {
          clearTimeout(fallbackTimer);
          if (settled || token !== this._playToken) return;
          settled = true;
          if (url) {
            this._playStudioUrl(url, token);
          } else {
            this._speakLocal(clean);
          }
        });
        return true;
      }

      return this._speakLocal(clean);
    }

    announceStage(stepTitle, promptText, options) {
      if (this.mode === 'off') return false;
      const parts = [stepTitle, promptText].filter(Boolean);
      return this.speak(parts.join('. '), { phase: 'inhale', ...(options || {}) });
    }

    announceCue(promptText, phase) {
      if (this.mode !== 'all') return false;
      return this.speak(promptText, { phase: phase || 'neutral' });
    }

    test() {
      return this.speak('Breathe in gently. Picture a brand-new place around you.', {
        force: true,
        phase: 'inhale'
      });
    }

    stop() {
      this._playToken++;
      this._lastSpoken = '';
      this._stopAudioElement();
      if (!this._synth) return;
      try { this._synth.cancel(); } catch (_) {}
    }

    dispose() {
      this.stop();
      if (this._URL && typeof this._URL.revokeObjectURL === 'function') {
        for (const url of this._audioCache.values()) {
          try { this._URL.revokeObjectURL(url); } catch (_) {}
        }
      }
      this._audioCache.clear();
      this._inflight.clear();
      this._prefetchQueue.length = 0;
    }
  }

  return Object.freeze({
    VoiceGuide,
    VOICE_NAMES,
    DEFAULT_VOICE_NAME,
    pickBestBrowserVoice,
    studioPlaybackRate
  });
});
;

/* Source: self-of-loci/crypto.js */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCrypto = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const FORMAT = 'self-of-loci-encrypted-v1';
  const ITERATIONS = 150000;

  function subtleApi() {
    const c = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    return c && c.subtle ? c : null;
  }

  function isSupported() {
    return Boolean(subtleApi());
  }

  function toBase64(bytes) {
    let binary = '';
    const arr = new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
    if (typeof btoa === 'function') return btoa(binary);
    return Buffer.from(arr).toString('base64');
  }

  function fromBase64(text) {
    if (typeof atob === 'function') {
      const binary = atob(text);
      const out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(text, 'base64'));
  }

  async function deriveKey(cryptoObj, passphrase, salt, usages) {
    const encoder = new TextEncoder();
    const baseKey = await cryptoObj.subtle.importKey(
      'raw',
      encoder.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return cryptoObj.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      usages
    );
  }

  function isEncryptedEnvelope(source) {
    try {
      const parsed = typeof source === 'string' ? JSON.parse(source) : source;
      return Boolean(parsed && typeof parsed === 'object' && parsed.format === FORMAT && typeof parsed.ciphertext === 'string');
    } catch (_) {
      return false;
    }
  }

  async function encryptBackup(plaintext, passphrase) {
    const cryptoObj = subtleApi();
    if (!cryptoObj) throw new Error('Encryption is not supported in this browser.');
    if (typeof passphrase !== 'string' || passphrase.length < 6) {
      throw new Error('Choose a passphrase of at least 6 characters.');
    }
    const salt = cryptoObj.getRandomValues(new Uint8Array(16));
    const iv = cryptoObj.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(cryptoObj, passphrase, salt, ['encrypt']);
    const data = new TextEncoder().encode(typeof plaintext === 'string' ? plaintext : JSON.stringify(plaintext));
    const cipherBuffer = await cryptoObj.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    return JSON.stringify({
      format: FORMAT,
      kdf: 'PBKDF2-SHA256',
      iterations: ITERATIONS,
      cipher: 'AES-256-GCM',
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(cipherBuffer))
    }, null, 2);
  }

  async function decryptBackup(envelopeSource, passphrase) {
    const cryptoObj = subtleApi();
    if (!cryptoObj) throw new Error('Decryption is not supported in this browser.');
    if (typeof passphrase !== 'string' || !passphrase.length) {
      throw new Error('Enter your passphrase to unlock this backup.');
    }
    let parsed;
    try {
      parsed = typeof envelopeSource === 'string' ? JSON.parse(envelopeSource) : envelopeSource;
    } catch (_) {
      throw new Error('This file is not valid JSON.');
    }
    if (!parsed || parsed.format !== FORMAT || !parsed.salt || !parsed.iv || !parsed.ciphertext) {
      throw new Error('This file is not a valid encrypted Self of Loci backup.');
    }
    const salt = fromBase64(parsed.salt);
    const iv = fromBase64(parsed.iv);
    const ciphertext = fromBase64(parsed.ciphertext);
    const key = await deriveKey(cryptoObj, passphrase, salt, ['decrypt']);
    try {
      const plainBuffer = await cryptoObj.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
      return new TextDecoder().decode(plainBuffer);
    } catch (_) {
      throw new Error('Could not decrypt this backup. Check your passphrase and try again.');
    }
  }

  return Object.freeze({ FORMAT, isSupported, isEncryptedEnvelope, encryptBackup, decryptBackup });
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
  const L = window.SelfLociLearning;
  const CUR = window.SelfLociCurriculum;
  const EX = window.FormExercises;
  const VOICE = window.SelfLociVoice;
  const CRYPTO = window.SelfLociCrypto;

  if (!C || !L || !CUR || !EX) return;

  const $ = id => document.getElementById(id);

  let hadStoredCore = false;
  try {
    hadStoredCore = Boolean(window.localStorage && window.localStorage.getItem(C.STORAGE_KEY));
  } catch (_) {
    hadStoredCore = false;
  }

  const readResult = C.readState(window.localStorage);
  let state = readResult && readResult.state ? readResult.state : C.createState();
  let practice = L.readPractice(window.localStorage, state);

  function buildPalaceFromPreset(preset) {
    const palace = C.createPalace(preset.kind, preset.name);
    palace.stops = preset.stops.map((s, idx) => {
      const stop = C.createStop(s.name || `Landmark ${idx + 1}`);
      stop.cue = s.cue || '';
      stop.event = s.event || '';
      stop.meaning = s.meaning || '';
      stop.action = s.action || '';
      return stop;
    });
    return palace;
  }

  function applyPresetMeta(palace, preset) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    pMeta.purpose = preset.purpose || '';
    pMeta.doorSymbol = preset.doorSymbol || '';
    pMeta.stageTag = preset.stageTag || '';
    const areaDefault = preset.stageTag === 'cbt' ? 'cbt' : '';
    if (areaDefault) {
      palace.stops.forEach(stop => {
        if (L.hasStopContent(stop)) {
          const sMeta = L.ensureStopMeta(practice, stop.id);
          sMeta.identityArea = areaDefault;
          sMeta.kind = 'procedure';
        }
      });
    }
  }

  // First-time visitor: seed open, place-agnostic 5-landmark palace + 10m 5s/5s auto-advancing breath metronome
  if (!hadStoredCore) {
    const starter = CUR.PALACE_PRESETS.find(p => p.id === 'open-palace') || CUR.PALACE_PRESETS[0];
    if (starter) {
      const palace = buildPalaceFromPreset(starter);
      state.palaces = [palace];
      state.activePalaceId = palace.id;
      state.settings.minutes = 10;
      state.settings.rhythm = 'paced';
      state.settings.inhale = 5;
      state.settings.exhale = 5;
      state.settings.mode = 'build';
      state.settings.ambient = false;
      state.settings.frequency = 10;
      state.settings.volume = 0.85;
      practice = L.createPracticeState();
      practice.preferences.masteryStage = 'A';
      applyPresetMeta(palace, starter);
      C.writeState(window.localStorage, state);
      L.writePractice(window.localStorage, practice);
    }
  }

  const audio = new EX.ExerciseAudio({
    frequency: state.settings.frequency || 10,
    bellVolume: state.settings.volume ?? 0.85,
    ambientVolume: practice.preferences.ambientVolume
  });
  const voice = VOICE ? new VOICE.VoiceGuide({
    mode: practice.preferences.voice,
    rate: practice.preferences.voiceRate,
    voiceName: practice.preferences.voiceName,
    onStatus(info) {
      const note = $('voice-status-note');
      if (note && info && info.message) note.textContent = info.message;
    }
  }) : null;

  // Session runtime state (1-to-1 exact breath progression + automatic stage-to-stage continuation)
  let clock = null;
  let rafId = 0;
  let course = [];
  let breathOffset = 0;
  let held = false;
  let exactStageMode = false; // default: 10-min continuous flow that automatically advances A -> B -> C -> D -> E -> Recall -> CBT -> Vipassana
  let autoContinueStages = true;
  let selectedStopId = '';
  let revealed = false;
  let routeCheck = null;
  let lastBreathPhaseIndex = -1;
  let lastBreathCycleIndex = -1;
  let lastStepIndex = -1;
  let bellTimer = 0;

  function activePalace() {
    let found = state.palaces.find(p => p.id === state.activePalaceId);
    if (!found) {
      found = state.palaces[0];
      if (!found) {
        found = C.createPalace('imagined', 'My First Palace');
        state.palaces.push(found);
      }
      state.activePalaceId = found.id;
    }
    return found;
  }

  function activeStop() {
    const palace = activePalace();
    let stop = palace.stops.find(s => s.id === selectedStopId);
    if (!stop) {
      stop = palace.stops[0];
      if (!stop) {
        stop = C.createStop('Landmark 1');
        palace.stops.push(stop);
      }
      selectedStopId = stop.id;
    }
    return stop;
  }

  function saveAll() {
    const r1 = C.writeState(window.localStorage, state);
    const r2 = L.writePractice(window.localStorage, practice);
    const status = $('storage-status');
    if (status) {
      if (!r1.ok) status.textContent = r1.error;
      else if (!r2.ok) status.textContent = r2.error;
      else status.textContent = 'Saved privately in this browser’s local storage only.';
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return '';
    }
  }

  function isOwnPace() {
    return state.settings.rhythm === 'own';
  }

  function currentStageLabel() {
    if (state.settings.mode === 'build') {
      const s = CUR.STAGES.find(item => item.id === practice.preferences.masteryStage) || CUR.STAGES[0];
      return s.code;
    }
    const m = CUR.MODES.find(item => item.id === state.settings.mode) || CUR.MODES[0];
    return m.label;
  }

  function rebuildCourse(resetBreath) {
    course = CUR.getCourse({
      mode: state.settings.mode,
      stage: practice.preferences.masteryStage
    });
    if (resetBreath) {
      breathOffset = 0;
      lastStepIndex = -1;
    }
  }

  function currentFrame() {
    if (!course.length) rebuildCourse(true);
    return CUR.resolveBreathFrame(course, breathOffset, practice.preferences.cuePace || 1);
  }

  function prefetchUpcomingCues(lookaheadBreaths) {
    if (!voice || practice.preferences.voice === 'off') return;
    const count = Math.max(1, lookaheadBreaths || 4);
    const pace = practice.preferences.cuePace || 1;
    const items = [];
    let simMode = state.settings.mode;
    let simStage = practice.preferences.masteryStage;
    let simCourse = course.length ? course : CUR.getCourse({ mode: simMode, stage: simStage });
    let simOffset = breathOffset;

    for (let i = 0; i < count; i++) {
      let f = CUR.resolveBreathFrame(simCourse, simOffset, pace);
      if (f && f.done && autoContinueStages && !exactStageMode) {
        const next = CUR.nextStageInPath(simMode, simStage);
        if (next) {
          simMode = next.mode;
          simStage = next.stage;
          simCourse = CUR.getCourse({ mode: simMode, stage: simStage });
          simOffset = 0;
          f = CUR.resolveBreathFrame(simCourse, simOffset, pace);
        } else {
          break;
        }
      }
      if (!f || !f.cue) break;
      if (practice.preferences.voice === 'all') {
        items.push({ text: f.cue.inhale, phase: 'inhale' });
        items.push({ text: f.cue.exhale, phase: 'exhale' });
      } else if (practice.preferences.voice === 'stages' && f.cueIndexInStep === 0) {
        items.push({ text: `${f.step.title}. ${f.cue.inhale}`, phase: 'inhale' });
      }
      simOffset += pace;
    }
    if (items.length) voice.prefetch(items);
  }

  function sessionDurationSeconds() {
    const frame = currentFrame();
    const inh = isOwnPace() ? 5 : (state.settings.inhale || 5);
    const exh = isOwnPace() ? 5 : (state.settings.exhale || 5);
    const cycleSec = inh + exh;
    if (exactStageMode && frame) {
      return Math.max(cycleSec, frame.totalBreaths * cycleSec);
    }
    return Math.max(60, (state.settings.minutes || 10) * 60);
  }

  // ---- Native Dialog Helpers ----

  function confirmDialog(title, message, okLabel) {
    return new Promise(resolve => {
      const dialog = $('confirm-dialog');
      if (!dialog || typeof dialog.showModal !== 'function') {
        resolve(true);
        return;
      }
      $('confirm-dialog-title').textContent = title;
      $('confirm-dialog-message').textContent = message;
      $('confirm-dialog-ok').textContent = okLabel || 'Confirm';

      const cleanup = result => {
        $('confirm-dialog-ok').removeEventListener('click', onOk);
        $('confirm-dialog-cancel').removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        if (dialog.open) dialog.close();
        resolve(result);
      };
      const onOk = () => cleanup(true);
      const onCancel = e => {
        if (e && e.preventDefault) e.preventDefault();
        cleanup(false);
      };
      $('confirm-dialog-ok').addEventListener('click', onOk);
      $('confirm-dialog-cancel').addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.showModal();
    });
  }

  function passphraseDialog(title, message, requireConfirm) {
    return new Promise(resolve => {
      const dialog = $('crypto-dialog');
      if (!dialog || typeof dialog.showModal !== 'function') {
        resolve(null);
        return;
      }
      const passInput = $('crypto-passphrase');
      const confirmWrap = $('crypto-confirm-wrap');
      const confirmInput = $('crypto-passphrase-confirm');
      const errEl = $('crypto-dialog-error');
      $('crypto-dialog-title').textContent = title;
      $('crypto-dialog-message').textContent = message;
      passInput.value = '';
      confirmInput.value = '';
      errEl.textContent = '';
      confirmWrap.hidden = !requireConfirm;

      const cleanup = result => {
        $('crypto-dialog-ok').removeEventListener('click', onOk);
        $('crypto-dialog-cancel').removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        if (dialog.open) dialog.close();
        resolve(result);
      };
      const onOk = () => {
        const p = passInput.value;
        if (!p || p.length < 6) {
          errEl.textContent = 'Enter a passphrase of at least 6 characters.';
          passInput.focus();
          return;
        }
        if (requireConfirm && p !== confirmInput.value) {
          errEl.textContent = 'Passphrases do not match.';
          confirmInput.focus();
          return;
        }
        cleanup(p);
      };
      const onCancel = e => {
        if (e && e.preventDefault) e.preventDefault();
        cleanup(null);
      };
      $('crypto-dialog-ok').addEventListener('click', onOk);
      $('crypto-dialog-cancel').addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.showModal();
      passInput.focus();
    });
  }

  // ---- Primary Metronome & Single Large Cue Above Circle ----

  function isPalaceCbt(palace) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    return pMeta.stageTag === 'cbt' || /cbt/i.test(palace.name || '');
  }

  function resolveCueStopIndex(frame) {
    const palace = activePalace();
    const cue = frame && frame.cue;
    if (!cue || cue.stop === undefined || cue.stop === null) return -1;
    if (cue.stop === 'target') {
      const idx = palace.stops.findIndex(s => s.id === activeStop().id);
      return idx >= 0 ? idx : 0;
    }
    if (typeof cue.stop === 'number' && cue.stop >= 0 && cue.stop < palace.stops.length) {
      return cue.stop;
    }
    return -1;
  }

  function renderPrimaryCue(snap) {
    const frame = currentFrame();
    if (!frame) return;
    const cue = frame.cue;
    const stageLabel = currentStageLabel();
    const running = snap && snap.status === 'running';
    const phase = snap && snap.breathPhase;

    const metaEl = $('live-stage-meta');
    const headlineEl = $('live-cue-headline');

    if (running && !isOwnPace()) {
      const breathText = cue.breathOf8
        ? `Breath ${cue.breathOf8} of 8`
        : `Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
      metaEl.textContent = `${stageLabel} · ${frame.step.title} · ${breathText}`;
      headlineEl.textContent = phase === 'exhale' ? cue.exhale : cue.inhale;
    } else if (running && isOwnPace()) {
      metaEl.textContent = `${stageLabel} · Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
      headlineEl.textContent = cue.inhale;
    } else {
      metaEl.textContent = `${stageLabel} · Breath ${frame.breathNumber} of ${frame.totalBreaths} · Press Start`;
      headlineEl.textContent = cue.inhale;
    }
  }

  function updateOrbVisual(snap) {
    const orb = $('breath-orb');
    const label = $('orb-label');
    const detail = $('orb-detail');
    const timeEl = $('session-time');
    const status = $('session-status');
    const progress = $('session-progress');
    const toggleBtn = $('timer-toggle');

    const inh = state.settings.inhale || 5;
    const exh = state.settings.exhale || 5;
    const totalSec = sessionDurationSeconds();

    if (!snap || snap.status === 'idle' || snap.status === 'ended') {
      timeEl.textContent = C.formatTime(totalSec);
      progress.value = 0;
      orb.dataset.phase = 'idle';
      orb.style.setProperty('--breath-scale', '0.78');
      orb.style.setProperty('--breath-duration', '0.45s');
      label.textContent = 'Begin';
      detail.textContent = isOwnPace() ? 'Natural breath' : `${inh}s in · ${exh}s out`;
      status.textContent = isOwnPace() ? 'Ready · Natural' : `Ready · ${inh}s / ${exh}s`;
      toggleBtn.textContent = 'Start';
      return;
    }

    const rem = Math.max(0, Math.ceil(snap.remainingSeconds || 0));
    timeEl.textContent = C.formatTime(rem);
    const pct = snap.duration > 0 ? Math.min(100, Math.max(0, ((snap.duration - snap.remainingSeconds) / snap.duration) * 100)) : 0;
    progress.value = pct;

    if (snap.status === 'paused') {
      orb.dataset.phase = 'paused';
      label.textContent = 'Paused';
      detail.textContent = C.formatTime(rem);
      status.textContent = 'Paused';
      toggleBtn.textContent = 'Resume';
      return;
    }

    if (snap.status === 'completed') {
      orb.dataset.phase = 'completed';
      orb.style.setProperty('--breath-scale', '0.82');
      orb.style.setProperty('--breath-duration', '0.6s');
      label.textContent = 'Done';
      detail.textContent = '0:00';
      status.textContent = 'Complete';
      toggleBtn.textContent = 'Start';
      return;
    }

    toggleBtn.textContent = 'Pause';
    if (isOwnPace()) {
      orb.dataset.phase = 'own';
      orb.style.setProperty('--breath-scale', '0.88');
      orb.style.setProperty('--breath-duration', '1.2s');
      label.textContent = 'Breathe';
      detail.textContent = 'Tap Next when ready';
      status.textContent = 'Natural pace';
      return;
    }

    const inhaling = snap.breathPhase === 'inhale';
    const secLeft = Math.max(1, Math.ceil(snap.breathRemaining || 0));
    orb.dataset.phase = inhaling ? 'inhale' : 'exhale';
    orb.style.setProperty('--breath-scale', inhaling ? '1' : '0.68');
    orb.style.setProperty('--breath-duration', `${inhaling ? inh : exh}s`);
    label.textContent = inhaling ? 'Inhale' : 'Exhale';
    detail.textContent = `${secLeft}s`;
    status.textContent = `${inhaling ? 'Inhale' : 'Exhale'} · ${inh}s / ${exh}s`;
  }

  // ---- Drawer: Mode Bar, Stage Bar, Detailed Guide, Live Route ----

  function renderModeAndStageBar() {
    const modeId = state.settings.mode;
    const modeDef = CUR.MODES.find(m => m.id === modeId) || CUR.MODES[0];

    document.querySelectorAll('#practice-modes button[data-mode]').forEach(btn => {
      btn.setAttribute('aria-selected', btn.dataset.mode === modeId ? 'true' : 'false');
    });

    const stageWrap = $('stage-bar-wrap');
    const modeDesc = $('mode-description');
    if (modeId === 'build') {
      if (stageWrap) stageWrap.hidden = false;
      if (modeDesc) modeDesc.hidden = true;
      const stageId = practice.preferences.masteryStage || 'A';
      const stageDef = CUR.STAGES.find(s => s.id === stageId) || CUR.STAGES[0];
      document.querySelectorAll('#stage-bar button[data-stage]').forEach(btn => {
        btn.setAttribute('aria-selected', btn.dataset.stage === stageId ? 'true' : 'false');
      });
      if ($('stage-summary')) {
        $('stage-summary').textContent = `${stageDef.code} — ${stageDef.summary}`;
      }
    } else {
      if (stageWrap) stageWrap.hidden = true;
      if (modeDesc) {
        modeDesc.hidden = false;
        modeDesc.textContent = modeDef.description;
      }
    }
  }

  function renderDrawerGuide(snap) {
    const frame = currentFrame();
    if (!frame) return;
    const step = frame.step;
    const cue = frame.cue;
    const palace = activePalace();
    const modeId = state.settings.mode;
    const stopIdx = resolveCueStopIndex(frame);
    const concealed = Boolean(cue && cue.concealStops);

    const banner = $('active-location-banner');
    const kicker = $('location-banner-kicker');
    const bannerName = $('location-banner-name');
    const openCbtBtn = $('open-cbt-palace');

    if (banner) {
      banner.dataset.mode = modeId;
      banner.dataset.concealed = concealed ? 'true' : 'false';
    }
    if (openCbtBtn) {
      openCbtBtn.hidden = !(modeId === 'reflect' && !isPalaceCbt(palace));
    }

    if (modeId === 'observe') {
      kicker.textContent = 'Vipassana interval';
      bannerName.textContent = 'Imagery released · Direct bodily awareness';
    } else if (concealed) {
      kicker.textContent = 'Recall from memory';
      bannerName.textContent = stopIdx >= 0
        ? `Landmark ${stopIdx + 1} of ${palace.stops.length} · Recall unaided`
        : 'All labels hidden · Recall unaided';
    } else if (stopIdx >= 0 && palace.stops[stopIdx]) {
      kicker.textContent = `Saved landmark ${stopIdx + 1} of ${palace.stops.length}`;
      bannerName.textContent = palace.stops[stopIdx].name;
    } else {
      kicker.textContent = `Active palace · ${palace.stops.length} landmarks`;
      bannerName.textContent = palace.name;
    }

    const eightBar = $('eight-breath-bar');
    const hasEightBreath = Boolean(cue && cue.breathOf8);
    if (eightBar) {
      eightBar.hidden = !hasEightBreath;
      if (hasEightBreath) {
        $('breath-of-eight-badge').textContent = `Breath ${cue.breathOf8} of 8`;
        const order = ['locate', 'feel', 'bind', 'retrieve'];
        const activePos = order.indexOf(cue.phase);
        eightBar.querySelectorAll('li[data-phase]').forEach(li => {
          const pIdx = order.indexOf(li.dataset.phase);
          if (pIdx === activePos) li.dataset.state = 'active';
          else if (pIdx < activePos) li.dataset.state = 'done';
          else li.dataset.state = 'pending';
        });
      }
    }

    $('step-number').textContent = `Part ${frame.stepIndex + 1} of ${frame.totalSteps}`;
    $('guide-progress').textContent = `Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
    $('step-title').textContent = step.title;
    $('step-prompt').textContent = step.prompt;
    $('step-detail').textContent = step.detail || '';

    const running = snap && snap.status === 'running';
    const phase = snap && snap.breathPhase;
    if (running && !isOwnPace() && phase === 'inhale') {
      $('cue-label').textContent = 'Inhale';
      $('step-cue').textContent = cue.inhale;
    } else if (running && !isOwnPace() && phase === 'exhale') {
      $('cue-label').textContent = 'Exhale';
      $('step-cue').textContent = cue.exhale;
    } else {
      $('cue-label').textContent = 'Inhale → Exhale';
      $('step-cue').textContent = `In: ${cue.inhale}  Out: ${cue.exhale}`;
    }

    const exBox = $('step-example-box');
    const exText = $('step-example');
    if (step.example) {
      exBox.hidden = false;
      exText.textContent = step.example;
    } else {
      exBox.hidden = true;
    }

    const dots = $('step-dots');
    if (dots.childElementCount !== frame.totalSteps) {
      dots.innerHTML = '';
      for (let i = 0; i < frame.totalSteps; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Jump to part ${i + 1}: ${course[i].title}`);
        b.addEventListener('click', () => {
          const slots = CUR.flattenCourse(course);
          const first = slots.find(s => s.stepIndex === i);
          if (first) {
            breathOffset = first.globalIndex * (practice.preferences.cuePace || 1);
            renderAllGuide(clock ? clock.snapshot() : null);
          }
        });
        dots.appendChild(b);
      }
    }
    Array.from(dots.children).forEach((b, i) => {
      b.setAttribute('aria-current', i === frame.stepIndex ? 'step' : 'false');
    });

    const holdBtn = $('guide-hold');
    holdBtn.setAttribute('aria-pressed', held ? 'true' : 'false');
    holdBtn.textContent = held ? 'Resume auto-advance' : 'Hold this breath';

    $('step-prev').disabled = breathOffset <= 0;
    $('step-next').disabled = frame.breathNumber >= frame.totalBreaths;
    $('guide-status').textContent = held
      ? 'Paused on this instruction. Click Resume auto-advance when ready.'
      : `Automatically advances every ${practice.preferences.cuePace || 1} breath${(practice.preferences.cuePace || 1) > 1 ? 's' : ''}.`;

    renderLiveRouteStrip(stopIdx, concealed);
  }

  function renderAllGuide(snap) {
    renderPrimaryCue(snap);
    renderDrawerGuide(snap);
  }

  function renderLiveRouteStrip(activeIdx, concealed) {
    const palace = activePalace();
    const targetStop = activeStop();
    const kindLabel = palace.kind === 'extend' ? 'Extended into imagination' : palace.kind === 'imagined' ? 'Imaginary palace' : 'Familiar place';
    $('live-route-title').textContent = `${palace.name} · ${kindLabel} (${palace.stops.length} landmarks)`;

    const strip = $('live-route-strip');
    strip.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'live-route-stop';
      btn.dataset.active = i === activeIdx ? 'true' : 'false';
      btn.dataset.target = stop.id === targetStop.id ? 'true' : 'false';
      const label = concealed ? `Landmark ${i + 1} (hidden)` : stop.name;
      const dot = L.hasStopContent(stop) ? '<span class="stop-dot" title="Encoded"></span>' : '';
      btn.innerHTML = `<span class="stop-idx">${i + 1}</span><span>${escapeHtml(label)}</span>${dot}`;
      btn.addEventListener('click', () => {
        selectedStopId = stop.id;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      li.appendChild(btn);
      strip.appendChild(li);
    });
  }

  // ---- Automatic Exact Breath-Synced Clock Loop ----

  function pulseBellIcon() {
    const btn = $('quick-bell');
    if (!btn) return;
    btn.classList.remove('is-ringing');
    void btn.offsetWidth;
    btn.classList.add('is-ringing');
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => btn.classList.remove('is-ringing'), 650);
  }

  function advanceToNextStageAutomatically() {
    const next = CUR.nextStageInPath(state.settings.mode, practice.preferences.masteryStage);
    if (!next) return false;
    state.settings.mode = next.mode;
    practice.preferences.masteryStage = next.stage;
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    if (practice.preferences.stageChime && state.settings.bell) {
      audio.transition();
    }
    prefetchUpcomingCues(4);
    return true;
  }

  function onClockTick(snap) {
    if (!snap) return;

    if (snap.status === 'running' && !isOwnPace()) {
      const phaseChanged = snap.breathPhaseIndex !== lastBreathPhaseIndex;
      const cycleAdvanced = lastBreathCycleIndex !== -1 && snap.breathCycleIndex > lastBreathCycleIndex;
      let justChangedStage = false;

      if (cycleAdvanced && !held) {
        breathOffset += (snap.breathCycleIndex - lastBreathCycleIndex);
        const frame = currentFrame();
        if (frame && frame.done) {
          if (autoContinueStages && !exactStageMode) {
            if (advanceToNextStageAutomatically()) {
              justChangedStage = true;
            } else {
              breathOffset = 0; // loop gently if full path completes with time left
            }
          }
        }
      }

      if (phaseChanged) {
        lastBreathPhaseIndex = snap.breathPhaseIndex;
        lastBreathCycleIndex = snap.breathCycleIndex;

        if (state.settings.bell) {
          audio.cue(snap.breathPhase === 'inhale', true);
          pulseBellIcon();
        }

        const frame = currentFrame();
        if (frame) {
          const stepChanged = !justChangedStage && lastStepIndex !== -1 && frame.stepIndex !== lastStepIndex;
          if (stepChanged && practice.preferences.stageChime && state.settings.bell) {
            audio.transition();
          }

          if (voice && practice.preferences.voice === 'all') {
            const phase = snap.breathPhase === 'exhale' ? 'exhale' : 'inhale';
            const spoken = phase === 'exhale' ? frame.cue.exhale : frame.cue.inhale;
            voice.announceCue(spoken, phase);
            if (phase === 'inhale') prefetchUpcomingCues(4);
          } else if (voice && practice.preferences.voice === 'stages') {
            if (justChangedStage || stepChanged || lastStepIndex === -1) {
              voice.announceStage(frame.step.title, frame.cue.inhale);
              prefetchUpcomingCues(4);
            }
          }
          lastStepIndex = frame.stepIndex;
        }

        renderAllGuide(snap);
      }
    }

    updateOrbVisual(snap);
  }

  function onSessionComplete() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    audio.complete();
    audio.stop();
    if (voice) {
      if (practice.preferences.voice !== 'off') {
        voice.speak('Well done. Return gently to the room.', { phase: 'exhale' });
      } else {
        voice.stop();
      }
    }
    updateOrbVisual(clock ? clock.snapshot() : null);

    const next = CUR.nextStageInPath(state.settings.mode, practice.preferences.masteryStage);
    const comp = $('session-completion');
    if (comp) {
      comp.hidden = false;
      const stageLabel = currentStageLabel();
      $('completion-heading').textContent = `${stageLabel} complete.`;
      $('live-stage-meta').textContent = `${stageLabel} · Complete`;
      $('live-cue-headline').textContent = next ? 'Well done. Ready for the next stage.' : 'Well done. Return gently to the room.';

      const nextBtn = $('completion-next-stage');
      if (next) {
        nextBtn.hidden = false;
        const nextName = next.mode === 'build'
          ? (CUR.STAGES.find(s => s.id === next.stage)?.shortLabel || `Stage ${next.stage}`)
          : (CUR.MODES.find(m => m.id === next.mode)?.label || 'Next stage');
        nextBtn.textContent = `Start ${nextName}`;
        $('completion-copy').textContent = `Next up: ${nextName}. Press Start when ready, or open your palaces to save a note.`;
      } else {
        nextBtn.hidden = true;
        $('completion-copy').textContent = 'You completed the full cycle. Open your palaces to note any memories or insights.';
      }
    }
  }

  function tickLoop() {
    if (!clock) return;
    const snap = clock.snapshot();
    if (snap.status === 'running') {
      clock.tick();
      rafId = requestAnimationFrame(tickLoop);
    }
  }

  function startSession() {
    $('session-completion').hidden = true;
    rebuildCourse(true);
    held = false;
    lastBreathPhaseIndex = -1;
    lastBreathCycleIndex = 0;
    lastStepIndex = -1;

    if (voice && practice.preferences.voice !== 'off') {
      voice.unlock();
      prefetchUpcomingCues(4);
    }

    const duration = sessionDurationSeconds();
    const inh = isOwnPace() ? 5 : (state.settings.inhale || 5);
    const exh = isOwnPace() ? 5 : (state.settings.exhale || 5);

    clock = new EX.ExerciseClock({
      exercise: 'stream',
      duration,
      inhaleSeconds: inh,
      exhaleSeconds: exh,
      onTick: onClockTick,
      onComplete: onSessionComplete
    });

    audio.start({
      frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
      bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
      ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
    });

    clock.start();
    const snap = clock.snapshot();
    onClockTick(snap);
    if (isOwnPace() && voice && practice.preferences.voice !== 'off') {
      const f = currentFrame();
      if (f) voice.speak(f.cue.inhale, { phase: 'inhale' });
    }
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tickLoop);
  }

  function toggleSession() {
    if (!clock) {
      startSession();
      return;
    }
    const snap = clock.snapshot();
    if (snap.status === 'running') {
      clock.pause();
      cancelAnimationFrame(rafId);
      rafId = 0;
      audio.stop();
      if (voice) voice.stop();
      updateOrbVisual(clock.snapshot());
      renderAllGuide(clock.snapshot());
    } else if (snap.status === 'paused') {
      audio.start({
        frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
      });
      clock.resume();
      updateOrbVisual(clock.snapshot());
      renderAllGuide(clock.snapshot());
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tickLoop);
    } else {
      startSession();
    }
  }

  function endSession() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (clock) {
      clock.end();
      clock = null;
    }
    audio.stop();
    if (voice) voice.stop();
    held = false;
    lastBreathPhaseIndex = -1;
    lastBreathCycleIndex = -1;
    $('session-completion').hidden = true;
    rebuildCourse(true);
    updateOrbVisual(null);
    renderAllGuide(null);
  }

  // ---- Rhythm & Audio Controls Sync ----

  function currentRhythmPreset() {
    if (state.settings.rhythm === 'own') return 'own';
    const key = `${state.settings.inhale || 5}-${state.settings.exhale || 5}`;
    return ['4-4', '4-6', '5-5', '6-6'].includes(key) ? key : 'custom';
  }

  function syncSettingsUI() {
    $('session-length').value = exactStageMode ? '0' : String(state.settings.minutes || 10);
    const preset = currentRhythmPreset();
    $('breathing-rhythm').value = preset;
    $('inhale-seconds').value = String(state.settings.inhale || 5);
    $('exhale-seconds').value = String(state.settings.exhale || 5);
    const own = state.settings.rhythm === 'own';
    $('inhale-seconds').disabled = own;
    $('exhale-seconds').disabled = own;
    $('cue-pace').value = String(practice.preferences.cuePace || 1);
    $('auto-advance-stages').checked = autoContinueStages;

    $('bell-enabled').checked = Boolean(state.settings.bell);
    $('stage-chime-enabled').checked = Boolean(practice.preferences.stageChime);
    $('ambient-enabled').checked = Boolean(state.settings.ambient);
    $('ambient-frequency').value = String(state.settings.frequency || 10);
    $('bell-volume').value = String(Math.round((state.settings.volume ?? 0.85) * 100));
    $('ambient-volume').value = String(Math.round((practice.preferences.ambientVolume ?? 0.75) * 100));
    $('voice-mode').value = practice.preferences.voice || 'off';
    $('voice-persona').value = practice.preferences.voiceName || 'Kore';
    $('voice-rate').value = String(Math.round((practice.preferences.voiceRate ?? 0.9) * 100));
    $('quick-voice-toggle').checked = (practice.preferences.voice || 'off') !== 'off';

    $('quick-bell').setAttribute('aria-pressed', state.settings.bell ? 'true' : 'false');
    $('quick-bell-label').textContent = state.settings.bell ? 'Bell on' : 'Bell off';

    const inh = state.settings.inhale || 5;
    const exh = state.settings.exhale || 5;
    const pace = practice.preferences.cuePace || 1;
    const autoText = (!exactStageMode && autoContinueStages) ? ' · auto-advances stages' : '';
    $('rhythm-note').textContent = own
      ? 'Natural breath · advance instructions manually in the panel below'
      : `${inh}s in · ${exh}s out · ${pace} breath${pace > 1 ? 's' : ''} per instruction${autoText}`;
  }

  function applyRhythmSettings() {
    const lengthChoice = Number($('session-length').value);
    if (lengthChoice === 0) {
      exactStageMode = true;
    } else {
      exactStageMode = false;
      state.settings.minutes = Math.max(1, Math.min(60, lengthChoice || 10));
    }

    const choice = $('breathing-rhythm').value;
    let inh = Math.max(2, Math.min(12, Math.round(Number($('inhale-seconds').value) || 5)));
    let exh = Math.max(2, Math.min(12, Math.round(Number($('exhale-seconds').value) || 5)));

    if (choice === '4-4') { inh = 4; exh = 4; }
    else if (choice === '4-6') { inh = 4; exh = 6; }
    else if (choice === '5-5') { inh = 5; exh = 5; }
    else if (choice === '6-6') { inh = 6; exh = 6; }

    state.settings.rhythm = choice === 'own' ? 'own' : 'paced';
    state.settings.inhale = inh;
    state.settings.exhale = exh;
    practice.preferences.cuePace = Math.max(1, Math.min(3, Number($('cue-pace').value) || 1));

    saveAll();
    syncSettingsUI();

    if (clock && clock.snapshot().status === 'running') {
      if (!isOwnPace()) clock.setBreathTiming(inh, exh);
      $('timer-message').textContent = 'Rhythm updated smoothly.';
    } else {
      updateOrbVisual(clock ? clock.snapshot() : null);
      $('timer-message').textContent = 'Rhythm saved.';
    }
    renderAllGuide(clock ? clock.snapshot() : null);
  }

  // ---- Palace, Spatial SVG Map, Route Check, 5-Element Card, Entrance Hall ----

  function renderPresetOptions() {
    const sel = $('preset-select');
    if (!sel || sel.options.length > 0) return;
    CUR.PALACE_PRESETS.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      sel.appendChild(opt);
    });
  }

  function renderDueBanner() {
    const due = L.getDueStops(state.palaces, practice, Date.now());
    const banner = $('due-banner');
    if (!due.length) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    $('due-banner-text').textContent = due.length === 1
      ? `1 memory landmark is due for delayed recall: “${due[0].stopName}” in ${due[0].palaceName}.`
      : `${due.length} memory landmarks are due for delayed recall across your palaces.`;
  }

  function renderSpatialMap(palace) {
    const container = $('palace-map');
    const stops = palace.stops;
    const concealed = Boolean(routeCheck);
    const spacing = 148;
    const padX = 76;
    const width = Math.max(460, padX * 2 + Math.max(0, stops.length - 1) * spacing);
    const height = 116;
    const y = 48;

    const edges = [];
    for (let i = 0; i < stops.length - 1; i++) {
      edges.push(`<line x1="${padX + i * spacing + 20}" y1="${y}" x2="${padX + (i + 1) * spacing - 20}" y2="${y}" stroke="#b9b098" stroke-width="1.5" />`);
    }

    const active = activeStop();
    const nodes = stops.map((stop, i) => {
      const cx = padX + i * spacing;
      const isSelected = stop.id === active.id;
      const hasNote = L.hasStopContent(stop);
      const sMeta = L.ensureStopMeta(practice, stop.id);
      const due = hasNote ? L.describeDueState(sMeta.review, Date.now()) : null;
      const fill = isSelected ? '#eef1e8' : hasNote ? '#f1ebd9' : '#fbf8ef';
      const stroke = isSelected ? '#4f5e4d' : due && due.isDue ? '#8c6b32' : '#756a49';
      const rawName = concealed ? `Landmark ${i + 1}` : stop.name;
      const short = rawName.length > 16 ? `${rawName.slice(0, 15)}…` : rawName;
      const areaLabel = sMeta.identityArea ? sMeta.identityArea : '';
      return `
        <g class="map-node" data-stop-id="${escapeHtml(stop.id)}" tabindex="0" role="button" aria-label="Select landmark ${i + 1}: ${escapeHtml(rawName)}">
          ${isSelected ? `<circle cx="${cx}" cy="${y}" r="24" fill="none" stroke="#4f5e4d" stroke-width="1.5" opacity="0.55" />` : ''}
          <circle cx="${cx}" cy="${y}" r="18" fill="${fill}" stroke="${stroke}" stroke-width="${isSelected ? 2 : 1.5}" />
          <text x="${cx}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="600" fill="#23211a">${i + 1}</text>
          <text x="${cx}" y="${y + 38}" text-anchor="middle" font-size="12" fill="#23211a">${escapeHtml(short)}</text>
          ${areaLabel ? `<text x="${cx}" y="${y + 54}" text-anchor="middle" font-size="10" fill="#6b6454">${escapeHtml(areaLabel)}</text>` : ''}
        </g>
      `;
    });

    container.innerHTML = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Palace spatial route with ${stops.length} landmarks">${edges.join('')}${nodes.join('')}</svg>`;
    container.querySelectorAll('.map-node').forEach(node => {
      const pick = () => {
        selectedStopId = node.dataset.stopId;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      };
      node.addEventListener('click', pick);
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pick();
        }
      });
    });
  }

  function renderRouteCheck(palace) {
    const panel = $('route-check-panel');
    const toggle = $('toggle-route-check');
    if (!routeCheck) {
      panel.hidden = true;
      toggle.setAttribute('aria-pressed', 'false');
      toggle.textContent = 'Test route from memory';
      return;
    }

    panel.hidden = false;
    toggle.setAttribute('aria-pressed', 'true');
    toggle.textContent = 'Close route test';

    const list = $('route-check-list');
    list.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const li = document.createElement('li');
      const isRevealed = Boolean(routeCheck.revealed[i]);
      const outcome = routeCheck.outcomes[i] || '';
      li.innerHTML = `
        <span class="route-check-name"><strong>${i + 1}.</strong> ${isRevealed ? escapeHtml(stop.name) : '<em>Recall this landmark in your mind first…</em>'}</span>
        <span class="route-check-btns">
          ${!isRevealed ? `<button type="button" class="button button-compact" data-act="reveal">Reveal</button>` : ''}
          <button type="button" class="button button-compact" data-act="recalled" aria-pressed="${outcome === 'recalled'}">Recalled</button>
          <button type="button" class="button button-compact" data-act="peeked" aria-pressed="${outcome === 'peeked'}">Needed peek</button>
        </span>
      `;
      const revBtn = li.querySelector('[data-act="reveal"]');
      if (revBtn) {
        revBtn.addEventListener('click', () => {
          routeCheck = L.revealRouteStop(routeCheck, i);
          renderRouteCheck(palace);
        });
      }
      li.querySelector('[data-act="recalled"]').addEventListener('click', () => {
        routeCheck = L.revealRouteStop(routeCheck, i);
        routeCheck = L.markRouteStop(routeCheck, i, 'recalled');
        renderRouteCheck(palace);
      });
      li.querySelector('[data-act="peeked"]').addEventListener('click', () => {
        routeCheck = L.revealRouteStop(routeCheck, i);
        routeCheck = L.markRouteStop(routeCheck, i, 'peeked');
        renderRouteCheck(palace);
      });
      list.appendChild(li);
    });

    const passed = L.routeCheckPassed(routeCheck);
    $('route-check-status').textContent = passed
      ? 'All landmarks recalled unaided. Click Mark route verified to record this pass.'
      : 'Walk your palace in order, reveal each landmark to verify, and mark whether you recalled it unaided.';
  }

  function renderPalace() {
    const palace = activePalace();
    const stop = activeStop();
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    const sMeta = L.ensureStopMeta(practice, stop.id);

    const sel = $('palace-select');
    sel.innerHTML = '';
    state.palaces.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      if (p.id === palace.id) opt.selected = true;
      sel.appendChild(opt);
    });

    $('place-kind').value = palace.kind || 'imagined';

    const kindDesc = palace.kind === 'extend'
      ? 'Extended into imagination — bridge smoothly from a familiar place across a threshold into newly imagined space.'
      : palace.kind === 'imagined'
        ? 'Wholly imaginary palace — keep landmarks vivid, high-contrast, and in one clean order.'
        : 'Familiar known place — warm-up route using effortless spatial memory.';
    $('route-description').textContent = pMeta.purpose ? `${pMeta.purpose} (${kindDesc})` : kindDesc;

    const stats = L.getPalaceStats(palace, practice, Date.now());
    const doorText = pMeta.doorSymbol ? ` · Hub emblem: ${pMeta.doorSymbol}` : '';
    $('palace-stats-line').textContent = `${stats.encoded} of ${stats.totalStops} landmarks encoded · ${stats.dueCount} due for recall · ${pMeta.routeChecksPassed || 0} route checks passed${doorText}`;

    renderDueBanner();
    renderSpatialMap(palace);
    renderRouteCheck(palace);

    const stopsEl = $('palace-stops');
    stopsEl.innerHTML = '';
    palace.stops.forEach((st, i) => {
      const stMeta = L.ensureStopMeta(practice, st.id);
      const hasNote = L.hasStopContent(st);
      const due = hasNote ? L.describeDueState(stMeta.review, Date.now()) : null;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stop-card';
      btn.setAttribute('aria-pressed', st.id === stop.id ? 'true' : 'false');
      const areaBadge = stMeta.identityArea ? ` · ${stMeta.identityArea}` : '';
      const preview = routeCheck
        ? 'Hidden during route test'
        : (st.cue ? st.cue.slice(0, 62) + (st.cue.length > 62 ? '…' : '') : 'Empty landmark — ready to encode');
      const dueText = due ? due.label : '';
      btn.innerHTML = `
        <span class="stop-card-num">Landmark ${i + 1}${escapeHtml(areaBadge)}</span>
        <strong class="stop-card-name">${routeCheck ? `Landmark ${i + 1}` : escapeHtml(st.name)}</strong>
        <span class="stop-card-preview">${escapeHtml(preview)}</span>
        ${dueText ? `<span class="stop-card-due" data-due="${due.isDue ? 'true' : 'false'}">${escapeHtml(dueText)}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        selectedStopId = st.id;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      stopsEl.appendChild(btn);
    });

    const idx = palace.stops.findIndex(s => s.id === stop.id);
    $('current-stop-label').textContent = `Landmark ${idx + 1} · ${stop.name}`;
    const hasCurrentNote = L.hasStopContent(stop);
    const currentDue = hasCurrentNote ? L.describeDueState(sMeta.review, Date.now()) : null;
    $('stop-review-badge').textContent = currentDue
      ? `${currentDue.label}${sMeta.review.streak ? ` · Streak ${sMeta.review.streak}` : ''}`
      : 'No memory card stored yet on this landmark.';

    const revealBtn = $('reveal-reminder');
    revealBtn.hidden = !hasCurrentNote;
    revealBtn.setAttribute('aria-expanded', revealed ? 'true' : 'false');
    revealBtn.textContent = revealed ? 'Hide stored memory' : 'Reveal stored memory';

    const revealBox = $('memory-reveal');
    const assessBox = $('recall-assess');
    if (hasCurrentNote && revealed) {
      revealBox.hidden = false;
      const rows = [];
      if (sMeta.identityArea) rows.push(['Identity area', sMeta.identityArea]);
      if (sMeta.eventDate) rows.push(['When', sMeta.eventDate]);
      if (sMeta.certainty) rows.push(['Certainty', sMeta.certainty]);
      if (stop.cue) rows.push(['1. Vivid symbol', stop.cue]);
      if (stop.event) rows.push(['2. Real event', stop.event]);
      if (sMeta.feelingThen) rows.push(['3. Felt then', sMeta.feelingThen]);
      if (stop.meaning) rows.push(['4. Meaning today', stop.meaning]);
      if (stop.action) rows.push(['5. Next action', stop.action]);
      if (sMeta.uncertaintyNote) rows.push(['Uncertain / open', sMeta.uncertaintyNote]);
      revealBox.innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join('')}</dl>`;

      assessBox.hidden = false;
      const dueStops = L.getDueStops(state.palaces, practice, Date.now()).filter(d => d.stopId !== stop.id);
      $('next-due-stop').hidden = dueStops.length === 0;
    } else {
      revealBox.hidden = true;
      assessBox.hidden = true;
    }

    // 5-Element Memory Card inputs
    $('note-area').value = sMeta.identityArea || '';
    $('note-date').value = sMeta.eventDate || '';
    $('note-certainty').value = sMeta.certainty || '';
    $('note-cue').value = stop.cue || '';
    $('note-event').value = stop.event || '';
    $('note-feeling-then').value = sMeta.feelingThen || '';
    $('note-meaning').value = stop.meaning || '';
    $('note-action').value = stop.action || '';
    $('note-uncertainty').value = sMeta.uncertaintyNote || '';

    // Meaning History
    const mHistory = sMeta.meaningHistory || [];
    $('meaning-history-count').textContent = String(mHistory.length);
    const mList = $('meaning-history-list');
    mList.innerHTML = mHistory.length
      ? mHistory.map(entry => `<li><span class="hist-date">${escapeHtml(formatShortDate(entry.recordedAt))}</span><span>${escapeHtml(entry.text)}</span></li>`).join('')
      : '<li class="micro">Archive your current meaning before revising it to track identity growth over time.</li>';

    // Real-World Action Log
    const aLog = sMeta.actionLog || [];
    const aList = $('action-log-list');
    aList.innerHTML = aLog.length
      ? aLog.map(entry => `<li><span class="hist-date">${escapeHtml(formatShortDate(entry.triedAt))} · ${escapeHtml(entry.status)}</span><span>${escapeHtml(entry.outcome || entry.action)}</span></li>`).join('')
      : '<li class="micro">Log what happened when you tried this action in real life.</li>';

    // Route & Landmark Editor
    $('palace-name').value = palace.name || '';
    $('palace-door-symbol').value = pMeta.doorSymbol || '';
    $('palace-purpose').value = pMeta.purpose || '';

    const editors = $('stop-editors');
    editors.innerHTML = '';
    palace.stops.forEach((st, i) => {
      const row = document.createElement('div');
      row.className = 'stop-editor-row';
      row.innerHTML = `
        <span class="stop-editor-num">${i + 1}</span>
        <input type="text" value="${escapeHtml(st.name)}" aria-label="Landmark ${i + 1} name">
        <button type="button" class="button button-compact" data-move="-1" ${i === 0 ? 'disabled' : ''} title="Move earlier">↑</button>
        <button type="button" class="button button-compact" data-move="1" ${i === palace.stops.length - 1 ? 'disabled' : ''} title="Move later">↓</button>
        <button type="button" class="text-button" data-remove="1" ${palace.stops.length <= 2 ? 'disabled' : ''}>Remove</button>
      `;
      const input = row.querySelector('input');
      input.addEventListener('input', () => {
        st.name = input.value.trim() || `Landmark ${i + 1}`;
        saveAll();
        renderSpatialMap(palace);
        renderAllGuide(clock ? clock.snapshot() : null);
      });
      row.querySelectorAll('[data-move]').forEach(btn => {
        btn.addEventListener('click', () => {
          const dir = Number(btn.dataset.move);
          const target = i + dir;
          if (target < 0 || target >= palace.stops.length) return;
          const [moved] = palace.stops.splice(i, 1);
          palace.stops.splice(target, 0, moved);
          saveAll();
          renderPalace();
          renderAllGuide(clock ? clock.snapshot() : null);
        });
      });
      row.querySelector('[data-remove]').addEventListener('click', () => {
        if (palace.stops.length <= 2) return;
        palace.stops.splice(i, 1);
        if (selectedStopId === st.id) selectedStopId = palace.stops[0].id;
        saveAll();
        renderPalace();
        renderAllGuide(clock ? clock.snapshot() : null);
      });
      editors.appendChild(row);
    });

    $('delete-palace').disabled = state.palaces.length <= 1;

    // Persistent Hub (All Palaces Index)
    $('palace-count').textContent = String(state.palaces.length);
    const idxList = $('palace-index-list');
    idxList.innerHTML = '';
    state.palaces.forEach(p => {
      const meta = L.ensurePalaceMeta(practice, p.id);
      const pStats = L.getPalaceStats(p, practice, Date.now());
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'palace-door-card';
      item.dataset.active = p.id === palace.id ? 'true' : 'false';
      const emblem = meta.doorSymbol || (p.kind === 'imagined' ? 'Star' : p.kind === 'extend' ? 'Arch' : 'Key');
      item.innerHTML = `
        <span class="door-emblem">${escapeHtml(emblem)}</span>
        <strong>${escapeHtml(p.name)}</strong>
        <span class="micro">${pStats.encoded}/${pStats.totalStops} encoded${pStats.dueCount ? ` · ${pStats.dueCount} due` : ''}</span>
      `;
      item.addEventListener('click', () => {
        state.activePalaceId = p.id;
        selectedStopId = p.stops[0] ? p.stops[0].id : '';
        revealed = false;
        routeCheck = null;
        saveAll();
        rebuildCourse(false);
        renderPalace();
        renderAllGuide(clock ? clock.snapshot() : null);
      });
      idxList.appendChild(item);
    });
  }

  // ---- Event Wiring ----

  function setDrawerOpen(open) {
    const drawer = $('extra-studio-drawer');
    const btn = $('toggle-extra-panel');
    if (!drawer || !btn) return;
    drawer.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open
      ? 'Hide instructions, stages & palaces'
      : 'Show instructions, stages & palaces';
  }

  $('toggle-extra-panel').addEventListener('click', () => {
    const drawer = $('extra-studio-drawer');
    const willOpen = drawer.hidden;
    setDrawerOpen(willOpen);
    if (willOpen) {
      drawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // Primary metronome controls
  $('breath-orb').addEventListener('click', toggleSession);
  $('timer-toggle').addEventListener('click', toggleSession);
  $('timer-end').addEventListener('click', endSession);

  $('quick-bell').addEventListener('click', () => {
    state.settings.bell = !state.settings.bell;
    saveAll();
    syncSettingsUI();
    if (clock && clock.snapshot().status === 'running') {
      audio.bellVolume = state.settings.bell ? (state.settings.volume ?? 0.85) : 0;
    }
  });

  $('quick-voice-toggle').addEventListener('change', () => {
    const enabled = Boolean($('quick-voice-toggle').checked);
    practice.preferences.voice = enabled ? 'all' : 'off';
    if (voice) {
      if (enabled) voice.unlock();
      voice.configure({
        mode: practice.preferences.voice,
        rate: practice.preferences.voiceRate,
        voiceName: practice.preferences.voiceName
      });
    }
    saveAll();
    syncSettingsUI();
    if (enabled) {
      prefetchUpcomingCues(4);
      const snap = clock ? clock.snapshot() : null;
      if (snap && snap.status === 'running') {
        const f = currentFrame();
        if (f && f.cue) {
          const phase = snap.breathPhase === 'exhale' ? 'exhale' : 'inhale';
          voice.announceCue(phase === 'exhale' ? f.cue.exhale : f.cue.inhale, phase);
        }
      }
    }
  });

  // Completion card actions
  $('completion-next-stage').addEventListener('click', () => {
    if (advanceToNextStageAutomatically()) {
      startSession();
    }
  });
  $('completion-restart').addEventListener('click', () => startSession());
  $('completion-notes').addEventListener('click', () => {
    setDrawerOpen(true);
    const panel = $('notes-panel');
    if (panel) panel.open = true;
    const palaceEl = $('palace');
    if (palaceEl) palaceEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Mode & Stage tabs inside drawer
  $('practice-modes').addEventListener('click', e => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    state.settings.mode = btn.dataset.mode;
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    if (!clock || clock.snapshot().status !== 'running') {
      updateOrbVisual(null);
    }
    renderAllGuide(clock ? clock.snapshot() : null);
    prefetchUpcomingCues(4);
  });

  $('stage-bar').addEventListener('click', e => {
    const btn = e.target.closest('button[data-stage]');
    if (!btn) return;
    state.settings.mode = 'build';
    practice.preferences.masteryStage = btn.dataset.stage;
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    if (!clock || clock.snapshot().status !== 'running') {
      updateOrbVisual(null);
    }
    renderAllGuide(clock ? clock.snapshot() : null);
    prefetchUpcomingCues(4);
  });

  $('auto-advance-stages').addEventListener('change', e => {
    autoContinueStages = Boolean(e.target.checked);
    syncSettingsUI();
  });

  $('open-cbt-palace').addEventListener('click', () => {
    let cbt = state.palaces.find(p => isPalaceCbt(p));
    if (!cbt) {
      const preset = CUR.PALACE_PRESETS.find(p => p.id === 'cbt-palace');
      if (preset) {
        cbt = buildPalaceFromPreset(preset);
        state.palaces.push(cbt);
        applyPresetMeta(cbt, preset);
      }
    }
    if (cbt) {
      state.activePalaceId = cbt.id;
      selectedStopId = cbt.stops[0] ? cbt.stops[0].id : '';
      saveAll();
      rebuildCourse(false);
      renderPalace();
      renderAllGuide(clock ? clock.snapshot() : null);
    }
  });

  // Guide breath steppers inside drawer
  $('step-prev').addEventListener('click', () => {
    const pace = practice.preferences.cuePace || 1;
    breathOffset = Math.max(0, breathOffset - pace);
    renderAllGuide(clock ? clock.snapshot() : null);
    if (isOwnPace() && voice && practice.preferences.voice !== 'off') {
      const f = currentFrame();
      if (f && f.cue) voice.speak(f.cue.inhale, { phase: 'inhale' });
    }
  });
  $('step-next').addEventListener('click', () => {
    const frame = currentFrame();
    const pace = practice.preferences.cuePace || 1;
    if (frame && breathOffset + pace < frame.totalBreaths) {
      breathOffset += pace;
      renderAllGuide(clock ? clock.snapshot() : null);
      if (isOwnPace() && voice && practice.preferences.voice !== 'off') {
        const f = currentFrame();
        if (f && f.cue) voice.speak(f.cue.inhale, { phase: 'inhale' });
        prefetchUpcomingCues(4);
      }
    }
  });
  $('guide-hold').addEventListener('click', () => {
    held = !held;
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  // Rhythm & Sound controls
  $('breathing-rhythm').addEventListener('change', () => {
    const v = $('breathing-rhythm').value;
    if (v === '4-4') { $('inhale-seconds').value = '4'; $('exhale-seconds').value = '4'; }
    else if (v === '4-6') { $('inhale-seconds').value = '4'; $('exhale-seconds').value = '6'; }
    else if (v === '5-5') { $('inhale-seconds').value = '5'; $('exhale-seconds').value = '5'; }
    else if (v === '6-6') { $('inhale-seconds').value = '6'; $('exhale-seconds').value = '6'; }
    const own = v === 'own';
    $('inhale-seconds').disabled = own;
    $('exhale-seconds').disabled = own;
  });

  $('apply-rhythm').addEventListener('click', applyRhythmSettings);
  $('session-length').addEventListener('change', applyRhythmSettings);
  $('cue-pace').addEventListener('change', applyRhythmSettings);

  $('bell-enabled').addEventListener('change', () => {
    state.settings.bell = $('bell-enabled').checked;
    saveAll();
    syncSettingsUI();
    if (clock && clock.snapshot().status === 'running') {
      audio.bellVolume = state.settings.bell ? (state.settings.volume ?? 0.85) : 0;
    }
  });

  $('stage-chime-enabled').addEventListener('change', () => {
    practice.preferences.stageChime = $('stage-chime-enabled').checked;
    saveAll();
  });

  $('ambient-enabled').addEventListener('change', () => {
    state.settings.ambient = $('ambient-enabled').checked;
    saveAll();
    if (clock && clock.snapshot().status === 'running') {
      audio.start({
        frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
      });
    }
  });

  $('ambient-frequency').addEventListener('change', () => {
    state.settings.frequency = Number($('ambient-frequency').value) || 10;
    saveAll();
    if (clock && clock.snapshot().status === 'running' && state.settings.ambient) {
      audio.start({
        frequency: state.settings.frequency,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: practice.preferences.ambientVolume
      });
    }
  });

  $('bell-volume').addEventListener('input', () => {
    state.settings.volume = Math.max(0, Math.min(1.5, Number($('bell-volume').value) / 100));
    audio.bellVolume = state.settings.bell ? state.settings.volume : 0;
    saveAll();
  });

  $('ambient-volume').addEventListener('input', () => {
    practice.preferences.ambientVolume = Math.max(0, Math.min(1.5, Number($('ambient-volume').value) / 100));
    if (typeof audio.setAmbientVolume === 'function') {
      audio.setAmbientVolume(practice.preferences.ambientVolume);
    }
    saveAll();
  });

  $('voice-mode').addEventListener('change', () => {
    practice.preferences.voice = $('voice-mode').value;
    if (voice) {
      if (practice.preferences.voice !== 'off') voice.unlock();
      voice.configure({
        mode: practice.preferences.voice,
        rate: practice.preferences.voiceRate,
        voiceName: practice.preferences.voiceName
      });
    }
    saveAll();
    syncSettingsUI();
    if (practice.preferences.voice !== 'off') prefetchUpcomingCues(4);
  });

  $('voice-persona').addEventListener('change', () => {
    practice.preferences.voiceName = $('voice-persona').value;
    if (voice) {
      voice.configure({
        mode: practice.preferences.voice,
        rate: practice.preferences.voiceRate,
        voiceName: practice.preferences.voiceName
      });
    }
    saveAll();
    if (practice.preferences.voice !== 'off') prefetchUpcomingCues(4);
  });

  $('voice-rate').addEventListener('input', () => {
    practice.preferences.voiceRate = Math.max(0.75, Math.min(1.15, Number($('voice-rate').value) / 100));
    if (voice) {
      voice.configure({
        mode: practice.preferences.voice,
        rate: practice.preferences.voiceRate,
        voiceName: practice.preferences.voiceName
      });
    }
    saveAll();
  });

  $('test-bell').addEventListener('click', () => {
    audio.start({ frequency: 0, bellVolume: state.settings.volume ?? 0.85, ambientVolume: 0 });
    audio.preview();
  });
  $('test-chime').addEventListener('click', () => {
    audio.start({ frequency: 0, bellVolume: state.settings.volume ?? 0.85, ambientVolume: 0 });
    audio.transition();
  });
  $('test-voice').addEventListener('click', () => {
    if (voice) {
      voice.unlock();
      voice.test();
    }
  });

  // Palace & Memory Card actions
  $('palace-select').addEventListener('change', () => {
    state.activePalaceId = $('palace-select').value;
    const p = activePalace();
    selectedStopId = p.stops[0] ? p.stops[0].id : '';
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('place-kind').addEventListener('change', () => {
    activePalace().kind = $('place-kind').value;
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('create-from-preset').addEventListener('click', () => {
    const id = $('preset-select').value;
    const preset = CUR.PALACE_PRESETS.find(p => p.id === id);
    if (!preset) return;
    const palace = buildPalaceFromPreset(preset);
    state.palaces.push(palace);
    state.activePalaceId = palace.id;
    selectedStopId = palace.stops[0] ? palace.stops[0].id : '';
    revealed = false;
    routeCheck = null;
    applyPresetMeta(palace, preset);
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('new-palace').addEventListener('click', () => {
    const kind = $('place-kind').value || 'imagined';
    const palace = C.createPalace(kind, `Palace ${state.palaces.length + 1}`);
    palace.stops = [
      C.createStop('Landmark 1'),
      C.createStop('Landmark 2'),
      C.createStop('Landmark 3'),
      C.createStop('Landmark 4'),
      C.createStop('Landmark 5')
    ];
    state.palaces.push(palace);
    state.activePalaceId = palace.id;
    selectedStopId = palace.stops[0].id;
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('toggle-route-check').addEventListener('click', () => {
    const palace = activePalace();
    routeCheck = routeCheck ? null : L.createRouteCheck(palace.stops);
    renderPalace();
  });

  $('route-check-complete').addEventListener('click', () => {
    const palace = activePalace();
    if (!routeCheck) return;
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    if (L.routeCheckPassed(routeCheck)) {
      pMeta.routeChecksPassed = (pMeta.routeChecksPassed || 0) + 1;
    }
    routeCheck = null;
    saveAll();
    renderPalace();
  });

  $('start-due-review').addEventListener('click', () => {
    const due = L.getDueStops(state.palaces, practice, Date.now());
    if (!due.length) return;
    state.activePalaceId = due[0].palaceId;
    selectedStopId = due[0].stopId;
    revealed = false;
    state.settings.mode = 'recall';
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('reveal-reminder').addEventListener('click', () => {
    revealed = !revealed;
    $('recall-assess-status').textContent = '';
    renderPalace();
  });

  document.querySelectorAll('#recall-assess [data-outcome]').forEach(btn => {
    btn.addEventListener('click', () => {
      const stop = activeStop();
      const sMeta = L.ensureStopMeta(practice, stop.id);
      const updated = L.recordRecallOutcome(sMeta, btn.dataset.outcome, new Date().toISOString());
      practice.stops[stop.id] = updated;
      saveAll();
      const due = L.describeDueState(updated.review, Date.now());
      $('recall-assess-status').textContent = `Logged. ${due.label}.`;
      renderPalace();
    });
  });

  $('next-due-stop').addEventListener('click', () => {
    const stop = activeStop();
    const due = L.getDueStops(state.palaces, practice, Date.now()).filter(d => d.stopId !== stop.id);
    if (!due.length) return;
    state.activePalaceId = due[0].palaceId;
    selectedStopId = due[0].stopId;
    revealed = false;
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  function bindCardInput(id, setter) {
    const el = $(id);
    if (!el) return;
    const handler = () => {
      setter(el.value);
      saveAll();
      renderSpatialMap(activePalace());
      renderDueBanner();
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
  }

  bindCardInput('note-area', v => { L.ensureStopMeta(practice, activeStop().id).identityArea = v; });
  bindCardInput('note-date', v => { L.ensureStopMeta(practice, activeStop().id).eventDate = v.trim(); });
  bindCardInput('note-certainty', v => { L.ensureStopMeta(practice, activeStop().id).certainty = v; });
  bindCardInput('note-cue', v => { activeStop().cue = v; });
  bindCardInput('note-event', v => { activeStop().event = v; });
  bindCardInput('note-feeling-then', v => { L.ensureStopMeta(practice, activeStop().id).feelingThen = v; });
  bindCardInput('note-meaning', v => { activeStop().meaning = v; });
  bindCardInput('note-action', v => { activeStop().action = v; });
  bindCardInput('note-uncertainty', v => { L.ensureStopMeta(practice, activeStop().id).uncertaintyNote = v; });

  $('save-meaning-revision').addEventListener('click', () => {
    const stop = activeStop();
    const text = (stop.meaning || '').trim();
    if (!text) return;
    const sMeta = L.ensureStopMeta(practice, stop.id);
    practice.stops[stop.id] = L.addMeaningRevision(sMeta, text, new Date().toISOString());
    saveAll();
    renderPalace();
  });

  $('log-action-outcome').addEventListener('click', () => {
    const stop = activeStop();
    const noteEl = $('action-outcome-note');
    const statusEl = $('action-outcome-status');
    const outcome = noteEl.value.trim();
    if (!outcome && !stop.action) return;
    const sMeta = L.ensureStopMeta(practice, stop.id);
    practice.stops[stop.id] = L.addActionOutcome(sMeta, {
      action: stop.action || outcome,
      status: statusEl.value,
      outcome
    }, new Date().toISOString());
    noteEl.value = '';
    saveAll();
    renderPalace();
  });

  $('clear-reminder').addEventListener('click', async () => {
    const ok = await confirmDialog('Clear this landmark’s card?', 'This removes the stored symbol, event, feelings, meaning, and action for this landmark.', 'Clear card');
    if (!ok) return;
    const stop = activeStop();
    stop.cue = '';
    stop.event = '';
    stop.meaning = '';
    stop.action = '';
    const sMeta = L.ensureStopMeta(practice, stop.id);
    sMeta.feelingThen = '';
    sMeta.uncertaintyNote = '';
    sMeta.eventDate = '';
    sMeta.certainty = '';
    revealed = false;
    saveAll();
    renderPalace();
  });

  $('palace-name').addEventListener('input', () => {
    activePalace().name = $('palace-name').value.trim() || 'Untitled palace';
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('palace-door-symbol').addEventListener('input', () => {
    L.ensurePalaceMeta(practice, activePalace().id).doorSymbol = $('palace-door-symbol').value.trim();
    saveAll();
    renderPalace();
  });

  $('palace-purpose').addEventListener('input', () => {
    L.ensurePalaceMeta(practice, activePalace().id).purpose = $('palace-purpose').value.trim();
    saveAll();
    renderPalace();
  });

  $('add-stop').addEventListener('click', () => {
    const palace = activePalace();
    const created = C.createStop(`Landmark ${palace.stops.length + 1}`);
    palace.stops.push(created);
    selectedStopId = created.id;
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('delete-palace').addEventListener('click', async () => {
    if (state.palaces.length <= 1) return;
    const palace = activePalace();
    const ok = await confirmDialog(`Delete “${palace.name}”?`, 'All landmarks and memory cards inside this palace will be removed from this browser.', 'Delete palace');
    if (!ok) return;
    state.palaces = state.palaces.filter(p => p.id !== palace.id);
    state.activePalaceId = state.palaces[0].id;
    selectedStopId = state.palaces[0].stops[0] ? state.palaces[0].stops[0].id : '';
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  // Plain & Encrypted Backups
  function downloadJson(content, filename) {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $('export-palaces').addEventListener('click', () => {
    const payload = C.normalizeState(state);
    payload.practice = practice;
    downloadJson(JSON.stringify(payload, null, 2), `self-of-loci-backup-${new Date().toISOString().slice(0, 10)}.json`);
    $('backup-status').textContent = 'Downloaded JSON backup.';
  });

  $('export-encrypted').addEventListener('click', async () => {
    if (!CRYPTO || !CRYPTO.isSupported()) {
      $('backup-status').textContent = 'Encrypted backup requires Web Crypto in this browser.';
      return;
    }
    const pass = await passphraseDialog('Encrypt backup', 'Choose a passphrase (at least 6 characters). You will need it to restore this file.', true);
    if (!pass) return;
    try {
      const payload = C.normalizeState(state);
      payload.practice = practice;
      const encrypted = await CRYPTO.encryptBackup(JSON.stringify(payload), pass);
      downloadJson(encrypted, `self-of-loci-encrypted-${new Date().toISOString().slice(0, 10)}.json`);
      $('backup-status').textContent = 'Downloaded AES-256-GCM encrypted backup.';
    } catch (err) {
      $('backup-status').textContent = err && err.message ? err.message : 'Could not encrypt backup.';
    }
  });

  $('import-palaces').addEventListener('click', () => {
    $('import-palaces-input').value = '';
    $('import-palaces-input').click();
  });

  $('import-palaces-input').addEventListener('change', async () => {
    const file = $('import-palaces-input').files && $('import-palaces-input').files[0];
    if (!file) return;
    try {
      let text = await file.text();
      if (CRYPTO && CRYPTO.isEncryptedEnvelope(text)) {
        const pass = await passphraseDialog('Decrypt backup', 'Enter the passphrase used when this backup was created.', false);
        if (!pass) return;
        text = await CRYPTO.decryptBackup(text, pass);
      }
      const parsedCore = C.parseBackup(text);
      const parsedPractice = L.parsePracticeBackup(text, parsedCore);
      state = parsedCore;
      practice = parsedPractice;
      selectedStopId = activePalace().stops[0] ? activePalace().stops[0].id : '';
      revealed = false;
      routeCheck = null;
      saveAll();
      renderModeAndStageBar();
      syncSettingsUI();
      rebuildCourse(true);
      updateOrbVisual(null);
      renderPalace();
      renderAllGuide(null);
      $('backup-status').textContent = `Restored ${state.palaces.length} palace${state.palaces.length === 1 ? '' : 's'} cleanly.`;
    } catch (err) {
      $('backup-status').textContent = err && err.message ? err.message : 'Could not restore backup file.';
    }
  });

  // Keyboard shortcut: Space starts/pauses metronome when not typing in a form field
  window.addEventListener('keydown', e => {
    if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      toggleSession();
    }
  });

  // ---- Initial Render ----
  setDrawerOpen(false);
  renderPresetOptions();
  renderModeAndStageBar();
  syncSettingsUI();
  rebuildCourse(true);
  updateOrbVisual(null);
  renderPalace();
  renderAllGuide(null);
})();
;

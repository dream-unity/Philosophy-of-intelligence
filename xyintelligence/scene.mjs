/**
 * The six persistent channels form one unified living body. Every visible
 * deformation comes from the engine's continuous coupling, gate, inhibitor,
 * switch, feedback, higher-order meta-rule, or carried charge.
 */
import { CAPACITY, GOAL_TOLERANCE, legalAction } from './engine.mjs?v=field5';

const NS = 'http://www.w3.org/2000/svg';
const NODES = [
  { name: 'Sun', key: 'A', color: '#b48a45' },
  { name: 'Moon', key: 'F', color: '#8585ac' },
  { name: 'Leaf', key: 'J', color: '#568c6d' },
  { name: 'Wave', key: 'L', color: '#4c869c' },
];
const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const clamp = (x, a, b) => Math.max(a, Math.min(b, Number(x) || 0));
const lerp = (a, b, t) => a + (b - a) * t;
const nodeOK = x => Number.isInteger(x) && x >= 0 && x < 4;
const svg = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};
const set = (el, attrs) => {
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
};
const poly = points => points.map((p, i) => (i ? 'L ' : 'M ') + p.x.toFixed(2) + ' ' + p.y.toFixed(2)).join(' ');
const cubic = (path, t) => {
  const u = 1 - t;
  return {
    x: u * u * u * path.a.x + 3 * u * u * t * path.c1.x + 3 * u * t * t * path.c2.x + t * t * t * path.b.x,
    y: u * u * u * path.a.y + 3 * u * u * t * path.c1.y + 3 * u * t * t * path.c2.y + t * t * t * path.b.y,
  };
};
const tangent = (path, t) => {
  const p = cubic(path, Math.max(0, t - .002)), q = cubic(path, Math.min(1, t + .002));
  const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  return { x: (q.x - p.x) / length, y: (q.y - p.y) / length };
};
const pointAtOffset = (path, t, offset) => {
  const p = cubic(path, t), d = tangent(path, t);
  return { x: p.x - d.y * offset, y: p.y + d.x * offset };
};

export class FlowScene {
  constructor(mount, onAction = () => {}) {
    if (!mount) throw new Error('FlowScene requires a mount.');
    this.mount = mount;
    this.onAction = onAction;
    this.model = { state: [2, 1, 2, 1], field: null, selected: null, goal: null, goalNodes: [], active: false, paused: false, motion: true };
    this.hovered = null;
    this.width = 1;
    this.height = 1;
    this.nodeSize = 104;
    this.points = [];
    this.paths = [];
    this.lastNow = null;
    this.lastDraw = -1;
    this.lastA11y = -1;
    this.lastFieldProgress = null;
    this.phaseOffsets = PAIRS.map(() => 0);
    this.deltaTimers = [null, null, null, null];
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    this.frameElement = document.createElement('div');
    this.frameElement.className = 'flow-frame field-frame';
    this.frameElement.setAttribute('role', 'group');
    this.frameElement.setAttribute('aria-label', 'Continuously changing relational object');

    this.svg = svg('svg', { class: 'flow-svg field-svg', role: 'img', 'aria-labelledby': 'field-title field-description' });
    this.title = svg('title', { id: 'field-title' });
    this.title.textContent = 'Six continuously changing relationships';
    this.description = svg('desc', { id: 'field-description' });
    this.defs = svg('defs');
    this.svg.append(this.title, this.description, this.defs);

    this.nexusLayer = svg('g', { 'aria-hidden': 'true' });
    this.nexusCore = svg('ellipse', { class: 'field-nexus' });
    this.nexusLayer.append(this.nexusCore);

    this.meshLayer = svg('g', { 'data-relational-body': '', 'aria-hidden': 'true' });
    this.controlLayer = svg('g', { 'aria-hidden': 'true' });
    this.metaLayer = svg('g', { 'aria-hidden': 'true' });
    this.actionLayer = svg('g', { 'aria-hidden': 'true' });
    this.svg.append(this.nexusLayer, this.meshLayer, this.controlLayer, this.metaLayer, this.actionLayer);

    this.views = PAIRS.map(([a, b], i) => this.createChannel(a, b, i));

    this.previewPath = svg('path', { class: 'field-choice-path is-preview' });
    this.previewHead = svg('path', { class: 'field-choice-head is-preview', d: 'M 0 0 L -10 -5.5 L -7.5 0 L -10 5.5 Z' });
    this.selectionPath = svg('path', { class: 'field-choice-path' });
    this.selectionHead = svg('path', { class: 'field-choice-head', d: 'M 0 0 L -12 -6.5 L -8.5 0 L -12 6.5 Z' });
    this.selectionLabel = svg('text', { class: 'field-choice-label' });
    this.actionLayer.append(this.previewPath, this.previewHead, this.selectionPath, this.selectionHead, this.selectionLabel);

    this.frameElement.append(this.svg);

    this.buttons = NODES.map((node, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'reservoir field-node';
      button.dataset.node = String(i);
      button.style.setProperty('--node-color', node.color);
      button.disabled = true;

      const shell = document.createElement('span');
      shell.className = 'reservoir-shell';
      shell.setAttribute('aria-hidden', 'true');
      const fill = document.createElement('span');
      fill.className = 'reservoir-fill';
      const ticks = document.createElement('span');
      ticks.className = 'reservoir-ticks';
      ticks.innerHTML = '<i></i><i></i><i></i>';
      const band = document.createElement('span');
      band.className = 'reservoir-target-band';
      band.hidden = true;
      shell.append(fill, ticks, band);

      const content = document.createElement('span');
      content.className = 'reservoir-content';
      content.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'reservoir-name';
      label.textContent = node.name;
      const level = document.createElement('span');
      level.className = 'reservoir-level';
      const count = document.createElement('span');
      count.className = 'reservoir-count';
      count.textContent = '0.0';
      const capacity = document.createElement('small');
      capacity.textContent = '/4';
      const trend = document.createElement('span');
      trend.className = 'reservoir-trend';
      trend.textContent = '—';
      level.append(count, capacity);
      content.append(label, level, trend);

      const key = document.createElement('span');
      key.className = 'reservoir-key';
      key.textContent = node.key;
      key.setAttribute('aria-hidden', 'true');

      const delta = document.createElement('span');
      delta.className = 'reservoir-delta';
      delta.setAttribute('aria-hidden', 'true');

      button.append(shell, content, key, delta);
      button.addEventListener('click', () => this.onAction(i));
      button.addEventListener('pointerenter', () => {
        if (!button.disabled) { this.hovered = i; this.drawSelection(); }
      });
      button.addEventListener('pointerleave', () => {
        if (this.hovered === i) { this.hovered = null; this.drawSelection(); }
      });
      this.frameElement.append(button);
      return { button, fill, band, count, trend, delta };
    });

    mount.replaceChildren(this.frameElement);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(mount);
    this.resize();
    this.setWorld(this.model);
  }

  createChannel(a, b, index) {
    const id = 'field-gradient-' + index;
    const gradient = svg('linearGradient', { id, gradientUnits: 'userSpaceOnUse' });
    const first = svg('stop', { offset: '0%', 'stop-color': NODES[a].color, 'stop-opacity': '.32' });
    const middle = svg('stop', { offset: '50%', 'stop-color': NODES[a].color, 'stop-opacity': '.16' });
    const last = svg('stop', { offset: '100%', 'stop-color': NODES[b].color, 'stop-opacity': '.32' });
    gradient.append(first, middle, last);
    this.defs.append(gradient);

    const group = svg('g', { 'data-live-edge': index, 'data-pair': a + '-' + b, class: 'field-channel' });
    const title = svg('title');
    const surface = svg('path', { class: 'field-ribbon', fill: 'url(#' + id + ')' });
    const edgeA = svg('path', { class: 'field-rim' }), edgeB = svg('path', { class: 'field-rim' });
    const strands = Array.from({ length: 7 }, () => svg('path', { class: 'field-strand' }));
    const ribs = Array.from({ length: 11 }, () => svg('path', { class: 'field-rib' }));
    const spine = svg('path', { class: 'field-spine' });
    const inflection = svg('circle', { class: 'field-inflection', r: '10' });
    const packets = Array.from({ length: 5 }, (_, j) => svg('g', { class: 'field-flow-packet' }));
    packets.forEach((p, j) => p.append(
      svg('circle', { r: j % 2 ? 2.5 : 3.9 }),
      svg('path', { d: 'M -6.5 -3.2 L 0 0 L -6.5 3.2', fill: 'none', 'stroke-width': '1.9' }),
    ));
    group.append(title, surface, ...strands, ...ribs, edgeA, edgeB, spine, inflection, ...packets);
    this.meshLayer.append(group);

    const control = svg('g', { class: 'field-controller' });
    const tether = svg('path', { class: 'field-control-tether' });
    const aperture = svg('path', { class: 'field-aperture' });
    const marker = svg('path', { class: 'field-control-marker', d: 'M 0 -8.5 L 8.5 0 L 0 8.5 L -8.5 0 Z' });
    const caption = svg('text', { class: 'field-control-caption' });
    const controlTitle = svg('title');
    control.append(controlTitle, tether, aperture, marker, caption);
    this.controlLayer.append(control);

    const meta = svg('g', { class: 'field-meta-controller' });
    const metaTether = svg('path', { class: 'field-meta-tether' });
    const metaRing = svg('circle', { class: 'field-meta-ring', r: '13' });
    const metaCaption = svg('text', { class: 'field-meta-caption' });
    meta.append(metaTether, metaRing, metaCaption);
    this.metaLayer.append(meta);

    return {
      a, b, index, group, title, gradient, first, middle, last,
      surface, edgeA, edgeB, strands, ribs, spine, inflection, packets,
      control, tether, aperture, marker, caption, controlTitle,
      meta, metaTether, metaRing, metaCaption,
    };
  }

  resize() {
    const rect = this.mount.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    const portrait = this.width < this.height * 1.04;
    this.bodyHeight = Math.max(120, this.height - 10);
    this.bodyWidth = portrait ? Math.max(120, this.width - 10) : Math.min(this.width - 36, this.bodyHeight * 1.24);
    this.nodeSize = portrait ? clamp(this.bodyWidth * .24, 70, 112) : clamp(this.bodyHeight * .185, 68, 118);
    this.frameElement.style.setProperty('--node-size', this.nodeSize + 'px');
    set(this.svg, { viewBox: '0 0 ' + this.width + ' ' + this.height });
    this.lastDraw = -1;
    this.draw(performance.now(), true);
  }

  setWorld(next = {}) {
    this.model = { ...this.model, ...next };
    const selected = this.model.selected, targets = new Set(this.model.goalNodes || []);
    this.buttons.forEach(({ button }, i) => {
      button.disabled = !this.model.active || !!this.model.paused;
      button.classList.toggle('is-selected', selected === i);
      button.classList.toggle('is-goal', targets.has(i));
      button.setAttribute('aria-pressed', String(selected === i));
    });
    if (!this.model.active || this.model.paused) this.hovered = null;
    this.frameElement.classList.toggle('no-motion', this.model.motion === false || this.reducedMotion || !!this.model.paused);
    this.updateBands();
    this.updateFrame(next, true);
  }

  updateBands() {
    const conditions = this.model.goal?.conditions || [];
    this.buttons.forEach(({ band, button }, i) => {
      const condition = conditions.find(c => c.node === i);
      if (!condition) {
        band.hidden = true;
        button.removeAttribute('data-target-low');
        button.removeAttribute('data-target-high');
        button.classList.remove('is-goal-met');
        return;
      }
      const low = clamp(condition.low ?? (condition.op === 'min' ? condition.value : condition.op === 'max' ? 0 : Number(condition.value) - .25), 0, 4);
      const high = clamp(condition.high ?? (condition.op === 'max' ? condition.value : condition.op === 'min' ? 4 : Number(condition.value) + .25), 0, 4);
      band.hidden = false;
      band.style.bottom = (low * 25) + '%';
      band.style.height = (Math.max(.08, high - low) * 25) + '%';
      button.dataset.targetLow = String(low);
      button.dataset.targetHigh = String(high);
    });
  }

  updateFrame(next = {}, force = false) {
    if (next.state) this.model.state = next.state;
    if (next.field) this.model.field = next.field;
    if (next.progress !== undefined) this.model.progress = next.progress;
    const state = this.model.state;
    const conditions = this.model.goal?.conditions || [];
    this.buttons.forEach(({ button, fill, count, trend }, i) => {
      const value = clamp(state?.[i], 0, 4), velocity = Number(this.model.field?.velocity?.[i]) || 0;
      const text = value.toFixed(1);
      if (count.textContent !== text) count.textContent = text;
      fill.style.height = (value * 25) + '%';
      button.dataset.charge = value.toFixed(4);
      const trendText = Math.abs(velocity) < .06 ? '—' : velocity > 0 ? '▲' : '▼';
      if (trend.textContent !== trendText) trend.textContent = trendText;
      trend.dataset.direction = velocity > .06 ? 'up' : velocity < -.06 ? 'down' : 'neutral';
      const cond = conditions.find(c => c.node === i);
      if (cond) {
        const low = cond.low ?? (cond.op === 'min' ? cond.value : cond.op === 'max' ? 0 : cond.value);
        const high = cond.high ?? (cond.op === 'max' ? cond.value : cond.op === 'min' ? CAPACITY : cond.value);
        button.classList.toggle('is-goal-met', value >= low - GOAL_TOLERANCE && value <= high + GOAL_TOLERANCE);
      } else {
        button.classList.remove('is-goal-met');
      }
      let available = true;
      try { available = legalAction(state, i); } catch {}
      button.classList.toggle('is-blocked-now', !available);
    });
    this.draw(performance.now(), force);
  }

  getLinks() {
    const links = this.model.field?.links || [];
    return PAIRS.map(([a, b]) => links.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a)) || {
      id: 'pair-' + a + '-' + b, a, b, signedStrength: 0, flux: 0, gate: 1, kind: 'flow',
    });
  }

  computePoints(links) {
    const cx = this.width / 2, cy = this.height / 2;
    const pad = this.nodeSize * .52 + 4;
    const rx = Math.max(24, this.bodyWidth * .5 - pad), ry = Math.max(24, this.bodyHeight * .5 - pad);
    const base = [
      { x: cx - rx * .05, y: cy - ry },
      { x: cx + rx, y: cy - ry * .02 },
      { x: cx + rx * .05, y: cy + ry },
      { x: cx - rx, y: cy + ry * .03 },
    ];
    const tension = [0, 0, 0, 0], drift = [0, 0, 0, 0];
    for (const link of links) {
      const s = clamp(link.signedStrength, -4.5, 4.5);
      tension[link.a] += Math.abs(s); tension[link.b] += Math.abs(s);
      drift[link.a] -= s; drift[link.b] += s;
    }
    const amplitude = Math.min(24, this.bodyHeight * .038, this.bodyWidth * .048);
    return base.map((p, i) => {
      const charge = clamp(this.model.state?.[i], 0, 4);
      const sideways = clamp(drift[i] / 6, -1, 1) * amplitude;
      const radial = clamp((tension[i] - 4) / 7, -.5, .5) * amplitude * .55;
      const inward = 1 - radial / Math.max(80, this.bodyHeight);
      return {
        x: cx + (p.x - cx) * inward + ((i === 0 || i === 2) ? sideways : 0),
        y: cy + (p.y - cy) * inward + ((i === 1 || i === 3) ? sideways : 0) + (charge - 1.5) * amplitude * .14,
      };
    });
  }

  connection(a, b, strength = 0, index = 0) {
    const p = this.points[a], q = this.points[b], cx = this.width / 2, cy = this.height / 2;
    const dx = q.x - p.x, dy = q.y - p.y, distance = Math.hypot(dx, dy) || 1;
    const ux = dx / distance, uy = dy / distance;
    const port = this.nodeSize * .44;
    const start = { x: p.x + ux * port, y: p.y + uy * port }, end = { x: q.x - ux * port, y: q.y - uy * port };
    const diagonal = (a === 0 && b === 2) || (a === 1 && b === 3);
    const weight = clamp(strength / 4, -1, 1);
    const bend = Math.min(this.bodyWidth, this.bodyHeight);
    if (diagonal) {
      const side = index % 2 ? -1 : 1;
      return {
        a: start, b: end,
        c1: { x: lerp(start.x, end.x, .33) - uy * bend * (.17 * side + .11 * weight), y: lerp(start.y, end.y, .33) + ux * bend * (.17 * side + .11 * weight) },
        c2: { x: lerp(start.x, end.x, .68) + uy * bend * (.15 * side - .1 * weight), y: lerp(start.y, end.y, .68) - ux * bend * (.15 * side - .1 * weight) },
      };
    }
    const attraction = .34 + .16 * Math.abs(weight);
    return {
      a: start, b: end,
      c1: {
        x: lerp(start.x, end.x, .24) + (cx - lerp(start.x, end.x, .24)) * attraction - uy * bend * .068 * weight,
        y: lerp(start.y, end.y, .24) + (cy - lerp(start.y, end.y, .24)) * attraction + ux * bend * .068 * weight,
      },
      c2: {
        x: lerp(start.x, end.x, .76) + (cx - lerp(start.x, end.x, .76)) * attraction + uy * bend * .055 * weight,
        y: lerp(start.y, end.y, .76) + (cy - lerp(start.y, end.y, .76)) * attraction - ux * bend * .055 * weight,
      },
    };
  }

  halfWidth(link, t) {
    const magnitude = clamp(Math.abs(link.signedStrength) / 3.4, 0, 1);
    const scale = Math.min(this.bodyWidth / 610, this.bodyHeight / 540);
    const waist = (13 + 60 * magnitude) * Math.max(.46, scale);
    const taper = .3 + .7 * Math.pow(Math.sin(Math.PI * t), .6);
    const gate = clamp(link.gate ?? 1, 0, 1);
    const pinch = nodeOK(link.controller) ? 1 - (1 - gate) * .88 * Math.exp(-Math.pow((t - .52) / .115, 2)) : 1;
    return waist * taper * pinch;
  }

  draw(now, force = false) {
    if (!force && now - this.lastDraw < 24) return;
    this.lastDraw = now;
    const links = this.getLinks();
    this.points = this.computePoints(links);
    this.buttons.forEach(({ button }, i) => {
      button.style.left = this.points[i].x + 'px';
      button.style.top = this.points[i].y + 'px';
    });

    const totalEnergy = links.reduce((sum, l) => sum + Math.abs(Number(l.signedStrength) || 0), 0);
    const energyFactor = clamp(totalEnergy / 12, 0.25, 1.15);
    set(this.nexusCore, {
      cx: this.width / 2,
      cy: this.height / 2,
      rx: Math.max(24, this.bodyWidth * 0.19 * energyFactor),
      ry: Math.max(24, this.bodyHeight * 0.19 * energyFactor),
      opacity: (0.22 + energyFactor * 0.35).toFixed(3),
    });

    const progress = clamp(this.model.field?.progress ?? this.model.progress, 0, 1);
    this.frameElement.dataset.fieldProgress = progress.toFixed(5);
    this.frameElement.dataset.liveChannels = String(links.length);
    this.frameElement.dataset.activeChannels = String(links.filter(l => Math.abs(l.signedStrength) > .2).length);
    this.frameElement.dataset.objectWidth = this.bodyWidth.toFixed(1);
    this.frameElement.dataset.objectHeight = this.bodyHeight.toFixed(1);
    const rawDelta = this.lastFieldProgress === null ? 0 : progress - this.lastFieldProgress;
    const flowAdvance = rawDelta < 0 ? 0.01 : Math.min(.1, rawDelta);
    this.lastFieldProgress = progress;
    this.views.forEach((view, i) => this.drawChannel(view, links[i], flowAdvance));
    this.drawSelection();

    if (force || now - this.lastA11y > 800) {
      this.lastA11y = now;
      const summary = links.filter(l => Math.abs(l.signedStrength) > .18).map(l => {
        const from = l.signedStrength >= 0 ? l.a : l.b, to = l.signedStrength >= 0 ? l.b : l.a;
        const ctrl = nodeOK(l.controller) ? ', ' + l.kind + ' by ' + NODES[l.controller].name : '';
        const meta = nodeOK(l.metaController) ? ' (meta-rule by ' + NODES[l.metaController].name + ')' : '';
        return NODES[from].name + ' influences ' + NODES[to].name + ctrl + meta;
      }).join('. ');
      this.description.textContent = summary + '. Wider channels exert stronger influence; moving arrows show actual flow. Relationships continuously evolve.';
      this.buttons.forEach(({ button }, i) => {
        const v = clamp(this.model.state?.[i], 0, 4);
        button.setAttribute('aria-label', NODES[i].name + ', ' + v.toFixed(1) + ' of 4 units. Send up to one unit to ' + NODES[(i + 1) % 4].name + '. Key ' + NODES[i].key + '.');
      });
    }
  }

  drawChannel(view, link, flowAdvance) {
    const s = Number(link.signedStrength) || 0, flux = Number(link.flux) || 0;
    const magnitude = clamp(Math.abs(s) / 3.4, 0, 1), gate = clamp(link.gate ?? 1, 0, 1);
    const path = this.connection(view.a, view.b, s, view.index);
    this.paths[view.index] = path;
    const color = s >= 0 ? NODES[view.a].color : NODES[view.b].color;
    view.group.style.setProperty('--channel-color', color);
    set(view.gradient, { x1: path.a.x, y1: path.a.y, x2: path.b.x, y2: path.b.y });
    set(view.middle, { 'stop-color': color, 'stop-opacity': (.1 + magnitude * .18).toFixed(3) });
    set(view.first, { 'stop-opacity': (.12 + magnitude * .32).toFixed(3) });
    set(view.last, { 'stop-opacity': (.12 + magnitude * .32).toFixed(3) });
    set(view.group, {
      'data-from': s >= 0 ? view.a : view.b, 'data-to': s >= 0 ? view.b : view.a,
      'data-strength': s.toFixed(5), 'data-flux': flux.toFixed(5), 'data-gate': gate.toFixed(4),
      'data-kind': link.kind || 'flow',
      'data-controller': nodeOK(link.controller) ? link.controller : '',
      'data-meta-controller': nodeOK(link.metaController) ? link.metaController : '',
    });
    view.title.textContent = NODES[view.a].name + ' / ' + NODES[view.b].name + ': strength ' + s.toFixed(2) + ', actual flow ' + flux.toFixed(2) + (nodeOK(link.controller) ? ', ' + link.kind + ' by ' + NODES[link.controller].name : '');

    const left = [], right = [], middle = [], strandPoints = view.strands.map(() => []);
    for (let j = 0; j <= 28; j++) {
      const t = j / 28, width = this.halfWidth(link, t);
      left.push(pointAtOffset(path, t, -width));
      right.push(pointAtOffset(path, t, width));
      middle.push(cubic(path, t));
      for (let k = 0; k < strandPoints.length; k++) strandPoints[k].push(pointAtOffset(path, t, width * ((k + 1) / 4 - 1)));
    }
    set(view.surface, { d: poly(left) + ' ' + poly([...right].reverse()).replace(/^M /, 'L ') + ' Z' });
    set(view.edgeA, { d: poly(left), opacity: .26 + magnitude * .48 });
    set(view.edgeB, { d: poly(right), opacity: .26 + magnitude * .48 });
    view.strands.forEach((strand, k) => set(strand, { d: poly(strandPoints[k]), opacity: .14 + magnitude * .34 }));
    view.ribs.forEach((rib, k) => {
      const t = (k + 1) / 12, width = this.halfWidth(link, t);
      const p = pointAtOffset(path, t, -width), q = pointAtOffset(path, t, width);
      set(rib, { d: poly([p, q]), opacity: .1 + magnitude * .18 });
    });
    set(view.spine, { d: poly(middle), opacity: .18 + magnitude * .62, 'stroke-width': 1.3 + magnitude * 1.6 });

    // Inflection ring illuminates when a reversal channel crosses near zero
    const showInflection = link.kind === 'reversal' && Math.abs(s) < 0.65;
    view.inflection.style.display = showInflection ? '' : 'none';
    if (showInflection) {
      const mid = cubic(path, 0.5);
      const closeness = 1 - clamp(Math.abs(s) / 0.65, 0, 1);
      set(view.inflection, { cx: mid.x, cy: mid.y, r: 8 + closeness * 7, opacity: (0.25 + closeness * 0.65).toFixed(2) });
    }

    if (!this.model.paused) this.phaseOffsets[view.index] += flowAdvance * flux * 1.45;
    const travelling = this.model.motion !== false && !this.reducedMotion;
    view.packets.forEach((packet, k) => {
      const offset = travelling ? this.phaseOffsets[view.index] : 0;
      const t = ((k / 5 + .11 + offset) % 1 + 1) % 1;
      const p = cubic(path, t), d = tangent(path, t);
      const angle = Math.atan2(d.y, d.x) * 180 / Math.PI + (flux < 0 ? 180 : 0);
      const opacity = clamp(Math.abs(flux) * 1.15, 0, .96) * Math.min(1, t * 12, (1 - t) * 12);
      set(packet, { transform: 'translate(' + p.x + ' ' + p.y + ') rotate(' + angle + ')', opacity });
    });
    this.drawController(view, link, path);
  }

  drawController(view, link, path) {
    const influence = clamp(link.controlAmount ?? 1, 0, 1);
    const show = nodeOK(link.controller) && influence > .001;
    view.control.style.display = show ? '' : 'none';
    view.meta.style.display = 'none';
    set(view.control, { opacity: influence, 'data-control-kind': link.kind || 'gate' });
    if (!show) return;

    const p = cubic(path, .52), controller = this.points[link.controller];
    const gate = clamp(link.gate ?? 1, 0, 1), width = this.halfWidth(link, .52);
    const dx = p.x - controller.x, dy = p.y - controller.y, dist = Math.hypot(dx, dy) || 1;
    const start = { x: controller.x + dx / dist * this.nodeSize * .54, y: controller.y + dy / dist * this.nodeSize * .54 };
    const control = Number(link.controlStrength) || 0;
    const curveSign = link.kind === 'feedback' ? 28 : 17;
    const mid = { x: (start.x + p.x) / 2 - dy / dist * (control || 0.6) * curveSign, y: (start.y + p.y) / 2 + dx / dist * (control || 0.6) * curveSign };
    set(view.tether, { d: 'M ' + start.x + ' ' + start.y + ' Q ' + mid.x + ' ' + mid.y + ' ' + p.x + ' ' + p.y, opacity: .3 + .52 * Math.min(1, Math.abs(control) || 1 - gate), 'stroke-width': 1.25 + Math.abs(control) * 1.5 });

    const d = tangent(path, .52);
    if (link.kind === 'inhibitor') {
      // Double clamping damper bars perpendicular to the ribbon
      const bar1A = { x: p.x - d.x * 4 - d.y * (width + 6), y: p.y - d.y * 4 + d.x * (width + 6) };
      const bar1B = { x: p.x - d.x * 4 + d.y * (width + 6), y: p.y - d.y * 4 - d.x * (width + 6) };
      const bar2A = { x: p.x + d.x * 4 - d.y * (width + 6), y: p.y + d.y * 4 + d.x * (width + 6) };
      const bar2B = { x: p.x + d.x * 4 + d.y * (width + 6), y: p.y + d.y * 4 - d.x * (width + 6) };
      set(view.aperture, { d: poly([bar1A, bar1B]) + ' ' + poly([bar2A, bar2B]), opacity: .3 + (1 - gate) * .65 });
    } else {
      const across = [{ x: p.x - d.y * (width + 6), y: p.y + d.x * (width + 6) }, { x: p.x + d.y * (width + 6), y: p.y - d.x * (width + 6) }];
      set(view.aperture, { d: poly(across), opacity: .25 + (1 - gate) * .55 });
    }

    const rot = link.kind === 'switch' ? clamp((1 - control) * 45, 0, 90) : 0;
    set(view.marker, { transform: 'translate(' + p.x + ' ' + p.y + ') rotate(' + rot.toFixed(1) + ')', opacity: .82 });

    const threshold = Number(link.threshold);
    const captionX = lerp(start.x, mid.x, .58), captionY = lerp(start.y, mid.y, .58) - 9;
    set(view.caption, { x: captionX, y: captionY });
    const labelMap = {
      gate: Math.round(gate * 100) + '% open · ' + threshold,
      inhibitor: '⊘ ' + Math.round((1 - gate) * 100) + '% · ' + threshold,
      feedback: '↻ ' + threshold,
      switch: '⇄ ' + threshold,
    };
    view.caption.textContent = Number.isFinite(threshold) ? (labelMap[link.kind] || '⇄ ' + threshold) : 'control';
    view.controlTitle.textContent = NODES[link.controller].name + ' (' + link.kind + ') around ' + threshold + ' units.';

    // Higher-order meta-rule tether: connects metaController directly to the governed controller point!
    if (nodeOK(link.metaController)) {
      view.meta.style.display = '';
      const metaNode = this.points[link.metaController];
      const mdx = p.x - metaNode.x, mdy = p.y - metaNode.y, mdist = Math.hypot(mdx, mdy) || 1;
      const mStart = { x: metaNode.x + mdx / mdist * this.nodeSize * .54, y: metaNode.y + mdy / mdist * this.nodeSize * .54 };
      const mMid = { x: (mStart.x + p.x) / 2 + mdy / mdist * 24, y: (mStart.y + p.y) / 2 - mdx / mdist * 24 };
      const metaStrength = clamp(link.metaStrength ?? 0, 0, 1);
      set(view.meta, { opacity: (0.45 + metaStrength * 0.55) * influence });
      set(view.metaTether, { d: 'M ' + mStart.x + ' ' + mStart.y + ' Q ' + mMid.x + ' ' + mMid.y + ' ' + p.x + ' ' + p.y });
      set(view.metaRing, { cx: p.x, cy: p.y, r: 12 + metaStrength * 3.5 });
      set(view.metaCaption, { x: lerp(mStart.x, mMid.x, .6), y: lerp(mStart.y, mMid.y, .6) - 8 });
      view.metaCaption.textContent = (link.metaMode === 'invert' ? 'inv ' : 'ovr ') + Number(link.metaThreshold);
    }
  }

  arcGeometry(fromIndex) {
    const target = (fromIndex + 1) % 4;
    const p = this.points[fromIndex], q = this.points[target], cx = this.width / 2, cy = this.height / 2;
    const outward = { x: (p.x + q.x) / 2 - cx, y: (p.y + q.y) / 2 - cy };
    const d = Math.hypot(outward.x, outward.y) || 1;
    const control = { x: (p.x + q.x) / 2 + outward.x / d * 64, y: (p.y + q.y) / 2 + outward.y / d * 64 };
    const t = .72, u = 1 - t;
    const head = {
      x: u * u * p.x + 2 * u * t * control.x + t * t * q.x,
      y: u * u * p.y + 2 * u * t * control.y + t * t * q.y,
      angle: Math.atan2(2 * u * (control.y - p.y) + 2 * t * (q.y - control.y), 2 * u * (control.x - p.x) + 2 * t * (q.x - control.x)) * 180 / Math.PI,
    };
    const mid = { x: .25 * p.x + .5 * control.x + .25 * q.x, y: .25 * p.y + .5 * control.y + .25 * q.y };
    return { path: 'M ' + p.x + ' ' + p.y + ' Q ' + control.x + ' ' + control.y + ' ' + q.x + ' ' + q.y, head, mid };
  }

  drawSelection() {
    const selected = this.model.selected;
    const canShow = this.model.active && !this.model.paused;
    const showSel = nodeOK(selected) && canShow;
    const showPrev = nodeOK(this.hovered) && this.hovered !== selected && canShow;

    this.selectionPath.style.display = showSel ? '' : 'none';
    this.selectionHead.style.display = showSel ? '' : 'none';
    this.selectionLabel.style.display = (showSel || showPrev) ? '' : 'none';
    this.previewPath.style.display = showPrev ? '' : 'none';
    this.previewHead.style.display = showPrev ? '' : 'none';

    if (showSel) {
      const g = this.arcGeometry(selected);
      set(this.selectionPath, { d: g.path });
      set(this.selectionHead, { transform: 'translate(' + g.head.x + ' ' + g.head.y + ') rotate(' + g.head.angle + ')' });
    }
    if (showPrev) {
      const g = this.arcGeometry(this.hovered);
      set(this.previewPath, { d: g.path });
      set(this.previewHead, { transform: 'translate(' + g.head.x + ' ' + g.head.y + ') rotate(' + g.head.angle + ')' });
    }
    const activeNode = showPrev ? this.hovered : showSel ? selected : null;
    if (activeNode !== null) {
      const g = this.arcGeometry(activeNode);
      const src = clamp(this.model.state?.[activeNode], 0, CAPACITY);
      const dst = clamp(this.model.state?.[(activeNode + 1) % 4], 0, CAPACITY);
      const movable = Math.min(1, src, CAPACITY - dst);
      set(this.selectionLabel, { x: g.mid.x, y: g.mid.y - 6 });
      this.selectionLabel.textContent = movable > 0.02 ? '→ +' + movable.toFixed(1) : 'blocked now';
    }
  }

  settle(result = {}) {
    const before = result.before, after = result.after;
    if (Array.isArray(before) && Array.isArray(after) && before.length === 4 && after.length === 4) {
      for (let i = 0; i < 4; i++) {
        const diff = after[i] - before[i];
        const { delta, button } = this.buttons[i];
        if (Math.abs(diff) < 0.05) continue;
        delta.textContent = (diff > 0 ? '+' : '') + diff.toFixed(1);
        delta.classList.toggle('is-pos', diff > 0);
        delta.classList.toggle('is-neg', diff < 0);
        delta.classList.add('is-visible');
        if (this.deltaTimers[i]) window.clearTimeout(this.deltaTimers[i]);
        this.deltaTimers[i] = window.setTimeout(() => delta.classList.remove('is-visible'), 1350);
        if (diff > 0 && this.model.motion !== false && !this.reducedMotion) {
          button.classList.remove('is-arrival');
          button.classList.add('is-arrival');
          window.setTimeout(() => button.classList.remove('is-arrival'), 650);
        }
      }
      return;
    }
    for (const transfer of result.transfers || []) {
      if (!nodeOK(transfer.from) || !nodeOK(transfer.to) || !(transfer.amount > 0)) continue;
      const button = this.buttons[transfer.to].button;
      button.classList.remove('is-arrival');
      if (this.model.motion !== false && !this.reducedMotion) {
        button.classList.add('is-arrival');
        window.setTimeout(() => button.classList.remove('is-arrival'), 650);
      }
    }
  }

  frame(now = performance.now()) {
    if (this.model.paused) return;
    this.draw(now);
  }

  destroy() {
    this.deltaTimers.forEach(t => t && window.clearTimeout(t));
    this.observer?.disconnect();
    this.mount.replaceChildren();
  }
}
export default FlowScene;

/**
 * The object is its current relational structure. It has no independent lattice
 * or ornamental motion: every ribbon joins actual sources and destinations,
 * and every packet represents a committed engine transfer.
 */
import { stageLinks, describeStage, legalAction } from './engine.mjs?v=live3';

const NS = 'http://www.w3.org/2000/svg';
const NODES = [
  { name: 'Sun', key: 'A', color: '#a78035' },
  { name: 'Moon', key: 'F', color: '#83729f' },
  { name: 'Leaf', key: 'J', color: '#4d8468' },
  { name: 'Wave', key: 'L', color: '#478095' },
];
const clamp = (value, low, high) => Math.max(low, Math.min(high, Number(value) || 0));
const validNode = value => Number.isInteger(value) && value >= 0 && value < 4;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const svg = (tag, attributes = {}) => {
  const element = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
};
const set = (element, attributes) => {
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
};
const pathData = path => `M ${path.a.x} ${path.a.y} C ${path.c1.x} ${path.c1.y}, ${path.c2.x} ${path.c2.y}, ${path.b.x} ${path.b.y}`;
const point = (path, t) => {
  const u = 1 - t;
  return {
    x: u ** 3 * path.a.x + 3 * u * u * t * path.c1.x + 3 * u * t * t * path.c2.x + t ** 3 * path.b.x,
    y: u ** 3 * path.a.y + 3 * u * u * t * path.c1.y + 3 * u * t * t * path.c2.y + t ** 3 * path.b.y,
  };
};
const tangent = (path, t) => {
  const a = point(path, Math.max(0, t - .002));
  const b = point(path, Math.min(1, t + .002));
  return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
};

export class FlowScene {
  constructor(mount, onAction = () => {}) {
    if (!mount) throw new Error('FlowScene requires a mount element.');
    this.mount = mount;
    this.onAction = onAction;
    this.model = { state: [2, 1, 2, 1], selected: null, active: false, motion: true, paused: false, live: null };
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    this.edges = [];
    this.edgeViews = [];
    this.particles = [];
    this.afterimages = [];
    this.previousPoints = null;
    this.currentPoints = null;
    this.phaseKey = null;
    this.changedAt = performance.now();
    this.lastNow = null;
    this.lastDraw = -1;
    this.transferCursor = 0;
    this.width = 1;
    this.height = 1;
    this.nodeSize = 96;

    this.frameElement = document.createElement('div');
    this.frameElement.className = 'flow-frame';
    this.frameElement.setAttribute('role', 'group');
    this.frameElement.setAttribute('aria-label', 'Live relational object');
    this.svg = svg('svg', { class: 'flow-svg', role: 'img', 'aria-labelledby': 'live-object-title live-object-description' });
    this.title = svg('title', { id: 'live-object-title' });
    this.title.textContent = 'Changing relational object';
    this.description = svg('desc', { id: 'live-object-description' });
    this.svg.append(this.title, this.description);
    this.ghostLayer = svg('g', { 'aria-hidden': 'true' });
    this.edgeLayer = svg('g', { 'data-live-connections': '', 'aria-hidden': 'true' });
    this.selectionPath = svg('path', { fill: 'none', stroke: 'var(--gold)', 'stroke-width': 2.5, 'stroke-dasharray': '6 8', opacity: .6, 'aria-hidden': 'true' });
    this.selectionHead = svg('path', { d: 'M -10 -6 L 0 0 L -10 6', fill: 'none', stroke: 'var(--gold)', 'stroke-width': 2.2, opacity: .75, 'aria-hidden': 'true' });
    this.transferLayer = svg('g', { 'aria-hidden': 'true' });
    this.dial = svg('g', { 'data-phase-dial': '', 'aria-hidden': 'true' });
    this.dialRing = svg('circle', { r: 30, class: 'stage-ring' });
    this.dialArc = svg('circle', { r: 30, class: 'stage-arc', 'stroke-dasharray': 2 * Math.PI * 30, transform: 'rotate(-90)' });
    this.dialTitle = svg('text', { y: -45, class: 'stage-title' });
    this.dialTitle.textContent = 'LIVE CHANGE';
    this.dialNumber = svg('text', { y: 9, class: 'stage-number' });
    this.dialState = svg('text', { y: 53, class: 'stage-state' });
    this.dial.append(this.dialRing, this.dialArc, this.dialTitle, this.dialNumber, this.dialState);
    this.svg.append(this.ghostLayer, this.edgeLayer, this.selectionPath, this.selectionHead, this.transferLayer, this.dial);
    this.frameElement.append(this.svg);

    this.buttons = NODES.map((node, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'reservoir';
      button.dataset.node = String(index);
      button.style.setProperty('--node-color', node.color);
      button.disabled = true;
      const shell = document.createElement('span');
      shell.className = 'reservoir-shell';
      shell.setAttribute('aria-hidden', 'true');
      const fill = document.createElement('span');
      fill.className = 'reservoir-fill';
      shell.append(fill);
      const content = document.createElement('span');
      content.className = 'reservoir-content';
      content.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      name.className = 'reservoir-name';
      name.textContent = node.name;
      const level = document.createElement('span');
      level.className = 'reservoir-level';
      const count = document.createElement('span');
      count.className = 'reservoir-count';
      count.textContent = '0';
      const capacity = document.createElement('small');
      capacity.textContent = '/4';
      level.append(count, capacity);
      const key = document.createElement('span');
      key.className = 'reservoir-key';
      key.textContent = node.key;
      key.setAttribute('aria-hidden', 'true');
      content.append(name, level);
      button.append(shell, content, key);
      button.addEventListener('click', () => this.onAction(index));
      this.frameElement.append(button);
      return { button, fill, count };
    });
    mount.replaceChildren(this.frameElement);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(mount);
    this.resize();
    this.setWorld(this.model);
  }

  resize() {
    const rect = this.mount.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    const portrait = this.width < this.height * 1.12;
    this.nodeSize = portrait ? clamp(this.width * .195, 64, 88) : clamp(this.height * .17, 62, 118);
    this.frameElement.style.setProperty('--node-size', `${this.nodeSize}px`);
    set(this.svg, { viewBox: `0 0 ${this.width} ${this.height}` });
    this.previousPoints = null;
    this.currentPoints = null;
    this.draw(performance.now(), true);
  }

  pointsForCurrentEdges() {
    const { width: w, height: h, nodeSize: size } = this;
    const cx = w / 2, cy = h / 2;
    const portrait = w < h * 1.12;
    const ry = Math.max(30, (h - size) / 2 - 9);
    const rx = portrait ? Math.max(35, (w - size) / 2 - 12) : Math.min((w - size) / 2 - 16, h * .67);
    const base = [
      { x: cx, y: cy - ry },
      { x: cx + rx, y: cy },
      { x: cx, y: cy + ry },
      { x: cx - rx, y: cy },
    ];
    // A link changes the tension of its own anchors. The displacement remains
    // small, preserving identity and tap targets while the topology reconnects.
    const tension = [0, 0, 0, 0];
    for (const edge of this.edges) {
      tension[edge.from] -= .6;
      tension[edge.to] += .6;
      if (validNode(edge.controller)) tension[edge.controller] += edge.enabled ? .35 : -.35;
    }
    return base.map((p, index) => {
      const shift = clamp(tension[index], -1, 1) * Math.min(18, h * .026);
      if (index === 0 || index === 2) return { x: p.x + shift, y: p.y };
      return { x: p.x, y: p.y + shift };
    });
  }

  setWorld(next = {}) {
    // Retain live by reference: the controller updates its progress each frame.
    this.model = { ...this.model, ...next };
    const state = Array.isArray(this.model.state) ? this.model.state : [2, 1, 2, 1];
    const live = this.model.live;
    const card = live?.card || null;
    const key = card ? `${card.id || JSON.stringify(card)}:${live.step}` : 'idle';
    const changed = key !== this.phaseKey;
    if (changed) {
      this.previousPoints = this.currentPoints?.map(p => ({ ...p })) || null;
      this.changedAt = performance.now();
      this.phaseKey = key;
      this.phaseBefore = Array.isArray(live?.before) ? [...live.before] : [...state];
      if (this.edgeLayer.childNodes.length && this.model.motion !== false && !this.reducedMotion && !this.model.paused) {
        const ghost = this.edgeLayer.cloneNode(true);
        ghost.removeAttribute('data-live-connections');
        ghost.classList.add('relation-afterimage');
        ghost.querySelectorAll('text,title').forEach(element => element.remove());
        ghost.querySelectorAll('[data-live-edge]').forEach(element => element.removeAttribute('data-live-edge'));
        this.ghostLayer.append(ghost);
        this.afterimages.push({ element: ghost, start: this.changedAt });
      }
    }
    if (Array.isArray(live?.before)) this.phaseBefore = [...live.before];
    this.edges = card ? stageLinks(this.phaseBefore || state, card, { type: 'normal' }) : [];
    this.frameElement.dataset.liveStage = String((live?.step || 0) + 1);
    this.frameElement.dataset.liveStages = String(live?.steps || 3);
    this.frameElement.dataset.phaseExecuted = String(!!live?.executed);
    this.frameElement.dataset.programmeCard = card?.id || '';
    this.description.textContent = card ? `Current change ${(live.step || 0) + 1} of ${live.steps || 3}. ${describeStage(card)} ${live.executed ? 'This change has acted.' : 'This change will act shortly.'}` : 'Four reservoirs share six units. Watch their connecting relationships change.';
    this.title.textContent = card ? `Live change ${(live.step || 0) + 1} of ${live.steps || 3}` : 'Changing relational object';
    const selected = Number.isInteger(this.model.selected) ? this.model.selected : null;
    const targets = new Set(this.model.goalNodes || []);
    this.buttons.forEach(({ button, fill, count }, index) => {
      const value = clamp(state[index], 0, 4);
      const available = legalAction(state, index);
      count.textContent = String(value);
      fill.style.height = `${value * 25}%`;
      button.disabled = !this.model.active || !!this.model.paused;
      button.classList.toggle('is-blocked-now', !available);
      button.classList.toggle('is-selected', selected === index);
      button.classList.toggle('is-goal', targets.has(index));
      button.setAttribute('aria-pressed', String(selected === index));
      const blocked = available ? '' : ' Currently blocked; later live changes may make it possible.';
      button.setAttribute('aria-label', `${NODES[index].name}, ${value} of 4 units. Select send to ${NODES[(index + 1) % 4].name}. Key ${NODES[index].key}.${blocked}`);
      button.title = `Select ${NODES[index].name} to ${NODES[(index + 1) % 4].name}${available ? '' : ' — blocked now; may open before the deadline'}`;
    });
    this.frameElement.classList.toggle('no-motion', this.model.motion === false || this.reducedMotion || !!this.model.paused);
    this.buildEdges();
    this.draw(performance.now(), true);
  }

  buildEdges() {
    this.edgeLayer.replaceChildren();
    this.edgeViews = this.edges.map((edge, index) => {
      const color = edge.kind === 'feedback' ? 'var(--violet)' : edge.switched ? 'var(--violet)' : 'var(--green)';
      const group = svg('g', {
        'data-live-edge': index,
        'data-from': edge.from,
        'data-to': edge.to,
        'data-amount': edge.amount,
        'data-actual': edge.actual,
        'data-enabled': edge.enabled,
        'data-open': edge.open,
        'data-kind': edge.kind,
      });
      group.style.setProperty('--edge-color', color);
      const title = svg('title');
      title.textContent = `${NODES[edge.from].name} to ${NODES[edge.to].name}, ${edge.amount} requested, ${edge.actual} moves${edge.blockedReason ? ', blocked by ' + edge.blockedReason : ''}.`;
      const ribbon = svg('path', { class: 'live-ribbon' });
      const strands = Array.from({ length: 5 }, () => svg('path', { class: 'live-strand', 'stroke-width': .8 }));
      const line = svg('path', { class: `live-edge${!edge.enabled ? ' is-disabled' : !edge.open ? ' is-blocked' : ''}` });
      const head = svg('path', { class: 'live-arrow', d: 'M 0 0 L -13 -6 L -9 0 L -13 6 Z' });
      const amount = svg('text', { class: 'live-amount' });
      amount.textContent = String(edge.amount);
      const order = svg('text', { class: 'live-order' });
      order.textContent = this.edges.length > 1 ? `${edge.order}${edge.order === 1 ? 'st' : edge.order === 2 ? 'nd' : 'rd'}` : '';
      group.append(title, ribbon, ...strands, line, head, amount, order);
      let control = null;
      if (validNode(edge.controller)) {
        const tether = svg('path', { class: 'control-tether' });
        const diamond = svg('path', { class: 'gate-diamond', d: 'M 0 -11 L 11 0 L 0 11 L -11 0 Z' });
        const cross = svg('path', { class: 'gate-cross', d: 'M -4 -4 L 4 4 M -4 4 L 4 -4' });
        const label = svg('text', { class: 'gate-label' });
        label.textContent = `${NODES[edge.controller].name} ≥ ${edge.threshold}`;
        if (edge.condition === 'reverses') {
          const status = svg('tspan', { x: 0, dy: '1.15em' });
          status.textContent = edge.switched ? 'reversed now' : 'flips direction';
          label.append(status);
          title.textContent += ' The arrow shows the current effective direction.';
        }
        if (edge.enabled) cross.style.display = 'none';
        group.append(tether, diamond, cross, label);
        control = { tether, diamond, cross, label };
      }
      this.edgeLayer.append(group);
      return { edge, group, ribbon, strands, line, head, amount, order, control };
    });
  }

  connection(from, to, offset = 0, action = false) {
    const a0 = this.currentPoints[from], b0 = this.currentPoints[to];
    const cx = this.width / 2, cy = this.height / 2;
    const dx = b0.x - a0.x, dy = b0.y - a0.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length, ny = dx / length;
    const mx = (a0.x + b0.x) / 2 - cx, my = (a0.y + b0.y) / 2 - cy;
    let side = Math.sign(mx * nx + my * ny);
    if (!side) side = from < to ? 1 : -1;
    const opposite = (Math.abs(from - to) === 2);
    const bend = (opposite ? Math.min(this.width, this.height) * .19 : Math.min(this.width, this.height) * .13) * side + offset;
    const port = this.nodeSize / 2 + 7;
    const a = { x: a0.x + dx / length * port, y: a0.y + dy / length * port };
    const b = { x: b0.x - dx / length * port, y: b0.y - dy / length * port };
    const c1 = { x: mix(a.x, b.x, .28) + nx * bend, y: mix(a.y, b.y, .28) + ny * bend };
    const c2 = { x: mix(a.x, b.x, .72) + nx * bend, y: mix(a.y, b.y, .72) + ny * bend };
    if (action) {
      c1.x += nx * 8 * side; c1.y += ny * 8 * side;
      c2.x += nx * 8 * side; c2.y += ny * 8 * side;
    }
    return { a, b, c1, c2 };
  }

  draw(now, force = false) {
    if (!force && now - this.lastDraw < 25) return;
    this.lastDraw = now;
    const moving = this.model.motion !== false && !this.reducedMotion && !this.model.paused;
    const target = this.pointsForCurrentEdges();
    const elapsed = Math.max(0, now - this.changedAt);
    const t = moving ? smooth(clamp(elapsed / 390, 0, 1)) : 1;
    this.currentPoints = target.map((p, i) => this.previousPoints ? { x: mix(this.previousPoints[i].x, p.x, t), y: mix(this.previousPoints[i].y, p.y, t) } : p);
    this.buttons.forEach(({ button }, index) => {
      button.style.left = `${this.currentPoints[index].x}px`;
      button.style.top = `${this.currentPoints[index].y}px`;
    });
    const phase = clamp(this.model.live?.phaseProgress, 0, 1);
    const executed = !!this.model.live?.executed;
    // The growing band signals the approaching scheduled transfer. The card's
    // amount/direction remain explicit and do not change with drawing time.
    const opening = executed ? .72 : .42 + .58 * clamp(phase / .75, 0, 1);
    for (const view of this.edgeViews) {
      const edge = view.edge;
      const path = this.connection(edge.from, edge.to, edge.kind === 'feedback' ? 22 : 0);
      const width = Math.min(70, Math.max(19, this.height * .07 + edge.amount * 6));
      set(view.ribbon, { d: pathData(path), 'stroke-width': width * opening, opacity: edge.enabled ? .12 : .055 });
      view.strands.forEach((strand, index) => {
        const offset = (index - 2) * width * .16 * opening;
        set(strand, { d: pathData(this.connection(edge.from, edge.to, offset + (edge.kind === 'feedback' ? 22 : 0))), opacity: edge.enabled ? .32 : .15 });
      });
      set(view.line, { d: pathData(path) });
      const arrow = point(path, .72);
      set(view.head, { transform: `translate(${arrow.x} ${arrow.y}) rotate(${tangent(path, .72)})`, opacity: edge.enabled ? .95 : .3 });
      // Move quantities towards a port when the centre dial would obscure them.
      // The selected point remains on its own curve, preserving association.
      let label = point(path, .33);
      for (const at of [.33, .24, .16, .84]) {
        const candidate = point(path, at);
        label = candidate;
        if (Math.abs(candidate.x - this.width / 2) > 63 || Math.abs(candidate.y - this.height / 2) > 83) break;
      }
      set(view.amount, { x: label.x, y: label.y - 9 });
      set(view.order, { x: label.x, y: label.y + 14 });
      if (view.control) {
        const gate = point(path, .59);
        const controller = this.currentPoints[edge.controller];
        const dx = gate.x - controller.x, dy = gate.y - controller.y;
        const distance = Math.hypot(dx, dy) || 1;
        const start = { x: controller.x + dx / distance * (this.nodeSize / 2 + 6), y: controller.y + dy / distance * (this.nodeSize / 2 + 6) };
        set(view.control.tether, { d: `M ${start.x} ${start.y} Q ${(start.x + gate.x) / 2 + 14} ${(start.y + gate.y) / 2 - 12} ${gate.x} ${gate.y}` });
        set(view.control.diamond, { transform: `translate(${gate.x} ${gate.y})` });
        set(view.control.cross, { transform: `translate(${gate.x} ${gate.y})` });
        const upward = gate.y < this.height / 2;
        set(view.control.label, { x: gate.x, y: gate.y + (upward ? -35 : 29) });
        const status = view.control.label.querySelector('tspan');
        if (status) status.setAttribute('x', String(gate.x));
      }
    }
    const selected = this.model.selected;
    const showSelection = validNode(selected) && this.model.active && !this.model.paused;
    this.selectionPath.style.display = showSelection ? '' : 'none';
    this.selectionHead.style.display = showSelection ? '' : 'none';
    if (showSelection) {
      const path = this.connection(selected, (selected + 1) % 4, 0, true);
      set(this.selectionPath, { d: pathData(path) });
      const p = point(path, .82);
      set(this.selectionHead, { transform: `translate(${p.x} ${p.y}) rotate(${tangent(path, .82)})` });
    }
    const live = this.model.live;
    const compactDial = this.width < 600;
    const dialRadius = compactDial ? 22 : 30;
    this.dialTitle.style.display = compactDial ? 'none' : '';
    this.dialState.style.display = compactDial ? 'none' : '';
    set(this.dialRing, { r: dialRadius });
    set(this.dialArc, { r: dialRadius, 'stroke-dasharray': 2 * Math.PI * dialRadius });
    this.dial.style.display = live ? '' : 'none';
    set(this.dial, { transform: `translate(${this.width / 2} ${this.height / 2})` });
    this.dialNumber.textContent = `${(live?.step || 0) + 1} / ${live?.steps || 3}`;
    this.dialState.textContent = live ? executed ? 'Flow passed' : 'Watch its effect' : '';
    set(this.dialArc, { 'stroke-dashoffset': 2 * Math.PI * dialRadius * (1 - phase) });
    this.frameElement.dataset.phaseProgress = phase.toFixed(3);
  }

  settle(result = {}) {
    const flows = Array.isArray(result.transfers) ? result.transfers : [];
    this.buttons.forEach(({ button }) => button.classList.remove('is-arrival', 'is-departure'));
    if (this.model.motion === false || this.reducedMotion || !this.currentPoints) return;
    const began = Math.max(performance.now(), this.transferCursor);
    const channel = result.channel || 'live';
    let offset = 0;
    for (const flow of flows) {
      if (!validNode(flow.from) || !validNode(flow.to) || flow.from === flow.to || !(flow.amount > 0)) continue;
      const color = flow.kind === 'action' ? NODES[flow.from].color : channel === 'echo' ? 'var(--violet)' : 'var(--green)';
      const path = this.connection(flow.from, flow.to, flow.kind === 'feedback' ? 22 : 0, flow.kind === 'action');
      const trail = svg('path', { class: 'transfer-trail', stroke: color, d: pathData(path), 'data-flow-channel': channel });
      this.transferLayer.append(trail);
      const count = Math.min(8, Math.max(2, Math.ceil(flow.amount) * 2));
      for (let index = 0; index < count; index++) {
        const dot = svg('circle', { class: 'transfer-particle', r: index % 2 ? 3.5 : 6, fill: color, opacity: 0 });
        dot.style.color = color;
        this.transferLayer.append(dot);
        this.particles.push({ dot, trail, path, start: began + offset + index * 40, duration: 590, from: flow.from, to: flow.to, arrived: false });
      }
      this.buttons[flow.from].button.classList.add('is-departure');
      offset += 105;
    }
    if (offset) this.transferCursor = began + offset + 120;
  }

  frame(now = performance.now()) {
    const delta = this.lastNow === null ? 0 : Math.min(100, Math.max(0, now - this.lastNow));
    this.lastNow = now;
    if (this.model.paused) {
      this.changedAt += delta;
      this.transferCursor += delta;
      this.particles.forEach(particle => { particle.start += delta; });
      this.afterimages.forEach(image => { image.start += delta; });
      return;
    }
    this.draw(now);
    this.afterimages = this.afterimages.filter(image => {
      const age = now - image.start;
      if (age >= 390) { image.element.remove(); return false; }
      image.element.style.opacity = String(.22 * (1 - age / 390));
      return true;
    });
    const alive = [];
    const usedTrails = new Set();
    for (const particle of this.particles) {
      const t = (now - particle.start) / particle.duration;
      if (t < 0) { alive.push(particle); usedTrails.add(particle.trail); continue; }
      if (t >= 1) {
        particle.dot.remove();
        if (!particle.arrived) this.buttons[particle.to].button.classList.add('is-arrival');
        continue;
      }
      alive.push(particle); usedTrails.add(particle.trail);
      const p = point(particle.path, smooth(t));
      set(particle.dot, { cx: p.x, cy: p.y, opacity: Math.min(1, t * 9, (1 - t) * 8) });
      set(particle.trail, { opacity: .25 * (1 - t) });
    }
    for (const particle of this.particles) if (!usedTrails.has(particle.trail)) particle.trail.remove();
    this.particles = alive;
  }

  destroy() {
    this.observer?.disconnect();
    this.mount.replaceChildren();
    this.particles = [];
    this.afterimages = [];
  }
}

export default FlowScene;

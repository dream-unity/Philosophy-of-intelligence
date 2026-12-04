/**
 * Xytelligence's deterministic relational-planning engine.
 *
 * A briefing describes a small activation system. On recall, exactly one rule
 * changes. The player must combine that visible change with the other rules
 * remembered from the briefing. The engine never depends on response history.
 *
 * IDs are stable presentation identities, not stable roles. Every mission
 * assigns them different dependencies. All state transitions are synchronous:
 * check the old state, switch off the rule's targets, then light this node.
 */

export const ENGINE_VERSION = 1;

export const NODE_STYLES = Object.freeze([
  { id: 0, name: 'Sun', color: '#b48a45', symbol: '☼' },
  { id: 1, name: 'Moon', color: '#8585ac', symbol: '☾' },
  { id: 2, name: 'Leaf', color: '#698b73', symbol: '❧' },
  { id: 3, name: 'Wave', color: '#618b9b', symbol: '≈' },
  { id: 4, name: 'Star', color: '#ab7c9b', symbol: '✦' },
  { id: 5, name: 'Flame', color: '#b47f69', symbol: '♨' },
  { id: 6, name: 'Stone', color: '#8c877a', symbol: '◇' },
].map(Object.freeze));

export const LEVELS = Object.freeze([
  { id: 1, name: 'Foundations', description: 'Four nodes. Remember dependencies and rebuild a short plan.' },
  { id: 2, name: 'Interactions', description: 'Five nodes. Coordinate shared requirements and actions that switch other nodes off.' },
  { id: 3, name: 'Constraints', description: 'Six nodes. Combine alternatives, blocked actions and changes with several consequences.' },
  { id: 4, name: 'Systems', description: 'Seven nodes. Plan through mixed conditions, joint goals and competing dependencies.' },
].map(Object.freeze));

const nameOf = id => NODE_STYLES[id]?.name ?? `Node ${id}`;
const bit = id => 1 << id;
const lit = (state, id) => !!(state & bit(id));
const unique = values => [...new Set(values)].sort((a, b) => a - b);
const cloneRule = rule => ({ node: rule.node, requires: [...rule.requires], any: [...rule.any], blockedBy: [...rule.blockedBy], switchesOff: [...rule.switchesOff] });
const makeRule = (node, requires = [], any = [], blockedBy = [], switchesOff = []) => ({ node, requires: unique(requires), any: unique(any), blockedBy: unique(blockedBy), switchesOff: unique(switchesOff) });
const joinNames = (ids, conjunction = 'and') => ids.length < 2 ? ids.map(nameOf).join('') : `${ids.slice(0, -1).map(nameOf).join(', ')} ${conjunction} ${nameOf(ids.at(-1))}`;

function seedNumber(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
  let hash = 2166136261;
  for (const char of String(seed ?? 0)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function randomSource(seed) {
  let value = seedNumber(seed);
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let z = Math.imul(value ^ (value >>> 15), value | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(values, random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const pick = (values, random) => values[Math.floor(random() * values.length)];

/** A complete, human-readable rule; arrays are conjunctive except `any`. */
export function describeRule(rule) {
  const subject = nameOf(rule.node);
  let text = rule.requires.length ? `${subject} needs ${joinNames(rule.requires)} lit` : `${subject} has no fixed prerequisite`;
  if (rule.any.length) text += `${rule.requires.length ? ', and' : ', but'} needs ${joinNames(rule.any, 'or')} lit`;
  if (rule.blockedBy.length) text += `; ${joinNames(rule.blockedBy)} must be off`;
  if (!rule.requires.length && !rule.any.length && !rule.blockedBy.length) text = `${subject} can be lit immediately`;
  if (rule.switchesOff.length) text += `. Lighting it switches ${joinNames(rule.switchesOff)} off`;
  return `${text}.`;
}

export function describeGoal(goal) {
  return `Light ${joinNames(goal.on)}${goal.off.length ? `; keep ${joinNames(goal.off)} off` : ''}.`;
}

export function isGoal(state, goal) {
  return goal.on.every(id => lit(state, id)) && goal.off.every(id => !lit(state, id));
}

function transition(rules, state, node) {
  const rule = rules.find(item => item.node === node);
  if (!rule) return { ok: false, state, message: 'That node is not part of this system.' };
  if (lit(state, node)) return { ok: false, state, message: `${nameOf(node)} is already lit. Choose a different action.` };
  const missing = rule.requires.filter(id => !lit(state, id));
  if (missing.length) return { ok: false, state, message: `${nameOf(node)} needs ${joinNames(missing)} lit first.` };
  if (rule.any.length && !rule.any.some(id => lit(state, id))) return { ok: false, state, message: `${nameOf(node)} needs ${joinNames(rule.any, 'or')} lit first.` };
  const blocking = rule.blockedBy.filter(id => lit(state, id));
  if (blocking.length) return { ok: false, state, message: `${nameOf(node)} is blocked while ${joinNames(blocking)} ${blocking.length === 1 ? 'is' : 'are'} lit.` };
  let next = state;
  const extinguished = rule.switchesOff.filter(id => lit(state, id));
  for (const id of rule.switchesOff) next &= ~bit(id);
  next |= bit(node);
  return { ok: true, state: next, message: `${nameOf(node)} lights${extinguished.length ? `; ${joinNames(extinguished)} ${extinguished.length === 1 ? 'switches' : 'switch'} off` : ''}.` };
}

/**
 * Apply a single action without mutating the system. A full mission uses its
 * changed rules by default; a plain solver system simply uses `rules`.
 */
export function activateNode(system, state, node, { original = false } = {}) {
  const rules = !original && system.changedRules ? system.changedRules : system.rules;
  const result = transition(rules, state, node);
  return { ...result, node, before: state, after: result.state };
}

/** Exact breadth-first solver. Repeated activations are permitted after a node
 * has been switched off; the visited-state set prevents cycles. */
export function solveSystem({ nodes, rules, initial = 0, goal }, maxSteps = 14) {
  if (isGoal(initial, goal)) return [];
  const queue = [{ state: initial, plan: [] }];
  const visited = new Set([initial]);
  for (let head = 0; head < queue.length; head++) {
    const { state, plan } = queue[head];
    if (plan.length >= maxSteps) continue;
    for (const node of nodes) {
      const result = transition(rules, state, node);
      if (!result.ok || visited.has(result.state)) continue;
      const nextPlan = [...plan, node];
      if (isGoal(result.state, goal)) return nextPlan;
      visited.add(result.state);
      queue.push({ state: result.state, plan: nextPlan });
    }
  }
  return null;
}

export function simulatePlan(mission, plan, { original = false } = {}) {
  let state = mission.initial;
  const steps = [];
  const optimalPlan = original ? mission.basePlan : mission.solution;
  const budget = original ? (mission.baseBudget ?? optimalPlan?.length ?? mission.budget) : mission.budget;
  let error = null;
  if (!Array.isArray(plan)) return { success: false, steps, final: state, error: 'Choose an ordered plan first.', optimal: false };
  for (let index = 0; index < plan.length; index++) {
    if (index >= budget) {
      error = `This mission allows ${budget} actions. The plan used too many.`;
      steps.push({ node: plan[index], before: state, after: state, ok: false, message: error });
      break;
    }
    const result = activateNode(mission, state, plan[index], { original });
    steps.push({ node: result.node, before: state, after: result.state, ok: result.ok, message: result.message });
    if (!result.ok) { error = result.message; break; }
    state = result.state;
  }
  if (!error && !isGoal(state, mission.goal)) {
    const missing = mission.goal.on.filter(id => !lit(state, id));
    const unwanted = mission.goal.off.filter(id => lit(state, id));
    error = missing.length ? `${joinNames(missing)} ${missing.length === 1 ? 'is' : 'are'} still off. The objective is not complete.` : `${joinNames(unwanted)} must be off at the end.`;
  }
  const success = !error;
  return { success, steps, final: state, error, optimal: success && plan.length === optimalPlan?.length };
}

function rawPlanSucceeds(system, plan) {
  let state = system.initial;
  for (const node of plan) {
    const result = transition(system.rules, state, node);
    if (!result.ok) return false;
    state = result.state;
  }
  return isGoal(state, system.goal);
}

function fingerprint(system) {
  return JSON.stringify([system.initial, system.goal, [...system.rules].sort((a, b) => a.node - b.node)]);
}

function makeMission(seed, level, system, changedRules, changedNode, solution, basePlan, field) {
  const before = cloneRule(system.rules.find(rule => rule.node === changedNode));
  const after = cloneRule(changedRules.find(rule => rule.node === changedNode));
  const memoryRelevantNodes = solution.filter(id => id !== changedNode).filter(id => {
    const rule = system.rules.find(item => item.node === id);
    return rule.requires.length || rule.any.length || rule.blockedBy.length || rule.switchesOff.length;
  });
  return {
    version: ENGINE_VERSION,
    seed: seedNumber(seed),
    level,
    nodes: [...system.nodes],
    rules: system.rules.map(cloneRule),
    initial: system.initial,
    goal: { on: [...system.goal.on], off: [...system.goal.off] },
    goalText: describeGoal(system.goal),
    basePlan: [...basePlan],
    baseBudget: basePlan.length,
    changedRules: changedRules.map(cloneRule),
    change: { node: changedNode, before, after, field, title: `${nameOf(changedNode)} has changed`, text: describeRule(after) },
    solution: [...solution],
    budget: solution.length,
    memoryRelevantNodes: unique(memoryRelevantNodes),
    fingerprint: fingerprint(system),
  };
}

function randomSystem(level, random) {
  const count = level + 3;
  const nodes = shuffle(NODE_STYLES.map(node => node.id), random).slice(0, count);
  const order = shuffle(nodes, random);
  const rules = [];
  for (let i = 0; i < count; i++) {
    const node = order[i];
    const previous = order.slice(0, i);
    const rule = makeRule(node);
    if (i && !(i === 1 && random() < 0.24)) {
      rule.requires = [random() < 0.55 ? order[i - 1] : pick(previous, random)];
      if (level >= 2 && i >= 2 && random() < 0.42) rule.requires = unique([...rule.requires, pick(previous.filter(id => !rule.requires.includes(id)), random)]);
      if (level >= 3 && i >= 2 && random() < 0.3) {
        rule.any = shuffle(previous, random).slice(0, 2).sort((a, b) => a - b);
        rule.requires = rule.requires.filter(id => !rule.any.includes(id));
      }
    }
    if (level >= 2 && i >= 2 && random() < (level === 2 ? 0.30 : 0.42)) {
      rule.switchesOff = [pick(previous, random)];
      if (level === 4 && previous.length > 2 && random() < 0.2) rule.switchesOff = unique([...rule.switchesOff, pick(previous, random)]);
    }
    if (level >= 3 && i >= 2 && random() < 0.35) {
      const eligible = nodes.filter(id => id !== node && !rule.requires.includes(id) && !rule.any.includes(id));
      if (eligible.length) rule.blockedBy = [pick(eligible, random)];
    }
    rules.push(rule);
  }
  const goal = { on: [order.at(-1)], off: [] };
  if (level === 4 && random() < 0.45) goal.on = unique([order.at(-1), pick(order.slice(1, -1), random)]);
  if (level >= 3 && random() < 0.24) goal.off = [pick(nodes.filter(id => !goal.on.includes(id)), random)];
  return { nodes: [...nodes].sort((a, b) => a - b), rules: rules.sort((a, b) => a.node - b.node), initial: 0, goal };
}

function mutations(system, basePlan, level, random) {
  const candidates = [];
  const nodes = shuffle(unique([...basePlan, ...system.nodes]), random);
  for (const node of nodes) {
    const old = system.rules.find(rule => rule.node === node);
    const otherNodes = shuffle(system.nodes.filter(id => id !== node), random);
    const add = (field, values) => {
      const rule = cloneRule(old);
      rule[field] = unique(values);
      if (JSON.stringify(rule[field]) === JSON.stringify(old[field])) return;
      if (rule.requires.some(id => rule.blockedBy.includes(id))) return;
      if (rule.any.length === 1 || rule.switchesOff.includes(node)) return;
      candidates.push({ node, field, rule });
    };
    for (const target of otherNodes) {
      if (!old.requires.includes(target) && !old.blockedBy.includes(target)) {
        if (old.requires.length) {
          const drop = pick(old.requires, random);
          add('requires', [...old.requires.filter(id => id !== drop), target]);
        }
        if (old.requires.length < (level === 1 ? 2 : 3)) add('requires', [...old.requires, target]);
      }
      if (level >= 2 && !old.switchesOff.includes(target)) add('switchesOff', [...old.switchesOff, target]);
      if (level >= 3 && !old.blockedBy.includes(target) && !old.requires.includes(target)) add('blockedBy', [...old.blockedBy, target]);
      if (level >= 3 && old.any.length && !old.any.includes(target)) add('any', [...old.any.slice(1), target]);
    }
    if (old.requires.length > 1) for (const target of old.requires) add('requires', old.requires.filter(id => id !== target));
    if (level >= 2) for (const target of old.switchesOff) add('switchesOff', old.switchesOff.filter(id => id !== target));
    if (level >= 3) for (const target of old.blockedBy) add('blockedBy', old.blockedBy.filter(id => id !== target));
  }
  return shuffle(candidates, random);
}

function fallbackSystem(seed, level, random) {
  // A valid construction for every seed, even if bounded random generation
  // cannot find a suitable changed system. Higher levels add prerequisite
  // depth and an order-sensitive side effect; this is not the normal pool.
  const count = level + 3;
  const roles = shuffle(NODE_STYLES.map(node => node.id), random).slice(0, count);
  const [source, first, detour, ...tail] = roles;
  const goalNode = tail.at(-1);
  const rules = [makeRule(source), makeRule(first, [source]), makeRule(detour, [source], [], [], level >= 2 ? [first] : [])];
  let previous = first;
  for (const node of tail) { rules.push(makeRule(node, [previous])); previous = node; }
  const system = { nodes: [...roles].sort((a, b) => a - b), rules: rules.sort((a, b) => a.node - b.node), initial: 0, goal: { on: [goalNode], off: [] } };
  const changed = rules.map(cloneRule);
  changed.find(rule => rule.node === tail[0]).requires = unique([first, detour]);
  const basePlan = solveSystem(system);
  const solution = solveSystem({ ...system, rules: changed });
  const mission = makeMission(seed, level, system, changed, tail[0], solution, basePlan, 'requires');
  mission.generation = 'constructed';
  return mission;
}

/**
 * Produces a solver-verified briefing and changed mission. The old optimum
 * fails the new mission or exceeds its exact move budget. No answer labels or
 * planned response influence generation. Complexity is separate from n-back.
 */
export function generateMission(seed = 0, requestedLevel = 1) {
  const level = Math.max(1, Math.min(4, Math.trunc(Number(requestedLevel) || 1)));
  const random = randomSource(seed);
  const minimum = [0, 3, 3, 4, 5][level];
  const maximum = [0, 4, 5, 6, 7][level];
  for (let attempt = 0; attempt < 90; attempt++) {
    const system = randomSystem(level, random);
    const basePlan = solveSystem(system, maximum);
    if (!basePlan || basePlan.length < 3 || basePlan.length > maximum) continue;
    const changes = mutations(system, basePlan, level, random).slice(0, 55);
    for (const change of changes) {
      const changedRules = system.rules.map(rule => rule.node === change.node ? cloneRule(change.rule) : cloneRule(rule));
      const changedSystem = { ...system, rules: changedRules };
      const solution = solveSystem(changedSystem, maximum);
      if (!solution || solution.length < minimum) continue;
      // A cosmetic change, or one that leaves the old plan optimal, is rejected.
      if (rawPlanSucceeds(changedSystem, basePlan) && basePlan.length <= solution.length) continue;
      // The changed action must participate in the successful plan; otherwise
      // the visible update can merely say "avoid this irrelevant node".
      if (!solution.includes(change.node)) continue;
      const mission = makeMission(seed, level, system, changedRules, change.node, solution, basePlan, change.field);
      if (mission.memoryRelevantNodes.length < (level < 3 ? 1 : 2)) continue;
      mission.generation = 'generated';
      return mission;
    }
  }
  return fallbackSystem(seed, level, random);
}

/** A worked order-sensitive example shared by teaching and real simulation. */
export function tutorialMission() {
  const system = {
    nodes: [0, 2, 3, 4],
    rules: [makeRule(0), makeRule(2, [0]), makeRule(3, [0], [], [], [2]), makeRule(4, [2])],
    initial: 0,
    goal: { on: [4], off: [] },
  };
  const changedRules = system.rules.map(cloneRule);
  changedRules.find(rule => rule.node === 4).requires = [2, 3];
  return makeMission(20261204, 2, system, changedRules, 4, [0, 3, 2, 4], [0, 2, 4], 'requires');
}

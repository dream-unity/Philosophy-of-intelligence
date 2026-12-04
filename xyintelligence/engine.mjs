/** A conserved, continuously coupled relational field. All physics uses normalized time. */
export const ENGINE_VERSION = 4;
export const FIELD_STEPS = 120;
export const CAPACITY = 4;
export const TOTAL_CHARGE = 6;
export const HOLD = -1;
export const STABILIZE = 4;
export const GOAL_TOLERANCE = 0.05;
export const ACTION_TOLERANCE = 0.05;
export const ACTIONS = Object.freeze([0, 1, 2, 3, HOLD]);
export const EXTENDED_ACTIONS = Object.freeze([0, 1, 2, 3, HOLD, STABILIZE]);
export const NODE_STYLES = Object.freeze([
  { id: 0, name: 'Sun', motif: '◈', color: '#b48a45', symbol: '☼' },
  { id: 1, name: 'Moon', motif: '⬡', color: '#8585ac', symbol: '☾' },
  { id: 2, name: 'Leaf', motif: '△', color: '#698b73', symbol: '❧' },
  { id: 3, name: 'Wave', motif: '◎', color: '#618b9b', symbol: '≈' },
].map(Object.freeze));
export const LEVELS = Object.freeze([
  { id: 1, name: 'Flow', description: 'Coupled routes continuously shift and exchange influence.' },
  { id: 2, name: 'Chains', description: 'Overlapping routes strengthen, weaken, compete, and reverse.' },
  { id: 3, name: 'Conditions', description: 'Controllers open, inhibit, reverse, migrate authority, and morph polarity.' },
  { id: 4, name: 'Hierarchy', description: 'Feedback loops, control migrations, and meta-rules govern how other rules behave.' },
].map(Object.freeze));
export const RELATIONAL_FAMILIES = Object.freeze([
  'flow', 'reversal', 'gate', 'inhibitor', 'switch', 'feedback', 'hierarchy', 'migration', 'morph',
]);
const EPS = 1e-8;
const PAIRS = Object.freeze([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(Object.freeze));
const name = node => NODE_STYLES[node]?.name ?? '?';
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const smooth = n => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };
const copy = value => JSON.parse(JSON.stringify(value));
const numberLabel = n => Number(Number(n).toFixed(2)).toString();

export function seedNumber(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
  let value = 2166136261;
  for (const c of String(seed ?? 0)) value = Math.imul(value ^ c.charCodeAt(0), 16777619);
  return value >>> 0;
}
function mix(seed, index, salt = 0) {
  let x = (seedNumber(seed) ^ Math.imul(index + 1009, 0x9e3779b9) ^ salt) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}
function rng(seed) {
  let value = seedNumber(seed);
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let n = Math.imul(value ^ (value >>> 15), value | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(values, random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const START_WORLDS = [];
for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 1; c <= 3; c++) {
  const d = TOTAL_CHARGE - a - b - c;
  if (d >= 1 && d <= 3) START_WORLDS.push([a, b, c, d]);
}
export function isValidWorld(world) {
  return Array.isArray(world) && world.length === 4 && world.every(x => Number.isFinite(x) && x >= -EPS && x <= CAPACITY + EPS) && Math.abs(world.reduce((a, b) => a + b, 0) - TOTAL_CHARGE) < EPS;
}
export function initialWorld(seed = 1) { return [...START_WORLDS[mix(seed, 0, 0x345b) % START_WORLDS.length]]; }
export function cardFingerprint(card) {
  if (!card) return 'none';
  if (card.kind === 'field') return JSON.stringify([card.channels, card.knots]);
  if (card.kind === 'programme') return JSON.stringify(card.stages.map(cardFingerprint));
  return JSON.stringify([card.kind, card.from, card.to, card.via, card.amount, card.gate]);
}
const pairIndex = (a, b) => PAIRS.findIndex(([x, y]) => x === Math.min(a, b) && y === Math.max(a, b));
const direction = (a, b) => a < b ? 1 : -1;
const fieldPairsCache = new Map();
function boundaryRates(seed, index) {
  const random = rng(mix(seed, index, 0x5f31a));
  return PAIRS.map(() => Number(((random() < .5 ? -1 : 1) * (.42 + random() * .32)).toFixed(1)));
}
const controlEnvelope = progress => progress <= 0 || progress >= 1 ? 0 : Math.sin(Math.PI * progress) ** 2;

function normalizeGenOptions(level = 1, options = null) {
  const lvl = clamp(Math.round(level) || 1, 1, 4);
  if (!options || typeof options !== 'object') {
    return { level: lvl, breadth: lvl, depth: lvl, flexibility: lvl >= 3 ? 2 : 1, uncertainty: 2, key: '' };
  }
  const breadth = clamp(Math.round(options.breadth ?? lvl) || lvl, 1, 4);
  const depth = clamp(Math.round(options.depth ?? lvl) || lvl, 1, 4);
  const flexibility = clamp(Math.round(options.flexibility ?? (lvl >= 3 ? 2 : 1)) || 1, 1, 3);
  const uncertainty = clamp(Math.round(options.uncertainty ?? 2) || 2, 1, 3);
  const isDefault = breadth === lvl && depth === lvl && flexibility === (lvl >= 3 ? 2 : 1) && uncertainty === 2;
  return { level: lvl, breadth, depth, flexibility, uncertainty, key: isDefault ? '' : `:${breadth}:${depth}:${flexibility}:${uncertainty}` };
}

function rawForecastCards(seed, index, level = 1, options = null) {
  const cfg = normalizeGenOptions(level, options);
  const key = `${seedNumber(seed)}:${index}:${cfg.level}${cfg.key}`;
  if (fieldPairsCache.has(key)) return fieldPairsCache.get(key);
  const random = rng(mix(seed, index, 0x13579));
  const [a, b, c] = shuffled([0, 1, 2, 3], random);
  const first = pairIndex(a, b), second = pairIndex(b, c), third = pairIndex(c, a);
  const rest = shuffled([0, 1, 2, 3, 4, 5].filter(i => ![first, second, third].includes(i)), random);
  const order = [first, second, third, ...rest];
  const activeCount = Math.min(6, cfg.breadth + 2);
  const active = new Set(order.slice(0, activeCount));
  const channels = PAIRS.map(([x, y]) => ({ id: `${x}-${y}`, a: x, b: y, kind: 'flow' }));
  const signs = PAIRS.map(() => random() < 0.5 ? -1 : 1);
  signs[first] = direction(a, b); signs[second] = direction(b, c); signs[third] = direction(c, a);
  const opening = boundaryRates(seed, index), closing = boundaryRates(seed, index + 1);
  const interior = PAIRS.map((_, i) => signs[i] * (active.has(i) ? 0.78 + random() * .44 : .12 + random() * .12));
  const one = interior.map((r, i) => r * (active.has(i) ? 0.65 + random() * 0.6 : 0.8));
  const two = interior.map((r, i) => r * (active.has(i) ? 0.65 + random() * 0.6 : 0.8));

  const flexBoost = cfg.flexibility >= 3 ? 0.35 : cfg.flexibility === 2 ? 0.15 : 0;
  one[first] = signs[first] * (3.5 + random() * 0.55 + flexBoost);
  one[second] = signs[second] * 0.4;
  two[first] = signs[first] * 0.4;
  two[second] = signs[second] * (3.5 + random() * 0.55 + flexBoost);
  one[third] = signs[third] * (0.85 + flexBoost * 0.4);
  two[third] = signs[third] * (1.75 + flexBoost * 0.5);

  if (cfg.depth >= 2) {
    const changing = order[3];
    const amp = 1.85 + flexBoost * 0.6;
    one[changing] = signs[changing] * amp;
    two[changing] = -signs[changing] * amp;
    channels[changing].kind = 'reversal';
  }
  if (cfg.depth >= 3) {
    const gated = order[2], secondary = order[4];
    const outside = i => [0, 1, 2, 3].filter(n => n !== channels[i].a && n !== channels[i].b);
    const pickController = i => {
      const outs = outside(i);
      return outs.includes(b) ? b : outs[0];
    };
    const roll = random();
    const primaryKind = roll < 0.36 ? 'gate' : roll < 0.68 ? 'inhibitor' : 'switch';
    const primaryCtrl = pickController(gated);
    Object.assign(channels[gated], {
      kind: primaryKind,
      controller: primaryCtrl,
      threshold: 1.5,
      width: 0.55,
    });
    // Within-trial relational morphing: control authority can gradually migrate to another element,
    // OR an enabling gate can progressively morph into an inhibitor (and vice versa) during the trial!
    const morphRoll = random();
    const otherOuts = outside(gated).filter(n => n !== primaryCtrl);
    if (morphRoll < 0.34 && otherOuts.length) {
      channels[gated].handoffTo = otherOuts[0];
    } else if (morphRoll < 0.62 && (primaryKind === 'gate' || primaryKind === 'inhibitor')) {
      channels[gated].morphToKind = primaryKind === 'gate' ? 'inhibitor' : 'gate';
    }

    if (random() < 0.62) {
      const altKinds = ['gate', 'inhibitor', 'switch'].filter(k => k !== primaryKind);
      const secondaryKind = altKinds[Math.floor(random() * altKinds.length)];
      const outs = outside(secondary);
      const ctrl = outs.find(n => n !== primaryCtrl) ?? outs[0];
      Object.assign(channels[secondary], {
        kind: secondaryKind,
        controller: ctrl,
        threshold: 1.5,
        width: 0.62,
      });
    }
    one[gated] *= 1.55; two[gated] *= 1.55;
  }
  if (cfg.depth >= 4) {
    if (random() < 0.72) {
      const feedback = order[5];
      Object.assign(channels[feedback], {
        kind: 'feedback',
        controller: channels[feedback].b,
        threshold: 1.75,
        width: 0.72,
      });
      one[feedback] = 2.0; two[feedback] = 2.4;
    }
    const controlled = channels.find(ch => ch.controller !== undefined && ['gate', 'inhibitor', 'switch'].includes(ch.kind));
    if (controlled && random() < 0.68) {
      const metaCandidates = [0, 1, 2, 3].filter(n => n !== controlled.controller && n !== controlled.handoffTo && n !== controlled.a && n !== controlled.b);
      const fallbackMeta = [0, 1, 2, 3].filter(n => n !== controlled.controller && n !== controlled.handoffTo);
      const metaNode = metaCandidates[0] ?? fallbackMeta[0];
      if (metaNode !== undefined) {
        controlled.metaController = metaNode;
        controlled.metaThreshold = 1.6;
        controlled.metaWidth = 0.6;
        controlled.metaMode = random() < 0.55 ? 'invert' : 'dampen';
      }
    }
  }
  const familySet = new Set(channels.map(channel => channel.kind));
  if (channels.some(ch => ch.metaController !== undefined)) familySet.add('hierarchy');
  if (channels.some(ch => ch.handoffTo !== undefined)) familySet.add('migration');
  if (channels.some(ch => ch.morphToKind !== undefined)) familySet.add('morph');
  const families = [...familySet];
  const make = (left, right, variant) => ({
    kind: 'field', id: `${index}:${variant}`, index, level: cfg.level,
    channels: copy(channels), families: [...families],
    knots: [
      { at: 0, rates: [...opening] },
      { at: .26, rates: left.map(r => Number(r.toFixed(1))) },
      { at: .74, rates: right.map(r => Number(r.toFixed(1))) },
      { at: 1, rates: [...closing] },
    ],
  });
  const pair = [make(one, two, 'a'), make(two, one, 'b')];
  if (fieldPairsCache.size > 512) fieldPairsCache.delete(fieldPairsCache.keys().next().value);
  fieldPairsCache.set(key, pair);
  return pair;
}
export function forecastCards(seed, index, level = 1, options = null) {
  return rawForecastCards(seed, Math.trunc(Number(index) || 0), level, options).map(copy);
}
export function cardAt(seed, index, level = 1, options = null) {
  index = Math.trunc(Number(index) || 0);
  return copy(rawForecastCards(seed, index, level, options)[mix(seed, index, 0xab127) & 1]);
}
export function modifierAt(seed, index, level = 1, options = null) {
  const value = mix(seed, index, 0x539a) % 10;
  const flex = options?.flexibility ?? (level >= 3 ? 2 : 1);
  if (flex >= 3) return { type: level >= 2 && value < 3 ? 'double' : value < 7 ? 'reverse' : 'normal' };
  return { type: level >= 2 && value < 2 ? 'double' : value < 5 ? 'reverse' : 'normal' };
}
export function describeModifier(modifier = { type: 'normal' }) {
  const type = typeof modifier === 'string' ? modifier : modifier?.type;
  if (type === 'stabilized') return 'Anchored (dampened and stabilized echo)';
  return type === 'reverse' ? 'Replay backward and reverse every flow' : type === 'double' ? 'Replay at double strength' : 'Replay the remembered transformation';
}
function describeConfiguration(field, knot) {
  if (!field?.channels || !knot) return 'No field';
  return field.channels
    .map((channel, i) => ({ channel, rate: knot.rates[i] }))
    .sort((a, b) => Math.abs(b.rate) - Math.abs(a.rate))
    .slice(0, 3)
    .map(({ channel, rate }) => `${name(rate >= 0 ? channel.a : channel.b)} to ${name(rate >= 0 ? channel.b : channel.a)}`)
    .join(', ');
}
export function describeStage(card) {
  if (card?.kind === 'field') return describeCard(card);
  if (!card) return 'No flow.';
  const edge = `${name(card.from)} gives ${name(card.to)} ${card.amount || 1} unit${card.amount === 1 ? '' : 's'}`;
  if (card.kind === 'gate') return `${edge}, only if ${name(card.gate.node)} has at least ${card.gate.threshold}.`;
  if (card.kind === 'inhibitor') return `${edge}, blocked if ${name(card.gate.node)} reaches ${card.gate.threshold}.`;
  if (card.kind === 'switch') return `${edge}. If ${name(card.gate.node)} has at least ${card.gate.threshold}, reverse it.`;
  if (card.kind === 'relay') return `${name(card.from)} gives ${name(card.via)} ${card.amount || 1}; then ${name(card.via)} gives ${name(card.to)} ${card.amount || 1}.`;
  if (card.kind === 'feedback') return `${edge}; if its receiver has 3 or more, it gives 1 back.`;
  if (card.kind === 'split') return `${name(card.from)} gives ${name(card.to)} 1, then gives ${name(card.via)} 1.`;
  return `${edge}.`;
}
function controlVerb(kind) {
  if (kind === 'gate') return 'opens';
  if (kind === 'inhibitor') return 'inhibits';
  if (kind === 'feedback') return 'regulates';
  return 'reverses';
}
export function describeCard(card) {
  if (card?.kind === 'programme') return card.stages.map(describeStage).join(' Then ');
  if (card?.kind !== 'field') return describeStage(card);
  const controls = card.channels.filter(c => c.controller !== undefined).map(c => {
    let base = `${name(c.controller)} ${controlVerb(c.kind)} ${name(c.a)}–${name(c.b)} around ${numberLabel(c.threshold)}`;
    if (c.handoffTo !== undefined) base += `, passing control to ${name(c.handoffTo)}`;
    if (c.morphToKind) base += `, morphing into ${c.morphToKind === 'inhibitor' ? 'an inhibitor' : 'an opening gate'}`;
    if (c.metaController === undefined) return `${base}.`;
    const metaDesc = c.metaMode === 'invert' ? 'inverts that rule' : 'overrides that rule';
    return `${base} (${name(c.metaController)} ${metaDesc} around ${numberLabel(c.metaThreshold)}).`;
  }).join(' ');
  return `First strongest: ${describeConfiguration(card, card.knots[1])}. Then strongest: ${describeConfiguration(card, card.knots[2])}. ${controls}`.trim();
}
/** The public alternatives are unordered here; the actual interior order is never disclosed. */
export function describeForecast(cards) {
  const field = Array.isArray(cards) ? cards[0] : cards;
  if (field?.kind !== 'field') return (Array.isArray(cards) ? cards : [cards]).map(describeCard).join(' Or ');
  const alternatives = [describeConfiguration(field, field.knots[1]), describeConfiguration(field, field.knots[2])].sort();
  const controls = field.channels.filter(c => c.controller !== undefined).map(c => {
    let base = `${name(c.controller)} ${controlVerb(c.kind)} ${name(c.a)}–${name(c.b)}`;
    if (c.handoffTo !== undefined) base += ` → ${name(c.handoffTo)}`;
    if (c.morphToKind) base += ` (${c.kind}→${c.morphToKind})`;
    return c.metaController !== undefined ? `${base} [meta: ${name(c.metaController)}]` : base;
  }).join('; ');
  return `Two possible orders: [${alternatives[0]}] and [${alternatives[1]}]. ${controls}`.trim();
}
/** Complete public numerical envelope; ordering labels are canonical, not actual. */
export function describeForecastDetails(cards, { ordered = false } = {}) {
  const field = Array.isArray(cards) ? cards[0] : cards;
  if (field?.kind !== 'field') return [{ label: 'Relationship', text: describeForecast(cards) }];
  const format = knot => field.channels.map((c, i) => `${name(c.a)}–${name(c.b)} ${knot.rates[i] >= 0 ? '+' : ''}${numberLabel(knot.rates[i])}`).join('; ');
  const interior = [field.knots[1], field.knots[2]].map(knot => ({ rates: knot.rates, text: format(knot) }));
  if (!ordered) interior.sort((a, b) => a.text.localeCompare(b.text));
  const rows = [
    { label: 'How to read', text: 'A positive strength flows from the first name to the second; a negative strength flows back. All six routes act together.' },
    { label: 'Opening', text: format(field.knots[0]) },
    { label: ordered ? 'Early pattern' : 'Interior A', text: interior[0].text },
    { label: ordered ? 'Late pattern' : 'Interior B', text: interior[1].text },
    { label: 'Closing', text: format(field.knots.at(-1)) },
    { label: 'Timing', text: ordered ? 'The remembered early pattern occurs at 26% and the late pattern at 74%. Strengths blend smoothly between opening, early pattern, late pattern, and closing.' : 'Either A then B, or B then A. The first interior configuration is reached 26% through the trial; the second at 74%. Strengths blend smoothly throughout. The opening and closing are shared by both possibilities.' },
  ];
  for (const c of field.channels) {
    if (c.controller === undefined) continue;
    const low = numberLabel(c.threshold - c.width), high = numberLabel(c.threshold + c.width), route = `${name(c.a)}–${name(c.b)}`;
    let text = '';
    if (c.kind === 'gate') text = `The route opens smoothly as ${name(c.controller)} rises from ${low} to ${high}.`;
    else if (c.kind === 'inhibitor') text = `The route is inhibited (closes smoothly) as ${name(c.controller)} rises from ${low} to ${high}.`;
    else text = `The route changes smoothly from its shown direction to the opposite as ${name(c.controller)} rises from ${low} to ${high}; it is neutral at ${numberLabel(c.threshold)}.${c.kind === 'feedback' ? ' The receiver therefore regulates its own inflow.' : ''}`;
    if (c.handoffTo !== undefined) {
      text += ` Control migration: across the trial, authority smoothly passes from ${name(c.controller)} to ${name(c.handoffTo)} (shared midway).`;
    }
    if (c.morphToKind) {
      text += ` Polarity morph: across the trial, this controller shifts from ${c.kind === 'gate' ? 'enabling to inhibiting' : 'inhibiting to enabling'}.`;
    }
    if (c.metaController !== undefined) {
      const mLow = numberLabel(c.metaThreshold - c.metaWidth), mHigh = numberLabel(c.metaThreshold + c.metaWidth);
      text += c.metaMode === 'invert'
        ? ` Higher-order rule: as ${name(c.metaController)} rises from ${mLow} to ${mHigh}, it smoothly inverts the controller's effect.`
        : ` Higher-order rule: as ${name(c.metaController)} rises from ${mLow} to ${mHigh}, it smoothly overrides the controller back to unobstructed flow.`;
    }
    rows.push({ label: `${name(c.controller)}${c.handoffTo !== undefined ? '→' + name(c.handoffTo) : ''} ${controlVerb(c.kind)} ${route}`, text });
  }
  rows.push({ label: 'Flow rule', text: 'At each instant, actual flow is signed strength × source charge × free destination space ÷ 12, in units per trial. Empty sources and full destinations slow their routes naturally. Controller influence follows sin²(π × trial progress): zero at both boundaries and full halfway through. Each rise or fall between listed strengths uses smoothstep, 3t² − 2t³.' });
  return rows;
}
export const forecastDescription = describeForecastDetails;
export function describeFieldSample(sample) {
  if (!sample?.links?.length) return 'The field is waiting.';
  return [...sample.links].sort((a, b) => Math.abs(b.flux) - Math.abs(a.flux)).slice(0, 2).map(link => `${name(link.flux >= 0 ? link.a : link.b)} feeds ${name(link.flux >= 0 ? link.b : link.a)}`).join('; ') + '.';
}
export const fieldDescription = describeFieldSample;
export function shortCard(card) { return card?.kind === 'field' ? `Evolving ${LEVELS[(card.level || 1) - 1].name.toLowerCase()} field` : describeStage(card); }
export function actionLabel(action) {
  if (action === HOLD) return 'Hold';
  if (action === STABILIZE) return 'Anchor (stabilize echo)';
  return `Send ${name(action)} to ${name((action + 1) % 4)}`;
}
export function legalAction(world, action, { canStabilize = true } = {}) {
  if (action === HOLD) return true;
  if (action === STABILIZE) return Boolean(canStabilize);
  return Number.isInteger(action) && action >= 0 && action < 4 && world[action] > EPS && world[(action + 1) % 4] < CAPACITY - EPS;
}

/** Infer live temporary functional roles for all 4 elements from the active field & commitments. */
export function inferElementRoles(sample, { goal = null, nextGoal = null } = {}) {
  const roles = ['Balance', 'Balance', 'Balance', 'Balance'];
  const links = sample?.links || [];
  const vel = sample?.velocity || [0, 0, 0, 0];
  const inflow = [0, 0, 0, 0], outflow = [0, 0, 0, 0];
  const isController = [false, false, false, false];
  const isMeta = [false, false, false, false];
  const isHandoffTarget = [false, false, false, false];
  for (const link of links) {
    const f = Number(link.flux) || 0;
    if (f > 0.05) { outflow[link.a] += f; inflow[link.b] += f; }
    else if (f < -0.05) { outflow[link.b] += -f; inflow[link.a] += -f; }
    if (link.controller !== undefined && (link.controlAmount ?? 0) > 0.05) {
      if ((link.handoffWeight ?? 0) < 0.78) isController[link.controller] = true;
      if (link.handoffTo !== undefined && (link.handoffWeight ?? 0) > 0.22) isHandoffTarget[link.handoffTo] = true;
    }
    if (link.metaController !== undefined && (link.controlAmount ?? 0) > 0.05) {
      isMeta[link.metaController] = true;
    }
  }
  const goalNodes = new Set((goal?.conditions || []).map(c => c.node));
  const reserveNode = goal?.constraint?.node;
  const nextNodes = new Set((nextGoal?.conditions || []).map(c => c.node));

  for (let i = 0; i < 4; i++) {
    if (isMeta[i]) roles[i] = 'Meta-rule';
    else if (isController[i] && isHandoffTarget[i]) roles[i] = 'Controller';
    else if (isHandoffTarget[i]) roles[i] = 'Acquiring';
    else if (isController[i]) roles[i] = 'Controller';
    else if (reserveNode === i) roles[i] = 'Reserve';
    else if (goalNodes.has(i)) roles[i] = 'Receiver';
    else if (inflow[i] > 0.16 && outflow[i] > 0.16) roles[i] = 'Relay';
    else if (vel[i] < -0.18) roles[i] = 'Source';
    else if (vel[i] > 0.18) roles[i] = 'Sink';
    else if (nextNodes.has(i)) roles[i] = 'Upcoming';
    else roles[i] = 'Pocket';
  }
  return roles;
}

function ratesAt(field, progress, type = 'normal', out = new Float64Array(6)) {
  const p = clamp(type === 'reverse' ? 1 - progress : progress, 0, 1), knots = field.knots;
  const scale = type === 'reverse' ? -1 : type === 'double' ? 2 : type === 'stabilized' ? 0.45 : 1;
  const endpoint = p <= 0 ? knots[0] : p >= 1 ? knots.at(-1) : null;
  if (endpoint) {
    for (let i = 0; i < 6; i++) out[i] = endpoint.rates[i] * scale;
    return out;
  }
  let j = 0; while (j < knots.length - 2 && p > knots[j + 1].at) j++;
  const left = knots[j], right = knots[j + 1], t = smooth((p - left.at) / (right.at - left.at));
  for (let i = 0; i < 6; i++) out[i] = (left.rates[i] + (right.rates[i] - left.rates[i]) * t) * scale;
  return out;
}
const compiledFields = new Map();
const compiledObjects = new WeakMap();
const CONTROL_ENVELOPES = Float64Array.from({ length: FIELD_STEPS }, (_, i) => controlEnvelope((i + .5) / FIELD_STEPS));
const STEP_PROGRESS = Float64Array.from({ length: FIELD_STEPS }, (_, i) => (i + .5) / FIELD_STEPS);
function compiled(field, modifier = { type: 'normal' }) {
  const type = typeof modifier === 'string' ? modifier : modifier?.type || 'normal';
  let variants = compiledObjects.get(field);
  if (variants?.has(type)) return variants.get(type);
  if (!variants) { variants = new Map(); compiledObjects.set(field, variants); }
  const key = `${type}:${cardFingerprint(field)}`;
  let data = compiledFields.get(key);
  if (!data) {
    const coefficients = new Float64Array(FIELD_STEPS * 6);
    for (let i = 0; i < FIELD_STEPS; i++) ratesAt(field, STEP_PROGRESS[i], type, coefficients.subarray(i * 6, i * 6 + 6));
    let bounded = true;
    for (let step = 0; step < FIELD_STEPS; step++) {
      const incident = [0, 0, 0, 0];
      for (let i = 0; i < 6; i++) { const c = field.channels[i], r = Math.abs(coefficients[step * 6 + i]); incident[c.a] += r; incident[c.b] += r; }
      if (incident.some(rate => rate > FIELD_STEPS * 1.5)) bounded = false;
    }
    data = { channels: field.channels, coefficients, type, bounded };
    if (compiledFields.size > 768) compiledFields.delete(compiledFields.keys().next().value);
    compiledFields.set(key, data);
  }
  variants.set(type, data); return data;
}

function metaOpeningFor(world, channel) {
  if (channel.metaController === undefined) return 0;
  const width = channel.metaWidth || 0.6;
  return smooth((world[channel.metaController] - channel.metaThreshold + width) / (2 * width));
}
function handoffWeightAt(channel, progress, type = 'normal') {
  if (channel.handoffTo === undefined) return 0;
  const p = clamp(type === 'reverse' ? 1 - progress : progress, 0, 1);
  return smooth((p - 0.18) / 0.64);
}
function morphWeightAt(channel, progress, type = 'normal') {
  if (!channel.morphToKind) return 0;
  const p = clamp(type === 'reverse' ? 1 - progress : progress, 0, 1);
  return smooth((p - 0.22) / 0.56);
}
function gainFor(world, channel, progress = 0.5, type = 'normal') {
  if (channel.controller === undefined) return 1;
  const width = channel.width || 0.6;
  const hWeight = handoffWeightAt(channel, progress, type);
  const ctrlCharge = channel.handoffTo !== undefined
    ? world[channel.controller] * (1 - hWeight) + world[channel.handoffTo] * hWeight
    : world[channel.controller];
  const opening = smooth((ctrlCharge - channel.threshold + width) / (2 * width));
  let baseGain = channel.kind === 'gate' ? opening : channel.kind === 'inhibitor' ? 1 - opening : 1 - 2 * opening;

  if (channel.morphToKind && (channel.kind === 'gate' || channel.kind === 'inhibitor')) {
    const mWeight = morphWeightAt(channel, progress, type);
    const targetGain = channel.morphToKind === 'gate' ? opening : 1 - opening;
    baseGain = baseGain + mWeight * (targetGain - baseGain);
  }
  if (channel.metaController !== undefined) {
    const meta = metaOpeningFor(world, channel);
    if (channel.metaMode === 'invert') {
      const inverted = channel.kind === 'gate' ? 1 - opening : channel.kind === 'inhibitor' ? opening : -baseGain;
      baseGain = baseGain + meta * (inverted - baseGain);
    } else {
      baseGain = baseGain + meta * (1 - baseGain);
    }
  }
  if (type === 'stabilized') {
    // Anchoring dampens extreme control swings by 50%
    baseGain = 0.5 + 0.5 * baseGain;
  }
  return baseGain;
}
/** Sample the same simultaneous fluxes used by the fixed-step integrator. */
function fluxes(world, channels, rates, offset, flux, strength, gains, velocity, controlAmount = 1, outgoing = new Float64Array(4), incoming = new Float64Array(4), progress = 0.5, type = 'normal') {
  outgoing.fill(0); incoming.fill(0);
  for (let i = 0; i < 6; i++) {
    const c = channels[i], gain = 1 + controlAmount * (gainFor(world, c, progress, type) - 1), s = rates[offset + i] * gain;
    gains[i] = gain; strength[i] = s;
    const source = s >= 0 ? c.a : c.b, target = s >= 0 ? c.b : c.a;
    const f = s * Math.max(0, world[source]) * Math.max(0, CAPACITY - world[target]) / 12;
    flux[i] = f; outgoing[source] += Math.abs(f); incoming[target] += Math.abs(f);
  }
  velocity.fill(0);
  for (let i = 0; i < 6; i++) {
    const c = channels[i], source = flux[i] >= 0 ? c.a : c.b, target = flux[i] >= 0 ? c.b : c.a;
    const scale = Math.min(1, outgoing[source] > 0 ? Math.max(0, world[source]) * FIELD_STEPS / outgoing[source] : 1, incoming[target] > 0 ? Math.max(0, CAPACITY - world[target]) * FIELD_STEPS / incoming[target] : 1);
    flux[i] *= scale; velocity[c.a] -= flux[i]; velocity[c.b] += flux[i];
  }
}
export function sampleField(world, programme, progress = 0, modifier = { type: 'normal' }) {
  if (!isValidWorld(world)) throw new Error('Invalid field world.');
  const p = clamp(Number(progress) || 0, 0, 1);
  if (programme?.kind !== 'field') return { progress: p, links: [], velocity: [0, 0, 0, 0] };
  const type = typeof modifier === 'string' ? modifier : modifier?.type || 'normal';
  const rates = ratesAt(programme, p, type), flux = new Float64Array(6), strength = new Float64Array(6), gains = new Float64Array(6), velocity = new Float64Array(4);
  const controlAmount = controlEnvelope(p);
  fluxes(world, programme.channels, rates, 0, flux, strength, gains, velocity, controlAmount, new Float64Array(4), new Float64Array(4), p, type);
  return {
    progress: p,
    links: programme.channels.map((channel, i) => ({
      ...channel,
      signedStrength: strength[i], baseStrength: rates[i], flux: flux[i],
      gate: (channel.kind === 'gate' || channel.kind === 'inhibitor') ? clamp(gains[i], 0, 1) : Math.abs(gains[i]),
      controlStrength: gains[i],
      controlAmount: channel.controller === undefined ? 0 : controlAmount,
      handoffWeight: handoffWeightAt(channel, p, type),
      morphWeight: morphWeightAt(channel, p, type),
      metaStrength: channel.metaController === undefined ? 0 : metaOpeningFor(world, channel) * controlAmount,
      from: strength[i] >= 0 ? channel.a : channel.b, to: strength[i] >= 0 ? channel.b : channel.a,
      open: Math.abs(flux[i]) > EPS, enabled: Math.abs(gains[i]) > EPS,
    })),
    velocity: Array.from(velocity),
  };
}
function integrateField(world, programme, fromStep, toStep, modifier, collect) {
  const next = [...world], first = clamp(Math.trunc(fromStep) || 0, 0, FIELD_STEPS), last = clamp(Math.trunc(toStep) || 0, first, FIELD_STEPS);
  if (programme?.kind !== 'field' || first === last) return { world: next, flows: [], events: [] };
  const data = compiled(programme, modifier), flux = new Float64Array(6), strength = new Float64Array(6), gains = new Float64Array(6), velocity = new Float64Array(4), outgoing = new Float64Array(4), incoming = new Float64Array(4), totals = collect ? new Float64Array(12) : null;
  for (let step = first; step < last; step++) {
    const prog = STEP_PROGRESS[step];
    if (data.bounded) {
      velocity.fill(0);
      const envelope = CONTROL_ENVELOPES[step], offset = step * 6;
      for (let i = 0; i < 6; i++) {
        const c = data.channels[i], gain = 1 + envelope * (gainFor(next, c, prog, data.type) - 1), strengthNow = data.coefficients[offset + i] * gain;
        const source = strengthNow >= 0 ? c.a : c.b, target = strengthNow >= 0 ? c.b : c.a;
        const value = strengthNow * Math.max(0, next[source]) * Math.max(0, CAPACITY - next[target]) / 12;
        velocity[c.a] -= value; velocity[c.b] += value;
        if (totals) totals[i * 2 + (value < 0 ? 1 : 0)] += Math.abs(value) / FIELD_STEPS;
      }
    } else {
      fluxes(next, data.channels, data.coefficients, step * 6, flux, strength, gains, velocity, CONTROL_ENVELOPES[step], outgoing, incoming, prog, data.type);
      if (totals) for (let i = 0; i < 6; i++) totals[i * 2 + (flux[i] < 0 ? 1 : 0)] += Math.abs(flux[i]) / FIELD_STEPS;
    }
    for (let node = 0; node < 4; node++) next[node] += velocity[node] / FIELD_STEPS;
  }
  const flows = [];
  if (totals) for (let i = 0; i < 6; i++) for (let reverse = 0; reverse < 2; reverse++) {
    const amount = totals[i * 2 + reverse]; if (amount <= EPS) continue;
    const c = data.channels[i]; flows.push({ id: c.id, from: reverse ? c.b : c.a, to: reverse ? c.a : c.b, amount, kind: c.kind, continuous: true });
  }
  return { world: next, flows, events: [] };
}
export function advanceField(world, programme, fromStep = 0, toStep = FIELD_STEPS, modifier = { type: 'normal' }) {
  if (!isValidWorld(world)) throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  return integrateField(world, programme, fromStep, toStep, modifier, true);
}

/** Resolve one visible stage. Structural links remain available when blocked. */
function resolveStage(world, card, modifier = { type: 'normal' }) {
  const next = [...world], flows = [], links = [], events = [];
  if (!card) return { world: next, flows, links, events };
  const type = typeof modifier === 'string' ? modifier : modifier?.type;
  const reverse = type === 'reverse', factor = type === 'double' ? 2 : 1;
  let from = reverse ? card.to : card.from, to = reverse ? card.from : card.to;
  const switched = card.kind === 'switch' && next[card.gate.node] >= card.gate.threshold;
  if (switched) [from, to] = [to, from];
  const enabled = card.kind === 'gate'
    ? next[card.gate.node] >= card.gate.threshold
    : card.kind === 'inhibitor'
      ? next[card.gate.node] < card.gate.threshold
      : true;
  const controller = ['gate', 'inhibitor', 'switch'].includes(card.kind) ? card.gate.node : undefined;
  const quantity = (card.amount || 1) * factor;
  const transfer = (source, target, requested, kind, condition = true, control = controller, threshold = card.gate?.threshold) => {
    const allowed = enabled && condition;
    const actual = allowed ? Math.max(0, Math.min(requested, next[source], CAPACITY - next[target])) : 0;
    const blockedReason = !allowed ? 'condition' : next[source] === 0 ? 'empty' : next[target] === CAPACITY ? 'full' : null;
    const link = { from: source, to: target, amount: requested, actual, open: actual > 0, enabled: allowed, kind, order: links.length + 1, switched, blockedReason };
    if (control !== undefined) { link.controller = control; link.threshold = threshold; link.condition = card.kind === 'switch' ? 'reverses' : card.kind === 'inhibitor' ? 'inhibits' : 'at least'; }
    links.push(link);
    if (actual) { next[source] -= actual; next[target] += actual; flows.push({ from: source, to: target, amount: actual, kind }); }
  };
  if (card.kind === 'relay') {
    transfer(from, card.via, quantity, 'relation'); transfer(card.via, to, quantity, 'relay');
  } else if (card.kind === 'split') {
    if (reverse) { transfer(card.to, card.from, factor, 'relation'); transfer(card.via, card.from, factor, 'split'); }
    else { transfer(card.from, card.to, factor, 'relation'); transfer(card.from, card.via, factor, 'split'); }
  } else {
    transfer(from, to, quantity, 'relation');
    if (card.kind === 'feedback') transfer(to, from, factor, 'feedback', next[to] >= 3, to, 3);
  }
  if (!enabled) events.push(card.kind === 'inhibitor' ? `${name(card.gate.node)} reached ${card.gate.threshold}; the route was inhibited.` : `${name(card.gate.node)} was below ${card.gate.threshold}; the gate stayed closed.`);
  for (const flow of flows) events.push(`${name(flow.from)} moved ${flow.amount} to ${name(flow.to)}${flow.kind === 'feedback' ? ' in feedback' : ''}.`);
  if (enabled && !flows.length) events.push('No charge moved: the source was empty or its destination was full.');
  return { world: next, flows, links, events };
}

export function stageLinks(world, card, modifier = { type: 'normal' }) {
  if (!isValidWorld(world)) throw new Error('Invalid stage world.');
  if (card?.kind === 'field') return sampleField(world, card, (card.startStep || 0) / FIELD_STEPS, modifier).links.map(link => ({ ...link, amount: Math.abs(link.signedStrength), actual: Math.abs(link.flux), order: 1 }));
  if (card?.kind === 'programme') return applyProgramme(world, card, modifier).stages.flatMap(stage => stage.links);
  return resolveStage(world, card, modifier).links;
}
export function applyProgramme(world, programme, modifier = { type: 'normal' }) {
  if (!isValidWorld(world)) throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  if (programme?.kind === 'field') {
    const result = advanceField(world, programme, programme.startStep || 0, FIELD_STEPS, modifier);
    return { ...result, before: [...world], afterIntervention: [...world], stages: [], action: HOLD, moved: 0, valid: true };
  }
  const type = typeof modifier === 'string' ? modifier : modifier?.type;
  const ordered = programme?.kind === 'programme' ? [...programme.stages] : programme ? [programme] : [];
  if (type === 'reverse') ordered.reverse();
  let next = [...world]; const flows = [], events = [], stages = [];
  for (const [index, card] of ordered.entries()) {
    const before = [...next], result = resolveStage(next, card, modifier); next = result.world;
    stages.push({ index, card, before, after: [...next], flows: result.flows, links: result.links, events: result.events }); flows.push(...result.flows); events.push(...result.events);
  }
  return { world: next, before: [...world], afterIntervention: [...world], events, flows, stages, action: HOLD, moved: 0, valid: true };
}
function actionWorld(world, action, { canStabilize = true } = {}) {
  const next = [...world], valid = legalAction(next, action, { canStabilize });
  const moved = valid && action !== HOLD && action !== STABILIZE ? Math.min(1, next[action], CAPACITY - next[(action + 1) % 4]) : 0;
  if (moved) { next[action] -= moved; next[(action + 1) % 4] += moved; }
  return { world: next, valid, moved, stabilized: valid && action === STABILIZE };
}
export function stepWorld(world, action, programme, modifier = { type: 'normal' }, options = {}) {
  if (!isValidWorld(world)) throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  const intervention = actionWorld(world, action, options), afterIntervention = [...intervention.world];
  const effectiveModifier = intervention.stabilized ? { type: 'stabilized' } : modifier;
  const echo = applyProgramme(afterIntervention, programme, effectiveModifier), events = [];
  if (action === HOLD) events.push('You held. The remembered field ran in full.');
  else if (action === STABILIZE) events.push(intervention.valid ? 'You anchored the system, dampening the returning echo and neutralizing its modifier.' : 'Anchor was on cooldown; the remembered field ran normally.');
  else if (!intervention.valid) events.push('That send was blocked: its source was empty or its neighbour was full.');
  else events.push(`You sent ${numberLabel(intervention.moved)} from ${name(action)} to ${name((action + 1) % 4)}.`);
  const actionFlow = intervention.moved ? [{ from: action, to: (action + 1) % 4, amount: intervention.moved, kind: 'action' }] : [];
  return {
    world: echo.world, before: [...world], afterIntervention,
    events: [...events, ...echo.events],
    flows: [...actionFlow, ...echo.flows],
    stages: echo.stages, action, moved: intervention.moved,
    valid: intervention.valid, stabilized: intervention.stabilized,
    effectiveModifier,
  };
}
function fieldWorld(world, field, modifier = { type: 'normal' }) {
  return field?.kind === 'field' ? integrateField(world, field, field.startStep || 0, FIELD_STEPS, modifier, false).world : applyProgramme(world, field, modifier).world;
}
function conditionDistance(actual, condition) {
  const wanted = condition.value;
  return condition.op === 'band'
    ? Math.max(0, condition.low - actual, actual - condition.high)
    : condition.op === 'min'
      ? Math.max(0, wanted - actual)
      : condition.op === 'max'
        ? Math.max(0, actual - wanted)
        : Math.abs(wanted - actual);
}
export function scoreGoal(world, goal) {
  const tolerance = Math.max(0, goal?.tolerance ?? GOAL_TOLERANCE); let cost = 0;
  for (const condition of goal?.conditions || []) {
    cost += Math.max(0, conditionDistance(world[condition.node], condition) - tolerance);
  }
  return { met: cost <= EPS, cost: cost <= EPS ? 0 : cost };
}
export function scoreConstraint(world, goal) {
  const constraint = goal?.constraint;
  if (!constraint) return { met: true, cost: 0 };
  const tolerance = Math.max(0, goal?.tolerance ?? GOAL_TOLERANCE);
  const cost = Math.max(0, conditionDistance(world[constraint.node], constraint) - tolerance);
  return { met: cost <= EPS, cost: cost <= EPS ? 0 : cost };
}
export function describeConstraint(constraint) {
  if (!constraint) return '';
  return `Keep ${name(constraint.node)} ${constraint.op === 'min' ? '≥' : constraint.op === 'max' ? '≤' : 'near'} ${numberLabel(constraint.value)}`;
}
export function describeGoal(goal) {
  return (goal?.conditions || []).map(c => c.op === 'band' ? `${name(c.node)} ${numberLabel(c.low)}–${numberLabel(c.high)}` : `${name(c.node)} ${c.op === 'min' ? 'at least' : c.op === 'max' ? 'at most' : 'near'} ${numberLabel(c.value)}`).join(' · ');
}

/** Normalize shared programme identities before exact contingent search. */
function validateForecast(forecast) {
  if (!Array.isArray(forecast) || !forecast.length || forecast.length > 6) throw new Error('A forecast needs one to six pulses.');
  const identities = new Map(), occurrences = [];
  const make = (values, id, revealAt, index, role) => {
    if (values === undefined && role === 'live') return null;
    if (!Array.isArray(values) || !values.length || values.length > 2) throw new Error('A forecast occurrence needs one or two programmes.');
    if (index === 0 && values.length !== 1) throw new Error(role === 'echo' ? 'The current remembered relation must be definite.' : 'Resolve the current live programme before grading.');
    if (!Number.isInteger(revealAt) || revealAt < 0 || revealAt > index) throw new Error('A future programme must be observed no later than its action.');
    const key = id === undefined ? `${role}:${index}` : `programme:${id}`;
    const occurrence = { cards: values, key, revealAt, index, role }; occurrences.push(occurrence);
    if (values.length === 2) {
      const fingerprints = values.map(cardFingerprint);
      let identity = identities.get(key);
      if (!identity) { identity = { key, fingerprints, revealAt, fixed: -1 }; identities.set(key, identity); }
      else {
        if (!fingerprints.every(f => identity.fingerprints.includes(f)) || !identity.fingerprints.every(f => fingerprints.includes(f))) throw new Error('A shared programme identity must use the same public alternatives.');
        identity.revealAt = Math.min(identity.revealAt, revealAt);
      }
      occurrence.identity = identity;
      occurrence.mapping = fingerprints.map(f => identity.fingerprints.indexOf(f));
    }
    return occurrence;
  };
  const slots = forecast.map((slot, index) => ({
    live: make(slot.liveCards, slot.liveId, index, index, 'live'),
    echo: make(slot.cards, slot.echoId ?? slot.sourceIndex, slot.cards?.length === 2 ? Number(slot.revealAt ?? index) : 0, index, 'echo'),
    modifier: slot.modifier || { type: 'normal' },
  }));
  const groups = [...identities.values()]; groups.forEach((group, index) => group.position = index);
  for (const occurrence of occurrences) {
    if (occurrence.cards.length !== 1) continue;
    const identity = identities.get(occurrence.key);
    if (!identity) continue;
    const match = identity.fingerprints.indexOf(cardFingerprint(occurrence.cards[0]));
    if (match >= 0) {
      if (identity.fixed >= 0 && identity.fixed !== match) throw new Error('Conflicting known programme identities.');
      identity.fixed = match;
    }
  }
  if (groups.some(group => group.fixed < 0 && group.revealAt === 0)) throw new Error('Resolve relations announced now before grading the current action.');
  return { slots, groups };
}

const planningContexts = new WeakMap();
function planningContext(forecast) {
  let context = planningContexts.get(forecast);
  if (!context) { context = { ...validateForecast(forecast), graphs: new Map(), leaves: new Map() }; planningContexts.set(forecast, context); }
  return context;
}
const stateKey = world => world.join(',');
const compareCost = (a, b) => a.terminal < b.terminal - EPS ? -1 : a.terminal > b.terminal + EPS ? 1 : a.running < b.running - EPS ? -1 : a.running > b.running + EPS ? 1 : 0;
const INF_COST = Object.freeze({ terminal: Infinity, running: Infinity });
const NEG_COST = Object.freeze({ terminal: -Infinity, running: -Infinity });
function physicalGraph(world, context, { allowStabilize = false, stabilizeReady = true } = {}) {
  const modeTag = allowStabilize ? `|s:${stabilizeReady ? 1 : 0}` : '';
  const rootKey = stateKey(world) + modeTag;
  if (context.graphs.has(rootKey)) return context.graphs.get(rootKey);
  const { slots, groups } = context, initialChoices = groups.map(group => group.fixed), nodes = [], memo = new Map();
  const actionList = allowStabilize ? EXTENDED_ACTIONS : ACTIONS;
  const resolve = (occurrence, choices) => {
    if (!occurrence) return null;
    if (occurrence.cards.length === 1) return occurrence.cards[0];
    const selected = choices[occurrence.identity.position];
    if (selected < 0) throw new Error('An unobserved programme reached an action.');
    return occurrence.cards[occurrence.mapping.indexOf(selected)];
  };
  const add = node => { node.id = nodes.length; nodes.push(node); return node; };
  const build = (state, index, choices, canStab) => {
    if (index === slots.length) { context.leaves.set(stateKey(state), state); return add({ kind: 'terminal', state }); }
    const key = `${stateKey(state)}:${index}:${choices.join(',')}:${canStab ? 1 : 0}`;
    if (memo.has(key)) return memo.get(key);
    const unknown = groups.findIndex(group => choices[group.position] < 0 && group.revealAt <= index);
    let node;
    if (unknown >= 0) {
      const children = [];
      for (let option = 0; option < groups[unknown].fingerprints.length; option++) {
        const branch = [...choices]; branch[unknown] = option; children.push(build(state, index, branch, canStab));
      }
      node = add({ kind: 'chance', children });
    } else {
      const ready = fieldWorld(state, resolve(slots[index].live, choices));
      const edges = [];
      for (const action of actionList) {
        if (!legalAction(ready, action, { canStabilize: canStab })) continue;
        const mod = action === STABILIZE ? { type: 'stabilized' } : slots[index].modifier;
        const after = fieldWorld(actionWorld(ready, action, { canStabilize: canStab }).world, resolve(slots[index].echo, choices), mod);
        const nextStab = allowStabilize ? action !== STABILIZE : false;
        edges.push({ action, after, child: build(after, index + 1, choices, nextStab) });
      }
      node = add({ kind: 'decision', ready, edges });
    }
    memo.set(key, node); return node;
  };
  const root = build(world, 0, initialChoices, allowStabilize && stabilizeReady), graph = { root, nodes, states: memo.size, actionList };
  context.graphs.set(rootKey, graph); return graph;
}

function planner(world, forecast, goal, options = {}) {
  const allowStabilize = Boolean(options.allowStabilize);
  const stabilizeReady = options.stabilizeReady !== false;
  const strictObjective = Boolean(options.strictObjective);
  const nextCommitment = options.nextCommitment || null;
  const context = planningContext(forecast), graph = physicalGraph(world, context, { allowStabilize, stabilizeReady }), values = new Array(graph.nodes.length);

  for (const node of graph.nodes) {
    if (node.kind === 'terminal') {
      const goalCost = scoreGoal(node.state, goal).cost;
      // Softly value preserving readiness for an already-disclosed overlapping commitment!
      const overlapCost = nextCommitment ? scoreGoal(node.state, nextCommitment).cost * 0.25 : 0;
      values[node.id] = { terminal: goalCost, running: overlapCost };
    } else if (node.kind === 'chance') {
      let worst = NEG_COST;
      for (const child of node.children) { const v = values[child.id]; if (compareCost(v, worst) > 0) worst = v; }
      values[node.id] = worst;
    } else {
      let best = INF_COST;
      for (const edge of node.edges) {
        const future = values[edge.child.id];
        const constraintPenalty = scoreConstraint(edge.after, goal).cost;
        // When strictObjective is true, intermediate detours away from the final target are NOT penalized
        // unless they violate an explicit ongoing constraint!
        const stepRunning = strictObjective ? constraintPenalty : (scoreGoal(edge.after, goal).cost + constraintPenalty);
        const v = { terminal: future.terminal + constraintPenalty, running: stepRunning + future.running };
        if (compareCost(v, best) < 0) best = v;
      }
      values[node.id] = best;
    }
  }
  const root = graph.root;
  if (root.kind !== 'decision') throw new Error('The current field must be observed before choosing.');
  const choices = graph.actionList.map(action => {
    const edge = root.edges.find(e => e.action === action);
    if (!edge) return { action, cost: Infinity, terminalCost: Infinity, runningCost: Infinity, valid: false, reachable: false };
    const future = values[edge.child.id];
    const constraintPenalty = scoreConstraint(edge.after, goal).cost;
    const terminalCost = future.terminal + constraintPenalty;
    const stepRunning = strictObjective ? constraintPenalty : (scoreGoal(edge.after, goal).cost + constraintPenalty);
    const runningCost = stepRunning + future.running;
    return { action, cost: terminalCost * 1000 + runningCost, terminalCost, runningCost, valid: true, reachable: terminalCost <= EPS };
  });
  const best = values[root.id];
  const terminalLimit = best.terminal <= EPS ? EPS : best.terminal + ACTION_TOLERANCE;
  const bestActions = choices.filter(choice =>
    choice.valid
    && choice.terminalCost <= terminalLimit
    && (strictObjective ? true : choice.runningCost <= best.running + ACTION_TOLERANCE * context.slots.length)
  ).map(choice => choice.action);
  // Also compute preparatoryBestActions: any move guaranteeing optimal terminal objective + explicit constraint
  const objectiveActions = choices.filter(choice => choice.valid && choice.terminalCost <= terminalLimit).map(choice => choice.action);
  return {
    bestCost: best.terminal * 1000 + best.running,
    terminalCost: best.terminal,
    runningCost: best.running,
    bestActions,
    objectiveActions,
    choices,
    reachable: best.terminal <= EPS,
    states: graph.states,
    decisionWorld: [...root.ready],
    tolerance: ACTION_TOLERANCE,
  };
}
export function evaluateChoices(world, forecast, goal, options = {}) {
  if (!isValidWorld(world)) throw new Error('Invalid planning world.');
  return planner(world, forecast, goal, options);
}
function compareAnalyses(actual, alternative) {
  const actualSet = new Set(actual.bestActions), otherSet = new Set(alternative.bestActions);
  const relevant = actual.bestActions.some(a => !otherSet.has(a)) || alternative.bestActions.some(a => !actualSet.has(a));
  const strict = actual.bestActions.every(a => !otherSet.has(a));
  return { relevant, strict, actualBest: actual.bestActions, alternativeBest: alternative.bestActions, actualCost: actual.bestCost, alternativeCost: alternative.bestCost };
}
export function counterfactualAudit(world, forecast, goal, alternativeCard, options = {}) {
  const altered = [{ ...forecast[0], cards: [alternativeCard] }, ...forecast.slice(1)];
  return compareAnalyses(evaluateChoices(world, forecast, goal, options), evaluateChoices(world, altered, goal, options));
}
export function reversedInterior(field) {
  if (field?.kind === 'field') return { ...field, knots: [field.knots[0], { ...field.knots[1], rates: field.knots[2].rates }, { ...field.knots[2], rates: field.knots[1].rates }, field.knots[3]] };
  if (field?.kind === 'programme') return { ...field, stages: [...field.stages].reverse() };
  return field ? { ...field, from: field.to, to: field.from } : null;
}
export function endpointSnapshotCard(field) {
  if (field?.kind !== 'field') return field;
  const closing = field.knots.at(-1).rates;
  return {
    ...field,
    channels: field.channels.map(ch => ({ id: ch.id, a: ch.a, b: ch.b, kind: 'flow' })),
    knots: field.knots.map(k => ({ ...k, rates: [...closing] })),
  };
}
function strippedControlsCard(field) {
  if (field?.kind !== 'field') return field;
  return {
    ...field,
    channels: field.channels.map(ch => ({ id: ch.id, a: ch.a, b: ch.b, kind: ch.kind === 'reversal' ? 'reversal' : 'flow' })),
  };
}

/** Evidence-based counterfactual attribution of a scored decision. */
export function diagnoseDecision(world, forecast, goal, chosenAction, { activeCard = null, newCard = null, previousAction = null, analysis = null, blocked = false, omission = false, assisted = false, allowStabilize = false, stabilizeReady = true } = {}) {
  const opts = { allowStabilize, stabilizeReady };
  const base = analysis || evaluateChoices(world, forecast, goal, opts);
  const optimal = !omission && !blocked && (base.bestActions.includes(chosenAction) || (base.objectiveActions?.includes(chosenAction) && base.reachable));
  const tags = [];
  if (omission) return { outcome: 'omission', optimal: false, assisted, tags: ['omission'] };
  if (blocked) return { outcome: 'blocked', optimal: false, assisted, tags: ['blocked'] };
  if (optimal) return { outcome: assisted ? 'assisted' : 'optimal', optimal: true, assisted, tags: [] };

  const diagForecast = forecast.length > 2 ? forecast.slice(0, 2) : forecast;
  if (forecast.length > 1) {
    const myopic = evaluateChoices(world, forecast.slice(0, 1), goal, opts);
    if (myopic.bestActions.includes(chosenAction)) tags.push('myopic');
  }
  if (newCard && activeCard && cardFingerprint(newCard) !== cardFingerprint(activeCard)) {
    const lureForecast = [{ ...diagForecast[0], cards: [newCard] }, ...diagForecast.slice(1)];
    if (evaluateChoices(world, lureForecast, goal, opts).bestActions.includes(chosenAction)) tags.push('memoryLure');
  }
  if (activeCard?.kind === 'field') {
    const swapped = reversedInterior(activeCard);
    const swapForecast = [{ ...diagForecast[0], cards: [swapped] }, ...diagForecast.slice(1)];
    if (evaluateChoices(world, swapForecast, goal, opts).bestActions.includes(chosenAction)) tags.push('orderConfusion');
    const snap = endpointSnapshotCard(activeCard);
    const snapForecast = [{ ...diagForecast[0], cards: [snap] }, ...diagForecast.slice(1)];
    if (evaluateChoices(world, snapForecast, goal, opts).bestActions.includes(chosenAction)) tags.push('endpointShortcut');
    const hasControl = activeCard.channels.some(ch => ch.controller !== undefined || ch.metaController !== undefined);
    if (hasControl) {
      const bare = strippedControlsCard(activeCard);
      const bareForecast = [{ ...diagForecast[0], cards: [bare] }, ...diagForecast.slice(1)];
      if (evaluateChoices(world, bareForecast, goal, opts).bestActions.includes(chosenAction)) tags.push('higherOrderMiss');
    }
  }
  if (previousAction !== null && previousAction !== undefined && chosenAction === previousAction) {
    tags.push('strategyPersistence');
  }
  if ((goal?.conditions?.length || 0) >= 2 || goal?.constraint) {
    tags.push('competingGoals');
  }
  return { outcome: 'suboptimal', optimal: false, assisted, tags };
}

/** Generate a clear strategic contrast for guided mode (compares optimal vs. tempting alternative). */
export function explainContrast(world, forecast, goal, analysis, { allowStabilize = false, stabilizeReady = true } = {}) {
  if (!analysis || !goal) return null;
  const best = analysis.bestActions[0];
  if (best === undefined) return null;
  const opts = { allowStabilize, stabilizeReady };
  let tempting = null;
  if (forecast.length > 1) {
    const myopic = evaluateChoices(world, forecast.slice(0, 1), goal, opts);
    tempting = myopic.bestActions.find(a => !analysis.bestActions.includes(a)) ?? null;
  }
  if (tempting === null) {
    tempting = analysis.choices.filter(c => c.valid && !analysis.bestActions.includes(c.action)).sort((a, b) => a.cost - b.cost)[0]?.action ?? null;
  }
  if (tempting === null) return { best, tempting: null, text: `${actionLabel(best)} keeps every future continuation open.` };
  const bestChoice = analysis.choices.find(c => c.action === best);
  const altChoice = analysis.choices.find(c => c.action === tempting);
  const reason = !altChoice.reachable && bestChoice.reachable
    ? `${actionLabel(tempting)} looks tempting now but leaves the future target unreachable after the echo.`
    : `${actionLabel(best)} preserves a stronger balance for the upcoming commitment than ${actionLabel(tempting)}.`;
  return { best, tempting, text: `Compare ${actionLabel(best)} vs. ${actionLabel(tempting)}: ${reason}` };
}

const band = (node, centre, width = .5) => {
  const low = Number(clamp(centre - width / 2, 0, CAPACITY).toFixed(1));
  const high = Number(clamp(centre + width / 2, 0, CAPACITY).toFixed(1));
  return { node, op: 'band', low, high, value: (low + high) / 2 };
};

/** Verified future targets, selected from the actual continuous planning tree. */
export function chooseGoal(world, forecast, seed, { level = 1, previousGoal = null, counterfactualCard = null, previousAction = null, includeConstraint = false, allowStabilize = false, stabilizeReady = true } = {}) {
  const random = rng(seedNumber(seed)), context = planningContext(forecast), remembered = forecast[0].cards[0];
  const evalOpts = { allowStabilize, stabilizeReady };
  evaluateChoices(world, forecast, { conditions: [], tolerance: GOAL_TOLERANCE }, evalOpts);
  const leaves = [...context.leaves.values()], sampled = shuffled(leaves, random).slice(0, 16), candidates = [];
  const myopicForecast = forecast.slice(0, 1);

  for (const node of shuffled([0, 1, 2, 3], random)) {
    const maximum = evaluateChoices(world, forecast, { conditions: [{ node, op: 'min', value: 4 }], tolerance: 0 }, evalOpts);
    const minimum = evaluateChoices(world, forecast, { conditions: [{ node, op: 'max', value: 0 }], tolerance: 0 }, evalOpts);
    const high = Math.floor((4 - maximum.terminalCost + GOAL_TOLERANCE) * 10 + 1e-8) / 10;
    const low = Math.ceil((minimum.terminalCost - GOAL_TOLERANCE) * 10 - 1e-8) / 10;
    if (high > .1 && high < 4) candidates.push({ conditions: [{ node, op: 'min', value: high }], horizon: forecast.length, tolerance: GOAL_TOLERANCE });
    if (low > 0 && low < 3.9) candidates.push({ conditions: [{ node, op: 'max', value: low }], horizon: forecast.length, tolerance: GOAL_TOLERANCE });
  }
  for (const reached of sampled) {
    const nodes = shuffled([0, 1, 2, 3], random);
    const count = level >= 2 ? 2 : 1;
    candidates.push({ conditions: nodes.slice(0, count).map(node => band(node, Math.round(reached[node] * 10) / 10, .4)), horizon: forecast.length, tolerance: GOAL_TOLERANCE });
    if (count === 2) {
      candidates.push({ conditions: [band(nodes[0], Math.round(reached[nodes[0]] * 10) / 10, .4)], horizon: forecast.length, tolerance: GOAL_TOLERANCE });
    }
  }
  for (const node of shuffled([0, 1, 2, 3], random)) for (const centre of shuffled([.5, 1, 1.5, 2, 2.5, 3, 3.5], random)) candidates.push({ conditions: [band(node, centre, .5)], horizon: forecast.length, tolerance: GOAL_TOLERANCE });
  for (const node of shuffled([0, 1, 2, 3], random)) for (const op of ['min', 'max']) for (const value of [1, 1.5, 2, 2.5, 3]) candidates.push({ conditions: [{ node, op, value }], horizon: forecast.length, tolerance: GOAL_TOLERANCE });

  const seen = new Set(), viable = [];
  for (const goal of candidates) {
    const key = JSON.stringify(goal.conditions); if (seen.has(key)) continue; seen.add(key);
    const analysis = evaluateChoices(world, forecast, goal, evalOpts); if (!analysis.reachable) continue;
    const already = scoreGoal(world, goal).met, previous = previousGoal && JSON.stringify(previousGoal.conditions) === key;
    const restrictive = analysis.choices.filter(choice => choice.valid && !choice.reachable).length;
    const myopic = evaluateChoices(world, myopicForecast, goal, evalOpts), planningAudit = compareAnalyses(analysis, myopic);
    const exactMyopic = myopic.choices.filter(c => c.valid && Math.abs(c.terminalCost - myopic.terminalCost) < EPS && Math.abs(c.runningCost - myopic.runningCost) < EPS).map(c => c.action);
    const planningRequired = exactMyopic.every(action => !analysis.bestActions.includes(action));
    const repeatsPolicy = previousAction !== null && previousAction !== undefined && analysis.bestActions.includes(previousAction);
    const rank = (planningRequired ? 210 : planningAudit.strict ? 115 : planningAudit.relevant ? 45 : 0)
      + restrictive * 12
      + (analysis.bestActions.length === 1 ? 42 : analysis.bestActions.length === 2 ? 24 : analysis.bestActions.length === 3 ? 6 : -10)
      + (already ? 0 : 18)
      + (goal.conditions.length > 1 ? 22 : 0)
      - (previous ? 25 : 0)
      - (repeatsPolicy ? 24 : 0);
    viable.push({ goal, analysis, rank, planningAudit, planningRequired });
    if (viable.length >= (forecast.length >= 4 ? 18 : 28) && viable.filter(v => v.planningRequired).length >= (forecast.length >= 4 ? 2 : 6)) break;
  }
  viable.sort((a, b) => b.rank - a.rank);

  const orderedAlternative = reversedInterior(remembered), alternative = counterfactualCard || orderedAlternative;
  const alternativeForecast = [{ ...forecast[0], cards: [alternative] }, ...forecast.slice(1)];
  const orderedForecast = cardFingerprint(alternative) === cardFingerprint(orderedAlternative)
    ? alternativeForecast
    : [{ ...forecast[0], cards: [orderedAlternative] }, ...forecast.slice(1)];
  const endpointCard = forecast.length <= 3 && remembered?.kind === 'field' ? endpointSnapshotCard(remembered) : null;
  const endpointForecast = endpointCard ? [{ ...forecast[0], cards: [endpointCard] }, ...forecast.slice(1)] : null;

  let best = null, bestRank = -Infinity;
  const poolLimit = forecast.length >= 4 ? 6 : 12;
  for (const candidate of viable.slice(0, poolLimit)) {
    const audit = compareAnalyses(candidate.analysis, evaluateChoices(world, alternativeForecast, candidate.goal, evalOpts));
    const orderAudit = orderedForecast === alternativeForecast
      ? audit
      : compareAnalyses(candidate.analysis, evaluateChoices(world, orderedForecast, candidate.goal, evalOpts));
    const endpointAudit = endpointForecast
      ? compareAnalyses(candidate.analysis, evaluateChoices(world, endpointForecast, candidate.goal, evalOpts))
      : { relevant: false, strict: false };
    const rank = candidate.rank
      + (audit.strict ? 130 : audit.relevant ? 65 : 0)
      + (orderAudit.strict ? 120 : orderAudit.relevant ? 60 : 0)
      + (endpointAudit.strict ? 75 : endpointAudit.relevant ? 35 : 0);
    if (rank > bestRank) {
      bestRank = rank;
      best = {
        goal: candidate.goal,
        analysis: candidate.analysis,
        memoryRelevant: audit.relevant,
        strictMemoryRelevant: audit.strict,
        audit,
        orderRelevant: orderAudit.relevant,
        strictOrderRelevant: orderAudit.strict,
        orderAudit,
        endpointRelevant: endpointAudit.relevant,
        strictEndpointRelevant: endpointAudit.strict,
        planningRelevant: candidate.planningRequired,
        planningAudit: candidate.planningAudit,
      };
    }
  }

  // Optionally attach one continuing preservation constraint (keep a non-target element ≥ threshold)
  // verified to keep the commitment strictly reachable!
  if (best && includeConstraint && level >= 2) {
    const targetNodes = new Set(best.goal.conditions.map(c => c.node));
    const otherNodes = shuffled([0, 1, 2, 3].filter(n => !targetNodes.has(n)), random);
    for (const reserveNode of otherNodes) {
      for (const floor of [1.2, 0.9, 0.6]) {
        const withConstraint = { ...best.goal, constraint: { node: reserveNode, op: 'min', value: floor } };
        const checked = evaluateChoices(world, forecast, withConstraint, evalOpts);
        if (checked.reachable && checked.bestActions.length < 5) {
          best.goal = withConstraint;
          best.analysis = checked;
          break;
        }
      }
      if (best.goal.constraint) break;
    }
  }

  if (best) return best;
  const reached = sampled[0] || world;
  for (const width of [1, 1.5, 2, 3, 4]) for (const node of shuffled([0, 1, 2, 3], random)) {
    const goal = { conditions: [band(node, width === 4 ? 2 : Math.round(reached[node] * 4) / 4, width)], horizon: forecast.length, tolerance: GOAL_TOLERANCE };
    const analysis = evaluateChoices(world, forecast, goal, evalOpts);
    if (analysis.reachable) return { goal, analysis, memoryRelevant: false, strictMemoryRelevant: false, audit: null, recovery: true };
  }
  throw new Error('Could not construct a reachable target for the conserved field.');
}
export const makeGoal = chooseGoal;

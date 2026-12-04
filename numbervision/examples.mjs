/**
 * Interactive 12-Level Worked Comparisons for NumberVision (36 live-verified examples).
 *
 * Every comparison is generated dynamically through the real relational engine
 * and verified live via zero-trust extraction (extractRelationalPattern + patternsMatch)
 * so documentation can never drift from the actual gameplay rules.
 */

import {
  MAX_LEVEL,
  getLevelRule,
  getLevelCatalogueCount,
  extractRelationalPattern,
  patternsMatch,
  describePattern,
  inspectSeries,
  createPatternSeries,
} from './engine.mjs?v=nv5';

const fmt = n => String(n).replace('-', '−');

const LURE_NOTES = Object.freeze({
  'contrasting-shape': 'Moves in a clearly different step shape — easy to separate by watching the tower heights.',
  'same-direction-step': 'Moves in the same direction, but the exact jump size changed.',
  'opposite-direction': 'Uses the same jump size in the opposite direction.',
  'order-swap': 'Uses the exact same steps, but swaps their order.',
  'reordered-operations': 'Uses the same operations in a different order.',
  'cyclic-shift': 'Shifts the same operations to a different starting phase.',
  'same-kind-slot-0': 'Keeps the later operations identical, but shifts the first step.',
  'same-kind-slot-1': 'Keeps the first step identical, but shifts the second step.',
  'same-kind-slot-2': 'Matches the first two steps, but alters the third operation.',
  'same-kind-slot-3': 'Matches the first three steps, but alters the fourth operation.',
  'one-operation-variation': 'Shares one operation while changing the other.',
  'sign-flip': 'Flips the direction (+ vs −) of one step.',
  'polarity-flip': 'Flips the sign or feedback polarity while preserving magnitudes.',
  'second-order-shift': 'Also changes steps steadily, but with a different 2nd-order drift.',
  'second-order-family-mimic': 'Steps still change, but under a different 2nd-order meta-rule.',
  'second-order-scale-mimic': 'Steps scale multiplicatively instead of drifting additively.',
  'second-order-scale-shift': 'Steps scale by a different ratio.',
  'offset-shift': 'Uses the exact same weights, but shifts the constant offset.',
  'weight-swap': 'Swaps which weight multiplies the previous term vs the prior term.',
  'weight-change': 'Keeps one weight and the offset, but changes the other weight.',
  'stream-swap': 'Swaps Stream A (odd positions) with Stream B (even positions).',
  'same-kind-stream-a': 'Keeps Stream B identical, but shifts Stream A.',
  'same-kind-stream-b': 'Keeps Stream A identical, but shifts Stream B.',
  'stream-b-variation': 'Keeps Stream A identical, but changes Stream B’s rule.',
  'branch-a-shift': 'Keeps one conditional branch identical, but shifts the other.',
  'branch-b-shift': 'Keeps one conditional branch identical, but shifts the other.',
  'magnitude-swap': 'Swaps the sizes of the positive and negative conditional jumps.',
  'gate-switch': 'Uses a different conditional gate (parity vs sign or affine vs additive).',
  'direction-flip': 'Reverses the causal arrow between Stream A and Stream B.',
  'driver-shift': 'Keeps the coupling law identical, but shifts the driver stream.',
  'topology-shift': 'Changes unilateral coupling to mutual feedback (or vice versa).',
  'structural-mimic': 'Shares surface rhythm, but belongs to a different qualitative structural class.',
  'wrong-distance-rule': 'Repeats a recent rule from the wrong memory distance (not n series back).',
  'fresh-pattern': 'Follows a completely different rule.',
});

export function explainLureMethod(method) {
  return LURE_NOTES[method] || 'Follows a different relational rule.';
}

const examplesCache = new Map();

export function getWorkedExamplesForLevel(level) {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Number(level) || 1));
  if (examplesCache.has(lv)) return examplesCache.get(lv);

  const base = createPatternSeries({ level: lv, seed: `nv4-example-base:L${lv}`, generatorVersion: 3 });
  const match = createPatternSeries({
    level: lv, seed: `nv4-example-match:L${lv}`, matchPattern: base.pattern, sourceSeries: base, generatorVersion: 3,
  });
  const lure = createPatternSeries({
    level: lv, seed: `nv4-example-lure:L${lv}`, avoidPattern: base.pattern, sourceSeries: base,
    nearMiss: true, lureSlot: 0, generatorVersion: 3,
  });
  const distinct = createPatternSeries({
    level: lv, seed: `nv4-example-distinct:L${lv}`, avoidPattern: base.pattern, sourceSeries: base,
    nearMiss: false, excludedPatternKeys: [lure.pattern].map(() => ''), generatorVersion: 3,
  });

  const baseExt = extractRelationalPattern(base.terms, lv);
  const matchExt = extractRelationalPattern(match.terms, lv);
  const lureExt = extractRelationalPattern(lure.terms, lv);
  const distinctExt = extractRelationalPattern(distinct.terms, lv);

  if (!patternsMatch(baseExt, matchExt)) throw new Error(`Level ${lv} example match verification failed.`);
  if (patternsMatch(baseExt, lureExt)) throw new Error(`Level ${lv} example lure accidentally matched.`);
  if (patternsMatch(baseExt, distinctExt)) throw new Error(`Level ${lv} example distinct series accidentally matched.`);

  const pair = (kind, title, expectedMatch, current, note) => ({
    level: lv,
    kind,
    title,
    expectedMatch,
    earlier: { terms: base.terms, rule: describePattern(baseExt), inspection: inspectSeries(base.terms, lv) },
    current: {
      terms: current.terms,
      rule: describePattern(extractRelationalPattern(current.terms, lv)),
      inspection: inspectSeries(current.terms, lv),
      method: current.generation?.method || 'fresh-pattern',
    },
    note,
  });

  const matchNote = lv === 12
    ? 'Both the starting numbers AND the underlying constants changed, yet the qualitative causal architecture is identical.'
    : lv === 11
      ? 'Both starting numbers and opening gaps changed, yet the interleaved streams follow the exact same drifts and ops.'
      : lv === 6
        ? 'Both the starting number and the opening gap changed, yet the 2nd-order meta-rule governing the steps is identical.'
        : lv === 9
          ? 'The two branches fire in a different sequence, yet both series obey the exact same value-gated IF/ELSE law.'
          : 'The starting numbers shifted completely, yet the exact relational rule agrees from start to finish.';

  const items = Object.freeze([
    pair('match', 'Match — press Pattern once', true, match, matchNote),
    pair('lure', lv === 1 ? 'Different shape — leave untouched' : 'Close lure — leave untouched', false, lure,
      explainLureMethod(lure.generation?.method)),
    pair('distinct', 'Distinct non-match — leave untouched', false, distinct,
      'A different relational pattern altogether. Leave the Pattern control untouched.'),
  ]);

  examplesCache.set(lv, items);
  return items;
}

function renderMiniSeriesRow(terms, level) {
  const row = document.createElement('ol');
  row.className = 'example-terms';
  const dualHighlight = level === 8 || level === 10 || level === 11;
  for (let i = 0; i < terms.length; i += 1) {
    const li = document.createElement('li');
    if (dualHighlight) li.dataset.stream = i % 2 === 0 ? 'a' : 'b';
    const num = document.createElement('span');
    num.textContent = fmt(terms[i]);
    li.append(num);
    if (level === 1 && terms[i] >= 1 && terms[i] <= 12) {
      const dots = document.createElement('span');
      dots.className = 'example-mini-tower';
      dots.setAttribute('aria-hidden', 'true');
      const count = terms[i];
      for (let d = 0; d < count; d += 1) {
        const block = document.createElement('i');
        dots.append(block);
      }
      li.append(dots);
    }
    row.append(li);
  }
  return row;
}

export function renderWorkedExamples(container, { initialLevel = 1 } = {}) {
  if (!container) return;
  let activeLevel = Math.max(1, Math.min(MAX_LEVEL, Number(initialLevel) || 1));
  let showBreakdown = true;

  const paint = () => {
    const rule = getLevelRule(activeLevel);
    const count = getLevelCatalogueCount(activeLevel);
    const items = getWorkedExamplesForLevel(activeLevel);

    const picker = document.createElement('div');
    picker.className = 'example-level-picker';
    picker.setAttribute('role', 'tablist');
    picker.setAttribute('aria-label', 'Choose level examples');
    for (let lv = 1; lv <= MAX_LEVEL; lv += 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'example-level-tab';
      btn.textContent = `L${lv}`;
      btn.setAttribute('aria-selected', String(lv === activeLevel));
      btn.title = `Level ${lv}: ${getLevelRule(lv).name}`;
      btn.addEventListener('click', () => { activeLevel = lv; paint(); });
      picker.append(btn);
    }

    const header = document.createElement('div');
    header.className = 'example-level-summary';
    const heading = document.createElement('div');
    const tier = document.createElement('span');
    tier.className = 'eyebrow';
    tier.textContent = `Level ${rule.level} · ${rule.tier} · ${count.toLocaleString()}+ distinct patterns`;
    const title = document.createElement('h4');
    title.textContent = rule.name;
    const desc = document.createElement('p');
    desc.textContent = `${rule.summary} ${rule.invariance}`;
    heading.append(tier, title, desc);

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'quiet example-toggle';
    toggle.textContent = showBreakdown ? 'Hide rule breakdown' : 'Reveal rule breakdown';
    toggle.addEventListener('click', () => { showBreakdown = !showBreakdown; paint(); });
    header.append(heading, toggle);

    const cards = document.createElement('div');
    cards.className = 'example-cards';
    for (const item of items) {
      const card = document.createElement('article');
      card.className = `example-card example-${item.kind}`;

      const badge = document.createElement('p');
      badge.className = 'example-verdict';
      badge.textContent = item.title;

      const pairBox = document.createElement('div');
      pairBox.className = 'example-pair';
      for (const [label, entry] of [['Earlier (n back)', item.earlier], ['Current series', item.current]]) {
        const block = document.createElement('div');
        block.className = 'example-side';
        const cap = document.createElement('span');
        cap.className = 'example-side-label';
        cap.textContent = label;
        block.append(cap, renderMiniSeriesRow(entry.terms, activeLevel));
        if (showBreakdown) {
          const ruleEl = document.createElement('p');
          ruleEl.className = 'example-rule-line';
          ruleEl.textContent = entry.rule;
          block.append(ruleEl);
        }
        pairBox.append(block);
      }

      const note = document.createElement('p');
      note.className = 'example-note';
      note.textContent = item.note;

      card.append(badge, pairBox, note);
      cards.append(card);
    }

    container.replaceChildren(picker, header, cards);
  };

  paint();
}

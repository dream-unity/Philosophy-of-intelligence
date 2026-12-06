/**
 * MazeVision v5 — 36 Zero-Trust-Verified Worked Examples across all 12 Area-Free Levels.
 * Never mentions IQ anywhere; zero artificial area boxes or area maps.
 */

import {
  MIN_LEVEL, MAX_LEVEL, createPatternMaze, extractPattern, patternsMatch,
  getLevelRule, describePattern, inspectMaze,
} from './relational.mjs?v=cv6';
import { mazeSvg } from './drawing.mjs?v=cv6';

const galleries = new WeakMap();
const LEVEL_COUNT = MAX_LEVEL;
const KINDS = ['match', 'near', 'different'];

function detailRows(first, second, rule) {
  const firstDesc = describePattern(first);
  const secondDesc = describePattern(second);
  return first.features.map((feature, index) => ({
    id: feature.id,
    label: rule.parts[index] || `Part ${index + 1}`,
    earlier: firstDesc[index] || String(feature.value),
    current: secondDesc[index] || String(second.features[index]?.value ?? ''),
    same: feature.id === second.features[index]?.id
      && JSON.stringify(feature.value) === JSON.stringify(second.features[index]?.value),
  }));
}

/** Every worked example is zero-trust verified directly from the generated boards. */
export function createWorkedExamples(options = {}) {
  const selected = typeof options === 'number' ? options : options.level;
  const levels = selected === undefined
    ? Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1)
    : [selected];
  if (levels.some(lv => !Number.isInteger(lv) || lv < MIN_LEVEL || lv > MAX_LEVEL)) {
    throw new RangeError(`Choose an example level from ${MIN_LEVEL} to ${MAX_LEVEL}.`);
  }

  return levels.flatMap(level => KINDS.map((kind, index) => {
    const seed = `mv5-example-L${level}-${kind}`;
    const earlier = createPatternMaze({ level, seed: `${seed}-earlier` });
    const earlierPattern = extractPattern(earlier);

    const buildOpts = { level, seed: `${seed}-current`, sourceMaze: earlier };
    if (kind === 'match') {
      buildOpts.matchPattern = earlierPattern;
    } else {
      buildOpts.avoidPattern = earlierPattern;
      buildOpts.nearMiss = kind === 'near';
      if (kind === 'near' && earlierPattern.features.length > 1) {
        buildOpts.differenceIndex = earlierPattern.features.length - 1;
      }
    }

    const current = createPatternMaze(buildOpts);
    const currentPattern = extractPattern(current);
    const isMatch = patternsMatch(earlierPattern, currentPattern);
    if (isMatch !== (kind === 'match')) {
      throw new Error(`Example level ${level} (${kind}) contradicts the live matching rule.`);
    }

    const rule = getLevelRule(level);
    const earlierDetails = inspectMaze(earlier);
    const currentDetails = inspectMaze(current);
    const parts = detailRows(earlierPattern, currentPattern, rule);
    const differences = parts.filter(part => !part.same);

    const title = kind === 'match'
      ? (level === 1
        ? 'Same Orb path and same winning trick!'
        : level === 12
          ? 'Different surface physics, identical deep strategic isomorphism'
          : 'New living board, exact same strategic-relational pattern')
      : kind === 'near'
        ? (level === 1
          ? 'Look closely: the Orb path or trick changed!'
          : 'Close call: one required strategic relation changed')
        : (level === 1
          ? 'A totally different Orb adventure'
          : 'A distinct strategic pattern');

    const explanation = isMatch
      ? (level === 1
        ? 'Both mazes use the exact same upright steps (up, down, left, right) and the same winning trick. Even if the colors look new, they match!'
        : level === 12
          ? 'Notice how the physical mechanisms swapped completely between boards—yet both instantiate the exact same abstract Constraint-Symmetry Class and macro turn skeleton.'
          : 'Every required strategic and relational feature agrees. Rotating or mirroring the board—or changing the animated world skin—never breaks a true match.')
      : (level === 1
        ? 'The safe path or winning trick is different here, so do not press Pattern.'
        : 'At least one required strategic or relational component differs between the earlier and current boards, so leave Pattern untouched.');

    return {
      id: `level-${level}-${kind}`,
      level,
      number: index + 1,
      kind,
      earlier,
      current,
      earlierPattern,
      currentPattern,
      earlierDetails,
      currentDetails,
      rule,
      parts,
      differences,
      isMatch,
      title,
      verdict: isMatch ? 'Match — press Pattern' : 'No match — leave Pattern untouched',
      explanation,
    };
  }));
}

export function exampleMazeSvg(maze, number = 1, options = {}) {
  return mazeSvg(maze, { idPrefix: `example-maze-${number}`, showSolution: true, explain: true, ...options });
}

function element(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createPair(doc, example, showPaths) {
  const article = element(doc, 'article', 'worked-pair');
  article.dataset.exampleId = example.id;

  const heading = element(doc, 'div', 'worked-pair-heading');
  heading.append(
    element(doc, 'h4', '', `Comparison ${example.number}`),
    element(doc, 'span', `example-verdict ${example.isMatch ? 'match' : 'different'}`, example.isMatch ? 'Match' : 'No match'),
  );

  const purpose = element(doc, 'p', 'pair-purpose', example.title);
  const boards = element(doc, 'div', 'pair-boards');

  for (const [label, maze] of [['Earlier maze', example.earlier], ['Current maze', example.current]]) {
    const figure = element(doc, 'figure', 'pair-board');
    figure.append(element(doc, 'figcaption', '', label));
    const drawing = element(doc, 'div', 'example-board');
    drawing.innerHTML = exampleMazeSvg(
      maze,
      `${example.id}-${label === 'Earlier maze' ? 'earlier' : 'current'}`,
      { showSolution: showPaths },
    );
    figure.append(drawing);
    boards.append(figure);
  }

  const answer = element(doc, 'p', `pair-answer ${example.isMatch ? 'is-match' : 'is-different'}`, example.verdict);
  const explanation = element(doc, 'p', 'pair-explanation', example.explanation);

  const reasons = element(doc, 'div', 'pair-reasons');
  if (!example.isMatch) {
    for (const diff of example.differences) {
      const box = element(doc, 'div', 'pair-difference');
      box.append(element(doc, 'strong', '', diff.label));
      const p1 = element(doc, 'p');
      p1.append(element(doc, 'b', '', 'Earlier: '), doc.createTextNode(diff.earlier));
      const p2 = element(doc, 'p');
      p2.append(element(doc, 'b', '', 'Current: '), doc.createTextNode(diff.current));
      box.append(p1, p2);
      reasons.append(box);
    }
  }

  const details = element(doc, 'details', 'pair-parts');
  if (example.level <= 2 || example.isMatch) details.open = true;
  details.append(element(doc, 'summary', '', example.isMatch ? 'Why both boards match' : 'Compare every required part'));
  const list = element(doc, 'ol');
  for (const part of example.parts) {
    const item = element(doc, 'li', part.same ? 'same-part' : 'different-part');
    item.append(element(doc, 'strong', '', `${part.same ? 'Same' : 'Different'} · ${part.label}`));
    if (part.same) {
      item.append(element(doc, 'p', '', part.earlier));
    } else {
      item.append(element(doc, 'p', '', `Earlier: ${part.earlier}`));
      item.append(element(doc, 'p', '', `Current: ${part.current}`));
    }
    list.append(item);
  }
  details.append(list);

  article.append(heading, purpose, boards, answer, explanation, reasons, details);
  return article;
}

/** One gallery per help dialog; never modifies live session state. */
export function renderWorkedExamples(container, options = {}) {
  if (!container) return;
  const level = typeof options === 'number' ? options : options.level || 1;
  if (!Number.isInteger(level) || level < MIN_LEVEL || level > MAX_LEVEL) {
    throw new RangeError(`Choose an example level from ${MIN_LEVEL} to ${MAX_LEVEL}.`);
  }
  const existing = galleries.get(container);
  if (existing) { existing.select(level); return; }

  const doc = container.ownerDocument;
  const state = { level, showPaths: true, cache: new Map() };
  container.classList.add('layered-gallery');

  const picker = element(doc, 'div', 'example-level-picker');
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Choose a level to learn');
  const buttons = [];

  const lesson = element(doc, 'div', 'example-level-lesson');
  const title = element(doc, 'h4');
  const description = element(doc, 'p');
  const parts = element(doc, 'ol');
  lesson.append(title, description, parts);

  const toolbar = element(doc, 'div', 'example-toolbar');
  const toggleLabel = element(doc, 'label', 'example-route-toggle');
  const toggle = element(doc, 'input');
  toggle.type = 'checkbox';
  toggle.checked = true;
  toggleLabel.append(toggle, doc.createTextNode('Show winning route'));
  const total = element(doc, 'span', 'example-total', '36 verified comparisons across 12 levels');
  toolbar.append(toggleLabel, total);

  const routeLegend = element(doc, 'p', 'example-path-key');
  const cards = element(doc, 'div', 'example-pairs');
  cards.setAttribute('aria-live', 'polite');

  function render() {
    const rule = getLevelRule(state.level);
    title.textContent = `Level ${state.level} · ${rule.name}`;
    description.textContent = rule.description;
    parts.replaceChildren(...rule.parts.map(p => element(doc, 'li', '', p)));
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.level) === state.level));
    }
    routeLegend.textContent = state.showPaths
      ? (state.level === 1
        ? 'Green shows the safe Orb path from IN to OUT. Watch for the Ember (!) and see whether the Star Shortcut (★) or Color Switch (S1) wins.'
        : state.level === 10
          ? 'Green shows Alpha’s route to α★; dashed magenta shows Beta’s coupled route to β★.'
          : 'Green shows the optimal winning route through the live mechanics. Dotted purple curves show Warp jumps.')
      : 'Routes are hidden so you can solve each strategy yourself first. Tick “Show winning route” to reveal them.';

    if (!state.cache.has(state.level)) {
      state.cache.set(state.level, createWorkedExamples({ level: state.level }));
    }
    cards.replaceChildren(...state.cache.get(state.level).map(ex => createPair(doc, ex, state.showPaths)));
    container.dataset.exampleLevel = String(state.level);
    container.dataset.examplesReady = 'true';
  }

  function select(next) {
    state.level = Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, next));
    render();
  }

  for (let lv = MIN_LEVEL; lv <= MAX_LEVEL; lv += 1) {
    const button = element(doc, 'button', 'example-level-button', `L${lv}`);
    button.type = 'button';
    button.dataset.level = String(lv);
    button.setAttribute('aria-label', `Level ${lv} · ${getLevelRule(lv).name}`);
    button.addEventListener('click', () => select(lv));
    buttons.push(button);
    picker.append(button);
  }

  toggle.addEventListener('change', () => { state.showPaths = toggle.checked; render(); });
  container.replaceChildren(picker, lesson, toolbar, routeLegend, cards);
  galleries.set(container, { select });
  render();
}

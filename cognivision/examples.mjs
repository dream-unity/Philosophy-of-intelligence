import { createPatternMaze, extractPattern, patternsMatch, getLevelRule, describePattern, inspectMaze } from './relational.mjs?v=cv5';
import { mazeSvg, areaMapSvg, areaOverview } from './drawing.mjs?v=cv5';

const galleries = new WeakMap();
const LEVEL_COUNT = 6;
const KINDS = ['match', 'near', 'different'];

function mazeDescriptions(pattern, detail) {
  const descriptions = describePattern(pattern);
  const names = indices => indices.map(index => `Area ${index + 1}`).join(', then ');
  if (pattern.level === 1) descriptions[0] = `Shape of the way to OUT: ${detail.routeShapes[0]}.`;
  else descriptions[0] = `First, in Area ${detail.routeAreas[0] + 1}: ${detail.routeShapes[0]}.`;
  if (pattern.level >= 2) descriptions[1] = detail.routeAreas.slice(1).map((area, index) => `Area ${area + 1}: ${detail.routeShapes[index + 1]}`).join('; then ') + '.';
  if (pattern.level >= 3) descriptions[2] = `${detail.mapDescription}. ${detail.areas.map(area => `Area ${area.index + 1} joins ${area.neighbors.map(index => index + 1).sort((a, b) => a - b).join(' and ')}`).join('; ')}.`;
  if (pattern.level >= 4) descriptions[3] = detail.areas.map(area => `Area ${area.index + 1}: ${area.description}`).join('; ') + '.';
  if (pattern.level >= 5) descriptions[4] = `${names(detail.routeAreas)}. ${detail.routeAreas.map(index => { const area = detail.areas[index]; return `Area ${index + 1} has ${area.neighbors.length} ${area.neighbors.length === 1 ? 'connection' : 'connections'} to other areas and ${area.description}`; }).join('; ')}.`;
  if (pattern.level >= 6) descriptions[5] = `OUT uses ${names(detail.routeAreas)}. OUT2 uses ${names(detail.alternateAreas)}. They share their first ${detail.sharedAreas} ${detail.sharedAreas === 1 ? 'area' : 'areas'}.`;
  return descriptions;
}

function detailRows(first, second, rule, firstDetails, secondDetails) {
  const firstDescriptions = mazeDescriptions(first, firstDetails);
  const secondDescriptions = mazeDescriptions(second, secondDetails);
  return first.features.map((feature, index) => ({
    id: feature.id,
    label: rule.parts[index] || `Part ${index + 1}`,
    earlier: firstDescriptions[index],
    current: secondDescriptions[index],
    same: feature.id === second.features[index]?.id && JSON.stringify(feature.value) === JSON.stringify(second.features[index]?.value),
  }));
}

/** Every teaching answer is recomputed from the actual passages of both mazes. */
export function createWorkedExamples(options = {}) {
  const selected = typeof options === 'number' ? options : options.level;
  const levels = selected === undefined ? Array.from({ length: LEVEL_COUNT }, (_, index) => index + 1) : [selected];
  if (levels.some(level => !Number.isInteger(level) || level < 1 || level > LEVEL_COUNT)) throw new RangeError('Choose an example level from 1 to 6.');
  return levels.flatMap(level => KINDS.map((kind, index) => {
    const seed = `mazevision-lesson-v4-${level}-${kind}`;
    const witness = [null, null, 0, 0, 44, 9, 0][level];
    const specificLayer = kind === 'near' && level > 1;
    const earlier = createPatternMaze({ level, seed: specificLayer ? `layer-witness-${level}-${witness}` : `${seed}-earlier` });
    const earlierPattern = extractPattern(earlier);
    const options = { level, seed: specificLayer ? `layer-change-${level}-${witness}` : `${seed}-current`, sourceMaze: earlier };
    if (kind === 'match') options.matchPattern = earlierPattern;
    else { options.avoidPattern = earlierPattern; options.nearMiss = kind === 'near'; }
    if (specificLayer) options.differenceIndex = level - 1;
    const current = createPatternMaze(options);
    const currentPattern = extractPattern(current);
    const isMatch = patternsMatch(earlierPattern, currentPattern);
    if (isMatch !== (kind === 'match')) throw new Error(`Example level ${level}, ${kind} contradicts the live matching rule.`);
    const rule = getLevelRule(level);
    const earlierDetails = inspectMaze(earlier), currentDetails = inspectMaze(current);
    const parts = detailRows(earlierPattern, currentPattern, rule, earlierDetails, currentDetails);
    const differences = parts.filter(part => !part.same);
    if (specificLayer && (differences.length !== 1 || differences[0].id !== earlierPattern.features[level - 1].id)) throw new Error(`The Level ${level} teaching comparison must isolate its new part.`);
    const changedAreas = earlierDetails.areas.flatMap((area, areaIndex) => {
      const next = currentDetails.areas[areaIndex];
      const changed = !next || differences.some(part => part.id === 'whole-map' ? JSON.stringify([...area.neighbors].sort()) !== JSON.stringify([...next.neighbors].sort())
        : part.id === 'area-contents' ? area.shape !== next.shape
          : part.id === 'route-role' ? area.routePosition !== next.routePosition
            : part.id === 'other-exit' ? area.alternatePosition !== next.alternatePosition : false);
      return changed ? [areaIndex] : [];
    });
    return {
      id: `level-${level}-${kind}`, level, number: index + 1, kind,
      earlier, current, earlierPattern, currentPattern, earlierDetails, currentDetails, changedAreas, rule, parts, differences, isMatch,
      title: kind === 'match' ? 'A new drawing with the same pattern' : kind === 'near' ? 'Look closely: one of the required parts changes' : 'Another different pattern',
      verdict: isMatch ? 'Match — tap Pattern' : 'No match — leave Pattern untouched',
      explanation: isMatch
        ? 'Every part listed for this level agrees. Turning or flipping the whole drawing does not change the pattern. Neither does making a straight passage longer or shorter.'
        : specificLayer ? 'All the earlier parts still match. The extra part introduced at this level changes, so leave Pattern untouched.' : 'The required parts below do not all agree. One difference is enough to leave Pattern untouched.',
    };
  }));
}

export function exampleMazeSvg(maze, number = 1, options = {}) {
  return mazeSvg(maze, { idPrefix: `example-maze-${number}`, showSolution: true, showRegions: true, explain: true, ...options });
}

function element(document, tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createPair(document, example, showPaths) {
  const article = element(document, 'article', 'worked-pair');
  article.dataset.exampleId = example.id;
  const heading = element(document, 'div', 'worked-pair-heading');
  const title = element(document, 'h4', '', `Comparison ${example.number}`);
  const verdict = element(document, 'span', `example-verdict ${example.isMatch ? 'match' : 'different'}`, example.isMatch ? 'Match' : 'No match');
  heading.append(title, verdict);
  const purpose = element(document, 'p', 'pair-purpose', example.title);
  const boards = element(document, 'div', 'pair-boards');
  for (const [name, maze] of [['Earlier maze', example.earlier], ['Current maze', example.current]]) {
    const figure = element(document, 'figure', 'pair-board');
    const caption = element(document, 'figcaption', '', name);
    const drawing = element(document, 'div', 'example-board');
    drawing.innerHTML = exampleMazeSvg(maze, `${example.id}-${name === 'Earlier maze' ? 'earlier' : 'current'}`, { showSolution: showPaths, highlightRegions: example.changedAreas });
    figure.append(caption, drawing);
    if (example.level >= 3) {
      const overview = element(document, 'div', 'example-area-map');
      overview.append(element(document, 'p', 'area-map-heading', 'How the areas connect'));
      const map = element(document, 'div');
      map.innerHTML = areaMapSvg(maze, { idPrefix: `map-${example.id}-${name === 'Earlier maze' ? 'earlier' : 'current'}`, showSolution: showPaths, highlightRegions: example.changedAreas });
      overview.append(map);
      if (showPaths) {
        const mapData = areaOverview(maze);
        overview.append(element(document, 'p', 'area-map-sequence', `Way to OUT: ${mapData.sequence.map(index => `Area ${mapData.labels.get(index)}`).join(', then ')}.`));
      }
      figure.append(overview);
    }
    if (example.level >= 4) {
      const details = name === 'Earlier maze' ? example.earlierDetails : example.currentDetails;
      const contents = element(document, 'details', 'area-contents-guide');
      contents.append(element(document, 'summary', '', 'See what is inside each numbered area'));
      const list = element(document, 'ul');
      for (const area of details.areas) list.append(element(document, 'li', example.changedAreas.includes(area.index) ? 'changed-area' : '', `Area ${area.index + 1}: ${area.description}.`));
      contents.append(list);
      figure.append(contents);
    }
    boards.append(figure);
  }
  const answer = element(document, 'p', `pair-answer ${example.isMatch ? 'is-match' : 'is-different'}`, example.verdict);
  const explanation = element(document, 'p', 'pair-explanation', example.explanation);
  if (example.changedAreas.length) explanation.append(document.createTextNode(' Gold outlines mark areas to inspect in both drawings.'));
  const reasons = element(document, 'div', 'pair-reasons');
  if (!example.isMatch) for (const difference of example.differences) {
    const reason = element(document, 'div', 'pair-difference');
    reason.append(element(document, 'strong', '', difference.label));
    const first = element(document, 'p');
    first.append(element(document, 'b', '', 'Earlier: '), document.createTextNode(difference.earlier));
    const second = element(document, 'p');
    second.append(element(document, 'b', '', 'Current: '), document.createTextNode(difference.current));
    reason.append(first, second);
    reasons.append(reason);
  }
  const details = element(document, 'details', 'pair-parts');
  if (example.level <= 2 || example.isMatch) details.open = true;
  details.append(element(document, 'summary', '', example.isMatch ? 'What is the same in both mazes?' : 'Compare every part for this level'));
  const list = element(document, 'ol');
  for (const part of example.parts) {
    const item = element(document, 'li', part.same ? 'same-part' : 'different-part');
    item.append(element(document, 'strong', '', `${part.same ? 'Same' : 'Different'} · ${part.label}`));
    if (part.same) item.append(element(document, 'p', '', part.earlier));
    else {
      item.append(element(document, 'p', '', `Earlier: ${part.earlier}`));
      item.append(element(document, 'p', '', `Current: ${part.current}`));
    }
    list.append(item);
  }
  details.append(list);
  article.append(heading, purpose, boards, answer, explanation, reasons, details);
  return article;
}

/** One gallery per help dialog; selecting a level never reads or changes live history. */
export function renderWorkedExamples(container, options = {}) {
  if (!container) return;
  const level = typeof options === 'number' ? options : options.level || 1;
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_COUNT) throw new RangeError('Choose an example level from 1 to 6.');
  const existing = galleries.get(container);
  if (existing) { existing.select(level); return; }
  const document = container.ownerDocument;
  const state = { level, showPaths: true, cache: new Map() };
  container.classList.add('layered-gallery');
  const picker = element(document, 'div', 'example-level-picker');
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Choose a level to learn');
  const buttons = [];
  const lesson = element(document, 'div', 'example-level-lesson');
  const title = element(document, 'h4');
  const description = element(document, 'p');
  const parts = element(document, 'ol');
  lesson.append(title, description, parts);
  const toolbar = element(document, 'div', 'example-toolbar');
  const toggleLabel = element(document, 'label', 'example-route-toggle');
  const toggle = element(document, 'input');
  toggle.type = 'checkbox';
  toggle.checked = true;
  toggleLabel.append(toggle, document.createTextNode('Show the way to OUT'));
  const total = element(document, 'span', 'example-total', '18 comparisons across six levels');
  toolbar.append(toggleLabel, total);
  const routeLegend = element(document, 'p', 'example-path-key');
  const cards = element(document, 'div', 'example-pairs');
  cards.setAttribute('aria-live', 'polite');

  function render() {
    const rule = getLevelRule(state.level);
    title.textContent = `Level ${state.level} · ${rule.name}`;
    description.textContent = rule.description;
    parts.replaceChildren(...rule.parts.map(part => element(document, 'li', '', part)));
    for (const button of buttons) button.setAttribute('aria-pressed', String(Number(button.dataset.level) === state.level));
    routeLegend.textContent = state.showPaths
      ? state.level === 6 ? 'Green shows the way to OUT. Dashed purple shows the way to OUT2. Area numbers help you find places in each picture; the numbers themselves are not part of a match.' : state.level > 1 ? 'Green shows the way from IN to OUT. Outlined groups are areas. Area numbers help you find places in each picture; the numbers themselves are not part of a match.' : 'Green shows the way from IN to OUT. Look at the shape of that whole path.'
      : 'The routes are hidden so you can work them out yourself. Tick “Show the way to OUT” to reveal them.';
    if (!state.cache.has(state.level)) state.cache.set(state.level, createWorkedExamples({ level: state.level }));
    cards.replaceChildren(...state.cache.get(state.level).map(example => createPair(document, example, state.showPaths)));
    container.dataset.exampleLevel = String(state.level);
    container.dataset.examplesReady = 'true';
  }
  function select(next) { state.level = next; render(); }
  for (let current = 1; current <= LEVEL_COUNT; current += 1) {
    const button = element(document, 'button', 'example-level-button', `Level ${current}`);
    button.type = 'button';
    button.dataset.level = String(current);
    button.addEventListener('click', () => select(current));
    buttons.push(button);
    picker.append(button);
  }
  toggle.addEventListener('change', () => { state.showPaths = toggle.checked; render(); });
  container.replaceChildren(picker, lesson, toolbar, routeLegend, cards);
  galleries.set(container, { select });
  render();
}

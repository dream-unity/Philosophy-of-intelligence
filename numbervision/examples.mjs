import { extractPattern, patternsMatch, describePattern } from './engine.mjs?v=nv3';

const TERMS = Object.freeze([
  Object.freeze([2, 5, 10, 13, 26]),
  Object.freeze([7, 10, 20, 23, 46]),
  Object.freeze([2, 4, 7, 14, 17]),
  Object.freeze([5, 10, 13, 26, 29]),
]);
const EXPECTED_MATCHES = Object.freeze([null, true, false, true]);
const EXPLANATIONS = Object.freeze([
  'Remember the whole rule: add 3, then multiply by 2, and repeat. There is no earlier series to compare yet, so leave Pattern untouched.',
  'Match with series 1. The starting value changes from 2 to 7, but both repeat +3, ×2. Press Pattern once.',
  'No match with series 2. Multiplication now comes first: ×2, +3. The operations are familiar, but their order changed. Leave Pattern untouched.',
  'Match with series 3. Both repeat ×2, +3, starting with multiplication. The different starting numbers do not change that rule. Press Pattern once.',
]);

/** Four fixed examples; their stated outcomes are checked by the live matcher. */
export function createWorkedExamples() {
  const examples = TERMS.map((terms, index) => {
    const pattern = extractPattern([...terms], 2);
    const expected = index < 2
      ? [{ kind: 'add', value: 3 }, { kind: 'multiply', value: 2 }]
      : [{ kind: 'multiply', value: 2 }, { kind: 'add', value: 3 }];
    if (!pattern || JSON.stringify(pattern.operations) !== JSON.stringify(expected)) {
      throw new Error(`Worked series ${index + 1} no longer has its documented repeating rule.`);
    }
    return {
      number: index + 1,
      terms: [...terms],
      pattern,
      compareWith: index || null,
      isMatch: null,
      verdict: index === 0 ? 'Remember' : index === 2 ? 'No match' : 'Match',
      steps: index < 2 ? ['Add 3.', 'Multiply by 2.'] : ['Multiply by 2.', 'Add 3.'],
      rule: describePattern(pattern),
      explanation: EXPLANATIONS[index],
    };
  });
  for (let index = 1; index < examples.length; index += 1) {
    examples[index].isMatch = patternsMatch(examples[index].pattern, examples[index - 1].pattern);
    if (examples[index].isMatch !== EXPECTED_MATCHES[index]) {
      throw new Error(`Worked series ${index + 1} no longer illustrates its stated n-back outcome.`);
    }
  }
  return examples;
}

export const getWorkedExamples = createWorkedExamples;

/** Never reads the live session or its history. */
export function renderWorkedExamples(container) {
  if (!container || container.dataset.examplesReady === 'true') return;
  const document = container.ownerDocument;
  const cards = createWorkedExamples().map(example => {
    const article = document.createElement('article');
    article.className = 'worked-series';
    const heading = document.createElement('div');
    heading.className = 'worked-series-heading';
    const title = document.createElement('h4');
    title.textContent = `Series ${example.number}`;
    const verdict = document.createElement('span');
    verdict.className = `example-verdict ${example.isMatch === null ? 'remember' : example.isMatch ? 'match' : 'different'}`;
    verdict.textContent = example.verdict;
    heading.append(title, verdict);
    const comparison = document.createElement('p');
    comparison.className = 'example-comparison';
    comparison.textContent = example.compareWith ? `Compare with series ${example.compareWith}` : 'First series: build a memory';
    const values = document.createElement('ol');
    values.className = 'example-numbers';
    values.setAttribute('aria-label', `Series ${example.number} terms`);
    for (const value of example.terms) {
      const term = document.createElement('li');
      term.textContent = String(value);
      values.append(term);
    }
    const steps = document.createElement('ol');
    steps.className = 'example-steps';
    for (const [index, instruction] of example.steps.entries()) {
      const step = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = `Step ${index + 1}`;
      const detail = document.createElement('span');
      detail.textContent = instruction;
      step.append(label, detail);
      steps.append(step);
    }
    const rule = document.createElement('p');
    rule.className = 'example-rule';
    rule.textContent = `Repeat: ${example.rule}`;
    const explanation = document.createElement('p');
    explanation.className = 'example-explanation';
    explanation.textContent = example.explanation;
    article.append(heading, comparison, values, steps, rule, explanation);
    return article;
  });
  container.replaceChildren(...cards);
  container.dataset.examplesReady = 'true';
}

// Each transfer case keeps its primary reasoning type and changes the clinical
// model. The two forms share rotation and mastery credit.
import { CLINICAL_CASES } from './clinical-evidence.js';
import { transfer01 } from './clinical-transfer-01.js';
import { transfer28 } from './clinical-transfer-28.js';
import { transfer54 } from './clinical-transfer-54.js';

const transferCases = [
  {
    number: 4, title: 'Shock monitor check', domain: 'airway', partner: 9,
    question: 'Which low finger reading fits a cold-hand error? Warming should restore agreement with the ear.',
    fields: ['Cold %', 'Warm %', 'Ear %'],
    values: [[83, 89, 95], [87, 91, 95], [87, 91, 95]],
    score: (cold, warm, ear) => cold < ear && warm === ear,
    explain: (cold, warm, ear) => `Cold finger ${cold}%, ear ${ear}%. After warming the finger reads ${warm}%. The low-reading hypothesis requires both a low first reading and agreement after warming.`,
    term: 'A pulse oximeter estimates blood oxygen. A cold finger can give a poor signal. The ear is the reference in this comparison.',
  },
  {
    number: 13, title: 'Herniation review', domain: 'neuro-tox', partner: 37,
    question: 'Bleeds expanding ≥10mL with midline shift ≥5mm force craniotomy (skull surgery). Whose growth forces surgery most?',
    fields: ['First mL', 'Now mL', 'Shift mm'],
    values: [[15, 25, 35, 45], [20, 35, 50, 65], [0, 3, 6, 9]],
    score: (first, now, shift) => now - first >= 10 && shift >= 5 ? (now - first) + shift : 0,
    explain: (first, now, shift) => `Bleed grew ${now - first} mL (threshold 10 mL) with ${shift} mm midline shift (threshold 5 mm). Both premises must hold to compel craniotomy.`,
    term: 'Midline shift means brain tissue pushed off-centre by intracranial pressure. Craniotomy surgically relieves expanding skull bleeds.',
  },
  {
    number: 24, title: 'Brain pressure', domain: 'neuro-tox', partner: 7,
    question: 'CPP (brain driving pressure) = arterial − ICP (skull). Whose rises despite rising ICP?',
    fields: ['Artery rise', 'Skull pre', 'Skull post'],
    values: [[4, 8, 12], [8, 12, 16], [10, 14, 18]],
    score: (rise, before, after) => after > before && rise > after - before,
    explain: (rise, before, after) => `Skull pressure changed by ${after - before} mmHg. Arterial pressure rose by ${rise} mmHg, giving a net change of ${rise - (after - before)} mmHg in driving pressure.`,
    term: 'Cerebral perfusion pressure is the difference between arterial pressure and the pressure inside the skull in this model.',
  },
  {
    number: 35, title: 'Shock reassessment', domain: 'shock', partner: 37,
    question: 'Untreated refill (colour return) slows by forecast. Whose treatment saves most seconds?',
    fields: ['First s', 'Treated s', 'Forecast delay s'],
    values: [[2, 4, 6], [2, 3, 5], [1, 2, 3]],
    score: (first, treated, delay) => first + delay - treated,
    explain: (first, treated, delay) => `Without treatment, refill was forecast at ${first} + ${delay} = ${first + delay} seconds. It took ${treated} seconds with treatment, a difference of ${first + delay - treated} seconds.`,
    term: 'Capillary refill is the time for colour to return after pressure is released from the skin. The untreated course here is a forecast.',
  },
  {
    number: 50, title: 'Scan before surgery', domain: 'triage', partner: 33,
    question: 'Scan delay costs all; only changed surgery gains. Whose expected benefit minus cost is highest?',
    fields: ['Change %', 'Gain', 'Cost'],
    values: [[20, 50, 80], [4, 6, 8], [1, 2, 3]],
    score: (chance, gain, cost) => (chance * gain - 100 * cost) / 100,
    explain: (chance, gain, cost) => `The scan changes the operation in ${chance}% of comparable cases. Its average gain is ${chance}% of ${gain} points. Subtract the ${cost}-point delay cost in every case.`,
    term: 'The value of a test depends on whether its result changes the decision. Here the stated costs and gains use the same scale.',
  },
  {
    number: 56, title: 'Drain fluid', domain: 'shock', partner: 57,
    question: 'Nurse: less drug per litre. Pharmacist: more leaves hourly. Whose flow reconciles both?',
    fields: ['Was/L', 'Now/L', 'Flow×'],
    values: [[3, 6, 9, 12], [2, 4, 7, 10], [1, 2, 3, 4]],
    score: (first, next, flow) => next < first && next * flow > first,
    explain: (first, next, flow) => `Concentration changed from ${first} to ${next} mg/L and flow became ${flow} times its earlier rate. At that earlier flow, compare ${first} with ${next} × ${flow} = ${next * flow} to see which hour lost more drug.`,
    term: 'A drain carries fluid away from the body. Drug lost per hour depends on its concentration and the volume leaving each hour. Flow× is the new hourly volume divided by the old.',
  },
  {
    number: 63, title: 'Surgery handoff', domain: 'family-ethics', partner: 30,
    question: 'Who still expected surgery later when it began? Patients knew their first scheduled hour until told of changes.',
    fields: ['Plan', 'Start', 'Told'],
    values: [[2, 3, 5, 8], [1, 2, 4, 6], [1, 3, 6, 7]],
    score: (plan, start, told) => start < plan && told > start,
    explain: (plan, start, told) => `Surgery was scheduled for hour ${plan} and began at hour ${start}. The patient received the update at hour ${told}. When surgery began they expected hour ${told > start ? plan : start}.`,
    term: 'A handoff transfers information between people. Reconstruct when the revised plan reached the patient to understand what they expected.',
  },
  {
    number: 75, title: 'Bleed log', domain: 'hemorrhage', partner: 8,
    question: '“Bleeding began before collapse.” Onset logs can be late. Whose times refute this even with maximum delay?',
    fields: ['Collapse', 'Onset log', 'Max lag'],
    values: [[1, 2, 4, 7], [3, 4, 6, 9], [1, 2, 3, 5]],
    score: (collapse, logged, lag) => logged - lag >= collapse,
    explain: (collapse, logged, lag) => `The earliest possible bleed is minute ${logged} − ${lag} = ${logged - lag}. Collapse was at minute ${collapse}. To precede collapse, bleeding had to start strictly earlier.`,
    term: 'An onset log records when bleeding began. Its maximum delay bounds how early the bleed could have started.',
  },
];

// Classify each form's cognitive load profile so T1 Intern draws clean single-step
// relational calls, T2-T4 / 1-3-Back emphasize quantitative-relational binding, and
// T5-T6 / 4-6-Back prioritize zero-grind structural relational binding.
const ZERO_GRIND_TITLES = new Set([
  'Receptor blockade order', 'Autopsy timeline paradox', 'Spinal cord hemisection',
  'Ventilator loop', 'Acid-base compensation', 'Surrogate directive conflict',
  'Hyperkalaemia vs haemolysis', 'Circular scan audit', 'Masked bleeding shock',
  'Blood culture audit', 'Hidden bleed', 'Fistula', 'Torn artery', 'Blood ID',
  'Crush injury numbness', 'Shunt valve audit', 'Blood compatibility',
  'Surgery disagreement', 'Caregiver briefing', 'Trauma goals', 'Apnea',
  'Shock support tiers', 'Wound scan', 'Brain bleed update', 'Timing collapse',
  'Oxygen leak', 'Shock flow trials', 'Shock test choice', 'Airflow stops 3min apart',
  'Dating a bleed', 'Revising the blood count', 'Revising a bleed alert',
  'Bladder obstruction', 'Bleeding artery ID', 'Isolated bypass', 'Shock index audit',
]);

const SINGLE_STEP_NUMBERS = new Set([
  3, 4, 5, 8, 11, 14, 16, 20, 23, 28, 29, 30, 31, 32, 36, 43, 51, 52, 60, 61, 62, 67, 68, 69, 70, 71, 74, 75, 76, 77, 78, 79,
]);

export function classifyLoadClass(form) {
  if (ZERO_GRIND_TITLES.has(form.title)) return 'zero-grind';
  const hasStrings = form.values.some(col => col.some(v => typeof v === 'string'));
  if (hasStrings && !form.question.includes('×') && !form.question.includes('÷') && !form.question.includes('%')) {
    return 'zero-grind';
  }
  if (SINGLE_STEP_NUMBERS.has(form.number)) return 'single-step';
  return 'quant-rel';
}

export function preferredLoadForContext({ tierRank = null, nbackLevel = null } = {}) {
  if (nbackLevel !== null && nbackLevel !== undefined) {
    if (nbackLevel <= 1) return 'single-step';
    if (nbackLevel <= 3) return 'quant-rel';
    return 'zero-grind';
  }
  if (tierRank !== null && tierRank !== undefined) {
    if (tierRank <= 1) return 'single-step';
    if (tierRank <= 4) return 'quant-rel';
    return 'zero-grind';
  }
  return null;
}

const formsByNumber = new Map([...CLINICAL_CASES].map(([number, base]) => [
  number,
  [Object.freeze({ ...base, loadClass: classifyLoadClass(base) })],
]));
for (const item of [...transferCases, ...transfer01, ...transfer28, ...transfer54]) {
  const forms = formsByNumber.get(item.number);
  forms.push(Object.freeze({ ...item, formIndex: forms.length, loadClass: classifyLoadClass(item) }));
}

export function clinicalForms(number) {
  return formsByNumber.get(number);
}

export function clinicalForm(number, formIndex = 0) {
  return clinicalForms(number)[formIndex];
}

export function chooseClinicalForm(number, rng, formIndex, previousIndex, context = {}) {
  const forms = clinicalForms(number);
  if (formIndex !== undefined) return forms[formIndex];
  const eligible = forms.length > 1 ? forms.filter(form => form.formIndex !== previousIndex) : forms;
  const preferred = preferredLoadForContext(context);
  if (preferred && eligible.length > 1) {
    const matched = eligible.filter(form => form.loadClass === preferred);
    if (matched.length) return matched[Math.floor(rng() * matched.length)];
  }
  return eligible.length === 1 ? eligible[0] : eligible[Math.floor(rng() * eligible.length)];
}


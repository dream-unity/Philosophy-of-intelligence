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
    number: 13, title: 'Bleed review', domain: 'neuro-tox',
    question: 'Expansion marks instability here. Every unstable skull bleed gets reviewed. Who necessarily qualifies?',
    fields: ['First cm', 'Next cm', 'In skull?'],
    values: [[1, 2, 3], [1, 2, 3], ['yes', 'no']],
    score: (first, next, skull) => next > first && skull === 'yes',
    explain: (first, next, skull) => `The bleed changed from ${first} to ${next} cm. Expansion: ${next > first ? 'yes' : 'no'}. Inside the skull: ${skull}. Both premises are needed to infer review.`,
    term: 'A bleed inside the skull is intracranial. This review rule identifies an expanding intracranial bleed.',
  },
  {
    number: 24, title: 'Brain pressure', domain: 'neuro-tox', partner: 7,
    question: 'Brain driving pressure equals mean arterial pressure minus skull pressure. Whose rises despite rising skull pressure?',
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
    question: 'Scan delay costs everyone. Only changed surgery gains benefit. Whose expected benefit minus cost is highest?',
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

const formsByNumber = new Map([...CLINICAL_CASES].map(([number, base]) => [number, [base]]));
for (const item of [...transferCases, ...transfer01, ...transfer28, ...transfer54]) {
  const forms = formsByNumber.get(item.number);
  forms.push(Object.freeze({ ...item, formIndex: forms.length }));
}

export function clinicalForms(number) {
  return formsByNumber.get(number);
}

export function clinicalForm(number, formIndex = 0) {
  return clinicalForms(number)[formIndex];
}

export function chooseClinicalForm(number, rng, formIndex, previousIndex) {
  const forms = clinicalForms(number);
  if (formIndex !== undefined) return forms[formIndex];
  const eligible = forms.length > 1 ? forms.filter(form => form.formIndex !== previousIndex) : forms;
  return eligible.length === 1 ? eligible[0] : eligible[Math.floor(rng() * eligible.length)];
}

// Each transfer case keeps its primary reasoning type and changes the clinical
// model. The two forms share rotation and mastery credit.
import { CLINICAL_CASES } from './clinical-evidence.js';
import { transfer01 } from './clinical-transfer-01.js';
import { transfer28 } from './clinical-transfer-28.js';
import { transfer54 } from './clinical-transfer-54.js';

const transferCases = [
  {
    number: 4, title: 'Shock monitor check', domain: 'airway', partner: 9,
    question: 'Which low finger oximeter (O₂ probe) fits cold-hand error? Warming restores agreement with the ear.',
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
    number: 50, title: 'ATLS scan vs OR gate', domain: 'triage', partner: 14,
    term: 'FAST (Focused Assessment with Sonography for Trauma) checks for internal bleeding. Combining haemodynamic stability (0–2) with FAST grade (0–2) decides direct OR (≥3), CT scan (2), or watch (≤1).',
    question: 'FAST (bleed scan) + stability (0–2 each): sum ≥3→OR, 2→CT, ≤1→Watch. Whose trauma plan matches?',
    fields: ['Stability', 'FAST scan', 'Plan'],
    values: [['crash', 'border', 'stable'], ['pos', 'equiv', 'neg'], ['OR', 'CT', 'Watch']],
    score: (stab, fast, plan) => {
      const s = { crash: 2, border: 1, stable: 0 }[stab] + { pos: 2, equiv: 1, neg: 0 }[fast];
      const expected = s >= 3 ? 'OR' : s === 2 ? 'CT' : 'Watch';
      return plan === expected;
    },
    explain: (stab, fast, plan) => {
      const s = { crash: 2, border: 1, stable: 0 }[stab] + { pos: 2, equiv: 1, neg: 0 }[fast];
      const expected = s >= 3 ? 'OR' : s === 2 ? 'CT' : 'Watch';
      return `Stability (${stab}) + FAST (${fast}) totals ${s} points, directing ${expected} (charted ${plan}).`;
    },
  },
  {
    number: 56, title: 'Drain fluid', domain: 'shock', partner: 57,
    question: 'Nurse: less drug/L. Pharmacist: more leaves hourly. Whose effluent (drain fluid) flow reconciles both?',
    fields: ['Was/L', 'Now/L', 'Flow×'],
    values: [[3, 6, 9, 12], [2, 4, 7, 10], [1, 2, 3, 4]],
    score: (first, next, flow) => next < first && next * flow > first,
    explain: (first, next, flow) => `Concentration changed from ${first} to ${next} mg/L and flow became ${flow} times its earlier rate. At that earlier flow, compare ${first} with ${next} × ${flow} = ${next * flow} to see which hour lost more drug.`,
    term: 'Effluent is fluid leaving a surgical drain. Drug lost per hour depends on its concentration and the volume leaving each hour. Flow× is the new hourly volume divided by the old.',
  },
  {
    number: 63, title: 'DNR belief gap', domain: 'family-ethics', partner: 30,
    question: 'Team thought DNR (no-CPR order) held until told of revoke. Whose arrest occurred before they knew?',
    fields: ['Revoked m', 'Arrest m', 'Team told m'],
    values: [[1, 3, 5, 7], [2, 4, 6, 8], [2, 5, 7, 9]],
    score: (revoked, arrest, told) => revoked < arrest && arrest < told,
    explain: (revoked, arrest, told) => `DNR was revoked at minute ${revoked}, arrest happened at ${arrest}, and the team was informed at ${told}. A belief gap at arrest requires revoked < arrest < told.`,
    term: 'A DNR (Do-Not-Resuscitate) order can be revoked by a competent patient. Reconstructing when the revocation reached the team reveals what code status they believed held at arrest.',
  },
  {
    number: 75, title: 'Bleed log', domain: 'hemorrhage', partner: 8,
    question: '“Haemorrhage (bleed) preceded collapse.” Onset logs lag. Whose times refute this even at max lag?',
    fields: ['Collapse', 'Onset log', 'Max lag'],
    values: [[1, 2, 4, 7], [3, 4, 6, 9], [1, 2, 3, 5]],
    score: (collapse, logged, lag) => logged - lag >= collapse,
    explain: (collapse, logged, lag) => `The earliest possible bleed is minute ${logged} − ${lag} = ${logged - lag}. Collapse was at minute ${collapse}. To precede collapse, bleeding had to start strictly earlier.`,
    term: 'An onset log records when haemorrhage began. Its maximum delay bounds how early the bleed could have started.',
  },
];

// Classify each form's cognitive load profile so T1 Intern draws clean single-step
// relational calls, T2-T4 / 1-3-Back emphasize quantitative-relational binding, and
// T5-T6 / 4-6-Back prioritize zero-grind structural relational binding.
const ZERO_GRIND_TITLES = new Set([
  'Shock differential', 'Toxidrome abduction', 'Monro-Kellie skull budget',
  'Receptor blockade order', 'Autopsy timeline paradox', 'Autonomic polarity',
  'Spinal cord hemisection', 'Ventilator loop', 'Acid-base compensation',
  'Surrogate directive conflict', 'Hyperkalaemia vs haemolysis', 'Circular scan audit',
  'Masked bleeding shock', 'Blood culture audit', 'Hidden bleed', 'Fistula',
  'Torn artery', 'Blood ID', 'Crush injury numbness', 'Shunt valve audit',
  'Blood compatibility', 'Emergency surrogate', 'Duty vs confidentiality',
  'Craniectomy priorities', 'Apnea', 'Shock support tiers', 'Wound scan',
  'Brain bleed update', 'Timing collapse', 'Oxygen leak', 'Shock flow trials',
  'Tamponade vs bleed cutoff', 'Airflow stops 3min apart', 'Dating a bleed',
  'Revising the blood count', 'Revising a bleed alert', 'Bladder obstruction',
  'Bleeding artery ID', 'Isolated bypass', 'Shock index audit',
  'Aortic bleed control', 'Bronchial stent recoil', 'Baroreceptor reflex anomaly',
  'Vascular resistance law', 'Embolus odds gate', 'ARDS oxygenation ratio',
  'VTE clot vs bleed gate', 'ATLS scan vs OR gate', 'Difficult airway flowchart',
  'DNR belief gap', 'Status epilepticus', 'Permissive hypotension',
  'Dialysis after poisoning', 'Dilution conservation', 'Airway reread',
  'Fixed-flow airway trial', 'Ventilation mask leak', 'Shock monitor check',
  'Shock reversal', 'Uncertain arrest timing', 'Respiratory acidosis',
  'After arrest', 'Paralysis onset', 'Graft circulation', 'Bleed control',
  'Shock alarm', 'Infusion stop review', 'Occult blood loss', 'Fever after transfusion',
  'Ventilator pressure', 'Infusion overload', 'Clamped artery', 'Timing new weakness',
  'Audit a bleed call', 'Apnea onset: 0s', 'Drug near miss', 'Brain bleed growth',
  'Two wounds', 'Rhythm audit', 'Analgesia trade-off', 'Chest drain fit',
  'Prone lung recruitment', 'Rechecking brain signs', 'Local oxygen failure',
  'Bleed log', 'Brain bleed maps', 'Bypass blood flow', 'Two bleeding sites',
  'Bypass circuit collapse', 'Embolus likelihood shift', 'IV line flush cascade',
  'Graft and bypass', 'Platelet audit', 'Shock reassessment', 'Mask resealing',
  'Last O-negative unit', 'Chest drain trend', 'Head trauma', 'Plasma reserve',
  'Cooling feedback reversal', 'Two oxygen readings', 'Scarce blood', 'Multi-organ collapse',
]);

const SINGLE_STEP_TITLES = new Set([
  'Transfusion fever', 'Ventilation mask leak', 'Shock monitor check', 'Shock reversal',
  'Uncertain arrest timing', 'Blood culture audit', 'Bleeding artery ID', 'Fixed-flow airway trial',
  'Blood infusion', 'After arrest', 'Shock support tiers', 'Blood around heart',
  'Paralysis onset', 'Graft circulation', 'Spinal cord hemisection', 'Bleed control',
  'Shock alarm', 'Infusion stop review', 'Hidden bleed', 'Fever after transfusion',
  'Ventilator pressure', 'Infusion overload', 'Surrogate directive conflict',
  'Brain bleed update', 'Clamped artery', 'Burn urine output', 'Timing new weakness',
  'Postsurgical pain', 'Audit a bleed call', 'Circular scan audit', 'Apnea onset: 0s',
  'Masked bleeding shock', 'Revising a bleed alert', 'Drug near miss', 'Bladder obstruction',
  'Shunt valve audit', 'Blood ID', 'Isolated bypass', 'Wound scan', 'Collapse timeline',
  'Apnea', 'Brain bleed maps', 'Bypass blood flow', 'Tamponade vs bleed cutoff',
  'Timing collapse', 'Brain bleed growth', 'Rhythm audit', 'Emergency surrogate',
  'Analgesia trade-off', 'Duty vs confidentiality', 'Chest drain fit',
  'Prone lung recruitment', 'Craniectomy priorities', 'Dating a bleed', 'Shock index audit',
  'Revising the blood count', 'DNR belief gap', 'Bleed log', 'Shock differential',
  'Toxidrome abduction', 'Autonomic polarity', 'Vascular resistance law',
  'VTE clot vs bleed gate', 'ATLS scan vs OR gate', 'Difficult airway flowchart',
  'Monro-Kellie skull budget', 'Aortic bleed control', 'Bronchial stent recoil',
  'Bypass circuit collapse', 'Embolus likelihood shift', 'IV line flush cascade',
  'Graft and bypass', 'Platelet audit', 'Shock reassessment', 'Mask resealing',
  'Last O-negative unit', 'Chest drain trend', 'Head trauma', 'Plasma reserve',
  'Cooling feedback reversal', 'Two oxygen readings', 'Scarce blood', 'Multi-organ collapse',
]);

export function classifyLoadClass(form) {
  if (SINGLE_STEP_TITLES.has(form.title)) return 'single-step';
  if (ZERO_GRIND_TITLES.has(form.title)) return 'zero-grind';
  const hasStrings = form.values.some(col => col.some(v => typeof v === 'string'));
  if (hasStrings && !form.question.includes('×') && !form.question.includes('÷') && !form.question.includes('%')) {
    return 'zero-grind';
  }
  return 'quant-rel';
}

export function isZeroGrindForm(form) {
  return form.loadClass === 'zero-grind' || ZERO_GRIND_TITLES.has(form.title);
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
  const preferred = preferredLoadForContext(context);
  const tierRank = context.tierRank ?? null;
  const nbackLevel = context.nbackLevel ?? null;

  // Strict tier/N-Back load gating:
  // - T1 Intern & 1-Back: strongly prefer single-step, then zero-grind; avoid quant-rel whenever an easier form exists.
  // - T5-T6 & 4-6-Back: strongly prefer zero-grind (or single-step structural), avoiding heavy quant-rel whenever possible.
  // - T2-T4 & 2-3-Back: alternate forms while preferring quant-rel / structural invariants.
  const rankForContext = (form) => {
    if (preferred === 'single-step') {
      return form.loadClass === 'single-step' ? 3 : isZeroGrindForm(form) ? 2 : 0;
    }
    if (preferred === 'zero-grind') {
      return isZeroGrindForm(form) ? 3 : form.loadClass === 'single-step' ? 2 : 0;
    }
    if (preferred === 'quant-rel') {
      if (tierRank === 2 || nbackLevel === 2) {
        return form.loadClass === 'quant-rel' ? 2 : 1;
      }
      return form.loadClass === 'quant-rel' ? 3 : isZeroGrindForm(form) ? 2 : 1;
    }
    return 1;
  };

  const bestRank = Math.max(...forms.map(rankForContext));
  const top = forms.filter(f => rankForContext(f) === bestRank);
  const freshTop = top.length > 1 ? top.filter(f => f.formIndex !== previousIndex) : top;
  if (freshTop.length) return freshTop[Math.floor(rng() * freshTop.length)];
  const eligible = forms.length > 1 ? forms.filter(form => form.formIndex !== previousIndex) : forms;
  return eligible.length === 1 ? eligible[0] : eligible[Math.floor(rng() * eligible.length)];
}


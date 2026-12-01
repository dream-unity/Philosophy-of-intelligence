// High-acuity clinical terminology & complete 80-reasoning-type profiles for
// Climb the Ladder (Ontological Worlds N-back).
// Zero prior knowledge required: every medical term carries an exact polarity
// (+1 truthful/compensated physiology vs -1 false-reporting/critical pathology)
// and a crisp 2-3 word plain-English gloss displayed on the fly.

import { REASONING_TYPE_LIST } from './reasoning-types.js';

export const CLINICAL_POLE_TERMS = Object.freeze({
  pos: [
    { key: 'Perfused', text: 'Perfused', phrase: 'is Perfused', gloss: 'blood flow intact' },
    { key: 'Normoxic', text: 'Normoxic', phrase: 'is Normoxic', gloss: 'normal oxygen' },
    { key: 'Patent', text: 'Patent', phrase: 'is Patent', gloss: 'airway open' },
    { key: 'Euvolemic', text: 'Euvolemic', phrase: 'is Euvolemic', gloss: 'normal fluid volume' },
    { key: 'Sinus', text: 'Sinus', phrase: 'is Sinus', gloss: 'normal heart rhythm' },
    { key: 'Isotonic', text: 'Isotonic', phrase: 'is Isotonic', gloss: 'balanced pH/salts' },
    { key: 'Coherent', text: 'Coherent', phrase: 'is Coherent', gloss: 'intact brain perfusion' },
    { key: 'Hemostatic', text: 'Hemostatic', phrase: 'is Hemostatic', gloss: 'normal blood clotting' },
  ],
  neg: [
    { key: 'Hypoxic', text: 'Hypoxic', phrase: 'is Hypoxic', gloss: 'critically low O₂' },
    { key: 'Acidotic', text: 'Acidotic', phrase: 'is Acidotic', gloss: 'toxic blood acid' },
    { key: 'Ischemic', text: 'Ischemic', phrase: 'is Ischemic', gloss: 'blocked blood flow' },
    { key: 'Tamponade', text: 'Tamponade', phrase: 'in Tamponade', gloss: 'compressed heart sac' },
    { key: 'Vasoplegic', text: 'Vasoplegic', phrase: 'is Vasoplegic', gloss: 'vessel tone collapse' },
    { key: 'Coagulopathic', text: 'Coagulopathic', phrase: 'is Coagulopathic', gloss: 'clotting failure' },
    { key: 'Herniating', text: 'Herniating', phrase: 'is Herniating', gloss: 'brain pressure shift' },
    { key: 'Apneic', text: 'Apneic', phrase: 'is Apneic', gloss: 'stopped breathing' },
    { key: 'Bradycardic', text: 'Bradycardic', phrase: 'is Bradycardic', gloss: 'dangerously slow pulse' },
    { key: 'Septic', text: 'Septic', phrase: 'is Septic', gloss: 'infection shock' },
  ],
});

export const TERM_BY_KEY = Object.freeze(
  Object.fromEntries([
    ...CLINICAL_POLE_TERMS.pos.map((t) => [t.key, { ...t, polarity: 1 }]),
    ...CLINICAL_POLE_TERMS.neg.map((t) => [t.key, { ...t, polarity: -1 }]),
  ])
);

// Curated high-acuity clinical lexicon pairs (compact lengths so K=3 stays <= 129 chars).
export const CLINICAL_LEXICONS = Object.freeze([
  { id: 'respiratory', label: 'Airway & Hypoxia', pos1: 'Normoxic', pos2: 'Patent', neg1: 'Hypoxic', neg2: 'Apneic' },
  { id: 'perfusion', label: 'Perfusion & Shock', pos1: 'Perfused', pos2: 'Euvolemic', neg1: 'Ischemic', neg2: 'Septic' },
  { id: 'cardiac', label: 'Cardiac Arrest', pos1: 'Sinus', pos2: 'Perfused', neg1: 'Tamponade', neg2: 'Bradycardic' },
  { id: 'metabolic', label: 'Acid-Base & Tox', pos1: 'Isotonic', pos2: 'Normoxic', neg1: 'Acidotic', neg2: 'Septic' },
  { id: 'neuro', label: 'Neurotrauma', pos1: 'Coherent', pos2: 'Perfused', neg1: 'Herniating', neg2: 'Hypoxic' },
  { id: 'hemorrhage', label: 'Coagulopathy', pos1: 'Hemostatic', pos2: 'Euvolemic', neg1: 'Coagulopathic', neg2: 'Ischemic' },
  { id: 'vasoplegia', label: 'Refractory Shock', pos1: 'Perfused', pos2: 'Sinus', neg1: 'Vasoplegic', neg2: 'Acidotic' },
  { id: 'airway-neuro', label: 'Brainstem & Airway', pos1: 'Patent', pos2: 'Coherent', neg1: 'Apneic', neg2: 'Herniating' },
]);

// Family-level relational operator defaults for each of the 8 cognitive families
const FAMILY_OPERATOR_DEFAULTS = Object.freeze({
  diagnostic: ['causal-bicond3', 'conditional2', 'conditional3', 'exception3', 'lab-cond'],
  logical: ['conditional2', 'disjunction2', 'conditional3', 'nested3', 'smullyan'],
  relational: ['analogy', 'analogy4', 'nested3', 'coupling4', 'lab-rel'],
  quantitative: ['majority3', 'causal-bicond3', 'epistemic-parity', 'disjunction2', 'analogy4'],
  strategic: ['coupling4', 'conditional3', 'exception3', 'epistemic-nonlinear', 'conditional2'],
  creative: ['analogy4', 'majority3', 'exception3', 'causal-bicond3', 'analogy'],
  'social-ethical': ['epistemic-nonlinear', 'epistemic-parity', 'nested3', 'exception3', 'smullyan'],
  metacognitive: ['epistemic-nonlinear', 'exception3', 'causal-bicond3', 'coupling4', 'majority3'],
});

// Fine-grained overrides for landmark HAM-Nat / TMS / EMS reasoning types across all 80
const TYPE_OPERATOR_OVERRIDES = Object.freeze({
  'differential-diagnosis': { families: ['causal-bicond3', 'disjunction2', 'exception3'], preferClash: false },
  'abductive-reasoning': { families: ['causal-bicond3', 'conditional3', 'lab-cond'], preferClash: false },
  'eliminative-reasoning': { families: ['disjunction2', 'conditional2', 'exception3'], preferClash: false },
  'hypothetico-deductive': { families: ['conditional3', 'lab-cond', 'causal-bicond3'], preferClash: false },
  'causal-reasoning': { families: ['conditional2', 'causal-bicond3', 'conditional3'], preferClash: false },
  'contradiction-based': { families: ['nested3', 'epistemic-nonlinear', 'conditional3'], preferClash: true },
  'antinomic-reasoning': { families: ['nested3', 'lab-rel', 'causal-bicond3'], preferClash: true },
  'falsification-based': { families: ['exception3', 'conditional2', 'epistemic-nonlinear'], preferClash: true },
  'analogical-reasoning': { families: ['analogy', 'analogy4', 'lab-rel'], preferClash: false },
  'analogical-abstraction': { families: ['analogy4', 'analogy', 'coupling4'], preferClash: false },
  'higher-order-relational': { families: ['analogy4', 'coupling4', 'nested3'], preferClash: false },
  'disjunctive-reasoning': { families: ['disjunction2', 'causal-bicond3', 'epistemic-nonlinear'], preferClash: false },
  'conditional-reasoning': { families: ['conditional2', 'conditional3', 'lab-cond'], preferClash: false },
  'counterfactual-reasoning': { families: ['exception3', 'conditional3', 'epistemic-nonlinear'], preferClash: false },
  'non-monotonic-reasoning': { families: ['exception3', 'conditional3', 'causal-bicond3'], preferClash: false },
  'probabilistic-reasoning': { families: ['majority3', 'causal-bicond3', 'disjunction2'], preferClash: false },
  'statistical-reasoning': { families: ['majority3', 'epistemic-parity', 'analogy4'], preferClash: false },
  'proportional-reasoning': { families: ['analogy4', 'analogy', 'majority3'], preferClash: false },
  'mathematical-reasoning': { families: ['epistemic-parity', 'majority3', 'causal-bicond3'], preferClash: false },
  'systems-reasoning': { families: ['coupling4', 'causal-bicond3', 'nested3'], preferClash: false },
  'second-order-reasoning': { families: ['epistemic-nonlinear', 'coupling4', 'nested3'], preferClash: false },
  'mentalistic-reasoning': { families: ['epistemic-nonlinear', 'epistemic-parity', 'nested3'], preferClash: false },
  'epistemic-reasoning': { families: ['epistemic-nonlinear', 'epistemic-parity', 'smullyan'], preferClash: false },
  'dialectical-reasoning': { families: ['exception3', 'coupling4', 'nested3'], preferClash: true },
  'integrative-reasoning': { families: ['epistemic-nonlinear', 'analogy4', 'majority3', 'coupling4', 'exception3'], preferClash: false },
});

export const LADDER_80_PROFILES = Object.freeze(
  Object.fromEntries(
    REASONING_TYPE_LIST.map((r, idx) => {
      const override = TYPE_OPERATOR_OVERRIDES[r.id];
      const families = override ? override.families : FAMILY_OPERATOR_DEFAULTS[r.familyId];
      const lexicon = CLINICAL_LEXICONS[idx % CLINICAL_LEXICONS.length];
      return [
        r.id,
        Object.freeze({
          type: r,
          families: Object.freeze(families.slice()),
          preferClash: Boolean(override && override.preferClash),
          lexicon,
        }),
      ];
    })
  )
);

export const ALL_LADDER_TYPE_IDS = Object.freeze(REASONING_TYPE_LIST.map((r) => r.id));

// Extract the exact medical terms used in an array of statement texts, partitioned by polarity.
export function extractClinicalGlossary(statements) {
  const joined = statements.map((s) => (typeof s === 'string' ? s : s.text)).join(' ');
  const pos = [];
  const neg = [];
  for (const t of CLINICAL_POLE_TERMS.pos) {
    if (new RegExp(`\\b${t.key}\\b`).test(joined)) pos.push(t);
  }
  for (const t of CLINICAL_POLE_TERMS.neg) {
    if (new RegExp(`\\b${t.key}\\b`).test(joined)) neg.push(t);
  }
  return { pos, neg };
}

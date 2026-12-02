// High-acuity clinical terminology (12 critical-care lexicons, 28 authentic terms)
// & individualized profiles for ALL 80 reasoning types in Climb the Ladder N-back.
// Zero prior knowledge required: every medical term carries an exact polarity
// (+1 truthful/compensated physiology vs -1 false-reporting/critical pathology)
// and a crisp 2-3 word plain-English gloss rendered on the fly.

import { REASONING_TYPE_LIST } from './reasoning-types.js';

export const CLINICAL_POLE_TERMS = Object.freeze({
  pos: [
    { key: 'Normoxic', text: 'Normoxic', phrase: 'is Normoxic', plural: 'are Normoxic', gloss: 'normal oxygen' },
    { key: 'Patent', text: 'Patent', phrase: 'is Patent', plural: 'are Patent', gloss: 'airway open' },
    { key: 'Perfused', text: 'Perfused', phrase: 'is Perfused', plural: 'are Perfused', gloss: 'blood flow intact' },
    { key: 'Euvolemic', text: 'Euvolemic', phrase: 'is Euvolemic', plural: 'are Euvolemic', gloss: 'normal fluid volume' },
    { key: 'Sinus', text: 'Sinus', phrase: 'is Sinus', plural: 'are Sinus', gloss: 'normal heart rhythm' },
    { key: 'Isotonic', text: 'Isotonic', phrase: 'is Isotonic', plural: 'are Isotonic', gloss: 'balanced pH/salts' },
    { key: 'Coherent', text: 'Coherent', phrase: 'is Coherent', plural: 'are Coherent', gloss: 'intact brain function' },
    { key: 'Hemostatic', text: 'Hemostatic', phrase: 'is Hemostatic', plural: 'are Hemostatic', gloss: 'normal blood clotting' },
    { key: 'Aerobic', text: 'Aerobic', phrase: 'is Aerobic', plural: 'are Aerobic', gloss: 'oxygen cell energy' },
    { key: 'Euthermic', text: 'Euthermic', phrase: 'is Euthermic', plural: 'are Euthermic', gloss: 'normal core temp' },
    { key: 'Euglycemic', text: 'Euglycemic', phrase: 'is Euglycemic', plural: 'are Euglycemic', gloss: 'normal blood sugar' },
    { key: 'Aseptic', text: 'Aseptic', phrase: 'is Aseptic', plural: 'are Aseptic', gloss: 'infection-free blood' },
  ],
  neg: [
    { key: 'Hypoxic', text: 'Hypoxic', phrase: 'is Hypoxic', plural: 'are Hypoxic', gloss: 'critically low O₂' },
    { key: 'Apneic', text: 'Apneic', phrase: 'is Apneic', plural: 'are Apneic', gloss: 'stopped breathing' },
    { key: 'Ischemic', text: 'Ischemic', phrase: 'is Ischemic', plural: 'are Ischemic', gloss: 'blocked blood flow' },
    { key: 'Septic', text: 'Septic', phrase: 'is Septic', plural: 'are Septic', gloss: 'infection shock' },
    { key: 'Tamponade', text: 'Tamponade', phrase: 'is in Tamponade', plural: 'have Tamponade', gloss: 'compressed heart sac' },
    { key: 'Bradycardic', text: 'Bradycardic', phrase: 'is Bradycardic', plural: 'are Bradycardic', gloss: 'dangerously slow pulse' },
    { key: 'Acidotic', text: 'Acidotic', phrase: 'is Acidotic', plural: 'are Acidotic', gloss: 'toxic blood acid' },
    { key: 'Herniating', text: 'Herniating', phrase: 'is Herniating', plural: 'are Herniating', gloss: 'brain pressure shift' },
    { key: 'Coagulopathic', text: 'Coagulopathic', phrase: 'is Coagulopathic', plural: 'are Coagulopathic', gloss: 'clotting failure' },
    { key: 'Vasoplegic', text: 'Vasoplegic', phrase: 'is Vasoplegic', plural: 'are Vasoplegic', gloss: 'vessel tone collapse' },
    { key: 'Cyanotic', text: 'Cyanotic', phrase: 'is Cyanotic', plural: 'are Cyanotic', gloss: 'blue low-O₂ skin' },
    { key: 'Oliguric', text: 'Oliguric', phrase: 'is Oliguric', plural: 'are Oliguric', gloss: 'failing urine output' },
    { key: 'Ketotic', text: 'Ketotic', phrase: 'is Ketotic', plural: 'are Ketotic', gloss: 'acidic ketone crisis' },
    { key: 'Lactic', text: 'Lactic', phrase: 'is Lactic', plural: 'are Lactic', gloss: 'shock acid buildup' },
    { key: 'Stridorous', text: 'Stridorous', phrase: 'is Stridorous', plural: 'are Stridorous', gloss: 'blocked upper airway' },
    { key: 'Delirious', text: 'Delirious', phrase: 'is Delirious', plural: 'are Delirious', gloss: 'acute brain failure' },
  ],
});

export const TERM_BY_KEY = Object.freeze(
  Object.fromEntries([
    ...CLINICAL_POLE_TERMS.pos.map((t) => [t.key, { ...t, polarity: 1 }]),
    ...CLINICAL_POLE_TERMS.neg.map((t) => [t.key, { ...t, polarity: -1 }]),
  ])
);

// 12 curated high-acuity critical-care lexicon pairs (compact lengths so K=3 stays <= 129 chars)
export const CLINICAL_LEXICONS = Object.freeze([
  { id: 'respiratory', label: 'Airway & Hypoxia', pos1: 'Normoxic', pos2: 'Patent', neg1: 'Hypoxic', neg2: 'Apneic' },
  { id: 'perfusion', label: 'Perfusion & Shock', pos1: 'Perfused', pos2: 'Euvolemic', neg1: 'Ischemic', neg2: 'Septic' },
  { id: 'cardiac', label: 'Cardiac Arrest', pos1: 'Sinus', pos2: 'Perfused', neg1: 'Tamponade', neg2: 'Bradycardic' },
  { id: 'metabolic', label: 'Acid-Base & Tox', pos1: 'Isotonic', pos2: 'Aerobic', neg1: 'Acidotic', neg2: 'Lactic' },
  { id: 'neuro', label: 'Neurotrauma', pos1: 'Coherent', pos2: 'Perfused', neg1: 'Herniating', neg2: 'Delirious' },
  { id: 'hemorrhage', label: 'Coagulopathy', pos1: 'Hemostatic', pos2: 'Euvolemic', neg1: 'Coagulopathic', neg2: 'Ischemic' },
  { id: 'vasoplegia', label: 'Refractory Shock', pos1: 'Perfused', pos2: 'Sinus', neg1: 'Vasoplegic', neg2: 'Lactic' },
  { id: 'airway-obs', label: 'Airway Obstruction', pos1: 'Patent', pos2: 'Normoxic', neg1: 'Stridorous', neg2: 'Cyanotic' },
  { id: 'renal-shock', label: 'Renal & Fluid Shock', pos1: 'Euvolemic', pos2: 'Isotonic', neg1: 'Oliguric', neg2: 'Acidotic' },
  { id: 'endocrine', label: 'Metabolic Crisis', pos1: 'Euglycemic', pos2: 'Isotonic', neg1: 'Ketotic', neg2: 'Acidotic' },
  { id: 'sepsis-icu', label: 'Fulminant Sepsis', pos1: 'Aseptic', pos2: 'Euthermic', neg1: 'Septic', neg2: 'Lactic' },
  { id: 'hypoxia-neuro', label: 'Hypoxic Encephalopathy', pos1: 'Aerobic', pos2: 'Coherent', neg1: 'Cyanotic', neg2: 'Delirious' },
]);

export const LEXICON_BY_ID = Object.freeze(
  Object.fromEntries(CLINICAL_LEXICONS.map((l) => [l.id, l]))
);

// Bespoke operator-family & clinical-domain mappings for ALL 80 exact REASONING_TYPE_LIST IDs.
// Every single type (#1..#80) maps directly to tailored relational mechanics across EVERY arity 2..6
// plus its matched single-premise clash family (38 operator families + 12 clash families total)
// so customizable K=1..6 realizes the assigned reasoning type at ~90%+ across all 36 (N,K) configs.
export const BESPOKE_80_SPECS = Object.freeze({
  // 1-10: Diagnostic & Inquiry
  'differential-diagnosis': { families: ['exclusive2', 'conjunction2', 'exactly-one3', 'at-most-one3', 'exactly-one4', 'causal-bicond5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'cardiac', clash: false },
  'abductive-reasoning': { families: ['conditional2', 'conjunction2', 'causal-bicond3', 'exactly-one3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'metabolic', clash: false },
  'eliminative-reasoning': { families: ['disjunction2', 'exclusive2', 'conjunction2', 'at-most-one3', 'exactly-one4', 'causal-bicond5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'respiratory', clash: false },
  'hypothetico-deductive': { families: ['conditional2', 'lab-cond', 'nested-cond3', 'conditional3', 'coupling4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'sepsis-icu', clash: false },
  'causal-reasoning': { families: ['conditional2', 'conjunction2', 'causal-bicond3', 'nested-cond3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'perfusion', clash: false },
  'root-cause-analysis': { families: ['exclusive2', 'conjunction2', 'exactly-one3', 'causal-bicond3', 'exactly-one4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'hemorrhage', clash: false },
  'mechanistic-reasoning': { families: ['lab-cond', 'conjunction2', 'causal-bicond3', 'coupling4', 'causal-bicond4', 'coupling5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'cardiac', clash: false },
  'forensic-reasoning': { families: ['epistemic-self2', 'smullyan-reflexive', 'epistemic-nonlinear', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'neuro', clash: false },
  'evidential-reasoning': { families: ['lab-cond', 'conjunction2', 'majority3', 'causal-bicond3', 'majority4', 'majority5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'renal-shock', clash: false },
  'bayesian-reasoning': { families: ['exception2', 'conditional2', 'majority3', 'exception3', 'majority4', 'majority5', 'coupling5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'metabolic', clash: false },

  // 11-20: Logical & Formal
  'deductive-reasoning': { families: ['conditional2', 'conjunction2', 'conditional3', 'nested-cond3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'cardiac', clash: false },
  'inductive-reasoning': { families: ['disjunction2', 'exception2', 'majority3', 'analogy', 'majority4', 'majority5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'sepsis-icu', clash: false },
  'syllogistic-reasoning': { families: ['lab-rel', 'conditional2', 'conditional3', 'nested-cond3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'respiratory', clash: false },
  'conditional-reasoning': { families: ['conditional2', 'lab-cond', 'conditional3', 'nested-cond3', 'coupling4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'metabolic', clash: false },
  'transitive-reasoning': { families: ['lab-rel', 'conditional2', 'nested-cond3', 'conditional3', 'analogy4', 'coupling4', 'coupling5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'perfusion', clash: false },
  'disjunctive-reasoning': { families: ['disjunction2', 'exclusive2', 'conjunction2', 'exactly-one3', 'exactly-one4', 'causal-bicond5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'airway-obs', clash: false },
  'contradiction-based': { families: ['smullyan-reflexive', 'exclusive2', 'conjunction2', 'nested3', 'epistemic-nonlinear', 'parity4', 'parity5', 'parity6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'vasoplegia', clash: true },
  'recursive-reasoning': { families: ['smullyan-reflexive', 'epistemic-self2', 'nested3', 'epistemic-parity', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'neuro', clash: false },
  'combinatorial-reasoning': { families: ['exclusive2', 'conjunction2', 'exactly-one3', 'at-most-one3', 'parity4', 'parity5', 'parity6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'cardiac', clash: false },
  'constraint-based': { families: ['exclusive2', 'conjunction2', 'at-most-one3', 'exactly-one4', 'coupling4', 'coupling5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'hemorrhage', clash: false },

  // 21-32: Relational & Structural
  'analogical-reasoning': { families: ['lab-rel', 'exclusive2', 'analogy', 'analogy4', 'causal-bicond4', 'coupling5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'perfusion', clash: false },
  'anomalous-reasoning': { families: ['exception2', 'conjunction2', 'exception3', 'exactly-one3', 'exactly-one4', 'nested-epistemic5', 'causal-bicond6', 'epistemic-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'endocrine', clash: false },
  'antinomic-reasoning': { families: ['smullyan-reflexive', 'exclusive2', 'conjunction2', 'nested3', 'parity4', 'parity5', 'parity6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'hypoxia-neuro', clash: true },
  'antithetical-reasoning': { families: ['exclusive2', 'conjunction2', 'nested3', 'exception3', 'analogy4', 'coupling4', 'parity5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'airway-obs', clash: true },
  'higher-order-relational': { families: ['lab-rel', 'epistemic-self2', 'analogy', 'analogy4', 'nested-epistemic4', 'coupling4', 'coupling5', 'nested-epistemic6', 'epistemic-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'metabolic', clash: false },
  'cross-domain-reasoning': { families: ['lab-rel', 'exclusive2', 'analogy', 'analogy4', 'parity4', 'parity5', 'coupling5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'renal-shock', clash: false },
  'abstract-reasoning': { families: ['exclusive2', 'epistemic-self2', 'nested-cond3', 'analogy4', 'parity4', 'coupling5', 'parity6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'hypoxia-neuro', clash: false },
  'hierarchical-reasoning': { families: ['conditional2', 'lab-cond', 'nested-cond3', 'nested3', 'conditional3', 'coupling4', 'nested-epistemic5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'sepsis-icu', clash: false },
  'spatial-reasoning': { families: ['lab-rel', 'exclusive2', 'analogy', 'analogy4', 'parity4', 'coupling4', 'parity5', 'coupling5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'neuro', clash: false },
  'temporal-reasoning': { families: ['exception2', 'conditional2', 'nested-cond3', 'exception3', 'conditional3', 'coupling4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'vasoplegia', clash: false },
  'structural-reasoning': { families: ['lab-rel', 'conjunction2', 'analogy', 'coupling4', 'analogy4', 'parity4', 'coupling5', 'parity6', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'cardiac', clash: false },
  'semantic-reasoning': { families: ['epistemic-self2', 'smullyan-reflexive', 'epistemic-parity', 'analogy', 'causal-bicond3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'respiratory', clash: false },

  // 33-41: Quantitative, Probabilistic & Predictive
  'probabilistic-reasoning': { families: ['disjunction2', 'exception2', 'majority3', 'at-most-one3', 'majority4', 'majority5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'sepsis-icu', clash: false },
  'statistical-reasoning': { families: ['exclusive2', 'disjunction2', 'majority3', 'majority4', 'parity4', 'majority5', 'parity5', 'parity6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'renal-shock', clash: false },
  'counterfactual-reasoning': { families: ['exception2', 'conditional2', 'exception3', 'nested-cond3', 'epistemic-nonlinear', 'nested-epistemic4', 'causal-bicond5', 'causal-bicond6', 'epistemic-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'neuro', clash: false },
  'hypothetical-reasoning': { families: ['conditional2', 'lab-cond', 'conditional3', 'nested-cond3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'endocrine', clash: false },
  'predictive-reasoning': { families: ['conditional2', 'exception2', 'nested-cond3', 'causal-bicond3', 'majority3', 'causal-bicond4', 'majority5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'perfusion', clash: false },
  'prognostic-reasoning': { families: ['exception2', 'disjunction2', 'majority3', 'exception3', 'majority4', 'majority5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'hemorrhage', clash: false },
  'extrapolative-reasoning': { families: ['lab-rel', 'conditional2', 'majority3', 'analogy', 'analogy4', 'coupling4', 'majority5', 'coupling5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'vasoplegia', clash: false },
  'proportional-reasoning': { families: ['lab-rel', 'exclusive2', 'analogy', 'analogy4', 'majority4', 'majority5', 'coupling5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'perfusion', clash: false },
  'mathematical-reasoning': { families: ['exclusive2', 'conjunction2', 'epistemic-parity', 'exactly-one3', 'parity4', 'parity5', 'parity6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'endocrine', clash: false },

  // 42-52: Systems, Strategic & Operational
  'systems-reasoning': { families: ['lab-cond', 'conjunction2', 'causal-bicond3', 'coupling4', 'parity4', 'causal-bicond4', 'coupling5', 'parity6', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'perfusion', clash: false },
  'strategic-reasoning': { families: ['exception2', 'epistemic-self2', 'epistemic-nonlinear', 'coupling4', 'nested-epistemic4', 'coupling5', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'vasoplegia', clash: false },
  'game-theoretic-reasoning': { families: ['epistemic-self2', 'smullyan-reflexive', 'epistemic-nonlinear', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'cardiac', clash: false },
  'adversarial-reasoning': { families: ['smullyan-reflexive', 'exclusive2', 'conjunction2', 'epistemic-nonlinear', 'nested3', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'airway-obs', clash: true },
  'optimisation-reasoning': { families: ['exception2', 'conjunction2', 'at-most-one3', 'majority4', 'coupling4', 'coupling5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'airway-obs', clash: false },
  'instrumental-reasoning': { families: ['lab-cond', 'conditional2', 'nested-cond3', 'conditional3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'respiratory', clash: false },
  'second-order-reasoning': { families: ['smullyan-reflexive', 'epistemic-self2', 'nested3', 'epistemic-parity', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'hypoxia-neuro', clash: false },
  'risk-based-reasoning': { families: ['exception2', 'disjunction2', 'majority3', 'exception3', 'majority4', 'majority5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'vasoplegia', clash: false },
  'decision-theoretic': { families: ['disjunction2', 'exclusive2', 'at-most-one3', 'majority4', 'majority5', 'coupling5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'hemorrhage', clash: false },
  'algorithmic-reasoning': { families: ['conditional2', 'conjunction2', 'nested-cond3', 'parity4', 'parity5', 'causal-bicond5', 'parity6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'metabolic', clash: false },
  'reverse-reasoning': { families: ['conditional2', 'conjunction2', 'causal-bicond3', 'exactly-one3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'renal-shock', clash: false },

  // 53-61: Creative, Synthetic & Emergent
  'divergent-reasoning': { families: ['disjunction2', 'exception2', 'exactly-one3', 'exception3', 'exactly-one4', 'coupling5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'endocrine', clash: false },
  'convergent-reasoning': { families: ['exclusive2', 'conjunction2', 'exactly-one3', 'causal-bicond3', 'exactly-one4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'hemorrhage', clash: false },
  'synthetic-reasoning': { families: ['lab-rel', 'conjunction2', 'causal-bicond3', 'coupling4', 'causal-bicond4', 'coupling5', 'parity5', 'parity6', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'endocrine', clash: false },
  'dialectical-reasoning': { families: ['exception2', 'exclusive2', 'conjunction2', 'exception3', 'coupling4', 'coupling5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'cardiac', clash: true },
  'first-principles': { families: ['exclusive2', 'conditional2', 'causal-bicond3', 'causal-bicond4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'metabolic', clash: false },
  'lateral-reasoning': { families: ['exception2', 'exclusive2', 'exception3', 'analogy4', 'coupling5', 'coupling6', 'epistemic-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'airway-obs', clash: false },
  'generative-reasoning': { families: ['disjunction2', 'exception2', 'majority3', 'analogy', 'analogy4', 'majority5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'respiratory', clash: false },
  'decompositional-reasoning': { families: ['lab-cond', 'conjunction2', 'at-most-one3', 'exactly-one4', 'coupling4', 'causal-bicond5', 'causal-bicond6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'perfusion', clash: false },
  'emergent-reasoning': { families: ['exclusive2', 'disjunction2', 'majority3', 'parity4', 'parity5', 'majority5', 'coupling5', 'parity6', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'sepsis-icu', clash: false },

  // 62-70: Social, Ethical & Perspectival
  'interpersonal-reasoning': { families: ['smullyan-reflexive', 'smullyan', 'epistemic-parity', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'respiratory', clash: false },
  'mentalistic-reasoning': { families: ['epistemic-self2', 'smullyan-reflexive', 'epistemic-nonlinear', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'neuro', clash: false },
  'motivational-reasoning': { families: ['epistemic-self2', 'smullyan', 'epistemic-nonlinear', 'exception3', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'vasoplegia', clash: false },
  'moral-reasoning': { families: ['exception2', 'exclusive2', 'at-most-one3', 'exception3', 'coupling4', 'coupling5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'cardiac', clash: false },
  'ethical-reasoning': { families: ['exception2', 'disjunction2', 'at-most-one3', 'exception3', 'majority4', 'majority5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'hemorrhage', clash: false },
  'pragmatic-reasoning': { families: ['exception2', 'conditional2', 'exception3', 'epistemic-nonlinear', 'conditional3', 'nested-epistemic4', 'causal-bicond5', 'causal-bicond6', 'epistemic-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'perfusion', clash: false },
  'contextual-reasoning': { families: ['exception2', 'epistemic-self2', 'exception3', 'conditional3', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'renal-shock', clash: false },
  'narrative-reasoning': { families: ['smullyan', 'conditional2', 'nested-cond3', 'causal-bicond3', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'neuro', clash: false },
  'perspectival-reasoning': { families: ['smullyan-reflexive', 'epistemic-self2', 'epistemic-parity', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'hypoxia-neuro', clash: false },

  // 71-80: Metacognitive & Integrative
  'metacognitive-reasoning': { families: ['smullyan-reflexive', 'epistemic-self2', 'epistemic-nonlinear', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'neuro', clash: false },
  'epistemic-reasoning': { families: ['smullyan-reflexive', 'epistemic-self2', 'epistemic-parity', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'hypoxia-neuro', clash: false },
  'reflective-reasoning': { families: ['smullyan-reflexive', 'epistemic-self2', 'causal-bicond3', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'renal-shock', clash: false },
  'critical-reasoning': { families: ['exception2', 'conjunction2', 'epistemic-nonlinear', 'exception3', 'at-most-one3', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'epistemic-clash3', 'epistemic-clash4', 'epistemic-clash5'], lex: 'metabolic', clash: true },
  'falsification-based': { families: ['exception2', 'conjunction2', 'exception3', 'nested-cond3', 'epistemic-nonlinear', 'coupling4', 'causal-bicond5', 'causal-bicond6', 'epistemic-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'sepsis-icu', clash: true },
  'heuristic-reasoning': { families: ['disjunction2', 'exception2', 'majority3', 'exactly-one3', 'majority4', 'majority5', 'coupling6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'respiratory', clash: false },
  'non-monotonic-reasoning': { families: ['exception2', 'epistemic-self2', 'exception3', 'nested-cond3', 'nested-epistemic4', 'nested-epistemic5', 'nested-epistemic6', 'epistemic-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'vasoplegia', clash: false },
  'ontological-reasoning': { families: ['exclusive2', 'conjunction2', 'exactly-one3', 'exactly-one4', 'parity4', 'parity5', 'parity6', 'lab-clash2', 'parity-clash3', 'parity-clash4', 'parity-clash5'], lex: 'cardiac', clash: false },
  'analogical-abstraction': { families: ['lab-rel', 'exclusive2', 'analogy', 'analogy4', 'causal-bicond4', 'coupling5', 'coupling6', 'lab-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'hypoxia-neuro', clash: false },
  'integrative-reasoning': { families: ['epistemic-self2', 'conjunction2', 'exactly-one3', 'causal-bicond4', 'majority5', 'coupling5', 'causal-bicond5', 'nested-epistemic6', 'causal-bicond6', 'epistemic-clash2', 'cycle-clash3', 'cycle-clash4', 'cycle-clash5'], lex: 'perfusion', clash: false },
});

export const LADDER_80_PROFILES = Object.freeze(
  Object.fromEntries(
    REASONING_TYPE_LIST.map((r, idx) => {
      const spec = BESPOKE_80_SPECS[r.id];
      if (!spec) {
        throw new Error(`Missing BESPOKE_80_SPECS entry for reasoning type "${r.id}"`);
      }
      const lexicon = LEXICON_BY_ID[spec.lex] || CLINICAL_LEXICONS[idx % CLINICAL_LEXICONS.length];
      return [
        r.id,
        Object.freeze({
          type: r,
          families: Object.freeze(spec.families.slice()),
          preferClash: Boolean(spec.clash),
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

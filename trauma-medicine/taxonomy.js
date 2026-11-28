// Trauma Doctor — 80-type clinical reasoning taxonomy across 8 families and 3 cognitive levels.

export const FAMILIES = [
  { id: 'diagnostic', number: 1, name: 'Diagnostic and investigative', shortName: 'Diagnostic' },
  { id: 'logical', number: 2, name: 'Logical and formal', shortName: 'Logical' },
  { id: 'relational', number: 3, name: 'Relational and abstract', shortName: 'Relational' },
  { id: 'predictive', number: 4, name: 'Predictive and quantitative', shortName: 'Predictive' },
  { id: 'strategic', number: 5, name: 'Strategic and systemic', shortName: 'Strategic' },
  { id: 'creative', number: 6, name: 'Creative and synthetic', shortName: 'Creative' },
  { id: 'social', number: 7, name: 'Social, psychological and ethical', shortName: 'Ethical & Social' },
  { id: 'metacognitive', number: 8, name: 'Metacognitive and epistemological', shortName: 'Metacognitive' },
];

export const FAMILY_BY_ID = Object.fromEntries(FAMILIES.map((f) => [f.id, f]));

export const REASONING_TYPES = [
  // 1. Diagnostic and investigative (01–10)
  { number: 1, id: 'differential-diagnosis', name: 'Differential diagnosis', familyId: 'diagnostic', level: 'composite', job: 'Compare plausible injuries sharing a symptom using a finding they predict differently.' },
  { number: 2, id: 'abductive-reasoning', name: 'Abductive reasoning', familyId: 'diagnostic', level: 'atomic', job: 'Choose the injury hypothesis accounting for the most findings with the fewest extra assumptions.' },
  { number: 3, id: 'eliminative-reasoning', name: 'Eliminative reasoning', familyId: 'diagnostic', level: 'atomic', job: 'Compare a finding with a necessary condition and remove only what the evidence excludes.' },
  { number: 4, id: 'hypothetico-deductive', name: 'Hypothetico-deductive reasoning', familyId: 'diagnostic', level: 'composite', job: 'Choose a bedside check where two explanations predict different results, then interpret the result.' },
  { number: 5, id: 'causal-reasoning', name: 'Causal reasoning', familyId: 'diagnostic', level: 'composite', job: 'Separate two overlapping influences on a symptom and calibrate how strong the causal claim is.' },
  { number: 6, id: 'root-cause-analysis', name: 'Root-cause analysis', familyId: 'diagnostic', level: 'composite', job: 'Trace a recurring complication beyond its immediate trigger to the underlying injury barrier.' },
  { number: 7, id: 'mechanistic-reasoning', name: 'Mechanistic reasoning', familyId: 'diagnostic', level: 'atomic', job: 'Follow linked physiological steps and predict what changes when one link improves.' },
  { number: 8, id: 'forensic-reasoning', name: 'Forensic reasoning', familyId: 'diagnostic', level: 'composite', job: 'Reconcile earlier imaging, postmortem findings, and accounts without overstating timing or cause.' },
  { number: 9, id: 'evidential-reasoning', name: 'Evidential reasoning', familyId: 'diagnostic', level: 'atomic', job: 'Trace who actually observed an event and whether the account can answer the clinical question.' },
  { number: 10, id: 'bayesian-reasoning', name: 'Bayesian reasoning', familyId: 'diagnostic', level: 'composite', job: 'Combine baseline group counts with finding frequencies to judge which condition is likelier.' },

  // 2. Logical and formal (11–20)
  { number: 11, id: 'deductive-reasoning', name: 'Deductive reasoning', familyId: 'logical', level: 'atomic', job: 'Apply an explicit clinical reassessment rule to an established baseline and today’s exam.' },
  { number: 12, id: 'inductive-reasoning', name: 'Inductive reasoning', familyId: 'logical', level: 'atomic', job: 'Infer a tentative clinical pattern from prior patients, test it on a new case, and allow an exception.' },
  { number: 13, id: 'syllogistic-reasoning', name: 'Syllogistic reasoning', familyId: 'logical', level: 'atomic', job: 'Link a structural finding to two explicit premises to derive which injury carries the stated risk.' },
  { number: 14, id: 'conditional-reasoning', name: 'Conditional reasoning', familyId: 'logical', level: 'atomic', job: 'Select the action branch matching a multi-part condition, including when one part is still unknown.' },
  { number: 15, id: 'transitive-reasoning', name: 'Transitive reasoning', familyId: 'logical', level: 'atomic', job: 'Chain dated clinical exams through an intermediate event to establish which change came first.' },
  { number: 16, id: 'disjunctive-reasoning', name: 'Disjunctive reasoning', familyId: 'logical', level: 'atomic', job: 'Narrow an injury’s origin among limited candidates while keeping later worsening open.' },
  { number: 17, id: 'contradiction-based', name: 'Contradiction-based reasoning', familyId: 'logical', level: 'atomic', job: 'Identify which handover claim a verified bedside observation makes impossible.' },
  { number: 18, id: 'recursive-reasoning', name: 'Recursive reasoning', familyId: 'logical', level: 'composite', job: 'Update a sensory boundary interval after each check and use the narrowed interval to choose the next check.' },
  { number: 19, id: 'combinatorial-reasoning', name: 'Combinatorial reasoning', familyId: 'logical', level: 'composite', job: 'Identify every injury combination consistent with both weak and preserved movements.' },
  { number: 20, id: 'constraint-based', name: 'Constraint-based reasoning', familyId: 'logical', level: 'composite', job: 'Assemble a bedside exam meeting safety, blinding, and patient-communication limits together.' },

  // 3. Relational and abstract (21–32)
  { number: 21, id: 'analogical-reasoning', name: 'Analogical reasoning', familyId: 'relational', level: 'atomic', job: 'Map a baseline-to-current change pattern from one body site onto a different injured site.' },
  { number: 22, id: 'anomalous-reasoning', name: 'Anomalous reasoning', familyId: 'relational', level: 'atomic', job: 'Spot the one clinical finding that breaks an otherwise coherent recovery trend.' },
  { number: 23, id: 'antinomic-reasoning', name: 'Antinomic reasoning', familyId: 'relational', level: 'composite', job: 'Recognise when two patient wishes conflict under clinical timing and identify what makes them compatible.' },
  { number: 24, id: 'antithetical-reasoning', name: 'Antithetical reasoning', familyId: 'relational', level: 'atomic', job: 'Identify the patient changing in the opposite direction across paired pain and function checks.' },
  { number: 25, id: 'higher-order-relational', name: 'Higher-order relational reasoning', familyId: 'relational', level: 'composite', job: 'Compare how much two patients changed relative to their own starting baselines.' },
  { number: 26, id: 'cross-domain-reasoning', name: 'Cross-domain reasoning', familyId: 'relational', level: 'atomic', job: 'Transfer a physical pressure-and-flow principle to predict a bedside circulation finding.' },
  { number: 27, id: 'abstract-reasoning', name: 'Abstract reasoning', familyId: 'relational', level: 'composite', job: 'Use pure event order independent of clock labels to see which causal claim is weakened.' },
  { number: 28, id: 'hierarchical-reasoning', name: 'Hierarchical reasoning', familyId: 'relational', level: 'composite', job: 'Find the narrowest shared anatomical nerve level consistent with weak and intact movements.' },
  { number: 29, id: 'spatial-reasoning', name: 'Spatial reasoning', familyId: 'relational', level: 'atomic', job: 'Reconcile patient left/right markers across two scan views to locate the shared injury site.' },
  { number: 30, id: 'temporal-reasoning', name: 'Temporal reasoning', familyId: 'relational', level: 'atomic', job: 'Compare last normal function, first symptom, and sedative timing to bound onset accurately.' },
  { number: 31, id: 'structural-reasoning', name: 'Structural reasoning', familyId: 'relational', level: 'composite', job: 'Trace parallel vascular routes and pair anatomical continuity with bedside perfusion evidence.' },
  { number: 32, id: 'semantic-reasoning', name: 'Semantic reasoning', familyId: 'relational', level: 'composite', job: 'Clarify an ambiguous patient phrase before selecting the examination that matches what they mean.' },

  // 4. Predictive and quantitative (33–41)
  { number: 33, id: 'probabilistic-reasoning', name: 'Probabilistic reasoning', familyId: 'predictive', level: 'atomic', job: 'Rank complication likelihood from comparable injury rates while acknowledging either patient could develop it.' },
  { number: 34, id: 'statistical-reasoning', name: 'Statistical reasoning', familyId: 'predictive', level: 'composite', job: 'Compare like-severity subgroups instead of an overall recovery average skewed by milder cases.' },
  { number: 35, id: 'counterfactual-reasoning', name: 'Counterfactual reasoning', familyId: 'predictive', level: 'composite', job: 'Trace which delay an earlier finding would have changed while keeping final outcome uncertainty honest.' },
  { number: 36, id: 'hypothetical-reasoning', name: 'Hypothetical reasoning', familyId: 'predictive', level: 'atomic', job: 'Suppose one provisional cause holds and derive what the next supported exam would show.' },
  { number: 37, id: 'predictive-reasoning', name: 'Predictive reasoning', familyId: 'predictive', level: 'atomic', job: 'Use current physiology and an explicit mechanism to anticipate the next observable bedside change.' },
  { number: 38, id: 'prognostic-reasoning', name: 'Prognostic reasoning', familyId: 'predictive', level: 'composite', job: 'Combine injury severity and recovery trajectory to give a qualified milestone forecast.' },
  { number: 39, id: 'extrapolative-reasoning', name: 'Extrapolative reasoning', familyId: 'predictive', level: 'composite', job: 'Project a short vital-sign trend one interval forward and recognise when a new event breaks it.' },
  { number: 40, id: 'proportional-reasoning', name: 'Proportional reasoning', familyId: 'predictive', level: 'atomic', job: 'Distinguish a larger absolute movement gain from a larger share of a patient’s own baseline recovered.' },
  { number: 41, id: 'mathematical-reasoning', name: 'Mathematical reasoning', familyId: 'predictive', level: 'composite', job: 'Reconstruct drainage rates across an emptied bottle while accounting for unmeasured internal blood.' },

  // 5. Strategic and systemic (42–52)
  { number: 42, id: 'systems-reasoning', name: 'Systems reasoning', familyId: 'strategic', level: 'composite', job: 'Choose the intervention that interrupts a self-reinforcing pain-breathing feedback loop.' },
  { number: 43, id: 'strategic-reasoning', name: 'Strategic reasoning', familyId: 'strategic', level: 'composite', job: 'Direct attention where clinical change adds most value now, given care already under way.' },
  { number: 44, id: 'game-theoretic', name: 'Game-theoretic reasoning', familyId: 'strategic', level: 'composite', job: 'Anticipate a colleague’s best response using their clinical knowledge and priorities.' },
  { number: 45, id: 'adversarial-reasoning', name: 'Adversarial reasoning', familyId: 'strategic', level: 'composite', job: 'Identify the bedside evidence a rival single-cause defence cannot explain away.' },
  { number: 46, id: 'optimisation-reasoning', name: 'Optimisation reasoning', familyId: 'strategic', level: 'composite', job: 'Pick the combination of rehab sessions restoring the most distinct abilities the patient values.' },
  { number: 47, id: 'instrumental-reasoning', name: 'Instrumental reasoning', familyId: 'strategic', level: 'atomic', job: 'Match a communication method to the specific abilities an injured patient retains.' },
  { number: 48, id: 'second-order-reasoning', name: 'Second-order reasoning', familyId: 'strategic', level: 'composite', job: 'Anticipate how relieving one symptom alters the reliability of the next neurological check.' },
  { number: 49, id: 'risk-based-reasoning', name: 'Risk-based reasoning', familyId: 'strategic', level: 'composite', job: 'Weigh the probability and harm of a missed deterioration against the burden of reassessment.' },
  { number: 50, id: 'decision-theoretic', name: 'Decision-theoretic reasoning', familyId: 'strategic', level: 'composite', job: 'Combine outcome probabilities with what this individual patient values most.' },
  { number: 51, id: 'algorithmic-reasoning', name: 'Algorithmic reasoning', familyId: 'strategic', level: 'atomic', job: 'Execute a short clinical reassessment sequence with a clear branch and stopping rule.' },
  { number: 52, id: 'reverse-reasoning', name: 'Reverse reasoning', familyId: 'strategic', level: 'composite', job: 'Work backward from a family’s clinical question to the dated evidence required to answer it.' },

  // 6. Creative and synthetic (53–61)
  { number: 53, id: 'divergent-reasoning', name: 'Divergent reasoning', familyId: 'creative', level: 'composite', job: 'Build two genuinely different feasible ways for a non-speaking patient to report pain site and severity.' },
  { number: 54, id: 'convergent-reasoning', name: 'Convergent reasoning', familyId: 'creative', level: 'composite', job: 'Integrate exam and scan clues until one injury fits best, or name the missing test when two survive.' },
  { number: 55, id: 'synthetic-reasoning', name: 'Synthetic reasoning', familyId: 'creative', level: 'composite', job: 'Distil field clues, bedside change, and scan limits into a handover stating leading concern and open question.' },
  { number: 56, id: 'dialectical-reasoning', name: 'Dialectical reasoning', familyId: 'creative', level: 'composite', job: 'Construct a medically sound plan honouring both pain relief and alertness checks, naming any tradeoff.' },
  { number: 57, id: 'first-principles', name: 'First-principles reasoning', familyId: 'creative', level: 'atomic', job: 'Derive from basic gas-exchange requirements why good air movement alone can still leave oxygen low.' },
  { number: 58, id: 'lateral-reasoning', name: 'Lateral reasoning', familyId: 'creative', level: 'atomic', job: 'Switch response channel around an injury barrier while preserving the exact clinical function tested.' },
  { number: 59, id: 'generative-reasoning', name: 'Generative reasoning', familyId: 'creative', level: 'composite', job: 'Propose a mechanism fitting variable findings and pick a prediction where two plausible models disagree.' },
  { number: 60, id: 'decompositional-reasoning', name: 'Decompositional reasoning', familyId: 'creative', level: 'composite', job: 'Break a broad functional limit into safe bedside checks separating pain, strength, and balance.' },
  { number: 61, id: 'emergent-reasoning', name: 'Emergent reasoning', familyId: 'creative', level: 'composite', job: 'Recognise when two individually tolerable physiological hits combine into inadequate oxygen delivery.' },

  // 7. Social, psychological and ethical (62–70)
  { number: 62, id: 'interpersonal-reasoning', name: 'Interpersonal reasoning', familyId: 'social', level: 'atomic', job: 'Structure a clinical conversation to honour both helpful family context and patient privacy.' },
  { number: 63, id: 'mentalistic-reasoning', name: 'Mentalistic reasoning', familyId: 'social', level: 'composite', job: 'Spot polite nodding that masks confusion and choose a neutral check of true understanding.' },
  { number: 64, id: 'motivational-reasoning', name: 'Motivational reasoning', familyId: 'social', level: 'atomic', job: 'Test a patient’s underlying goal behind refusing care with a neutral question before changing plans.' },
  { number: 65, id: 'moral-reasoning', name: 'Moral reasoning', familyId: 'social', level: 'composite', job: 'Match dignified bedside support to each patient’s stated preference given who actually arrived.' },
  { number: 66, id: 'ethical-reasoning', name: 'Ethical reasoning', familyId: 'social', level: 'composite', job: 'Uphold a capacitated patient’s decision-making authority when a relative requests a conflicting plan.' },
  { number: 67, id: 'pragmatic-reasoning', name: 'Pragmatic reasoning', familyId: 'social', level: 'atomic', job: 'Match a home recovery plan to the patient’s actual post-injury physical ability and follow-up access.' },
  { number: 68, id: 'contextual-reasoning', name: 'Contextual reasoning', familyId: 'social', level: 'atomic', job: 'Interpret a bedside score in light of prior disability, pain, and exam conditions to define real change.' },
  { number: 69, id: 'narrative-reasoning', name: 'Narrative reasoning', familyId: 'social', level: 'composite', job: 'Assemble the shortest coherent clinical timeline while preserving any unobserved interval honestly.' },
  { number: 70, id: 'perspectival-reasoning', name: 'Perspectival reasoning', familyId: 'social', level: 'composite', job: 'Reconcile two accurate observations from nurse and patient and identify the clinical question left open.' },

  // 8. Metacognitive and epistemological (71–80)
  { number: 71, id: 'metacognitive-reasoning', name: 'Metacognitive reasoning', familyId: 'metacognitive', level: 'meta', job: 'Commit to an explanation, then select the check that best challenges your own anchoring.' },
  { number: 72, id: 'epistemic-reasoning', name: 'Epistemic reasoning', familyId: 'metacognitive', level: 'meta', job: 'Separate direct observations, plausible inferences, and what exams or postmortem cannot establish.' },
  { number: 73, id: 'reflective-reasoning', name: 'Reflective reasoning', familyId: 'metacognitive', level: 'meta', job: 'Separate cues available at the time of a miss from hindsight facts to improve the next assessment.' },
  { number: 74, id: 'critical-reasoning', name: 'Critical reasoning', familyId: 'metacognitive', level: 'meta', job: 'Evaluate an overconfident conclusion against what a scan actually covered and can miss.' },
  { number: 75, id: 'falsification-based', name: 'Falsification-based reasoning', familyId: 'metacognitive', level: 'meta', job: 'Pick a safe bedside check that could genuinely count against a leading explanation.' },
  { number: 76, id: 'heuristic-reasoning', name: 'Heuristic reasoning', familyId: 'metacognitive', level: 'meta', job: 'Apply a short bedside rule where its assumptions hold and spot when a baseline breaks it.' },
  { number: 77, id: 'non-monotonic-reasoning', name: 'Non-monotonic reasoning', familyId: 'metacognitive', level: 'meta', job: 'Make a justified provisional call, then withdraw or qualify it when reliable prior evidence arrives.' },
  { number: 78, id: 'ontological-reasoning', name: 'Ontological reasoning', familyId: 'metacognitive', level: 'meta', job: 'Determine whether two notes represent one observed event or two distinct clinical episodes.' },
  { number: 79, id: 'analogical-abstraction', name: 'Analogical abstraction', familyId: 'metacognitive', level: 'meta', job: 'Extract the shared baseline-comparison principle across two injuries and apply it even when baseline is unknown.' },
  { number: 80, id: 'integrative-reasoning', name: 'Integrative reasoning', familyId: 'metacognitive', level: 'meta', job: 'Combine time comparison, source independence, and test choice to give the strongest justified answer.' },
];

export const TYPE_BY_NUMBER = Object.fromEntries(REASONING_TYPES.map((t) => [t.number, t]));
export const TYPE_BY_ID = Object.fromEntries(REASONING_TYPES.map((t) => [t.id, t]));
export const TOTAL_TYPES = REASONING_TYPES.length;

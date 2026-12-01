// Clinically grounded domain handoff milestones & cross-patient 3-way
// irreducible contradiction chains for Climb the Ladder (1-Back to 6-Back).
// Zero surface leakage: both Clinical Clash and Consistent trials use identical
// event counts, relation phrasing, and node-role distributions.
import { pick, shuffle } from './case-layout.js';

export const DOMAIN_MILESTONES = Object.freeze({
  airway: ['Gas-lab', 'Tube'],
  triage: ['Triage', 'Bed'],
  hemorrhage: ['Blood-type', 'Clamp'],
  shock: ['Lactate', 'BP-drug'],
  'neuro-tox': ['Brain-scan', 'Antidote'],
  'family-ethics': ['Proxy', 'Directive'],
  'autopsy-mm': ['Poison-lab', 'Autopsy'],
});

const CROSS_PATIENT_TYPES = new Set(Array.from({ length: 80 }, (_, i) => i + 1));

const ETHICAL_VETO_TYPES = new Set([32, 62, 63, 64, 65, 66, 67, 68, 69, 70]);
const EPISTEMIC_FAULT_TYPES = new Set([9, 17, 23, 58, 71, 72, 73, 74, 75, 77, 78]);
const PROTOCOL_BAR_TYPES = new Set([3, 11, 13, 14, 16, 20, 43, 44, 45, 46, 50, 51, 76]);
const CAUSAL_PATHWAY_TYPES = new Set([2, 4, 7, 19, 24, 26, 27, 47, 48, 57, 79]);
const PROBABILISTIC_FILTER_TYPES = new Set([10, 12, 22, 33, 34, 37, 38, 39, 40, 41]);
const COUNTERFACTUAL_TEST_TYPES = new Set([21, 25, 28, 29, 31, 35, 36, 49, 53, 59]);
const SYSTEMS_FEEDBACK_TYPES = new Set([1, 5, 42, 54, 55, 56, 60, 61, 80]);

export function supportsPartnerExclusion(caseNumber) {
  return caseNumber >= 1 && caseNumber <= 80;
}

const PARTNER_FAMILY_POOLS = Object.freeze({
  ethical: [
    { number: 32, namedVerb: 'Consent barred', inferredVerb: 'Consent bars', partner: 'Semantic' },
    { number: 62, namedVerb: 'Proxy barred', inferredVerb: 'Proxy bars', partner: 'Interpersonal' },
    { number: 63, namedVerb: 'Briefing barred', inferredVerb: 'Briefing bars', partner: 'Mentalistic' },
    { number: 64, namedVerb: 'Lobby barred', inferredVerb: 'Lobby bars', partner: 'Motivational' },
    { number: 65, namedVerb: 'Duty barred', inferredVerb: 'Duty bars', partner: 'Moral' },
    { number: 66, namedVerb: 'Veto barred', inferredVerb: 'Veto bars', partner: 'Ethical' },
    { number: 67, namedVerb: 'Feasibility barred', inferredVerb: 'Feasibility bars', partner: 'Pragmatic' },
    { number: 68, namedVerb: 'Context barred', inferredVerb: 'Context bars', partner: 'Contextual' },
    { number: 69, namedVerb: 'Timeline barred', inferredVerb: 'Timeline bars', partner: 'Narrative' },
    { number: 70, namedVerb: 'View barred', inferredVerb: 'View bars', partner: 'Perspectival' },
  ],
  epistemic: [
    { number: 17, namedVerb: 'Clash dropped', inferredVerb: 'Clash drops', partner: 'Contradiction-based' },
    { number: 23, namedVerb: 'Conflict dropped', inferredVerb: 'Conflict drops', partner: 'Antinomic' },
    { number: 58, namedVerb: 'Drift dropped', inferredVerb: 'Drift drops', partner: 'Lateral' },
    { number: 71, namedVerb: 'Bias dropped', inferredVerb: 'Bias drops', partner: 'Metacognitive' },
    { number: 72, namedVerb: 'Source dropped', inferredVerb: 'Source drops', partner: 'Epistemic' },
    { number: 73, namedVerb: 'Review dropped', inferredVerb: 'Review drops', partner: 'Reflective' },
    { number: 74, namedVerb: 'Audit dropped', inferredVerb: 'Audit drops', partner: 'Critical' },
    { number: 75, namedVerb: 'Falsifier dropped', inferredVerb: 'Falsifier drops', partner: 'Falsification-based' },
    { number: 77, namedVerb: 'Revision dropped', inferredVerb: 'Revision drops', partner: 'Non-monotonic' },
    { number: 78, namedVerb: 'Category dropped', inferredVerb: 'Category drops', partner: 'Ontological' },
  ],
  protocol: [
    { number: 11, namedVerb: 'Protocol barred', inferredVerb: 'Protocol bars', partner: 'Deductive' },
    { number: 13, namedVerb: 'Class barred', inferredVerb: 'Class bars', partner: 'Syllogistic' },
    { number: 14, namedVerb: 'Gate barred', inferredVerb: 'Gate bars', partner: 'Conditional' },
    { number: 16, namedVerb: 'Branch barred', inferredVerb: 'Branch bars', partner: 'Disjunctive' },
    { number: 20, namedVerb: 'Limit barred', inferredVerb: 'Limit bars', partner: 'Constraint-based' },
    { number: 43, namedVerb: 'Triage barred', inferredVerb: 'Triage bars', partner: 'Strategic' },
    { number: 44, namedVerb: 'Crew barred', inferredVerb: 'Crew bars', partner: 'Game-theoretic' },
    { number: 45, namedVerb: 'Fallback barred', inferredVerb: 'Fallback bars', partner: 'Adversarial' },
    { number: 50, namedVerb: 'Utility barred', inferredVerb: 'Utility bars', partner: 'Decision-theoretic' },
    { number: 51, namedVerb: 'Step barred', inferredVerb: 'Step bars', partner: 'Algorithmic' },
    { number: 76, namedVerb: 'Screen barred', inferredVerb: 'Screen bars', partner: 'Heuristic' },
  ],
  causal: [
    { number: 2, namedVerb: 'Abduction cleared', inferredVerb: 'Abduction clears', partner: 'Abductive' },
    { number: 3, namedVerb: 'Exclusion cleared', inferredVerb: 'Exclusion clears', partner: 'Eliminative' },
    { number: 4, namedVerb: 'Test cleared', inferredVerb: 'Test clears', partner: 'Hypothetico-deductive' },
    { number: 7, namedVerb: 'Pathway cleared', inferredVerb: 'Pathway clears', partner: 'Mechanistic' },
    { number: 19, namedVerb: 'Pairing cleared', inferredVerb: 'Pairing clears', partner: 'Combinatorial' },
    { number: 24, namedVerb: 'Pole cleared', inferredVerb: 'Pole clears', partner: 'Antithetical' },
    { number: 26, namedVerb: 'Transfer cleared', inferredVerb: 'Transfer clears', partner: 'Cross-domain' },
    { number: 27, namedVerb: 'Pattern cleared', inferredVerb: 'Pattern clears', partner: 'Abstract' },
    { number: 47, namedVerb: 'Lever cleared', inferredVerb: 'Lever clears', partner: 'Instrumental' },
    { number: 48, namedVerb: 'Cascade cleared', inferredVerb: 'Cascade clears', partner: 'Second-order' },
    { number: 57, namedVerb: 'Law cleared', inferredVerb: 'Law clears', partner: 'First-principles' },
    { number: 79, namedVerb: 'Schema cleared', inferredVerb: 'Schema clears', partner: 'Analogical abstraction' },
  ],
  probabilistic: [
    { number: 10, namedVerb: 'Prior cleared', inferredVerb: 'Prior clears', partner: 'Bayesian' },
    { number: 12, namedVerb: 'Trend cleared', inferredVerb: 'Trend clears', partner: 'Inductive' },
    { number: 33, namedVerb: 'Odds cleared', inferredVerb: 'Odds clears', partner: 'Probabilistic' },
    { number: 34, namedVerb: 'Median cleared', inferredVerb: 'Median clears', partner: 'Statistical' },
    { number: 37, namedVerb: 'Forecast cleared', inferredVerb: 'Forecast clears', partner: 'Predictive' },
    { number: 38, namedVerb: 'Course cleared', inferredVerb: 'Course clears', partner: 'Prognostic' },
    { number: 39, namedVerb: 'Slope cleared', inferredVerb: 'Slope clears', partner: 'Extrapolative' },
    { number: 40, namedVerb: 'Ratio cleared', inferredVerb: 'Ratio clears', partner: 'Proportional' },
    { number: 41, namedVerb: 'Formula cleared', inferredVerb: 'Formula clears', partner: 'Mathematical' },
  ],
  counterfactual: [
    { number: 21, namedVerb: 'Match cleared', inferredVerb: 'Match clears', partner: 'Analogical' },
    { number: 25, namedVerb: 'Link cleared', inferredVerb: 'Link clears', partner: 'Higher-order relational' },
    { number: 28, namedVerb: 'Tier cleared', inferredVerb: 'Tier clears', partner: 'Hierarchical' },
    { number: 29, namedVerb: 'Zone cleared', inferredVerb: 'Zone clears', partner: 'Spatial' },
    { number: 31, namedVerb: 'Axis cleared', inferredVerb: 'Axis clears', partner: 'Structural' },
    { number: 35, namedVerb: 'Reserve cleared', inferredVerb: 'Reserve clears', partner: 'Counterfactual' },
    { number: 36, namedVerb: 'Surge cleared', inferredVerb: 'Surge clears', partner: 'Hypothetical' },
    { number: 46, namedVerb: 'Budget cleared', inferredVerb: 'Budget clears', partner: 'Optimisation' },
    { number: 49, namedVerb: 'Safety cleared', inferredVerb: 'Safety clears', partner: 'Risk-based' },
    { number: 53, namedVerb: 'Spillover cleared', inferredVerb: 'Spillover clears', partner: 'Divergent' },
    { number: 59, namedVerb: 'Pool cleared', inferredVerb: 'Pool clears', partner: 'Generative' },
  ],
  systems: [
    { number: 1, namedVerb: 'Differential spared', inferredVerb: 'Differential spares', partner: 'Differential diagnosis' },
    { number: 5, namedVerb: 'Cause spared', inferredVerb: 'Cause spares', partner: 'Causal' },
    { number: 42, namedVerb: 'Loop spared', inferredVerb: 'Loop spares', partner: 'Systems' },
    { number: 54, namedVerb: 'Filter spared', inferredVerb: 'Filter spares', partner: 'Convergent' },
    { number: 55, namedVerb: 'Synthesis spared', inferredVerb: 'Synthesis spares', partner: 'Synthetic' },
    { number: 56, namedVerb: 'Balance spared', inferredVerb: 'Balance spares', partner: 'Dialectical' },
    { number: 60, namedVerb: 'Split spared', inferredVerb: 'Split spares', partner: 'Decompositional' },
    { number: 61, namedVerb: 'Load spared', inferredVerb: 'Load spares', partner: 'Emergent' },
    { number: 80, namedVerb: 'Capstone spared', inferredVerb: 'Capstone spares', partner: 'Integrative' },
  ],
  corroboration: [
    { number: 6, namedVerb: 'Origin barred', inferredVerb: 'Origin bars', partner: 'Root-cause analysis' },
    { number: 8, namedVerb: 'Trace barred', inferredVerb: 'Trace bars', partner: 'Forensic' },
    { number: 9, namedVerb: 'Evidence barred', inferredVerb: 'Evidence bars', partner: 'Evidential' },
    { number: 15, namedVerb: 'Chain barred', inferredVerb: 'Chain bars', partner: 'Transitive' },
    { number: 18, namedVerb: 'Cycle barred', inferredVerb: 'Cycle bars', partner: 'Recursive' },
    { number: 22, namedVerb: 'Outlier barred', inferredVerb: 'Outlier bars', partner: 'Anomalous' },
    { number: 30, namedVerb: 'Clock barred', inferredVerb: 'Clock bars', partner: 'Temporal' },
    { number: 52, namedVerb: 'Backtrace barred', inferredVerb: 'Backtrace bars', partner: 'Reverse' },
  ],
});

function partnerFamilyMeta(caseNumber, rng = null) {
  let pool;
  if (ETHICAL_VETO_TYPES.has(caseNumber)) pool = PARTNER_FAMILY_POOLS.ethical;
  else if (EPISTEMIC_FAULT_TYPES.has(caseNumber)) pool = PARTNER_FAMILY_POOLS.epistemic;
  else if (PROTOCOL_BAR_TYPES.has(caseNumber)) pool = PARTNER_FAMILY_POOLS.protocol;
  else if (CAUSAL_PATHWAY_TYPES.has(caseNumber)) pool = PARTNER_FAMILY_POOLS.causal;
  else if (PROBABILISTIC_FILTER_TYPES.has(caseNumber)) pool = PARTNER_FAMILY_POOLS.probabilistic;
  else if (COUNTERFACTUAL_TEST_TYPES.has(caseNumber)) pool = PARTNER_FAMILY_POOLS.counterfactual;
  else if (SYSTEMS_FEEDBACK_TYPES.has(caseNumber)) pool = PARTNER_FAMILY_POOLS.systems;
  else pool = PARTNER_FAMILY_POOLS.corroboration;
  const eligible = pool.filter(r => r.number !== caseNumber);
  const src = eligible.length ? eligible : pool;
  return rng ? pick(rng, src) : src[caseNumber % src.length];
}

export function formatPartnerExclusion(caseNumber, patientName, rng = null) {
  const { namedVerb, partner } = partnerFamilyMeta(caseNumber, rng);
  const text = `${namedVerb} ${patientName}.`;
  return { text, detail: text, partner, inferred: false };
}

function cleanFieldTag(rawField) {
  const cleaned = String(rawField || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+(mmHg|mL\/min|mL\/m|mL\/h|dL\/h|L\/min|L\/m|mL|dL|mg\/L|mg|min|sec|bpm|ms|g\/L|g\/dL|\/min|\/8|:1|h|m|s|U|L|%|°C|k|×|\+%|−%|±h|\+h|mmol\/L|base|acid|mm)$/i, '')
    .trim();
  if (!cleaned) return null;
  if (!/\s/.test(cleaned) && cleaned.length <= 10) return cleaned;
  const first = cleaned.split(/\s+/)[0];
  return first && first.length >= 2 && first.length <= 10 ? first : null;
}

/**
 * For 3-Back to 6-Back: emits a concise <=4-word rule-inferred cross-type partner
 * exclusion across three unambiguous mechanisms:
 * 1) Single-column numeric strict max/min ("Audit drops lowest BP.")
 * 2) Unambiguous 2-column numeric Gap/Sum strict max/min when exactly 2 numeric columns exist
 *    ("Veto bars top Gap." / "Prior clears top Sum.")
 * 3) Unique categorical Field=Value token ("Protocol bars Flow=Flat.")
 * Falls back cleanly to the direct named exclusion if no unique rule isolates the bay.
 */
export function formatInferredPartnerExclusion(caseNumber, patientName, entries, fields = [], rng = null) {
  const targetIdx = Array.isArray(entries) ? entries.findIndex(e => e.label === patientName) : -1;
  if (targetIdx === -1 || entries.length !== 3) {
    return formatPartnerExclusion(caseNumber, patientName, rng);
  }
  const cleanTags = fields.map(cleanFieldTag);
  const tagCounts = cleanTags.reduce((acc, t) => {
    if (t) acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  const { inferredVerb, partner } = partnerFamilyMeta(caseNumber, rng);
  const singleNumeric = [];
  const numericCols = [];
  const categorical = [];

  for (let col = 0; col < fields.length; col++) {
    const tag = cleanTags[col];
    const vals = entries.map(e => e.values[col]);
    const isNum = vals.every(v => typeof v === 'number' && Number.isFinite(v));
    if (isNum) {
      numericCols.push({ col, tag, vals });
      if (tag && tagCounts[tag] === 1) {
        const val = vals[targetIdx];
        const others = vals.filter((_, i) => i !== targetIdx);
        if (others.every(o => val > o)) {
          singleNumeric.push({
            text: `${inferredVerb} top ${tag}.`,
            detail: `${inferredVerb} top ${tag} (${patientName} at ${val}).`,
          });
        } else if (others.every(o => val < o)) {
          singleNumeric.push({
            text: `${inferredVerb} lowest ${tag}.`,
            detail: `${inferredVerb} lowest ${tag} (${patientName} at ${val}).`,
          });
        }
      }
    } else if (tag && tagCounts[tag] === 1) {
      const strs = vals.map(v => String(v ?? '').trim());
      const valStr = strs[targetIdx];
      const others = strs.filter((_, i) => i !== targetIdx);
      if (valStr && !/\s/.test(valStr) && valStr.length <= 10 && others.every(o => o !== valStr)) {
        categorical.push({
          text: `${inferredVerb} ${tag}=${valStr}.`,
          detail: `${inferredVerb} ${tag}=${valStr} (${patientName}).`,
        });
      }
    }
  }

  const relationalNumeric = [];
  const checkMetric = (arr, label, expr) => {
    const v = arr[targetIdx];
    const others = arr.filter((_, i) => i !== targetIdx);
    if (others.every(o => v > o)) {
      relationalNumeric.push({
        text: `${inferredVerb} top ${label}.`,
        detail: `${inferredVerb} top ${label} (${patientName}: ${expr} = ${v}).`,
      });
    } else if (others.every(o => v < o)) {
      relationalNumeric.push({
        text: `${inferredVerb} lowest ${label}.`,
        detail: `${inferredVerb} lowest ${label} (${patientName}: ${expr} = ${v}).`,
      });
    }
  };
  if (numericCols.length === 2) {
    const [cA, cB] = numericCols;
    const sums = entries.map((_, i) => cA.vals[i] + cB.vals[i]);
    const gaps = entries.map((_, i) => Math.abs(cA.vals[i] - cB.vals[i]));
    const aName = cA.tag || fields[cA.col];
    const bName = cB.tag || fields[cB.col];
    checkMetric(sums, 'Sum', `${aName}+${bName}`);
    checkMetric(gaps, 'Gap', `|${aName}−${bName}|`);
  } else if (numericCols.length === 3) {
    const totals = entries.map((_, i) => numericCols[0].vals[i] + numericCols[1].vals[i] + numericCols[2].vals[i]);
    checkMetric(totals, '3-col Total', 'sum of all 3 values');
    for (let a = 0; a < 3; a++) {
      for (let b = a + 1; b < 3; b++) {
        const cA = numericCols[a];
        const cB = numericCols[b];
        if (!cA.tag || !cB.tag) continue;
        const sums = entries.map((_, i) => cA.vals[i] + cB.vals[i]);
        const gaps = entries.map((_, i) => Math.abs(cA.vals[i] - cB.vals[i]));
        checkMetric(sums, `${cA.tag}+${cB.tag}`, `${cA.tag}+${cB.tag}`);
        checkMetric(gaps, `|${cA.tag}−${cB.tag}|`, `|${cA.tag}−${cB.tag}|`);
      }
    }
  }

  const pool = [...singleNumeric, ...relationalNumeric, ...categorical];
  if (!pool.length) {
    return formatPartnerExclusion(caseNumber, patientName);
  }
  const chosen = rng ? pick(rng, pool) : pool[0];
  return { text: chosen.text, detail: chosen.detail, partner, inferred: true };
}

export function handoffOrder(links, calledPatient) {
  const edges = links.map(pair => pair.map(key => key === 'call' ? calledPatient : key));
  const pending = new Set(edges.flat());
  const order = [];
  while (pending.size) {
    const first = [...pending].find(node => edges.every(([a, b]) => b !== node || !pending.has(a)));
    if (first === undefined) return null;
    order.push(first);
    pending.delete(first);
  }
  return order;
}

export function reportsAgree(links, calledPatient) {
  return handoffOrder(links, calledPatient) !== null;
}

/**
 * Generates either:
 * 1) A cross-patient clinical chain involving peers + one domain milestone (for
 *    relational/contradiction clash types): Call -> Peer -> Milestone -> Target/Peer
 *    so Clash forms an irreducible 3-step cycle binding patients together, while
 *    Consistent uses either a reversed fork or linear peer chain with identical
 *    surface frequency (zero leakage).
 * 2) A domain-authentic clinical milestone chain (ABG/Tube, X-match/Clamp,
 *    Head-CT/Antidote, etc.) replacing abstract Page/Note logs.
 */
export function makeClinicalHandoff(rng, winner, rivals, clash, names, domainId, caseNumber) {
  const fork = !clash && rng() < 0.5;
  const useCrossPatient = CROSS_PATIENT_TYPES.has(caseNumber) && rivals.length === 2;
  const milestones = DOMAIN_MILESTONES[domainId] || DOMAIN_MILESTONES.shock;

  let trail;
  if (useCrossPatient) {
    const [peerA, peerB] = shuffle(rng, rivals);
    const milestone = pick(rng, milestones);
    const middle = shuffle(rng, [peerA, milestone]);
    const endPatient = clash || fork ? winner : peerB;
    trail = ['call', ...middle, endPatient];
  } else {
    const patient = clash || fork ? winner : pick(rng, rivals);
    const events = shuffle(rng, milestones);
    trail = ['call', ...events, patient];
  }

  if (rng() < 0.5) trail.reverse();
  const pairs = trail.slice(1).map((to, i) => [trail[i], to]);
  if (fork) pairs[Math.floor(rng() * pairs.length)].reverse();
  const links = shuffle(rng, pairs);

  const label = key => key === 'call' ? 'Call' : (names[key] ?? key);
  const report = pair => pair.map(label).join(' before ');
  const resolved = key => key === 'call' ? names[winner] : label(key);

  const order = handoffOrder(links, winner);
  const proof = fork && order
    ? 'One valid clinical order is ' + order.map(label).join(' → ') + '.'
    : 'Clinical chain: ' + trail.map(resolved).join(' → ')
      + (clash ? '. Circular contradiction: ' + names[winner] + ' precedes itself.' : '.');

  const HANDOFF_PARTNERS = ['Temporal reconstruction', 'Causal chain', 'Sequential ordering', 'Contradiction check'];
  const handoffPartner = clash
    ? HANDOFF_PARTNERS[(caseNumber + (rng() < 0.5 ? 3 : 1)) % HANDOFF_PARTNERS.length]
    : HANDOFF_PARTNERS[(caseNumber + (fork ? 2 : 0)) % HANDOFF_PARTNERS.length];

  return { links, reports: links.map(report), proof, partner: handoffPartner };
}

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

function partnerFamilyMeta(caseNumber) {
  if (ETHICAL_VETO_TYPES.has(caseNumber)) {
    return { namedVerb: 'Veto barred', inferredVerb: 'Veto bars', partner: 'Ethical constraint' };
  }
  if (EPISTEMIC_FAULT_TYPES.has(caseNumber)) {
    return { namedVerb: 'Probe fault cleared', inferredVerb: 'Audit drops', partner: 'Epistemic audit' };
  }
  if (PROTOCOL_BAR_TYPES.has(caseNumber)) {
    return { namedVerb: 'Protocol barred', inferredVerb: 'Protocol bars', partner: 'Protocol constraint' };
  }
  if (CAUSAL_PATHWAY_TYPES.has(caseNumber)) {
    return { namedVerb: 'Pathway cleared', inferredVerb: 'Pathway clears', partner: 'Causal pathway' };
  }
  if (PROBABILISTIC_FILTER_TYPES.has(caseNumber)) {
    return { namedVerb: 'Base-rate cleared', inferredVerb: 'Prior clears', partner: 'Probabilistic filter' };
  }
  if (COUNTERFACTUAL_TEST_TYPES.has(caseNumber)) {
    return { namedVerb: 'Reverse-test cleared', inferredVerb: 'Reverse-test clears', partner: 'Counterfactual test' };
  }
  if (SYSTEMS_FEEDBACK_TYPES.has(caseNumber)) {
    return { namedVerb: 'Feedback spared', inferredVerb: 'Feedback spares', partner: 'Homeostatic loop' };
  }
  return { namedVerb: 'Handoff excluded', inferredVerb: 'Handoff bars', partner: 'Independent corroboration' };
}

export function formatPartnerExclusion(caseNumber, patientName) {
  const { namedVerb, partner } = partnerFamilyMeta(caseNumber);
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
    return formatPartnerExclusion(caseNumber, patientName);
  }
  const cleanTags = fields.map(cleanFieldTag);
  const tagCounts = cleanTags.reduce((acc, t) => {
    if (t) acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  const { inferredVerb, partner } = partnerFamilyMeta(caseNumber);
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

  return { links, reports: links.map(report), proof };
}

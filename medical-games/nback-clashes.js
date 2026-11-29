// Clinically grounded domain handoff milestones & cross-patient 3-way
// irreducible contradiction chains for Climb the Ladder (1-Back to 6-Back).
// Zero surface leakage: both Clinical Clash and Consistent trials use identical
// event counts, relation phrasing, and node-role distributions.
import { pick, shuffle } from './case-layout.js';

export const DOMAIN_MILESTONES = Object.freeze({
  airway: ['ABG', 'Tube'],
  triage: ['Triage', 'Bed'],
  hemorrhage: ['X-match', 'Clamp'],
  shock: ['Lactate', 'Pressor'],
  'neuro-tox': ['Head-CT', 'Antidote'],
  'family-ethics': ['Proxy', 'Directive'],
  'autopsy-mm': ['Tox-lab', 'Autopsy'],
});

const CROSS_PATIENT_TYPES = new Set([
  1, 2, 3, 6, 8, 11, 14, 15, 17, 20, 23, 30, 35, 43, 44, 45, 52, 54, 55, 62, 66, 72, 74, 75,
]);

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

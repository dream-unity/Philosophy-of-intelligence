import { CLINICAL_CASES, drawTriad } from './clinical-evidence.js';
import { shuffle } from './case-layout.js';
import { REASONING_TYPE_LIST } from './reasoning-types.js';

// Three named handoffs and one review. 'call' denotes the patient selected
// by the clinical findings. Resolving that reference is part of the proof.
export function reportsAgree(links, calledPatient) {
  const edges = links.map(pair => pair.map(key => key === 'call' ? calledPatient : key));
  const pending = new Set(edges.flat());
  while (pending.size) {
    const first = [...pending].find(node => edges.every(([a,b]) => b !== node || !pending.has(a)));
    if (first === undefined) return false;
    pending.delete(first);
  }
  return true;
}

export function generateRound(c, {rng, names, winIdx, allowClash, useHandoff = false}) {
  const triad = drawTriad(c, rng);
  const checkHandoff = allowClash || useHandoff;
  // Shorter legacy briefs use an independently signed patient readback. Longer
  // ones also ask the player to reconstruct the sequence of three handoffs.
  const readback = checkHandoff && [8, 11, 14, 15, 17, 20].includes(c.number);
  const handoff = checkHandoff && !readback;
  const order = shuffle(rng, [0,1,2]);
  const alternatives = triad.slice(1);
  const readings = order.map(i => i === winIdx ? triad[0] : alternatives.shift());
  const [other, last] = shuffle(rng, order.filter(i => i !== winIdx));
  const second = allowClash ? winIdx : last;
  const forward = rng() < 0.5;
  const trail = [['call', other], [other, 'review'], ['review', second]];
  const links = handoff ? shuffle(rng, forward ? trail : trail.map(([a,b]) => [b,a])) : [];
  const highest = Math.max(...readings.map(r => Number(c.score(...r.values))));
  const winner = order[readings.findIndex(r => Number(c.score(...r.values)) === highest)];
  const excluded = readback ? (allowClash ? winIdx : other) : null;
  const clash = readback ? excluded === winner : !reportsAgree(links, winner);
  const label = key => names[key] || (key === 'call' ? 'Call' : 'Review');
  const entries = readings.map((r, i) => ({
    label:names[order[i]], values:r.values,
    report:handoff ? links[i].map(label).join(' before ') : '',
  }));
  const lines = entries.map(row => [row.label, ...row.values, row.report].filter(v => v !== '').join(' '));
  const rival = readings.map((row, i) => ({patient:order[i], row}))
    .filter(x => x.patient !== winner).sort((a,b) => b.row.score - a.row.score)[0];
  const deduction = names[winner] + ': ' + c.explain(...triad[0].values);
  const chain = [names[winner],names[other],'review',names[second]];
  if (!forward) chain.reverse();
  return {
    directive:c.question, title:c.title, fields:c.fields, entries, lines, links, handoff,
    excludedPatient:readback ? names[excluded] : null,
    verdict:clash ? 'clash' : winner, isClash:clash,
    proof:handoff ? deduction + ' Handoffs: ' + chain.join(' → ') + (clash ? '. This puts the same patient before themself.' : '.') : readback ? deduction + ' Handoff excluded ' + names[excluded] + '.' : deduction,
    rival:names[rival.patient] + ': ' + c.explain(...rival.row.values),
    partner:readback ? 'Independent corroboration' : handoff ? 'Temporal reconstruction' : REASONING_TYPE_LIST.find(t => t.number === c.partner)?.shortName,
  };
}

export const BEDSIDE_ENGINES = Object.freeze(Object.fromEntries(REASONING_TYPE_LIST.map(meta => [
  meta.id, options => generateRound(CLINICAL_CASES.get(meta.number), options),
])));

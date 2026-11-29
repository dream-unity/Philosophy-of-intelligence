import { drawTriad } from './clinical-triads.js';
import { clinicalForm } from './clinical-forms.js';
import { pick, shuffle } from './case-layout.js';
import { REASONING_TYPE_LIST } from './reasoning-types.js';

// Resolving 'call' to the bedside patient is part of the chronology proof.
function handoffOrder(links, calledPatient) {
  const edges = links.map(pair => pair.map(key => key === 'call' ? calledPatient : key));
  const pending = new Set(edges.flat());
  const order = [];
  while (pending.size) {
    const first = [...pending].find(node => edges.every(([a,b]) => b !== node || !pending.has(a)));
    if (first === undefined) return null;
    order.push(first);
    pending.delete(first);
  }
  return order;
}

export function reportsAgree(links, calledPatient) {
  return handoffOrder(links, calledPatient) !== null;
}

function makeHandoff(rng, winner, rivals, clash, names) {
  // Reusing a name in the chart has two explanations: a circular handoff or
  // a consistent fork. Reversing just one report can change the verdict with
  // identical clinical readings, names and word frequencies.
  const fork = !clash && rng() < 0.5;
  const patient = clash || fork ? winner : pick(rng, rivals);
  const events = shuffle(rng, ['Page', 'Note']);
  const trail = ['call', ...events, patient];
  if (rng() < 0.5) trail.reverse();
  const pairs = trail.slice(1).map((to, i) => [trail[i], to]);
  if (fork) pairs[Math.floor(rng() * pairs.length)].reverse();
  const links = shuffle(rng, pairs);
  const label = key => key === 'call' ? 'Call' : (names[key] ?? key);
  const report = pair => pair.map(label).join(' before ');
  const resolved = key => key === 'call' ? names[winner] : label(key);
  const proof = fork
    ? 'One possible order is ' + handoffOrder(links, winner).map(label).join(' → ') + '.'
    : 'Handoffs: ' + trail.map(resolved).join(' → ') + (clash ? '. The sequence returns to its start.' : '.');
  return {links, reports:links.map(report), proof};
}

export function generateRound(c, {rng, names, winIdx, allowClash, useHandoff = false, level = 1}) {
  const [winning, ...alternatives] = drawTriad(c, rng, level);
  const rivals = [0,1,2].filter(i => i !== winIdx);
  const readings = [];
  readings[winIdx] = winning;
  rivals.forEach((id, i) => { readings[id] = alternatives[i]; });

  const checkHandoff = allowClash || useHandoff;
  const readback = checkHandoff && [8, 11, 14, 15, 17, 20].includes(c.number);
  const handoff = checkHandoff && !readback;
  const steps = handoff ? makeHandoff(rng, winIdx, rivals, allowClash, names) : null;
  const excluded = readback ? (allowClash ? winIdx : pick(rng, rivals)) : null;
  const links = steps?.links || [];
  const clash = readback ? excluded === winIdx : !reportsAgree(links, winIdx);
  const entries = shuffle(rng, [0,1,2]).map((id, i) => ({
    label:names[id], values:readings[id].values,
    report:handoff ? steps.reports[i] : '',
  }));
  const lines = entries.map(row => [row.label, ...row.values, row.report].filter(v => v !== '').join(' '));
  const closest = rivals.reduce((best,id) => readings[id].score > readings[best].score ? id : best);
  const deduction = names[winIdx] + ': ' + c.explain(...winning.values);
  const extraProof = handoff ? steps.proof : readback ? 'Handoff excluded ' + names[excluded] + '.' : '';
  return {
    directive:c.question, title:c.title, fields:c.fields, entries, lines, links, handoff,
    formIndex:c.formIndex || 0, excludedPatient:readback ? names[excluded] : null,
    verdict:clash ? 'clash' : winIdx, isClash:clash,
    proof:[deduction, extraProof].filter(Boolean).join(' '),
    rival:names[closest] + ': ' + c.explain(...readings[closest].values),
    partner:readback ? 'Independent corroboration' : handoff ? 'Temporal reconstruction' :
      REASONING_TYPE_LIST.find(t => t.number === c.partner)?.shortName,
  };
}

export function nbackRival(trial, verdict) {
  const fallback = trial.explanation.rival;
  const chosePatient = Number.isInteger(verdict) && trial.names[verdict] !== undefined;
  if ((!chosePatient && verdict !== 'clash') || verdict === trial.verdict) return fallback;

  const c = clinicalForm(trial.reasoningMeta.number, trial.formIndex);
  const bedside = trial.entries.reduce((best, row) => Number(c.score(...row.values)) >
    Number(c.score(...best.values)) ? row : best);
  const name = bedside.label;
  if (verdict === 'clash') {
    if (trial.excludedPatient) return 'The handoff excludes '+trial.excludedPatient+'. The findings select '+name+', so both records can hold.';
    if (trial.handoff) return 'With '+name+' as Call, the three reports admit the order shown above. The handoffs agree.';
    return 'The findings select '+name+'. This case contains no conflicting handoff.';
  }

  const chosen = trial.entries.find(row => row.label === trial.names[verdict]);
  if (!chosen) return fallback;
  const reason = chosen.label + ': ' + c.explain(...chosen.values);
  if (!trial.isClash) return reason;
  const conflict = trial.excludedPatient
    ? 'The handoff excludes '+name+'.'
    : 'The three reports require '+name+'’s handoff to precede itself.';
  if (chosen.label === name) return name+' fits the bedside findings. '+conflict+' That conflict calls for Clinical Clash.';
  return reason + ' The findings select '+name+'. '+conflict+' The verdict is Clinical Clash.';
}

export const BEDSIDE_ENGINES = Object.freeze(Object.fromEntries(REASONING_TYPE_LIST.map(meta => [
  meta.id, options => generateRound(clinicalForm(meta.number, options.formIndex), options),
])));

import { drawTriad } from './clinical-triads.js';
import { clinicalForm } from './clinical-forms.js';
import { pick, shuffle } from './case-layout.js';
import { REASONING_TYPE_LIST } from './reasoning-types.js';
import {
  makeClinicalHandoff,
  reportsAgree,
  supportsPartnerExclusion,
  formatPartnerExclusion,
  formatInferredPartnerExclusion,
} from './nback-clashes.js';
import { generateCoupledNBackRound } from './nback-coupled.js';

export { reportsAgree };

export function generateRound(c, {rng, names, winIdx, domain, allowClash, useHandoff = false, level = 1, coupledModel = null}) {
  if (coupledModel) {
    return generateCoupledNBackRound(coupledModel, { rng, names, winIdx, domain, allowClash, useHandoff, level });
  }
  const [winning, ...alternatives] = drawTriad(c, rng, level);
  const rivals = [0,1,2].filter(i => i !== winIdx);
  const readings = [];
  readings[winIdx] = winning;
  rivals.forEach((id, i) => { readings[id] = alternatives[i]; });

  const checkHandoff = allowClash || useHandoff;
  const readbackProb = [0, 0.36, 0.42, 0.48, 0.54, 0.58, 0.60][Math.min(6, Math.max(1, level))];
  const readback = checkHandoff && supportsPartnerExclusion(c.number) && rng() < readbackProb;
  const handoff = checkHandoff && !readback;
  const steps = handoff ? makeClinicalHandoff(rng, winIdx, rivals, allowClash, names, domain?.id || c.domain, c.number) : null;
  const excluded = readback ? (allowClash ? winIdx : pick(rng, rivals)) : null;
  const links = steps?.links || [];
  const clash = readback ? excluded === winIdx : !reportsAgree(links, winIdx);
  const entries = shuffle(rng, [0,1,2]).map((id, i) => ({
    label:names[id], values:readings[id].values,
    report:handoff ? steps.reports[i] : '',
  }));
  const exclusionMeta = readback
    ? (level >= 3
      ? formatInferredPartnerExclusion(c.number, names[excluded], entries, c.fields, rng)
      : formatPartnerExclusion(c.number, names[excluded], rng))
    : null;
  const lines = entries.map(row => [row.label, ...row.values, row.report].filter(v => v !== '').join(' '));
  const closest = rivals.reduce((best,id) => readings[id].score > readings[best].score ? id : best);
  const deduction = names[winIdx] + ': ' + c.explain(...winning.values);
  const extraProof = handoff ? steps.proof : exclusionMeta ? exclusionMeta.detail : '';
  return {
    directive:c.question, title:c.title, fields:c.fields, entries, lines, links, handoff,
    formIndex:c.formIndex || 0, excludedPatient:readback ? names[excluded] : null,
    exclusionText: exclusionMeta ? exclusionMeta.text : null,
    exclusionDetail: exclusionMeta ? exclusionMeta.detail : null,
    exclusionInferred: Boolean(exclusionMeta?.inferred),
    verdict:clash ? 'clash' : winIdx, isClash:clash,
    proof:[deduction, extraProof].filter(Boolean).join(' '),
    rival:names[closest] + ': ' + c.explain(...readings[closest].values),
    partner: exclusionMeta ? exclusionMeta.partner : handoff ? (steps?.partner || 'Temporal reconstruction') :
      REASONING_TYPE_LIST.find(t => t.number === c.partner)?.shortName,
  };
}

export function nbackRival(trial, verdict) {
  const fallback = trial.explanation.rival;
  const chosePatient = Number.isInteger(verdict) && trial.names[verdict] !== undefined;
  if ((!chosePatient && verdict !== 'clash') || verdict === trial.verdict) return fallback;

  const exclLine = trial.exclusionDetail || trial.exclusionText || (trial.excludedPatient ? 'Handoff excluded ' + trial.excludedPatient + '.' : '');

  if (trial.nbackCoupledId && trial.rowReasons) {
    const name = trial.coupledBedsideWinner || trial.names[0];
    if (verdict === 'clash') {
      if (trial.excludedPatient) return exclLine + ' The findings select ' + name + ', so both records can hold.';
      if (trial.handoff) return 'With ' + name + ' as Call, the three reports admit the order shown above. The handoffs agree.';
      return 'The peer-coupled findings select ' + name + '. This case contains no conflicting handoff.';
    }
    const chosenName = trial.names[verdict];
    const reason = trial.rowReasons[chosenName] || fallback;
    if (!trial.isClash) return reason;
    const conflict = trial.excludedPatient
      ? exclLine
      : 'The three reports require ' + name + '’s handoff to precede itself.';
    if (chosenName === name) return name + ' fits the peer-coupled findings. ' + conflict + ' That conflict calls for Clinical Clash.';
    return reason + ' The findings select ' + name + '. ' + conflict + ' The verdict is Clinical Clash.';
  }

  const c = clinicalForm(trial.reasoningMeta.number, trial.formIndex);
  const bedside = trial.entries.reduce((best, row) => Number(c.score(...row.values)) >
    Number(c.score(...best.values)) ? row : best);
  const name = bedside.label;
  if (verdict === 'clash') {
    if (trial.excludedPatient) return exclLine + ' The findings select ' + name + ', so both records can hold.';
    if (trial.handoff) return 'With '+name+' as Call, the three reports admit the order shown above. The handoffs agree.';
    return 'The findings select '+name+'. This case contains no conflicting handoff.';
  }

  const chosen = trial.entries.find(row => row.label === trial.names[verdict]);
  if (!chosen) return fallback;
  const reason = chosen.label + ': ' + c.explain(...chosen.values);
  if (!trial.isClash) return reason;
  const conflict = trial.excludedPatient
    ? exclLine
    : 'The three reports require '+name+'’s handoff to precede itself.';
  if (chosen.label === name) return name+' fits the bedside findings. '+conflict+' That conflict calls for Clinical Clash.';
  return reason + ' The findings select '+name+'. '+conflict+' The verdict is Clinical Clash.';
}

export const BEDSIDE_ENGINES = Object.freeze(Object.fromEntries(REASONING_TYPE_LIST.map(meta => [
  meta.id, options => generateRound(clinicalForm(meta.number, options.formIndex), options),
])));

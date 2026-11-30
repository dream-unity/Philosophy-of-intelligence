// Calculate what each disputed observation actually rules out. This is only
// called after the bedside decision, when reviewing the corrected charts.
import { evalClauseOnWorld } from './case-logic.js';
import { scoreClinicalRecords } from './clinical-board.js';
import { clinicalForm } from './clinical-forms.js';
import { WING_COUPLED_BY_ID, scoreCoupledRecords } from './wing-coupled.js';
import { PATIENT_BY_ID } from './roster.js';

const cached = new WeakMap();

export function wardCheckContrasts(trial) {
  if (cached.has(trial)) return cached.get(trial);
  const { records, crossChecks, trueWorldMask } = trial;
  const result = Array(crossChecks.length).fill('');
  const fixed = records.reduce((mask, record) => record.disputed ? mask : mask | (1 << record.index), 0);
  const coupled = trial.coupledId ? WING_COUPLED_BY_ID[trial.coupledId] : null;
  const c = coupled ? null : clinicalForm(trial.reasoningMeta.number, trial.formIndex);
  const scoreFor = mask => coupled ? scoreCoupledRecords(coupled, records, mask, trial.partnerVeto) : scoreClinicalRecords(c, records, mask);
  const targets = scoreFor(trueWorldMask);
  if (!targets) return result;
  for (let world = 0; world < 64; world++) {
    if ((world & fixed) !== fixed || world === trueWorldMask) continue;
    const disagrees = crossChecks.flatMap((check, i) => evalClauseOnWorld(check, world) ? [] : [i]);
    if (disagrees.length !== 1) continue;
    const ranked = scoreFor(world);
    if (!ranked) continue;
    const changed = [];
    for (const wing of [0, 1]) {
      const actual = targets.find(row => row.wing === wing);
      const alternate = ranked.find(row => row.wing === wing);
      if (!actual || !alternate || actual.id === alternate.id) continue;
      const site = wing === 0 ? 'East' : 'West';
      changed.push(site + ' would switch from ' + PATIENT_BY_ID[actual.id].name + ' to ' + PATIENT_BY_ID[alternate.id].name);
    }
    if (!changed.length) continue;
    const different = records.filter(r => (world ^ trueWorldMask) & (1 << r.index)).map(r => r.channelId);
    const labels = (different.length === 1 ? 'chart ' : 'charts ') + different.join(', ');
    const premise = crossChecks.length === 1 ? 'The other reading' : 'Reversing only this check';
    result[disagrees[0]] = premise + ' changes the labels on ' + labels + '. ' + changed.join('. ') + '.';
  }
  cached.set(trial,result);
  return result;
}

// A record is one finding for five named patients. A disputed record has two
// possible label assignments. Both are built from the same bedside readings.
import { PATIENTS, PATIENT_BY_ID } from './roster.js';
import { shuffle, pick, createRng } from './case-layout.js';
import { findMinimalCoupledSystem } from './case-logic.js';
import { drawWardPanel, disputedWardFilings } from './clinical-evidence.js';
import { clinicalForm } from './clinical-forms.js';
import { getReasoningType, REASONING_TYPE_LIST, getClinicalPhase } from './reasoning-types.js';

const BAY_ORDER = new Map(PATIENTS.map((p, i) => [p.id, i]));
const LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function makeRecords(c, rng, tier, active) {
  const ids = shuffle(rng, PATIENTS.map(p => p.id));
  const oneCall = tier.rank < 3;
  const shortlist = [];
  const records = [];

  for (let wing = 0; wing < (oneCall ? 1 : 2); wing++) {
    const size = oneCall ? 10 : 5;
    const shortlistSize = oneCall ? 4 : tier.rank === 3 ? 3 : size;
    const panel = drawWardPanel(c, rng, size, shortlistSize, tier.rank > 1);
    const version = pick(rng, panel.variants);
    const disputed = active.filter(i => Math.floor(i / 3) === wing).map(i => i % 3);
    const alts = disputed.length ? disputedWardFilings(c, version, disputed, rng) : {};
    const shortlisted = new Set(panel.shortlist);
    const inOrder = shuffle(rng, panel.shortlist);
    const outOrder = shuffle(rng, version.rows.map((_, i) => i).filter(i => !shortlisted.has(i)));
    // In single-call tiers, divide eligible patients evenly between the wings.
    const order = oneCall
      ? [...shuffle(rng, [...inOrder.slice(0, 2), ...outOrder.slice(0, 3)]),
         ...shuffle(rng, [...inOrder.slice(2), ...outOrder.slice(3)])]
      : shuffle(rng, [...inOrder, ...outOrder]);
    const patients = new Map(order.map((row, i) => [row, ids[5 * wing + i]]));
    shortlist.push(...inOrder.map(i => patients.get(i)));

    for (let start = 0; start < size; start += 5) {
      const siteIdx = oneCall ? start / 5 : wing;
      const local = order.slice(start, start + 5);
      for (const [field, label] of c.fields.entries()) {
        const index = field + siteIdx * 3;
        const filed = tier.rank === 1
          ? local.slice().sort((a,b) => BAY_ORDER.get(patients.get(a)) - BAY_ORDER.get(patients.get(b)))
          : shuffle(rng, local);
        const readings = filed.map(i => ({ id: patients.get(i), value: version.rows[i].values[field] }));
        // Reassign the SAME readings. This particular rival can win uniquely with
        // the other two charts untouched; a disputed label can change a real call.
        const alternate = alts[field] ? filed.map(i => ({
          id: patients.get(i), value: version.rows[alts[field][i]].values[field],
        })) : readings;
        records.push({
          index, channelId: LABELS[index], label, shortLabel: LABELS[index], siteIdx,
          site: siteIdx ? 'West' : 'East', timeRank: field,
          shown: readings, alternate, disputed: false,
        });
      }
    }
  }
  return { records, shortlist: shuffle(rng, shortlist) };
}

export function scoreClinicalRecords(c, records, mask) {
  const values = new Map();
  for (const r of records) {
    const readings = (mask & (1 << r.index)) ? r.shown : r.alternate;
    for (const { id, value } of readings) {
      if (!values.has(id)) values.set(id, { id, wing: r.siteIdx, values: [] });
      values.get(id).values[r.index % 3] = value;
    }
  }
  return Array.from(values.values(), row => ({
    ...row, score: Number(c.score(...row.values)), possible: !c.valid || c.valid(...row.values),
  })).sort((a,b) => b.score - a.score || BAY_ORDER.get(a.id) - BAY_ORDER.get(b.id));
}

function bestPerWing(ranks) {
  return [0, 1].map(i => ranks.find(r => r.wing === i).id).sort();
}

export function formatWardCheck(clause, confirmed = false) {
  const {aIdx, bIdx, aNeg, bNeg, opId} = clause;
  const a = LABELS[aIdx], b = (confirmed ? 'confirmed ' : '') + LABELS[bIdx];
  const lhs = a + (aNeg ? ' is swapped' : ' is correct');
  const rhs = b + (bNeg ? ' is swapped' : ' is correct');
  const wording = {
    eq:   ['=', a + ' matches ' + b + '.'],
    neq:  ['≠', a + ' differs from ' + b + '.'],
    imp:  ['⇒', 'If ' + lhs + ', ' + rhs + '.'],
    or:   ['or', lhs + ' or ' + rhs + ', or both.'],
    nand: ['not both', 'Rule out ' + a + (aNeg ? ' swapped' : ' correct') + ' with ' + b + (bNeg ? ' swapped.' : ' correct.')],
  };
  const [symbol, text] = wording[opId];
  return {aIdx,bIdx,aNeg,bNeg,opId,symbol,text};
}

function coupledChecks(c, rng, records, active, truth) {
  const targetKey = bestPerWing(scoreClinicalRecords(c, records, truth)).join(',');
  let alternatives = 0n, trueSubWorld = 0;
  for (let sub = 0; sub < 1 << active.length; sub++) {
    let world = 63;
    active.forEach((id, bit) => { if (!(sub & (1 << bit))) world &= ~(1 << id); });
    if (world === truth) { trueSubWorld = sub; continue; }
    const rows = scoreClinicalRecords(c, records, world);
    const unambiguous = [0, 1].every(wing => {
      const peers = rows.filter(r => r.wing === wing);
      return peers[0].score > peers[1].score;
    });
    if (unambiguous && rows.every(r => r.possible) && bestPerWing(rows).join(',') !== targetKey) {
      alternatives |= 1n << BigInt(sub);
    }
  }
  if (!alternatives) return null;
  const pairs = active.map((id, i) => [id, active[(i + 1) % active.length]]);
  const chosen = findMinimalCoupledSystem(rng, pairs, truth, active, trueSubWorld,
    alternatives, active.length === 6 ? 3 : 2);
  return chosen ? shuffle(rng, chosen).map(clause => formatWardCheck(clause)) : null;
}

function prepareChart(c, tier, rng) {
  const active = shuffle(rng, [0,1,2,3,4,5]).slice(0, tier.disputed);
  const { records, shortlist } = makeRecords(c, rng, tier, active);
  let truth = 63;
  for (const i of active) {
    const r = records[i];
    r.disputed = true;
    if (rng() < 0.5) {
      truth ^= 1 << i;
      [r.shown, r.alternate] = [r.alternate, r.shown];
    }
  }
  if (!active.length) return { records, shortlist, truth, checks: [] };
  if (active.length === 1) {
    const i = active[0], j = pick(rng, records.filter(r => !r.disputed)).index;
    const holds = Boolean(truth & (1 << i));
    const check = formatWardCheck({
      aIdx: i, bIdx: j, aNeg: false, bNeg: false, opId: holds ? 'eq' : 'neq',
    }, true);
    return { records, shortlist, truth, checks: [check] };
  }
  const checks = coupledChecks(c, rng, records, active, truth);
  return checks ? { records, shortlist, truth, checks } : null;
}

// This independent draw sequence is exercised for every form and tier. It gives
// every gameplay seed a known-good continuation, including rare coupled boards.
export function reserveWardChart(c, tier) {
  const rng = createRng(424242 + c.number + 1009 * (c.formIndex ?? 0));
  for (let i = 0; i < 128; i++) {
    const chart = prepareChart(c, tier, rng);
    if (chart) return chart;
  }
  throw new Error('No verified chart for ' + c.title + ' at ' + tier.label);
}

export function generateWardCase(c, family, tier, rng, seed) {
  let chart;
  for (let i = 0; !chart && i < 8; i++) chart = prepareChart(c, tier, rng);
  chart ??= reserveWardChart(c, tier);
  const {records,shortlist,truth,checks} = chart;
  const filing = tier.rank === 1 ? records : shuffle(rng, records);
  filing.forEach((record, index) => { record.filingOrder = index; });
  const ranks = scoreClinicalRecords(c, records, truth);
  const targets = tier.rank < 3 ? [ranks[0].id] : bestPerWing(ranks);
  const winnerRows = targets.map(id => ranks.find(row => row.id === id));
  const rivals = ranks.filter(row => !targets.includes(row.id));
  const rival = tier.rank < 3 ? rivals[0] : rivals.find(r => r.wing === winnerRows[0].wing);
  const name = id => PATIENT_BY_ID[id].name;
  const proof = winnerRows.map(r => name(r.id) + ': ' + c.explain(...r.values)).join(' ');
  const partner = tier.disputed ? (family.number === 72 ? 17 : 72) : c.partner;
  return {
    id:`${tier.id}-${family.id}-${seed}`, tierId:tier.id, tierRank:tier.rank, tierLabel:tier.label,
    formIndex:c.formIndex ?? 0, familyId:family.id, reasoningType:family.reasoningType, reasoningMeta:getReasoningType(family.reasoningType),
    phase:family.phase, phaseMeta:getClinicalPhase(family.phase), scenario:{title:c.title},
    order:c.question, detail:tier.rank < 3 ? 'One across both wings.' : 'One per wing.',
    records, trueWorldMask:truth, crossChecks:checks, targets,
    shortlist,
    explanation:{ proof, term:c.term, rival:{patientId:rival.id,patientName:name(rival.id),reason:c.explain(...rival.values)},
      decisiveChannels:records.filter(r => r.disputed).map(r => r.channelId),
      partner:REASONING_TYPE_LIST.find(t => t.number === partner)?.shortName },
  };
}

// Explain the readings the learner actually selected, from the resolved charts.
export function wardRival(trial, patientId) {
  if (!patientId || !PATIENT_BY_ID[patientId]) return trial.explanation.rival;
  const c = clinicalForm(trial.reasoningMeta.number, trial.formIndex);
  const row = scoreClinicalRecords(c, trial.records, trial.trueWorldMask).find(r => r.id === patientId);
  if (!row) return trial.explanation.rival;
  return { patientId, patientName: PATIENT_BY_ID[patientId].name, reason: c.explain(...row.values) };
}

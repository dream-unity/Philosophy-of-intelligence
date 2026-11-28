// A record is one finding for five named patients. A disputed record has two
// possible label assignments. Both are built from the same bedside readings.
import { PATIENTS, PATIENT_BY_ID } from './roster.js';
import { shuffle, pick, createRng } from './case-layout.js';
import { findMinimalCoupledSystem } from './case-logic.js';
import { drawGroup } from './clinical-evidence.js';
import { getReasoningType, REASONING_TYPE_LIST, getClinicalPhase } from './reasoning-types.js';

const BAY_ORDER = new Map(PATIENTS.map((p, i) => [p.id, i]));
const LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function makeRecords(c, rng, rank) {
  const ids = shuffle(rng, PATIENTS.map(p => p.id));
  const active = drawGroup(c, rng, rank < 3 ? 10 : 5, rank >= 2);
  const all = rank < 3 ? shuffle(rng, active.rows) : active.rows;
  const groups = rank < 3
    ? [all.slice(0, 5), all.slice(5)]
    : [all, drawGroup(c, rng, 5).rows];
  return groups.flatMap((group, wing) => {
    const patients = ids.slice(wing * 5, wing * 5 + 5);
    return c.fields.map((label, field) => {
      const index = field + wing * 3;
      const readings = group.map((p, i) => ({ id: patients[i], value: p.values[field] }));
      const ordered = rank === 1 ? readings.slice().sort((a,b) => BAY_ORDER.get(a.id) - BAY_ORDER.get(b.id)) : shuffle(rng, readings);
      // Mix the other labels too: intersecting a succession of named swaps
      // would otherwise identify the most important bay without reading any finding.
      const rest = shuffle(rng, [1, 2, 3, 4].filter(i => i !== 1 + field));
      const permutation = [0, 1, 2, 3, 4];
      permutation[0] = 1 + field;
      permutation[1 + field] = 0;
      rest.forEach((i, j) => { permutation[i] = rest[(j + 1) % rest.length]; });
      const alt = ordered.map(x => ({ ...x, value: readings[permutation[patients.indexOf(x.id)]].value }));
      return {
        index, channelId: LABELS[index], label, shortLabel: LABELS[index], siteIdx: wing,
        site: wing ? 'West' : 'East', timeRank: field,
        shown: ordered, alternate: alt, disputed: false,
      };
    });
  });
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

function printedCheck(clause) {
  const {aIdx, bIdx, aNeg, bNeg, opId} = clause;
  const a = LABELS[aIdx], b = LABELS[bIdx];
  const lhs = a + (aNeg ? ' was swapped' : ' is correct');
  const rhs = b + (bNeg ? ' was swapped' : ' is correct');
  const wording = {
    eq:   ['=', a + ' and ' + b + ' have matching label status.'],
    neq:  ['≠', 'Exactly one of ' + a + ' and ' + b + ' was swapped.'],
    imp:  ['⇒', 'If ' + lhs + ', then ' + rhs + '.'],
    or:   ['or', lhs + ' or ' + rhs + ' (possibly both).'],
    nand: ['not both', 'Cannot both hold: ' + lhs + ', ' + rhs + '.'],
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
    if (rows.every(r => r.possible) && bestPerWing(rows).join(',') !== targetKey) {
      alternatives |= 1n << BigInt(sub);
    }
  }
  if (!alternatives) return null;
  const pairs = active.map((id, i) => [id, active[(i + 1) % active.length]]);
  const chosen = findMinimalCoupledSystem(rng, pairs, truth, active, trueSubWorld,
    alternatives, active.length === 6 ? 3 : 2);
  return chosen ? shuffle(rng, chosen).map(printedCheck) : null;
}

function prepareChart(c, tier, rng) {
  const records = makeRecords(c, rng, tier.rank);
  const active = shuffle(rng, [0,1,2,3,4,5]).slice(0, tier.disputed);
  let truth = 63;
  for (const i of active) {
    const r = records[i];
    r.disputed = true;
    if (rng() < 0.5) {
      truth ^= 1 << i;
      [r.shown, r.alternate] = [r.alternate, r.shown];
    }
  }
  if (!active.length) return { records, truth, checks: [] };
  if (active.length === 1) {
    const i = active[0], j = pick(rng, records.filter(r => !r.disputed)).index;
    const holds = Boolean(truth & (1 << i));
    return { records, truth, checks: [{ aIdx:i,bIdx:j,aNeg:false,bNeg:false,
      opId:holds?'eq':'neq',symbol:holds?'=':'≠',
      text:`${LABELS[i]} and confirmed ${LABELS[j]} have ${holds?'matching':'opposite'} label status.` }] };
  }
  const checks = coupledChecks(c, rng, records, active, truth);
  return checks ? { records, truth, checks } : null;
}

export function generateWardCase(c, family, tier, rng, seed) {
  let chart;
  // The reserve sequence is regression-tested for every case and tier.
  const reserve = createRng(424242 + c.number);
  for (let i = 0; !chart && i < 40; i++) {
    chart = prepareChart(c, tier, i < 12 ? rng : reserve);
  }
  if (!chart) throw new Error('No verified chart for ' + c.title + ' at ' + tier.label);
  const {records,truth,checks} = chart;
  const filing = tier.rank === 1 ? records : shuffle(rng, records);
  filing.forEach((record, index) => { record.filingOrder = index; });
  const ranks = scoreClinicalRecords(c, records, truth);
  const targets = tier.rank < 3 ? [ranks[0].id] : bestPerWing(ranks);
  const winnerRows = targets.map(id => ranks.find(row => row.id === id));
  const rivals = ranks.filter(row => !targets.includes(row.id));
  const rival = tier.rank < 3 ? rivals[0] : rivals.find(r => r.wing === winnerRows[0].wing);
  const name = id => PATIENT_BY_ID[id].name;
  const proof = winnerRows.map(r => name(r.id) + ': ' + c.explain(...r.values)).join(' ');
  // A shortlist still needs real near misses. With two calls, include competing
  // patients from BOTH wings so a lone highlighted bay never gives away a call.
  const shortlist = [...targets];
  const axisOrder = shuffle(rng, [0, 1, 2]);
  for (const [wingIndex, winner] of winnerRows.entries()) {
    const pool = rivals.filter(r => targets.length === 1 || r.wing === winner.wing);
    const axes = targets.length === 1 ? axisOrder : axisOrder.slice(wingIndex, wingIndex + 2);
    for (const axis of axes) {
      const close = pool.filter(r => r.values[axis] !== winner.values[axis] &&
        r.values.every((v, i) => i === axis || v === winner.values[i]));
      shortlist.push(pick(rng, close).id);
    }
  }
  const partner = tier.disputed ? (family.number === 72 ? 17 : 72) : c.partner;
  return {
    id:`${tier.id}-${family.id}-${seed}`, tierId:tier.id, tierRank:tier.rank, tierLabel:tier.label,
    familyId:family.id, reasoningType:family.reasoningType, reasoningMeta:getReasoningType(family.reasoningType),
    phase:family.phase, phaseMeta:getClinicalPhase(family.phase), scenario:{title:c.title},
    order:c.question, detail:tier.rank < 3 ? 'One patient across both wings.' : tier.disputed ? 'One per wing. Ties go to the lower bay number.' : 'One patient per wing.',
    records, trueWorldMask:truth, crossChecks:checks, targets,
    shortlist:shuffle(rng, shortlist),
    explanation:{ proof, term:c.term, rival:{patientId:rival.id,patientName:name(rival.id),reason:c.explain(...rival.values)},
      decisiveChannels:records.filter(r => r.disputed).map(r => r.channelId),
      partner:REASONING_TYPE_LIST.find(t => t.number === partner)?.shortName },
  };
}

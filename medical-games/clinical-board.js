// A record is one finding for five named patients. A disputed record has two
// possible label assignments. Both are built from the same bedside readings.
import { PATIENTS, PATIENT_BY_ID } from './roster.js';
import { shuffle, pick, createRng } from './case-layout.js';
import { findWardRelations } from './case-logic.js';
import { drawWardPanel, disputedWardFilings, wardPivotProfiles, wardLabelOrders } from './clinical-evidence.js';
import { clinicalForm } from './clinical-forms.js';
import { getReasoningType, REASONING_TYPE_LIST, getClinicalPhase } from './reasoning-types.js';
import { WING_COUPLED_BY_ID, scoreCoupledRecords, generateCoupledWardCase } from './wing-coupled.js';

const BAY_ORDER = new Map(PATIENTS.map((p, i) => [p.id, i]));
const LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function makeRecords(c, rng, tier, active) {
  const ids = shuffle(rng, PATIENTS.map(p => p.id));
  const oneCall = tier.rank < 3;
  const shortlist = [];
  const records = [];
  let firstWing;

  for (let wing = 0; wing < (oneCall ? 1 : 2); wing++) {
    const size = oneCall ? 10 : 5;
    const shortlistSize = oneCall ? 4 : tier.rank === 3 ? 3 : size;
    const panel = drawWardPanel(c, rng, size, shortlistSize, tier.rank > 1, tier.rank, tier.rank === 3 ? firstWing : undefined);
    const version = pick(rng, panel.variants);
    firstWing ??= version;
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
  const {aIdx,bIdx,cIdx,opId} = clause;
  const a = LABELS[aIdx], b = LABELS[bIdx];
  let text;
  if (opId === 'observation') {
    const first = PATIENT_BY_ID[clause.patient].name;
    if (clause.relation === 'value') text = a + ': ' + first + ' = ' + clause.value + '.';
    else {
      const other = PATIENT_BY_ID[clause.peer].name;
      if (clause.relation === 'more') text = a + ': ' + first + ' > ' + other + '.';
      else text = a + ': ' + first + ',' + other + (clause.relation === 'same' ? ' match.' : ' differ.');
    }
  } else if (cIdx !== undefined) {
    const meanings = {odd:'odd swaps.', even:'even swaps.', mostCorrect:'most correct.', mostSwapped:'most swapped.'};
    text = [a,b,LABELS[cIdx]].join(',') + ': ' + meanings[opId];
  } else if (opId === 'eq' || opId === 'neq') {
    text = confirmed ? a + (opId === 'eq' ? ' matches confirmed ' : ' differs from confirmed ') + b + '.'
      : a + ',' + b + (opId === 'eq' ? ' match.' : ' differ.');
  } else {
    // Retained for older callers that format an existing two-input ward clue.
    const lhs = a + (clause.aNeg ? ' is swapped' : ' is correct');
    const rhs = b + (clause.bNeg ? ' is swapped' : ' is correct');
    if (opId === 'imp') text = 'If ' + lhs + ', ' + rhs + '.';
    if (opId === 'or') text = lhs + ' or ' + rhs + ', or both.';
    if (opId === 'nand') text = 'Rule out ' + a + (clause.aNeg ? ' swapped' : ' correct') +
      ' with ' + b + (clause.bNeg ? ' swapped.' : ' correct.');
  }
  return {...clause, symbol:'', text};
}

// An independently identified patient's observation settles a real label
// dispute. Prefer a relation between two readings when both filings distinguish it.
function bedsideCorroboration(record, truth, winner, rng, required = false) {
  const matchesPrinted = Boolean(truth & (1 << record.index));
  const actual = matchesPrinted ? record.shown : record.alternate;
  const other = matchesPrinted ? record.alternate : record.shown;
  const pairs = [], single = [];
  for (let i = 0; i < actual.length; i++) {
    const {id:patient, value} = actual[i];
    if (value !== other[i].value) single.push({relation:'value', patient, value});
    for (let j = 0; j < i; j++) {
      const peer = actual[j].id, v = actual[j].value;
      if ((value === v) !== (other[i].value === other[j].value)) {
        pairs.push({relation:value === v ? 'same' : 'different', patient, peer});
      }
      if (typeof value === 'number' && typeof v === 'number' && value !== v) {
        const high = value > v ? i : j, low = high === i ? j : i;
        if (other[high].value <= other[low].value) {
          pairs.push({relation:'more', patient:actual[high].id, peer:actual[low].id});
        }
      }
    }
  }
  // Reading a name in corroboration must not make that name a better guess.
  // For each printable relation we need a witness for every possible role:
  // the clinical winner is first, second, or one of the unmentioned patients.
  const groups = new Map();
  const reversed = pairs.filter(p => p.relation !== 'more').map(p => ({...p, patient:p.peer, peer:p.patient}));
  for (const option of [...single, ...pairs, ...reversed]) {
    if (!groups.has(option.relation)) groups.set(option.relation, [[], [], []]);
    const position = option.patient === winner ? 0 : option.peer === winner ? 1 : 2;
    groups.get(option.relation)[position].push(option);
  }
  const usable = [...groups].filter(([relation, roles]) =>
    roles[0].length && roles[2].length && (relation === 'value' || roles[1].length));
  if (!usable.length) {
    if (!required) return null;
    return formatWardCheck({aIdx:record.index, opId:'observation', matchesPrinted, ...pick(rng, single)});
  }
  const comparisons = usable.filter(([relation]) => relation !== 'value');
  const singleValue = usable.filter(([relation]) => relation === 'value');
  const pairPreferred = comparisons.length && (!singleValue.length || rng() < .75);
  const [relation, roles] = pick(rng, pairPreferred ? comparisons : singleValue);
  const role = Math.floor(rng() * actual.length);
  const position = role === 0 ? 0 : role === 1 && relation !== 'value' ? 1 : 2;
  return formatWardCheck({aIdx:record.index, opId:'observation', matchesPrinted, ...pick(rng, roles[position])});
}

const pivotKeys = new WeakMap();
function profileKeys(c) {
  if (!pivotKeys.has(c)) {
    pivotKeys.set(c, new Set(wardPivotProfiles(c).map(row => JSON.stringify(row.values))));
  }
  return pivotKeys.get(c);
}

// Evaluate each wing at most eight times even when all six charts are disputed.
// Like the actual generated board, each alternative must contain five genuinely
// different patients and an outright, clinically possible winner.
function wingCall(c, records, mask, requireDistinct = true) {
  const ranked = scoreClinicalRecords(c, records, mask);
  if (!ranked.every(r => r.possible) || ranked[0].score === ranked[1].score) return null;
  const keys = ranked.map(r => JSON.stringify(r.values));
  const distinct = new Set(keys).size === ranked.length;
  if (requireDistinct && !distinct) return null;
  return {id:ranked[0].id, distinct, sensitive:profileKeys(c).has(keys[0])};
}

// Keep the first ten patients and all their readings. Only the assignment of
// the same five observations in the disputed chart's alternative can change.
function attendingCheck(c, records, record, truth, rng) {
  const wing = records.filter(r => r.siteIdx === record.siteIdx);
  const winner = scoreClinicalRecords(c, wing, truth)[0].id;
  const held = Boolean(truth & (1 << record.index));
  const actual = held ? record.shown : record.alternate;
  const alternative = held ? 'alternate' : 'shown';
  const original = record[alternative];
  let best = original, bestCheck, bestQuality = -1;
  const seen = new Set();
  for (const order of [null, ...shuffle(rng, wardLabelOrders)]) {
    const readings = order ? actual.map((r, i) => ({id:r.id, value:actual[order[i]].value})) : original;
    const key = JSON.stringify(readings.map(r => r.value));
    if (seen.has(key)) continue;
    seen.add(key);
    record[alternative] = readings;
    const rival = wingCall(c, wing, truth ^ (1 << record.index), false);
    if (!rival || rival.id === winner) continue;
    const check = bedsideCorroboration(record, truth, winner, rng);
    const quality = Number(rival.distinct) * 4 + Number(rival.sensitive) * 2 + Number(Boolean(check));
    if (quality > bestQuality) { best = readings; bestCheck = check; bestQuality = quality; }
    if (quality === 7) break;
  }
  record[alternative] = best;
  return bestCheck ?? bedsideCorroboration(record, truth, winner, rng, true);
}

function coupledChecks(c, rng, records, active, truth) {
  const wings = [0,1].map(wing => {
    const charts = records.filter(r => r.siteIdx === wing);
    const confirmed = charts.reduce((bits, r) => r.disputed ? bits : bits | (1 << (r.index % 3)), 0);
    return Array.from({length:8}, (_, filing) => (filing & confirmed) === confirmed
      ? wingCall(c, charts, filing << (3 * wing)) : null);
  });
  const actual = [wings[0][truth & 7], wings[1][truth >> 3]];
  if (actual.some(call => !call)) return null;
  let alternatives = 0n, preferred = 0n, trueSubWorld = 0;
  for (let sub = 0; sub < 1 << active.length; sub++) {
    let world = 63;
    active.forEach((id, bit) => { if (!(sub & (1 << bit))) world &= ~(1 << id); });
    if (world === truth) { trueSubWorld = sub; continue; }
    const east = wings[0][world & 7], west = wings[1][world >> 3];
    if (!east || !west || (east.id === actual[0].id && west.id === actual[1].id)) continue;
    const bit = 1n << BigInt(sub);
    alternatives |= bit;
    if (east.sensitive && west.sensitive) preferred |= bit;
  }
  if (!alternatives) return null;
  const chosen = findWardRelations(rng, active, trueSubWorld, alternatives, preferred);
  return chosen ? shuffle(rng, chosen).map(clause => formatWardCheck(clause)) : null;
}

function prepareChart(c, tier, rng) {
  const all = shuffle(rng, [0,1,2,3,4,5]);
  const active = all.slice(0, tier.disputed);
  if (tier.disputed === 3 && active.every(i => Math.floor(i / 3) === Math.floor(active[0] / 3))) {
    active[2] = all[3];
  }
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
    // The previous confirmed-chart anchor consumed one draw after the roster.
    const clueRng = createRng(Math.floor(rng() * 2 ** 32));
    const check = attendingCheck(c, records, records[active[0]], truth, clueRng);
    return { records, shortlist, truth, checks:[check] };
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

export function generateWardCase(c, family, tier, rng, seed, { coupledModel = null } = {}) {
  if (coupledModel && tier.rank >= 2) {
    const coupled = generateCoupledWardCase(coupledModel, family, tier, rng, seed, formatWardCheck);
    if (coupled) return coupled;
  }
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
  const basePartner = REASONING_TYPE_LIST.find(t => t.number === c.partner)?.shortName;
  const checkPartnerNum = tier.disputed === 1 ? (family.number === 72 ? 17 : 72) : (tier.disputed > 1 ? (family.number === 44 ? 17 : 44) : null);
  const checkPartner = checkPartnerNum ? REASONING_TYPE_LIST.find(t => t.number === checkPartnerNum)?.shortName : null;
  const partnerLabel = [basePartner, checkPartner].filter((v, i, arr) => v && arr.indexOf(v) === i).join(' + ') || undefined;
  return {
    id:`${tier.id}-${family.id}-${seed}`, tierId:tier.id, tierRank:tier.rank, tierLabel:tier.label,
    formIndex:c.formIndex ?? 0, familyId:family.id, reasoningType:family.reasoningType, reasoningMeta:getReasoningType(family.reasoningType),
    phase:family.phase, phaseMeta:getClinicalPhase(family.phase), scenario:{title:c.title},
    order:c.question, detail:tier.rank < 3 ? 'One across both wings.' : 'One per wing.',
    records, trueWorldMask:truth, crossChecks:checks, targets,
    shortlist,
    explanation:{ proof, term:c.term, rival:{patientId:rival.id,patientName:name(rival.id),reason:c.explain(...rival.values)},
      decisiveChannels:records.filter(r => r.disputed).map(r => r.channelId),
      partner:partnerLabel },
  };
}

// Explain the readings the learner actually selected, from the resolved charts.
export function wardRival(trial, patientId) {
  if (!patientId || !PATIENT_BY_ID[patientId]) return trial.explanation.rival;
  if (trial.coupledId && WING_COUPLED_BY_ID[trial.coupledId]) {
    if (trial.partnerVeto?.vetoReasons?.[patientId]) {
      return { patientId, patientName: PATIENT_BY_ID[patientId].name, reason: trial.partnerVeto.vetoReasons[patientId] };
    }
    const model = WING_COUPLED_BY_ID[trial.coupledId];
    const row = scoreCoupledRecords(model, trial.records, trial.trueWorldMask, trial.partnerVeto)?.find(r => r.id === patientId);
    if (!row) return trial.explanation.rival;
    return { patientId, patientName: PATIENT_BY_ID[patientId].name, reason: row.reason };
  }
  const c = clinicalForm(trial.reasoningMeta.number, trial.formIndex);
  const row = scoreClinicalRecords(c, trial.records, trial.trueWorldMask).find(r => r.id === patientId);
  if (!row) return trial.explanation.rival;
  return { patientId, patientName: PATIENT_BY_ID[patientId].name, reason: c.explain(...row.values) };
}

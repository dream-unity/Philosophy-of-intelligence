// True Cross-Patient Wing-Coupled Clinical Models for Tiers 3-6.
// Unlike row-independent charts, every wing-coupled case evaluates all 5 patients
// in a wing together (Mill's Method of Difference, Pareto dominance, scarce-blood
// counterfactual reserve, shared ventilator/OR bottlenecks, wing sensor calibration,
// outbreak zone chains, and donor compatibility). Fully compatible with T4-T6
// disputed chart swaps and ternary cross-checks.
import { PATIENTS, PATIENT_BY_ID } from './roster.js';
import { shuffle, pick, createRng } from './case-layout.js';
import { findWardRelations } from './case-logic.js';
import { wardLabelOrders } from './clinical-evidence.js';
import { getReasoningType, REASONING_TYPE_LIST, getClinicalPhase } from './reasoning-types.js';
import { EXTRA_WING_COUPLED_MODELS } from './wing-coupled-extra.js';
import { EXTRA_WING_COUPLED_MODELS_2 } from './wing-coupled-extra2.js';

const BAY_ORDER = new Map(PATIENTS.map((p, i) => [p.id, i]));
const LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function donorMatches(donorType, recipientType) {
  if (donorType === 'O') return true;
  if (donorType === 'AB') return recipientType === 'AB';
  return recipientType === donorType || recipientType === 'AB';
}

function medianOf(nums) {
  const s = nums.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function uniqueIntersection(pairs) {
  if (!pairs.length) return null;
  let shared = [...pairs[0]];
  for (const p of pairs.slice(1)) {
    shared = shared.filter(ch => p.includes(ch));
  }
  return shared.length === 1 ? shared[0] : null;
}

export const WING_COUPLED_MODELS = Object.freeze([
  {
    id: 'coupled-mills-toxin',
    number: 3,
    partner: 54,
    domain: 'neuro-tox',
    title: 'Shared-toxin outbreak',
    question: 'One toxin (poison) appears in every Toxic bay. Which Watch bay carries that culprit at highest dose?',
    fields: ['Agents', 'State', 'Dose'],
    term: 'Mill’s Method of Difference isolates the sole agent shared across every toxic exposure in the wing before prioritizing unflagged bays.',
    buildWing(rng) {
      const agents = shuffle(rng, ['A', 'B', 'C', 'D', 'E']);
      const [x, y, z, w, v] = agents;
      const doses = shuffle(rng, [4, 6, 8, 9, 11]);
      // Ensure non-culprit Watch bay can hold the highest dose so single-column max fails.
      const sorted = doses.slice().sort((a, b) => a - b);
      const combos = [
        [x + y, 'Toxic', sorted[1]],
        [x + z, 'Toxic', sorted[2]],
        [x + w, 'Watch', sorted[3]], // winner
        [x + v, 'Watch', sorted[0]], // same culprit, lower dose
        [y + w, 'Watch', sorted[4]], // distractor: highest dose, wrong agent
      ];
      return shuffle(rng, combos);
    },
    scoreWing(rows) {
      const toxics = rows.filter(r => r.values[1] === 'Toxic');
      if (toxics.length !== 2) return null;
      const culprit = uniqueIntersection(toxics.map(r => r.values[0]));
      if (!culprit) return null;
      return rows.map(r => {
        const [agents, state, dose] = r.values;
        const has = agents.includes(culprit);
        const score = state === 'Watch' && has ? dose : 0;
        const reason = state === 'Toxic'
          ? `Already Toxic (${agents}), establishing shared culprit ${culprit}.`
          : has
            ? `Watch bay carrying culprit ${culprit} (${agents}) at dose ${dose}.`
            : `Watch bay (${agents}) lacks wing culprit ${culprit}.`;
        return { ...r, score, possible: true, reason };
      });
    },
  },
  {
    id: 'coupled-sensor-offset',
    number: 5,
    partner: 58,
    domain: 'shock',
    title: 'Arterial cuff drift',
    question: 'Calib bay shows cuff vs true arterial BP (same offset for wing). Whose true BP falls furthest below floor?',
    fields: ['Role', 'Cuff mmHg', 'Ref/Floor'],
    term: 'A single calibrated arterial line reveals the systematic cuff offset shared by every monitor in the wing.',
    buildWing(rng) {
      const offset = pick(rng, [10, 14, 18, -10, -14]);
      const calibTrue = pick(rng, [88, 94, 100]);
      const calibCuff = calibTrue + offset;
      const floors = shuffle(rng, [84, 88, 92, 96]);
      const deficits = [12, 6, 2, -4];
      const shockRows = floors.map((fl, idx) => {
        const trueBp = fl - deficits[idx];
        return ['Shock', trueBp + offset, fl];
      });
      return shuffle(rng, [['Calib', calibCuff, calibTrue], ...shockRows]);
    },
    scoreWing(rows) {
      const calibs = rows.filter(r => r.values[0] === 'Calib');
      if (calibs.length !== 1) return null;
      const offset = calibs[0].values[1] - calibs[0].values[2];
      return rows.map(r => {
        const [role, cuff, ref] = r.values;
        if (role === 'Calib') {
          return { ...r, score: -999, possible: true, reason: `Calib reference: cuff ${cuff} vs true ${ref} gives wing offset ${offset >= 0 ? '+' : ''}${offset} mmHg.` };
        }
        const trueBp = cuff - offset;
        const deficit = ref - trueBp;
        return {
          ...r,
          score: deficit + 100,
          possible: true,
          reason: `Cuff ${cuff} minus wing offset (${offset >= 0 ? '+' : ''}${offset}) gives true BP ${trueBp} vs floor ${ref} (deficit ${deficit}).`,
        };
      });
    },
  },
  {
    id: 'coupled-batch-sepsis',
    number: 8,
    partner: 72,
    domain: 'autopsy-mm',
    title: 'Vial batch audit',
    question: 'One contaminated vial batch caused all Sepsis (blood infection) cases. Which Watch bay got it with least cover?',
    fields: ['Batch', 'Cover', 'Status'],
    term: 'Linking shared lot numbers across cases isolates the contaminated batch and exposes unprotected patients before sepsis develops.',
    buildWing(rng) {
      const batches = shuffle(rng, ['B1', 'B2', 'B3', 'B4']);
      const [bad, safe1, safe2] = batches;
      return shuffle(rng, [
        [bad, 'Half', 'Sepsis'],
        [bad, 'Full', 'Sepsis'],
        [bad, 'None', 'Watch'],   // winner
        [bad, 'Half', 'Watch'],   // same batch, better cover
        [safe1, 'None', 'Watch'], // no cover, safe batch
      ]);
    },
    scoreWing(rows) {
      const sepsis = rows.filter(r => r.values[2] === 'Sepsis');
      if (sepsis.length !== 2 || sepsis[0].values[0] !== sepsis[1].values[0]) return null;
      const culprit = sepsis[0].values[0];
      const rank = { None: 3, Half: 2, Full: 1 };
      return rows.map(r => {
        const [batch, cover, status] = r.values;
        const score = status === 'Watch' && batch === culprit ? rank[cover] : 0;
        const reason = status === 'Sepsis'
          ? `Confirmed Sepsis on batch ${batch}, implicating ${culprit}.`
          : batch === culprit
            ? `Watch bay received culprit batch ${culprit} with ${cover} antibiotic cover.`
            : `Watch bay received non-implicated batch ${batch}.`;
        return { ...r, score, possible: true, reason };
      });
    },
  },
  {
    id: 'coupled-outbreak-zone',
    number: 15,
    partner: 30,
    domain: 'triage',
    title: 'Index-case contagion',
    question: 'Exposure needs sharing the Index+ (source) bay’s Zone at/after Arrival h. Which Check bay was exposed earliest?',
    fields: ['Status', 'Zone', 'Arrival h'],
    term: 'Tracing an index patient across the ward bounds who could have been exposed in the same zone after arrival.',
    buildWing(rng) {
      const zones = shuffle(rng, ['Z1', 'Z2', 'Z3']);
      const [hot, cool1, cool2] = zones;
      const base = pick(rng, [2, 3, 4]);
      return shuffle(rng, [
        ['Index+', hot, base],
        ['Check', hot, base + 1],   // winner: earliest post-exposure in hot zone
        ['Check', hot, base + 3],   // later post-exposure
        ['Check', hot, base - 1],   // arrived BEFORE index
        ['Check', cool1, base],     // wrong zone
      ]);
    },
    scoreWing(rows) {
      const idx = rows.filter(r => r.values[0] === 'Index+');
      if (idx.length !== 1) return null;
      const hotZone = idx[0].values[1];
      const indexTime = idx[0].values[2];
      return rows.map(r => {
        const [status, zone, arr] = r.values;
        if (status === 'Index+') {
          return { ...r, score: -999, possible: true, reason: `Index+ case entered ${hotZone} at hour ${indexTime}.` };
        }
        const exposed = zone === hotZone && arr >= indexTime;
        const score = exposed ? 100 - arr : 0;
        const reason = exposed
          ? `Check bay entered ${zone} at hour ${arr} (at/after Index+ hour ${indexTime}).`
          : zone !== hotZone
            ? `Check bay in ${zone}, separate from Index+ zone ${hotZone}.`
            : `Check bay arrived at hour ${arr}, before Index+ (${indexTime}h).`;
        return { ...r, score, possible: true, reason };
      });
    },
  },
  {
    id: 'coupled-or-bottleneck',
    number: 20,
    partner: 30,
    domain: 'triage',
    title: 'Shared trauma theatre',
    question: 'One OR per wing: In-OR frees it at listed min. Which Queue misses bleed cap (OR+prep>cap) most?',
    fields: ['Status', 'End/Prep m', 'Bleed cap'],
    term: 'Shared surgical capacity couples every queued patient’s survival deadline to when the active operation finishes.',
    buildWing(rng) {
      const orEnd = pick(rng, [10, 12, 14]);
      return shuffle(rng, [
        ['In-OR', orEnd, 30],
        ['Queue', 8, orEnd + 2],   // misses by 6 (winner)
        ['Queue', 6, orEnd + 3],   // misses by 3
        ['Queue', 4, orEnd + 8],   // safe by 4
        ['Queue', 10, orEnd + 9],  // misses by 1
      ]);
    },
    scoreWing(rows) {
      const inOr = rows.filter(r => r.values[0] === 'In-OR');
      if (inOr.length !== 1) return null;
      const orEnd = inOr[0].values[1];
      return rows.map(r => {
        const [status, mins, cap] = r.values;
        if (status === 'In-OR') {
          return { ...r, score: -999, possible: true, reason: `Currently In-OR until minute ${orEnd}.` };
        }
        const finish = orEnd + mins;
        const breach = finish - cap;
        return {
          ...r,
          score: breach > 0 ? breach : 0,
          possible: true,
          reason: `OR frees at ${orEnd} + ${mins} min prep = ${finish} min vs bleed cap ${cap} min (${breach > 0 ? `breach +${breach}` : 'within cap'}).`,
        };
      });
    },
  },
  {
    id: 'coupled-median-lactate',
    number: 34,
    partner: 22,
    domain: 'shock',
    title: 'Wing lactate outlier',
    question: 'Flag under-resuscitated shock: lactate (acid) rise above wing median AND fluid below wing median. Whose rise is highest?',
    fields: ['Lactate', 'Prior', 'Fluid dL'],
    term: 'Comparing each patient against the wing’s median lactate rise and fluid volume exposes who is deteriorating despite receiving less fluid.',
    buildWing(rng) {
      // Distinct Lactate [11,10,13,9,4], Prior [3,7,6,5,2], Fluid [4,6,14,10,12]
      // Rises = [8, 3, 7, 4, 2] -> medRise = 4, medFluid = 10 -> bay 0 wins;
      // permuting any single field (Lactate, Prior, or Fluid) cleanly shifts the unique winner.
      const shift = pick(rng, [0, 1, 2]);
      const raw = [
        [11 + shift, 3 + shift, 4],
        [10 + shift, 7 + shift, 6],
        [13 + shift, 6 + shift, 14],
        [9 + shift, 5 + shift, 10],
        [4 + shift, 2 + shift, 12],
      ];
      return shuffle(rng, raw);
    },
    scoreWing(rows) {
      const rises = rows.map(r => r.values[0] - r.values[1]);
      const fluids = rows.map(r => r.values[2]);
      const medRise = medianOf(rises);
      const medFluid = medianOf(fluids);
      return rows.map((r, i) => {
        const rise = rises[i];
        const fluid = fluids[i];
        const qualifies = rise > medRise && fluid < medFluid;
        return {
          ...r,
          score: qualifies ? rise * 100 - fluid : 0,
          possible: true,
          reason: `Lactate rise +${rise} (wing median +${medRise}) with ${fluid} dL fluid (wing median ${medFluid} dL).`,
        };
      });
    },
  },
  {
    id: 'coupled-scarce-oneg',
    number: 43,
    partner: 38,
    domain: 'hemorrhage',
    title: 'Shared O-neg reserve',
    question: '6 O-neg (universal) units per wing; Arrest draws first. Which Shock fits left units, flipping <50%→≥50% highest?',
    fields: ['Status', 'Units', 'Base %'],
    term: 'Counterfactual triage allocates the remaining wing blood pool to flip a patient across the 50% viability threshold (+25% boost), rejecting both futile and already-viable bays.',
    buildWing(rng) {
      const arrestUnits = pick(rng, [2, 3]);
      const left = 6 - arrestUnits; // 3 or 4
      return shuffle(rng, [
        ['Arrest', arrestUnits, 20],
        ['Shock', left - 1, 40],  // flips 40 -> 65%, fits! (winner)
        ['Shock', left, 30],      // flips 30 -> 55%, fits (lower final)
        ['Shock', left + 1, 45],  // exceeds remaining wing reserve!
        ['Shock', 1, 55],         // already >= 50% without blood!
      ]);
    },
    scoreWing(rows) {
      const arrests = rows.filter(r => r.values[0] === 'Arrest');
      if (arrests.length !== 1) return null;
      const left = 6 - arrests[0].values[1];
      if (left <= 0) return null;
      return rows.map(r => {
        const [status, units, base] = r.values;
        if (status === 'Arrest') {
          return { ...r, score: -999, possible: true, reason: `Arrest protocol draws ${units} of 6 O-neg units, leaving ${left} units for the wing.` };
        }
        const boosted = base + 25;
        const flips = units <= left && base < 50 && boosted >= 50;
        const reason = units > left
          ? `Needs ${units} units, exceeding the ${left} remaining wing units.`
          : base >= 50
            ? `Already viable at ${base}% without scarce O-neg blood.`
            : boosted < 50
              ? `Even with +25% (${boosted}%), remains below 50% viability.`
              : `Fits remaining ${left} units and flips ${base}%→${boosted}%.`;
        return { ...r, score: flips ? boosted : 0, possible: true, reason };
      });
    },
  },
  {
    id: 'coupled-vent-handoff',
    number: 44,
    partner: 43,
    domain: 'airway',
    title: 'Ventilator handoff',
    question: 'Wean bay frees the wing’s spare ventilator (breathing machine) at listed min. Which Wait finishes setup with tightest margin?',
    fields: ['Status', 'Free/Setup', 'Crash m'],
    term: 'Coupled airway allocation requires matching each waiting patient’s crash deadline against when another bay actually frees the machine.',
    buildWing(rng) {
      const freeAt = pick(rng, [6, 8, 10]);
      return shuffle(rng, [
        ['Wean', freeAt, 40],
        ['Wait', 4, freeAt + 5],  // finishes freeAt+4, margin 1 (winner!)
        ['Wait', 3, freeAt + 7],  // margin 4
        ['Wait', 6, freeAt + 4],  // crashes before setup finishes!
        ['Wait', 2, freeAt + 9],  // margin 7
      ]);
    },
    scoreWing(rows) {
      const weans = rows.filter(r => r.values[0] === 'Wean');
      if (weans.length !== 1) return null;
      const freeAt = weans[0].values[1];
      return rows.map(r => {
        const [status, mins, crash] = r.values;
        if (status === 'Wean') {
          return { ...r, score: -999, possible: true, reason: `Wean bay frees the spare ventilator at minute ${freeAt}.` };
        }
        const ready = freeAt + mins;
        const margin = crash - ready;
        const score = margin >= 0 ? 100 - margin : 0;
        const reason = margin >= 0
          ? `Ready at ${freeAt}+${mins}=${ready} min vs crash ${crash} min (margin ${margin} min).`
          : `Ready at ${ready} min, missing crash deadline ${crash} min.`;
        return { ...r, score, possible: true, reason };
      });
    },
  },
  {
    id: 'coupled-donor-match',
    number: 54,
    partner: 61,
    domain: 'hemorrhage',
    title: 'Wing blood donor',
    question: 'O→all; A→A/AB; B→B/AB; AB→AB (blood match). Which Recipient accepts this wing’s Donor with highest need?',
    fields: ['Role', 'Type', 'Need'],
    term: 'Cross-matching couples the lone donor’s blood group to every recipient in the wing so incompatible high-need bays are safely ruled out.',
    buildWing(rng) {
      const donorType = pick(rng, ['A', 'B']);
      const oppType = donorType === 'A' ? 'B' : 'A';
      return shuffle(rng, [
        ['Donor', donorType, 3],
        ['Recip', donorType, 8],   // compatible, highest compatible need (winner)
        ['Recip', 'AB', 6],        // compatible, lower need
        ['Recip', oppType, 10],    // incompatible, highest raw need (trap!)
        ['Recip', 'O', 9],         // incompatible (O needs O only!)
      ]);
    },
    scoreWing(rows) {
      const donors = rows.filter(r => r.values[0] === 'Donor');
      if (donors.length !== 1) return null;
      const donorType = donors[0].values[1];
      return rows.map(r => {
        const [role, type, need] = r.values;
        if (role === 'Donor') {
          return { ...r, score: -999, possible: true, reason: `Wing Donor has blood type ${donorType}.` };
        }
        const compat = donorMatches(donorType, type);
        return {
          ...r,
          score: compat ? need : 0,
          possible: true,
          reason: compat
            ? `Type ${type} accepts wing Donor ${donorType}; clinical need ${need}.`
            : `Type ${type} cannot receive wing Donor ${donorType}.`,
        };
      });
    },
  },
  {
    id: 'coupled-oximeter-calib',
    number: 58,
    partner: 4,
    domain: 'airway',
    title: 'Pulse-ox calibration',
    question: 'ABG (blood gas) bay reveals the wing’s shared oximeter offset. Whose true O₂ falls furthest below Goal?',
    fields: ['Mode', 'Sensor %', 'ABG/Goal'],
    term: 'Calibrating the wing’s shared pulse oximeter against one simultaneous arterial blood gas separates true hypoxaemia from monitor drift.',
    buildWing(rng) {
      const offset = pick(rng, [4, 6, -4]);
      const abgTrue = pick(rng, [90, 92, 94]);
      const goals = shuffle(rng, [91, 93, 95, 97]);
      const deficits = [9, 5, 2, -3];
      const monRows = goals.map((g, i) => ['Mon', g - deficits[i] + offset, g]);
      return shuffle(rng, [['ABG', abgTrue + offset, abgTrue], ...monRows]);
    },
    scoreWing(rows) {
      const abgs = rows.filter(r => r.values[0] === 'ABG');
      if (abgs.length !== 1) return null;
      const offset = abgs[0].values[1] - abgs[0].values[2];
      return rows.map(r => {
        const [mode, sensor, target] = r.values;
        if (mode === 'ABG') {
          return { ...r, score: -999, possible: true, reason: `ABG bay: sensor ${sensor}% vs true ${target}% gives wing offset ${offset >= 0 ? '+' : ''}${offset}%.` };
        }
        const trueO2 = sensor - offset;
        const deficit = target - trueO2;
        return {
          ...r,
          score: deficit + 100,
          possible: true,
          reason: `Sensor ${sensor}% minus wing offset (${offset >= 0 ? '+' : ''}${offset}%) gives true O₂ ${trueO2}% vs goal ${target}% (deficit ${deficit}).`,
        };
      });
    },
  },
  {
    id: 'coupled-pareto-icu',
    number: 65,
    partner: 46,
    domain: 'family-ethics',
    title: 'Pareto ICU allocation',
    question: 'Only consenting bays qualify. One dominates another with ≥Need and ≥Gain (one strict). Who is the sole undominated bay?',
    fields: ['Need', 'Gain', 'Consent'],
    term: 'Pareto dominance compares every consenting patient against peers across both clinical need and expected survival gain.',
    buildWing(rng) {
      const shift = pick(rng, [0, 1]);
      return shuffle(rng, [
        [8 + shift, 8 + shift, 'Yes'], // winner: dominates all other Yes bays
        [6 + shift, 8 + shift, 'Yes'], // tied on Gain: swapping Need makes it sole Pareto winner
        [8 + shift, 6 + shift, 'Yes'], // tied on Need: swapping Gain makes it sole Pareto winner
        [5 + shift, 5 + shift, 'Yes'], // dominated by all three above
        [9 + shift, 9 + shift, 'No'],  // higher raw numbers, but refused ICU; swapping Consent makes it winner
      ]);
    },
    scoreWing(rows) {
      const consenting = rows.filter(r => r.values[2] === 'Yes');
      if (consenting.length < 2) return null;
      const undominated = consenting.filter(a => !consenting.some(b =>
        b !== a && b.values[0] >= a.values[0] && b.values[1] >= a.values[1]
        && (b.values[0] > a.values[0] || b.values[1] > a.values[1])
      ));
      if (undominated.length !== 1) return null;
      const sole = undominated[0];
      return rows.map(r => {
        const [need, gain, consent] = r.values;
        const isSole = r === sole;
        const reason = consent !== 'Yes'
          ? `Need ${need}, Gain ${gain}, but patient declined ICU consent.`
          : isSole
            ? `Sole undominated consenting bay (Need ${need}, Gain ${gain}).`
            : `Dominated by a consenting peer with at least Need ${need} and Gain ${gain}.`;
        return { ...r, score: isSole ? 1 : 0, possible: true, reason };
      });
    },
  },
  {
    id: 'coupled-arrhythmia-pair',
    number: 72,
    partner: 3,
    domain: 'neuro-tox',
    title: 'Arrhythmia drug screen',
    question: 'One shared drug triggered every Spikes (ECG rhythm alarm) bay. Which Quiet bay takes that drug with highest Risk?',
    fields: ['Drugs', 'ECG', 'Risk'],
    term: 'Cross-referencing active medication lists across symptomatic patients identifies the offending agent before asymptomatic bays arrest.',
    buildWing(rng) {
      const drugs = shuffle(rng, ['K', 'M', 'Q', 'T', 'V']);
      const [x, y, z, w, v] = drugs;
      const risks = shuffle(rng, [3, 5, 7, 8, 10]).sort((a, b) => a - b);
      return shuffle(rng, [
        [x + y, 'Spikes', risks[1]],
        [x + z, 'Spikes', risks[2]],
        [x + w, 'Quiet', risks[3]], // winner
        [x + v, 'Quiet', risks[0]], // culprit, lower risk
        [y + w, 'Quiet', risks[4]], // highest risk, no culprit
      ]);
    },
    scoreWing(rows) {
      const spikes = rows.filter(r => r.values[1] === 'Spikes');
      if (spikes.length !== 2) return null;
      const culprit = uniqueIntersection(spikes.map(r => r.values[0]));
      if (!culprit) return null;
      return rows.map(r => {
        const [drugs, ecg, risk] = r.values;
        const has = drugs.includes(culprit);
        const score = ecg === 'Quiet' && has ? risk : 0;
        const reason = ecg === 'Spikes'
          ? `Spikes on ${drugs}, isolating culprit drug ${culprit}.`
          : has
            ? `Quiet bay on culprit ${culprit} (${drugs}) with risk ${risk}.`
            : `Quiet bay (${drugs}) is not taking culprit ${culprit}.`;
        return { ...r, score, possible: true, reason };
      });
    },
  },
  ...EXTRA_WING_COUPLED_MODELS,
  ...EXTRA_WING_COUPLED_MODELS_2,
]);

export const WING_COUPLED_BY_ID = Object.freeze(
  Object.fromEntries(WING_COUPLED_MODELS.map(m => [m.id, m]))
);

export const WING_COUPLED_BY_NUMBER = Object.freeze(
  Object.fromEntries(WING_COUPLED_MODELS.map(m => [m.number, m]))
);

export function scoreCoupledRecords(model, records, mask) {
  const byWing = [new Map(), new Map()];
  for (const r of records) {
    const readings = (mask & (1 << r.index)) ? r.shown : r.alternate;
    const map = byWing[r.siteIdx];
    for (const { id, value } of readings) {
      if (!map.has(id)) map.set(id, { id, wing: r.siteIdx, values: [] });
      map.get(id).values[r.index % 3] = value;
    }
  }
  const all = [];
  for (const wing of [0, 1]) {
    if (!byWing[wing].size) continue;
    const rows = Array.from(byWing[wing].values());
    const scored = model.scoreWing(rows);
    if (!scored) return null;
    all.push(...scored);
  }
  return all.sort((a, b) => b.score - a.score || BAY_ORDER.get(a.id) - BAY_ORDER.get(b.id));
}

function coupledWingWinner(model, records, mask) {
  const ranked = scoreCoupledRecords(model, records, mask);
  if (!ranked || ranked.length < 2 || !ranked.every(r => r.possible)) return null;
  if (ranked[0].score === ranked[1].score || ranked[0].score <= 0) return null;
  const keys = ranked.map(r => JSON.stringify(r.values));
  if (new Set(keys).size !== ranked.length) return null;
  return { id: ranked[0].id, distinct: true, sensitive: true };
}

function coupledDisputedFilings(model, wingRows, fields, rng) {
  const trueRows = wingRows.map((values, i) => ({ id: i, wing: 0, values }));
  const baseScored = model.scoreWing(trueRows);
  if (!baseScored) return null;
  const baseRanked = baseScored.slice().sort((a, b) => b.score - a.score);
  if (baseRanked[0].score === baseRanked[1].score || baseRanked[0].score <= 0) return null;
  const trueWinner = baseRanked[0].id;

  const options = [0, 1, 2].map(f => {
    const seen = new Set();
    const usable = [];
    for (const order of shuffle(rng, wardLabelOrders)) {
      const key = order.map(i => wingRows[i][f]).join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      const altRows = wingRows.map((vals, i) => {
        const copy = vals.slice();
        copy[f] = wingRows[order[i]][f];
        return { id: i, wing: 0, values: copy };
      });
      const scored = model.scoreWing(altRows);
      if (!scored) continue;
      const ranked = scored.slice().sort((a, b) => b.score - a.score);
      if (ranked[0].score > 0 && ranked[0].score > ranked[1].score && ranked[0].id !== trueWinner) {
        usable.push(order);
        if (usable.length >= 16) break;
      }
    }
    return usable;
  });

  if (fields.some(f => !options[f].length)) return null;
  if (fields.length === 1) {
    return { [fields[0]]: pick(rng, options[fields[0]]) };
  }
  // When multiple fields in the same wing are disputed (T5/T6), choose a combination
  // whose joint masks yield multiple valid unique-winner worlds so ternary cross-checks succeed.
  let bestCombo = null;
  let bestValid = -1;
  const attempts = 28;
  for (let a = 0; a < attempts; a++) {
    const cand = {};
    for (const f of fields) cand[f] = pick(rng, options[f]);
    let validCount = 0;
    const winners = new Set();
    const totalMasks = 1 << fields.length;
    for (let m = 0; m < totalMasks; m++) {
      const rows = wingRows.map((vals, i) => {
        const copy = vals.slice();
        fields.forEach((f, bit) => {
          if (m & (1 << bit)) copy[f] = wingRows[cand[f][i]][f];
        });
        return { id: i, wing: 0, values: copy };
      });
      const keys = rows.map(r => JSON.stringify(r.values));
      if (new Set(keys).size !== rows.length) continue;
      const scored = model.scoreWing(rows);
      if (!scored) continue;
      const ranked = scored.slice().sort((x, y) => y.score - x.score);
      if (ranked[0].score > 0 && ranked[0].score > ranked[1].score) {
        validCount++;
        winners.add(ranked[0].id);
      }
    }
    const quality = validCount * 4 + winners.size;
    if (winners.size >= 2 && quality > bestValid) {
      bestValid = quality;
      bestCombo = cand;
      if (validCount === totalMasks) break;
    }
  }
  return bestCombo;
}

function coupledBedsideCorroboration(record, truth, winner, rng, formatWardCheck) {
  const matchesPrinted = Boolean(truth & (1 << record.index));
  const actual = matchesPrinted ? record.shown : record.alternate;
  const other = matchesPrinted ? record.alternate : record.shown;
  const pairs = [];
  const single = [];
  for (let i = 0; i < actual.length; i++) {
    const { id: patient, value } = actual[i];
    if (value !== other[i].value) single.push({ relation: 'value', patient, value });
    for (let j = 0; j < i; j++) {
      const peer = actual[j].id;
      const v = actual[j].value;
      if ((value === v) !== (other[i].value === other[j].value)) {
        pairs.push({ relation: value === v ? 'same' : 'different', patient, peer });
      }
      if (typeof value === 'number' && typeof v === 'number' && value !== v) {
        const high = value > v ? i : j;
        const low = high === i ? j : i;
        if (other[high].value <= other[low].value) {
          pairs.push({ relation: 'more', patient: actual[high].id, peer: actual[low].id });
        }
      }
    }
  }
  const options = pairs.length ? pairs : single;
  if (!options.length) return null;
  const nonWinner = options.filter(o => o.patient !== winner && o.peer !== winner);
  const chosen = nonWinner.length && rng() < 0.7 ? pick(rng, nonWinner) : pick(rng, options);
  return formatWardCheck({ aIdx: record.index, opId: 'observation', matchesPrinted, ...chosen });
}

function coupledCrossChecks(model, rng, records, active, truth, formatWardCheck) {
  const wings = [0, 1].map(wing => {
    const charts = records.filter(r => r.siteIdx === wing);
    const confirmed = charts.reduce((bits, r) => r.disputed ? bits : bits | (1 << (r.index % 3)), 0);
    return Array.from({ length: 8 }, (_, filing) => (filing & confirmed) === confirmed
      ? coupledWingWinner(model, charts, filing << (3 * wing)) : null);
  });
  const actual = [wings[0][truth & 7], wings[1][truth >> 3]];
  if (actual.some(call => !call)) return null;
  let alternatives = 0n;
  let preferred = 0n;
  let trueSubWorld = 0;
  for (let sub = 0; sub < (1 << active.length); sub++) {
    let world = 63;
    active.forEach((id, bit) => { if (!(sub & (1 << bit))) world &= ~(1 << id); });
    if (world === truth) { trueSubWorld = sub; continue; }
    const east = wings[0][world & 7];
    const west = wings[1][world >> 3];
    if (!east || !west || (east.id === actual[0].id && west.id === actual[1].id)) continue;
    const bit = 1n << BigInt(sub);
    alternatives |= bit;
    preferred |= bit;
  }
  if (!alternatives) return null;
  const chosen = findWardRelations(rng, active, trueSubWorld, alternatives, preferred);
  return chosen ? shuffle(rng, chosen).map(clause => formatWardCheck(clause)) : null;
}

function prepareCoupledChart(model, tier, rng, formatWardCheck) {
  const all = shuffle(rng, [0, 1, 2, 3, 4, 5]);
  const active = all.slice(0, tier.disputed);
  if (tier.disputed === 3 && active.every(i => Math.floor(i / 3) === Math.floor(active[0] / 3))) {
    active[2] = all[3];
  }
  const ids = shuffle(rng, PATIENTS.map(p => p.id));
  const records = [];
  const shortlist = [];

  for (let wing = 0; wing < 2; wing++) {
    const wingRows = model.buildWing(rng);
    const disputed = active.filter(i => Math.floor(i / 3) === wing).map(i => i % 3);
    const alts = disputed.length ? coupledDisputedFilings(model, wingRows, disputed, rng) : {};
    if (disputed.length && !alts) return null;
    const wingIds = ids.slice(5 * wing, 5 * wing + 5);
    const scored = model.scoreWing(wingRows.map((values, i) => ({ id: wingIds[i], wing, values })));
    if (!scored) return null;
    const ranked = scored.slice().sort((a, b) => b.score - a.score);
    if (ranked[0].score <= 0 || ranked[0].score === ranked[1].score) return null;
    const wingShort = [ranked[0].id, ...shuffle(rng, ranked.slice(1).map(r => r.id)).slice(0, 2)];
    shortlist.push(...wingShort);

    for (const [field, label] of model.fields.entries()) {
      const index = field + wing * 3;
      const order = shuffle(rng, [0, 1, 2, 3, 4]);
      const shown = order.map(i => ({ id: wingIds[i], value: wingRows[i][field] }));
      const alternate = alts[field]
        ? order.map(i => ({ id: wingIds[i], value: wingRows[alts[field][i]][field] }))
        : shown;
      records.push({
        index, channelId: LABELS[index], label, shortLabel: LABELS[index], siteIdx: wing,
        site: wing ? 'West' : 'East', timeRank: field,
        shown, alternate, disputed: false,
      });
    }
  }

  let truth = 63;
  for (const i of active) {
    const r = records[i];
    r.disputed = true;
    if (rng() < 0.5) {
      truth ^= 1 << i;
      [r.shown, r.alternate] = [r.alternate, r.shown];
    }
  }

  if (!active.length) return { records, shortlist: shuffle(rng, shortlist), truth, checks: [] };
  if (active.length === 1) {
    const rec = records[active[0]];
    const wingCharts = records.filter(r => r.siteIdx === rec.siteIdx);
    const winner = coupledWingWinner(model, wingCharts, truth)?.id;
    if (!winner) return null;
    const check = coupledBedsideCorroboration(rec, truth, winner, rng, formatWardCheck);
    return check ? { records, shortlist: shuffle(rng, shortlist), truth, checks: [check] } : null;
  }
  const checks = coupledCrossChecks(model, rng, records, active, truth, formatWardCheck);
  return checks ? { records, shortlist: shuffle(rng, shortlist), truth, checks } : null;
}

export function generateCoupledWardCase(model, family, tier, rng, seed, formatWardCheck) {
  let chart = null;
  for (let i = 0; !chart && i < 64; i++) {
    chart = prepareCoupledChart(model, tier, rng, formatWardCheck);
  }
  if (!chart) {
    const fallbackRng = createRng(919191 + model.number * 37 + tier.rank * 13);
    for (let i = 0; !chart && i < 128; i++) {
      chart = prepareCoupledChart(model, tier, fallbackRng, formatWardCheck);
    }
  }
  if (!chart) return null;

  const { records, shortlist, truth, checks } = chart;
  const filing = shuffle(rng, records);
  filing.forEach((record, index) => { record.filingOrder = index; });

  const ranks = scoreCoupledRecords(model, records, truth);
  const targets = [0, 1].map(w => ranks.find(r => r.wing === w).id).sort();
  const winnerRows = targets.map(id => ranks.find(r => r.id === id));
  const rivals = ranks.filter(r => !targets.includes(r.id));
  const rival = rivals.find(r => r.wing === winnerRows[0].wing) || rivals[0];
  const name = id => PATIENT_BY_ID[id].name;
  const proof = winnerRows.map(r => `${name(r.id)}: ${r.reason}`).join(' ');
  const partner = tier.disputed ? (family.number === 72 ? 17 : 72) : model.partner;

  return {
    id: `${tier.id}-${family.id}-coupled-${seed}`,
    coupledId: model.id,
    tierId: tier.id,
    tierRank: tier.rank,
    tierLabel: tier.label,
    formIndex: 0,
    familyId: family.id,
    reasoningType: family.reasoningType,
    reasoningMeta: getReasoningType(family.reasoningType),
    phase: family.phase,
    phaseMeta: getClinicalPhase(family.phase),
    scenario: { title: model.title },
    order: model.question,
    detail: 'Wing-coupled: compare peers within each wing (one per wing).',
    records,
    trueWorldMask: truth,
    crossChecks: checks,
    targets,
    shortlist,
    explanation: {
      proof,
      term: model.term,
      rival: { patientId: rival.id, patientName: name(rival.id), reason: rival.reason },
      decisiveChannels: records.filter(r => r.disputed).map(r => r.channelId),
      partner: REASONING_TYPE_LIST.find(t => t.number === partner)?.shortName,
    },
  };
}

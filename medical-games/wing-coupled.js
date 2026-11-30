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
      const dS = pick(rng, [0, 1, 2, 3]);
      const doses = shuffle(rng, [4 + dS, 6 + dS, 8 + dS, 9 + dS, 11 + dS]);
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
      const topDef = pick(rng, [11, 12, 13, 14]);
      const deficits = [topDef, 6, 2, -4];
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
      const [hot, cool1] = zones;
      const base = pick(rng, [2, 3, 4, 5, 6]);
      return shuffle(rng, [
        ['Index+', hot, base],
        ['Check', hot, base + 1],   // winner: earliest post-exposure in hot zone
        ['Check', hot, base + 2],   // tight runner-up
        ['Check', hot, base + 4],   // 3rd qualifying post-exposure
        ['Check', cool1, base],     // wrong zone trap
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
      const orEnd = pick(rng, [9, 11, 13, 15]);
      const topGap = pick(rng, [1, 2, 3]);
      return shuffle(rng, [
        ['In-OR', orEnd, 30],
        ['Queue', 8, orEnd + topGap], // misses by 5..7 (winner)
        ['Queue', 6, orEnd + 3],      // misses by 3
        ['Queue', 4, orEnd + 8],      // safe by 4
        ['Queue', 10, orEnd + 9],     // misses by 1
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
    question: 'Under-resuscitated shock: lactate (acid) rise ≥ wing median AND fluid ≤ wing median. Highest rise?',
    fields: ['Lactate', 'Prior', 'Fluid dL'],
    term: 'Comparing each patient against the wing’s median lactate rise and fluid volume exposes who is deteriorating despite receiving less fluid.',
    buildWing(rng) {
      const s = pick(rng, [0, 1, 2, 3]);
      const e = pick(rng, [0, 1, 2]);
      const fS = pick(rng, [0, 1, 2]);
      const raw = [
        [13 + s + e, 3 + s, 7 + fS],     // rise 10+e >= med 8, fluid 7 <= med 7 (winner, interior in all 3 cols!)
        [12 + s, 4 + s, 6 + fS],         // rise 8 >= med 8, fluid 6 <= med 7 (runner-up)
        [10 + s, 2 + s, 7 + fS],         // rise 8 >= med 8, fluid 7 <= med 7 (3rd qualifier)
        [16 + s + e, 1 + s, 12 + fS],    // rise 15+e, fluid 12 > med 7 (trap: max Lac, min Prior, max Fluid)
        [7 + s, 5 + s, 3 + fS],          // rise 2 < med 8, fluid 3 (trap: min Lac, max Prior, min Fluid)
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
        const qualifies = rise >= medRise && fluid <= medFluid;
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
      const left = 6 - arrestUnits;
      const bS = pick(rng, [-2, 0, 2, 4]);
      return shuffle(rng, [
        ['Arrest', arrestUnits, 20],
        ['Shock', left - 1, 40 + bS], // flips -> 63..69%, fits! (winner)
        ['Shock', left - 1, 35 + bS], // flips -> 58..64%, tight near-miss!
        ['Shock', left, 30 + bS],     // flips -> 53..59%, 3rd qualifier
        ['Shock', left + 1, 45 + bS], // exceeds remaining wing reserve! (trap)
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
      const freeAt = pick(rng, [5, 7, 9, 11]);
      const topM = pick(rng, [1, 2]);
      return shuffle(rng, [
        ['Wean', freeAt, 40],
        ['Wait', 4, freeAt + 4 + topM], // margin 1 or 2 (winner!)
        ['Wait', 3, freeAt + 7],        // margin 4
        ['Wait', 6, freeAt + 4],        // crashes before setup finishes!
        ['Wait', 2, freeAt + 9],        // margin 7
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
      const nS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        ['Donor', donorType, 3 + nS],
        ['Recip', donorType, 8 + nS],  // compatible, highest compatible need (winner)
        ['Recip', 'AB', 7 + nS],       // tight compatible near-miss
        ['Recip', 'AB', 6 + nS],       // 3rd compatible rival
        ['Recip', oppType, 10 + nS],   // incompatible, highest raw need (trap!)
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
      const topDef = pick(rng, [8, 9, 10, 11]);
      const deficits = [topDef, 5, 2, -3];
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
      const nS = pick(rng, [0, 1, 2, 3]);
      const gS = pick(rng, [0, 1, 2, 3]);
      const gap = pick(rng, [1, 2]);
      return shuffle(rng, [
        [8 + nS, 8 + gS, 'Yes'],
        [8 - gap + nS, 8 + gS, 'Yes'],
        [8 + nS, 8 - gap + gS, 'Yes'],
        [5 + nS, 5 + gS, 'Yes'],
        [9 + nS, 9 + gS, 'No'],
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
      const rS = pick(rng, [0, 1, 2, 3]);
      const risks = shuffle(rng, [3 + rS, 5 + rS, 7 + rS, 8 + rS, 10 + rS]).sort((a, b) => a - b);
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

export function scoreCoupledRecords(model, records, mask, partnerVeto = null) {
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
  if (partnerVeto?.vetoedIds?.length) {
    const vetoSet = new Set(partnerVeto.vetoedIds);
    for (const row of all) {
      if (vetoSet.has(row.id)) {
        row.score = -9999;
        if (partnerVeto.vetoReasons?.[row.id]) row.reason = partnerVeto.vetoReasons[row.id];
      }
    }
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

const TIER2_INELIGIBLE_COUPLED_IDS = new Set([
  'coupled-batch-sepsis',
  'coupled-pareto-icu',
  'coupled-condorcet-shock',
  'coupled-abstract-condorcet',
  'coupled-analogical-schema',
]);

export function isTier2CoupledEligible(model) {
  return Boolean(model) && !TIER2_INELIGIBLE_COUPLED_IDS.has(model.id);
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
  const wingTopScores = [];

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
    wingTopScores.push(ranked[0].score);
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

  if (tier.rank === 2 && wingTopScores[0] === wingTopScores[1]) return null;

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

// 24 distinct partner veto rules spanning all 8 reasoning families (3 per family).
// Every verb is strictly 2 words so Ward detail lines stay <= 11 words on both T3 & T4.
const WING_PARTNER_VETO_RULES = Object.freeze([
  // Family 1 · Diagnostic & Investigative
  { number: 3, partner: 'Eliminative', verb: 'Exclusion bars' },
  { number: 9, partner: 'Evidential', verb: 'Evidence bars' },
  { number: 10, partner: 'Bayesian', verb: 'Prior bars' },
  // Family 2 · Logical & Formal
  { number: 11, partner: 'Deductive', verb: 'Protocol bars' },
  { number: 14, partner: 'Conditional', verb: 'Gate bars' },
  { number: 20, partner: 'Constraint-based', verb: 'Limit bars' },
  // Family 3 · Relational & Abstract
  { number: 22, partner: 'Anomalous', verb: 'Outlier bars' },
  { number: 28, partner: 'Hierarchical', verb: 'Tier bars' },
  { number: 32, partner: 'Semantic', verb: 'Consent bars' },
  // Family 4 · Predictive & Quantitative
  { number: 33, partner: 'Probabilistic', verb: 'Odds bars' },
  { number: 35, partner: 'Counterfactual', verb: 'Reserve bars' },
  { number: 40, partner: 'Proportional', verb: 'Ratio bars' },
  // Family 5 · Strategic & Systemic
  { number: 42, partner: 'Systems', verb: 'System bars' },
  { number: 46, partner: 'Optimisation', verb: 'Budget bars' },
  { number: 49, partner: 'Risk-based', verb: 'Safety bars' },
  // Family 6 · Creative & Synthetic
  { number: 54, partner: 'Convergent', verb: 'Filter bars' },
  { number: 56, partner: 'Dialectical', verb: 'Balance bars' },
  { number: 60, partner: 'Decompositional', verb: 'Split bars' },
  // Family 7 · Social, Psychological & Ethical
  { number: 65, partner: 'Moral', verb: 'Duty bars' },
  { number: 66, partner: 'Ethical', verb: 'Ethics bars' },
  { number: 67, partner: 'Pragmatic', verb: 'Feasibility bars' },
  // Family 8 · Metacognitive & Epistemological
  { number: 71, partner: 'Metacognitive', verb: 'Bias bars' },
  { number: 74, partner: 'Critical', verb: 'Audit bars' },
  { number: 77, partner: 'Non-monotonic', verb: 'Revision bars' },
]);

function cleanVetoTag(field) {
  const raw = String(field || '').trim();
  if (!raw || raw.includes('/')) return '';
  const cleaned = raw
    .replace(/\s+(mmHg|mL|dL|g\/dL|mg|mEq|kg|°C|min|yr|cm|mm|ms|bpm|%|×|#|h|m|s|U|L|k)$/i, '')
    .trim();
  if (!cleaned || cleaned.length > 12 || cleaned.split(/\s+/).length > 2) return '';
  return cleaned;
}

function applyTier3PartnerVeto(model, ranks, rng) {
  const east = ranks.filter(r => r.wing === 0);
  const west = ranks.filter(r => r.wing === 1);
  if (east.length < 3 || west.length < 3) return null;
  const rawEastWin = east[0];
  const rawWestWin = west[0];
  const extremeCandidates = [];
  const cutoffCandidates = [];

  for (let col = 0; col < model.fields.length; col++) {
    const tag = cleanVetoTag(model.fields[col]);
    if (!tag) continue;
    if (!east.every(r => typeof r.values[col] === 'number') || !west.every(r => typeof r.values[col] === 'number')) {
      continue;
    }

    // Mode 1: per-wing numeric extreme (top / lowest <Tag> per wing)
    for (const dir of ['top', 'lowest']) {
      const cmp = dir === 'top' ? (a, b) => b.values[col] - a.values[col] : (a, b) => a.values[col] - b.values[col];
      const eSorted = east.slice().sort(cmp);
      const wSorted = west.slice().sort(cmp);
      if (eSorted[0].values[col] === eSorted[1].values[col]) continue;
      if (wSorted[0].values[col] === wSorted[1].values[col]) continue;
      const eVeto = eSorted[0];
      const wVeto = wSorted[0];
      if (eVeto.id !== rawEastWin.id && wVeto.id !== rawWestWin.id) continue;
      const eRem = east.filter(r => r.id !== eVeto.id);
      const wRem = west.filter(r => r.id !== wVeto.id);
      if (eRem.length < 2 || wRem.length < 2) continue;
      if (eRem[0].score <= 0 || eRem[0].score === eRem[1].score) continue;
      if (wRem[0].score <= 0 || wRem[0].score === wRem[1].score) continue;
      const flipsBoth = eVeto.id === rawEastWin.id && wVeto.id === rawWestWin.id;
      extremeCandidates.push({
        kind: 'extreme',
        col,
        tag,
        clause: `${dir} ${tag} per wing`,
        eVetoList: [eVeto],
        wVetoList: [wVeto],
        eWin: eRem[0],
        wWin: wRem[0],
        flipsBoth,
        priority: flipsBoth ? 3 : 2,
      });
    }

    // Mode 2: ward-wide clinical threshold cutoff (<Tag> ≥ K or <Tag> ≤ K)
    const vals = [...new Set([...east, ...west].map(r => r.values[col]))];
    for (const K of vals) {
      for (const op of ['>=', '<=']) {
        const bars = r => (op === '>=' ? r.values[col] >= K : r.values[col] <= K);
        const eVetoList = east.filter(bars);
        const wVetoList = west.filter(bars);
        if (!eVetoList.length || !wVetoList.length) continue;
        if (eVetoList.length > 3 || wVetoList.length > 3) continue;
        const flipsEast = bars(rawEastWin);
        const flipsWest = bars(rawWestWin);
        if (!flipsEast && !flipsWest) continue;
        const eRem = east.filter(r => !bars(r));
        const wRem = west.filter(r => !bars(r));
        if (eRem.length < 2 || wRem.length < 2) continue;
        if (eRem[0].score <= 0 || eRem[0].score === eRem[1].score) continue;
        if (wRem[0].score <= 0 || wRem[0].score === wRem[1].score) continue;
        const sym = op === '>=' ? '≥' : '≤';
        const tight = eVetoList.length <= 2 && wVetoList.length <= 2;
        cutoffCandidates.push({
          kind: 'cutoff',
          col,
          tag,
          clause: `${tag} ${sym} ${K}`,
          eVetoList,
          wVetoList,
          eWin: eRem[0],
          wWin: wRem[0],
          flipsBoth: flipsEast && flipsWest,
          priority: (flipsEast && flipsWest ? 2 : 0) + (tight ? 1 : 0),
        });
      }
    }
  }

  const allCandidates = [...extremeCandidates, ...cutoffCandidates];
  if (!allCandidates.length) return null;
  const maxPri = Math.max(...allCandidates.map(c => c.priority));
  const bestPool = allCandidates.filter(c => c.priority === maxPri);
  const chosen = pick(rng, bestPool);
  const rulePool = WING_PARTNER_VETO_RULES.filter(r => r.number !== model.number && r.number !== model.partner);
  const rule = pick(rng, rulePool);

  const vetoedRows = [...chosen.eVetoList, ...chosen.wVetoList];
  const vetoReasons = {};
  for (const r of vetoedRows) {
    const wingName = r.wing === 0 ? 'East' : 'West';
    vetoReasons[r.id] = `${rule.verb} ${chosen.clause} (${wingName} bay has ${chosen.tag} ${r.values[chosen.col]}): barred.`;
  }
  const eLeadVeto = chosen.eVetoList.find(r => r.id === rawEastWin.id) || chosen.eVetoList[0];
  const wLeadVeto = chosen.wVetoList.find(r => r.id === rawWestWin.id) || chosen.wVetoList[0];

  return {
    scope: 'both',
    col: chosen.col,
    tag: chosen.tag,
    clause: chosen.clause,
    verb: rule.verb,
    partner: rule.partner,
    partnerNumber: rule.number,
    vetoedIds: vetoedRows.map(r => r.id),
    vetoReasons,
    eWin: chosen.eWin,
    wWin: chosen.wWin,
    eVeto: eLeadVeto,
    wVeto: wLeadVeto,
  };
}

function applyCleanWingPartnerVeto(model, ranks, cleanWing, rng) {
  const rows = ranks.filter(r => r.wing === cleanWing);
  if (rows.length < 3) return null;
  const rawWin = rows[0];
  const wingName = cleanWing === 0 ? 'East' : 'West';
  const candidates = [];

  for (let col = 0; col < model.fields.length; col++) {
    const tag = cleanVetoTag(model.fields[col]);
    if (!tag) continue;
    if (!rows.every(r => typeof r.values[col] === 'number')) continue;

    // Mode 1: single-wing extreme (top / lowest <Tag>)
    for (const dir of ['top', 'lowest']) {
      const cmp = dir === 'top' ? (a, b) => b.values[col] - a.values[col] : (a, b) => a.values[col] - b.values[col];
      const sorted = rows.slice().sort(cmp);
      if (sorted[0].values[col] === sorted[1].values[col]) continue;
      const vetoRow = sorted[0];
      if (vetoRow.id !== rawWin.id) continue;
      const rem = rows.filter(r => r.id !== vetoRow.id);
      if (rem.length < 2 || rem[0].score <= 0 || rem[0].score === rem[1].score) continue;
      candidates.push({
        col,
        tag,
        clause: `${dir} ${tag}`,
        vetoList: [vetoRow],
        newWin: rem[0],
        priority: 3,
      });
    }

    // Mode 2: single-wing clinical cutoff (<Tag> ≥ K or <Tag> ≤ K)
    const vals = [...new Set(rows.map(r => r.values[col]))];
    for (const K of vals) {
      for (const op of ['>=', '<=']) {
        const bars = r => (op === '>=' ? r.values[col] >= K : r.values[col] <= K);
        if (!bars(rawWin)) continue;
        const vetoList = rows.filter(bars);
        if (!vetoList.length || vetoList.length > 3) continue;
        const rem = rows.filter(r => !bars(r));
        if (rem.length < 2 || rem[0].score <= 0 || rem[0].score === rem[1].score) continue;
        const sym = op === '>=' ? '≥' : '≤';
        candidates.push({
          col,
          tag,
          clause: `${tag} ${sym} ${K}`,
          vetoList,
          newWin: rem[0],
          priority: vetoList.length <= 2 ? 2 : 1,
        });
      }
    }
  }

  if (!candidates.length) return null;
  const maxPri = Math.max(...candidates.map(c => c.priority));
  const chosen = pick(rng, candidates.filter(c => c.priority === maxPri));
  const rulePool = WING_PARTNER_VETO_RULES.filter(r => r.number !== model.number && r.number !== model.partner);
  const rule = pick(rng, rulePool);

  const vetoReasons = {};
  for (const r of chosen.vetoList) {
    vetoReasons[r.id] = `${wingName}: ${rule.verb} ${chosen.clause} (bay has ${chosen.tag} ${r.values[chosen.col]}): barred.`;
  }
  const leadVeto = chosen.vetoList.find(r => r.id === rawWin.id) || chosen.vetoList[0];

  return {
    scope: 'clean-wing',
    wing: cleanWing,
    wingName,
    col: chosen.col,
    tag: chosen.tag,
    clause: chosen.clause,
    verb: rule.verb,
    partner: rule.partner,
    partnerNumber: rule.number,
    vetoedIds: chosen.vetoList.map(r => r.id),
    vetoReasons,
    cleanWin: chosen.newWin,
    cleanVeto: leadVeto,
  };
}

export function generateCoupledWardCase(model, family, tier, rng, seed, formatWardCheck) {
  if (tier.rank === 2 && !isTier2CoupledEligible(model)) return null;
  let chart = null;
  const maxTries = tier.rank === 2 ? 24 : 64;
  for (let i = 0; !chart && i < maxTries; i++) {
    chart = prepareCoupledChart(model, tier, rng, formatWardCheck);
  }
  if (!chart && tier.rank >= 3) {
    const fallbackRng = createRng(919191 + model.number * 37 + tier.rank * 13);
    for (let i = 0; !chart && i < 128; i++) {
      chart = prepareCoupledChart(model, tier, fallbackRng, formatWardCheck);
    }
  }
  if (!chart) return null;

  const { records, shortlist: rawShortlist, truth, checks } = chart;
  const filing = shuffle(rng, records);
  filing.forEach((record, index) => { record.filingOrder = index; });

  const ranks = scoreCoupledRecords(model, records, truth);
  let eastBest = ranks.find(r => r.wing === 0);
  let westBest = ranks.find(r => r.wing === 1);
  if (!eastBest || !westBest) return null;
  if (tier.rank === 2 && eastBest.score === westBest.score) return null;

  // On Tier 3 · Fellow (no disputed charts), inject a live rule-inferred clinical
  // partner veto across both wings on ~60% of coupled boards.
  // On Tier 4 · Attending (1 disputed chart in one wing), inject a live partner veto
  // on the clean (undisputed) wing on ~55% of coupled boards so BOTH wings are load-bearing.
  let partnerVeto = null;
  if (tier.rank === 3 && tier.disputed === 0 && rng() < 0.6) {
    partnerVeto = applyTier3PartnerVeto(model, ranks, rng);
    if (partnerVeto) {
      eastBest = partnerVeto.eWin;
      westBest = partnerVeto.wWin;
    }
  } else if (tier.rank === 4 && tier.disputed === 1 && rng() < 0.55) {
    const disputedRec = records.find(r => r.disputed);
    if (disputedRec) {
      const cleanWing = 1 - disputedRec.siteIdx;
      partnerVeto = applyCleanWingPartnerVeto(model, ranks, cleanWing, rng);
      if (partnerVeto) {
        if (cleanWing === 0) eastBest = partnerVeto.cleanWin;
        else westBest = partnerVeto.cleanWin;
      }
    }
  }

  const singleTargetMode = tier.rank === 2;
  const targets = singleTargetMode
    ? [(eastBest.score > westBest.score ? eastBest : westBest).id]
    : [eastBest.id, westBest.id].sort();
  const winnerRows = targets.map(id => ranks.find(r => r.id === id));
  const rivals = ranks.filter(r => !targets.includes(r.id) && !(partnerVeto && partnerVeto.vetoedIds.includes(r.id)));
  const leadVetoRow = partnerVeto
    ? (partnerVeto.scope === 'clean-wing' ? partnerVeto.cleanVeto : partnerVeto.eVeto)
    : null;
  const rival = leadVetoRow
    ? {
        id: leadVetoRow.id,
        reason: partnerVeto.vetoReasons[leadVetoRow.id],
      }
    : singleTargetMode
      ? (eastBest.score > westBest.score ? westBest : eastBest)
      : (rivals.find(r => r.wing === winnerRows[0].wing) || rivals[0]);
  const shortlist = singleTargetMode
    ? shuffle(rng, [
        targets[0],
        rival.id,
        ...shuffle(rng, ranks.filter(r => r.id !== targets[0] && r.id !== rival.id).map(r => r.id)).slice(0, 1),
      ])
    : partnerVeto && partnerVeto.scope === 'both'
      ? shuffle(rng, [
          eastBest.id,
          partnerVeto.eVeto.id,
          ...shuffle(rng, ranks.filter(r => r.wing === 0 && r.id !== eastBest.id && r.id !== partnerVeto.eVeto.id).map(r => r.id)).slice(0, 1),
          westBest.id,
          partnerVeto.wVeto.id,
          ...shuffle(rng, ranks.filter(r => r.wing === 1 && r.id !== westBest.id && r.id !== partnerVeto.wVeto.id).map(r => r.id)).slice(0, 1),
        ])
      : partnerVeto && partnerVeto.scope === 'clean-wing'
        ? shuffle(rng, [
            eastBest.id,
            ...shuffle(rng, ranks.filter(r => r.wing === 0 && r.id !== eastBest.id).map(r => r.id)).slice(0, 2),
            westBest.id,
            ...shuffle(rng, ranks.filter(r => r.wing === 1 && r.id !== westBest.id).map(r => r.id)).slice(0, 2),
          ])
        : rawShortlist;
  const name = id => PATIENT_BY_ID[id].name;
  const vetoNote = partnerVeto
    ? partnerVeto.scope === 'clean-wing'
      ? ` ${partnerVeto.wingName}: ${partnerVeto.verb} ${partnerVeto.clause} (bars ${partnerVeto.vetoedIds.map(name).join(', ')}).`
      : ` ${partnerVeto.verb} ${partnerVeto.clause} (bars ${partnerVeto.vetoedIds.map(name).join(', ')}).`
    : '';
  const proof = winnerRows.map(r => `${name(r.id)}: ${r.reason}`).join(' ') + vetoNote;
  const basePartner = REASONING_TYPE_LIST.find(t => t.number === model.partner)?.shortName;
  const checkPool1 = [72, 17, 74, 9].filter(n => n !== family.number && n !== model.partner);
  const checkPoolMulti = [44, 17, 14, 20, 75, 77].filter(n => n !== family.number && n !== model.partner);
  const checkPartnerNum = tier.disputed === 1
    ? checkPool1[(model.number + seed) % checkPool1.length]
    : (tier.disputed > 1 ? checkPoolMulti[(model.number + seed) % checkPoolMulti.length] : null);
  const checkPartner = checkPartnerNum ? REASONING_TYPE_LIST.find(t => t.number === checkPartnerNum)?.shortName : null;
  const vetoPartner = partnerVeto ? partnerVeto.partner : null;
  const partnerLabel = [basePartner, vetoPartner, checkPartner].filter((v, i, arr) => v && arr.indexOf(v) === i).join(' + ') || undefined;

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
    detail: singleTargetMode
      ? 'Wing-coupled: solve each wing’s rule, then pick the stronger wing winner.'
      : partnerVeto
        ? partnerVeto.scope === 'clean-wing'
          ? `One per wing. ${partnerVeto.wingName}: ${partnerVeto.verb} ${partnerVeto.clause}.`
          : `One per wing. ${partnerVeto.verb} ${partnerVeto.clause}.`
        : 'Wing-coupled: compare peers within each wing (one per wing).',
    partnerVeto: partnerVeto
      ? {
          scope: partnerVeto.scope,
          wing: partnerVeto.wing ?? null,
          wingName: partnerVeto.wingName || null,
          col: partnerVeto.col,
          clause: partnerVeto.clause,
          tag: partnerVeto.tag,
          verb: partnerVeto.verb,
          partner: partnerVeto.partner,
          vetoedIds: partnerVeto.vetoedIds,
          vetoReasons: partnerVeto.vetoReasons,
        }
      : null,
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
      partner: partnerLabel,
    },
  };
}

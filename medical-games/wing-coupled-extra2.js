// 29 additional Cross-Patient Wing-Coupled Clinical Models completing 80/80
// coverage across all 8 reasoning families and all 3 clinical phases.
// Every model evaluates all 5 patients in a wing jointly, varies across seeds,
// includes inline medical-term glosses (<= 20 words, <= 131 chars), and supports
// T3-T6 disputed chart swaps & ternary cross-checks.
import { shuffle, pick } from './case-layout.js';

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

export const EXTRA_WING_COUPLED_MODELS_2 = Object.freeze([
  // =========================================================================
  // FAMILY 1 · DIAGNOSTIC & INVESTIGATIVE (#4, #7)
  // =========================================================================
  {
    id: 'coupled-hypo-bolus',
    number: 4,
    partner: 9,
    domain: 'shock',
    title: 'Fluid bolus hypothesis',
    question: 'Hypothesis: fluid bolus (drip) fixes shock if BP rise ≥ Test bay. Which Case fails (< Test) with highest Lactate?',
    fields: ['Role', 'BP rise', 'Lactate'],
    term: 'Hypothetico-deductive resuscitation tests whether a fluid bolus restores blood pressure relative to the wing’s benchmark response.',
    buildWing(rng) {
      const rS = pick(rng, [0, 2, 4]);
      const lS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Test', 12 + rS, 3 + lS],
        ['Case', 8 + rS, 9 + lS],   // <12 -> winner (Lac 9)
        ['Case', 6 + rS, 7 + lS],   // <12 -> runner-up (Lac 7)
        ['Case', 16 + rS, 11 + lS], // >=12 -> trap highest Lac
        ['Case', 18 + rS, 5 + lS],  // enables Role swap!
      ]);
    },
    scoreWing(rows) {
      const test = rows.filter(r => r.values[0] === 'Test');
      if (test.length !== 1) return null;
      const cut = test[0].values[1];
      return rows.map(r => {
        const [role, rise, lac] = r.values;
        if (role === 'Test') {
          return { ...r, score: -999, possible: true, reason: `Test bay sets fluid-responder bar at BP rise ≥ ${cut} mmHg.` };
        }
        const fails = rise < cut;
        return {
          ...r,
          score: fails ? lac : 0,
          possible: true,
          reason: fails ? `BP rise ${rise} < Test ${cut} (non-responder), Lactate ${lac}.` : `BP rise ${rise} ≥ Test ${cut} (responded to fluid).`,
        };
      });
    },
  },
  {
    id: 'coupled-mech-shunt',
    number: 7,
    partner: 25,
    domain: 'airway',
    title: 'Alveolar shunt cascade',
    question: 'Shunt (unoxygenated blood): O₂ < wing median AND CO₂ (waste gas) > wing median. Which shunting bay has fastest RR?',
    fields: ['O₂ %', 'CO₂', 'RR /min'],
    term: 'Mechanistic gas-exchange triage pairs low oxygen with elevated carbon dioxide against the wing median to isolate true ventilatory failure.',
    buildWing(rng) {
      const oS = pick(rng, [-2, 0, 2]);
      const cS = pick(rng, [0, 2, 4]);
      const rS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        [86 + oS, 58 + cS, 32 + rS], // O2<91, CO2>48 -> winner (RR 32)
        [84 + oS, 54 + cS, 28 + rS], // O2<91, CO2>48 -> runner-up (RR 28)
        [91 + oS, 48 + cS, 34 + rS], // median anchor
        [95 + oS, 38 + cS, 38 + rS], // trap highest RR
        [93 + oS, 42 + cS, 22 + rS],
      ]);
    },
    scoreWing(rows) {
      const medO2 = medianOf(rows.map(r => r.values[0]));
      const medCo2 = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [o2, co2, rr] = r.values;
        const ok = o2 < medO2 && co2 > medCo2;
        return {
          ...r,
          score: ok ? rr : 0,
          possible: true,
          reason: `O₂ ${o2}% (med ${medO2}%), CO₂ ${co2} (med ${medCo2}), RR ${rr}/min — ${ok ? 'shunt failure' : 'fails dual screen'}.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 2 · LOGICAL & FORMAL (#12, #16, #18)
  // =========================================================================
  {
    id: 'coupled-inductive-shift',
    number: 12,
    partner: 34,
    domain: 'triage',
    title: 'Shift-wide shock rule',
    question: 'Induce shift shock rule: BP < wing median AND HR > wing median. Matching bay with highest Bleed (blood loss)?',
    fields: ['BP mmHg', 'HR bpm', 'Bleed mL'],
    term: 'Inductive triage extracts the active wing’s hypotension-and-tachycardia norm before ranking hidden haemorrhage volume.',
    buildWing(rng) {
      const bS = pick(rng, [0, 4, 8]);
      const hS = pick(rng, [0, 4, 8]);
      const mS = pick(rng, [0, 50, 100]);
      return shuffle(rng, [
        [76 + bS, 134 + hS, 850 + mS], // BP<90, HR>118 -> winner
        [72 + bS, 126 + hS, 700 + mS], // BP<90, HR>118 -> runner-up
        [90 + bS, 118 + hS, 920 + mS], // median anchor
        [106 + bS, 98 + hS, 980 + mS], // trap highest bleed
        [98 + bS, 108 + hS, 500 + mS],
      ]);
    },
    scoreWing(rows) {
      const medBp = medianOf(rows.map(r => r.values[0]));
      const medHr = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [bp, hr, bleed] = r.values;
        const ok = bp < medBp && hr > medHr;
        return {
          ...r,
          score: ok ? bleed : 0,
          possible: true,
          reason: `BP ${bp} (med ${medBp}), HR ${hr} (med ${medHr}), Bleed ${bleed} mL — ${ok ? 'matches shock rule' : 'excluded'}.`,
        };
      });
    },
  },
  {
    id: 'coupled-disjunctive-airway',
    number: 16,
    partner: 14,
    domain: 'airway',
    title: 'Exclusive airway gate',
    question: 'Disjunctive airway: qualify if Stridor (noisy breath) > median OR O₂ < median, NOT both. Highest RR /min?',
    fields: ['Stridor', 'O₂ %', 'RR /min'],
    term: 'Exclusive disjunction separates single-mechanism upper-airway stridor or isolated hypoxaemia from combined collapse.',
    buildWing(rng) {
      const sS = pick(rng, [0, 1, 2]);
      const oS = pick(rng, [-2, 0, 2]);
      const rS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        [8 + sS, 95 + oS, 32 + rS], // Stridor>5 ONLY (XOR true) -> winner (RR 32)
        [3 + sS, 86 + oS, 28 + rS], // O2<91 ONLY (XOR true) -> runner-up (RR 28)
        [9 + sS, 84 + oS, 38 + rS], // BOTH (XOR false!) -> trap highest RR
        [5 + sS, 91 + oS, 24 + rS], // median anchor (neither)
        [2 + sS, 97 + oS, 20 + rS], // neither
      ]);
    },
    scoreWing(rows) {
      const medStr = medianOf(rows.map(r => r.values[0]));
      const medO2 = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [str, o2, rr] = r.values;
        const hiStr = str > medStr;
        const loO2 = o2 < medO2;
        const xor = hiStr !== loO2;
        return {
          ...r,
          score: xor ? rr : 0,
          possible: true,
          reason: `Stridor ${str} (med ${medStr}), O₂ ${o2}% (med ${medO2}%), RR ${rr} — ${xor ? 'meets XOR gate' : hiStr && loO2 ? 'fails XOR (both)' : 'fails XOR (neither)'}.`,
        };
      });
    },
  },
  {
    id: 'coupled-recursive-sepsis',
    number: 18,
    partner: 15,
    domain: 'shock',
    title: 'Doubling sepsis load',
    question: 'Sepsis (blood infection) doubles each untreated hour (Load × 2^Hrs). Above wing median final load, lowest BP?',
    fields: ['Load', 'Hrs', 'BP mmHg'],
    term: 'Recursive bacterial doubling compounds small initial loads into septic shock when treatment delays accumulate across hours.',
    buildWing(rng) {
      const bS = pick(rng, [0, 4, 8]);
      const tpl = pick(rng, [
        [[5, 3, 78 + bS], [7, 2, 84 + bS], [9, 1, 70 + bS], [4, 2, 74 + bS], [6, 1, 96 + bS]],
        [[4, 3, 76 + bS], [6, 2, 82 + bS], [8, 1, 68 + bS], [3, 2, 72 + bS], [5, 1, 94 + bS]],
      ]);
      // Loads: [40, 28, 18(med), 16, 12] or [32, 24, 16(med), 12, 10]; bay0 & bay1 > med, bay0 lowest BP!
      return shuffle(rng, tpl.map(r => r.slice()));
    },
    scoreWing(rows) {
      const finals = rows.map(r => r.values[0] * (1 << r.values[1]));
      const medF = medianOf(finals);
      return rows.map((r, i) => {
        const [load, hrs, bp] = r.values;
        const f = finals[i];
        const ok = f > medF;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: `Final load ${load}×2^${hrs}=${f} (med ${medF}), BP ${bp} mmHg.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 3 · RELATIONAL & ABSTRACT (#23, #24, #26, #27, #31, #32)
  // =========================================================================
  {
    id: 'coupled-antinomy-cushing',
    number: 23,
    partner: 17,
    domain: 'neuro-tox',
    title: 'Antinomic vital clash',
    question: 'Antinomy (vital clash): high BP plus high HR breaks shock norms. Above wing median on BOTH, highest Temp °C?',
    fields: ['BP mmHg', 'HR bpm', 'Temp °C'],
    term: 'Simultaneously elevated blood pressure and heart rate invert typical haemorrhage physiology, flagging central autonomic storm.',
    buildWing(rng) {
      const bS = pick(rng, [0, 4, 8]);
      const hS = pick(rng, [0, 4, 8]);
      const tS = pick(rng, [0, 0.2, 0.4]);
      const r1 = v => Math.round((v + tS) * 10) / 10;
      return shuffle(rng, [
        [152 + bS, 134 + hS, r1(39.4)], // >med BP & >med HR -> winner
        [146 + bS, 128 + hS, r1(38.8)], // >med BP & >med HR -> runner-up
        [124 + bS, 114 + hS, r1(39.7)], // median anchor
        [92 + bS, 102 + hS, r1(40.2)],  // trap highest temp
        [104 + bS, 96 + hS, r1(38.0)],
      ]);
    },
    scoreWing(rows) {
      const medBp = medianOf(rows.map(r => r.values[0]));
      const medHr = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [bp, hr, temp] = r.values;
        const ok = bp > medBp && hr > medHr;
        return {
          ...r,
          score: ok ? Math.round(temp * 10) : 0,
          possible: true,
          reason: `BP ${bp} (med ${medBp}), HR ${hr} (med ${medHr}), Temp ${temp}°C — ${ok ? 'antinomic hyper-adrenergic clash' : 'within norm'}.`,
        };
      });
    },
  },
  {
    id: 'coupled-antithesis-poles',
    number: 24,
    partner: 65,
    domain: 'triage',
    title: 'Opposing acuity poles',
    question: 'Antithesis (opposing poles): qualify if Trauma > wing median AND Reserve < wing median. Lowest BP mmHg?',
    fields: ['Trauma', 'Reserve', 'BP mmHg'],
    term: 'Antithetical triage pairs maximum trauma injury against minimum physiologic reserve across the wing.',
    buildWing(rng) {
      const tS = pick(rng, [0, 1, 2]);
      const rS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        [9 + tS, 3 + rS, 76 + bS],  // T>6, R<6 -> winner (BP 76)
        [8 + tS, 4 + rS, 84 + bS],  // T>6, R<6 -> runner-up (BP 84)
        [6 + tS, 6 + rS, 70 + bS],  // median anchor
        [4 + tS, 9 + rS, 68 + bS],  // trap lowest BP
        [3 + tS, 8 + rS, 96 + bS],
      ]);
    },
    scoreWing(rows) {
      const medT = medianOf(rows.map(r => r.values[0]));
      const medR = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [tr, res, bp] = r.values;
        const ok = tr > medT && res < medR;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: `Trauma ${tr} (med ${medT}), Reserve ${res} (med ${medR}), BP ${bp} mmHg.`,
        };
      });
    },
  },
  {
    id: 'coupled-cross-domain-dose',
    number: 26,
    partner: 21,
    domain: 'autopsy-mm',
    title: 'Cross-unit dose transfer',
    question: 'ICU bay sets safe Dose÷Kg (mg/kg) cap. Which Ward bay stays strictly below cap with highest Dose÷Kg?',
    fields: ['Unit', 'Dose mg', 'Wt kg'],
    term: 'Cross-domain transfer maps weight-adjusted dosing ceilings from ICU pharmacology directly onto general trauma ward orders.',
    buildWing(rng) {
      const tpl = pick(rng, [
        [['ICU', 300, 60], ['Ward', 240, 50], ['Ward', 280, 70], ['Ward', 220, 40], ['Ward', 180, 30]],
        [['ICU', 240, 60], ['Ward', 190, 50], ['Ward', 210, 70], ['Ward', 200, 40], ['Ward', 150, 30]],
        [['ICU', 360, 60], ['Ward', 280, 50], ['Ward', 350, 70], ['Ward', 260, 40], ['Ward', 210, 30]],
      ]);
      // Ratios T0: ICU=5.0, W0=4.8 (win), W1=4.0 (run), W2=5.5 (trap), W3=6.0
      return shuffle(rng, tpl.map(r => r.slice()));
    },
    scoreWing(rows) {
      const icu = rows.filter(r => r.values[0] === 'ICU');
      if (icu.length !== 1) return null;
      const cap = icu[0].values[1] / icu[0].values[2];
      return rows.map(r => {
        const [unit, dose, wt] = r.values;
        const ratio = dose / wt;
        if (unit === 'ICU') {
          return { ...r, score: -999, possible: true, reason: `ICU ceiling is ${dose}÷${wt}=${ratio.toFixed(1)} mg/kg.` };
        }
        const ok = ratio < cap - 1e-6;
        return {
          ...r,
          score: ok ? Math.round(ratio * 100) : 0,
          possible: true,
          reason: ok ? `Ward ${dose}÷${wt}=${ratio.toFixed(1)} mg/kg sits below ICU cap ${cap.toFixed(1)}.` : `Ward ${ratio.toFixed(1)} mg/kg meets/exceeds ICU cap ${cap.toFixed(1)}.`,
        };
      });
    },
  },
  {
    id: 'coupled-abstract-condorcet',
    number: 27,
    partner: 55,
    domain: 'airway',
    title: 'Abstract respiratory dominance',
    question: 'Abstract dominance (pattern): one bay is worse than ALL peers on ≥2 axes (lower O₂, higher CO₂, higher HR). Who?',
    fields: ['O₂ %', 'CO₂', 'HR bpm'],
    term: 'Abstract structural dominance compares all bays pairwise across three physiological axes independent of single-column extremes.',
    buildWing(rng) {
      const oS = pick(rng, [-2, 0, 2]);
      const cS = pick(rng, [0, 2, 4]);
      const hS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        [86 + oS, 56 + cS, 134 + hS], // Condorcet winner (beats all 4 on >=2 axes!)
        [82 + oS, 50 + cS, 124 + hS], // lowest O2 trap
        [90 + oS, 62 + cS, 118 + hS], // highest CO2 trap
        [92 + oS, 52 + cS, 142 + hS], // highest HR trap
        [96 + oS, 40 + cS, 104 + hS], // stable
      ]);
    },
    scoreWing(rows) {
      const beats = (a, b) => {
        let w = 0;
        if (a.values[0] < b.values[0]) w++;
        if (a.values[1] > b.values[1]) w++;
        if (a.values[2] > b.values[2]) w++;
        return w >= 2;
      };
      const winners = rows.filter(a => rows.every(b => b === a || beats(a, b)));
      if (winners.length !== 1) return null;
      const sole = winners[0];
      return rows.map(r => {
        const [o2, co2, hr] = r.values;
        const isSole = r === sole;
        return {
          ...r,
          score: isSole ? 1 : 0,
          possible: true,
          reason: isSole
            ? `Sole dominant pattern (O₂ ${o2}%, CO₂ ${co2}, HR ${hr}): worse than all 4 peers on ≥2 axes.`
            : `O₂ ${o2}%, CO₂ ${co2}, HR ${hr}: fails pairwise majority against at least one peer.`,
        };
      });
    },
  },
  {
    id: 'coupled-structural-vessel',
    number: 31,
    partner: 3,
    domain: 'hemorrhage',
    title: 'Shared arterial hub',
    question: 'Both Clot+ bays share 1 damaged vessel (artery). Which Watch bay shares that vessel with highest Pressure?',
    fields: ['Vessels', 'State', 'Press'],
    term: 'Structural vascular mapping intersects clotted bays to isolate the injured arterial trunk before a watching bay ruptures.',
    buildWing(rng) {
      const vessels = shuffle(rng, ['A', 'C', 'F', 'I', 'R']);
      const [x, y, z, w, v] = vessels;
      const pS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        [x + y, 'Clot+', 12 + pS],
        [x + z, 'Clot+', 14 + pS],
        [x + w, 'Watch', 16 + pS], // winner
        [x + v, 'Watch', 10 + pS], // runner-up
        [y + w, 'Watch', 19 + pS], // trap highest press, wrong vessel
      ]);
    },
    scoreWing(rows) {
      const clots = rows.filter(r => r.values[1] === 'Clot+');
      if (clots.length !== 2) return null;
      const culprit = uniqueIntersection(clots.map(r => r.values[0]));
      if (!culprit) return null;
      return rows.map(r => {
        const [ves, state, press] = r.values;
        const has = ves.includes(culprit);
        const ok = state === 'Watch' && has;
        return {
          ...r,
          score: ok ? press : 0,
          possible: true,
          reason: state === 'Clot+'
            ? `Clot+ on ${ves}, isolating shared vessel ${culprit}.`
            : has
              ? `Watch bay shares vessel ${culprit} (${ves}) at Pressure ${press}.`
              : `Watch bay (${ves}) lacks culprit vessel ${culprit}.`,
        };
      });
    },
  },
  {
    id: 'coupled-semantic-scope',
    number: 32,
    partner: 66,
    domain: 'family-ethics',
    title: 'Directive scope wording',
    question: 'Consent (agreement) wording: Ref bay sets minimum Risk for surgery. Which Active bay exceeds Ref Risk with highest Gain?',
    fields: ['Scope', 'Risk', 'Gain'],
    term: 'Semantic review enforces the exact risk threshold defined in an advance directive before authorizing high-benefit surgery.',
    buildWing(rng) {
      const rS = pick(rng, [0, 1, 2]);
      const gS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Ref', 5 + rS, 2 + gS],
        ['Active', 7 + rS, 8 + gS], // >5 -> winner
        ['Active', 8 + rS, 6 + gS], // >5 -> runner-up
        ['Active', 4 + rS, 10 + gS], // <=5 -> trap highest Gain
        ['Active', 3 + rS, 4 + gS],  // enables Scope swap
      ]);
    },
    scoreWing(rows) {
      const ref = rows.filter(r => r.values[0] === 'Ref');
      if (ref.length !== 1) return null;
      const minRisk = ref[0].values[1];
      return rows.map(r => {
        const [scope, risk, gain] = r.values;
        if (scope === 'Ref') {
          return { ...r, score: -999, possible: true, reason: `Ref sets minimum Risk scope at > ${minRisk}.` };
        }
        const ok = risk > minRisk;
        return {
          ...r,
          score: ok ? gain : 0,
          possible: true,
          reason: ok ? `Active Risk ${risk} > Ref ${minRisk}, Gain ${gain}.` : `Active Risk ${risk} ≤ Ref ${minRisk}.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 4 · PREDICTIVE & QUANTITATIVE (#36, #39, #41)
  // =========================================================================
  {
    id: 'coupled-hypo-surge-double',
    number: 36,
    partner: 46,
    domain: 'hemorrhage',
    title: 'Hypothetical surge doubling',
    question: 'Hypothetical surge: if Trauma bleed doubles (2×Bleed), which Case exceeds Cap bay’s limit with lowest Hgb (blood pigment)?',
    fields: ['Role', 'Bleed/Cap', 'Hgb g/dL'],
    term: 'Hypothetical stress-testing doubles each patient’s bleeding rate against the wing’s transfusion capacity to catch vulnerable bays early.',
    buildWing(rng) {
      const hS = pick(rng, [0, 1, 2]);
      const cap = pick(rng, [900, 1000, 1100]);
      const half = cap / 2;
      return shuffle(rng, [
        ['Cap', cap, 13 + hS],
        ['Case', half + 50, 7 + hS],  // 2x > cap -> winner (Hgb 7)
        ['Case', half + 150, 9 + hS], // 2x > cap -> runner-up (Hgb 9)
        ['Case', half - 50, 6 + hS],  // 2x < cap -> trap lowest Hgb
        ['Case', half - 150, 10 + hS],
      ]);
    },
    scoreWing(rows) {
      const capRow = rows.filter(r => r.values[0] === 'Cap');
      if (capRow.length !== 1) return null;
      const limit = capRow[0].values[1];
      return rows.map(r => {
        const [role, val, hgb] = r.values;
        if (role === 'Cap') {
          return { ...r, score: -999, possible: true, reason: `Cap bay sets wing surge limit at ${limit} mL.` };
        }
        const doubled = val * 2;
        const ok = doubled > limit;
        return {
          ...r,
          score: ok ? 30 - hgb : 0,
          possible: true,
          reason: ok ? `Doubled bleed ${doubled} mL > Cap ${limit} mL, Hgb ${hgb} g/dL.` : `Doubled bleed ${doubled} mL fits ≤ Cap ${limit} mL.`,
        };
      });
    },
  },
  {
    id: 'coupled-extrap-lactate',
    number: 39,
    partner: 37,
    domain: 'shock',
    title: 'Next-hour lactate slope',
    question: 'Extrapolate 1h Lactate (acid) = Now + (Now−Pre). Above wing median forecast, whose BP mmHg is lowest?',
    fields: ['Pre Lac', 'Now Lac', 'BP mmHg'],
    term: 'Linear extrapolation projects the latest acid slope one hour forward across peers to spot impending metabolic collapse.',
    buildWing(rng) {
      const lS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        [3 + lS, 7 + lS, 78 + bS], // proj 11 > med 7 -> winner (BP 78)
        [4 + lS, 7 + lS, 86 + bS], // proj 10 > med 7 -> runner-up (BP 86)
        [5 + lS, 6 + lS, 72 + bS], // proj 7 = med -> trap
        [6 + lS, 5 + lS, 70 + bS], // proj 4 < med -> trap lowest BP
        [8 + lS, 7 + lS, 98 + bS], // proj 6 < med
      ]);
    },
    scoreWing(rows) {
      const projs = rows.map(r => r.values[1] + (r.values[1] - r.values[0]));
      const medP = medianOf(projs);
      return rows.map((r, i) => {
        const [pre, now, bp] = r.values;
        const p = projs[i];
        const ok = p > medP;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: `Extrapolated Lactate ${now}+(${now}−${pre})=${p} (med ${medP}), BP ${bp} mmHg.`,
        };
      });
    },
  },
  {
    id: 'coupled-math-fluid-balance',
    number: 41,
    partner: 40,
    domain: 'hemorrhage',
    title: 'Net haemorrhage balance',
    question: 'Net loss = Bleed − Fluid (blood balance). Among bays strictly above wing median net loss, highest HR bpm?',
    fields: ['Bleed mL', 'Fluid mL', 'HR bpm'],
    term: 'Quantitative volume balance subtracts infused fluid from blood loss across the wing to isolate under-replaced haemorrhage.',
    buildWing(rng) {
      const fS = pick(rng, [0, 50, 100]);
      const hS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        [900 + fS, 300 + fS, 134 + hS], // net 600 > med 300 -> winner (HR 134)
        [800 + fS, 350 + fS, 122 + hS], // net 450 > med 300 -> runner-up (HR 122)
        [700 + fS, 400 + fS, 140 + hS], // net 300 = med -> trap
        [600 + fS, 450 + fS, 148 + hS], // net 150 < med -> trap highest HR
        [550 + fS, 500 + fS, 108 + hS], // net 50 < med
      ]);
    },
    scoreWing(rows) {
      const nets = rows.map(r => r.values[0] - r.values[1]);
      const medN = medianOf(nets);
      return rows.map((r, i) => {
        const [bleed, fluid, hr] = r.values;
        const net = nets[i];
        const ok = net > medN;
        return {
          ...r,
          score: ok ? hr : 0,
          possible: true,
          reason: `Net loss ${bleed}−${fluid}=${net} mL (med ${medN} mL), HR ${hr} bpm.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 5 · STRATEGIC & SYSTEMIC (#47, #48, #51, #52)
  // =========================================================================
  {
    id: 'coupled-instrumental-lever',
    number: 47,
    partner: 46,
    domain: 'airway',
    title: 'Fastest oxygenation lever',
    question: 'Goal bay sets target SpO₂ (oxygen) gain. Which Case bay reaches ≥ Goal gain in fewest Prep min?',
    fields: ['Role', 'Gain %', 'Prep m'],
    term: 'Instrumental triage locks onto the required oxygen-gain target first, then selects the fastest intervention that achieves it.',
    buildWing(rng) {
      const gS = pick(rng, [0, 1, 2]);
      const pS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Goal', 8 + gS, 12 + pS],
        ['Case', 9 + gS, 4 + pS],  // >=8 -> winner (Prep 4)
        ['Case', 11 + gS, 6 + pS], // >=8 -> runner-up (Prep 6)
        ['Case', 6 + gS, 2 + pS],  // <8 -> trap fastest Prep 2
        ['Case', 5 + gS, 9 + pS],  // enables Role swap!
      ]);
    },
    scoreWing(rows) {
      const goal = rows.filter(r => r.values[0] === 'Goal');
      if (goal.length !== 1) return null;
      const target = goal[0].values[1];
      return rows.map(r => {
        const [role, gain, prep] = r.values;
        if (role === 'Goal') {
          return { ...r, score: -999, possible: true, reason: `Goal bay sets target SpO₂ gain at ≥ ${target}%.` };
        }
        const ok = gain >= target;
        return {
          ...r,
          score: ok ? 50 - prep : 0,
          possible: true,
          reason: ok ? `Gain +${gain}% meets ≥${target}% goal in ${prep} min.` : `Gain +${gain}% falls short of ${target}% goal.`,
        };
      });
    },
  },
  {
    id: 'coupled-second-order-gut',
    number: 48,
    partner: 42,
    domain: 'shock',
    title: 'Pressor gut-flow rebound',
    question: 'Second-order effect: Pressor (BP drug) cuts gut flow (Base − Pressor). Below wing median residual Flow, highest Lac?',
    fields: ['Base Flow', 'Pressor', 'Lactate'],
    term: 'Second-order reasoning checks how a first-order vasopressor rescue secondarily starves organ perfusion across the wing.',
    buildWing(rng) {
      const fS = pick(rng, [0, 4, 8]);
      const lS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [24 + fS, 16 + fS, 9 + lS],  // res 8 < med 14 -> winner (Lac 9)
        [26 + fS, 15 + fS, 7 + lS],  // res 11 < med 14 -> runner-up (Lac 7)
        [28 + fS, 14 + fS, 10 + lS], // res 14 = med -> trap
        [30 + fS, 10 + fS, 12 + lS], // res 20 > med -> trap highest Lac
        [32 + fS, 9 + fS, 5 + lS],   // res 23 > med
      ]);
    },
    scoreWing(rows) {
      const residuals = rows.map(r => r.values[0] - r.values[1]);
      const medR = medianOf(residuals);
      return rows.map((r, i) => {
        const [base, press, lac] = r.values;
        const res = residuals[i];
        const ok = res < medR;
        return {
          ...r,
          score: ok ? lac : 0,
          possible: true,
          reason: `Residual gut flow ${base}−${press}=${res} (med ${medR}), Lactate ${lac}.`,
        };
      });
    },
  },
  {
    id: 'coupled-algo-airway-gate',
    number: 51,
    partner: 11,
    domain: 'airway',
    title: 'Algorithmic airway branch',
    question: 'Protocol bay sets airway-first cutoff (O₂ %). Among Trauma bays strictly below cutoff (<), who has highest Bleed?',
    fields: ['Role', 'O₂ %', 'Bleed mL'],
    term: 'Algorithmic triage branches on the wing’s oxygen cutoff before resolving secondary bleeding priority inside the hypoxic arm.',
    buildWing(rng) {
      const oS = pick(rng, [-2, 0, 2]);
      const bS = pick(rng, [0, 50, 100]);
      return shuffle(rng, [
        ['Protocol', 90 + oS, 150 + bS],
        ['Trauma', 86 + oS, 750 + bS], // <90 -> winner
        ['Trauma', 82 + oS, 600 + bS], // <90 -> runner-up
        ['Trauma', 94 + oS, 950 + bS], // >=90 -> trap highest bleed
        ['Trauma', 96 + oS, 400 + bS], // enables Role swap!
      ]);
    },
    scoreWing(rows) {
      const proto = rows.filter(r => r.values[0] === 'Protocol');
      if (proto.length !== 1) return null;
      const cut = proto[0].values[1];
      return rows.map(r => {
        const [role, o2, bleed] = r.values;
        if (role === 'Protocol') {
          return { ...r, score: -999, possible: true, reason: `Protocol sets hypoxic airway branch at O₂ < ${cut}%.` };
        }
        const ok = o2 < cut;
        return {
          ...r,
          score: ok ? bleed : 0,
          possible: true,
          reason: ok ? `O₂ ${o2}% < ${cut}% cutoff, Bleed ${bleed} mL.` : `O₂ ${o2}% meets/exceeds ${cut}% cutoff.`,
        };
      });
    },
  },
  {
    id: 'coupled-reverse-bleed-start',
    number: 52,
    partner: 6,
    domain: 'autopsy-mm',
    title: 'Retrograde onset audit',
    question: 'Bleed start = Found − Dur h (backtrack). Among bays starting strictly before wing median, highest Loss mL?',
    fields: ['Found h', 'Dur h', 'Loss mL'],
    term: 'Reverse post-mortem reconstruction subtracts bleed duration from discovery hour to expose which fatal haemorrhage started earliest.',
    buildWing(rng) {
      const tS = pick(rng, [0, 1, 2]);
      const mS = pick(rng, [0, 50, 100]);
      return shuffle(rng, [
        [9 + tS, 7, 850 + mS],  // start 2 < med 4 -> winner
        [8 + tS, 5, 700 + mS],  // start 3 < med 4 -> runner-up
        [10 + tS, 6, 900 + mS], // start 4 = med -> trap
        [11 + tS, 4, 980 + mS], // start 7 > med -> trap highest loss
        [12 + tS, 3, 500 + mS], // start 9 > med
      ]);
    },
    scoreWing(rows) {
      const starts = rows.map(r => r.values[0] - r.values[1]);
      const medS = medianOf(starts);
      return rows.map((r, i) => {
        const [found, dur, loss] = r.values;
        const start = starts[i];
        const ok = start < medS;
        return {
          ...r,
          score: ok ? loss : 0,
          possible: true,
          reason: `Backtracked start ${found}−${dur}=${start}h (med ${medS}h), Loss ${loss} mL.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 6 · CREATIVE & SYNTHETIC (#53, #59, #60)
  // =========================================================================
  {
    id: 'coupled-divergent-routes',
    number: 53,
    partner: 45,
    domain: 'triage',
    title: 'Multi-crew spillover triage',
    question: 'Lead crew takes highest Acuity; Backup takes shortest remaining Wait m. Among left bays, worst O₂ deficit (hypoxia)?',
    fields: ['Acuity', 'Wait m', 'Deficit %'],
    term: 'Divergent staffing maps which bays two upstream crews will clear so your team explores the highest hypoxic spillover left uncovered.',
    buildWing(rng) {
      const aS = pick(rng, [0, 1, 2]);
      const wS = pick(rng, [0, 2, 4]);
      const dS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [10 + aS, 14 + wS, 12 + dS], // Lead takes (highest Acuity)
        [7 + aS, 4 + wS, 14 + dS],   // Backup takes (shortest rem Wait)
        [8 + aS, 10 + wS, 10 + dS],  // Left -> winner (Deficit 10)
        [6 + aS, 12 + wS, 7 + dS],   // Left -> runner-up (Deficit 7)
        [5 + aS, 8 + wS, 4 + dS],    // Left
      ]);
    },
    scoreWing(rows) {
      const byAc = rows.slice().sort((a, b) => b.values[0] - a.values[0]);
      if (byAc[0].values[0] === byAc[1].values[0]) return null;
      const lead = byAc[0];
      const rem1 = rows.filter(r => r !== lead).sort((a, b) => a.values[1] - b.values[1]);
      if (rem1[0].values[1] === rem1[1].values[1]) return null;
      const backup = rem1[0];
      return rows.map(r => {
        const [ac, wait, def] = r.values;
        if (r === lead) return { ...r, score: -999, possible: true, reason: `Claimed by Lead crew (highest Acuity ${ac}).` };
        if (r === backup) return { ...r, score: -998, possible: true, reason: `Claimed by Backup crew (shortest remaining Wait ${wait}m).` };
        return { ...r, score: def, possible: true, reason: `Unclaimed after Lead/Backup; O₂ deficit ${def}%.` };
      });
    },
  },
  {
    id: 'coupled-generative-clotkit',
    number: 59,
    partner: 19,
    domain: 'hemorrhage',
    title: 'Pooled clotting kit',
    question: 'Spare bay pools factor (clotting) kit with one Trauma bay (sum ≥12 U). Qualifying Trauma bay with lowest BP?',
    fields: ['Role', 'Factor U', 'BP mmHg'],
    term: 'Generative resource pooling pairs spare wing clotting factor with a bay’s stock to hit the 12-unit haemostasis threshold.',
    buildWing(rng) {
      const spare = pick(rng, [3, 4, 5]);
      const need = 12 - spare;
      const bS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        ['Spare', spare, 112 + bS],
        ['Trauma', need, 76 + bS],     // exact 12 -> winner (BP 76)
        ['Trauma', need + 1, 84 + bS], // >=12 -> runner-up (BP 84)
        ['Trauma', need - 1, 68 + bS], // <12 -> trap lowest BP
        ['Trauma', need + 2, 92 + bS],
      ]);
    },
    scoreWing(rows) {
      const sp = rows.filter(r => r.values[0] === 'Spare');
      if (sp.length !== 1) return null;
      const pool = sp[0].values[1];
      return rows.map(r => {
        const [role, u, bp] = r.values;
        if (role === 'Spare') {
          return { ...r, score: -999, possible: true, reason: `Spare bay contributes ${pool} factor units to any Trauma pair.` };
        }
        const total = pool + u;
        const ok = total >= 12;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: ok ? `Pools ${pool}+${u}=${total} U (≥12), BP ${bp} mmHg.` : `Pools ${pool}+${u}=${total} U, short of 12 U.`,
        };
      });
    },
  },
  {
    id: 'coupled-decomp-shift-surge',
    number: 60,
    partner: 74,
    domain: 'autopsy-mm',
    title: 'Early-vs-late decomposition',
    question: 'Decompose shift: drop lowest Severity bay (minor). Among remaining 4, whose Late−Early surge (worsening) is largest?',
    fields: ['Severity', 'Early', 'Late'],
    term: 'Decompositional audit screens out minor baseline charts first, then isolates the sharpest late-shift deterioration across the rest.',
    buildWing(rng) {
      const sS = pick(rng, [0, 1, 2]);
      const eS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        [2 + sS, 1 + eS, 14 + eS], // lowest Severity -> dropped! (surge 13 trap)
        [7 + sS, 4 + eS, 12 + eS], // surge 8 -> winner
        [5 + sS, 5 + eS, 11 + eS], // surge 6 -> runner-up
        [8 + sS, 6 + eS, 10 + eS], // surge 4
        [4 + sS, 8 + eS, 9 + eS],  // surge 1
      ]);
    },
    scoreWing(rows) {
      const bySev = rows.slice().sort((a, b) => a.values[0] - b.values[0]);
      if (bySev[0].values[0] === bySev[1].values[0]) return null;
      const minor = bySev[0];
      return rows.map(r => {
        const [sev, early, late] = r.values;
        const surge = late - early;
        if (r === minor) {
          return { ...r, score: -999, possible: true, reason: `Dropped as lowest Severity (${sev}) baseline bay.` };
        }
        return {
          ...r,
          score: surge + 50,
          possible: true,
          reason: `Kept (Severity ${sev}): Late−Early surge = ${late}−${early}=${surge}.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 7 · SOCIAL, PSYCHOLOGICAL & ETHICAL (#63, #64, #69, #70)
  // =========================================================================
  {
    id: 'coupled-mentalistic-brief',
    number: 63,
    partner: 62,
    domain: 'family-ethics',
    title: 'Outdated family belief',
    question: 'Brief bay sets last family update hour (belief). Which Case bay crashed AFTER Brief with highest Distress?',
    fields: ['Role', 'Hour', 'Distress'],
    term: 'Mentalistic tracking identifies families still holding an outdated calm update after their loved one already deteriorated.',
    buildWing(rng) {
      const base = pick(rng, [3, 4, 5]);
      const dS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Brief', base, 2 + dS],
        ['Case', base + 1, 8 + dS],  // after Brief -> winner
        ['Case', base + 2, 6 + dS],  // after Brief -> runner-up
        ['Case', base - 1, 10 + dS], // before Brief -> trap highest distress
        ['Case', base + 3, 4 + dS],
      ]);
    },
    scoreWing(rows) {
      const brief = rows.filter(r => r.values[0] === 'Brief');
      if (brief.length !== 1) return null;
      const briefH = brief[0].values[1];
      return rows.map(r => {
        const [role, hr, dist] = r.values;
        if (role === 'Brief') {
          return { ...r, score: -999, possible: true, reason: `Last family Briefing occurred at hour ${briefH}.` };
        }
        const after = hr > briefH;
        return {
          ...r,
          score: after ? dist : 0,
          possible: true,
          reason: after ? `Crashed at ${hr}h (after ${briefH}h brief), Distress ${dist}.` : `Crashed at ${hr}h, already covered by ${briefH}h brief.`,
        };
      });
    },
  },
  {
    id: 'coupled-motivational-push',
    number: 64,
    partner: 71,
    domain: 'family-ethics',
    title: 'Advocate pressure guard',
    question: 'Guard against pressure (advocate bias): drop highest Push bay; among remaining 4, highest Need−Wait (unmet urgency)?',
    fields: ['Push', 'Need', 'Wait m'],
    term: 'Motivational screening separates noisy external lobbying from objective unmet clinical urgency across quieter bays.',
    buildWing(rng) {
      const nS = pick(rng, [0, 2, 4]);
      const wS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [10, 20 + nS, 2 + wS], // highest Push -> dropped! (diff 18 trap)
        [6, 18 + nS, 4 + wS],  // diff 14 -> winner
        [8, 16 + nS, 5 + wS],  // diff 11 -> runner-up
        [4, 14 + nS, 6 + wS],  // diff 8
        [2, 12 + nS, 8 + wS],  // diff 4
      ]);
    },
    scoreWing(rows) {
      const byPush = rows.slice().sort((a, b) => b.values[0] - a.values[0]);
      if (byPush[0].values[0] === byPush[1].values[0]) return null;
      const loudest = byPush[0];
      return rows.map(r => {
        const [push, need, wait] = r.values;
        const gap = need - wait;
        if (r === loudest) {
          return { ...r, score: -999, possible: true, reason: `Dropped: highest external Push (${push}/10) lobby pressure.` };
        }
        return {
          ...r,
          score: gap + 50,
          possible: true,
          reason: `Unpressured audit (Push ${push}): Need−Wait = ${need}−${wait}=${gap}.`,
        };
      });
    },
  },
  {
    id: 'coupled-narrative-arc',
    number: 69,
    partner: 63,
    domain: 'family-ethics',
    title: 'Full-shift clinical arc',
    question: 'Full-shift arc (trajectory): track Peak−Admit severity jump. Above wing median jump, whose Age is youngest?',
    fields: ['Admit', 'Peak', 'Age y'],
    term: 'Narrative review connects each patient’s opening admission score to their peak crisis so sudden deteriorations are explained clearly.',
    buildWing(rng) {
      const sS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 3, 6]);
      return shuffle(rng, [
        [2 + sS, 10 + sS, 28 + aS], // jump 8 > med 4 -> winner (Age 28)
        [3 + sS, 9 + sS, 36 + aS],  // jump 6 > med 4 -> runner-up (Age 36)
        [4 + sS, 8 + sS, 22 + aS],  // jump 4 = med -> trap
        [5 + sS, 7 + sS, 19 + aS],  // jump 2 < med -> trap youngest Age
        [6 + sS, 7 + sS, 54 + aS],  // jump 1 < med
      ]);
    },
    scoreWing(rows) {
      const jumps = rows.map(r => r.values[1] - r.values[0]);
      const medJ = medianOf(jumps);
      return rows.map((r, i) => {
        const [admit, peak, age] = r.values;
        const jump = jumps[i];
        const ok = jump > medJ;
        return {
          ...r,
          score: ok ? 150 - age : 0,
          possible: true,
          reason: `Shift arc jump +${jump} (${admit}→${peak}, med +${medJ}), Age ${age}y.`,
        };
      });
    },
  },
  {
    id: 'coupled-perspectival-dual',
    number: 70,
    partner: 56,
    domain: 'family-ethics',
    title: 'Surgeon vs family floor',
    question: 'Dual perspective: Surv ≥ Surg bay’s Surv AND Comfort ≥ Fam bay’s Comfort (patient peace). Highest Surv+Comfort?',
    fields: ['View', 'Surv', 'Comfort'],
    term: 'Perspectival ethics satisfies both the surgeon’s survival floor and the family’s comfort floor before ranking combined quality.',
    buildWing(rng) {
      const sS = pick(rng, [0, 1, 2]);
      const cS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Surg', 7 + sS, 4 + cS],  // Surv floor 7
        ['Fam', 3 + sS, 6 + cS],   // Comfort floor 6
        ['Case', 8 + sS, 9 + cS],  // >=7 & >=6, sum 17 -> winner
        ['Case', 9 + sS, 7 + cS],  // >=7 & >=6, sum 16 -> runner-up
        ['Case', 10 + sS, 5 + cS], // Comfort<6 -> trap highest Surv
      ]);
    },
    scoreWing(rows) {
      const surg = rows.filter(r => r.values[0] === 'Surg');
      const fam = rows.filter(r => r.values[0] === 'Fam');
      if (surg.length !== 1 || fam.length !== 1) return null;
      const survFloor = surg[0].values[1];
      const comfFloor = fam[0].values[2];
      return rows.map(r => {
        const [view, surv, comf] = r.values;
        if (view === 'Surg') return { ...r, score: -999, possible: true, reason: `Surgeon perspective sets Surv floor ≥ ${survFloor}.` };
        if (view === 'Fam') return { ...r, score: -998, possible: true, reason: `Family perspective sets Comfort floor ≥ ${comfFloor}.` };
        const ok = surv >= survFloor && comf >= comfFloor;
        return {
          ...r,
          score: ok ? surv + comf : 0,
          possible: true,
          reason: ok ? `Meets Surv ≥${survFloor} & Comfort ≥${comfFloor}; combined ${surv}+${comf}=${surv + comf}.` : `Fails dual floor (Surv ${surv} vs ${survFloor}, Comfort ${comf} vs ${comfFloor}).`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 8 · METACOGNITIVE & EPISTEMOLOGICAL (#73, #76, #78, #79)
  // =========================================================================
  {
    id: 'coupled-reflective-alarm',
    number: 73,
    partner: 71,
    domain: 'autopsy-mm',
    title: 'Hindsight alarm bias audit',
    question: 'Reflective audit (anti-anchor): drop highest initial Alarm bay; among remaining 4, largest Final−Base jump?',
    fields: ['Alarm', 'Base', 'Final'],
    term: 'Reflective M&M review strips away the loudest opening monitor alarm to see which quieter bay deteriorated fastest.',
    buildWing(rng) {
      const bS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        [10, 4 + bS, 19 + bS], // highest Alarm -> dropped! (jump 15 trap)
        [6, 5 + bS, 15 + bS],  // jump 10 -> winner
        [8, 6 + bS, 14 + bS],  // jump 8 -> runner-up
        [4, 7 + bS, 12 + bS],  // jump 5
        [2, 9 + bS, 11 + bS],  // jump 2
      ]);
    },
    scoreWing(rows) {
      const byAl = rows.slice().sort((a, b) => b.values[0] - a.values[0]);
      if (byAl[0].values[0] === byAl[1].values[0]) return null;
      const loudest = byAl[0];
      return rows.map(r => {
        const [al, base, fin] = r.values;
        const jump = fin - base;
        if (r === loudest) {
          return { ...r, score: -999, possible: true, reason: `Dropped: loudest opening Alarm (${al}/10) anchor.` };
        }
        return {
          ...r,
          score: jump + 50,
          possible: true,
          reason: `Audited bay (Alarm ${al}): Final−Base jump = ${fin}−${base}=${jump}.`,
        };
      });
    },
  },
  {
    id: 'coupled-heuristic-frugal',
    number: 76,
    partner: 46,
    domain: 'triage',
    title: 'Fast-frugal surge screen',
    question: 'Fast-frugal rule (shortcut): treat bays with Prep < wing median AND Bleed > wing median. Highest HR bpm?',
    fields: ['Prep m', 'Bleed mL', 'HR bpm'],
    term: 'A fast-and-frugal mass-casualty heuristic combines quick setup with heavy bleeding across peers to stabilize salvageable shock immediately.',
    buildWing(rng) {
      const pS = pick(rng, [0, 2, 4]);
      const bS = pick(rng, [0, 50, 100]);
      const hS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        [4 + pS, 850 + bS, 134 + hS], // Prep<8, Bleed>650 -> winner
        [6 + pS, 750 + bS, 122 + hS], // Prep<8, Bleed>650 -> runner-up
        [8 + pS, 650 + bS, 140 + hS], // median anchor
        [12 + pS, 500 + bS, 148 + hS], // trap highest HR
        [10 + pS, 550 + bS, 108 + hS],
      ]);
    },
    scoreWing(rows) {
      const medPrep = medianOf(rows.map(r => r.values[0]));
      const medBleed = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [prep, bleed, hr] = r.values;
        const ok = prep < medPrep && bleed > medBleed;
        return {
          ...r,
          score: ok ? hr : 0,
          possible: true,
          reason: `Prep ${prep}m (med ${medPrep}m), Bleed ${bleed} mL (med ${medBleed} mL), HR ${hr} bpm.`,
        };
      });
    },
  },
  {
    id: 'coupled-ontological-driver',
    number: 78,
    partner: 13,
    domain: 'autopsy-mm',
    title: 'Driver vs bystander split',
    question: 'Separate Drivers (primary) from Bystanders: admit Driver bays with Acid > max Bystander Acid. Lowest BP mmHg?',
    fields: ['Kind', 'Acid', 'BP mmHg'],
    term: 'Ontological partitioning separates primary pathological drivers from secondary bystander findings before setting an acid severity bar.',
    buildWing(rng) {
      const aS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        ['Bystand', 5 + aS, 92 + bS], // max Bystand = 5+aS
        ['Bystand', 3 + aS, 98 + bS],
        ['Driver', 7 + aS, 76 + bS],  // >5+aS -> winner (BP 76)
        ['Driver', 8 + aS, 84 + bS],  // >5+aS -> runner-up (BP 84, enables Kind swap!)
        ['Driver', 4 + aS, 68 + bS],  // <=5+aS -> trap lowest BP
      ]);
    },
    scoreWing(rows) {
      const bys = rows.filter(r => r.values[0] === 'Bystand');
      if (!bys.length) return null;
      const maxBys = Math.max(...bys.map(r => r.values[1]));
      return rows.map(r => {
        const [kind, acid, bp] = r.values;
        if (kind === 'Bystand') {
          return { ...r, score: -999, possible: true, reason: `Bystander category (Acid ${acid}); Bystander ceiling is ${maxBys}.` };
        }
        const ok = acid > maxBys;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: ok ? `Driver Acid ${acid} > Bystander max ${maxBys}, BP ${bp} mmHg.` : `Driver Acid ${acid} ≤ Bystander max ${maxBys}.`,
        };
      });
    },
  },
  {
    id: 'coupled-analogical-schema',
    number: 79,
    partner: 21,
    domain: 'neuro-tox',
    title: 'Perfusion-gap schema transfer',
    question: 'Schema bay sets target BP−ICP (brain perfusion) gap. Which Trauma bay matches Schema’s BP−ICP gap closest?',
    fields: ['Role', 'BP mmHg', 'ICP'],
    term: 'Analogical abstraction lifts the cerebral perfusion pressure gap (BP − ICP) from a reference schema and transfers it across bays.',
    buildWing(rng) {
      const bS = pick(rng, [0, 4, 8]);
      const iS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        ['Schema', 86 + bS, 20 + iS], // gap 66
        ['Trauma', 90 + bS, 22 + iS], // gap 68 (diff 2 -> winner)
        ['Trauma', 82 + bS, 23 + iS], // gap 59 (diff 7 -> runner-up)
        ['Trauma', 98 + bS, 16 + iS], // gap 82 (diff 16)
        ['Trauma', 74 + bS, 26 + iS], // gap 48 (diff 18)
      ]);
    },
    scoreWing(rows) {
      const sch = rows.filter(r => r.values[0] === 'Schema');
      if (sch.length !== 1) return null;
      const targetGap = sch[0].values[1] - sch[0].values[2];
      return rows.map(r => {
        const [role, bp, icp] = r.values;
        const gap = bp - icp;
        if (role === 'Schema') {
          return { ...r, score: -999, possible: true, reason: `Schema bay perfusion gap BP−ICP is ${bp}−${icp}=${targetGap}.` };
        }
        const diff = Math.abs(gap - targetGap);
        return {
          ...r,
          score: 200 - diff,
          possible: true,
          reason: `BP−ICP gap ${gap} differs from Schema (${targetGap}) by ${diff}.`,
        };
      });
    },
  },
]);

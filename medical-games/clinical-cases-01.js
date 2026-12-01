// Higher scores answer the case question. Directions and definitions needed
// for the call appear in the question or in the three clinical observations.
const signed = n => n < 0 ? String(n) : '+' + n;

function recentExposure(exposure, fever) {
  const elapsed = fever - exposure;
  return elapsed >= 1 && elapsed <= 5;
}

function unopposedDraws(reports) {
  const growing = new Set(reports.filter(letter => letter === letter.toUpperCase()));
  return [...growing].filter(letter => !reports.includes(letter.toLowerCase()));
}

function calibratedGlucose(atTwo, atFour, current) {
  return atFour === atTwo + 2 ? current - (atTwo - 2) : current * 2 / atTwo;
}

function plasmaMix(small, large, required) {
  for (const smallCount of [1, 2]) {
    for (const largeCount of [1, 2]) {
      if (smallCount * small + largeCount * large === required) {
        return [smallCount, largeCount];
      }
    }
  }
  return null;
}

const oneSizeFits = (small, large, required) =>
  [small, 2 * small, large, 2 * large].includes(required);

export const cases01 = [
  {
    number: 1, title: 'Shock differential', domain: 'shock', partner: 40,
    term: 'Haemorrhage (bleeding) presents cold with low central venous pressure (CVP); sepsis presents warm with low CVP; cardiogenic pump failure presents cold with high CVP.',
    question: 'Shock: haemorrhage (bleed)=cold(<37.5)+low CVP (vein≤8); sepsis (infection)=warm+low; pump=cold+high. Who matches?',
    fields: ['Temp °C', 'CVP mmHg', 'Claim'],
    values: [[35, 36, 38, 39], [3, 6, 11, 15], ['bleed', 'sepsis', 'pump']],
    score: (temp, cvp, claim) => {
      if (claim === 'bleed') return temp < 37.5 && cvp <= 8;
      if (claim === 'sepsis') return temp >= 37.5 && cvp <= 8;
      return temp < 37.5 && cvp > 8;
    },
    explain: (temp, cvp, claim) => `Temp ${temp}°C (${temp < 37.5 ? 'cold' : 'warm'}) and CVP ${cvp} mmHg (${cvp <= 8 ? 'low' : 'high'}). Claimed ${claim} requires ${claim === 'bleed' ? 'cold + low CVP' : claim === 'sepsis' ? 'warm + low CVP' : 'cold + high CVP'}.`,
  },
  {
    number: 2, title: 'Toxidrome abduction', domain: 'neuro-tox', partner: 4,
    term: 'A toxidrome is a characteristic poison pattern: opioids cause pinpoint pupils and slow breathing; nerve agents cause pinpoint pupils and fast breathing; cocaine causes wide pupils and fast breathing; tricyclics (TCA) cause wide pupils and slow breathing.',
    question: 'Toxidrome (poison): opioid=≤2mm+≤10/m; nerve=≤2+≥20; cocaine=≥6+≥20; TCA=≥6+≤10. Who fits?',
    fields: ['Pupil mm', 'Resp /min', 'Suspect'],
    values: [[1, 2, 6, 8], [6, 9, 22, 28], ['opioid', 'nerve', 'cocaine', 'TCA']],
    score: (pupil, resp, suspect) => {
      if (suspect === 'opioid') return pupil <= 2 && resp <= 10;
      if (suspect === 'nerve') return pupil <= 2 && resp >= 20;
      if (suspect === 'cocaine') return pupil >= 6 && resp >= 20;
      return pupil >= 6 && resp <= 10;
    },
    explain: (pupil, resp, suspect) => `Pupil ${pupil} mm (${pupil <= 2 ? 'pinpoint' : 'wide'}) and breathing ${resp}/min (${resp <= 10 ? 'slow' : 'fast'}). Suspect ${suspect} matches only its exact pupil–breathing pair.`,
  },
  {
    number: 3, title: 'Transfusion fever', domain: 'hemorrhage', partner: 30,
    term: 'Plasma is the liquid part of blood. The specified exposure window belongs to this case review. Timing can eliminate candidates without establishing the cause.',
    question: 'This review counts triggers 1–5min pre-fever. Whose plasma (blood fluid) alone fits?',
    fields: ['Dye', 'Fever min', 'Plasma min'],
    values: [[1, 6, 10], [7, 11, 15], [2, 7, 12]],
    score: (dye, fever, plasma) => recentExposure(plasma, fever) && !recentExposure(dye, fever),
    explain: (dye, fever, plasma) => `Fever minus plasma time is ${fever - plasma} min, versus ${fever - dye} min for dye. Only intervals from 1 through 5 count in this review.`,
  },
  {
    number: 4, title: 'Lung vent test', domain: 'airway', partner: 5,
    term: 'Opening a chest vent lets trapped air escape so a collapsed lung expands. Clamping the vent again distinguishes a reversible air leak from sustained lung recovery.',
    question: 'Opening a chest vent lifts lung expansion (air volume). Whose gain reverses on clamping, proving leak?',
    fields: ['Clamped mL', 'Open mL', 'Reclamped mL'],
    values: [[280, 350, 420], [300, 380, 450], [280, 350, 420]],
    score: (before, opened, reclamped) => opened > before && reclamped === before,
    explain: (before, opened, reclamped) => `Opening changed expansion by ${signed(opened - before)} mL. After reclamping, the net shift from baseline was ${signed(reclamped - before)} mL. A fully reversed gain leaves zero difference.`,
  },
  {
    number: 5, title: 'Shock reversal', domain: 'shock', partner: 30,
    term: 'Cardioversion restores normal heartbeat rhythm. Timing distinguishes two proposed causes when only one happened before the response.',
    question: 'Cardioversion (rhythm fix) or fluid? Whose pressure rise could follow only cardioversion?',
    fields: ['Rhythm min', 'Rise min', 'Fluid min'],
    values: [[2, 4, 7, 9], [3, 5, 7, 10], [4, 6, 8, 12]],
    score: (rhythm, rise, fluid) => rhythm < rise && rise < fluid,
    explain: (rhythm, rise, fluid) => `Rhythm recovered at ${rhythm}, pressure rose at ${rise}, and fluid arrived at ${fluid} minutes. Each proposed cause must precede the rise.`,
  },
  {
    number: 6, title: 'Rival pump faults', domain: 'autopsy-mm', partner: 8,
    term: 'The fault review considers a kink or loss of electrical power. This pump retains power for three minutes after a cut. A line kink can interrupt delivery immediately or within the following two minutes.',
    question: 'Here kinks stop flow in 0–2min. Whose compatible stop most precedes battery expiry (cut+3min)?',
    fields: ['Cut? min', 'Kink? min', 'Stop min'],
    values: [[2, 4, 6, 8], [3, 5, 6, 8], [4, 6, 8, 9]],
    score: (cut, kink, stop) => kink <= stop && stop <= kink + 2 ? Math.max(0, cut + 3 - stop) : 0,
    explain: (cut, kink, stop) => `The kink can stop flow from minute ${kink} through ${kink + 2}; backup expires at ${cut + 3}. The recorded stop at ${stop} must fit the kink window and occur before that expiry.`,
  },
  {
    number: 7, title: 'Acid-base buffer ratio', domain: 'shock', partner: 40,
    term: 'Henderson-Hasselbalch acid-base balance tracks bicarbonate Base divided by dissolved CO₂ waste gas; falling below the safe floor marks uncompensated acidosis.',
    question: 'Buffer (acid-base) = Base ÷ CO₂ (waste gas). Whose ratio falls furthest below Floor?',
    fields: ['Base', 'CO₂', 'Floor'],
    values: [[12, 18, 24, 30], [30, 40, 50, 60], [0.4, 0.5, 0.6, 0.7]],
    score: (base, co2, floor) => Math.max(0, floor - base / co2),
    explain: (base, co2, floor) => `Buffer ratio is ${base}÷${co2} = ${Number((base / co2).toFixed(2))} against safe floor ${floor} (deficit ${Number(Math.max(0, floor - base / co2).toFixed(2))}).`,
  },
  {
    number: 8, title: 'Uncertain arrest timing', domain: 'autopsy-mm', partner: 30,
    term: 'Arrest means effective circulation stopped. The delayed trace gives a window of possible event times. An alarm inside that window cannot establish which event came first.',
    question: 'Lag runs 0–max. Whose cardiac arrest (heart stop) could precede or follow the alarm?',
    fields: ['Trace sec', 'Max lag', 'Alarm sec'],
    values: [[43, 48, 53], [2, 6, 10], [39, 45, 51]],
    score: (trace, maxLag, alarm) => trace - maxLag < alarm && alarm < trace,
    explain: (trace, maxLag, alarm) => `The trace permits arrest from second ${trace - maxLag} through ${trace}. Both orders remain possible only if the alarm (${alarm}s) lies strictly inside that window.`,
  },
  {
    number: 9, title: 'Blood culture audit', domain: 'autopsy-mm', partner: 72,
    term: 'A blood culture checks for microbial growth. Repeating a report on one draw gives no additional independent draw. A conflicting repeat makes that draw inconclusive here.',
    question: 'Letters mark blood cultures (infection draws): caps positive, lower negative. Who has most unopposed positives?',
    fields: ['Lab 1', 'Lab 2', 'Lab 3'],
    values: Array.from({ length: 3 }, () => ['A', 'B', 'C', 'a', 'b', 'c']),
    score: (...reports) => unopposedDraws(reports).length,
    explain: (...reports) => {
      const supported = unopposedDraws(reports);
      return `Reports ${reports.join(', ')} leave ${supported.length} independently positive draw(s): ${supported.join(', ') || 'none'}. Matching letters refer to the same draw.`;
    },
  },
  {
    number: 10, title: 'Occult (hidden) bleeding', domain: 'hemorrhage', partner: 33,
    term: 'Odds above 1 to 1 favour bleeding. Each scan factor updates the odds reached after earlier evidence, so a later result can reverse the first conclusion.',
    question: 'Scans multiply occult (hidden) bleed odds. Whose exceeds 1 after A, finishes lowest below 1?',
    fields: ['Odds:1', 'Scan A×', 'Scan B×'],
    values: [[0.25, 0.5, 1, 2], [0.5, 1.5, 2, 3, 4], [0.25, 0.5, 1, 3]],
    score: (prior, first, second) => prior * first > 1 ? Math.max(0, 1 - prior * first * second) : 0,
    explain: (prior, first, second) => `Scan A changes ${prior} to ${prior * first} to 1. Scan B acts on that updated value, giving ${prior * first * second} to 1.`,
  },
  {
    number: 11, title: 'Respiratory acidosis', domain: 'airway', partner: 14,
    term: 'Respiratory acidosis occurs when retained CO₂ lowers blood pH below 7.35. Only a patient starting from a normal blood gas newly crosses into uncompensated respiratory acidosis.',
    question: 'CO₂ (waste gas)>45 with pH (acid)<7.35 marks acidosis (acid blood). Whose normal baseline crosses worst?',
    fields: ['Prior', 'CO₂ mmHg', 'pH'],
    values: [['normal', 'acidotic', 'alkalotic'], [38, 44, 50, 56], [7.28, 7.34, 7.38, 7.44]],
    score: (prior, co2, ph) => prior === 'normal' && co2 > 45 && ph < 7.35 ? (co2 - 45) + Math.round((7.35 - ph) * 100) : 0,
    explain: (prior, co2, ph) => `Baseline was ${prior}. Current gas shows CO₂ ${co2} mmHg and pH ${ph}. A new crossing requires a normal prior state plus both CO₂>45 and pH<7.35.`,
  },
  {
    number: 12, title: 'Lactate meter drift', domain: 'shock', partner: 39,
    term: 'Lactate tracks lethal tissue hypoperfusion in septic shock. Calibration tests known 2 and 4 mmol/L standards. Infer whether the analyzer adds or multiplies before reading the current septic value.',
    question: 'Septic lactate (acid shock) meter adds or multiplies constantly. Whose true lactate is most overstated?',
    fields: ['True=2', 'True=4', 'Current'],
    values: [[2, 3, 4, 5], [4, 5, 6, 7, 8, 10], [5, 6, 8, 9]],
    valid: (atTwo, atFour) => atFour === atTwo + 2 || atFour === 2 * atTwo,
    score: (atTwo, atFour, current) => current - calibratedGlucose(atTwo, atFour, current),
    explain: (atTwo, atFour, current) => {
      const model = atFour === atTwo + 2 ? `adds ${atTwo - 2}` : `multiplies by ${atTwo / 2}`;
      const actual = calibratedGlucose(atTwo, atFour, current);
      const display = value => {
        const rounded = Number(value.toFixed(2));
        return rounded === value ? String(value) : 'about ' + rounded;
      };
      return `True 2 and 4 mmol/L standards read ${atTwo} and ${atFour}. The matching septic lactate meter ${model}. A display of ${current} corresponds to ${display(actual)} mmol/L, an overstatement of ${display(current - actual)}.`;
    },
  },
  {
    number: 13, title: 'Graft dye audit', domain: 'triage', partner: 14,
    term: 'In this audit every confirmed graft tear underwent a contrast scan. The scan used a recorded amount of dye. A missing required dose can rule out a tear claim even with incomplete logs.',
    question: 'All graft tears got 8mL contrast (scan dye). Which tear claim has largest guaranteed shortfall?',
    fields: ['Logged mL', 'Extra ≤', 'Claim'],
    values: [[0, 2, 4, 6], [0, 1, 3, 5], ['tear', 'kink', 'both']],
    score: (logged, extra, claim) => claim === 'kink' ? 0 : Math.max(0, 8 - logged - extra),
    explain: (logged, extra, claim) => `The chart claims ${claim}. A tear implies a scan and hence 8 mL of dye. Even allowing unlogged dye, at most ${logged + extra} mL was available; the shortfall against a tear claim is ${claim === 'kink' ? 0 : Math.max(0, 8 - logged - extra)} mL.`,
  },
  {
    number: 14, title: '3D bronchoscopy conditional', domain: 'airway', partner: 29,
    term: 'In 3D airway orientation, a supine scope mirrors left-right (L↔R), a prone turn flips anterior-posterior (Ant↔Post), and combining both flips both axes.',
    question: '3D scope: Supine mirrors L↔R; Prone flips Ant↔Post (front/back); Both flips all. Whose lung plug matches?',
    fields: ['Posture', 'Scope', 'True'],
    values: [['Supine', 'Prone', 'Both'], ['L-Ant', 'L-Post', 'R-Ant', 'R-Post'], ['L-Ant', 'L-Post', 'R-Ant', 'R-Post']],
    score: (posture, scope, trueSite) => {
      const [lr, ap] = scope.split('-');
      const nLr = (posture === 'Supine' || posture === 'Both') ? (lr === 'L' ? 'R' : 'L') : lr;
      const nAp = (posture === 'Prone' || posture === 'Both') ? (ap === 'Ant' ? 'Post' : 'Ant') : ap;
      return trueSite === `${nLr}-${nAp}`;
    },
    explain: (posture, scope, trueSite) => {
      const [lr, ap] = scope.split('-');
      const nLr = (posture === 'Supine' || posture === 'Both') ? (lr === 'L' ? 'R' : 'L') : lr;
      const nAp = (posture === 'Prone' || posture === 'Both') ? (ap === 'Ant' ? 'Post' : 'Ant') : ap;
      return `With ${posture} orientation, scope ${scope} maps to true site ${nLr}-${nAp} (charted ${trueSite}).`;
    },
  },
  {
    number: 15, title: 'Artery→graft→capillaries→vein', domain: 'hemorrhage', partner: 7,
    term: 'Each differential pressure sensor compares two nearby sites. To infer the unmeasured artery-to-vein difference, orient each local comparison along the same path from artery through graft and capillary bed to vein.',
    question: 'Which vascular chain yields the highest perfusion (artery−vein) pressure drop?',
    fields: ['Graft−Art', 'Graft−Cap', 'Vein−Cap'],
    values: [[-8, -4, 2], [-2, 3, 6], [-7, -2, 4]],
    score: (graftMinusArtery, graftMinusCapillaries, veinMinusCapillaries) => -graftMinusArtery + graftMinusCapillaries - veinMinusCapillaries,
    explain: (ga, gb, vb) => `Artery minus graft is ${-ga}; graft minus bed is ${gb}; bed minus vein is ${-vb}. The linked differences give an unmeasured artery-minus-vein pressure of ${-ga + gb - vb} mmHg.`,
  },
  {
    number: 16, title: 'Blood infusion', domain: 'hemorrhage', partner: 3,
    term: 'Two independent lines are available for transfusing blood. Exactly one will clot. Checking each possible failure gives the guaranteed supply above or below this patient’s need.',
    question: 'One line clots. Whose guaranteed margin (flow−need) is highest?',
    fields: ['Line A', 'Line B', 'Need'],
    values: [[20, 40, 60, 80], [20, 40, 60, 80], [25, 35, 55, 65]],
    score: (a, b, need) => Math.min(a, b) - need,
    explain: (a, b, need) => `If line A clots, B can supply ${b} mL/min. If B clots, A can supply ${a}. The smaller surviving supply is ${Math.min(a, b)}, leaving ${Math.min(a, b) - need} mL/min relative to need.`,
  },
  {
    number: 17, title: 'Receptor blockade order', domain: 'neuro-tox', partner: 42,
    term: 'Drug order is non-commutative: a beta-blocker locks receptors before an agonist (activator) arrives (flat BP), whereas agonist first leaves partial rise (↑) after blockade.',
    question: 'Blocker→agonist (activator)=flat; agonist→blocker=↑; agonist+saline=↑↑; blocker+saline=↓. Whose BP matches order?',
    fields: ['1st drug', '2nd drug', 'Net BP'],
    values: [['Blocker', 'Agonist', 'Saline'], ['Blocker', 'Agonist', 'Saline'], ['↑↑', '↑', 'flat', '↓']],
    score: (first, second, bp) => {
      const expected = first === 'Blocker' && second === 'Agonist' ? 'flat'
        : first === 'Agonist' && second === 'Blocker' ? '↑'
        : (first === 'Agonist' || second === 'Agonist') ? '↑↑'
        : (first === 'Blocker' || second === 'Blocker') ? '↓'
        : 'flat';
      return bp === expected;
    },
    explain: (first, second, bp) => {
      const expected = first === 'Blocker' && second === 'Agonist' ? 'flat'
        : first === 'Agonist' && second === 'Blocker' ? '↑'
        : (first === 'Agonist' || second === 'Agonist') ? '↑↑'
        : (first === 'Blocker' || second === 'Blocker') ? '↓'
        : 'flat';
      return `Sequence ${first} then ${second} predicts net BP ${expected}. Recorded BP was ${bp}. Order matters when blocker precedes agonist.`;
    },
  },
  {
    number: 18, title: 'Recursive half-life toxicity', domain: 'neuro-tox', partner: 37,
    term: 'Exponential clearance halves residual toxin every half-life cycle (Dose ÷ 2^Cycles), so a smaller recent overdose can surpass a huge older ingestion.',
    question: 'Toxin halves each cycle (Dose ÷ 2^Cycles). Whose residual load exceeds toxic Limit most?',
    fields: ['Dose mg', 'Cycles', 'Limit mg'],
    values: [[48, 96, 144, 192], [1, 2, 3], [18, 24, 36, 48]],
    score: (dose, cycles, limit) => Math.max(0, dose / (1 << cycles) - limit),
    explain: (dose, cycles, limit) => `After ${cycles} half-life cycle(s), ${dose} mg halves to ${dose / (1 << cycles)} mg against toxic limit ${limit} mg (excess ${Math.max(0, dose / (1 << cycles) - limit)} mg).`,
  },
  {
    number: 19, title: 'Plasma after severe bleeding', domain: 'hemorrhage', partner: 20,
    term: 'Plasma is the liquid part of blood. An aliquot is a measured portion. The case reconstructs a recorded total from a small inventory of sealed portions.',
    question: 'Two whole aliquots (portions) per size. Whose recorded total requires both?',
    fields: ['Small mL', 'Large mL', 'Total mL'],
    values: [[10, 15, 20], [25, 30, 35], [45, 55, 70]],
    score: (small, large, total) => !oneSizeFits(small, large, total) && Boolean(plasmaMix(small, large, total)),
    explain: (small, large, total) => {
      if (oneSizeFits(small, large, total)) return `One size alone can make ${total} mL, so both sizes are unnecessary.`;
      const mix = plasmaMix(small, large, total);
      return mix
        ? `${mix[0]} × ${small} + ${mix[1]} × ${large} = ${total} mL. Neither size alone can reach the exact total.`
        : `With at most two of either size, no whole-portion combination makes ${total} mL.`;
    },
  },
  {
    number: 20, title: 'After arrest', domain: 'neuro-tox', partner: 30,
    term: 'An EEG records electrical activity in the brain. This review asks for a specified observation window. Timestamp order determines whether the entire recording lies inside it.',
    question: 'Whose 4-min EEG (brain trace) fits between drug clearance and recooling?',
    fields: ['Drug clears', 'EEG start', 'Recool min'],
    values: [[3, 5, 7, 9, 11], [2, 4, 6, 8, 12], [6, 8, 9, 13, 17]],
    score: (clear, start, recool) => start >= clear && start + 4 <= recool,
    explain: (clear, start, recool) => `The trace ran from minute ${start} to ${start + 4}. The allowed window opened at ${clear} and closed at ${recool}. Both ends of the recording must fit.`,
  },
  {
    number: 21, title: 'Haemoglobin after bleeding', domain: 'hemorrhage', partner: 40,
    term: 'Haemoglobin is the oxygen-carrying pigment in blood. A structural analogy can match the relationship between consecutive changes even when the quantities move in opposite directions.',
    question: 'Drain 20→30→50 mL. Whose haemoglobin (O₂ pigment) drops best match that 2:1 gain ratio?',
    fields: ['First g/L', 'Middle', 'Last'],
    values: [[120, 130, 140], [110, 120, 130], [70, 90, 110]],
    score: (first, mid, last) => {
      if (first <= mid || mid <= last) return 0;
      return 1 / (1 + Math.abs((mid - last) / (first - mid) - 2));
    },
    explain: (first, mid, last) => `The drain gained 10 then 20 mL (ratio 2). The patient's drops were ${first - mid} then ${mid - last} g/L. ${first > mid && mid > last ? `Their ratio is ${Number(((mid - last) / (first - mid)).toFixed(2))}.` : 'Both intervals must show a drop.'}`,
  },
  {
    number: 22, title: 'Masked dialysis blockage?', domain: 'shock', partner: 34,
    term: 'Dialysis exchanges fluid to remove waste. Equal volumes over equal times would give a steady cumulative trace. An abnormal midpoint challenges steady flow even with a plausible final total.',
    question: 'Steady dialysis (blood-filter) flow gives equal interval gains. Whose trace most breaks steady flow?',
    fields: ['0min mL', '5min mL', '10min mL'],
    values: [[0, 20, 40], [60, 90, 120], [140, 170, 200]],
    score: (first, mid, last) => Math.abs((mid - first) - (last - mid)),
    explain: (first, mid, last) => `The first interval drained ${mid - first} mL and the second ${last - mid} mL. Their difference is ${Math.abs((mid - first) - (last - mid))} mL.`,
  },
  {
    number: 23, title: 'Autopsy timeline paradox', domain: 'autopsy-mm', partner: 30,
    term: 'Rigor mortis (post-mortem stiffening) develops after 2 hours; lividity (blood pooling) fixes after 6 hours. Both signs must agree with the estimated time of death.',
    question: 'Rigor (stiff) needs ≥2h; fixed lividity (non-blanch pooling) needs ≥6h. Whose autopsy contradicts both?',
    fields: ['Est. death', 'Rigor', 'Lividity'],
    values: [['1h', '4h', '8h', '12h'], ['none', 'stiff', 'absent'], ['mobile', 'fixed', 'blanch']],
    score: (est, rigor, livid) => {
      const h = parseInt(est, 10);
      const rigorBad = (rigor === 'stiff') !== (h >= 2);
      const lividBad = (livid === 'fixed') !== (h >= 6);
      return Number(rigorBad) + Number(lividBad);
    },
    explain: (est, rigor, livid) => {
      const h = parseInt(est, 10);
      return `At ${est}, rigor should be ${h >= 2 ? 'stiff' : 'none/absent'} (logged ${rigor}) and lividity ${h >= 6 ? 'fixed' : 'mobile/blanch'} (logged ${livid}).`;
    },
  },
  {
    number: 24, title: 'Autonomic polarity', domain: 'neuro-tox', partner: 40,
    term: 'Sympathetic surge dilates pupils (≥6 mm) and speeds pulse (≥110 bpm); parasympathetic surge constricts pupils (≤2 mm) and slows pulse (≤60 bpm); mixed poisoning opposes the two poles.',
    question: 'Autonomic (nerve) poles: symp=wide(≥6)+fast(≥110); para=small(≤2)+slow(≤60); mixed=opposites. Whose tone matches?',
    fields: ['Pupil mm', 'Pulse bpm', 'Tone'],
    values: [[1, 2, 6, 8], [45, 55, 115, 130], ['symp', 'para', 'mixed']],
    score: (pupil, pulse, tone) => {
      const wide = pupil >= 6;
      const fast = pulse >= 110;
      if (tone === 'symp') return wide && fast;
      if (tone === 'para') return !wide && !fast;
      return wide !== fast;
    },
    explain: (pupil, pulse, tone) => `Pupil ${pupil} mm (${pupil >= 6 ? 'wide' : 'small'}) and pulse ${pulse} bpm (${pulse >= 110 ? 'fast' : 'slow'}) indicate ${pupil >= 6 && pulse >= 110 ? 'symp' : pupil <= 2 && pulse <= 60 ? 'para' : 'mixed'} autonomic tone (charted ${tone}).`,
  },
  {
    number: 25, title: '3D prone CT orientation', domain: 'airway', partner: 29,
    term: 'Turning a patient prone flips anterior and posterior (Ant↔Post); axial CT flips left and right (L↔R). Combining both flips both axes.',
    question: 'Prone flips Ant↔Post; CT (scan) mirrors L↔R. Whose charted 3D lung bleed matches view + body?',
    fields: ['Body site', 'View', 'Charted'],
    values: [['L-Ant', 'L-Post', 'R-Ant', 'R-Post'], ['prone', 'CT', 'both'], ['L-Ant', 'L-Post', 'R-Ant', 'R-Post']],
    score: (site, view, charted) => {
      const [lr, ap] = site.split('-');
      const nLr = (view === 'CT' || view === 'both') ? (lr === 'L' ? 'R' : 'L') : lr;
      const nAp = (view === 'prone' || view === 'both') ? (ap === 'Ant' ? 'Post' : 'Ant') : ap;
      return charted === `${nLr}-${nAp}`;
    },
    explain: (site, view, charted) => {
      const [lr, ap] = site.split('-');
      const nLr = (view === 'CT' || view === 'both') ? (lr === 'L' ? 'R' : 'L') : lr;
      const nAp = (view === 'prone' || view === 'both') ? (ap === 'Ant' ? 'Post' : 'Ant') : ap;
      return `From ${site}, applying ${view} maps to ${nLr}-${nAp} (charted ${charted}).`;
    },
  },
  {
    number: 26, title: 'Aortic bypass spasm', domain: 'shock', partner: 40,
    term: 'Ohm’s haemodynamic law divides pressure drop across an aortic bypass graft by blood flow to measure vascular resistance, which spikes during arterial spasm.',
    question: 'Ohm (vessel-flow law) resistance = (Inlet − Outlet) ÷ Flow. Which aortic (artery) bypass shows worst spasm?',
    fields: ['Inlet mmHg', 'Outlet mmHg', 'Flow mL/s'],
    values: [[72, 80, 88], [48, 56, 64], [2, 4, 8]],
    score: (inlet, outlet, flow) => (inlet - outlet) / flow,
    explain: (inlet, outlet, flow) => `Across the bypass, pressure drops by ${inlet - outlet} mmHg. Dividing by blood flow (${flow} mL/s) gives resistance ${Number(((inlet - outlet) / flow).toFixed(2))} mmHg·s/mL.`,
  },
  {
    number: 27, title: 'Dialysis after poisoning', domain: 'shock', partner: 79,
    term: 'First-order dialysis clears a constant fraction of remaining toxin on every pass so the ratio Pass 1 / Before equals Pass 2 / Pass 1.',
    question: 'First-order dialysis (blood filter) clears equal fractions per pass. Whose toxin drop fits constant clearance?',
    fields: ['Before mg/L', 'Pass 1', 'Pass 2'],
    values: [[12, 16, 18, 24], [6, 8, 12, 16], [3, 4, 8, 9]],
    score: (first, mid, last) => first > mid && mid > last && mid * mid === first * last,
    explain: (first, mid, last) => `The fractions left were ${mid}/${first} and ${last}/${mid}. Equal fractional clearance requires ${mid}² = ${first}×${last}.`,
  },
];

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
    number: 1, title: 'Haemoglobin forecasts', domain: 'hemorrhage', partner: 40,
    term: 'Haemoglobin is the oxygen-carrying pigment in blood. The two chart forecasts predict its concentration under bleeding or fluid dilution. Compare each forecast with the observed measurement.',
    question: 'Whose absolute blood-pigment errors favour bleeding over dilution most?',
    fields: ['If bleeding', 'If dilution', 'Observed'],
    values: [[6, 7, 8, 9], [6, 7, 8, 9], [6, 7, 8, 9]],
    score: (bleed, dilution, observed) => Math.max(0, Math.abs(dilution - observed) - Math.abs(bleed - observed)),
    explain: (bleed, dilution, observed) => `Haemoglobin measured ${observed} g/dL. The bleeding forecast misses by ${Math.abs(bleed - observed)} and the dilution forecast by ${Math.abs(dilution - observed)} g/dL. Compare how much error bleeding removes.`,
  },
  {
    number: 2, title: 'Gauge errors', domain: 'shock', partner: 4,
    term: 'Bias is a systematic offset. A common zeroing error would shift both pressure gauges together. Each chart proposes one bias to explain both observed errors.',
    question: 'Which shared bias minimises worst absolute error?',
    fields: ['Left', 'Right', 'Bias'],
    values: [[-5, -1, 3, 6], [-4, 0, 2, 5], [-4, -1, 2, 5]],
    score: (a, b, bias) => -Math.max(Math.abs(a - bias), Math.abs(b - bias)),
    explain: (a, b, bias) => `The proposed common bias is ${bias} mmHg. It misses the observed errors by ${Math.abs(a - bias)} and ${Math.abs(b - bias)} mmHg. Its worse mismatch is ${Math.max(Math.abs(a - bias), Math.abs(b - bias))} mmHg.`,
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
    number: 4, title: 'Ventilation mask leak', domain: 'airway', partner: 5,
    term: 'Ventilation moves air into the lungs. A leak can reduce delivered volume. Testing the seal and releasing it distinguishes a reversible effect from a sustained improvement.',
    question: 'Sealing a leak raises breath volume. Whose gain fully reverses on release, favouring leak over recovery?',
    fields: ['Before mL', 'Held mL', 'Released mL'],
    values: [[280, 350, 420], [300, 380, 450], [280, 350, 420]],
    score: (before, sealed, released) => sealed > before && released === before,
    explain: (before, sealed, released) => `Sealing changed volume by ${signed(sealed - before)} mL. After release the difference from baseline was ${signed(released - before)} mL. A fully reversed gain leaves zero difference.`,
  },
  {
    number: 5, title: 'Shock reversal', domain: 'shock', partner: 30,
    term: 'A rhythm is the pattern of heartbeats. Timing distinguishes two proposed causes when only one happened before the response.',
    question: 'Rhythm recovery or fluid? Whose pressure rise could follow only rhythm recovery?',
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
    number: 7, title: 'Brain drainage', domain: 'neuro-tox', partner: 35,
    term: 'In this simplified model the higher of skull pressure and venous pressure sets the backpressure opposing brain outflow. Skull drainage cannot relieve the portion maintained by the veins.',
    question: 'Backpressure = higher ICP (skull pressure) or vein. Whose drainage relieves most?',
    fields: ['Skull', 'After', 'Vein'],
    values: [[12, 16, 20, 24], [6, 9, 12], [6, 9, 12, 15, 18]],
    score: (before, after, vein) => Math.max(before, vein) - Math.max(after, vein),
    explain: (before, after, vein) => `Venous pressure stays at ${vein} mmHg. Effective backpressure was ${Math.max(before, vein)} before drainage and is ${Math.max(after, vein)} afterward. The decrease is ${Math.max(before, vein) - Math.max(after, vein)} mmHg.`,
  },
  {
    number: 8, title: 'Uncertain arrest timing', domain: 'autopsy-mm', partner: 30,
    term: 'Arrest means effective circulation stopped. The delayed trace gives a window of possible event times. An alarm inside that window cannot establish which event came first.',
    question: 'Lag ranges 0–maximum. Whose arrest could precede or follow the alarm?',
    fields: ['Trace sec', 'Max lag', 'Alarm sec'],
    values: [[43, 48, 53], [2, 6, 10], [39, 45, 51]],
    score: (trace, maxLag, alarm) => trace - maxLag < alarm && alarm < trace,
    explain: (trace, maxLag, alarm) => `The trace permits arrest from second ${trace - maxLag} through ${trace}. Both orders remain possible only if the alarm (${alarm}s) lies strictly inside that window.`,
  },
  {
    number: 9, title: 'Blood culture audit', domain: 'autopsy-mm', partner: 72,
    term: 'A blood culture checks for microbial growth. Repeating a report on one draw gives no additional independent draw. A conflicting repeat makes that draw inconclusive here.',
    question: 'Letters mark draws. Capitals positive, lowercase negative. Who has most distinct unopposed positives?',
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
    question: 'Scans multiply odds. Whose odds exceed 1 after A, finish furthest below 1?',
    fields: ['Odds to 1', 'Scan A ×', 'Scan B ×'],
    values: [[0.25, 0.5, 1, 2], [0.5, 1.5, 2, 3, 4], [0.25, 0.5, 1, 3]],
    score: (prior, first, second) => prior * first > 1 ? Math.max(0, 1 - prior * first * second) : 0,
    explain: (prior, first, second) => `Scan A changes ${prior} to ${prior * first} to 1. Scan B acts on that updated value, giving ${prior * first * second} to 1.`,
  },
  {
    number: 11, title: 'Respiratory acidosis', domain: 'airway', partner: 14,
    term: 'Respiratory acidosis occurs when retained CO₂ lowers blood pH below 7.35. Only a patient starting from a normal blood gas newly crosses into uncompensated respiratory acidosis.',
    question: 'CO₂>45 with pH<7.35 marks acidosis (blood acid). Whose normal baseline newly crosses worst?',
    fields: ['Prior', 'CO₂ mmHg', 'pH'],
    values: [['normal', 'acidotic', 'alkalotic'], [38, 44, 50, 56], [7.28, 7.34, 7.38, 7.44]],
    score: (prior, co2, ph) => prior === 'normal' && co2 > 45 && ph < 7.35 ? (co2 - 45) + Math.round((7.35 - ph) * 100) : 0,
    explain: (prior, co2, ph) => `Baseline was ${prior}. Current gas shows CO₂ ${co2} mmHg and pH ${ph}. A new crossing requires a normal prior state plus both CO₂>45 and pH<7.35.`,
  },
  {
    number: 12, title: 'Glucose meter', domain: 'shock', partner: 39,
    term: 'Glucose is blood sugar. Calibration measures samples with known true concentrations. Infer the meter’s error from both earlier samples before interpreting the new reading.',
    question: 'Meter adds or multiplies by a constant. Whose glucose (blood sugar) is most overstated?',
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
      return `True 2 and 4 read ${atTwo} and ${atFour}. The matching meter ${model}. A display of ${current} therefore corresponds to ${display(actual)} mmol/L, an overstatement of ${display(current - actual)}.`;
    },
  },
  {
    number: 13, title: 'Graft dye audit', domain: 'triage', partner: 14,
    term: 'In this audit every confirmed graft tear underwent a contrast scan. The scan used a recorded amount of dye. A missing required dose can rule out a tear claim even with incomplete logs.',
    question: 'All tears were scanned; scans used 8mL dye. Which tear claim has largest guaranteed shortfall?',
    fields: ['Logged mL', 'Extra ≤', 'Claim'],
    values: [[0, 2, 4, 6], [0, 1, 3, 5], ['tear', 'kink', 'both']],
    score: (logged, extra, claim) => claim === 'kink' ? 0 : Math.max(0, 8 - logged - extra),
    explain: (logged, extra, claim) => `The chart claims ${claim}. A tear implies a scan and hence 8 mL of dye. Even allowing unlogged dye, at most ${logged + extra} mL was available; the shortfall against a tear claim is ${claim === 'kink' ? 0 : Math.max(0, 8 - logged - extra)} mL.`,
  },
  {
    number: 14, title: 'Fixed-flow airway trial', domain: 'airway', partner: 75,
    term: 'Airway pressure is the pressure needed to deliver a breath. This comparison keeps flow fixed. The direction predicted by the change in tube width can be tested against the trace.',
    question: 'Narrowing raises pressure, widening lowers it. Whose change most opposes this?',
    fields: ['Tube', 'First pressure', 'Last pressure'],
    values: [['narrower', 'wider', 'same'], [18, 22, 26], [16, 22, 28]],
    score: (tube, first, last) => {
      if (tube === 'narrower') return Math.max(0, first - last);
      if (tube === 'wider') return Math.max(0, last - first);
      return 0;
    },
    explain: (tube, first, last) => `The tube was ${tube}. Pressure changed by ${signed(last - first)}. The opposite direction is a fall after narrowing or a rise after widening.`,
  },
  {
    number: 15, title: 'Artery→graft→capillaries→vein', domain: 'hemorrhage', partner: 7,
    term: 'Each differential pressure sensor compares two nearby sites. To infer the unmeasured artery-to-vein difference, orient each local comparison along the same path from artery through graft and capillary bed to vein.',
    question: 'Which chain gives the highest artery-minus-vein pressure difference?',
    fields: ['G−A', 'G−C', 'V−C'],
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
    number: 18, title: 'Lagging shock monitor', domain: 'shock', partner: 37,
    term: 'A pulse display can lag behind a changing heart rate. Its second update takes the first displayed estimate as its starting point.',
    question: 'Display averages new pulse and prior display. Whose display and raw pulse move oppositely?',
    fields: ['Start display', 'Raw 1', 'Raw 2'],
    values: [[56, 72, 88, 104], [64, 80, 88, 96], [60, 76, 84, 92]],
    score: (start, first, last) => {
      const priorDisplay = (start + first) / 2;
      const newDisplay = (priorDisplay + last) / 2;
      return (last - first) * (newDisplay - priorDisplay) < 0;
    },
    explain: (start, first, last) => {
      const priorDisplay = (start + first) / 2;
      return `Raw pulse: ${first}→${last}. The first display averages ${start} and ${first}, giving ${priorDisplay}. The next averages ${priorDisplay} and ${last}, giving ${(priorDisplay + last) / 2} bpm.`;
    },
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
    question: 'Drain 20→30→50 mL. Whose blood-pigment drops most closely match its second-to-first gain ratio?',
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
    question: 'Steady drainage gives equal gains per interval. Whose dialysis trace most challenges steady flow?',
    fields: ['0min mL', '5min mL', '10min mL'],
    values: [[0, 20, 40], [60, 90, 120], [140, 170, 200]],
    score: (first, mid, last) => Math.abs((mid - first) - (last - mid)),
    explain: (first, mid, last) => `The first interval drained ${mid - first} mL and the second ${last - mid} mL. Their difference is ${Math.abs((mid - first) - (last - mid))} mL.`,
  },
  {
    number: 23, title: 'Autopsy timeline paradox', domain: 'autopsy-mm', partner: 30,
    term: 'Rigor mortis (post-mortem stiffening) develops after 2 hours; lividity (blood pooling) fixes after 6 hours. Both signs must agree with the estimated time of death.',
    question: 'Rigor (stiffening) needs ≥2h; fixed lividity (pooling) needs ≥6h. Whose autopsy contradicts both signs?',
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
    number: 24, title: 'Opposing shock models', domain: 'shock', partner: 40,
    term: 'Pulse and pressure are separate measurements. These competing models make equal but opposite predictions for the pulse change. The recorded pulse provides an independent check.',
    question: 'Pulse mirrors or reverses pressure’s % change. Who maximises absolute mirror error minus absolute reversal error?',
    fields: ['Pressure Δ%', 'First bpm', 'Last bpm'],
    values: [[-20, -10, 10, 20], [50, 80, 100], [60, 80, 100]],
    score: (pressure, first, last) => {
      const change = 100 * (last - first) / first;
      return Math.abs(change - pressure) - Math.abs(change + pressure);
    },
    explain: (pressure, first, last) => {
      const change = 100 * (last - first) / first;
      return `Pulse changed by ${signed(change)}%. Mirroring pressure predicts ${signed(pressure)}% (error ${Math.abs(change - pressure)} points). Reversal predicts ${signed(-pressure)}% (error ${Math.abs(change + pressure)}).`;
    },
  },
  {
    number: 25, title: 'Oxygen after haemorrhage', domain: 'shock', partner: 41,
    term: 'Arterial blood carries oxygen toward tissue. Venous blood returns from it. The difference between their oxygen saturations is measured in percentage points.',
    question: 'Gap=artery−vein. Whose change (now−prior) is highest?',
    fields: ['Artery %', 'Vein %', 'Prior gap'],
    values: [[90, 95, 99], [68, 73, 78], [15, 20, 25]],
    score: (artery, vein, prior) => artery - vein - prior,
    explain: (artery, vein, prior) => `The current gap is ${artery} − ${vein} = ${artery - vein} points. Relative to the earlier gap of ${prior}, it changed by ${signed(artery - vein - prior)} points.`,
  },
  {
    number: 26, title: 'Narrowed graft?', domain: 'shock', partner: 40,
    term: 'A vascular graft is a channel for blood. The pressure difference across its ends takes the role of a voltage drop, and its blood flow takes the role of an electrical current.',
    question: 'Resistance = pressure drop ÷ flow. Which vascular graft (vessel bridge) resists most?',
    fields: ['Inlet mmHg', 'Outlet mmHg', 'Flow mL/s'],
    values: [[70, 78, 86], [46, 54, 62], [2, 4, 8]],
    score: (inlet, outlet, flow) => (inlet - outlet) / flow,
    explain: (inlet, outlet, flow) => `Across the graft, pressure drops by ${inlet - outlet} mmHg. Dividing that drop by the blood flow (${flow} mL/s) gives resistance ${Number(((inlet - outlet) / flow).toFixed(2))} mmHg·s/mL.`,
  },
  {
    number: 27, title: 'Dialysis after poisoning', domain: 'shock', partner: 79,
    term: 'Dialysis removes dissolved substances. Under this model identical passes remove a constant fraction. The absolute loss can decrease at each step even as that fraction stays unchanged.',
    question: 'Two dialysis (blood-filter) passes clear equal fractions of remaining toxin. Whose levels fit?',
    fields: ['Before mg/L', 'Pass 1', 'Pass 2'],
    values: [[100, 120, 144], [50, 60, 72], [25, 30, 36]],
    score: (first, mid, last) => first > mid && mid > last && mid * mid === first * last,
    explain: (first, mid, last) => `The fractions left were ${mid}/${first} and ${last}/${mid}. They match when the cross-products ${mid * mid} and ${first * last} agree.`,
  },
];

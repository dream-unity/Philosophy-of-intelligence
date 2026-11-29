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

function potassiumSteps(early, mid, late) {
  // Store gains in tenths so equivalent decimal observations compare exactly.
  return [Math.round(10 * (mid - early)), Math.round(10 * (late - mid))];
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
    number: 1, title: 'Suspected postoperative bleeding', domain: 'hemorrhage', partner: 40,
    term: 'Haemoglobin is the oxygen-carrying pigment in red cells. Added fluid can dilute it. An unexplained fall leaves bleeding possible and needs corroboration.',
    question: 'Whose haemoglobin (blood pigment) falls furthest beyond predicted dilution alone?',
    fields: ['First g/L', 'Repeat g/L', 'Dilution %'],
    values: [[120, 130, 140], [90, 100, 110], [5, 10, 15]],
    score: (first, repeat, dilution) => first - repeat - first * dilution / 100,
    explain: (first, repeat, dilution) => {
      const expected = first * (1 - dilution / 100);
      return `Dilution predicts ${Number(expected.toFixed(1))} g/L. The repeat was ${repeat}. The extra fall was ${Number((expected - repeat).toFixed(1))} g/L.`;
    },
  },
  {
    number: 2, title: 'Levelling a shock gauge', domain: 'shock', partner: 4,
    term: 'A pressure transducer converts pressure into a reading. Changing its height can create an apparent drop that disappears when it returns to the reference level.',
    question: 'Whose pressure drop fully reverses on releveling?',
    fields: ['Level', 'Raised', 'Relevel'],
    values: [[60, 72, 84], [56, 68, 80], [60, 72, 84]],
    score: (level, raised, relevel) => raised < level && relevel === level,
    explain: (level, raised, relevel) => `At reference height the gauge read ${level}, then ${raised} when raised, then ${relevel} back at reference. A fully reversible drop supports a height effect.`,
  },
  {
    number: 3, title: 'Transfusion fever', domain: 'hemorrhage', partner: 30,
    term: 'Plasma is the liquid part of blood. The specified exposure window belongs to this case review. Timing can eliminate candidates without establishing the cause.',
    question: 'This review counts exposures 1–5min pre-fever. Whose plasma alone fits?',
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
    values: [[3, 7, 13], [5, 10, 15], [6, 12, 18]],
    score: (rhythm, rise, fluid) => rhythm < rise && rise < fluid,
    explain: (rhythm, rise, fluid) => `Rhythm recovered at ${rhythm}, pressure rose at ${rise}, and fluid arrived at ${fluid} minutes. Each proposed cause must precede the rise.`,
  },
  {
    number: 6, title: 'Shock infusion failure', domain: 'autopsy-mm', partner: 8,
    term: 'An infusion pump delivers a continuous drip. Backup time starts when mains power is lost. An early stop leaves an unexplained interruption in the supply.',
    question: 'Power loss starts backup. Whose pressure-support drip stopped furthest before its reserve should have expired?',
    fields: ['Power cut min', 'Reserve min', 'Stop min'],
    values: [[2, 6, 10], [4, 8, 12], [10, 14, 18]],
    score: (cut, reserve, stop) => Math.max(0, cut + reserve - stop),
    explain: (cut, reserve, stop) => `Power failed at ${cut}, leaving backup until ${cut + reserve} min. At the recorded stop (${stop} min), ${Math.max(0, cut + reserve - stop)} min of expected backup remained.`,
  },
  {
    number: 7, title: 'Brain under pressure', domain: 'neuro-tox', partner: 35,
    term: 'Brain perfusion pressure is the pressure driving blood through the brain. A rise in skull pressure can cancel part or all of an arterial pressure gain.',
    question: 'Brain perfusion rises with arterial pressure, falls with skull pressure. Who ends lowest despite arterial gain?',
    fields: ['Start perfusion', 'Artery +', 'Skull +'],
    values: [[45, 50, 55], [5, 10, 15], [8, 9, 12]],
    score: (start, arteryRise, skullRise) => -(start + arteryRise - skullRise),
    explain: (start, arteryRise, skullRise) => `Arterial pressure adds ${arteryRise} mmHg and skull pressure takes away ${skullRise}. Starting at ${start}, the final perfusion pressure is ${start + arteryRise - skullRise} mmHg.`,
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
    number: 11, title: 'Low oxygen alarm', domain: 'airway', partner: 14,
    term: 'Oxygen saturation expresses the percentage of oxygen-binding sites occupied in blood. A patient already below the specified floor has no new crossing on the repeat.',
    question: 'Whose oxygen newly falls below their alarm floor?',
    fields: ['First O₂ %', 'Last O₂ %', 'Floor'],
    values: [[88, 92, 96], [86, 90, 94], [88, 92, 96]],
    score: (first, last, floor) => first >= floor && last < floor,
    explain: (first, last, floor) => `Relative to the floor of ${floor}%, the first margin was ${signed(first - floor)} points and the last ${signed(last - floor)}. A new crossing starts at or above zero and ends below zero.`,
  },
  {
    number: 12, title: 'One stored draw', domain: 'shock', partner: 39,
    term: 'Potassium is a dissolved salt measured in blood. These three portions came from one draw. A trend in stored samples concerns the specimens and cannot establish a trend inside the patient.',
    question: 'Equal intervals. Next change falls between past changes. Whose potassium must then exceed 6?',
    fields: ['Early mmol/L', 'Middle', 'Late'],
    values: [[3.6, 4, 4.4, 4.8], [4.2, 4.6, 5, 5.4], [4.8, 5.2, 5.6, 5.8]],
    score: (early, mid, late) => {
      const [first, second] = potassiumSteps(early, mid, late);
      return Math.round(late * 10) + Math.min(first, second) > 60;
    },
    explain: (early, mid, late) => {
      const [first, second] = potassiumSteps(early, mid, late);
      return `The observed changes were ${first / 10} and ${second / 10}. Extending those limits from ${late} gives a next-reading range of ${(late + Math.min(first, second) / 10).toFixed(1)}–${(late + Math.max(first, second) / 10).toFixed(1)} mmol/L. The lower bound must exceed 6.`;
    },
  },
  {
    number: 13, title: 'Cast flow alert', domain: 'triage', partner: 14,
    term: 'A vascular alert concerns blood flow. This ward rule gives a requirement for its flow label. The rule alone does not say that every weak pulse must receive that label.',
    question: 'Here every flow alert requires a weaker pulse beyond the cast. Whose chart contradicts that rule?',
    fields: ['Pulse above', 'Pulse beyond', 'Alert'],
    values: [[0, 1, 2, 3, 4], [0, 1, 2, 3, 4], ['flow', 'skin', 'none']],
    score: (above, beyond, alert) => alert === 'flow' && beyond >= above,
    explain: (above, beyond, alert) => `Pulse strength goes from ${above} above the cast to ${beyond} beyond it. The chart records ${alert}. Only a flow alert without weakening contradicts the stated requirement.`,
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
    number: 15, title: 'Graft pressures (mmHg)', domain: 'hemorrhage', partner: 7,
    term: 'A vascular graft is a replacement channel for blood. An overall pressure drop between its ends does not guarantee that pressure drops across each individual junction.',
    question: 'Across artery→graft→vein, whose net drop hides the steepest pressure rise?',
    fields: ['Artery', 'Graft', 'Vein'],
    values: [[36, 48, 60], [30, 42, 54], [24, 38, 50]],
    score: (artery, graft, vein) => artery > vein ? Math.max(0, graft - artery, vein - graft) : 0,
    explain: (artery, graft, vein) => `The overall artery-to-vein drop is ${signed(artery - vein)} mmHg. The two individual drops are ${signed(artery - graft)} and ${signed(graft - vein)}. A negative segment runs uphill.`,
  },
  {
    number: 16, title: 'Recurrent bleeding', domain: 'hemorrhage', partner: 3,
    term: 'A recurrence is bleeding seen again. An originally left-sided bleed and an originally right-sided bleed require opposite comparisons. A bilateral bleed has no single opposite side.',
    question: 'Whose previously unaffected side now leads by the largest volume?',
    fields: ['Left mL', 'Right mL', 'First side'],
    values: [[20, 40, 60, 80], [20, 40, 60, 80], ['left', 'right', 'both']],
    score: (left, right, first) => {
      if (first === 'left') return Math.max(0, right - left);
      if (first === 'right') return Math.max(0, left - right);
      return 0;
    },
    explain: (left, right, first) => first === 'both'
      ? 'The original bleed was bilateral. There is no single opposite side.'
      : `Originally ${first}. The opposite side now holds ${first === 'left' ? right : left} mL against ${first === 'left' ? left : right} mL on the old side. Its margin is ${signed(first === 'left' ? right - left : left - right)} mL.`,
  },
  {
    number: 17, title: 'Infusion', domain: 'shock', partner: 41,
    term: 'One bag supplied the pump. An external leak can account for extra fluid leaving the bag. It cannot make the pump deliver more fluid than the entire bag loss.',
    question: '1g=1mL. Whose pump claim fails even with leaks?',
    fields: ['Start (g)', 'End (g)', 'Infused (mL)'],
    values: [[420, 450, 480], [315, 345, 375], [55, 95, 135]],
    score: (first, last, infused) => infused > first - last,
    explain: (first, last, infused) => `The bag lost ${first - last} mL, the maximum the pump could have received. The chart claims ${infused} mL delivered. External leakage only reduces what reached the pump.`,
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
    number: 20, title: 'Post-arrest EEG', domain: 'neuro-tox', partner: 30,
    term: 'An EEG records electrical activity in the brain. This review asks for a specified observation window. Timestamp order determines whether the entire recording lies inside it.',
    question: 'Whose 4-min EEG (brain trace) fits between sedative clearance and recooling?',
    fields: ['Drug clears', 'EEG start', 'Recool min'],
    values: [[3, 7, 11], [4, 8, 12], [9, 13, 17]],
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
    number: 23, title: 'Disputed transfusion', domain: 'hemorrhage', partner: 8,
    term: 'A transfusion gives blood through a line. A sealed bag of blood cannot already have been emptied into a patient. The two timestamps determine whether the records can both hold.',
    question: 'Which recorded transfusion conflicts with a later return of that bag still sealed?',
    fields: ['Infused min', 'Back min', 'Bag on return'],
    values: [[50, 70, 90], [40, 75, 100], ['sealed', 'open', 'empty']],
    score: (infused, returned, bag) => returned > infused && bag === 'sealed',
    explain: (infused, returned, bag) => `Infusion was charted at minute ${infused}. The same bag returned ${bag} at minute ${returned}. A later sealed return contradicts the claim that this bag had been infused.`,
  },
  {
    number: 24, title: 'Opposing shock models', domain: 'shock', partner: 40,
    term: 'Pulse and pressure are separate measurements. These competing models make equal but opposite predictions for the pulse change. The recorded pulse provides an independent check.',
    question: 'Pulse should mirror pressure’s percentage change or reverse it. Whose readings most favour reversal by absolute error?',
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
    question: 'Oxygen gap = artery minus vein. Whose gap widened most?',
    fields: ['Artery %', 'Vein %', 'Prior gap'],
    values: [[90, 95, 99], [68, 73, 78], [15, 20, 25]],
    score: (artery, vein, prior) => artery - vein - prior,
    explain: (artery, vein, prior) => `The current gap is ${artery} − ${vein} = ${artery - vein} points. Relative to the earlier gap of ${prior}, it changed by ${signed(artery - vein - prior)} points.`,
  },
  {
    number: 26, title: 'Narrowed graft?', domain: 'shock', partner: 40,
    term: 'A vascular graft is a channel for blood. The pressure difference across its ends takes the role of a voltage drop, and its blood flow takes the role of an electrical current.',
    question: 'In wires, resistance is voltage drop per unit current. Which blood graft shows greatest resistance?',
    fields: ['Inlet mmHg', 'Outlet mmHg', 'Flow mL/s'],
    values: [[70, 78, 86], [40, 50, 60], [2, 3, 4]],
    score: (inlet, outlet, flow) => (inlet - outlet) / flow,
    explain: (inlet, outlet, flow) => `Across the graft, pressure drops by ${inlet - outlet} mmHg. Dividing that drop by the blood flow (${flow} mL/s) gives resistance ${Number(((inlet - outlet) / flow).toFixed(2))} mmHg·s/mL.`,
  },
  {
    number: 27, title: 'Dialysis after poisoning', domain: 'shock', partner: 79,
    term: 'Dialysis removes dissolved substances. Under this model identical passes remove a constant fraction. The absolute loss can decrease at each step even as that fraction stays unchanged.',
    question: 'Two equal dialysis passes removed the same percentage of remaining toxin. Whose three concentrations fit?',
    fields: ['Before mg/L', 'Pass 1', 'Pass 2'],
    values: [[100, 120, 144], [50, 60, 72], [25, 30, 36]],
    score: (first, mid, last) => first > mid && mid > last && mid * mid === first * last,
    explain: (first, mid, last) => `The fractions left were ${mid}/${first} and ${last}/${mid}. They match when the cross-products ${mid * mid} and ${first * last} agree.`,
  },
];

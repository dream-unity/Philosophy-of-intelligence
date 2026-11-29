// A second clinical problem exercises the same reasoning type with a different case and rule.
const display = n => Number(n.toFixed(2));
const percent = n => display(100 * n) + '%';

function bodyClock(mark, scanBearing) {
  return (mark + scanBearing) % 12 || 12;
}

function apneaType(flow, effort) {
  if (flow > 0) return 'neither';
  return effort > 0 ? 'obstruct' : 'central';
}

function bestOxygenSplit(a, b, spare) {
  let best = { a: 0, b: spare, gap: Infinity };
  for (let giveA = 0; giveA <= spare; giveA++) {
    const giveB = spare - giveA;
    const gap = Math.max(0, a-giveA, b-giveB);
    if (gap < best.gap) best = { a: giveA, b: giveB, gap };
  }
  return best;
}

function suggestedCauses(a, b, excluded) {
  return [...new Set(a+b)].filter(code => !excluded.includes(code));
}

export const transfer28 = [
  {
    number: 28, title: 'Donor blood chain', domain: 'hemorrhage', partner: 72,
    term: 'An aliquot is a portion of a specimen. Two portions may share a donor while belonging to different collection tubes.',
    question: 'Codes extend parents. Whose tube and portion share the draw but mismatch?',
    fields: ['Draw', 'Tube', 'Portion'],
    values: [['A', 'B', 'C'], ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], ['A1x', 'A2x', 'B1x', 'B2x', 'C1x', 'C2x']],
    score: (draw, tube, portion) => tube.startsWith(draw) && portion.startsWith(draw) && !portion.startsWith(tube),
    explain: (draw, tube, portion) => `The recorded draw is ${draw}. Tube ${tube} comes from ${tube[0]}. Portion ${portion} comes from tube ${portion.slice(0,2)} of draw ${portion[0]}.`,
  },
  {
    number: 29, title: 'Wound scan', domain: 'hemorrhage', partner: 72,
    term: 'The scan and wound charts use clock positions in the same clockwise direction. Rotate the scan until its twelve points toward the skin mark.',
    question: 'Rotate scan 12 to the skin mark. Whose bleed then matches its charted clock position?',
    fields: ['Skin mark', 'Scan bleed', 'Chart bleed'],
    values: [[12, 3, 6, 9], [12, 3, 6, 9], [12, 3, 6, 9]],
    score: (mark, scan, chart) => bodyClock(mark, scan) === chart,
    explain: (mark, scan, chart) => `With scan 12 at body ${mark}, scan ${scan} maps to body ${bodyClock(mark,scan)}. The wound chart records ${chart}.`,
  },
  {
    number: 30, title: 'Collapse timeline', domain: 'autopsy-mm', partner: 45,
    term: 'The two-sided clock error bounds the collapse timestamp. Only a gap remaining at its latest plausible time establishes that collapse preceded surgery.',
    question: 'Whose latest possible collapse precedes incision by most?',
    fields: ['Collapse h', 'Error ±h', 'Incision h'],
    values: [[1, 3, 5], [1, 2, 3], [4, 6, 8]],
    score: (collapse, error, incision) => Math.max(0, incision-collapse-error),
    explain: (collapse, error, incision) => `Latest possible collapse is hour ${collapse+error}. Incision was at ${incision}, leaving a guaranteed lead of ${Math.max(0,incision-collapse-error)} h.`,
  },
  {
    number: 31, title: 'Torn artery', domain: 'shock', partner: 29,
    term: 'A vascular bypass carries blood around a blocked vessel. The letters identify the ends of a one-way graft. An open outlet must receive blood from a supplied inlet.',
    question: 'AB carries blood A→B only. Whose graft bridges the arterial break from inlet to intended outlet?',
    fields: ['Inlet', 'Bypass', 'Outlet'],
    values: [['A', 'B', 'C'], ['AB', 'AC', 'BA', 'BC', 'CA', 'CB'], ['A', 'B', 'C']],
    score: (inlet, bypass, outlet) => bypass[0] === inlet && bypass[1] === outlet,
    explain: (inlet, bypass, outlet) => `Blood enters at ${inlet} and must exit at ${outlet}. The graft conducts ${bypass[0]}→${bypass[1]}.`,
  },
  {
    number: 32, title: 'Apnea review', domain: 'airway',
    term: 'Apnea is a breathing pause. Obstructive apnea has respiratory effort against a blocked airway. Central apnea has absent effort during the pause. These are complete pauses.',
    question: 'Complete apnea stops airflow. Obstructive retains effort, central lacks effort. Whose label fits?',
    fields: ['Label', 'Airflow', 'Effort'],
    values: [['central', 'obstruct', 'neither'], [0, 1, 2], [0, 1, 2]],
    score: (label, flow, effort) => label === apneaType(flow, effort),
    explain: (label, flow, effort) => `Flow ${flow}, effort ${effort}: the trace fits ${apneaType(flow,effort)}. The chart's label is ${label}.`,
  },
  {
    number: 33, title: 'Shock forecast', domain: 'shock', partner: 38,
    term: 'The chart gives two possible explanations and the collapse rate under each explanation. The cause probabilities must sum to 100%.',
    question: 'Either bleeding or sedation alone explains shock. Whose combined collapse risk is greatest?',
    fields: ['Bleed %', 'Collapse if bleed %', 'If sedated %'],
    values: [[20, 40, 60], [40, 60, 80], [10, 30, 50]],
    score: (bleed, ifBleed, ifSedated) => (bleed*ifBleed + (100-bleed)*ifSedated)/100,
    explain: (bleed, ifBleed, ifSedated) => `The bleeding branch contributes ${display(bleed*ifBleed/100)} percentage points. The remaining ${100-bleed}% follows the sedation branch, adding ${display((100-bleed)*ifSedated/100)}.`,
  },
  {
    number: 34, title: 'Platelet audit', domain: 'hemorrhage', partner: 72,
    term: 'Platelets are blood cells involved in clotting. This repeatability check compares two repeat counts before treating the initial low count as an outlier.',
    question: 'Platelet (clotting cell) repeats agree within 5. Whose first count falls furthest below both?',
    fields: ['First', 'Repeat A', 'Repeat B'],
    values: [[34, 40, 46], [38, 44, 50], [35, 41, 47]],
    score: (first, a, b) => Math.abs(a-b) <= 5 ? Math.max(0,Math.min(a,b)-first) : 0,
    explain: (first, a, b) => {
      const gap = Math.abs(a-b);
      return gap > 5 ? `Repeats ${a} and ${b} differ by ${gap}, above 5. They cannot corroborate an isolated low.`
        : `The repeats differ by ${gap}, and the lower repeat is ${Math.min(a,b)}. The first count was ${first}.`;
    },
  },
  {
    number: 36, title: 'Brain bleed maps', domain: 'neuro-tox', partner: 29,
    term: 'The scan and the surgical record describe the same blood volumes. A left-right label swap changes the sign of their difference while preserving both volumes.',
    question: 'Same bleed volumes. Whose scan fits surgical left-minus-right only if its side labels swap?',
    fields: ['Left mL', 'Right mL', 'Surgical L−R'],
    values: [[1, 2, 3], [1, 2, 3], [-2, -1, 1, 2]],
    score: (left, right, surgery) => left-right !== surgery && right-left === surgery,
    explain: (left, right, surgery) => `As labelled, left minus right is ${left-right} mL. Swapping the sides gives ${right-left} mL. Surgery measured ${surgery} mL.`,
  },
  {
    number: 37, title: 'Mask resealing', domain: 'airway', partner: 35,
    term: 'A mask leak loses part of an inspired breath. This seal change halves the measured leak while the ventilator keeps delivering the same set volume.',
    question: 'Resealing halves the leak. Whose next delivered breath falls furthest below target?',
    fields: ['Set dL', 'Leak dL', 'Target dL'],
    values: [[4, 6, 8], [1, 2, 3], [3, 5, 7]],
    score: (set, leak, target) => Math.max(0, target-(set-leak/2)),
    explain: (set, leak, target) => `The next leak is ${leak/2} dL. The delivered breath is ${set-leak/2} dL versus the ${target} dL goal.`,
  },
  {
    number: 38, title: 'Spinal prognosis', domain: 'neuro-tox', partner: 33,
    term: 'Prognosis estimates a future outcome. Fixed weakness is already lasting, whereas the outcome for currently improving patients remains uncertain.',
    question: 'Half of those improving recover. Whose lasting weakness rate is highest?',
    fields: ['Fixed weak', 'Improving', 'Recovered'],
    values: [[2, 4, 6], [10, 14, 18], [3, 5, 7]],
    score: (fixedWeak, improving, recovered) => (fixedWeak + improving/2)/(fixedWeak+improving+recovered),
    explain: (fixedWeak, improving, recovered) => `Projected lasting weakness is ${fixedWeak} fixed plus ${improving/2} of those still improving, out of ${fixedWeak+improving+recovered} patients.`,
  },
  {
    number: 39, title: 'Shock trend', domain: 'shock', partner: 30,
    term: 'The observations were taken at different intervals. A larger absolute fall can still be a slower fall per hour.',
    question: 'Continue each pressure trend one hour. Whose next reading is lowest?',
    fields: ['First mmHg', 'Last mmHg', 'Gap h'],
    values: [[70, 80, 90], [60, 70, 80], [1, 2, 3]],
    score: (first, last, gap) => -(last+(last-first)/gap),
    explain: (first, last, gap) => `The change from ${first} to ${last} over ${gap} h is ${display((last-first)/gap)} mmHg/h. The next-hour projection is ${display(last+(last-first)/gap)} mmHg.`,
  },
  {
    number: 40, title: 'Fracture gap', domain: 'triage', partner: 29,
    term: 'The gap on the image is magnified. The bone width is an independently measured true width, so their displayed ratio needs a scale correction.',
    question: 'Whose fracture gap spans most bone widths? Only the gap image is magnified.',
    fields: ['Gap on film', 'Zoom ×', 'True width'],
    values: [[4, 6, 8], [1, 2, 3], [2, 3, 4]],
    score: (gap, zoom, width) => gap/(zoom*width),
    explain: (gap, zoom, width) => `True gap is ${gap}/${zoom}=${display(gap/zoom)}. Compared with width ${width}, it spans ${display(gap/(zoom*width))} bone widths.`,
  },
  {
    number: 41, title: 'Shock oxygen', domain: 'shock', partner: 40,
    term: 'Haemoglobin carries oxygen in red blood cells. Delivery by red cells depends on circulating flow, haemoglobin concentration and the fraction loaded with oxygen.',
    question: 'Delivery follows flow × haemoglobin (carrier) × loading. All are % of baseline. Whose falls most?',
    fields: ['Flow', 'Hb', 'Load'],
    values: [[60, 80, 90], [60, 80, 90], [70, 80, 90]],
    score: (flow, carrier, load) => 1 - flow*carrier*load/1e6,
    explain: (flow, carrier, load) => `Multiply the three remaining fractions: ${flow}% × ${carrier}% × ${load}%. Delivery remains ${percent(flow*carrier*load/1e6)} of baseline.`,
  },
  {
    number: 42, title: 'Dialysis cycle', domain: 'shock', partner: 39,
    term: 'Dialysis filters dissolved waste such as urea from blood. Each pass acts on the pool left by the last pass and subsequent production.',
    question: 'Dialysis removes a fraction of urea (waste), then production adds more. Whose urea rises most over two passes?',
    fields: ['Start', 'Removed %', 'Added/pass'],
    values: [[20, 40, 60], [25, 50, 75], [10, 20, 30]],
    score: (start, removed, added) => {
      const kept = 1-removed/100;
      return Math.max(0,(start*kept+added)*kept+added-start);
    },
    explain: (start, removed, added) => {
      const kept = 1-removed/100;
      const next = start*kept+added;
      return `Starting at ${start}, pass one ends at ${display(next)}. Pass two acts on that new pool and ends at ${display(next*kept+added)}.`;
    },
  },
  {
    number: 43, title: 'Bypass blood flow', domain: 'shock', partner: 36,
    term: 'In this bypass circuit the pumps are alternatives. The strategy is to keep rescue available if ordinary flow support covers the patient now.',
    question: 'Rescue delivers 8L/min. Pumps work singly. Whose backup covers flow now but only rescue covers surge?',
    fields: ['Current flow', 'Backup flow', 'Surge flow'],
    values: [[2, 4, 6], [3, 5, 7], [4, 6, 8, 9]],
    score: (current, backup, surge) => current <= backup && backup < surge && surge <= 8,
    explain: (current, backup, surge) => `Current need ${current} faces backup capacity ${backup}. At surge ${surge}, backup still supplies ${backup} and rescue can supply 8.`,
  },
  {
    number: 44, title: 'Two bleeding sites', domain: 'hemorrhage', partner: 43,
    term: 'Two teams treat the same patient. Allowing for the other team’s predictable choice reveals the extra blood loss the proposed site control would avert.',
    question: 'Partner treats larger bleed (ties chest). We seal one site too. Whose proposed target adds most extra bleeding control?',
    fields: ['Chest C mL/min', 'Belly B mL/min', 'Our target'],
    values: [[2, 4, 6], [2, 4, 6], ['C', 'B']],
    score: (chest, belly, ours) => {
      const partner = chest >= belly ? 'C' : 'B';
      if (partner === ours) return 0;
      return ours === 'C' ? chest : belly;
    },
    explain: (chest, belly, ours) => {
      const partner = chest >= belly ? 'C' : 'B';
      const extra = partner === ours ? 0 : (ours === 'C' ? chest : belly);
      return `Partner covers ${partner} from rates ${chest} and ${belly}. Our choice ${ours} adds ${extra} mL/min of distinct bleeding control.`;
    },
  },
  {
    number: 45, title: 'Hidden bleed plan', domain: 'hemorrhage', partner: 36,
    term: 'A worst-case guarantee compares the alternatives using whichever hidden source makes the proposed plan least favourable.',
    question: 'Whose plan guarantees most time saved versus standby, whichever hidden bleeding source appears?',
    fields: ['Standby min', 'Source A min', 'Source B min'],
    values: [[5, 7, 9], [2, 4, 6], [3, 5, 7]],
    score: (standby, a, b) => Math.max(0, standby-Math.max(a,b)),
    explain: (standby, a, b) => `The proposed plan needs up to ${Math.max(a,b)} min. Against standby at ${standby} min, its guaranteed positive saving is ${Math.max(0,standby-Math.max(a,b))} min.`,
  },
  {
    number: 46, title: 'Twin oxygen circuits', domain: 'airway', partner: 45,
    term: 'Each circuit has its own oxygen shortfall. Spare flow comes in whole units. Evenly splitting the available supply need not minimise the worst remaining shortage.',
    question: 'Split whole oxygen units between two shortfalls. Whose best split leaves the smallest larger shortfall?',
    fields: ['A lacks', 'B lacks', 'Spare'],
    values: [[2, 4, 6], [3, 5, 7], [2, 4, 6]],
    score: (a, b, spare) => -bestOxygenSplit(a,b,spare).gap,
    explain: (a, b, spare) => {
      const best = bestOxygenSplit(a,b,spare);
      return `Give A ${best.a} and B ${best.b} of ${spare} units. From shortages of ${a} and ${b}, the larger remaining gap is ${best.gap}. No whole-unit split improves this.`;
    },
  },
  {
    number: 47, title: 'Shock test choice', domain: 'shock', partner: 75,
    term: 'A useful discriminator gives different results under the two candidate diagnoses. Here the pressure predictions and the threshold belong to the case.',
    question: 'Which alarm distinguishes bleeding from pump failure? At or above threshold it rings, below it stays silent.',
    fields: ['Bleed predicts', 'Pump predicts', 'Threshold'],
    values: [[4, 6, 8], [3, 5, 7], [4, 5, 6]],
    score: (bleed, pump, threshold) => (bleed >= threshold) !== (pump >= threshold),
    explain: (bleed, pump, threshold) => `With threshold ${threshold}, bleeding (${bleed}) gives ${bleed >= threshold ? 'an alarm' : 'silence'} and pump failure (${pump}) gives ${pump >= threshold ? 'an alarm' : 'silence'}.`,
  },
  {
    number: 48, title: 'Sedation in trauma', domain: 'neuro-tox', partner: 42,
    term: 'The chart gives two effects of sedation in this patient. A direct fall in skull pressure competes with the indirect rise associated with retained carbon dioxide.',
    question: 'Whose skull pressure rises most? Sedation lowers it directly, retained CO₂ raises it.',
    fields: ['Direct fall', 'CO₂ gain', 'Rise/CO₂'],
    values: [[10, 15, 20], [2, 3, 4], [3, 5, 7]],
    score: (fall, gas, perUnit) => Math.max(0, gas*perUnit-fall),
    explain: (fall, gas, perUnit) => `Retained CO₂ adds ${gas}×${perUnit}=${gas*perUnit} pressure units. Subtract the direct fall of ${fall}. Net change is ${gas*perUnit-fall}.`,
  },
  {
    number: 49, title: 'Bleeding risk', domain: 'hemorrhage', partner: 33,
    term: 'Delay harms the patient only along the branch where a bleed exists and the scan misses it.',
    question: 'Only missed bleeds incur delay harm. Who faces the most expected harm after scanning?',
    fields: ['Bleed %', 'Found/10', 'Harm/miss'],
    values: [[10, 20, 40], [3, 5, 8], [10, 20, 40]],
    score: (risk, found, harm) => (risk/100)*(1-found/10)*harm,
    explain: (risk, found, harm) => `Bleeding risk is ${risk}%. Of actual bleeds, ${10-found}/10 are missed. Each miss costs ${harm}, so expected harm is ${display(risk/100*(1-found/10)*harm)}.`,
  },
  {
    number: 51, title: 'Oxygen alarm', domain: 'airway', partner: 17,
    term: 'A probe’s oxygen gap is the shortfall from the stated goal. This alarm flags a between-probe mismatch during a weak waveform and corroborated deficits during a good one.',
    question: 'Weak trace flags oxygen gaps differing by ≥3. Good trace needs both gaps ≥3. Whose alarm fires?',
    fields: ['Finger', 'Ear', 'Trace'],
    values: [[1, 3, 5], [2, 4, 6], ['good', 'weak']],
    score: (finger, ear, trace) => trace === 'weak' ? Math.abs(finger-ear) >= 3 : finger >= 3 && ear >= 3,
    explain: (finger, ear, trace) => trace === 'weak'
      ? `On a weak trace this branch checks disagreement: the finger and ear gaps differ by ${Math.abs(finger-ear)}, against a threshold of 3.`
      : `On a good trace both gaps must reach 3. The finger gap is ${finger} and the ear gap is ${ear}.`,
  },
  {
    number: 52, title: 'Lactate dilution', domain: 'shock', partner: 40,
    term: 'Lactate is a dissolved blood marker. Adding fluid to this sample changes volume and concentration without changing the amount of lactate.',
    question: 'Only volume multiplied during dilution. Whose original lactate level most exceeded its cutoff?',
    fields: ['Measured', 'Factor ×', 'Cutoff'],
    values: [[1, 2, 3], [2, 3, 4], [4, 6, 8]],
    score: (measured, factor, cutoff) => Math.max(0, measured*factor-cutoff),
    explain: (measured, factor, cutoff) => `Diluting ${factor}-fold produced the measured ${measured}. Original level was ${measured*factor}, compared with the cutoff of ${cutoff}.`,
  },
  {
    number: 53, title: 'Shock workup', domain: 'shock', partner: 19,
    term: 'These lists give possible causes of collapse. A cause suggested by either scan remains possible until an independent finding excludes it. Count each cause once.',
    question: 'B=bleed, P=pump failure, A=airway block. Combine both lists. Who retains most distinct causes after exclusion?',
    fields: ['Scan 1', 'Scan 2', 'Excluded'],
    values: [['B', 'P', 'A', 'BP', 'BA', 'PA'], ['B', 'P', 'A', 'BP', 'BA', 'PA'], ['B', 'P', 'A', 'BP', 'BA', 'PA']],
    score: (a, b, excluded) => suggestedCauses(a,b,excluded).length,
    explain: (a, b, excluded) => {
      const possible = suggestedCauses(a,b,excluded);
      return `The scans suggest ${[...new Set(a+b)].join(', ')}. Excluding ${excluded} leaves ${possible.join(', ') || 'none'} (${possible.length} distinct).`;
    },
  },
];

// Alternate presentations exercise the same primary reasoning operations through
// different clinical relationships. All thresholds are part of the printed case.
function markerConflicts(a, b, label) {
  return [a, b].filter((result, index) =>
    result !== '?' && (result === '+') !== label.includes(index === 0 ? 'A' : 'B')
  ).length;
}

function symptomsAfter(exposure, times) {
  return times.split('/').map(Number).filter(time => time >= exposure + 1 && time <= exposure + 4).length;
}

function matchingTrialOrders(pairs) {
  const trials = pairs.map(pair => pair.split('/').map(Number));
  let matches = 0;
  for (let first = 0; first < trials.length; first++) {
    for (let second = first + 1; second < trials.length; second++) {
      const [pressure, flow] = trials[first];
      const [otherPressure, otherFlow] = trials[second];
      if (Math.sign(pressure - otherPressure) === Math.sign(flow - otherFlow)) matches++;
    }
  }
  return matches;
}

export const transfer01 = [
  {
    number: 1, title: 'Simulated oxygen trials', domain: 'airway', partner: 59,
    term: 'Each trial starts from the same oxygen level. Suction is the targeted test for an obstructing mucus plug and venting for trapped air compressing the lung. Compare how much each intervention improves oxygen.',
    question: 'Suction clears mucus, venting trapped air. Whose improvements favour air by most points?',
    fields: ['Start %', 'Suction %', 'Vent %'],
    values: [[82, 86, 90], [82, 86, 90, 94], [82, 86, 90, 94]],
    score: (start, suction, vent) => Math.max(0, vent - start - Math.max(0, suction - start)),
    explain: (start, suction, vent) => {
      const mucusGain = Math.max(0, suction - start);
      const airGain = Math.max(0, vent - start);
      return `From ${start}% oxygen, suction adds ${mucusGain} points and venting adds ${airGain}. The gain favouring trapped air over mucus is ${Math.max(0, airGain - mucusGain)} points.`;
    },
  },
  {
    number: 2, title: 'Audit lag 1–4min', domain: 'shock', partner: 17,
    term: 'Dye and antibiotic are alternative suspected triggers for a rash and wheeze. This audit checks whether both symptoms began one to four minutes after a single injection. A competing trigger may explain just one symptom.',
    question: 'Whose dye fits both, antibiotic the fewest?',
    fields: ['Dye', 'Antibiotic', 'Rash/wheeze'],
    values: [[1, 2, 4, 6], [1, 3, 5, 7], ['3/5', '4/6', '5/8', '6/7', '7/9', '8/5']],
    score: (dye, antibiotic, times) => symptomsAfter(dye, times) === 2 ? 2 - symptomsAfter(antibiotic, times) : 0,
    explain: (dye, antibiotic, times) => `Rash/wheeze times are ${times} min. Dye at ${dye} fits ${symptomsAfter(dye, times)} of the two onsets. Antibiotic at ${antibiotic} fits ${symptomsAfter(antibiotic, times)}. Dye must explain both before its advantage over the other possible trigger counts.`,
  },
  {
    number: 3, title: 'Bleeding artery ID', domain: 'hemorrhage', partner: 54,
    term: 'An artery carries blood. Each scan rules out one of three candidate arteries. Reading both exclusions tells you whether the suspected artery is the sole candidate left.',
    question: 'Arteries 1–3. Scans exclude one each. Whose suspected bleed alone survives?',
    fields: ['Suspect', 'Scan A', 'Scan B'],
    values: [[1, 2, 3], [1, 2, 3], [1, 2, 3]],
    score: (suspect, excludedA, excludedB) => new Set([suspect, excludedA, excludedB]).size === 3,
    explain: (suspect, a, b) => {
      const left = [1, 2, 3].filter(site => site !== a && site !== b);
      return `The scans exclude ${a} and ${b}, leaving ${left.join(' or ')}. The suspected artery was ${suspect}.`;
    },
  },
  {
    number: 5, title: 'Cold limb reperfusion', domain: 'shock', partner: 35,
    term: 'Reperfusion is restored blood flow. This comparison assumes the warmed limb would otherwise have shared the untreated limb’s trend. The excess over that trend estimates the warming effect.',
    question: 'Without warming each limb tracks its twin. Whose extra flow gain peaks?',
    fields: ['Before', 'After', 'Twin gain'],
    values: [[2, 4, 6], [3, 6, 9], [0, 1, 2, 3]],
    score: (before, after, twinGain) => Math.max(0, after - before - twinGain),
    explain: (before, after, twinGain) => `The warmed limb gained ${after - before} flow units. The untreated twin gained ${twinGain}, leaving a difference of ${after - before - twinGain} units.`,
  },
  {
    number: 6, title: 'Bypass circuit collapse', domain: 'shock', partner: 7,
    term: 'A bypass circuit carries blood through connected components. In this unbranched circuit a leak removes flow from every downstream reading. A second drop would implicate another segment.',
    question: 'A leak lowers downstream flow. Whose readings suggest the largest pump-to-filter leak with no further loss?',
    fields: ['Pump L/min', 'Filter', 'Return'],
    values: [[3, 4, 5, 6], [2, 3, 4, 5], [2, 3, 4, 5]],
    score: (pump, filter, returned) => filter === returned ? Math.max(0, pump - filter) : 0,
    explain: (pump, filter, returned) => `The pump-to-filter change is ${filter - pump} L/min. The filter-to-return change is ${returned - filter} L/min. Only an initial drop followed by unchanged flow fits this location alone.`,
  },
  {
    number: 7, title: 'Oxygen after blood loss', domain: 'hemorrhage', partner: 10,
    term: 'Haemoglobin carries oxygen. Saturation measures the fraction of carriers occupied. Losing carriers can reduce bound oxygen even while the fraction filled rises.',
    question: 'Each starts with 100 oxygen carriers. Whose occupied count falls most despite rising saturation (percent filled)?',
    fields: ['Carrier loss %', 'First O₂ %', 'Gain pts'],
    values: [[5, 10, 15], [78, 84, 90], [0, 4, 8]],
    score: (loss, first, gain) => gain > 0 ? Math.max(0, first - (100 - loss) * (first + gain) / 100) : 0,
    explain: (loss, first, gain) => `Per 100 initial carriers, ${first} were occupied. Now ${100 - loss} remain at ${first + gain}% saturation, giving ${Number(((100 - loss) * (first + gain) / 100).toFixed(2))} occupied carriers.`,
  },
  {
    number: 8, title: 'Unexplained blood loss', domain: 'autopsy-mm', partner: 30,
    term: 'Volume divided by a constant bleeding rate estimates elapsed bleeding time in this reconstruction. If that duration exceeds the time since the fall, blood loss started earlier.',
    question: 'Constant rate. Whose haemorrhage (bleed) began furthest before the witnessed fall?',
    fields: ['Loss mL', 'mL/min', 'Since fall min'],
    values: [[24, 32, 48], [2, 4, 8], [3, 5, 7]],
    score: (loss, rate, sinceFall) => Math.max(0, loss / rate - sinceFall),
    explain: (loss, rate, sinceFall) => `Since the fall, ${rate} mL/min could yield ${rate * sinceFall} mL in ${sinceFall} min. The chart documents ${loss} mL.`,
  },
  {
    number: 9, title: 'Uncertain oxygen samples', domain: 'airway', partner: 72,
    term: 'Two oxygen samples were taken at different times. The upper plausible value on each reading gives the least shortfall that reading can support. Both must support the final claim.',
    question: 'Allowing ±error, whose oxygen is furthest below 90% on both readings?',
    fields: ['A %', 'B %', 'Error'],
    values: [[81, 85, 89], [82, 86, 90], [1, 3, 5]],
    score: (a, b, error) => Math.max(0, 90 - Math.max(a, b) - error),
    explain: (a, b, error) => `The upper bounds are ${a + error}% and ${b + error}%. Relative to 90%, both samples support a deficit of at least ${Math.max(0, 90 - Math.max(a, b) - error)} points.`,
  },
  {
    number: 10, title: 'Embolus (clot) screen', domain: 'shock', partner: 33,
    term: 'An embolus is material carried in the circulation, often a clot. Compare the positive rate among clot cases with the positive rate among non-cases to update the prior odds.',
    question: 'Which positive screen favours a clot most? Multiply prior odds by true/false positive rates.',
    fields: ['Odds to 1', 'True /10', 'False /10'],
    values: [[1, 2, 3], [4, 6, 8], [1, 2, 4]],
    score: (prior, trueRate, falseRate) => prior * trueRate / falseRate,
    explain: (prior, trueRate, falseRate) => `A positive result occurs ${trueRate}/10 with a clot and ${falseRate}/10 without one. Updated odds are ${prior} × ${trueRate}/${falseRate} = ${Number((prior * trueRate / falseRate).toFixed(2))} to 1.`,
  },
  {
    number: 11, title: 'Blood plus rinse', domain: 'hemorrhage', partner: 54,
    term: 'Suction collected blood and rinsing fluid together. Subtracting the largest possible rinse gives a lower bound on the actual blood loss.',
    question: 'Whose minimum bleeding most exceeds their limit?',
    fields: ['Total mL', 'Max rinse', 'Limit'],
    values: [[30, 50, 70], [4, 9, 15], [18, 24, 30]],
    score: (total, rinse, limit) => Math.max(0, total - rinse - limit),
    explain: (total, rinse, limit) => `Even allowing all ${rinse} mL of possible rinse, ${total - rinse} mL is blood. The stated limit is ${limit} mL.`,
  },
  {
    number: 12, title: 'Oxygen alarms', domain: 'airway', partner: 39,
    term: 'Each patient previously had ten oxygen checks on their side and ten on their back. Infer the risk difference associated with their next posture from that patient’s own history.',
    question: 'Past alarms per ten checks by posture. Whose next posture predicts the largest increase over its alternative?',
    fields: ['S=side', 'B=back', 'Next'],
    values: [[2, 4, 6, 8], [1, 3, 5, 7], ['S', 'B']],
    score: (side, back, next) => Math.max(0, next === 'S' ? side - back : back - side),
    explain: (side, back, next) => `Past alarms per ten checks: side ${side}, back ${back}. The next posture is ${next === 'S' ? 'side' : 'back'}, with ${next === 'S' ? side - back : back - side} more alarms per ten than the other posture in this patient’s history.`,
  },
  {
    number: 14, title: 'Shunt valve audit', domain: 'neuro-tox', partner: 75,
    term: 'A shunt is a channel diverting fluid. In this model a one-way valve opens exactly when upstream pressure exceeds downstream pressure. Equal pressures predict closure.',
    question: 'Shunt (fluid drain) opens iff upstream > downstream pressure. Whose logged state conflicts?',
    fields: ['Valve', 'Upstream', 'Downstream'],
    values: [['open', 'shut', '?'], [3, 5, 7], [3, 5, 7]],
    score: (valve, upstream, downstream) => valve !== '?' && (valve === 'open') !== (upstream > downstream),
    explain: (valve, up, down) => `Upstream ${up} versus downstream ${down} predicts ${up > down ? 'open' : 'shut'}. The recorded state was ${valve}. A missing state cannot contradict the prediction.`,
  },
  {
    number: 15, title: 'Fistula', domain: 'hemorrhage', partner: 62,
    term: 'A fistula is an abnormal passage. For blood to reach the drain through both one-way tracts, the first must start at the bleeding site and feed the inlet of the second.',
    question: '24 means 2→4. Whose bleed reaches drain 9 through both tracts?',
    fields: ['Bleed', 'Tract A', 'Next'],
    values: [[1, 2, 3], ['14', '15', '24', '25', '34', '35'], ['49', '59', '48', '58']],
    score: (source, first, second) => String(source) === first[0] && first[1] === second[0] && second[1] === '9',
    explain: (source, first, second) => `Starting at ${source}, the tracts run ${first[0]}→${first[1]} and ${second[0]}→${second[1]}. A continuous route must start at the bleed, join at the middle, and end at 9.`,
  },
  {
    number: 16, title: 'Localising haemorrhage', domain: 'hemorrhage', partner: 3,
    term: 'The review considers one of two bleeding sites. The site with the smaller documented capacity can be excluded if the loss exceeds its limit. The other site must still accommodate the entire loss.',
    question: 'Single-source haemorrhage (bleed)? Whose loss most exceeds one cap yet fits the other?',
    fields: ['Loss mL', 'Chest cap', 'Belly cap'],
    values: [[30, 50, 70, 90], [20, 40, 60, 80], [20, 40, 60, 80]],
    score: (loss, chest, belly) => loss <= Math.max(chest, belly) ? Math.max(0, loss - Math.min(chest, belly)) : 0,
    explain: (loss, chest, belly) => `The loss was ${loss} mL. The sites could account for up to ${chest} and ${belly} mL. The loss must exceed one limit and stay inside the other.`,
  },
  {
    number: 17, title: 'Blood ID', domain: 'hemorrhage', partner: 3,
    term: 'Blood-group labels list the A and B markers. A definite conflicting result challenges the recorded label. An unknown test (?) supplies no contradiction.',
    question: '+ present, − absent. Whose ABO antigen (blood marker) tag conflicts most?',
    fields: ['A test', 'B test', 'Markers'],
    values: [['+', '−', '?'], ['+', '−', '?'], ['A', 'B', 'AB']],
    score: markerConflicts,
    explain: (a, b, label) => `The label lists ${label}. A tested ${a} and B tested ${b}, producing ${markerConflicts(a, b, label)} definite disagreement(s).`,
  },
  {
    number: 18, title: 'Contaminated IV line', domain: 'shock', partner: 27,
    term: 'Reflux is backflow. Dye returning after the first rinse joins the residue affected by the second rinse. Dye returning after the second rinse has not undergone either rinse.',
    question: 'Each flush halves remaining dye. Listed reflux (backflow) then adds dye. Who finishes highest?',
    fields: ['Initial', 'Reflux 1', 'Reflux 2'],
    values: [[12, 20, 28], [2, 4, 6], [1, 3, 5]],
    score: (initial, first, second) => (initial / 2 + first) / 2 + second,
    explain: (initial, first, second) => `After one flush, ${initial}/2 + ${first} = ${initial / 2 + first} units remain. That whole amount undergoes the next flush, leaving ${(initial / 2 + first) / 2 + second} after the second backflow.`,
  },
  {
    number: 19, title: 'Crush injury numbness', domain: 'neuro-tox', partner: 54,
    term: 'In this case the mapped nerve injuries cause numbness in the listed fingers. Compare the combined map with the observed fingers, then check whether either injury by itself already accounts for them.',
    question: '12 means fingers 1+2. Whose numbness needs both nerve maps to match exactly?',
    fields: ['Nerve A', 'Nerve B', 'Numb'],
    values: [['1', '2', '12', '14', '23', '34'], ['3', '4', '12', '13', '24', '34'], ['13', '14', '23', '24', '123', '124', '134', '234']],
    score: (first, second, numb) => {
      const both = [...new Set(first + second)].sort().join('');
      return both === numb && first !== numb && second !== numb;
    },
    explain: (first, second, numb) => {
      const both = [...new Set(first + second)].sort().join('');
      return `The nerve maps cover fingers ${first} and ${second}. Together they cover ${both}. The observed numb fingers were ${numb}. Both injuries are required only if neither map alone fits.`;
    },
  },
  {
    number: 20, title: 'Trauma scan plan', domain: 'triage', partner: 19,
    term: 'Each imaging view adds a dose. The case gives an explicit local budget in arbitrary units. A feasible plan supplies every requested view and stays inside that budget.',
    question: 'Nine dose units available. Which scan covers all needed views and leaves the largest reserve?',
    fields: ['Views needed', 'Planned', 'Dose/view'],
    values: [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]],
    score: (needed, planned, dose) => planned >= needed ? Math.max(0, 10 - planned * dose) : 0,
    explain: (needed, planned, dose) => `The plan gives ${planned} of ${needed} required views. Its total dose is ${planned} × ${dose} = ${planned * dose}. Both coverage and the nine-unit ceiling must hold.`,
  },
  {
    number: 21, title: 'Partly reopened airways', domain: 'airway', partner: 40,
    term: 'Different structures can regain the same fraction of a lost opening. Compare the width regained with the width lost in each case, even when the absolute widths differ.',
    question: 'Vein width 8→4→6. Which airway most closely mirrors the fraction of lost width regained?',
    fields: ['Before', 'Narrow', 'After'],
    values: [[8, 9, 10], [3, 4, 5], [4, 6, 8]],
    score: (first, narrow, after) => {
      if (after <= narrow) return 0;
      const lost = first - narrow;
      const regained = after - narrow;
      return 2 * lost / (2 * lost + Math.abs(2 * regained - lost));
    },
    explain: (before, narrow, after) => `The vein regained 2 of 4 lost units (one half). The airway regained ${after - narrow} of ${before - narrow} lost units. Compare that fraction with one half.`,
  },
  {
    number: 22, title: 'Shock trace outliers', domain: 'shock', partner: 34,
    term: 'Patients differ in their usual pulse variation. Dividing a new rise by that patient’s usual fluctuation distinguishes an unusual rise from a large but familiar one.',
    question: 'Whose tachycardia (pulse rise) is most unusual in multiples of usual swing?',
    fields: ['Before', 'Now', 'Usual swing'],
    values: [[70, 75, 80], [81, 88, 95], [2, 4, 8]],
    score: (before, now, swing) => (now - before) / swing,
    explain: (before, now, swing) => `The pulse rose ${now - before}. Dividing by its usual swing of ${swing} gives ${Number(((now - before) / swing).toFixed(2))} usual fluctuations.`,
  },
  {
    number: 23, title: 'Isolated bypass', domain: 'shock', partner: 30,
    term: 'A shunt is a channel carrying fluid. A sealed shunt and confirmed passage of dye through that same shunt cannot coexist. The seal duration establishes the relevant interval.',
    question: 'A sealed shunt (bypass) blocks dye. Whose contrast crossed while sealed?',
    fields: ['Seal min', 'Dye min', 'Seal lasts'],
    values: [[1, 4, 7], [3, 6, 9], [2, 4, 6]],
    score: (seal, dye, duration) => seal <= dye && dye < seal + duration,
    explain: (seal, dye, duration) => `The shunt was sealed from minute ${seal} until reopening at ${seal + duration}. Dye crossing at minute ${dye} contradicts the seal only within that interval.`,
  },
  {
    number: 25, title: 'Bypass response', domain: 'shock', partner: 40,
    term: 'A multiplier compares a final value to its initial value. Here the pressure and flow changes have different units, so compare their multipliers.',
    question: 'Who maximises pressure multiplier minus flow multiplier (last/first)?',
    fields: ['Pressure ×', 'First flow', 'Last flow'],
    values: [[2, 3, 4], [2, 3, 4], [4, 6, 8]],
    score: (pressureFactor, first, last) => pressureFactor - last / first,
    explain: (pressure, first, last) => `Pressure changed by a factor of ${pressure}. Flow changed by ${last}/${first} = ${Number((last / first).toFixed(2))}. Compare those factors.`,
  },
  {
    number: 26, title: 'Graft and bypass', domain: 'shock', partner: 31,
    term: 'A graft is a channel for blood. Series segments depend on the narrowest capacity. A separate bypass can carry additional flow in parallel under this capacity model.',
    question: 'Series rail links carry the smaller capacity. A parallel track adds its own. Whose blood network can carry most?',
    fields: ['Series A', 'Series B', 'Bypass'],
    values: [[4, 6, 8], [3, 5, 7], [1, 3, 5]],
    score: (a, b, bypass) => Math.min(a, b) + bypass,
    explain: (a, b, bypass) => `The serial route is capped at ${Math.min(a, b)}. The parallel bypass adds ${bypass}, giving a maximum total of ${Math.min(a, b) + bypass} flow units.`,
  },
  {
    number: 27, title: 'Shock flow trials', domain: 'shock', partner: 2,
    term: 'Pressure and flow have different units. A shared ordering means that whenever one trial has higher pressure, it also has higher flow. A pressure tie agrees only with a flow tie.',
    question: 'Trials show pressure/flow. Whose rankings agree on most trial pairs, ties included?',
    fields: ['Trial A', 'Trial B', 'Trial C'],
    values: Array.from({ length: 3 }, () => ['4/2', '4/6', '6/4', '8/2', '8/6', '8/7']),
    valid: (a, b, c) => a !== b || b !== c,
    score: (...pairs) => matchingTrialOrders(pairs),
    explain: (...pairs) => `For ${pairs.join(', ')}, compare A with B, A with C, and B with C. Pressure and flow give the same order for ${matchingTrialOrders(pairs)} of those three comparisons, counting shared ties.`,
  },
];

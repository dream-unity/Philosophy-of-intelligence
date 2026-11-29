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
    question: 'Suction clears mucus, venting pneumothorax (trapped air). Whose oxygen gains favour trapped air most?',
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
    term: 'Anaphylaxis is acute allergic shock. Dye and antibiotic are competing triggers; both symptoms must begin 1–4 min after a single injection.',
    question: 'Anaphylaxis (allergic shock) lag 1–4min. Whose dye fits both signs, antibiotic the fewest?',
    fields: ['Dye', 'Antibiotic', 'Rash/wheeze'],
    values: [[1, 2, 4, 6], [1, 3, 5, 7], ['3/5', '4/6', '5/8', '6/7', '7/9', '8/5']],
    score: (dye, antibiotic, times) => symptomsAfter(dye, times) === 2 ? 2 - symptomsAfter(antibiotic, times) : 0,
    explain: (dye, antibiotic, times) => `Rash/wheeze times are ${times} min. Dye at ${dye} fits ${symptomsAfter(dye, times)} of the two onsets. Antibiotic at ${antibiotic} fits ${symptomsAfter(antibiotic, times)}. Dye must explain both before its advantage over the other possible trigger counts.`,
  },
  {
    number: 3, title: 'Bleeding artery ID', domain: 'hemorrhage', partner: 54,
    term: 'An angiogram images blood vessels. Each scan rules out one of three candidate arteries. Reading both exclusions tells you whether the suspected artery is the sole candidate left.',
    question: 'Arteries 1–3. Angiograms (vessel scans) exclude one each. Whose suspected bleed alone survives?',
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
    question: 'Without warming each limb tracks its twin. Whose reperfusion (flow return) gain peaks?',
    fields: ['Before', 'After', 'Twin gain'],
    values: [[2, 4, 6], [3, 6, 9], [0, 1, 2, 3]],
    score: (before, after, twinGain) => Math.max(0, after - before - twinGain),
    explain: (before, after, twinGain) => `The warmed limb gained ${after - before} flow units. The untreated twin gained ${twinGain}, leaving a difference of ${after - before - twinGain} units.`,
  },
  {
    number: 6, title: 'Bypass circuit collapse', domain: 'shock', partner: 7,
    term: 'A bypass circuit carries blood through connected components. In this unbranched circuit a leak removes flow from every downstream reading. A second drop would implicate another segment.',
    question: 'Bypass (blood circuit) leaks cut downstream flow. Whose readings show the largest pump-to-filter leak alone?',
    fields: ['Pump L/min', 'Filter', 'Return'],
    values: [[3, 4, 5, 6], [2, 3, 4, 5], [2, 3, 4, 5]],
    score: (pump, filter, returned) => filter === returned ? Math.max(0, pump - filter) : 0,
    explain: (pump, filter, returned) => `The pump-to-filter change is ${filter - pump} L/min. The filter-to-return change is ${returned - filter} L/min. Only an initial drop followed by unchanged flow fits this location alone.`,
  },
  {
    number: 7, title: 'Monro-Kellie skull budget', domain: 'neuro-tox', partner: 61,
    term: 'The Monro-Kellie doctrine states that the rigid skull holds a fixed volume of brain, blood, and CSF (spinal fluid). Intracranial pressure (ICP) spikes once swelling plus bleeding exceeds CSF drainage.',
    question: 'Monro-Kellie (fixed skull): CSF drain offsets swelling or bleed alone, not both. Whose ICP (pressure) spikes?',
    fields: ['Swell mL', 'Bleed mL', 'CSF drain'],
    values: [[5, 10, 15, 20], [5, 10, 15, 20], [10, 15, 20, 25]],
    score: (swell, bleed, drain) => swell <= drain && bleed <= drain && swell + bleed > drain,
    explain: (swell, bleed, drain) => `Swelling (${swell} mL) and bleeding (${bleed} mL) combine to ${swell + bleed} mL against ${drain} mL of CSF drainage. Pressure spikes only when combined mass exceeds drainage while neither alone does.`,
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
    term: 'Hypoxaemia is low blood oxygen (<90%). The upper plausible value on each reading gives the least shortfall that reading can support. Both must support the final claim.',
    question: 'Allowing ±error, whose hypoxaemia (O₂<90%) falls furthest below 90% on both draws?',
    fields: ['A %', 'B %', 'Error'],
    values: [[81, 85, 89], [82, 86, 90], [1, 3, 5]],
    score: (a, b, error) => Math.max(0, 90 - Math.max(a, b) - error),
    explain: (a, b, error) => `The upper bounds are ${a + error}% and ${b + error}%. Relative to 90%, both samples support a deficit of at least ${Math.max(0, 90 - Math.max(a, b) - error)} points.`,
  },
  {
    number: 10, title: 'Embolus likelihood shift', domain: 'shock', partner: 33,
    term: 'D-dimer screens for blood clots (emboli). A positive result shifts pre-test probability up one tier; a negative result shifts it down one tier (clamped low–high).',
    question: 'D-dimer (clot test) shifts prior clot tier +1 (pos), 0 (flat), or −1 (neg), clamped low–high. Whose chart matches?',
    fields: ['Prior', 'D-dimer', 'Chart'],
    values: [['low', 'mod', 'high'], ['neg', 'flat', 'pos'], ['low', 'mod', 'high']],
    score: (prior, test, chart) => {
      const m = { low: 1, mod: 2, high: 3 };
      const d = { neg: -1, flat: 0, pos: 1 };
      const expected = Math.max(1, Math.min(3, m[prior] + d[test]));
      return expected === m[chart];
    },
    explain: (prior, test, chart) => {
      const m = { low: 1, mod: 2, high: 3 };
      const d = { neg: -1, flat: 0, pos: 1 };
      const names = ['', 'low', 'mod', 'high'];
      const exp = names[Math.max(1, Math.min(3, m[prior] + d[test]))];
      return `Prior ${prior} with ${test} D-dimer shifts to ${exp} post-test risk; chart records ${chart}.`;
    },
  },
  {
    number: 11, title: 'Blood plus rinse', domain: 'hemorrhage', partner: 54,
    term: 'Suction collected blood and lavage (rinsing fluid) together. Subtracting the largest possible rinse gives a lower bound on the actual blood loss.',
    question: 'Suction mixes blood and lavage (rinse). Whose minimum haemorrhage exceeds their limit most?',
    fields: ['Total mL', 'Max rinse', 'Limit'],
    values: [[30, 50, 70], [4, 9, 15], [18, 24, 30]],
    score: (total, rinse, limit) => Math.max(0, total - rinse - limit),
    explain: (total, rinse, limit) => `Even allowing all ${rinse} mL of possible rinse, ${total - rinse} mL is blood. The stated limit is ${limit} mL.`,
  },
  {
    number: 12, title: 'Oxygen alarms', domain: 'airway', partner: 39,
    term: 'Each patient previously had ten hypoxia (low-oxygen) checks on their side and ten on their back. Infer the risk difference associated with their next posture from that patient’s own history.',
    question: 'Past hypoxia (low O₂) alarms per 10 checks by posture. Whose next posture adds most alarms over the other?',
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
    question: 'Fistula (abnormal tract): 24 means 2→4. Whose bleed reaches drain 9 through both tracts?',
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
    number: 18, title: 'IV line flush cascade', domain: 'shock', partner: 27,
    term: 'Flushing an intravenous (IV) catheter advances a clot one segment downstream (hub→valve→tip→clear) unless a line kink stalls the flush in place.',
    question: 'Each IV (vein) flush advances a clot one step (hub→valve→tip→clear) unless kinked. Whose next state matches?',
    fields: ['Start', 'Line', 'Next'],
    values: [['hub', 'valve', 'tip'], ['open', 'kinked'], ['hub', 'valve', 'tip', 'clear']],
    score: (start, line, next) => {
      const order = ['hub', 'valve', 'tip', 'clear'];
      const exp = line === 'kinked' ? start : order[order.indexOf(start) + 1];
      return next === exp;
    },
    explain: (start, line, next) => {
      const order = ['hub', 'valve', 'tip', 'clear'];
      const exp = line === 'kinked' ? start : order[order.indexOf(start) + 1];
      return `Starting at ${start} with an ${line} line predicts ${exp} after one flush; chart records ${next}.`;
    },
  },
  {
    number: 19, title: 'Crush injury numbness', domain: 'neuro-tox', partner: 54,
    term: 'In this case the mapped nerve injuries cause numbness in the listed fingers. Compare the combined map with the observed fingers, then check whether either injury by itself already accounts for them.',
    question: 'Neuropathy (nerve loss): 12=fingers 1+2. Whose numbness needs both nerve maps to match?',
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
    number: 20, title: 'Aortic bleed control', domain: 'hemorrhage', partner: 19,
    term: 'REBOA (aortic balloon) and chest clamping stop non-compressible bleeding, but each zone covers specific organs and carries a strict ischemia (tissue starvation) time cap.',
    question: 'Haemorrhage (bleed) control: Clamp=chest/belly ≤15m; Z1=belly/pelvis ≤25m; Z3=pelvis ≤60m. Whose control fits?',
    fields: ['Control', 'Bleed site', 'Time min'],
    values: [['Clamp', 'Z1', 'Z3'], ['chest', 'belly', 'pelvis'], [10, 20, 40, 60]],
    score: (ctrl, site, mins) => {
      if (ctrl === 'Clamp') return (site === 'chest' || site === 'belly') && mins <= 15;
      if (ctrl === 'Z1') return (site === 'belly' || site === 'pelvis') && mins <= 25;
      return site === 'pelvis' && mins <= 60;
    },
    explain: (ctrl, site, mins) => `${ctrl} for ${site} bleed over ${mins} min: Clamp covers chest/belly ≤15m, Z1 covers belly/pelvis ≤25m, and Z3 covers pelvis ≤60m.`,
  },
  {
    number: 21, title: 'Bronchial stent recoil', domain: 'airway', partner: 40,
    term: 'An airway stent props open a collapsed bronchus. Exact halfway recoil preserves the structural midpoint between baseline and peak diameter.',
    question: 'Vein stent (mesh) went 2→8→5 (exact halfway recoil). Which bronchus (airway) shares exact halfway recoil?',
    fields: ['Start mm', 'Peak mm', 'Now mm'],
    values: [[2, 4, 6, 8], [6, 8, 10, 12], [4, 6, 8, 10]],
    score: (start, peak, now) => start < now && now < peak && (peak - now) === (now - start),
    explain: (start, peak, now) => `Airway went ${start}→${peak}→${now} mm. Exact halfway recoil requires start < now < peak with peak − now (${peak - now}) equal to now − start (${now - start}).`,
  },
  {
    number: 22, title: 'Baroreceptor reflex anomaly', domain: 'shock', partner: 34,
    term: 'The baroreceptor reflex opposes blood-pressure swings with opposite heart-rate shifts. A beta-blocker drops heart rate, while a vasopressor lifts blood pressure.',
    question: 'Baroreceptor (BP–pulse reflex): none=BP&HR oppose; blocker drops HR; pressor lifts BP. Whose anomaly violates hardest?',
    fields: ['BP Δ', 'HR Δ', 'Meds'],
    values: [[-20, -10, 10, 20], [-20, -10, 10, 20], ['none', 'blocker', 'pressor']],
    score: (bp, hr, meds) => {
      if (meds === 'none') return bp * hr > 0 ? Math.abs(bp) + Math.abs(hr) : 0;
      if (meds === 'blocker') return hr > 0 ? hr + (bp < 0 ? 10 : 0) : 0;
      return bp < 0 ? -bp + (hr > 0 ? 10 : 0) : 0;
    },
    explain: (bp, hr, meds) => `With ${meds}, BP shifted ${bp} and HR shifted ${hr}. Expected: ${meds === 'none' ? 'opposite BP & HR signs' : meds === 'blocker' ? 'HR falling' : 'BP rising'}.`,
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
    number: 25, title: 'Vascular resistance law', domain: 'shock', partner: 40,
    term: 'Vascular resistance equals pressure divided by flow. Comparing the pressure multiplier directly against the flow multiplier reveals vasospasm (narrowing), dilation, or fixed tone.',
    question: 'Resistance = BP× ÷ Flow×. Spasm (narrowing) raises resistance; dilate lowers; fixed holds. Whose vessel fits?',
    fields: ['BP ×', 'Flow ×', 'Vessel'],
    values: [['½', '1×', '2×', '4×'], ['½', '1×', '2×', '4×'], ['spasm', 'dilate', 'fixed']],
    score: (bp, flow, vessel) => {
      const f = v => v === '½' ? 0.5 : parseInt(v, 10);
      const b = f(bp), fl = f(flow);
      if (vessel === 'spasm') return b > fl;
      if (vessel === 'dilate') return b < fl;
      return b === fl;
    },
    explain: (bp, flow, vessel) => `BP changed ${bp} and flow ${flow}, so resistance ${bp === flow ? 'held fixed' : (bp === '½' ? 0.5 : parseInt(bp, 10)) > (flow === '½' ? 0.5 : parseInt(flow, 10)) ? 'rose (spasm)' : 'fell (dilate)'}; charted ${vessel}.`,
  },
  {
    number: 26, title: 'Graft and bypass', domain: 'shock', partner: 31,
    term: 'A graft is a channel for blood. Series segments depend on the narrowest capacity. A separate bypass can carry additional flow in parallel under this capacity model.',
    question: 'Series arteries take smaller flow; bypass (parallel graft) adds its own. Whose network carries most?',
    fields: ['Series A', 'Series B', 'Bypass'],
    values: [[4, 6, 8], [3, 5, 7], [1, 3, 5]],
    score: (a, b, bypass) => Math.min(a, b) + bypass,
    explain: (a, b, bypass) => `The serial route is capped at ${Math.min(a, b)}. The parallel bypass adds ${bypass}, giving a maximum total of ${Math.min(a, b) + bypass} flow units.`,
  },
  {
    number: 27, title: 'Shock flow trials', domain: 'shock', partner: 2,
    term: 'Haemodynamic trials compare blood pressure and flow across settings. A shared ordering means whenever one trial has higher pressure, it also has higher flow, including shared ties.',
    question: 'Haemodynamic (BP/flow) trials: whose rankings agree on most trial pairs, ties included?',
    fields: ['Trial A', 'Trial B', 'Trial C'],
    values: Array.from({ length: 3 }, () => ['4/2', '4/6', '6/4', '8/2', '8/6', '8/7']),
    valid: (a, b, c) => a !== b || b !== c,
    score: (...pairs) => matchingTrialOrders(pairs),
    explain: (...pairs) => `For ${pairs.join(', ')}, compare A with B, A with C, and B with C. Pressure and flow give the same order for ${matchingTrialOrders(pairs)} of those three comparisons, counting shared ties.`,
  },
];

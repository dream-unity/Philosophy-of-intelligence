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
    number: 5, title: 'Laplace aneurysm tension', domain: 'shock', partner: 35,
    term: 'Laplace’s law states that vessel wall tension equals arterial pressure multiplied by radius (BP × Rad), so a wide aneurysm bursts before a narrow vessel at higher pressure.',
    question: 'Laplace (vessel) wall tension = BP × Rad. Whose aneurysm (bulge) exceeds burst limit most?',
    fields: ['BP mmHg', 'Rad cm', 'Limit'],
    values: [[70, 100, 130, 150], [3, 4, 5, 6], [360, 450, 540, 630]],
    score: (bp, rad, limit) => Math.max(0, bp * rad - limit),
    explain: (bp, rad, limit) => `Wall tension is ${bp} × ${rad} = ${bp * rad} against burst limit ${limit}, exceeding it by ${Math.max(0, bp * rad - limit)}.`,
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
    question: 'Monro-Kellie (fixed skull): CSF (brain fluid) offsets swell or bleed alone, not both. Whose ICP (pressure) spikes?',
    fields: ['Swell mL', 'Bleed mL', 'CSF drain'],
    values: [[5, 10, 15, 20], [5, 10, 15, 20], [10, 15, 20, 25]],
    score: (swell, bleed, drain) => swell <= drain && bleed <= drain && swell + bleed > drain,
    explain: (swell, bleed, drain) => `Swelling (${swell} mL) and bleeding (${bleed} mL) combine to ${swell + bleed} mL against ${drain} mL of CSF drainage. Pressure spikes only when combined mass exceeds drainage while neither alone does.`,
  },
  {
    number: 8, title: 'Half-life overdose decay', domain: 'autopsy-mm', partner: 30,
    term: 'First-order clearance halves residual toxin each half-life cycle (Dose ÷ 2^Cycles), so a fresher smaller overdose can exceed a huge older ingestion.',
    question: 'Toxin halves each cycle (Dose ÷ 2^Cycles). Whose residual load exceeds toxic Limit most?',
    fields: ['Dose mg', 'Cycles', 'Limit mg'],
    values: [[64, 128, 192, 256], [1, 2, 3], [24, 32, 48, 64]],
    score: (dose, cycles, limit) => Math.max(0, dose / (1 << cycles) - limit),
    explain: (dose, cycles, limit) => `After ${cycles} half-life cycle(s), ${dose} mg halves to ${dose / (1 << cycles)} mg against toxic limit ${limit} mg (excess ${Math.max(0, dose / (1 << cycles) - limit)} mg).`,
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
    values: [['low', 'mid', 'high'], ['neg', 'flat', 'pos'], ['low', 'mid', 'high']],
    score: (prior, test, chart) => {
      const m = { low: 1, mid: 2, high: 3 };
      const d = { neg: -1, flat: 0, pos: 1 };
      const expected = Math.max(1, Math.min(3, m[prior] + d[test]));
      return expected === m[chart];
    },
    explain: (prior, test, chart) => {
      const m = { low: 1, mid: 2, high: 3 };
      const d = { neg: -1, flat: 0, pos: 1 };
      const names = ['', 'low', 'mid', 'high'];
      const exp = names[Math.max(1, Math.min(3, m[prior] + d[test]))];
      return `Prior ${prior} with ${test} D-dimer shifts to ${exp} post-test risk; chart records ${chart}.`;
    },
  },
  {
    number: 11, title: 'Inverse-square burn dose', domain: 'hemorrhage', partner: 54,
    term: 'Radiation and thermal intensity decay with the square of distance (Power ÷ Dist²), so halving distance quadruples tissue exposure.',
    question: 'Inverse-square (Power ÷ Dist²) dose law. Whose radiation exposure exceeds safe Cap most?',
    fields: ['Power', 'Dist m', 'Safe cap'],
    values: [[36, 72, 108, 144], [1, 2, 3], [12, 24, 36, 48]],
    score: (power, dist, cap) => Math.max(0, power / (dist * dist) - cap),
    explain: (power, dist, cap) => `Inverse-square dose is ${power} ÷ ${dist}² = ${power / (dist * dist)} against safe cap ${cap} (excess ${Math.max(0, power / (dist * dist) - cap)}).`,
  },
  {
    number: 12, title: 'ARDS posture desat', domain: 'airway', partner: 39,
    term: 'In severe acute respiratory distress syndrome (ARDS), turning between supine (on back) and prone (face down) shifts oxygen stability. Infer each patient’s risk difference from their own 10-check record.',
    question: 'Severe ARDS (lung failure): hypoxia (low O₂) drops per 10 checks supine vs prone. Whose next turn adds most?',
    fields: ['S=supine', 'P=prone', 'Next'],
    values: [[2, 4, 6, 8], [1, 3, 5, 7], ['S', 'P']],
    score: (supine, prone, next) => Math.max(0, next === 'S' ? supine - prone : prone - supine),
    explain: (supine, prone, next) => `Past desaturations per ten checks: supine ${supine}, prone ${prone}. Next posture ${next === 'S' ? 'supine' : 'prone'} adds ${next === 'S' ? supine - prone : prone - supine} over the alternative.`,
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
    number: 15, title: 'Coronary collateral', domain: 'hemorrhage', partner: 62,
    term: 'A coronary collateral is a bypass vessel feeding heart muscle downstream of a clot. To reach infarct zone 9, link 1 must start at the origin artery and hand off directly to link 2 ending at 9.',
    question: 'Collateral (bypass vessel): A→B→C carries blood. Whose chain feeds infarct zone 9 from origin artery?',
    fields: ['Origin', 'Link 1', 'Link 2'],
    values: [['1', '2', '3'], ['1→4', '1→5', '2→4', '2→5', '3→4', '3→5'], ['4→9', '5→9', '4→8', '5→8']],
    score: (src, first, second) => src === first[0] && first[2] === second[0] && second[2] === '9',
    explain: (src, first, second) => `Starting at artery ${src}, links run ${first} then ${second}. Continuous rescue flow requires starting at ${src}, joining cleanly at the relay node, and ending at zone 9.`,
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
    number: 19, title: 'Spinal root trauma', domain: 'neuro-tox', partner: 54,
    term: 'Each injured cervical spinal root causes paralysis across a specific anatomical zone set (A–D). Compare the combined root coverage against the observed palsy to see whether both roots must be damaged.',
    question: 'Spinal roots (nerve branches) cover listed zones A–D. Whose palsy (paralysis) requires both injured roots?',
    fields: ['Root A', 'Root B', 'Palsy'],
    values: [['A', 'B', 'AB', 'AD', 'BC', 'CD'], ['C', 'D', 'AB', 'AC', 'BD', 'CD'], ['AC', 'AD', 'BC', 'BD', 'ABC', 'ABD', 'ACD', 'BCD']],
    score: (first, second, palsy) => {
      const both = [...new Set(first + second)].sort().join('');
      return both === palsy && first !== palsy && second !== palsy;
    },
    explain: (first, second, palsy) => {
      const both = [...new Set(first + second)].sort().join('');
      return `Root A covers ${first} and Root B covers ${second}, uniting to ${both}. Observed palsy is ${palsy}; both roots are required only when neither alone covers ${palsy}.`;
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
    question: 'Baroreceptor (BP–pulse reflex): none=oppose; blocker drops Pulse; pressor (BP drug) lifts BP. Whose anomaly violates hardest?',
    fields: ['BP Δ', 'Pulse Δ', 'Meds'],
    values: [[-20, -10, 10, 20], [-20, -10, 10, 20], ['none', 'blocker', 'pressor']],
    score: (bp, pulse, meds) => {
      if (meds === 'none') return bp * pulse > 0 ? Math.abs(bp) + Math.abs(pulse) : 0;
      if (meds === 'blocker') return pulse > 0 ? pulse + (bp < 0 ? 10 : 0) : 0;
      return bp < 0 ? -bp + (pulse > 0 ? 10 : 0) : 0;
    },
    explain: (bp, pulse, meds) => `With ${meds}, BP shifted ${bp} and Pulse shifted ${pulse}. Expected: ${meds === 'none' ? 'opposite BP & Pulse signs' : meds === 'blocker' ? 'Pulse falling' : 'BP rising'}.`,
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

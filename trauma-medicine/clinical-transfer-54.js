// Unfamiliar contexts for the same primary reasoning operations as cases 54–80.
const windows = ['1–3', '2–5', '3–6', '5–8'];
const letterPairs = ['AB', 'AC', 'AD', 'BC', 'BD', 'CD'];
const orders = ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA'];
const ratePairs = ['2/4', '3/5', '2/5', '3/6'];

function commonInterval(a, b, c) {
  const limits = [a, b, c].map(window => window.split('–').map(Number));
  return [Math.max(...limits.map(range => range[0])), Math.min(...limits.map(range => range[1]))];
}

function woundSplits(first, second, total) {
  const a = first.split('/').map(Number);
  const b = second.split('/').map(Number);
  return a.flatMap(x => b.filter(y => x + y === total).map(y => [x, y]));
}

export const transfer54 = [
  {
    number: 54, domain: 'autopsy-mm', partner: 30, title: 'Timing collapse',
    question: 'Whose three inclusive intervals fix one collapse minute?',
    fields: ['ECG', 'Video', 'Pulse'],
    values: [windows, ['2–4', '3–6', '6–8'], ['1–2', '3–5', '4–7', '5–8']],
    score: (a, b, c) => {
      const [earliest, latest] = commonInterval(a, b, c);
      return earliest === latest;
    },
    explain: (a, b, c) => {
      const [earliest, latest] = commonInterval(a, b, c);
      return earliest > latest ? 'The three records have no minute in common.'
        : `The latest lower bound is ${earliest}; the earliest upper bound is ${latest}. All minutes between those bounds fit the records.`;
    },
    term: 'An electrocardiogram (ECG) records heart electrical activity. Here each source independently places the collapse in a range of minutes.',
  },
  {
    number: 55, domain: 'neuro-tox', partner: 17, title: 'Brain bleed growth',
    question: 'Each scan may err either way by its margin. Whose bleed must have grown?',
    fields: ['First mL', 'Next mL', 'Margin mL'],
    values: [[12, 17, 22, 27], [18, 23, 28, 33], [1, 2, 4, 6]],
    score: (first, next, margin) => next - margin > first + margin,
    explain: (first, next, margin) =>
      `Initially up to ${first + margin} mL was possible. The later scan permits as little as ${next - margin} mL. Growth is certain only if these ranges separate.`,
    term: 'A scan estimate can have a measurement margin. A change is certain only if every compatible first measurement falls below every compatible second one.',
  },
  {
    number: 57, domain: 'hemorrhage', partner: 40, title: 'Dilution audit',
    question: 'Fluid adds volume alone. Whose red-cell fractions require lost cells as well?',
    fields: ['Start %', 'Volume +%', 'Now %'],
    values: [[27, 33, 39, 44], [5, 10, 20, 30], [24, 28, 32, 36]],
    score: (first, expansion, now) => now * (100 + expansion) < first * 100,
    explain: (first, expansion, now) =>
      `Start with 100 volume units containing ${first} units of red cells. The new volume is ${100 + expansion}; ${now}% of it contains ${now * (100 + expansion) / 100} units of cells.`,
    term: 'Dilution changes concentration by adding fluid. Cell amount equals the fraction occupied by cells times the total volume.',
  },
  {
    number: 58, domain: 'shock', partner: 37, title: 'Drug delivery lag',
    question: 'Old fluid exits tubing first. Whose running pump has yet to push new drug into the vein?',
    fields: ['Tube mL', 'mL/min', 'Minutes'],
    values: [[3, 5, 7, 9], [1, 2, 3, 4], [1, 2, 3, 5]],
    score: (tube, rate, time) => rate * time <= tube,
    explain: (tube, rate, time) =>
      `The pump has displaced ${rate * time} mL; the tube held ${tube} mL of the previous fluid. Only volume beyond that reaches the vein as the new drug.`,
    term: 'Tubing dead space is the volume already in a line. In this case the fluids travel in sequence, so a running pump alone cannot establish drug delivery.',
  },
  {
    number: 59, domain: 'hemorrhage', partner: 19, title: 'Two wounds',
    question: 'Two wounds list possible rates. Whose measured total permits two different splits?',
    fields: ['Wound A', 'Wound B', 'Total'],
    values: [ratePairs, ratePairs, [5, 6, 7, 8, 9]],
    score: (first, second, total) => woundSplits(first, second, total).length > 1,
    explain: (first, second, total) => {
      const splits = woundSplits(first, second, total);
      return `The ${total} mL/min total fits ${splits.map(([a, b]) => `${a}+${b}`).join(' or ') || 'no listed split'}. Only distinct assignments to the two wounds count.`;
    },
    term: 'A measured total loss can arise from different distributions of bleeding across two wounds. Each wound can have either of its listed rates.',
  },
  {
    number: 60, domain: 'shock', partner: 41, title: 'Rhythm audit',
    question: 'QT spans heart activation and recovery. QRS spans activation. Whose recovery exceeds its limit?',
    fields: ['QT', 'QRS', 'Limit'],
    values: [[36, 39, 42, 45], [7, 10, 12, 15], [24, 27, 30, 36]],
    score: (total, activation, limit) => total - activation > limit,
    explain: (total, activation, limit) =>
      `Of ${total} time units, activation takes ${activation}. The remaining ${total - activation} is recovery, against this patient's limit of ${limit}.`,
    term: 'On an electrocardiogram, the QT interval includes ventricular electrical activation and recovery. Subtracting the QRS interval isolates the recovery interval.',
  },
  {
    number: 61, domain: 'hemorrhage', partner: 19, title: 'Blood compatibility',
    question: 'Each antibody blocks listed units. Whose pair excludes all donors, unlike either antibody alone?',
    fields: ['Block 1', 'Block 2', 'Donors'],
    values: [letterPairs, letterPairs, letterPairs],
    score: (first, second, donors) => {
      const units = [...donors];
      return units.every(u => first.includes(u) || second.includes(u))
        && units.some(u => !first.includes(u)) && units.some(u => !second.includes(u));
    },
    explain: (first, second, donors) => {
      const free = [...donors].filter(u => !first.includes(u) && !second.includes(u));
      return `From available units ${donors}, the two antibodies separately exclude ${first} and ${second}. Units escaping both: ${free.join(', ') || 'none'}.`;
    },
    term: 'An antibody can react with particular donor red cells. Letters in these charts identify units; each blocking list gives the actual compatibility findings.',
  },
  {
    number: 62, domain: 'family-ethics', title: 'Surgery disagreement',
    question: 'Parents dispute surgery. Whose proposed mediator is the sole person trusted by both?',
    fields: ['Proposed', 'Mother trusts', 'Father trusts'],
    values: [['A', 'B', 'C', 'D'], letterPairs, letterPairs],
    score: (proposed, mother, father) => {
      const shared = [...mother].filter(person => father.includes(person));
      return shared.length === 1 && shared[0] === proposed;
    },
    explain: (proposed, mother, father) => {
      const shared = [...mother].filter(person => father.includes(person));
      return `The parents' trusted contacts are ${mother} and ${father}. Shared: ${shared.join(', ') || 'none'}. The proposed mediator is ${proposed}.`;
    },
    term: 'A mediator helps people discuss a disagreement. In this exercise the question concerns whom both parents trust, independently of who makes the medical decision.',
  },
  {
    number: 64, domain: 'family-ethics', title: 'Analgesia choice',
    question: 'Who chose alertness despite greater predicted pain? Compare the awake and drowsy plans.',
    fields: ['Awake pain', 'Drowsy pain', 'Chose'],
    values: [[1, 3, 5, 7], [2, 4, 6, 8], ['awake', 'drowsy', 'defer']],
    score: (awake, drowsy, chose) => chose === 'awake' && awake > drowsy,
    explain: (awake, drowsy, chose) =>
      `Predicted pain was ${awake} when awake versus ${drowsy} when drowsy. The choice was ${chose}. Only a costlier choice suggests a trade-off; ask the patient what mattered.`,
    term: 'Analgesia means pain relief. Here the chart gives the forecast for each plan. A choice can suggest a priority without proving the person’s private motive.',
  },
  {
    number: 65, domain: 'family-ethics', title: 'ICU fairness',
    question: 'Highest first. Whose ICU recipient trails the same rival in both need and benefit?',
    fields: ['Need', 'Gain', 'Bed to'],
    values: [orders, orders, ['A', 'B', 'C']],
    score: (need, gain, bed) => [...need].some(rival =>
      need.indexOf(rival) < need.indexOf(bed) && gain.indexOf(rival) < gain.indexOf(bed)),
    explain: (need, gain, bed) => {
      const rival = [...need].find(person => need.indexOf(person) < need.indexOf(bed) && gain.indexOf(person) < gain.indexOf(bed));
      return rival ? `Need ${need}, gain ${gain}: ${rival} outranks bed recipient ${bed} on both.`
        : `Need ${need}, gain ${gain}: no single rival beats recipient ${bed} on both. The leaders on the two rankings can differ.`;
    },
    term: 'An intensive care unit (ICU) may have a scarce bed. This exercise identifies when the same alternative has greater need and greater benefit, without imposing a rule for trade-offs.',
  },
  {
    number: 66, domain: 'family-ethics', partner: 14, title: 'Caregiver briefing',
    question: "P=pain, D=dose, W=wound. Which needed family update would exceed the patient's stated permission?",
    fields: ['Needed', 'Allowed', 'Update'],
    values: [['P', 'DW', 'PW', 'D'], ['D', 'PW', 'DW', 'P'], ['P', 'D', 'W']],
    score: (needed, allowed, update) => needed.includes(update) && !allowed.includes(update),
    explain: (needed, allowed, update) =>
      `The caregiver needs ${needed}. The patient permitted ${allowed}. Check the proposed topic ${update} against both sets: usefulness and permission answer different questions.`,
    term: 'Confidentiality concerns who may receive patient information. These charts distinguish a caregiver’s practical need from the patient’s stated scope of permission.',
  },
  {
    number: 67, domain: 'airway', title: 'Chest drain fit',
    question: 'Tube label=size/flow. Whose available chest drain fits and keeps up with the leak?',
    fields: ['Tube', 'Max size', 'Leak rate'],
    values: [['2/4', '3/7', '4/9', '5/6'], [2, 3, 4, 5], [3, 5, 7, 9]],
    score: (tube, space, leak) => {
      const [size, flow] = tube.split('/').map(Number);
      return size <= space && flow >= leak;
    },
    explain: (tube, space, leak) => {
      const [size, flow] = tube.split('/').map(Number);
      return `Size ${size} must fit the available ${space}. Tested flow ${flow} must at least match the incoming leak of ${leak}. Both constraints apply to the same tube.`;
    },
    term: 'A chest drain can carry away leaking air. These case-specific labels give measured capacity and size separately.',
  },
  {
    number: 68, domain: 'airway', title: 'Turning after trauma',
    question: 'Whose oxygen meets goal only lying faceup?',
    fields: ['Back %', 'Side %', 'Goal %'],
    values: [[89, 92, 95, 98], [88, 91, 94, 97], [90, 93, 96, 98]],
    score: (back, side, goal) => back >= goal && side < goal,
    explain: (back, side, goal) =>
      `Oxygen is ${back}% on the back and ${side}% on the side. Compare each position with the same ${goal}% goal.`,
    term: 'Faceup means lying on the back. The two measurements show how a reading can meet the patient’s goal in one position and miss it in another.',
  },
  {
    number: 69, domain: 'neuro-tox', partner: 30, title: 'Head injury review',
    question: 'Who briefly improved after head injury yet finished less alert than on arrival? Higher=better.',
    fields: ['Arrival', 'Repeat', 'Handoff'],
    values: [[2, 4, 6, 8], [3, 5, 7, 9], [1, 3, 5, 7]],
    score: (arrival, repeat, handoff) => repeat > arrival && handoff < arrival,
    explain: (arrival, repeat, handoff) =>
      `Alertness moved from ${arrival} to ${repeat}, then to ${handoff}. An interim improvement alone leaves the end of the story unresolved.`,
    term: 'A handoff is the transfer of care. A period of better alertness can interrupt an overall deterioration, so the sequence matters.',
  },
  {
    number: 70, domain: 'family-ethics', title: 'Trauma goals',
    question: 'Best first. Whose plan ranks higher for walking than survival?',
    fields: ['Patient: walk', 'Surgeon: live', 'Plan'],
    values: [orders, orders, ['A', 'B', 'C']],
    score: (walking, survival, plan) => walking.indexOf(plan) < survival.indexOf(plan),
    explain: (walking, survival, plan) =>
      `For plan ${plan}, the patient's walking rank is ${walking.indexOf(plan) + 1}; the surgeon's survival rank is ${survival.indexOf(plan) + 1}. One is best in each ranking.`,
    term: 'Two people can agree on outcome forecasts while ranking plans differently. These clinical priorities belong to this particular patient and surgeon.',
  },
  {
    number: 71, domain: 'neuro-tox', partner: 40, title: 'Seizure count audit',
    question: 'I counted seizures. Whose rising count masks falling frequency? First observation: one hour.',
    fields: ['First #', 'Next #', 'Next h'],
    values: [[1, 3, 5, 7], [2, 4, 6, 8], [1, 2, 3, 4]],
    score: (first, next, hours) => next > first && next / hours < first,
    explain: (first, next, hours) =>
      `First: ${first} seizures in one hour. Next: ${next} in ${hours} h, or ${Number((next / hours).toFixed(2))} per hour. Monitoring longer changes the meaning of the raw total.`,
    term: 'Reasoning about the method means asking whether the comparison needs a denominator. The chart concerns seizure frequency; it does not give seizure duration.',
  },
  {
    number: 72, domain: 'neuro-tox', partner: 30, title: 'Dating a bleed',
    question: 'Perfect scans, whole-minute onsets. Whose claim is possible but unproved?',
    fields: ['Last clear', 'First bleed', 'Claim'],
    values: [[1, 3, 5, 7], [3, 4, 6, 8], [2, 4, 6, 8]],
    valid: (clear, bleed) => clear < bleed,
    score: (clear, bleed, claim) => clear < claim && claim <= bleed && bleed - clear > 1,
    explain: (clear, bleed, claim) =>
      `The last clear scan was at ${clear}, the first bleed at ${bleed}. Onsets from ${clear + 1} through ${bleed} are possible. Compare the claim of ${claim} with that whole interval.`,
    term: 'A last negative and a first positive scan bracket onset in this exercise. An explanation can fit the observation without being established by it.',
  },
  {
    number: 73, domain: 'neuro-tox', title: 'Rechecking brain signs',
    question: 'I called ±1 stable. Higher scores are better. Whose total masks worsening speech after head injury?',
    fields: ['Speech change', 'Move change', 'Eyes change'],
    values: [[-3, -1, 1, 3], [-2, 0, 1, 3], [-2, -1, 1, 2]],
    score: (speech, movement, eyes) => speech < 0 && Math.abs(speech + movement + eyes) <= 1,
    explain: (speech, movement, eyes) =>
      `Speech changed by ${speech}; movement and eyes changed by ${movement} and ${eyes}. The total change is ${speech + movement + eyes}. Check the specific loss hidden by the summary.`,
    term: 'The synthetic neurological score adds these three changes. A summary can appear stable while one important function worsens.',
  },
  {
    number: 74, domain: 'autopsy-mm', partner: 72, title: 'Bleed audit',
    question: 'Whose “under half bled” claim fits rechecks but could fail overall?',
    fields: ['Total', 'Checked', 'Bled there'],
    values: [[6, 7, 9, 12], [3, 4, 5, 6], [0, 1, 2, 3]],
    score: (total, checked, bled) => 2 * bled < checked && 2 * (bled + total - checked) >= total,
    explain: (total, checked, bled) =>
      `Rechecks found ${bled}/${checked} bled. Among ${total}, up to ${bled + total - checked} could have bled if every unchecked case did. Compare each fraction with half.`,
    term: 'A conclusion about an entire clinical cohort can be stronger than the evidence from the subgroup that returned for reassessment.',
  },
  {
    number: 76, domain: 'triage', title: 'Shock audit',
    question: 'Pulse>pressure flags shock here. Whose verified diagnosis contradicts it?',
    fields: ['Pulse', 'Pressure', 'Shock?'],
    values: [[82, 94, 106, 118], [84, 96, 108, 120], ['yes', 'no']],
    score: (pulse, pressure, shock) => (pulse > pressure) !== (shock === 'yes'),
    explain: (pulse, pressure, shock) =>
      `Pulse ${pulse}, pressure ${pressure}: the quick rule ${pulse > pressure ? 'flags' : 'clears'} this patient. The independent assessment says shock: ${shock}.`,
    term: 'A clinical heuristic is a shortcut. This exercise audits its errors against an independent diagnosis using pulse and systolic (upper) blood pressure.',
  },
  {
    number: 77, domain: 'hemorrhage', partner: 30, title: 'Revising the blood count',
    question: 'Fluid diluted haemoglobin (blood pigment) below 100, the team says. Whose low sample defeats that account?',
    fields: ['g/L', 'Draw min', 'Drip min'],
    values: [[85, 95, 105, 115], [1, 3, 5, 7], [2, 4, 6, 8]],
    score: (reading, draw, drip) => reading < 100 && draw < drip,
    explain: (reading, draw, drip) =>
      `The ${reading} g/L blood sample was drawn at minute ${draw}. Fluid began at ${drip}. An infusion cannot dilute a sample already drawn.`,
    term: 'Haemoglobin is the oxygen-carrying protein in red cells. A fluid explanation can lose support when the sample timing becomes available.',
  },
  {
    number: 78, domain: 'shock', title: 'Local oxygen failure',
    question: 'Hypoxaemia is low arterial oxygen; hypoxia is starved tissue. Who has hypoxia alone?',
    fields: ['Arterial O₂', 'Normal min', 'Tissue'],
    values: [[60, 75, 85, 96], [67, 73, 80, 88], ['starved', 'adequate']],
    score: (blood, lowerLimit, tissue) => blood >= lowerLimit && tissue === 'starved',
    explain: (blood, lowerLimit, tissue) =>
      `Arterial oxygen pressure is ${blood} mmHg; its lower reference bound is ${lowerLimit} mmHg. Tissue is ${tissue}. These findings describe different sites.`,
    term: 'Hypoxaemia describes abnormally low oxygen pressure in arterial blood. Tissue hypoxia concerns oxygen available to cells. The chart supplies the lower reference bound for each case.',
  },
  {
    number: 79, domain: 'hemorrhage', partner: 40, title: 'Mask and drain',
    question: 'Mask returns 4/10. Which drain recovers less blood proportionally? Rinse also drains.',
    fields: ['Lost mL', 'Drained', 'Rinse'],
    values: [[100, 150, 200, 250], [70, 100, 130, 160], [0, 20, 40, 60]],
    valid: (lost, drained, rinse) => drained - rinse <= lost,
    score: (lost, drained, rinse) => 10 * (drained - rinse) < 4 * lost,
    explain: (lost, drained, rinse) =>
      `The drain contains ${drained - rinse} mL of blood after removing rinse. Compare ${drained - rinse}/${lost} of lost blood with the mask's recovered fraction, 4/10.`,
    term: 'Recovery fraction compares the desired amount recovered with the amount originally present. Rinse in the drain has no counterpart in the returned breath.',
  },
  {
    number: 80, domain: 'neuro-tox', partner: 75, title: 'Occult bleed timeline',
    question: "Scan detects ≥5mL. Whose old negative contradicts today's bleed even at maximum growth throughout?",
    fields: ['Now mL', 'Max mL/h', 'Gap hours'],
    values: [[8, 13, 18, 23], [1, 2, 3, 4], [2, 3, 4, 6]],
    score: (now, rate, gap) => now - rate * gap >= 5,
    explain: (now, rate, gap) =>
      `At most ${rate * gap} mL could have grown since the old scan. Today's ${now} mL requires at least ${Math.max(0, now - rate * gap)} mL then. The detection limit was 5 mL.`,
    term: 'Occult means hidden. Reconstructing the smallest earlier bleed combines the time gap, a growth bound and the scanner’s stated detection limit.',
  },
];

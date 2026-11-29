// Unfamiliar contexts for the same primary reasoning operations as cases 54–80.
const windows = ['1–3', '2–5', '3–6', '5–8'];
const letterPairs = ['AB', 'AC', 'AD', 'BC', 'BD', 'CD'];
const orders = ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA'];
const ratePairs = ['2/4', '3/5', '2/5', '3/6'];

function factor(value) {
  return value === '½' ? 0.5 : value;
}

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
    question: 'Whose three inclusive ECG (heart-trace) & log intervals fix one collapse minute?',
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
    question: 'Each CT (brain scan) errs either way by margin. Whose haematoma (bleed) must have grown?',
    fields: ['First mL', 'Next mL', 'Margin mL'],
    values: [[12, 17, 22, 27], [18, 23, 28, 33], [1, 2, 4, 6]],
    score: (first, next, margin) => next - margin > first + margin,
    explain: (first, next, margin) =>
      `Initially up to ${first + margin} mL was possible. The later scan permits as little as ${next - margin} mL. Growth is certain only if these ranges separate.`,
    term: 'A scan estimate can have a measurement margin. A change is certain only if every compatible first measurement falls below every compatible second one.',
  },
  {
    number: 57, domain: 'hemorrhage', partner: 40, title: 'Dilution conservation',
    question: 'Start Hb (blood pigment)=12. Pure IV dilution keeps Hb×(Start+IV)=12×Start. Whose drop proves occult bleeding?',
    fields: ['Start L', 'IV added L', 'Now Hb'],
    values: [[2, 3, 4], [1, 2, 3], [4, 6, 8, 10]],
    score: (start, iv, now) => now * (start + iv) < 12 * start,
    explain: (start, iv, now) =>
      `Total pigment started at 12×${start}=${12 * start}. After ${iv} L IV fluid (${start + iv} L total), Now Hb ${now} gives ${now * (start + iv)} units — below ${12 * start} proves occult blood loss.`,
    term: 'Conservation of haemoglobin mass means pure fluid dilution lowers concentration proportionally to total volume; falling below that curve proves lost red cells.',
  },
  {
    number: 58, domain: 'shock', partner: 37, title: 'Drug arrival',
    question: 'Old fluid exits first. Whose changed lag fits clearance (washout) alone, versus fixed pause?',
    fields: ['Old mL×', 'Flow ×', 'Lag ×'],
    values: [['½', 1, 2, 3, 4, 6], ['½', 1, 2, 3, 4], ['½', 1, 2, 3, 4]],
    score: (volume, flow, lag) => lag !== 1 && factor(flow) * factor(lag) === factor(volume),
    explain: (volume, flow, lag) => {
      const expected = factor(volume) / factor(flow);
      const matches = [];
      if (lag === 1) matches.push('a fixed pump pause');
      if (factor(flow) * factor(lag) === factor(volume)) matches.push('old fluid clearing the tube');
      return `A fixed pause predicts an unchanged lag (×1). With ${volume} times the old fluid at ${flow} times the flow, clearing it takes ${Number(expected.toFixed(3))} times as long. The observed ×${lag} matches ${matches.join(' and ') || 'neither model'}.`;
    },
    term: 'The entries compare a repeat infusion with the original setup. The tube initially holds old fluid: a larger volume takes longer to clear, while a faster flow clears the same volume sooner. A pump pause of fixed duration makes a different prediction.',
  },
  {
    number: 59, domain: 'hemorrhage', partner: 19, title: 'Two wounds',
    question: 'Two wounds list possible haemorrhage (bleed) rates. Whose measured total permits two splits?',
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
    question: 'QT spans heart activation + repolarisation (recovery); QRS spans activation. Whose recovery exceeds limit?',
    fields: ['QT', 'QRS', 'Limit'],
    values: [[36, 39, 42, 45], [7, 10, 12, 15], [24, 27, 30, 36]],
    score: (total, activation, limit) => total - activation > limit,
    explain: (total, activation, limit) =>
      `Of ${total} time units, activation takes ${activation}. The remaining ${total - activation} is recovery, against this patient's limit of ${limit}.`,
    term: 'On an electrocardiogram, the QT interval includes ventricular electrical activation and recovery. Subtracting the QRS interval isolates the recovery interval.',
  },
  {
    number: 61, domain: 'hemorrhage', partner: 19, title: 'Blood compatibility',
    question: 'Each antibody (immune blocker) rejects listed units. Whose pair excludes all donors, unlike either alone?',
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
    number: 62, domain: 'family-ethics', title: 'Emergency surrogate',
    question: 'Unconscious patient: valid surrogate (decision-maker) must appear on both family & will lists alone. Who qualifies?',
    fields: ['Proxy', 'Living will', 'Next-of-kin'],
    values: [['A', 'B', 'C', 'D'], letterPairs, letterPairs],
    score: (proposed, willList, familyList) => {
      const shared = [...willList].filter(person => familyList.includes(person));
      return shared.length === 1 && shared[0] === proposed;
    },
    explain: (proposed, willList, familyList) => {
      const shared = [...willList].filter(person => familyList.includes(person));
      return `Living will lists ${willList}; next-of-kin lists ${familyList}. Sole overlap: ${shared.join(', ') || 'none'}. Proposed surrogate: ${proposed}.`;
    },
    term: 'When a trauma patient loses capacity, legal surrogate authority requires an unambiguous decision-maker recognised by both advance directive and family consensus.',
  },
  {
    number: 64, domain: 'family-ethics', title: 'Analgesia trade-off',
    question: 'Analgesia (pain relief) trades pain for sedation. Who stayed awake forfeiting the largest pain drop?',
    fields: ['Awake pain', 'Sedated pain', 'Chose'],
    values: [[3, 5, 7, 9], [1, 2, 4, 6], ['awake', 'sedated', 'defer']],
    score: (awake, sedated, chose) => chose === 'awake' ? Math.max(0, awake - sedated) : 0,
    explain: (awake, sedated, chose) =>
      `Predicted pain was ${awake} awake vs ${sedated} sedated (forfeited relief ${awake - sedated}). Choice: ${chose}.`,
    term: 'Analgesia means pain relief. Staying awake despite larger predicted pain relief signals a high personal priority on lucidity.',
  },
  {
    number: 65, domain: 'family-ethics', title: 'ICU transfer',
    question: 'ICU (intensive-care) occupant may lose ≤2 survival points. Which blocked swap gains most overall?',
    fields: ['Kept', 'Moved', 'Other gain'],
    values: [[5, 6, 7, 8, 9], [1, 2, 3, 4, 5, 6], [2, 3, 4, 5, 6, 7, 8, 9]],
    valid: (kept, moved) => moved <= kept,
    score: (kept, moved, otherGain) => {
      const occupantLoss = kept - moved;
      return occupantLoss > 2 ? Math.max(0, otherGain - occupantLoss) : 0;
    },
    explain: (kept, moved, otherGain) => {
      const loss = kept - moved;
      return `The occupant's survival changes from ${kept} points to ${moved}, a loss of ${loss}. The other patient would gain ${otherGain}, so the two patients together gain ${otherGain - loss} points. The stated protection ${loss > 2 ? 'blocks' : 'permits'} this swap.`;
    },
    term: 'A scarce intensive care bed pits protecting its present occupant against increasing total expected survival. This case states how much loss the occupant may be asked to bear. All forecasts use the same survival scale.',
  },
  {
    number: 66, domain: 'family-ethics', partner: 14, title: 'Duty vs confidentiality',
    question: 'S=suicide, T=toxin, H=HIV. Whose urgent disclosure clashes with patient confidentiality (allowed scope)?',
    fields: ['Urgent risk', 'Permitted', 'Disclosed'],
    values: [['S', 'TH', 'SH', 'T'], ['T', 'SH', 'TH', 'S'], ['S', 'T', 'H']],
    score: (needed, allowed, update) => needed.includes(update) && !allowed.includes(update),
    explain: (needed, allowed, update) =>
      `Urgent clinical risks: ${needed}. Patient permitted disclosing ${allowed}. Disclosing ${update} creates a real ethical conflict only when it is both urgently needed and unpermitted.`,
    term: 'Medical confidentiality protects patient privacy, creating an ethical conflict whenever urgent safety risks (suicide, toxin exposure, or infection) fall outside permitted disclosure.',
  },
  {
    number: 67, domain: 'airway', title: 'Chest drain fit',
    question: 'Tube=size/flow. Whose chest drain fits and clears the pneumothorax (air leak)?',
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
    number: 68, domain: 'airway', title: 'Prone lung recruitment',
    question: 'Prone (face-down) turning recruits lung bases. Whose oxygen crosses into target only prone with largest gain?',
    fields: ['Supine %', 'Prone %', 'Goal %'],
    values: [[82, 86, 90, 94], [86, 90, 94, 98], [88, 92, 95, 98]],
    score: (supine, prone, goal) => supine < goal && prone >= goal ? prone - supine : 0,
    explain: (supine, prone, goal) =>
      `Supine O₂ is ${supine}% vs prone ${prone}% against target ${goal}%. Qualifying recruitment crosses from below target to at/above target with gain ${prone - supine} pts.`,
    term: 'Prone positioning (lying face-down) improves ventilation-perfusion matching in injured lungs compared with supine (face-up).',
  },
  {
    number: 69, domain: 'neuro-tox', partner: 30, title: 'Airflow stops 3min apart',
    question: 'Who fits obstruction (blockage) alone then sedation (calming) alone? Block starts; sedation persists.',
    fields: ['First', 'Opened', 'Sedated'],
    values: [[1, 2, 3, 4, 5, 6], [2, 3, 4, 5, 6, 7, 8, 9], [2, 3, 4, 5, 6, 7, 8, 9]],
    score: (first, opened, sedated) =>
      first < opened && first < sedated && first + 3 >= opened && first + 3 >= sedated,
    explain: (first, opened, sedated) =>
      `Airflow stopped at minutes ${first} and ${first + 3}. Blockage ended at ${opened}, and sedation took effect at ${sedated}. To support this sequence, only blockage may be present at the first pause and only sedation at the second. Timing indicates compatibility, not proof of cause.`,
    term: 'A pause in breathing can have more than one explanation. Opening the airway ends this obstruction. The timing of observed sedation, rather than the time a drug was ordered, determines whether that effect was present.',
  },
  {
    number: 70, domain: 'family-ethics', title: 'Craniectomy priorities',
    question: 'Best first. Whose craniectomy (skull-flap) plan ranks higher for independence than raw survival?',
    fields: ['Patient: indep', 'Neuro: live', 'Plan'],
    values: [orders, orders, ['A', 'B', 'C']],
    score: (indep, survival, plan) => indep.indexOf(plan) < survival.indexOf(plan),
    explain: (indep, survival, plan) =>
      `For craniectomy plan ${plan}, functional independence rank is #${indep.indexOf(plan) + 1} versus raw survival rank #${survival.indexOf(plan) + 1}.`,
    term: 'Decompressive craniectomy removes part of the skull to relieve swelling, often pitting raw survival against functional independence.',
  },
  {
    number: 71, domain: 'neuro-tox', partner: 40, title: 'Status epilepticus',
    question: 'Status epilepticus (seizure storms): prior C=4 bursts, M=16min. Whose chosen brain-risk metric alone improved?',
    fields: ['Bursts #', 'Min/burst', 'Metric'],
    values: [[3, 5, 6, 9], [1, 2, 3, 6, 7, 9], ['C', 'M']],
    score: (count, each, goal) => goal === 'C' ? count < 4 && count * each > 16 : count > 4 && count * each < 16,
    explain: (count, each, goal) =>
      `Target metric is ${goal === 'C' ? 'fewer seizure bursts (prior 4)' : 'fewer total seizing minutes (prior 16)'}. Recorded: ${count} bursts totalling ${count * each} min.`,
    term: 'Status epilepticus is prolonged or clustered seizing that risks permanent brain injury. Burst count and cumulative seizing minutes can move in opposite directions.',
  },
  {
    number: 72, domain: 'neuro-tox', partner: 30, title: 'Dating a bleed',
    question: 'Perfect CT (scans), whole-minute onsets. Whose bleed-time claim is possible but unproved?',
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
    question: '±1 called stable; higher=better. Whose neuro-score (brain total) masks worsening speech?',
    fields: ['Speech change', 'Move change', 'Eyes change'],
    values: [[-3, -1, 1, 3], [-2, 0, 1, 3], [-2, -1, 1, 2]],
    score: (speech, movement, eyes) => speech < 0 && Math.abs(speech + movement + eyes) <= 1,
    explain: (speech, movement, eyes) =>
      `Speech changed by ${speech}; movement and eyes changed by ${movement} and ${eyes}. The total change is ${speech + movement + eyes}. Check the specific loss hidden by the summary.`,
    term: 'The synthetic neurological score adds these three changes. A summary can appear stable while one important function worsens.',
  },
  {
    number: 74, domain: 'autopsy-mm', partner: 72, title: 'Bleed audit',
    question: 'Whose “under half bled” cohort (group) claim fits rechecks yet could fail overall?',
    fields: ['Total', 'Checked', 'Bled there'],
    values: [[6, 7, 9, 12], [3, 4, 5, 6], [0, 1, 2, 3]],
    score: (total, checked, bled) => 2 * bled < checked && 2 * (bled + total - checked) >= total,
    explain: (total, checked, bled) =>
      `Rechecks found ${bled}/${checked} bled. Among ${total}, up to ${bled + total - checked} could have bled if every unchecked case did. Compare each fraction with half.`,
    term: 'A conclusion about an entire clinical cohort can be stronger than the evidence from the subgroup that returned for reassessment.',
  },
  {
    number: 76, domain: 'triage', title: 'Shock index audit',
    question: 'Shock index (pulse > systolic BP) flags bleeding. Whose verified shock status contradicts it?',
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
    question: 'Hypoxaemia (low blood O₂<80) vs tissue hypoxia (unmet need). Whose isolated tissue deficit is largest?',
    fields: ['Arterial O₂', 'Delivered', 'Needed'],
    values: [[60, 75, 80, 85, 96], [3, 5, 7, 9], [4, 6, 8, 10]],
    score: (arterial, delivered, needed) => arterial >= 80 ? Math.max(0, needed - delivered) : 0,
    explain: (arterial, delivered, needed) =>
      `Arterial oxygen is ${arterial} mmHg against this case's 80 mmHg lower bound. The tissue needs ${needed} oxygen units but receives ${delivered}, leaving ${Math.max(0, needed - delivered)} unmet. The deficit is isolated only when arterial oxygen is adequate.`,
    term: 'Hypoxaemia is low arterial oxygen pressure. Tissue hypoxia can occur with normal arterial oxygen if too little oxygen reaches the cells. Here tissue delivery and need use identical units over the same interval.',
  },
  {
    number: 79, domain: 'hemorrhage', partner: 40, title: 'Mask and drain',
    question: 'Mask returns 4/10→?/20mL (fraction or deficit fixed). Which haemothorax (chest drain) follows suit?',
    fields: ['Mask ?', 'Lost', 'Back'],
    values: [[8, 14], [5, 10, 15, 20, 25], [2, 4, 6, 8, 9, 12, 14]],
    valid: (second, lost, back) => back <= lost,
    score: (second, lost, back) => second === 8 ? back * 10 === lost * 4 : lost - back === 6,
    explain: (second, lost, back) => {
      const relation = second === 8 ? '4/10 and 8/20 both return 40%; the missing amount changes'
        : '4/10 and 14/20 each leave 6 missing; the fraction changes';
      return `For the mask, ${relation}. The drain returns ${back}/${lost} mL, leaving ${lost - back} mL missing. Transfer the relationship the mask actually preserved.`;
    },
    term: 'A bench test sends first 10 and then 20 mL of gas through a mask and measures how much returns. A chest drain can match its recovered fraction or its absolute deficit. Compare the rule that fits both mask observations.',
  },
  {
    number: 80, domain: 'shock', partner: 75, title: 'Multi-organ collapse',
    question: 'Holistic triage counts organ hypoxia (O₂<92) and shock (MAP<65) jointly. Whose charted failure tier matches?',
    fields: ['O₂ %', 'MAP', 'Tier'],
    values: [[86, 90, 95, 98], [56, 62, 70, 78], ['0-fail', '1-fail', '2-fail']],
    score: (o2, map, tier) => {
      const fails = (o2 < 92 ? 1 : 0) + (map < 65 ? 1 : 0);
      return tier === `${fails}-fail`;
    },
    explain: (o2, map, tier) => {
      const fails = (o2 < 92 ? 1 : 0) + (map < 65 ? 1 : 0);
      return `O₂ ${o2}% (${o2 < 92 ? 'hypoxic' : 'ok'}) and MAP ${map} (${map < 65 ? 'shock' : 'ok'}) give ${fails}-fail jointly; chart lists ${tier}.`;
    },
    term: 'Holistic multi-organ triage integrates respiratory (O₂<92%) and circulatory (MAP<65 mmHg) failure counts together rather than isolating one vital sign.',
  },
];

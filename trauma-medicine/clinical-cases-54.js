// A rule decides which chart supports the claim. The debrief explains the
// clinical term and the rival interpretation using only the displayed evidence.
const bleedSites = ['LS', 'SK', 'KL', 'LB', 'SB', 'KB'];
const organNames = { L: 'liver', S: 'spleen', K: 'kidney', B: 'bowel' };
const languages = ['EN', 'AR', 'FR'];
const trend = ['growing', 'stable', 'smaller'];
const wristTags = ['A', 'B', 'C'];
const tubeIds = [7, 8, 9];
const drawLog = wristTags.flatMap(wrist => tubeIds.map(tube => `${wrist}→${tube}`));

function remainingSites(first, second, excluded) {
  return [...first].filter(site => second.includes(site) && site !== excluded);
}

function hiddenLoss(drip, urine, fall) {
  return Math.max(0, drip + fall - urine);
}

// Keep one witness for each possible location of a unique middle peak.
// Key 0 holds a compatible course with neither middle minute uniquely highest.
function hiddenBleedCourses(first, last, total) {
  const courses = new Map();
  const remaining = total - first - last;
  for (let second = Math.max(0, first - 10); second <= first + 10; second++) {
    const third = remaining - second;
    if (third < 0 || Math.abs(third - second) > 10 || Math.abs(last - third) > 10) continue;
    const outsidePeak = Math.max(first, last);
    const peak = second > Math.max(third, outsidePeak) ? 2
      : third > Math.max(second, outsidePeak) ? 3 : 0;
    if (!courses.has(peak)) courses.set(peak, [first, second, third, last]);
  }
  return courses;
}

function oppositeTrends(first, repeat) {
  return first !== repeat && first !== 'stable' && repeat !== 'stable';
}

function peakLoss(rate, repair, transfusion) {
  const beforeTransfusion = rate * Math.min(repair, transfusion);
  const atRepair = Math.max(0, rate * repair - (transfusion <= repair ? 100 : 0));
  return Math.max(beforeTransfusion, atRepair);
}

export const cases54 = [
  {
    number: 54, domain: 'hemorrhage', title: 'Hidden bleed',
    term: 'An imaging study can leave several organs as possible sources of internal bleeding. Another finding can exclude one.',
    question: 'L=liver, S=spleen, K=kidney, B=bowel. Whose scans leave exactly one unexcluded source?',
    fields: ['Scan A', 'Scan B', 'Excluded'],
    values: [bleedSites, bleedSites, ['L', 'S', 'K', 'B']],
    score: (first, second, excluded) => remainingSites(first, second, excluded).length === 1,
    explain: (first, second, excluded) => {
      const left = remainingSites(first, second, excluded).map(site => organNames[site]);
      return `Both scans must allow a site and the exclusion removes the ${organNames[excluded]}. Remaining: ${left.join(' and ') || 'no listed site'}.`;
    },
  },
  {
    number: 55, partner: 41, domain: 'hemorrhage', title: 'Hidden surgical loss',
    term: 'Lavage is rinsing. Both rinse and blood can enter surgical suction. Swabs can hold blood that suction missed.',
    question: 'Suction mixes blood and rinse; swabs hold blood. Whose sources reach 200mL only together?',
    fields: ['Suction mL', 'Rinse mL', 'Swabs mL'],
    values: [[245, 275, 335], [55, 95, 145], [40, 90, 220]],
    score: (suction, rinse, swabs) => {
      const drawnBlood = suction - rinse;
      return drawnBlood < 200 && swabs < 200 && drawnBlood + swabs >= 200;
    },
    explain: (suction, rinse, swabs) =>
      `Suction contains ${suction - rinse} mL of blood after the rinse is removed. Swabs hold ${swabs} mL. Together that is ${suction - rinse + swabs} mL.`,
  },
  {
    number: 56, partner: 24, domain: 'airway', title: 'Two oxygen readings',
    term: 'A pulse oximeter estimates blood oxygen saturation at the finger. Here a simultaneous blood sample supplies the reference.',
    question: 'Low oxygen or sensor bias? Whose two positive gaps (finger→blood→goal) differ least in points?',
    fields: ['Finger %', 'Blood %', 'Goal %'],
    values: [[85, 87, 90, 92, 94, 96], [88, 89, 91, 93, 95, 96], [90, 92, 94, 96, 98]],
    score: (finger, blood, goal) => {
      const underreading = blood - finger;
      const trueDeficit = goal - blood;
      return underreading > 0 && trueDeficit > 0 ? 1 / (1 + Math.abs(underreading - trueDeficit)) : 0;
    },
    explain: (finger, blood, goal) =>
      `From finger ${finger}% to blood ${blood}% is a change of ${blood - finger} percentage points. From blood to the ${goal}% goal is ${goal - blood} points. Both must be positive. Their difference in size is ${Math.abs((blood - finger) - (goal - blood))} points.`,
  },
  {
    number: 57, domain: 'shock', title: 'Burn fluid loss',
    term: 'Body water changes by the fluid that comes in minus the fluid that goes out. An observed fall can reveal unmeasured loss.',
    question: 'Drip adds water; urine removes it. Whose observed fall requires the largest extra loss?',
    fields: ['Drip mL', 'Urine mL', 'Fall mL'],
    values: [[20, 40, 60], [60, 80, 99], [20, 50, 80]],
    score: hiddenLoss,
    explain: (drip, urine, fall) =>
      `Recorded loss minus input predicts a fall of ${urine - drip} mL. The observed fall was ${fall} mL, requiring ${hiddenLoss(drip, urine, fall)} mL of extra loss.`,
  },
  {
    number: 58, partner: 4, domain: 'triage', title: 'Fever after transfusion',
    term: 'A reference bath has a known temperature. A probe error that carries across settings can mimic a change in the patient.',
    question: 'Fever exceeds 38°C. First probe errs equally in a 37°C bath. Whose spare confirms false fever?',
    fields: ['First °C', 'Spare °C', 'Bath °C'],
    values: [[38, 39, 40], [37, 38, 39], [37, 38, 39]],
    score: (first, spare, bath) => first > 38 && spare <= 38 && first - (bath - 37) === spare,
    explain: (first, spare, bath) =>
      `The bath reveals a ${bath - 37}°C offset. Correcting ${first}°C gives ${first - (bath - 37)}°C, against the spare's ${spare}°C and the 38°C cutoff.`,
  },
  {
    number: 59, partner: 19, domain: 'hemorrhage', title: '4min bleed',
    term: 'Four one-minute blood losses were measured during surgery. Only the first, last and total survived, but a separate recording bounds the change between adjacent minutes. Different possible histories can explain the same surviving chart.',
    question: 'Whole-mL losses change ≤10/min. Whose sole peak could occupy either middle minute?',
    fields: ['First mL', 'Last mL', 'Total mL'],
    values: [[20, 24, 28, 32, 36], [20, 23, 26, 29, 32, 35, 38], [80, 88, 96, 104, 112, 120, 128, 136, 144]],
    valid: (first, last, total) => hiddenBleedCourses(first, last, total).size > 0,
    score: (first, last, total) => {
      const courses = hiddenBleedCourses(first, last, total);
      return courses.has(2) && courses.has(3);
    },
    explain: (first, last, total) => {
      const courses = hiddenBleedCourses(first, last, total);
      if (!courses.size) return 'No four-minute course fits the observed endpoints, total and change limit.';
      const locations = [2, 3].filter(minute => courses.has(minute));
      const witnesses = locations.length ? locations.map(minute => courses.get(minute)) : [courses.get(0)];
      return `Each candidate must total ${total} mL from ${first} to ${last}, changing by at most 10 between neighbours. Compatible examples: ${witnesses.map(course => course.join('→')).join(' and ')}. Possible unique middle peaks: ${locations.join(' or ') || 'neither'}.`;
    },
  },
  {
    number: 60, domain: 'airway', title: 'Ventilator pressure',
    term: 'In this passive ventilator breath, stopping flow removes the resistive pressure. Pressure above baseline during the pause reflects stretch of the respiratory system.',
    question: 'Flow adds to stretch above baseline. A pause removes flow. Whose peak has more stretch than flow?',
    fields: ['Peak', 'Pause', 'Baseline'],
    values: [[26, 30, 34, 38], [16, 19, 22, 25], [3, 6, 9, 12]],
    score: (peak, pause, baseline) => pause - baseline > peak - pause,
    explain: (peak, pause, baseline) =>
      `The pause retains ${pause - baseline} units of stretch above baseline. Stopping flow removed ${peak - pause} units. Compare these two parts of the same peak.`,
  },
  {
    number: 61, partner: 35, domain: 'shock', title: 'Infusion overload',
    term: 'An infusion line carries fluid into a vein. Its capacity is shared by every pump feeding it.',
    question: 'Two pumps share an IV (drip) line. Whose overload disappears if either pump stops?',
    fields: ['Pump A', 'Pump B', 'Line limit'],
    values: [[30, 55, 80], [25, 50, 75], [45, 65, 85]],
    score: (a, b, limit) => a + b > limit && a <= limit && b <= limit,
    explain: (a, b, limit) =>
      `Both pumps deliver ${a + b} against a limit of ${limit}. Stopping A leaves ${b}; stopping B leaves ${a}.`,
  },
  {
    number: 62, partner: 15, domain: 'family-ethics', title: 'Emergency consent',
    term: 'An interpreter connects two speakers who lack a common language. A shared language on only one side leaves the conversation incomplete.',
    question: 'Whose interpreter makes the consent talk possible? Each speaker knows only the languages shown.',
    fields: ['Surgeon', 'Interpreter', 'Patient'],
    values: [languages, ['EN/AR', 'AR/FR', 'FR/EN'], languages],
    score: (surgeon, interpreter, patient) =>
      surgeon !== patient && interpreter.includes(surgeon) && interpreter.includes(patient),
    explain: (surgeon, interpreter, patient) =>
      `The surgeon speaks ${surgeon}, the patient ${patient}. The interpreter speaks ${interpreter}. A needed bridge must connect both ends.`,
  },
  {
    number: 63, partner: 70, domain: 'family-ethics', title: 'Brain bleed update',
    term: 'A repeat scan can change the reported trend. A family member can reason correctly from older information and still expect the opposite outcome.',
    question: 'Parents knew the first report. Whose parents now expect opposite bleed trends after the repeat update?',
    fields: ['First', 'Repeat', 'Updated'],
    values: [trend, trend, ['mother', 'father', 'both', 'none']],
    score: (first, repeat, updated) => (updated === 'mother' || updated === 'father') && oppositeTrends(first, repeat),
    explain: (first, repeat, updated) => {
      const beliefs = updated === 'mother' || updated === 'father' ? `${first} and ${repeat}` : updated === 'both' ? `both ${repeat}` : `both ${first}`;
      return `First report: ${first}. Repeat: ${repeat}. After updating ${updated}, the parents' expectations are ${beliefs}. Stable is neither growing nor shrinking.`;
    },
  },
  {
    number: 64, domain: 'family-ethics', title: 'Consent trials',
    term: 'The patient separately rates the same proposed operation at baseline, with better survival odds alone, and with a family request alone. This comparison can support asking about the influence of family without assuming the patient is coerced.',
    question: 'Family urges surgery. Whose willingness rises most only with family?',
    fields: ['Baseline', 'Better odds', 'Family alone'],
    values: [[1, 3, 5, 7], [2, 4, 6, 8], [1, 3, 5, 7, 9]],
    score: (baseline, odds, family) => odds <= baseline ? Math.max(0, family - baseline) : 0,
    explain: (baseline, odds, family) =>
      `Willingness started at ${baseline}. Better odds alone gave ${odds}, a change of ${odds - baseline}; the family's request alone gave ${family}, a change of ${family - baseline}. The proposed motivation is singled out only when just the family request raises willingness.`,
  },
  {
    number: 65, partner: 35, domain: 'family-ethics', title: 'Scarce blood',
    term: 'When both patients benefit, prioritising the worse-off can conflict with prioritising the largest survival gain. These case forecasts are survivors per ten.',
    question: 'Blood raises rival survival 5/10→8/10. Whose best alternative fares worse, with smaller positive gain?',
    fields: ['Support', 'Surgery', 'Transfused'],
    values: [[2, 4, 6], [1, 3, 5], [3, 5, 7]],
    score: (support, surgery, blood) => {
      const best = Math.max(support, surgery);
      return best < 5 && blood > best && blood - best < 3;
    },
    explain: (support, surgery, blood) => {
      const best = Math.max(support, surgery);
      return `Best blood-free survival is ${best}/10 against the rival's 5/10. Blood gains ${blood - best} survivors per ten against the rival's three. Compare need and benefit separately.`;
    },
  },
  {
    number: 66, partner: 14, domain: 'family-ethics', title: 'ICU refusal',
    term: 'Each patient has stated a minimum extension of life that would make a day of intensive care acceptable. An option can extend survival and still conflict with that patient’s stated threshold for its burden.',
    question: 'Patients require extra life-days per ICU day. Whose refusal forgoes most survival?',
    fields: ['Min/day', 'ICU days', 'Gain'],
    values: [[1, 2, 3, 4], [1, 2, 3, 4, 5], [2, 4, 6, 8, 10, 12]],
    score: (minimum, days, gain) => gain < minimum * days ? gain : 0,
    explain: (minimum, days, gain) =>
      `The patient requires ${minimum} extra life-days for each of ${days} ICU days: at least ${minimum * days} extra days in total. The forecast gain is ${gain}. ${gain < minimum * days ? 'Honouring the refusal forgoes that gain.' : 'This offer meets the stated minimum.'}`,
  },
  {
    number: 67, partner: 35, domain: 'triage', title: 'Clamped artery',
    term: 'A clamp blocks blood flow through an artery. The time left is the case-specific forecast for getting flow back before tissue injury.',
    question: 'Who can restore blood flow within tissue tolerance only by overlapping transfer and setup? Minutes.',
    fields: ['Transfer', 'Setup', 'Time left'],
    values: [[4, 7, 10], [3, 6, 9], [8, 12, 16]],
    score: (move, setup, left) => Math.max(move, setup) <= left && move + setup > left,
    explain: (move, setup, left) =>
      `Starting together takes ${Math.max(move, setup)} min; waiting for transfer before setup takes ${move + setup} min. The deadline is ${left} min.`,
  },
  {
    number: 68, partner: 40, domain: 'shock', title: 'Burn urine output',
    term: 'The target describes one hour. A cumulative urine volume over several hours can resemble adequate output while the rate is low.',
    question: 'Whose urine meets goal only ignoring hours?',
    fields: ['Urine mL', 'Hours', 'Goal mL/h'],
    values: [[30, 60, 90], [1, 2, 3], [30, 45, 60]],
    score: (volume, hours, goal) => volume >= goal && volume / hours < goal,
    explain: (volume, hours, goal) =>
      `The total of ${volume} mL covers ${hours} h. That is ${volume / hours} mL/h, against a one-hour goal of ${goal} mL.`,
  },
  {
    number: 69, partner: 8, domain: 'neuro-tox', title: 'Timing new weakness',
    term: 'Sedation reduces alertness. Charting can occur later than a symptom first appeared, so chart order alone can misstate the sequence.',
    question: 'Whose weakness was charted after sedation (calming medicine) but began earlier? Delay runs onset-to-chart.',
    fields: ['Charted', 'Delay', 'Sedated'],
    values: [[5, 7, 9], [1, 3, 5], [2, 5, 7]],
    score: (chart, delay, sedated) => chart > sedated && chart - delay < sedated,
    explain: (chart, delay, sedated) =>
      `The chart at minute ${chart} describes onset at ${chart - delay}; sedation began at ${sedated}. Place the onset and the note separately.`,
  },
  {
    number: 70, partner: 25, domain: 'family-ethics', title: 'Postsurgical pain',
    term: 'Patient and nurse can observe the same current pain score yet see different trends because they began comparing it at different times.',
    question: 'Whose pain improved for the patient yet worsened since nursing handoff? Higher means worse.',
    fields: ['Patient start', 'Handoff', 'Now'],
    values: [[2, 4, 6, 8], [1, 3, 5, 7], [2, 4, 6, 7]],
    score: (patientStart, handoff, now) => now < patientStart && now > handoff,
    explain: (patientStart, handoff, now) =>
      `The patient's comparison is ${patientStart} to ${now}. The nurse's comparison is ${handoff} to the same ${now}.`,
  },
  {
    number: 71, domain: 'hemorrhage', title: 'Audit a bleed call',
    term: 'Confirmation bias can make a predicted result feel decisive even when a rival explanation also predicted it.',
    question: 'I blamed rising pain on bleeding. Whose rise also fits movement alone, given its predicted maximum?',
    fields: ['Before', 'Now', 'Move max'],
    values: [[2, 4, 6], [3, 5, 7], [1, 2, 3]],
    score: (before, now, movement) => now > before && now - before <= movement,
    explain: (before, now, movement) =>
      `Pain changed by ${now - before}. Movement alone could raise it by up to ${movement}. A rise within that range cannot distinguish bleeding from movement.`,
  },
  {
    number: 72, partner: 8, domain: 'hemorrhage', title: 'Transfusion sample audit',
    term: 'Crossmatching tests a blood sample against donor blood. A trace to a different wrist proves misattribution; a missing link alone leaves the source uncertain.',
    question: 'Draw shows wrist→tube. Whose blood test provably used another patient’s sample?',
    fields: ['Wrist', 'Draw', 'Lab tube'],
    values: [wristTags, drawLog, tubeIds],
    score: (wrist, draw, tube) => draw.endsWith(`→${tube}`) && !draw.startsWith(`${wrist}→`),
    explain: (wrist, draw, tube) => {
      const [source, drawnTube] = draw.split('→');
      if (drawnTube !== String(tube)) return `The draw records tube ${drawnTube}, the lab used ${tube}. This record leaves the tested tube's source open.`;
      return `Tested tube ${tube} traces to wrist ${source}; this patient's wrist is ${wrist}.`;
    },
  },
  {
    number: 73, domain: 'airway', title: 'Airway reread',
    term: 'An image scale changes apparent size. Reviewing an earlier impression of airway narrowing means comparing widths at the same magnification.',
    question: 'Next image multiplies width by Zoom. Whose apparent narrowing hid the most widening?',
    fields: ['First', 'Next', 'Zoom'],
    values: [[4, 6, 8, 10], [3, 5, 7, 9], [0.25, 0.5, 0.75, 1]],
    score: (first, next, scale) => next < first ? Math.max(0, next / scale - first) : 0,
    explain: (first, next, scale) =>
      `Apparent width went from ${first} to ${next}. At the original scale, the repeat is ${next} ÷ ${scale} = ${Number((next / scale).toFixed(2))}. A reversal requires apparent narrowing and genuine widening.`,
  },
  {
    number: 74, partner: 9, domain: 'neuro-tox', title: 'Trauma scan audit',
    term: 'An assertion of persistence needs evidence at different times. Two separate interpretations can still come from one image.',
    question: 'Whose claim of a persistent injury counts one image twice?',
    fields: ['Then', 'Later', 'Image IDs'],
    values: [['bleed', 'tear', 'clear'], ['bleed', 'tear', 'clear'], ['4/4', '4/7', '7/4', '7/7']],
    score: (then, later, ids) => then !== 'clear' && then === later && ids[0] === ids[2],
    explain: (then, later, ids) =>
      `Reports: ${then}, then ${later}. Image IDs ${ids} identify ${ids[0] === ids[2] ? 'one acquisition' : 'two acquisitions'}.`,
  },
  {
    number: 75, domain: 'airway', title: 'Apnea onset: 0s',
    term: 'Apnea is a pause in breathing. A dip that begins after breathing resumes cannot test a claim restricted to dips that began during the pause.',
    question: '“Oxygen dips starting in apnea (paused breathing) end by first breath.” Whose trace refutes this?',
    fields: ['Start s', 'Lasts s', 'First breath'],
    values: [[1, 4, 7], [2, 4, 6], [3, 6, 9]],
    score: (start, duration, breath) => start < breath && start + duration > breath,
    explain: (start, duration, breath) =>
      `The dip ran from second ${start} to ${start + duration}. Breathing resumed at ${breath}. A counterexample must begin before that breath and continue past it.`,
  },
  {
    number: 76, domain: 'triage', title: 'Bleed shock',
    term: 'Capillary refill is the time for colour to return after the nail bed is pressed. Cold can slow refill, which limits what a delay alone can show.',
    question: 'Cold confounds refill (nail recolouring). Whose delay still counts?',
    fields: ['Hand', 'Refill(s)', 'Limit(s)'],
    values: [['warm', 'cold'], [2, 3, 4], [2, 3, 4]],
    score: (hand, seconds, limit) => hand === 'warm' && seconds > limit,
    explain: (hand, seconds, limit) =>
      `The hand was ${hand}. Refill took ${seconds} s against a limit of ${limit} s. Apply the timing screen only when cold does not explain the delay.`,
  },
  {
    number: 77, domain: 'hemorrhage', title: 'Revising a bleed alert',
    term: 'An upper limit can rule out a site as the sole cause. A revised limit can invalidate an earlier explanation while leaving a competing explanation possible.',
    question: 'Whose revised chest limit rules out chest alone but leaves thigh alone possible?',
    fields: ['Lost mL', 'Chest max', 'Thigh max'],
    values: [[30, 50, 70, 90], ['90→30', '70→20', '50→40', '80→60', '40→20'], [30, 50, 70, 90]],
    score: (lost, chest, thigh) => {
      const [old, revised] = chest.split('→').map(Number);
      return old >= lost && revised < lost && thigh >= lost;
    },
    explain: (lost, chest, thigh) => {
      const [old, revised] = chest.split('→').map(Number);
      return `For ${lost} mL lost, the chest limit changed from ${old} to ${revised} mL; the thigh limit stayed at ${thigh} mL. Check that the old chest explanation was possible, that it now fails, and that the thigh can still account for everything.`;
    },
  },
  {
    number: 78, partner: 3, domain: 'autopsy-mm', title: 'Drug near miss',
    term: 'The prepared dose and the delivered dose are distinct. A prepared overdose intercepted before it reaches the patient differs from either an actual overdose or an underdose.',
    question: 'Infused=made−discarded. Whose surplus yielded the exact order?',
    fields: ['Ordered', 'Made', 'Discarded'],
    values: [[3, 5, 7, 9], [5, 7, 9, 11], [0, 2, 4, 6]],
    valid: (order, made, wasted) => wasted <= made,
    score: (order, made, wasted) => made > order && made - wasted === order,
    explain: (order, made, wasted) =>
      `The order was ${order} mg. Of ${made} mg prepared, ${wasted} mg was discarded and ${made - wasted} mg reached the patient. Check for an excess before preparation was corrected and for the exact prescribed dose afterward.`,
  },
  {
    number: 79, partner: 26, domain: 'shock', title: 'Bladder obstruction',
    term: 'Restricting outflow may raise pressure. The reference lung trace also shows that release reversed only part of the rise.',
    question: 'Lung pressure 2→6→4 as outflow blocks then reopens. Which bladder shares its relative course?',
    fields: ['Open', 'Blocked', 'Reopened'],
    values: [[2, 5, 8], [3, 6, 9], [1, 4, 7]],
    score: (open, blocked, reopened) => blocked > reopened && reopened > open,
    explain: (open, blocked, reopened) =>
      `Lung pressure rose and then fell partway, ending above its starting level. The bladder trace is ${open}→${blocked}→${reopened}. Compare all three positions.`,
  },
  {
    number: 80, partner: 30, domain: 'hemorrhage', title: 'Bleeding before repair',
    term: 'A transfusion replaces blood already lost. The worst shortfall can precede replacement even when the patient finishes with a smaller deficit.',
    question: 'Repair stops bleeding. Transfusion adds 100mL instantly. Whose unreplaced blood loss peaks highest?',
    fields: ['Loss mL/min', 'Repair min', 'Blood min'],
    values: [[12, 18, 24], [5, 8, 11], [3, 7, 10]],
    score: peakLoss,
    explain: (rate, repair, blood) => {
      if (blood >= repair) return `Bleeding stops at minute ${repair} after ${rate * repair} mL are lost. Blood arrives at minute ${blood}; the largest shortfall was already ${rate * repair} mL.`;
      return `Just before transfusion the shortfall is ${rate * blood} mL. At repair it is ${Math.max(0, rate * repair - 100)} mL after replacement. The higher shortfall is ${peakLoss(rate, repair, blood)} mL.`;
    },
  },
];

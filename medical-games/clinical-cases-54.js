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
    question: 'L=liver, S=spleen, K=kidney, B=bowel. Whose triage (scan) shortlists share one unexcluded site?',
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
    question: 'Suction mixes blood and lavage (rinse); swabs hold blood. Whose sources reach 200mL only together?',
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
    question: 'Drip adds water; diuresis (urine) removes it. Whose observed fall requires the largest extra loss?',
    fields: ['Drip mL', 'Urine mL', 'Fall mL'],
    values: [[20, 40, 60], [60, 80, 99], [20, 50, 80]],
    score: hiddenLoss,
    explain: (drip, urine, fall) =>
      `Recorded loss minus input predicts a fall of ${urine - drip} mL. The observed fall was ${fall} mL, requiring ${hiddenLoss(drip, urine, fall)} mL of extra loss.`,
  },
  {
    number: 58, partner: 4, domain: 'triage', title: 'Hyperthermia probe offset',
    term: 'Malignant hyperthermia is a lethal operative fever (>38°C). A drifted skin probe that shifts a normal 37°C reference equally can mimic crisis fever.',
    question: 'Hyperthermia (lethal >38°C): probe shifts a 37°C check equally. Which false crisis matches spare?',
    fields: ['First °C', 'Spare °C', '37°C check'],
    values: [[38, 39, 40], [37, 38, 39], [37, 38, 39]],
    score: (first, spare, check) => first > 38 && spare <= 38 && first - (check - 37) === spare,
    explain: (first, spare, check) =>
      `The 37°C check reveals a ${check - 37}°C probe offset. Correcting ${first}°C gives ${first - (check - 37)}°C, against the spare's ${spare}°C and the 38°C crisis cutoff.`,
  },
  {
    number: 59, partner: 19, domain: 'hemorrhage', title: '4min bleed',
    term: 'Four one-minute blood losses were measured during surgery. Only the first, last and total survived, but a separate recording bounds the change between adjacent minutes. Different possible histories can explain the same surviving chart.',
    question: 'Whole-mL haemorrhage (bleed) changes ≤10/min. Whose sole peak fits either middle minute?',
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
    question: 'Flow adds to elastance (lung stretch) above baseline; pause drops flow. Whose peak has more stretch?',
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
    number: 62, partner: 66, domain: 'family-ethics', title: 'Surrogate directive conflict',
    term: 'A competent patient’s live preference overrides an earlier advance directive (living will). In coma, the advance directive legally binds the surrogate proxy.',
    question: 'Live wish beats directive (will); in coma, directive binds proxy on ICU (intensive)/ward/comfort. Who honours it?',
    fields: ['Directive', 'Patient now', 'Proxy urges'],
    values: [['ICU', 'ward', 'comfort'], ['ICU', 'ward', 'comfort', 'coma'], ['ICU', 'ward', 'comfort']],
    score: (directive, now, proxy) => proxy === (now === 'coma' ? directive : now),
    explain: (directive, now, proxy) => {
      const binding = now === 'coma' ? directive : now;
      return `Patient is ${now}; binding wish is ${binding} (${now === 'coma' ? 'from directive' : 'live choice'}). Proxy urges ${proxy}.`;
    },
  },
  {
    number: 63, partner: 70, domain: 'family-ethics', title: 'Brain bleed update',
    term: 'A repeat scan can change the reported trend. A family member can reason correctly from older information and still expect the opposite outcome.',
    question: 'Parents knew the first scan. Whose parents expect opposite haematoma (bleed) trends after repeat?',
    fields: ['First', 'Repeat', 'Updated'],
    values: [trend, trend, ['mother', 'father', 'both', 'none']],
    score: (first, repeat, updated) => (updated === 'mother' || updated === 'father') && oppositeTrends(first, repeat),
    explain: (first, repeat, updated) => {
      const beliefs = updated === 'mother' || updated === 'father' ? `${first} and ${repeat}` : updated === 'both' ? `both ${repeat}` : `both ${first}`;
      return `First report: ${first}. Repeat: ${repeat}. After updating ${updated}, the parents' expectations are ${beliefs}. Stable is neither growing nor shrinking.`;
    },
  },
  {
    number: 64, domain: 'family-ethics', title: 'Amputation consent bias',
    term: 'During emergency limb-salvage versus amputation, comparing baseline willingness, better survival odds alone, and family pressure alone isolates undue family influence.',
    question: 'Emergency amputation consent (agreement): whose willingness rises most only under family pressure?',
    fields: ['Baseline', 'Better odds', 'Family push'],
    values: [[1, 3, 5, 7], [2, 4, 6, 8], [1, 3, 5, 7, 9]],
    score: (baseline, odds, family) => odds <= baseline ? Math.max(0, family - baseline) : 0,
    explain: (baseline, odds, family) =>
      `Amputation willingness started at ${baseline}. Better survival odds alone gave ${odds} (${odds - baseline}); family pressure alone gave ${family} (${family - baseline}). Undue family influence stands out only when family push alone lifts willingness.`,
  },
  {
    number: 65, partner: 35, domain: 'family-ethics', title: 'Scarce blood',
    term: 'When both patients benefit, prioritising the worse-off can conflict with prioritising the largest survival gain. These case forecasts are survivors per ten.',
    question: 'Transfusion (blood) lifts rival 5/10→8/10. Whose best alternative fares worse, with smaller gain?',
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
    question: 'Patients require extra life-days per ICU (intensive-care) day. Whose refusal forgoes most survival?',
    fields: ['Min/day', 'ICU days', 'Gain'],
    values: [[1, 2, 3, 4], [1, 2, 3, 4, 5], [2, 4, 6, 8, 10, 12]],
    score: (minimum, days, gain) => gain < minimum * days ? gain : 0,
    explain: (minimum, days, gain) =>
      `The patient requires ${minimum} extra life-days for each of ${days} ICU days: at least ${minimum * days} extra days in total. The forecast gain is ${gain}. ${gain < minimum * days ? 'Honouring the refusal forgoes that gain.' : 'This offer meets the stated minimum.'}`,
  },
  {
    number: 67, partner: 35, domain: 'triage', title: 'Clamped artery',
    term: 'A clamp blocks blood flow through an artery. The time left is the case-specific forecast for getting flow back before tissue injury.',
    question: 'Who restores perfusion (blood flow) before ischemia (tissue harm) only by overlapping transfer and setup?',
    fields: ['Transfer', 'Setup', 'Time left'],
    values: [[4, 7, 10], [3, 6, 9], [8, 12, 16]],
    score: (move, setup, left) => Math.max(move, setup) <= left && move + setup > left,
    explain: (move, setup, left) =>
      `Starting together takes ${Math.max(move, setup)} min; waiting for transfer before setup takes ${move + setup} min. The deadline is ${left} min.`,
  },
  {
    number: 68, partner: 40, domain: 'shock', title: 'Burn urine output',
    term: 'The target describes one hour. A cumulative urine volume over several hours can resemble adequate output while the rate is low.',
    question: 'Whose diuresis (urine output) meets goal only ignoring hours?',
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
    number: 70, partner: 25, domain: 'airway', title: 'Airway swelling shift',
    term: 'Anaphylactic (severe allergic) airway swelling can look better compared with arrival yet worse compared with recent handoff if rebound oedema begins.',
    question: 'Higher swelling=worse. Whose anaphylactic (allergic) airway improved since arrival yet worsened since handoff most?',
    fields: ['Arrival', 'Handoff', 'Now'],
    values: [[2, 4, 6, 8], [1, 3, 5, 7], [2, 4, 6, 7]],
    score: (arrival, handoff, now) => now < arrival && now > handoff ? Math.min(arrival - now, now - handoff) : 0,
    explain: (arrival, handoff, now) =>
      `Since arrival, airway swelling shifted ${arrival}→${now} (drop ${arrival - now}). Since handoff, it shifted ${handoff}→${now} (rebound +${now - handoff}).`,
  },
  {
    number: 71, domain: 'hemorrhage', title: 'Tachycardia bias audit',
    term: 'Confirmation bias can make a rising pulse seem diagnostic of hidden haemorrhage even when fever alone could raise heart rate by the same amount.',
    question: 'Team blamed tachycardia (fast pulse) on bleed. Whose rise also fits fever alone within its max?',
    fields: ['Prior bpm', 'Now bpm', 'Fever max'],
    values: [[80, 90, 100], [85, 95, 105], [5, 10, 15]],
    score: (before, now, feverMax) => now > before && now - before <= feverMax,
    explain: (before, now, feverMax) =>
      `Pulse rose by ${now - before} bpm. Fever alone could raise heart rate by up to ${feverMax} bpm. A rise within that bound cannot distinguish occult bleeding from fever.`,
  },
  {
    number: 72, partner: 8, domain: 'shock', title: 'Hyperkalaemia vs haemolysis',
    term: 'Hyperkalaemia (high blood potassium, K⁺>5.5) can trigger fatal arrhythmias shown on ECG. A haemolysed (crushed) blood draw can falsely elevate K⁺ with a normal ECG.',
    question: 'Crushed draws fake K⁺ (potassium)>5.5 if ECG (heart) is normal, not peaked-T/wide-QRS (spike). Whose K⁺ is worst?',
    fields: ['K⁺ mmol/L', 'Sample', 'ECG trace'],
    values: [[4.4, 5.2, 6.2, 7.1], ['clean', 'clotted', 'haemolysed'], ['normal', 'peaked-T', 'wide-QRS']],
    score: (k, sample, ecg) => {
      if (k <= 5.5) return 0;
      if (sample !== 'clean' && ecg === 'normal') return 0;
      return Math.round((k - 5.5) * 10) + (ecg === 'wide-QRS' ? 20 : ecg === 'peaked-T' ? 10 : 0) + (sample === 'clean' ? 5 : 0);
    },
    explain: (k, sample, ecg) =>
      `K⁺ is ${k} mmol/L on a ${sample} draw with ${ecg} ECG. ${k <= 5.5 ? 'Not hyperkalaemic.' : sample !== 'clean' && ecg === 'normal' ? 'Likely pseudo-hyperkalaemia from sample artifact.' : 'True hyperkalaemia requiring urgent cardiac protection.'}`,
  },
  {
    number: 73, domain: 'airway', title: 'Airway reread',
    term: 'An image zoom scales apparent size. Comparing a repeat CT airway width against baseline requires dividing by its zoom factor (¼→×4, ½→×2, 1×→×1).',
    question: 'Zoom scales repeat CT (scan) width. Whose apparent stenosis (narrowing) hid the largest true widening?',
    fields: ['First mm', 'Next mm', 'Zoom'],
    values: [[4, 6, 8, 10], [2, 3, 5, 7], ['¼', '½', '1×']],
    score: (first, next, zoom) => {
      const mult = zoom === '¼' ? 4 : zoom === '½' ? 2 : 1;
      return next < first ? Math.max(0, next * mult - first) : 0;
    },
    explain: (first, next, zoom) => {
      const mult = zoom === '¼' ? 4 : zoom === '½' ? 2 : 1;
      return `Apparent width went ${first}→${next} mm at ${zoom} zoom. True repeat width is ${next}×${mult}=${next * mult} mm (true widening ${next * mult - first} mm).`;
    },
  },
  {
    number: 74, partner: 9, domain: 'neuro-tox', title: 'Circular scan audit',
    term: 'Independent confirmation requires a different imaging modality (scan type). Labelling a repeat of the same modality as independent is circular; calling two different modalities a reread mislabels valid proof.',
    question: 'Independent proof needs a different modality (scan type). Whose audit label contradicts the two scans?',
    fields: ['1st scan', '2nd scan', 'Audit'],
    values: [['CT-scan', 'MRI-scan', 'Ultrasound', 'Angiogram'], ['CT-scan', 'MRI-scan', 'Ultrasound', 'Angiogram'], ['independent', 'circular', 'pending']],
    score: (first, second, audit) => {
      if (audit === 'pending') return false;
      return (first === second && audit === 'independent') || (first !== second && audit === 'circular');
    },
    explain: (first, second, audit) =>
      `Scans: ${first} then ${second} (${first === second ? 'same modality, circular' : 'different modalities, independent'}). Audit labelled it ${audit}.`,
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
    number: 76, domain: 'shock', title: 'Masked bleeding shock',
    term: 'Beta-blockers blunt tachycardia (fast pulse), hiding haemorrhagic shock behind a seemingly calm pulse even as systolic blood pressure collapses below 90 mmHg.',
    question: 'Beta-blockers blunt tachycardia (fast pulse). Whose occult (hidden) shock (BP<90) is masked by pulse<90?',
    fields: ['Pulse bpm', 'Systolic BP', 'Meds'],
    values: [[68, 82, 98, 114], [74, 86, 98, 112], ['beta-blocker', 'none', 'stimulant']],
    score: (pulse, bp, meds) => meds === 'beta-blocker' && pulse < 90 && bp < 90 ? (90 - bp) + (90 - pulse) : 0,
    explain: (pulse, bp, meds) =>
      `Pulse ${pulse} bpm, systolic BP ${bp} mmHg, meds: ${meds}. Masked shock requires beta-blockade with hypotension (BP<90) and a blunted pulse (<90).`,
  },
  {
    number: 77, domain: 'hemorrhage', title: 'Revising a bleed alert',
    term: 'An upper limit can rule out a site as the sole cause. A revised limit can invalidate an earlier explanation while leaving a competing explanation possible.',
    question: 'Whose revised haemothorax (chest bleed) limit rules out chest alone yet leaves thigh possible?',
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
    number: 78, partner: 3, domain: 'autopsy-mm', title: 'Adrenaline overdose intercept',
    term: 'During cardiac arrest, drawing excess adrenaline (epinephrine) and discarding the surplus before infusion prevents fatal overdose while delivering the exact ordered dose.',
    question: 'Arrest adrenaline (heart drug): infused=drawn−discarded. Whose intercepted overdose yielded the exact order?',
    fields: ['Ordered mg', 'Drawn mg', 'Discarded'],
    values: [[3, 5, 7, 9], [5, 7, 9, 11], [0, 2, 4, 6]],
    valid: (order, made, wasted) => wasted <= made,
    score: (order, made, wasted) => made > order && made - wasted === order,
    explain: (order, made, wasted) =>
      `The arrest order was ${order} mg. Of ${made} mg drawn, ${wasted} mg was discarded and ${made - wasted} mg reached the patient. Check for an intercepted surplus delivering the exact order.`,
  },
  {
    number: 79, partner: 26, domain: 'shock', title: 'Aortic clamp recoil',
    term: 'Clamping a torn aorta spikes proximal pressure; releasing the clamp only partly reverses the rise when downstream spasm persists.',
    question: 'Lung stenosis (block) shifts pressure 2→6→4 on release. Which aortic (main artery) clamp trace shares that recoil?',
    fields: ['Open', 'Clamped', 'Released'],
    values: [[2, 5, 8], [3, 6, 9], [1, 4, 7]],
    score: (open, clamped, released) => clamped > released && released > open,
    explain: (open, clamped, released) =>
      `Lung pressure rose and fell partway, ending above baseline. The aortic clamp trace is ${open}→${clamped}→${released}. Compare all three states.`,
  },
  {
    number: 80, partner: 30, domain: 'hemorrhage', title: 'Bleeding before repair',
    term: 'A transfusion replaces blood already lost. The worst shortfall can precede replacement even when the patient finishes with a smaller deficit.',
    question: 'Repair halts bleeding; transfusion (blood) adds 100mL instantly. Whose unreplaced loss peaks highest?',
    fields: ['Loss mL/min', 'Repair min', 'Blood min'],
    values: [[12, 18, 24], [5, 8, 11], [3, 7, 10]],
    score: peakLoss,
    explain: (rate, repair, blood) => {
      if (blood >= repair) return `Bleeding stops at minute ${repair} after ${rate * repair} mL are lost. Blood arrives at minute ${blood}; the largest shortfall was already ${rate * repair} mL.`;
      return `Just before transfusion the shortfall is ${rate * blood} mL. At repair it is ${Math.max(0, rate * repair - 100)} mL after replacement. The higher shortfall is ${peakLoss(rate, repair, blood)} mL.`;
    },
  },
];

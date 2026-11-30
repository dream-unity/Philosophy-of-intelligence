// A chart names the observations and supplies the assumptions for its own case.
// Changing a given relationship can reverse the call even with the same readings.
const careLevel = { ward: 0, HDU: 1, ICU: 2 };
const fixed = value => Number(value.toFixed(2));
const percent = proportion => fixed(100 * proportion) + '%';

function memoryLabel(oldRecall, newRecall) {
  if (oldRecall < 2) return newRecall < 2 ? 'both' : 'retro';
  return newRecall < 2 ? 'antero' : 'neither';
}

function ventilatorResponse(sensor, pump, gas) {
  const signs = { '↑': 1, '↓': -1, '0': 0 };
  return signs[sensor] * signs[pump] * signs[gas];
}

// One thawer can complete any mixture of whole standard and alternative bags.
function bestPlasmaMix(bagVolume, bagMinutes, availableMinutes) {
  let best = { standard: 0, other: 0, volume: 0 };
  for (let other = 0; other * bagMinutes <= availableMinutes; other++) {
    const standard = Math.floor((availableMinutes - other * bagMinutes) / 10);
    const volume = other * bagVolume + standard * 100;
    if (volume > best.volume) best = { standard, other, volume };
  }
  return best;
}

function bleedSources(chest, belly, loss) {
  const [chestMin, chestMax] = chest.split('–').map(Number);
  const [bellyMin, bellyMax] = belly.split('–').map(Number);
  const sources = [];
  if (chestMin <= loss && loss <= chestMax) sources.push('chest alone');
  if (bellyMin <= loss && loss <= bellyMax) sources.push('abdomen alone');
  if (chestMin + bellyMin <= loss && loss <= chestMax + bellyMax) sources.push('both');
  return sources;
}

export const cases28 = [
  {
    number: 28, title: 'Shock support tiers', domain: 'triage', partner: 17,
    term: 'HDU means high-dependency unit. ICU means intensive care unit. The grades describe the support available for this transfer.',
    question: 'ICU (intensive) > HDU (step-down) > ward. Higher covers lower. Whose unit meets lung, misses heart?',
    fields: ['Unit', 'Lungs', 'Heart'],
    values: [['ward', 'HDU', 'ICU'], ['ward', 'HDU', 'ICU'], ['ward', 'HDU', 'ICU']],
    score: (unit, lung, heart) => careLevel[lung] <= careLevel[unit] && careLevel[unit] < careLevel[heart],
    explain: (unit, lung, heart) => `The ${unit} bed ${careLevel[lung] <= careLevel[unit] ? 'covers' : 'falls below'} the lung grade (${lung}) and ${careLevel[heart] <= careLevel[unit] ? 'covers' : 'falls below'} the heart grade (${heart}).`,
  },
  {
    number: 29, title: 'Blood around heart', domain: 'shock', partner: 17,
    term: 'A pericardial collection is fluid trapped in the sac around the heart. The scan gives all depths from the same skin surface.',
    question: 'Whose drain lies inside the pericardial (heart-sac) pocket, closest to its deeper wall?',
    fields: ['Tip cm', 'Near wall cm', 'Deep wall cm'],
    values: [[4, 5, 6, 7], [3, 4, 5], [6, 7, 8]],
    score: (tip, near, deep) => near < tip && tip < deep ? 1 / (deep - tip) : 0,
    explain: (tip, near, deep) => near < tip && tip < deep
      ? `The tip at ${tip} cm is inside the ${near}–${deep} cm pocket, ${deep-tip} cm from its deep wall.`
      : `The tip at ${tip} cm is not strictly between the walls at ${near} and ${deep} cm.`,
  },
  {
    number: 30, title: 'Paralysis onset', domain: 'neuro-tox', partner: 72,
    term: 'Paralysis is loss of movement. A normal examination and the first examination showing weakness bound the onset, even when nobody saw it happen.',
    question: 'Recheck found paralysis (lost motion). Whose fall could predate or follow its onset?',
    fields: ['Well h', 'Recheck +h', 'Fall h'],
    values: [[1, 3, 5], [2, 4, 6], [3, 5, 7]],
    score: (well, delay, fall) => well < fall && fall < well + delay,
    explain: (well, delay, fall) => {
      const weak = well + delay;
      if (fall <= well) return `The fall at hour ${fall} was at or before the last normal exam (${well}). Paralysis began later.`;
      if (fall >= weak) return `Paralysis was already present at hour ${weak}. The fall at ${fall} could not have preceded onset.`;
      return `The last normal exam was at ${well}, the abnormal recheck at ${weak}. The fall at ${fall} could lie on either side of onset.`;
    },
  },
  {
    number: 31, title: 'Graft circulation', domain: 'shock', partner: 35,
    term: 'A graft is transplanted tissue. Each of its two feeding arteries connects to the same outlet, which limits total blood flow in this model.',
    question: 'Two arteries feed one capped graft (transplant) outlet. Whose flow stays unchanged if either closes?',
    fields: ['Artery A', 'Artery B', 'Outlet cap'],
    values: [[2, 4, 6, 8], [2, 4, 6, 8], [3, 4, 6, 7]],
    score: (a, b, cap) => a >= cap && b >= cap,
    explain: (a, b, cap) => `Together the arteries deliver ${Math.min(a+b,cap)}. With A closed the flow is ${Math.min(b,cap)}, and with B closed it is ${Math.min(a,cap)} (outlet limit ${cap}).`,
  },
  {
    number: 32, title: 'Spinal cord hemisection', domain: 'neuro-tox', partner: 29,
    term: 'Brain lesions flip both motor and pain to the opposite side; spinal hemisection (half-cut) keeps motor weakness same-side while flipping pain loss to the opposite side.',
    question: 'Brain flips both weak & pain; spinal hemisection (half-cut) keeps weak same-side, flips pain. Whose exam fits?',
    fields: ['Lesion', 'Weak side', 'Pain loss'],
    values: [['L-cord', 'R-cord', 'L-brain', 'R-brain'], ['L', 'R', 'none'], ['L', 'R', 'none']],
    score: (lesion, weak, pain) => {
      const [side, site] = lesion.split('-');
      const opp = side === 'L' ? 'R' : 'L';
      const expWeak = site === 'cord' ? side : opp;
      return weak === expWeak && pain === opp;
    },
    explain: (lesion, weak, pain) => {
      const [side, site] = lesion.split('-');
      const opp = side === 'L' ? 'R' : 'L';
      const expWeak = site === 'cord' ? side : opp;
      return `${lesion} predicts weakness on ${expWeak} and pain loss on ${opp}. Recorded exam: weak ${weak}, pain loss ${pain}.`;
    },
  },
  {
    number: 33, title: 'Occult bleed Bayes', domain: 'hemorrhage', partner: 10,
    term: 'Pre-test odds multiplied by the test’s likelihood ratio (true-positive rate divided by false-positive rate) give updated post-test odds of hidden bleeding.',
    question: 'Post-odds = prior × (hit ÷ false). Whose positive scan gives highest occult (hidden) bleed odds?',
    fields: ['Prior :1', 'Hit /8', 'False /8'],
    values: [[0.25, 0.5, 1, 2], [2, 4, 8], [1, 2, 4]],
    score: (prior, hit, falseRate) => prior * hit / falseRate,
    explain: (prior, hit, falseRate) => `Prior odds ${prior}:1 multiplied by likelihood ratio ${hit}/${falseRate} (${fixed(hit / falseRate)}) gives post-test odds ${fixed(prior * hit / falseRate)}:1.`,
  },
  {
    number: 34, title: 'Bleeding audit', domain: 'autopsy-mm', partner: 40,
    term: 'Spread is the usual variation among comparable operations. The same excess blood loss is more unusual in a group with a narrower spread.',
    question: 'Whose haemorrhage (blood loss) exceeds peer mean most in units of usual spread?',
    fields: ['Loss mL', 'Peer mean mL', 'Spread mL'],
    values: [[400, 500, 600], [200, 300, 400], [50, 100, 200]],
    score: (loss, mean, spread) => (loss - mean) / spread,
    explain: (loss, mean, spread) => `The excess is ${loss - mean} mL over a mean of ${mean} mL. It spans ${fixed((loss - mean) / spread)} typical spreads of ${spread} mL.`,
  },
  {
    number: 35, title: 'Vessel clamping', domain: 'hemorrhage', partner: 5,
    term: 'A vascular clamp compresses a vessel. The matched unclamped site estimates the bleeding rate the treated site would have had over the same interval.',
    question: 'Untreated bleeding tracks the matched unclamped vessel. Whose clamp (vessel seal) averts most loss?',
    fields: ['Unclamped mL/min', 'Clamped mL/min', 'Minutes'],
    values: [[12, 16, 20], [2, 4, 6], [3, 4, 5]],
    score: (control, clamped, time) => (control - clamped) * time,
    explain: (control, clamped, time) => `Over ${time} min the matched site predicts ${control * time} mL without clamping. The clamped site lost ${clamped * time} mL. Estimated loss averted: ${(control - clamped) * time} mL.`,
  },
  {
    number: 36, title: 'Haemorrhage reserve', domain: 'hemorrhage', partner: 30,
    term: 'Blood stock here is measured against the volume lost before a vessel can be clamped. A decilitre (dL) is 100 mL.',
    question: 'Whose reserve covers current haemorrhage (bleed) until clamping, yet fails if rate doubles?',
    fields: ['Loss dL/min', 'Wait min', 'Stock dL'],
    values: [[1, 2, 3], [3, 5, 7], [12, 20, 32]],
    score: (rate, wait, stock) => rate * wait <= stock && stock < 2 * rate * wait,
    explain: (rate, wait, stock) => `At the observed rate ${rate * wait} dL is lost before clamping. At double the rate the loss is ${2 * rate * wait} dL. Stock is ${stock} dL.`,
  },
  {
    number: 37, title: 'Expanding haematoma', domain: 'neuro-tox', partner: 39,
    term: 'A haematoma is a collection of blood. Each chart gives its own review threshold and observed growth rate.',
    question: 'At steady growth, whose haematoma (blood pool) reaches its review size first?',
    fields: ['Size mL', 'Review mL', 'Gain mL/h'],
    values: [[1, 3, 5], [7, 9, 11], [1, 2, 4]],
    score: (now, limit, gain) => -(limit - now) / gain,
    explain: (now, limit, gain) => `${limit - now} mL separates the current ${now} mL from review at ${limit} mL. At ${gain} mL/h the gap closes in ${fixed((limit - now) / gain)} h.`,
  },
  {
    number: 38, title: 'Last O-negative unit', domain: 'hemorrhage', partner: 43,
    term: 'Counterfactual triage targets patients who cross the 50% viability threshold only with treatment, rejecting both already-viable and still-futile cases.',
    question: 'O-neg (universal) blood adds Boost% minus Delay%. Whose prognosis flips <50%→≥50% highest?',
    fields: ['Base %', 'Boost +%', 'Delay −%'],
    values: [[20, 30, 40, 55], [15, 25, 35], [5, 15, 25]],
    score: (base, boost, delay) => {
      const after = base + boost - delay;
      return base < 50 && after >= 50 ? after : 0;
    },
    explain: (base, boost, delay) => {
      const after = base + boost - delay;
      return `Baseline ${base}% changes to ${base}+${boost}−${delay}=${after}%. Only patients starting below 50% and crossing to at least 50% gain a threshold flip.`;
    },
  },
  {
    number: 39, title: 'Chest drain trend', domain: 'hemorrhage', partner: 37,
    term: 'A chest drain can collect blood around a lung. The forecast assumes only that the most recent hourly change repeats once.',
    question: 'If the last change repeats, whose haemothorax (chest bleed) next loss most exceeds prior peak?',
    fields: ['2h ago', '1h ago', 'Now dL/h'],
    values: [[2, 3, 5, 7], [2, 3, 4, 6], [3, 5, 7, 8]],
    score: (first, second, now) => Math.max(0, now + (now - second) - Math.max(first, second, now)),
    explain: (first, second, now) => `The latest change was ${now - second} dL/h. Repeating it predicts ${2 * now - second} dL/h, against the recorded peak of ${Math.max(first, second, now)} dL/h.`,
  },
  {
    number: 40, title: 'Haemoconcentration trap', domain: 'hemorrhage', partner: 57,
    term: 'Haematocrit is the ratio of red cells to total blood volume. Losing more plasma (fluid) proportionally than red cells makes haematocrit rise even during active bleeding.',
    question: 'Start plasma=4L. Whose haematocrit (cell %) rises despite red-cell loss (Start×plasma-loss > 4×cell-loss)?',
    fields: ['Start cell L', 'Cell lost', 'Plasma lost'],
    values: [[2, 3, 4], [0, 1, 2], [0, 1, 2, 3]],
    score: (startRbc, rbcLost, plasmaLost) => rbcLost > 0 && startRbc * plasmaLost > 4 * rbcLost
      ? startRbc * plasmaLost - 4 * rbcLost : 0,
    explain: (startRbc, rbcLost, plasmaLost) => `From ${startRbc} L RBC and 4 L plasma, losing ${rbcLost} L RBC and ${plasmaLost} L plasma leaves ${startRbc - rbcLost}/${4 - plasmaLost} vs ${startRbc}/4. Haematocrit rises while bleeding only if red cells are lost and proportional plasma loss is larger.`,
  },
  {
    number: 41, title: 'Head trauma', domain: 'neuro-tox', partner: 39,
    term: 'Cerebral perfusion pressure is the pressure driving blood through the brain. Here it is mean arterial pressure less pressure inside the skull.',
    question: 'CPP (brain driving pressure) = arterial − ICP (skull). Whose falls most despite arterial rise?',
    fields: ['Rise', 'Skull₁', 'Skull₂'],
    values: [[3, 6, 9], [8, 12, 16], [18, 24, 30]],
    score: (rise, first, last) => Math.max(0, last - first - rise),
    explain: (rise, first, last) => `Skull pressure rose by ${last - first}. Arterial pressure rose by ${rise}. The driving pressure changed by ${rise - (last - first)}.`,
  },
  {
    number: 42, title: 'Ventilator loop', domain: 'airway',
    term: 'A ventilator moves breathing gas. In this fault investigation each arrow is the measured effect of increasing its input, including the sensor and valve response.',
    question: 'For rising input, ↑ means rise, ↓ fall, 0 unchanged. Whose ventilator reinforces rising CO₂ (carbon dioxide)?',
    fields: ['CO₂→sensor', 'Sensor→valve', 'Valve→CO₂'],
    values: [['↑', '↓', '0'], ['↑', '↓', '0'], ['↑', '↓', '0']],
    score: (sensor, pump, gas) => ventilatorResponse(sensor, pump, gas) > 0,
    explain: (sensor, pump, gas) => {
      const result = ventilatorResponse(sensor, pump, gas);
      const outcome = result > 0 ? 'a further rise' : result < 0 ? 'a corrective fall' : 'no returning change';
      return `Follow CO₂ → sensor → valve → CO₂. Links ${sensor}, ${pump}, ${gas} turn an initial rise into ${outcome}.`;
    },
  },
  {
    number: 43, title: 'Bleed control', domain: 'hemorrhage', partner: 36,
    term: 'Temporary haemostasis is a temporary stop to bleeding. The chart gives the estimated duration of the seal and two possible times to definitive repair.',
    question: 'Whose haemostasis (bleed seal) lasts to direct repair yet expires if scanning adds delay?',
    fields: ['Seal holds min', 'Repair in min', 'Scan adds min'],
    values: [[8, 12, 16], [5, 10, 15], [2, 6, 9]],
    score: (hold, repair, delay) => hold >= repair && hold < repair + delay,
    explain: (hold, repair, delay) => `The seal covers ${hold} min. Direct repair is at ${repair} min. The scan moves repair to ${repair+delay} min.`,
  },
  {
    number: 44, title: 'Two arterial bleeds', domain: 'hemorrhage', partner: 43,
    term: 'Coiling seals a bleeding vessel through a catheter. Each suite can take only one case in this scenario. The other team books before this team.',
    question: 'Rivals book quicker suite (ties open). Our coiling (sealing) takes 2× open. Whose free route wins first?',
    fields: ['Rival open', 'Rival coil', 'Ours'],
    values: [[4, 6, 8], [4, 6, 8], [3, 5, 7]],
    score: (open, coil, ours) => -(open <= coil ? 2*ours : ours),
    explain: (open, coil, ours) => open <= coil
      ? `They take open surgery (${open} vs ${coil} min). Our remaining coil route takes 2×${ours}=${2*ours} min.`
      : `They take coiling (${coil}<${open} min). Open surgery remains and controls our bleed in ${ours} min.`,
  },
  {
    number: 45, title: 'Massive bleed floor', domain: 'autopsy-mm', partner: 72,
    term: 'Ultrasound fluid in chest, belly, and pelvis can include non-blood ascites (fluid) in at most one compartment. Treating the largest compartment as non-blood gives the guaranteed minimum haemorrhage.',
    question: 'Blood spans chest, belly, pelvis; ≤1 scan is fluid (ascites). Whose guaranteed haemorrhage is highest?',
    fields: ['Chest dL', 'Belly dL', 'Pelvis dL'],
    values: [[1, 3, 5], [2, 3, 6], [1, 4, 5]],
    score: (a, b, c) => a+b+c-Math.max(a,b,c),
    explain: (a, b, c) => `If the largest compartment (${Math.max(a,b,c)} dL) were non-blood fluid, the other two still prove ${a+b+c-Math.max(a,b,c)} dL of haemorrhage.`,
  },
  {
    number: 46, title: 'Permissive hypotension', domain: 'hemorrhage', partner: 40,
    term: 'Permissive hypotension keeps trauma MAP (mean arterial pressure) between 65 and 85 mmHg—high enough to perfuse organs without blowing off fragile blood clots.',
    question: 'Permissive hypotension (clot-safe BP): target 65–85. Whose net MAP (mean BP: Start+Bolus−Bleed) lands closest to 75?',
    fields: ['Start MAP', 'Bolus +', 'Bleed −'],
    values: [[45, 55, 65, 75], [10, 20, 30, 40], [5, 15, 25]],
    score: (start, bolus, bleed) => {
      const net = start + bolus - bleed;
      return net >= 65 && net <= 85 ? 20 - Math.abs(net - 75) : 0;
    },
    explain: (start, bolus, bleed) => {
      const net = start + bolus - bleed;
      return `Net MAP is ${start} + ${bolus} − ${bleed} = ${net} mmHg (${net >= 65 && net <= 85 ? `${Math.abs(net - 75)} mmHg from 75` : 'outside safe 65–85 mmHg window'}).`;
    },
  },
  {
    number: 47, title: 'Blocked airway tube', domain: 'airway', partner: 29,
    term: 'This device model has a working suction zone behind the tip. A signed change in tip depth moves the entire zone. The desired move brings suction to a plug it previously missed.',
    question: 'Suction spans 1–3cm behind tip. Which move clears mucus plug (airway clot)? + advances.',
    fields: ['Plug cm', 'Tip cm', 'Move cm'],
    values: [[8, 10, 12], [8, 9, 10, 11, 12, 13, 14], ['-4', '-2', '+2', '+4']],
    score: (plug, tip, move) => {
      const before = tip - plug;
      const after = before + Number(move);
      return (before < 1 || before > 3) && after >= 1 && after <= 3;
    },
    explain: (plug, tip, move) => {
      const next = tip + Number(move);
      return `The plug is at ${plug} cm. Suction spans ${tip-3}–${tip-1} cm before the move and ${next-3}–${next-1} cm afterward. Check whether the move gains contact.`;
    },
  },
  {
    number: 48, title: 'Cooling feedback reversal', domain: 'neuro-tox', partner: 42,
    term: 'Active surface cooling for neurogenic fever can trigger vigorous shivering that produces more heat than cooling removes, reversing temperature direction.',
    question: 'Cooling neuro-fever (brain heat) triggers shiver rebound. Whose Core Δ matches sign of Shiver − Cooling?',
    fields: ['Cooling', 'Shiver', 'Core Δ'],
    values: [[0, 1, 2], [0, 1, 2], ['cool', 'flat', 'warm']],
    score: (cool, shiver, delta) => {
      const exp = shiver > cool ? 'warm' : shiver < cool ? 'cool' : 'flat';
      return delta === exp;
    },
    explain: (cool, shiver, delta) => {
      const exp = shiver > cool ? 'warm' : shiver < cool ? 'cool' : 'flat';
      return `Shiver rebound (${shiver}) versus cooling (${cool}) predicts ${exp} core trend; chart reads ${delta}.`;
    },
  },
  {
    number: 49, title: 'Clot prevention', domain: 'hemorrhage', partner: 50,
    term: 'The figures give changes in event risk. In this case a bleed and a clot can cause different amounts of harm to a patient.',
    question: 'Anticoagulant (clot-blocker) per 100 patients: each bleed costs listed clots. Who gains most?',
    fields: ['Clots averted', 'Bleeds added', 'Cost'],
    values: [[10, 20, 40], [2, 4, 6], [2, 4, 6]],
    score: (saved, added, weight) => Math.max(0, saved-added*weight),
    explain: (saved, added, weight) => `Per 100 people, ${saved} clots are averted. The ${added} added bleeds cost ${added*weight} clot-equivalents, giving a net benefit of ${saved-added*weight}.`,
  },
  {
    number: 50, title: 'Limb salvage', domain: 'family-ethics', partner: 33,
    term: 'Limb salvage attempts to preserve an injured limb. Comparing Win×Gain against Lose×Loss tests expected utility directly without dividing awkward fractions.',
    question: 'Salvage (saving limb) beats amputation when Win×Gain > Lose×Loss. Whose positive margin is largest?',
    fields: ['Win:Lose', 'Gain', 'Loss'],
    values: [['1:3', '1:2', '1:1', '2:1', '3:1'], [1, 2, 3, 4], [1, 2, 3, 4]],
    score: (odds, gain, loss) => {
      const [w, l] = odds.split(':').map(Number);
      return Math.max(0, w * gain - l * loss);
    },
    explain: (odds, gain, loss) => {
      const [w, l] = odds.split(':').map(Number);
      return `At ${odds} odds, expected salvage advantage is ${w}×${gain} − ${l}×${loss} = ${w * gain - l * loss}.`;
    },
  },
  {
    number: 51, title: 'Shock alarm', domain: 'shock', partner: 30,
    term: 'Capillary refill time measures how long skin colour takes to return. The question supplies this alarm’s own decision rule.',
    question: 'Capillary refill (colour return): pulse up→flag slower refill; else flag both ≥4s. Who qualifies?',
    fields: ['First s', 'Repeat s', 'Pulse'],
    values: [[2, 4, 5], [3, 4, 5], ['up', 'flat', 'down']],
    score: (first, repeat, pulse) => pulse === 'up' ? repeat > first : first >= 4 && repeat >= 4,
    explain: (first, repeat, pulse) => pulse === 'up'
      ? `Pulse rose, so compare the readings: ${first} then ${repeat} s. Refill ${repeat > first ? 'slowed' : 'did not slow'}.`
      : `Pulse was ${pulse}. This branch needs two readings of at least 4 s. They were ${first} and ${repeat} s.`,
  },
  {
    number: 52, title: 'Infusion stop review', domain: 'autopsy-mm', partner: 30,
    term: 'An infusion pump delivers a drip. Its alarm may lag behind the physical stoppage. The time at which the alarm appeared is not necessarily the time flow stopped.',
    question: 'Which infusion (IV drip) stopped before collapse although its alarm lagged after?',
    fields: ['Alarm min', 'Lag min', 'Collapse min'],
    values: [[5, 7, 9], [1, 3, 5], [2, 4, 6]],
    score: (alarm, lag, collapse) => alarm-lag < collapse && collapse < alarm,
    explain: (alarm, lag, collapse) => `Flow stopped at minute ${alarm-lag}, collapse was at ${collapse}, and the alarm appeared at ${alarm}.`,
  },
  {
    number: 53, title: 'Occult blood loss', domain: 'hemorrhage', partner: 19,
    term: 'Occult bleeding is hidden blood loss. The chest, abdomen or both might be responsible. Consider each source pattern that can generate the measured loss.',
    question: 'Each site adds 0 or its range. Which occult (hidden) loss fits most site combinations?',
    fields: ['Chest dL', 'Belly dL', 'Loss dL'],
    values: [['1–4', '3–6', '5–8'], ['1–4', '2–6', '5–8'], [3, 5, 7]],
    score: (chest, belly, loss) => bleedSources(chest, belly, loss).length,
    explain: (chest, belly, loss) => {
      const possibilities = bleedSources(chest, belly, loss);
      return `${loss} dL fits ${possibilities.length} source patterns: ${possibilities.join(', ') || 'neither listed site alone or together'}.`;
    },
  },
];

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
    number: 29, title: 'Axial CT mirror bleed', domain: 'neuro-tox', partner: 17,
    term: 'An axial CT brain scan flips left and right across the 12–6 midline, so clock position c maps to mirror position 12 − c (e.g., 3 o’clock mirrors to 9 o’clock).',
    question: 'Axial CT (brain scan) mirrors 12–6 clock (c→12−c). Whose bleed matches mirrored clock at deepest cm?',
    fields: ['Scan clock', 'True clock', 'Depth cm'],
    values: [[2, 3, 4, 8, 9, 10], [2, 3, 4, 8, 9, 10], [2, 4, 6, 8]],
    score: (scan, surgical, depth) => scan + surgical === 12 ? depth : 0,
    explain: (scan, surgical, depth) => `Mirroring scan clock ${scan} across the 12–6 midline maps to ${12 - scan} o’clock. Surgery logged ${surgical} o’clock at ${depth} cm depth.`,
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
    number: 31, title: '180° scope bleed map', domain: 'hemorrhage', partner: 29,
    term: 'Rotating an endoscope clockwise by 90° adds 3 clock hours and 180° adds 6 clock hours (wrapping around 12) to locate the true bleeding artery.',
    question: 'Rotate endoscope (tube camera) clockwise: 90° (+3h), 180° (+6h). Whose true arterial bleed matches?',
    fields: ['Scope h', 'Turn', 'True h'],
    values: [[12, 3, 6, 9], ['0°', '90°', '180°'], [12, 3, 6, 9]],
    score: (scope, turn, trueH) => {
      const shift = parseInt(turn, 10) / 30;
      const mapped = (scope + shift) % 12 || 12;
      return mapped === trueH;
    },
    explain: (scope, turn, trueH) => {
      const shift = parseInt(turn, 10) / 30;
      const mapped = (scope + shift) % 12 || 12;
      return `Scope at ${scope} o’clock turned ${turn} (+${shift}h) maps to ${mapped} o’clock (logged ${trueH} o’clock).`;
    },
  },
  {
    number: 32, title: 'Spinal cord hemisection', domain: 'neuro-tox', partner: 29,
    term: 'Brain lesions flip both motor and pain to the opposite side; spinal hemisection (half-cut) keeps motor weakness same-side while flipping pain loss to the opposite side.',
    question: 'Brain flips weak & pain (L↔R); spinal cord hemisection (half-cut) keeps weak same-side, flips pain. Who fits?',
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
    number: 36, title: 'Poiseuille lumen spasm', domain: 'hemorrhage', partner: 40,
    term: 'Poiseuille’s law scales vascular blood flow with vessel radius to the fourth power (BP × Rad⁴), so slight narrowing collapses perfusion despite high BP.',
    question: 'Poiseuille (vessel-flow law) = BP × Rad⁴. Whose flow drops furthest below safe Floor?',
    fields: ['BP mmHg', 'Rad mm', 'Floor'],
    values: [[60, 80, 100, 120], [1, 2, 3], [500, 1200, 2000]],
    score: (bp, rad, floor) => Math.max(0, floor - bp * (rad ** 4)),
    explain: (bp, rad, floor) => `Poiseuille flow is ${bp}×${rad}⁴ = ${bp * (rad ** 4)} against safe floor ${floor} (deficit ${Math.max(0, floor - bp * (rad ** 4))}).`,
  },
  {
    number: 37, title: 'Laplace aortic wall tension', domain: 'hemorrhage', partner: 40,
    term: 'Laplace’s law multiplies blood pressure by arterial radius (BP × Rad), so a wide aortic aneurysm faces higher rupture tension even at modest pressure.',
    question: 'Laplace (wall-rupture law) tension = BP × Rad. Whose aortic (artery) bulge exceeds burst Limit most?',
    fields: ['BP mmHg', 'Rad cm', 'Limit'],
    values: [[80, 110, 140, 160], [3, 4, 5, 6], [420, 500, 600, 700]],
    score: (bp, rad, limit) => Math.max(0, bp * rad - limit),
    explain: (bp, rad, limit) => `Wall tension is ${bp}×${rad} = ${bp * rad} against burst limit ${limit} (excess ${Math.max(0, bp * rad - limit)}).`,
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
    number: 41, title: 'Inverse-square radiation triage', domain: 'triage', partner: 40,
    term: 'Radiation flux obeys the inverse-square law (Power ÷ Dist²), so doubling distance quarters tissue exposure even beside a stronger source.',
    question: 'Radiation (inverse-square) flux = Power ÷ Dist². Whose exposure exceeds safe Shield cap most?',
    fields: ['Power', 'Dist m', 'Shield'],
    values: [[36, 72, 108, 144], [1, 2, 3], [10, 20, 30, 40]],
    score: (power, dist, cap) => Math.max(0, power / (dist * dist) - cap),
    explain: (power, dist, cap) => `Inverse-square flux is ${power}÷${dist}² = ${power / (dist * dist)} against shield cap ${cap} (excess ${Math.max(0, power / (dist * dist) - cap)}).`,
  },
  {
    number: 42, title: 'Ventilator loop', domain: 'airway', partner: 42,
    term: 'A ventilator moves breathing gas. In this fault investigation each arrow is the measured effect of increasing its input, including the sensor and valve response.',
    question: 'Rising input: ↑ rises, ↓ falls, 0 flat. Whose ventilator (breath pump) reinforces rising CO₂ (waste gas)?',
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
    number: 43, title: 'Retrograde aortic zone map', domain: 'hemorrhage', partner: 29,
    term: 'Retrograde aortic dissection peels backward toward the heart (Zone 1), putting flaps within 1–2 upstream zones of the entry tear at acute rupture risk.',
    question: 'Retrograde aortic (artery) tear tracks 1–2 zones upstream (< Entry) toward Zone 1. Which flap has highest BP?',
    fields: ['Entry Z', 'Flap Z', 'BP mmHg'],
    values: [[3, 4, 5, 6], [1, 2, 3, 4, 5], [140, 155, 170, 185]],
    score: (entry, flap, bp) => flap < entry && flap >= entry - 2 ? bp : 0,
    explain: (entry, flap, bp) => `Entry tear at Zone ${entry} threatens upstream Zones ${entry - 2}–${entry - 1}. Flap at Zone ${flap} ${flap < entry && flap >= entry - 2 ? 'lies inside that upstream danger zone' : 'lies outside it'} with BP ${bp} mmHg.`,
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
    question: 'Blood spans chest, belly, pelvis; ≤1 scan is fluid (ascites). Whose guaranteed haemorrhage (bleed) is highest?',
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
    question: 'Suction catheter (airway tube) draws 1–3cm upstream of tip. Which move clears mucus plug? + advances.',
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
    number: 49, title: 'Kinetic impact trauma', domain: 'neuro-tox', partner: 40,
    term: 'Kinetic impact energy scales with velocity squared (Mass × Vel²), so high-speed trauma delivers far greater internal injury risk than heavier low-speed impact.',
    question: 'Kinetic trauma (impact energy) = Mass × Vel². Whose crash energy exceeds rib Limit most?',
    fields: ['Mass kg', 'Vel m/s', 'Limit'],
    values: [[20, 30, 40, 50], [2, 3, 4], [180, 260, 360, 480]],
    score: (mass, vel, limit) => Math.max(0, mass * vel * vel - limit),
    explain: (mass, vel, limit) => `Kinetic energy is ${mass}×${vel}² = ${mass * vel * vel} against rib limit ${limit} (excess ${Math.max(0, mass * vel * vel - limit)}).`,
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

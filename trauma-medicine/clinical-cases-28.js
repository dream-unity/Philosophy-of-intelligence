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
    question: 'ICU>HDU>ward. Higher covers lower. Whose unit meets lung but misses heart needs?',
    fields: ['Unit', 'Lungs', 'Heart'],
    values: [['ward', 'HDU', 'ICU'], ['ward', 'HDU', 'ICU'], ['ward', 'HDU', 'ICU']],
    score: (unit, lung, heart) => careLevel[lung] <= careLevel[unit] && careLevel[unit] < careLevel[heart],
    explain: (unit, lung, heart) => `The ${unit} bed ${careLevel[lung] <= careLevel[unit] ? 'covers' : 'falls below'} the lung grade (${lung}) and ${careLevel[heart] <= careLevel[unit] ? 'covers' : 'falls below'} the heart grade (${heart}).`,
  },
  {
    number: 29, title: 'Blood around heart', domain: 'shock', partner: 17,
    term: 'A pericardial collection is fluid trapped in the sac around the heart. The scan gives all depths from the same skin surface.',
    question: 'Whose drain tip lies strictly inside the blood pocket, closest to its deeper wall?',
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
    question: 'Recheck found paralysis. Whose fall could predate or follow its onset?',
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
    question: 'Two arteries feed one capped graft outlet. Whose flow stays unchanged if either artery closes?',
    fields: ['Artery A', 'Artery B', 'Outlet cap'],
    values: [[2, 4, 6, 8], [2, 4, 6, 8], [3, 4, 6, 7]],
    score: (a, b, cap) => a >= cap && b >= cap,
    explain: (a, b, cap) => `Together the arteries deliver ${Math.min(a+b,cap)}. With A closed the flow is ${Math.min(b,cap)}, and with B closed it is ${Math.min(a,cap)} (outlet limit ${cap}).`,
  },
  {
    number: 32, title: 'Trauma amnesia', domain: 'neuro-tox',
    term: 'Retrograde amnesia affects memories formed before an injury. Anterograde amnesia impairs new learning. The two deficits can occur together.',
    question: 'Retrograde affects old recall, anterograde new. Here <2/2 indicates impairment. Whose amnesia label fits?',
    fields: ['Label', 'Old /2', 'New /2'],
    values: [['retro', 'antero', 'both'], [0, 1, 2], [0, 1, 2]],
    score: (label, oldRecall, newRecall) => label === memoryLabel(oldRecall, newRecall),
    explain: (label, oldRecall, newRecall) => `Old recall ${oldRecall}/2, new learning ${newRecall}/2. The pattern fits ${memoryLabel(oldRecall,newRecall)}, compared with the recorded label “${label}”.`,
  },
  {
    number: 33, title: 'Occult bleed scans', domain: 'hemorrhage', partner: 40,
    term: 'An occult bleed is hidden blood loss. A positive scan can be a true detection or a false alarm. Missed bleeds do not appear among the positives.',
    question: 'Among positive scans, whose hidden bleed is most likely? Compare these matched groups.',
    fields: ['Bleeds/100', 'Missed', 'False alerts'],
    values: [[10, 20, 40], [2, 5, 8], [3, 6, 9]],
    score: (bleeds, missed, falseAlerts) => (bleeds-missed) / (bleeds-missed+falseAlerts),
    explain: (bleeds, missed, falseAlerts) => {
      const found = bleeds - missed;
      return `${found} of ${bleeds} bleeds were found. Including ${falseAlerts} false alerts gives ${found+falseAlerts} positives, of which ${percent(found/(found+falseAlerts))} are real.`;
    },
  },
  {
    number: 34, title: 'Bleeding audit', domain: 'autopsy-mm', partner: 40,
    term: 'Spread is the usual variation among comparable operations. The same excess blood loss is more unusual in a group with a narrower spread.',
    question: 'Whose bleeding exceeds the surgical mean most in units of usual spread?',
    fields: ['Loss mL', 'Peer mean mL', 'Spread mL'],
    values: [[400, 500, 600], [200, 300, 400], [50, 75, 100]],
    score: (loss, mean, spread) => (loss - mean) / spread,
    explain: (loss, mean, spread) => `The excess is ${loss-mean} mL over a mean of ${mean} mL. It spans ${fixed((loss-mean)/spread)} typical spreads of ${spread} mL.`,
  },
  {
    number: 35, title: 'Vessel clamping', domain: 'hemorrhage', partner: 5,
    term: 'A vascular clamp compresses a vessel. The matched unclamped site estimates the bleeding rate the treated site would have had over the same interval.',
    question: 'Estimate untreated bleeding from a matched unclamped site. Whose clamp averted most blood loss?',
    fields: ['Unclamped mL/min', 'Clamped mL/min', 'Minutes'],
    values: [[12, 16, 20], [2, 4, 6], [3, 4, 5]],
    score: (control, clamped, time) => (control - clamped) * time,
    explain: (control, clamped, time) => `Over ${time} min the matched site predicts ${control*time} mL without clamping. The clamped site lost ${clamped*time} mL. Estimated loss averted: ${(control-clamped)*time} mL.`,
  },
  {
    number: 36, title: 'Haemorrhage reserve', domain: 'hemorrhage', partner: 30,
    term: 'Blood stock here is measured against the volume lost before a vessel can be clamped. A decilitre (dL) is 100 mL.',
    question: 'Whose blood stock covers losses until clamping now, but fails if bleeding doubles?',
    fields: ['Loss dL/min', 'Wait min', 'Stock dL'],
    values: [[1, 2, 3], [3, 5, 7], [12, 20, 32]],
    score: (rate, wait, stock) => rate*wait <= stock && stock < 2*rate*wait,
    explain: (rate, wait, stock) => `At the observed rate ${rate*wait} dL is lost before clamping. At double the rate the loss is ${2*rate*wait} dL. Stock is ${stock} dL.`,
  },
  {
    number: 37, title: 'Expanding haematoma', domain: 'neuro-tox', partner: 39,
    term: 'A haematoma is a collection of blood. Each chart gives its own review threshold and observed growth rate.',
    question: 'At steady growth, whose haematoma (blood pool) reaches its review size first?',
    fields: ['Size mL', 'Review mL', 'Gain mL/h'],
    values: [[1, 3, 5], [6, 7, 9], [1, 2, 3]],
    score: (now, limit, gain) => -(limit-now) / gain,
    explain: (now, limit, gain) => `${limit-now} mL separates the current ${now} mL from review at ${limit} mL. At ${gain} mL/h the gap closes in ${fixed((limit-now)/gain)} h.`,
  },
  {
    number: 38, title: 'Rebleed forecast', domain: 'hemorrhage', partner: 33,
    term: 'Rebleeding means bleeding starts again. Each day’s risk applies only to patients who have not yet rebled. The expected number can include a fraction of a patient.',
    question: 'Daily risks apply while bleed-free. Which group expects most first rebleeds?',
    fields: ['Patients', 'Day₁/10', 'Day₂/10'],
    values: [[4, 6, 8, 9], [1, 3, 5, 7], [1, 3, 5, 7]],
    score: (stable, first, second) => stable * (100 - (10 - first) * (10 - second)) / 100,
    explain: (stable, first, second) => {
      const dayOne = stable * first / 10;
      const dayTwo = (stable - dayOne) * second / 10;
      return `Day one predicts ${fixed(dayOne)} first rebleeds from ${stable} stable patients. Only the remaining ${fixed(stable-dayOne)} face the second risk, adding ${fixed(dayTwo)}. Expected total: ${fixed(dayOne+dayTwo)}.`;
    },
  },
  {
    number: 39, title: 'Chest drain trend', domain: 'hemorrhage', partner: 37,
    term: 'A chest drain can collect blood around a lung. The forecast assumes only that the most recent hourly change repeats once.',
    question: 'If the last change repeats, whose next loss most exceeds its previous peak?',
    fields: ['2h ago', '1h ago', 'Now dL/h'],
    values: [[2, 3, 5, 7], [2, 3, 4, 6], [3, 5, 7, 8]],
    score: (first, second, now) => Math.max(0, now + (now-second) - Math.max(first, second, now)),
    explain: (first, second, now) => `The latest change was ${now-second} dL/h. Repeating it predicts ${2*now-second} dL/h, against the recorded peak of ${Math.max(first,second,now)} dL/h.`,
  },
  {
    number: 40, title: 'Blood dilution', domain: 'hemorrhage',
    term: 'Saline is salt solution without red cells. For this dilution model the starting blood is uniform and the chart lists all losses and additions.',
    question: 'Saline adds no cells. Whose surviving blood is diluted most after replacement?',
    fields: ['Blood before L', 'Blood lost L', 'Saline added L'],
    values: [[4, 5, 6], [1, 2, 3], [1, 2, 3]],
    score: (before, lost, saline) => saline / (before-lost+saline),
    explain: (before, lost, saline) => `${before-lost} L of original blood remains. Of the final ${before-lost+saline} L, saline accounts for ${percent(saline/(before-lost+saline))}.`,
  },
  {
    number: 41, title: 'Head trauma', domain: 'neuro-tox', partner: 39,
    term: 'Cerebral perfusion pressure is the pressure driving blood through the brain. Here it is mean arterial pressure less pressure inside the skull.',
    question: 'Brain perfusion pressure is mean arterial minus skull pressure. Whose falls most despite arterial rise?',
    fields: ['Rise', 'Skull₁', 'Skull₂'],
    values: [[3, 6, 9], [8, 12, 16], [18, 24, 30]],
    score: (rise, first, last) => Math.max(0, last-first-rise),
    explain: (rise, first, last) => `Skull pressure rose by ${last-first}. Arterial pressure rose by ${rise}. The driving pressure changed by ${rise-(last-first)}.`,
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
    question: 'Whose seal lasts to direct repair but expires before repair if scanning adds delay?',
    fields: ['Seal holds min', 'Repair in min', 'Scan adds min'],
    values: [[8, 12, 16], [5, 10, 15], [2, 6, 9]],
    score: (hold, repair, delay) => hold >= repair && hold < repair + delay,
    explain: (hold, repair, delay) => `The seal covers ${hold} min. Direct repair is at ${repair} min. The scan moves repair to ${repair+delay} min.`,
  },
  {
    number: 44, title: 'Two arterial bleeds', domain: 'hemorrhage', partner: 43,
    term: 'Coiling seals a bleeding vessel through a catheter. Each suite can take only one case in this scenario. The other team books before this team.',
    question: 'Other team books quicker suite (ties open). Our coiling (sealing) takes double open surgery. Whose free route stops bleeding first?',
    fields: ['Other open min', 'Other coil min', 'Our open min'],
    values: [[4, 6, 8], [4, 6, 8], [3, 5, 7]],
    score: (open, coil, ours) => -(open <= coil ? 2*ours : ours),
    explain: (open, coil, ours) => open <= coil
      ? `They take open surgery (${open} vs ${coil} min). Our remaining coil route takes 2×${ours}=${2*ours} min.`
      : `They take coiling (${coil}<${open} min). Open surgery remains and controls our bleed in ${ours} min.`,
  },
  {
    number: 45, title: 'Bleeding audit', domain: 'autopsy-mm', partner: 72,
    term: 'A suction pot can contain rinse fluid as well as blood. The audit allows one pot to contain no blood and treats the other two as separate blood collections.',
    question: 'Each pot holds blood or rinse. At most one is rinse. Whose minimum blood loss is greatest?',
    fields: ['A dL', 'B dL', 'C dL'],
    values: [[1, 3, 5], [2, 3, 6], [1, 4, 5]],
    score: (a, b, c) => a+b+c-Math.max(a,b,c),
    explain: (a, b, c) => `If the largest pot (${Math.max(a,b,c)} dL) were rinse, the other pots still establish ${a+b+c-Math.max(a,b,c)} dL of blood loss.`,
  },
  {
    number: 46, title: 'Plasma (blood fluid)', domain: 'hemorrhage', partner: 19,
    term: 'Plasma is the liquid component of blood. In this case one thawer handles one bag at a time, and a partially thawed bag contributes nothing by surgery.',
    question: 'One thawer, whole bags, either kind or mixed. Standard 100mL/10min. Who gets most by surgery?',
    fields: ['mL/bag', 'Min/bag', 'Min left'],
    values: [[150, 180, 220], [12, 15, 18], [26, 32, 45]],
    score: (volume, minutes, left) => bestPlasmaMix(volume, minutes, left).volume,
    explain: (volume, minutes, left) => {
      const best = bestPlasmaMix(volume, minutes, left);
      return `In ${left} min, ${best.standard} standard × 100 mL and ${best.other} alternative × ${volume} mL fit. The maximum ready is ${best.volume} mL.`;
    },
  },
  {
    number: 47, title: 'Blocked airway tube', domain: 'airway', partner: 29,
    term: 'This device model has a working suction zone behind the tip. A signed change in tip depth moves the entire zone. The desired move brings suction to a plug it previously missed.',
    question: 'Suction here spans 1–3cm behind tip. Which move gains plug contact? + advances.',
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
    number: 48, title: 'Brain injury fever', domain: 'neuro-tox', partner: 42,
    term: 'Shivering generates heat through muscle activity. In this case measured heat removal can trigger enough shivering to reverse the intended cooling effect.',
    question: 'Cooling triggers shivers. Whose shivers add more heat per minute than is removed?',
    fields: ['Heat removed', 'Shivers/min', 'Heat/shiver'],
    values: [[12, 20, 28], [2, 3, 4], [3, 6, 9]],
    score: (removed, rate, heat) => rate*heat > removed,
    explain: (removed, rate, heat) => `Shivering returns ${rate}×${heat}=${rate*heat} heat units each minute. Cooling removes ${removed}, leaving a net change of ${rate*heat-removed}.`,
  },
  {
    number: 49, title: 'Clot prevention', domain: 'hemorrhage', partner: 50,
    term: 'The figures give changes in event risk. In this case a bleed and a clot can cause different amounts of harm to a patient.',
    question: 'Per 100 people, who gains most? Each added bleed costs the stated number of clots.',
    fields: ['Clots averted', 'Bleeds added', 'Cost'],
    values: [[10, 20, 40], [2, 4, 6], [2, 4, 6]],
    score: (saved, added, weight) => Math.max(0, saved-added*weight),
    explain: (saved, added, weight) => `Per 100 people, ${saved} clots are averted. The ${added} added bleeds cost ${added*weight} clot-equivalents, giving a net benefit of ${saved-added*weight}.`,
  },
  {
    number: 50, title: 'Limb salvage', domain: 'family-ethics', partner: 33,
    term: 'Limb salvage attempts to preserve an injured limb. Gains and losses express this patient’s preferences relative to immediate amputation.',
    question: 'Whose success chance most exceeds break-even (zero average)? Repair gains or loses points. Amputation scores zero.',
    fields: ['Success %', 'Gain', 'Loss'],
    values: [[40, 60, 80], [3, 6, 9], [2, 4, 8]],
    score: (success, gain, loss) => Math.max(0, success/100 - loss/(gain+loss)),
    explain: (success, gain, loss) => `Balancing gains against losses requires success in ${loss}/${gain+loss}, or ${percent(loss/(gain+loss))}, of cases. The estimated chance is ${success}%: a ${fixed(success-100*loss/(gain+loss))}-point margin.`,
  },
  {
    number: 51, title: 'Shock alarm', domain: 'shock', partner: 30,
    term: 'Capillary refill time measures how long skin colour takes to return. The question supplies this alarm’s own decision rule.',
    question: 'Refill times colour return. Pulse rising? Flag slower refill. Otherwise flag both readings ≥4s. Who qualifies?',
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
    question: 'Which drip stopped before collapse although its alarm appeared later? The alarm lag is known.',
    fields: ['Alarm min', 'Lag min', 'Collapse min'],
    values: [[5, 7, 9], [1, 3, 5], [2, 4, 6]],
    score: (alarm, lag, collapse) => alarm-lag < collapse && collapse < alarm,
    explain: (alarm, lag, collapse) => `Flow stopped at minute ${alarm-lag}, collapse was at ${collapse}, and the alarm appeared at ${alarm}.`,
  },
  {
    number: 53, title: 'Occult blood loss', domain: 'hemorrhage', partner: 19,
    term: 'Occult bleeding is hidden blood loss. The chest, abdomen or both might be responsible. Consider each source pattern that can generate the measured loss.',
    question: 'Which loss fits most site combinations? Each site contributes zero or a volume in its range.',
    fields: ['Chest dL', 'Belly dL', 'Loss dL'],
    values: [['1–4', '3–6', '5–8'], ['1–4', '2–6', '5–8'], [3, 5, 7]],
    score: (chest, belly, loss) => bleedSources(chest, belly, loss).length,
    explain: (chest, belly, loss) => {
      const possibilities = bleedSources(chest, belly, loss);
      return `${loss} dL fits ${possibilities.length} source patterns: ${possibilities.join(', ') || 'neither listed site alone or together'}.`;
    },
  },
];

// A second clinical problem exercises the same reasoning type with a different case and rule.
const display = n => Number(n.toFixed(2));
const percent = n => display(100 * n) + '%';

function bodyClock(mark, scanBearing) {
  return (mark + scanBearing) % 12 || 12;
}

function apneaType(flow, effort) {
  if (flow > 0) return 'neither';
  return effort > 0 ? 'obstruct' : 'central';
}

function bestOxygenSplit(a, b, spare) {
  let best = { a: 0, b: spare, gap: Infinity };
  for (let giveA = 0; giveA <= spare; giveA++) {
    const giveB = spare - giveA;
    const gap = Math.max(0, a-giveA, b-giveB);
    if (gap < best.gap) best = { a: giveA, b: giveB, gap };
  }
  return best;
}

function graftFlow(cutA, graft, cutB) {
  const chain = 'ABCD';
  const reached = new Set(['A']);
  for (const site of reached) {
    const next = chain[chain.indexOf(site) + 1];
    if (next && site !== cutA && site !== cutB) reached.add(next);
    if (graft[0] === site) reached.add(graft[1]);
  }
  return reached;
}

// Each open port adds its calibrated loss to the circuit. A reading may fit
// several fault sets, even when precisely the same amount of gas is missing.
const leakPatterns = [{ open: '', loss: 0 }];
for (const [port, flow] of Object.entries({ A: 1, B: 1, C: 2, D: 2 })) {
  const withPort = leakPatterns.map(({ open, loss }) => ({ open: open + port, loss: loss + flow }));
  leakPatterns.push(...withPort);
}

function possibleLeaks(loss, scan) {
  return leakPatterns.filter(pattern =>
    pattern.loss === loss && pattern.open.includes(scan[1]) === (scan[0] === '+'));
}

export const transfer28 = [
  {
    number: 28, title: 'Plasma alerts', domain: 'hemorrhage', partner: 22,
    term: 'These blood-bank alert grades cover a lot, a box in that lot and a dose in that box. Each inherits its parent’s grade unless the bank records a local grade.',
    question: 'Plasma (blood-fluid) alert 1<2<3<4; – inherits lot→box→dose. Whose dose rises most above box?',
    fields: ['Lot', 'Box', 'Dose'],
    values: [[1, 2, 3, 4], [1, 2, 3, 4, '–'], [1, 2, 3, 4, '–']],
    score: (lot, box, dose) => {
      const boxGrade = box === '–' ? lot : box;
      return dose === '–' ? 0 : Math.max(0, dose - boxGrade);
    },
    explain: (lot, box, dose) => {
      const boxStatus = box === '–' ? lot : box;
      const doseStatus = dose === '–' ? boxStatus : dose;
      return `Lot ${lot}. The box ${box === '–' ? 'inherits' : 'specifies'} ${boxStatus}. The dose ${dose === '–' ? 'inherits' : 'specifies'} ${doseStatus}. Its rise above the box is ${Math.max(0, doseStatus-boxStatus)} grades.`;
    },
  },
  {
    number: 29, title: 'Wound scan', domain: 'hemorrhage', partner: 72,
    term: 'The scan and wound charts use clock positions in the same clockwise direction. Rotate the scan until its twelve points toward the skin mark.',
    question: 'Rotate CT 12 to skin mark. Whose haemorrhage (bleed) matches its charted clock position?',
    fields: ['Skin mark', 'Scan bleed', 'Chart bleed'],
    values: [[12, 3, 6, 9], [12, 3, 6, 9], [12, 3, 6, 9]],
    score: (mark, scan, chart) => bodyClock(mark, scan) === chart,
    explain: (mark, scan, chart) => `With scan 12 at body ${mark}, scan ${scan} maps to body ${bodyClock(mark,scan)}. The wound chart records ${chart}.`,
  },
  {
    number: 30, title: 'Collapse timeline', domain: 'autopsy-mm', partner: 45,
    term: 'The two-sided clock error bounds the collapse timestamp. Only a gap remaining at its latest plausible time establishes that collapse preceded incision (surgical cut).',
    question: 'Whose latest possible collapse precedes incision (surgical cut) by most hours?',
    fields: ['Collapse h', 'Error ±h', 'Incision h'],
    values: [[1, 3, 5], [1, 2, 3], [4, 6, 8]],
    score: (collapse, error, incision) => Math.max(0, incision-collapse-error),
    explain: (collapse, error, incision) => `Latest possible collapse is hour ${collapse+error}. Incision was at ${incision}, leaving a guaranteed lead of ${Math.max(0,incision-collapse-error)} h.`,
  },
  {
    number: 31, title: 'Torn artery', domain: 'shock', partner: 29,
    term: 'A graft is a new route for blood. The numbered cuts identify two observations of damage to the original artery. They can refer to the same segment.',
    question: 'A→B→C→D; cuts break links. Graft (vessel bridge) XY runs X→Y. Whose D gets blood from A?',
    fields: ['Cut₁', 'Graft', 'Cut₂'],
    values: [['A', 'B', 'C'], ['AB', 'AC', 'AD', 'BC', 'BD', 'CD'], ['A', 'B', 'C']],
    score: (cutA, graft, cutB) => graftFlow(cutA, graft, cutB).has('D'),
    explain: (cutA, graft, cutB) => {
      const reached = graftFlow(cutA, graft, cutB);
      return `Cut reports ${cutA} and ${cutB} interrupt their original outgoing links. Adding ${graft[0]}→${graft[1]} supplies ${[...reached].sort().join(', ')} from A. D ${reached.has('D') ? 'receives' : 'lacks'} flow.`;
    },
  },
  {
    number: 32, title: 'Apnea', domain: 'airway',
    term: 'Apnea is a breathing pause. Obstructive apnea has respiratory effort against a blocked airway. Central apnea has absent effort during the pause. These are complete pauses.',
    question: 'Apnea (breath pause) halts airflow: obstructive keeps effort, central lacks it. Whose label fits?',
    fields: ['Label', 'Airflow', 'Effort'],
    values: [['central', 'obstruct', 'neither'], [0, 1, 2], [0, 1, 2, 3]],
    score: (label, flow, effort) => label === apneaType(flow, effort),
    explain: (label, flow, effort) => `Flow ${flow}, effort ${effort}: the trace fits ${apneaType(flow,effort)}. The chart's label is ${label}.`,
  },
  {
    number: 33, title: 'Embolus odds gate', domain: 'shock', partner: 10,
    term: 'Multiplying pre-test odds by a scan’s likelihood ratio (LR) yields post-test odds of pulmonary embolus (lung clot), governing whether to operate (OR), monitor (ICU), or observe (ward).',
    question: 'Post-odds = Base × LR (scan factor). >1:1→OR, 1:1→ICU, <1:1→ward. Whose embolus (clot) plan matches?',
    fields: ['Base odds', 'Scan LR', 'Plan'],
    values: [['1:4', '1:2', '2:1', '4:1'], ['×½', '×1', '×2', '×4'], ['OR', 'ICU', 'ward']],
    score: (odds, lr, plan) => {
      const [a, b] = odds.split(':').map(Number);
      const mult = lr === '×½' ? 0.5 : parseInt(lr.slice(1), 10);
      const post = (a / b) * mult;
      const expected = post > 1 ? 'OR' : post === 1 ? 'ICU' : 'ward';
      return plan === expected;
    },
    explain: (odds, lr, plan) => {
      const [a, b] = odds.split(':').map(Number);
      const mult = lr === '×½' ? 0.5 : parseInt(lr.slice(1), 10);
      const post = (a / b) * mult;
      const expected = post > 1 ? 'OR' : post === 1 ? 'ICU' : 'ward';
      return `Base ${odds} × ${lr} gives post-odds ${display(post)}:1, indicating ${expected} (charted ${plan}).`;
    },
  },
  {
    number: 34, title: 'Platelet audit', domain: 'hemorrhage', partner: 72,
    term: 'Platelets are blood cells involved in clotting. This repeatability check compares two repeat counts before treating the initial low count as an outlier.',
    question: 'Among platelet (clotting cell) repeats within 5, whose first count falls furthest below both?',
    fields: ['First', 'Repeat A', 'Repeat B'],
    values: [[34, 40, 46], [38, 44, 50], [35, 41, 47]],
    score: (first, a, b) => Math.abs(a-b) <= 5 ? Math.max(0,Math.min(a,b)-first) : 0,
    explain: (first, a, b) => {
      const gap = Math.abs(a-b);
      return gap > 5 ? `Repeats ${a} and ${b} differ by ${gap}, above 5. They cannot corroborate an isolated low.`
        : `The repeats differ by ${gap}, and the lower repeat is ${Math.min(a,b)}. The first count was ${first}.`;
    },
  },
  {
    number: 36, title: 'Brain bleed maps', domain: 'neuro-tox', partner: 29,
    term: 'The scan and the surgical record describe the same blood volumes. A left-right label swap changes the sign of their difference while preserving both volumes.',
    question: 'Same haematoma (brain bleed) volumes. Whose scan fits surgical L−R only if side labels swap?',
    fields: ['Left mL', 'Right mL', 'Surgical L−R'],
    values: [[1, 2, 3], [1, 2, 3], [-2, -1, 1, 2]],
    score: (left, right, surgery) => left-right !== surgery && right-left === surgery,
    explain: (left, right, surgery) => `As labelled, left minus right is ${left-right} mL. Swapping the sides gives ${right-left} mL. Surgery measured ${surgery} mL.`,
  },
  {
    number: 37, title: 'Mask resealing', domain: 'airway', partner: 35,
    term: 'A mask leak loses part of an inspired breath. This seal change halves the measured leak while the ventilator keeps delivering the same set volume.',
    question: 'Resealing halves mask leak. Whose next ventilation (delivered breath) falls furthest below target?',
    fields: ['Set dL', 'Leak dL', 'Target dL'],
    values: [[4, 5, 6, 7, 8], [1, 2, 3, 4], [4, 5, 6, 7, 8]],
    score: (set, leak, target) => Math.max(0, target-(set-leak/2)),
    explain: (set, leak, target) => `The next leak is ${leak/2} dL. The delivered breath is ${set-leak/2} dL versus the ${target} dL goal.`,
  },
  {
    number: 38, title: 'Saturated liver clearance', domain: 'neuro-tox', partner: 40,
    term: 'Linear drug clearance scales blood level proportionally with dose divided by clearance rate. Exceeding that linear prediction proves hepatic (liver) enzyme saturation.',
    question: 'Linear level = Dose× ÷ Clearance. Whose level exceeds linear hepatic (liver) clearance most?',
    fields: ['Dose ×', 'Clearance', 'Level ×'],
    values: [[2, 3, 4], ['same', 'halved', 'doubled'], [2, 3, 4, 6, 8]],
    score: (dose, clearance, level) => {
      const factor = clearance === 'halved' ? 2 : clearance === 'doubled' ? 0.5 : 1;
      return Math.max(0, level - dose * factor);
    },
    explain: (dose, clearance, level) => {
      const factor = clearance === 'halved' ? 2 : clearance === 'doubled' ? 0.5 : 1;
      const expected = dose * factor;
      return `At ${dose}× dose with ${clearance} clearance, linear prediction is ${expected}×. Observed level is ${level}× (excess ${display(level - expected)}×).`;
    },
  },
  {
    number: 39, title: 'Shock trend', domain: 'shock', partner: 30,
    term: 'The observations were taken at different intervals. A larger absolute fall can still be a slower fall per hour.',
    question: 'Continue each hypotension (falling BP) trend 1h. Whose next reading is lowest?',
    fields: ['First mmHg', 'Last mmHg', 'Gap h'],
    values: [[64, 72, 80], [56, 64, 72], [1, 2, 4]],
    score: (first, last, gap) => -(last + (last - first) / gap),
    explain: (first, last, gap) => `The change from ${first} to ${last} over ${gap} h is ${display((last - first) / gap)} mmHg/h. The next-hour projection is ${display(last + (last - first) / gap)} mmHg.`,
  },
  {
    number: 40, title: 'ARDS oxygenation ratio', domain: 'airway', partner: 41,
    term: 'Acute respiratory distress syndrome (ARDS) grades lung failure by the P/F ratio: arterial oxygen (PaO₂) divided by inspired oxygen fraction (O₂). Lower P/F means worse lung injury.',
    question: 'ARDS (lung failure) P/F = PaO₂ ÷ O₂. ≤100 severe; 101–200 mod; >200 mild. Whose grade matches?',
    fields: ['PaO₂ mmHg', 'O₂ frac', 'Grade'],
    values: [[20, 40, 80, 120, 220], ['¼', '½', '1'], ['severe', 'mod', 'mild']],
    score: (pao2, fio2, grade) => {
      const mult = fio2 === '¼' ? 4 : fio2 === '½' ? 2 : 1;
      const pf = pao2 * mult;
      const expected = pf <= 100 ? 'severe' : pf <= 200 ? 'mod' : 'mild';
      return grade === expected;
    },
    explain: (pao2, fio2, grade) => {
      const mult = fio2 === '¼' ? 4 : fio2 === '½' ? 2 : 1;
      const pf = pao2 * mult;
      const expected = pf <= 100 ? 'severe' : pf <= 200 ? 'mod' : 'mild';
      return `PaO₂ ${pao2} ÷ ${fio2} gives P/F = ${pf} (${expected} ARDS; charted ${grade}).`;
    },
  },
  {
    number: 41, title: 'Oxygen supply-demand', domain: 'shock', partner: 40,
    term: 'Oxygen delivery equals cardiac output (pumped flow) times haemoglobin (oxygen carrier). Tissue hypoxia worsens when demand outstrips that product.',
    question: 'Delivery = Output× × Hb (O₂ carrier)×. Whose tissue demand outstrips delivery by highest multiple?',
    fields: ['Output ×', 'Hb ×', 'Demand ×'],
    values: [['½', '1×', '2×', '3×'], ['½', '1×', '2×', '3×'], ['½', '1×', '2×', '4×']],
    score: (out, hb, dem) => {
      const f = v => v === '½' ? 0.5 : parseInt(v, 10);
      return Math.max(0, f(dem) / (f(out) * f(hb)) - 1);
    },
    explain: (out, hb, dem) => {
      const f = v => v === '½' ? 0.5 : parseInt(v, 10);
      const del = f(out) * f(hb);
      return `Delivery is ${out} × ${hb} = ${display(del)}× against ${dem} demand (ratio ${display(f(dem) / del)}).`;
    },
  },
  {
    number: 42, title: 'Acid-base compensation', domain: 'airway', partner: 11,
    term: 'In metabolic acidosis (pH<7.35 with low HCO₃⁻ base), the lungs compensate by blowing off CO₂ (acid). Normal or rising CO₂ signals failed respiratory compensation.',
    question: 'Acidosis (pH<7.35, ↓HCO₃⁻ base) should drop CO₂. Whose blood gas shows failed compensation worst?',
    fields: ['pH', 'HCO₃⁻ base', 'CO₂ acid'],
    values: [[7.22, 7.28, 7.34, 7.42], ['↓↓', '↓', 'norm', '↑'], ['↓↓', '↓', 'norm', '↑']],
    score: (ph, hco3, co2) => {
      const metAcid = ph < 7.35 && (hco3 === '↓' || hco3 === '↓↓');
      const failedComp = co2 === 'norm' || co2 === '↑';
      if (!metAcid || !failedComp) return 0;
      return Math.round((7.40 - ph) * 100) + (hco3 === '↓↓' ? 10 : 0) + (co2 === '↑' ? 10 : 0);
    },
    explain: (ph, hco3, co2) => `pH ${ph}, HCO₃⁻ ${hco3}, CO₂ ${co2}. Uncompensated metabolic acidosis requires pH<7.35, low HCO₃⁻, and CO₂ failing to drop (norm or ↑).`,
  },
  {
    number: 43, title: 'Bypass blood flow', domain: 'shock', partner: 36,
    term: 'In this bypass circuit the pumps are alternatives. The strategy is to keep rescue available if ordinary flow support covers the patient now.',
    question: 'Rescue bypass (pump) gives 8L/m; pumps run singly. Whose backup covers now, only rescue covers surge?',
    fields: ['Current flow', 'Backup flow', 'Surge flow'],
    values: [[2, 4, 6], [3, 5, 7], [4, 6, 8, 9]],
    score: (current, backup, surge) => current <= backup && backup < surge && surge <= 8,
    explain: (current, backup, surge) => `Current need ${current} faces backup capacity ${backup}. At surge ${surge}, backup still supplies ${backup} and rescue can supply 8.`,
  },
  {
    number: 44, title: 'Two bleeding sites', domain: 'hemorrhage', partner: 43,
    term: 'Two teams treat the same patient. Allowing for the other team’s predictable choice reveals the extra blood loss the proposed site control would avert.',
    question: 'Partner treats larger bleed (ties chest). We seal one site too. Whose proposed target adds most extra bleeding control?',
    fields: ['Chest C mL/min', 'Belly B mL/min', 'Our target'],
    values: [[2, 4, 6], [2, 4, 6], ['C', 'B']],
    score: (chest, belly, ours) => {
      const partner = chest >= belly ? 'C' : 'B';
      if (partner === ours) return 0;
      return ours === 'C' ? chest : belly;
    },
    explain: (chest, belly, ours) => {
      const partner = chest >= belly ? 'C' : 'B';
      const extra = partner === ours ? 0 : (ours === 'C' ? chest : belly);
      return `Partner covers ${partner} from rates ${chest} and ${belly}. Our choice ${ours} adds ${extra} mL/min of distinct bleeding control.`;
    },
  },
  {
    number: 45, title: 'Plasma reserve', domain: 'hemorrhage', partner: 46,
    term: 'A backup can protect one plasma cooler before a drill puts one of the remaining coolers out of use. Choose protection first. The guarantee must hold whichever unprotected cooler fails.',
    question: 'Protect one plasma (blood-fluid) cooler; outage ruins another. Who guarantees most usable bags?',
    fields: ['Cooler A', 'Cooler B', 'Cooler C'],
    values: [[2, 3, 4, 6], [2, 4, 5, 7], [1, 3, 5, 6]],
    score: (a, b, c) => Math.max(a, b, c) + Math.min(a, b, c),
    explain: (a, b, c) => {
      const [small, middle, large] = [a, b, c].sort((x, y) => x - y);
      return `Protect a ${large}-bag cooler. Losing the larger unprotected stock (${middle}) still leaves ${large}+${small}=${large+small} bags. Protecting a smaller stock would expose a ${large}-bag cooler to failure.`;
    },
  },
  {
    number: 46, title: 'Twin oxygen circuits', domain: 'airway', partner: 45,
    term: 'Each circuit has its own hypoxia (oxygen shortfall). Spare flow comes in whole units. Evenly splitting the available supply need not minimise the worst remaining shortage.',
    question: 'Split whole O₂ units between two hypoxia (O₂) deficits. Whose best split minimises the larger deficit?',
    fields: ['A lacks', 'B lacks', 'Spare'],
    values: [[2, 4, 6], [3, 5, 7], [2, 4, 6]],
    score: (a, b, spare) => -bestOxygenSplit(a,b,spare).gap,
    explain: (a, b, spare) => {
      const best = bestOxygenSplit(a,b,spare);
      return `Give A ${best.a} and B ${best.b} of ${spare} units. From shortages of ${a} and ${b}, the larger remaining gap is ${best.gap}. No whole-unit split improves this.`;
    },
  },
  {
    number: 47, title: 'Tamponade vs bleed cutoff', domain: 'shock', partner: 75,
    term: 'Cardiac tamponade (fluid squeezing the heart) raises venous pressure, while haemorrhage lowers it. A diagnostic cutoff separates the two only when one lies at or above it and the other below.',
    question: 'Alarm fires ≥cutoff. Which cutoff separates haemorrhage (bleed) from tamponade (heart squeeze)?',
    fields: ['Bleed CVP', 'Tamp CVP', 'Cutoff'],
    values: [[4, 6, 8], [3, 5, 7], [4, 5, 6]],
    score: (bleed, tamp, threshold) => (bleed >= threshold) !== (tamp >= threshold),
    explain: (bleed, tamp, threshold) => `At cutoff ${threshold}, haemorrhage (${bleed}) gives ${bleed >= threshold ? 'alarm' : 'silence'} and tamponade (${tamp}) gives ${tamp >= threshold ? 'alarm' : 'silence'}.`,
  },
  {
    number: 48, title: 'Sedation in trauma', domain: 'neuro-tox', partner: 42,
    term: 'The chart gives two effects of sedation in this patient. A direct fall in ICP (skull pressure) competes with the indirect rise associated with retained carbon dioxide.',
    question: 'Whose ICP (skull pressure) rises most? Sedation drops it directly; retained CO₂ raises it.',
    fields: ['Direct fall', 'CO₂ gain', 'Rise/CO₂'],
    values: [[10, 15, 20], [2, 3, 4], [3, 5, 7]],
    score: (fall, gas, perUnit) => Math.max(0, gas*perUnit-fall),
    explain: (fall, gas, perUnit) => `Retained CO₂ adds ${gas}×${perUnit}=${gas*perUnit} pressure units. Subtract the direct fall of ${fall}. Net change is ${gas*perUnit-fall}.`,
  },
  {
    number: 49, title: 'VTE clot vs bleed gate', domain: 'hemorrhage', partner: 50,
    term: 'Venous thromboembolism (VTE) prophylaxis balances clot risk against bleeding risk: heparin thins blood when clot outweighs bleed, an IVC filter traps clots when both are high, else hold.',
    question: 'VTE (clot) risk: Heparin if Clot>Bleed; IVC filter if both high; else None. Whose therapy matches?',
    fields: ['Clot risk', 'Bleed risk', 'Therapy'],
    values: [['low', 'med', 'high'], ['low', 'med', 'high'], ['heparin', 'filter', 'none']],
    score: (clot, bleed, therapy) => {
      const rank = { low: 0, med: 1, high: 2 };
      const expected = rank[clot] > rank[bleed] ? 'heparin' : (clot === 'high' && bleed === 'high' ? 'filter' : 'none');
      return therapy === expected;
    },
    explain: (clot, bleed, therapy) => {
      const rank = { low: 0, med: 1, high: 2 };
      const expected = rank[clot] > rank[bleed] ? 'heparin' : (clot === 'high' && bleed === 'high' ? 'filter' : 'none');
      return `Clot ${clot} vs bleed ${bleed} indicates ${expected} (charted ${therapy}).`;
    },
  },
  {
    number: 51, title: 'Difficult airway flowchart', domain: 'airway', partner: 14,
    term: 'Emergency airway protocol: hypoxic patients (O₂<90%) with an obstructed jaw require surgical cricothyrotomy (neck airway); normoxic patients with an open jaw use a mask; intermediate cases get intubated.',
    question: 'Airway rule: O₂<90+obstructed jaw→cric (neck cut); O₂≥90+open→mask; else tube. Whose action fits?',
    fields: ['O₂ %', 'Jaw', 'Action'],
    values: [[75, 85, 92, 96], ['open', 'locked', 'swollen'], ['cric', 'tube', 'mask']],
    score: (o2, jaw, action) => {
      const expected = o2 < 90 && jaw !== 'open' ? 'cric' : (o2 >= 90 && jaw === 'open' ? 'mask' : 'tube');
      return action === expected;
    },
    explain: (o2, jaw, action) => {
      const expected = o2 < 90 && jaw !== 'open' ? 'cric' : (o2 >= 90 && jaw === 'open' ? 'mask' : 'tube');
      return `O₂ ${o2}% with ${jaw} jaw dictates ${expected} (charted ${action}).`;
    },
  },
  {
    number: 52, title: 'Lactate dilution', domain: 'shock', partner: 40,
    term: 'Lactate is a dissolved blood marker. Adding fluid to this sample changes volume and concentration without changing the amount of lactate.',
    question: 'Only volume multiplied during dilution. Whose original lactate (acid marker) most exceeded cutoff?',
    fields: ['Measured', 'Factor ×', 'Cutoff'],
    values: [[1, 2, 3], [2, 3, 4], [4, 6, 8]],
    score: (measured, factor, cutoff) => Math.max(0, measured*factor-cutoff),
    explain: (measured, factor, cutoff) => `Diluting ${factor}-fold produced the measured ${measured}. Original level was ${measured*factor}, compared with the cutoff of ${cutoff}.`,
  },
  {
    number: 53, title: 'Oxygen leak', domain: 'airway', partner: 4,
    term: 'In this ventilator (breathing) circuit, an open port A or B loses one flow unit and an open C or D loses two. Closed ports lose none. A probe reads one port as open or shut.',
    question: 'Ventilator (breathing) ports leak A=B=1, C=D=2; ±=open/shut. Whose probe splits the only 2 fault sets?',
    fields: ['Loss', 'Scan', 'Probe'],
    values: [[1, 2, 3, 4, 5], ['+A', '−A', '+B', '−B', '+C', '−C', '+D', '−D'], ['A', 'B', 'C', 'D']],
    valid: (loss, scan) => possibleLeaks(loss, scan).length > 0,
    score: (loss, scan, probe) => {
      const possible = possibleLeaks(loss, scan);
      return possible.length === 2 && possible[0].open.includes(probe) !== possible[1].open.includes(probe);
    },
    explain: (loss, scan, probe) => {
      const possible = possibleLeaks(loss, scan);
      const predictions = possible.map(({ open }) => `${open} predicts ${open.includes(probe) ? 'open' : 'shut'}`);
      return `Loss ${loss} and finding ${scan} allow open ports ${possible.map(p => p.open).join(' or ')}. For probe ${probe}, ${predictions.join(' and ')}. Only different predictions can distinguish two alternatives.`;
    },
  },
];

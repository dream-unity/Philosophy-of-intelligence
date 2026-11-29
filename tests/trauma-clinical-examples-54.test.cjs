'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { checkClinicalExamples } = require('./helpers/trauma-clinical-examples.cjs');

test('Clinical and competing explanations in the synthesis and relationship cases, 54–62', async () => {
  await checkClinicalExamples([
    // Both scans allow L/S; excluding L leaves S. Excluding K leaves two.
    [54, 0, ['LS', 'LS', 'L'], true], [54, 0, ['LS', 'LS', 'K'], false],
    [54, 0, ['LS', 'SK', 'S'], false],
    // The first three intervals meet only at 3; the next set overlaps at 3 and 4.
    [54, 1, ['1–3', '2–4', '3–5'], true], [54, 1, ['2–5', '2–4', '3–5'], false],
    // 150 + 90 crosses 200 together. Another drain alone already holds 240.
    [55, 0, [245, 95, 90], true], [55, 0, [335, 95, 40], false],
    [55, 0, [245, 145, 40], false],
    // Later minimum 24 exceeds earlier maximum 21, but not 26.
    [55, 1, [17, 28, 4], true], [55, 1, [22, 28, 4], false],
    // A low finger reading can mix underreading and a genuine oxygen deficit. Only the first splits the shortfall equally.
    [56, 0, [92, 93, 94], 1], [56, 0, [87, 91, 96], 0.5], [56, 0, [87, 93, 94], 1/6],
    [56, 0, [96, 93, 94], 0], [56, 0, [87, 96, 96], 0],
    // 4 mg/L at triple the previous flow loses more than 9 mg/L at the original flow.
    [56, 1, [9, 4, 3], true], [56, 1, [9, 4, 2], false], [56, 1, [6, 7, 2], false],
    [57, 0, [40, 80, 50], 10], [57, 0, [20, 99, 20], 0],
    // Expansion puts 32% of 120 at 38.4 units, below 39. Thirty percent of 110 is exactly 33.
    [57, 1, [39, 20, 32], true], [57, 1, [33, 10, 30], false],
    [58, 0, [39, 38, 38], true], [58, 0, [39, 37, 38], false],
    [58, 0, [38, 37, 38], false],
    // Clearing twice the volume at four times the flow takes half the time. Equal volume and flow changes also fit a fixed pause.
    [58, 1, [2, 4, '½'], true], [58, 1, ['½', 1, '½'], true], [58, 1, [4, 2, 2], true],
    [58, 1, [2, 2, 1], false], [58, 1, [2, 4, 1], false], [58, 1, [3, 2, 2], false],
    // Both 20→24→21→23 and 20→18→27→23 total 88. At 104 with the same ends only minute three can peak.
    [59, 0, [20, 23, 88], true], [59, 0, [20, 23, 104], false],
    [59, 0, [24, 20, 104], false], [59, 0, [20, 23, 80], false],
    // 7 can be 2+5 or 4+3. Only 4+5 makes 9.
    [59, 1, ['2/4', '3/5', 7], true], [59, 1, ['2/4', '3/5', 9], false],
    // Stretch 13 versus flow 12; stretch 13 versus flow 19.
    [60, 0, [34, 22, 9], true], [60, 0, [38, 19, 6], false],
    [60, 1, [42, 10, 30], true], [60, 1, [42, 12, 30], false],
    [61, 0, [55, 50, 65], true], [61, 0, [80, 25, 65], false],
    [61, 0, [30, 25, 65], false],
    // Both antibodies are needed for AC, the first alone covers AB, and D remains for CD.
    [61, 1, ['AB', 'CD', 'AC'], true], [61, 1, ['AB', 'CD', 'AB'], false],
    [61, 1, ['AB', 'AC', 'CD'], false],
    [62, 0, ['EN', 'EN/AR', 'AR'], true], [62, 0, ['EN', 'EN/AR', 'EN'], false],
    [62, 0, ['EN', 'AR/FR', 'AR'], false],
    [62, 1, ['A', 'AB', 'AC'], true], [62, 1, ['A', 'AB', 'AB'], false],
  ]);
});

test('Social, ethical and contextual reasoning compares people, counterfactuals and reference points, 63–70', async () => {
  await checkClinicalExamples([
    [63, 0, ['growing', 'smaller', 'mother'], true], [63, 0, ['growing', 'smaller', 'both'], false],
    [63, 0, ['stable', 'smaller', 'father'], false],
    // The four-point family response is distinctive only when better survival odds alone fail to raise willingness.
    [64, 0, [3, 2, 7], 4], [64, 0, [3, 4, 7], 0],
    [64, 0, [7, 6, 5], 0], [64, 0, [5, 4, 7], 2],
    [64, 1, [5, 4, 'awake'], true], [64, 1, [3, 4, 'awake'], false],
    [64, 1, [5, 4, 'drowsy'], false],
    // The rival's need is 5 without blood and gain is 3. Best alternatives 3 and 4 give gains 2 and 3.
    [65, 0, [2, 3, 5], true], [65, 0, [4, 1, 7], false],
    [65, 0, [6, 3, 7], false],
    // A smaller positive gain qualifies; harm or no benefit cannot.
    [65, 0, [2, 1, 3], true], [65, 0, [4, 1, 3], false], [65, 0, [2, 3, 3], false],
    // The occupant loses three and the challenger gains seven: plus four overall, but the occupant is protected.
    // A loss of exactly two is allowed. A barred transfer with no net gain cannot qualify either.
    [65, 1, [8, 5, 7], 4], [65, 1, [8, 6, 7], 0], [65, 1, [8, 3, 4], 0],
    [65, 1, [7, 3, 4], 0], [65, 1, [9, 5, 9], 5],
    // Different personal thresholds reverse the outcome for the identical treatment. Meeting the minimum is sufficient.
    // A large shortfall need not forgo the largest medical benefit.
    [66, 0, [3, 3, 8], 8], [66, 0, [2, 3, 8], 0], [66, 0, [3, 2, 6], 0],
    [66, 0, [2, 4, 6], 6], [66, 0, [4, 5, 2], 2],
    [66, 1, ['PW', 'D', 'W'], true], [66, 1, ['PW', 'DW', 'W'], false],
    [66, 1, ['P', 'D', 'W'], false],
    // Latest workable overlaps: 10 minutes if parallel, 16 if serial, versus deadline at 12.
    [67, 0, [10, 6, 12], true], [67, 0, [10, 6, 8], false], [67, 0, [4, 3, 8], false],
    [67, 1, ['3/7', 3, 7], true], [67, 1, ['4/9', 3, 7], false],
    [67, 1, ['2/4', 3, 5], false],
    [68, 0, [60, 2, 45], true], [68, 0, [30, 2, 45], false], [68, 0, [90, 2, 45], false],
    [68, 1, [95, 91, 93], true], [68, 1, [98, 94, 93], false],
    // First chart starts at 4 before sedation at 5, second starts exactly with sedation at 2.
    [69, 0, [7, 3, 5], true], [69, 0, [5, 3, 2], false], [69, 0, [5, 5, 7], false],
    // Pauses at minutes 2 and 5 fit different mechanisms only once the airway opens and sedation begins between them.
    [69, 1, [2, 4, 3], true], [69, 1, [2, 6, 3], false], [69, 1, [2, 4, 6], false],
    [69, 1, [3, 4, 3], false], [69, 1, [2, 5, 5], true],
    [70, 0, [6, 3, 4], true], [70, 0, [4, 5, 4], false],
    [70, 1, ['BCA', 'CAB', 'B'], true], [70, 1, ['CBA', 'ABC', 'B'], false],
    [70, 1, ['CBA', 'ABC', 'A'], false],
  ]);
});

test('Clinical uncertainty and metacognition distinguish possibility, corroboration, reversal and peak risk, 71–80', async () => {
  await checkClinicalExamples([
    [71, 0, [4, 7, 3], true], [71, 0, [2, 7, 3], false], [71, 0, [6, 5, 2], false],
    // The very same observations reverse their interpretation when assessing missed rehab visits versus time seizing.
    [71, 1, [3, 6, 'V'], true], [71, 1, [3, 6, 'M'], false],
    [71, 1, [5, 3, 'M'], true], [71, 1, [5, 3, 'V'], false], [71, 1, [6, 3, 'M'], false],
    // A different known wrist proves a mismatch; an untraced lab tube leaves the source unknown.
    [72, 0, ['A', 'B→8', 8], true], [72, 0, ['A', 'B→8', 7], false],
    [72, 0, ['A', 'A→8', 8], false],
    [72, 1, [3, 6, 4], true], [72, 1, [3, 4, 4], false], [72, 1, [3, 6, 2], false],
    // A width of five at half magnification is ten: an apparent loss of three hides true widening of two.
    [73, 0, [8, 5, 0.5], 2], [73, 0, [6, 7, 0.5], 0], [73, 0, [8, 3, 0.5], 0],
    [73, 0, [4, 3, 0.25], 8],
    [73, 1, [-3, 3, 1], true], [73, 1, [-1, 0, -2], false],
    [74, 0, ['tear', 'tear', '7/7'], true], [74, 0, ['tear', 'tear', '4/7'], false],
    [74, 0, ['clear', 'clear', '7/7'], false],
    // 1/4 can become 6/9. At worst 1/5 becomes 2/6; 2/4 already contradicts “under half”.
    [74, 1, [9, 4, 1], true], [74, 1, [6, 5, 1], false], [74, 1, [6, 4, 2], false],
    [75, 0, [4, 4, 6], true], [75, 0, [4, 2, 6], false], [75, 0, [7, 6, 3], false],
    [76, 0, ['warm', 4, 3], true], [76, 0, ['cold', 4, 3], false], [76, 0, ['warm', 3, 3], false],
    [76, 1, [82, 96, 'yes'], true], [76, 1, [118, 96, 'no'], true], [76, 1, [106, 96, 'yes'], false],
    // A 70-mL chest loss was possible at 90 but impossible at 30. Thigh must still admit all 70.
    [77, 0, [70, '90→30', 70], true], [77, 0, [30, '90→30', 70], false],
    [77, 0, [90, '70→20', 90], false], [77, 0, [70, '90→30', 50], false],
    [77, 1, [95, 3, 6], true], [77, 1, [95, 7, 6], false], [77, 1, [105, 3, 6], false],
    // Interception must restore the order: discarding too little leaves an overdose, too much creates an underdose.
    [78, 0, [5, 9, 4], true], [78, 0, [5, 9, 2], false],
    [78, 0, [5, 9, 6], false], [78, 0, [7, 7, 0], false], [78, 0, [3, 7, 2], false],
    // Identical oxygen shortfalls can be isolated or combined with low arterial pressure.
    [78, 1, [85, 5, 8], 3], [78, 1, [75, 5, 8], 0], [78, 1, [80, 7, 8], 1],
    [78, 1, [96, 9, 6], 0], [78, 1, [60, 9, 6], 0],
    [79, 0, [2, 9, 4], true], [79, 0, [5, 9, 4], false], [79, 0, [5, 6, 7], false],
    // Switching only the mask observation changes the invariant: at 15 mL, 40% returned is 6 mL; 6 mL missing leaves 9.
    [79, 1, [8, 15, 6], true], [79, 1, [14, 15, 6], false],
    [79, 1, [14, 15, 9], true], [79, 1, [8, 15, 9], false],
    // The worst shortfall falls respectively immediately before transfusion, at repair after
    // transfusion, and at repair before late blood arrives.
    [80, 0, [18, 8, 3], 54], [80, 0, [24, 11, 3], 164], [80, 0, [18, 5, 7], 90],
    [80, 1, [13, 2, 4], true], [80, 1, [13, 3, 4], false], [80, 1, [8, 4, 6], false],
  ]);
});

test('Mask comparison never assigns a blood drain more recovered fluid than was lost', async () => {
  const { clinicalForm } = await import('../trauma-medicine/clinical-forms.js');
  const { clinicalProfiles } = await import('../trauma-medicine/clinical-evidence.js');
  const drain = clinicalForm(79, 1);
  const profiles = clinicalProfiles(drain);
  assert.ok(profiles.length);
  assert.ok(profiles.every(({ values: [, lost, back] }) => back <= lost));
  assert.equal(drain.valid(14, 5, 9), false);
});

test('Recoverable and ambiguous bleed histories agree with independently replaying every four-minute course', async () => {
  const { clinicalForm } = await import('../trauma-medicine/clinical-forms.js');
  const bleed = clinicalForm(59, 0);
  const [firsts, lasts, totals] = bleed.values;
  const forward = new Map();
  for (const first of firsts) {
    for (let second = Math.max(0, first - 10); second <= first + 10; second++) {
      for (let third = Math.max(0, second - 10); third <= second + 10; third++) {
        for (const last of lasts) {
          if (Math.abs(last - third) > 10) continue;
          const course = [first, second, third, last];
          const total = course.reduce((sum, volume) => sum + volume, 0);
          const key = [first, last, total].join('/');
          if (!forward.has(key)) forward.set(key, new Set());
          const peak = Math.max(...course);
          if (course.filter(value => value === peak).length === 1) forward.get(key).add(course.indexOf(peak) + 1);
        }
      }
    }
  }
  for (const first of firsts) for (const last of lasts) for (const total of totals) {
    const key = [first, last, total].join('/');
    const possible = forward.get(key);
    assert.equal(bleed.valid(first, last, total), Boolean(possible), key + ': feasible course');
    if (possible) assert.equal(bleed.score(first, last, total), possible.has(2) && possible.has(3), key + ': alternative peaks');
  }
});

test('The arrival-time review identifies both, either or neither of the two explanations', async () => {
  const { clinicalForm } = await import('../trauma-medicine/clinical-forms.js');
  const lag = clinicalForm(58, 1);
  assert.match(lag.explain(2, 2, 1), /matches a fixed pump pause and old fluid clearing the tube/);
  assert.match(lag.explain(2, 4, '½'), /matches old fluid clearing the tube/);
  assert.match(lag.explain(2, 4, 1), /matches a fixed pump pause\./);
  assert.match(lag.explain(3, 2, 2), /matches neither model/);
});

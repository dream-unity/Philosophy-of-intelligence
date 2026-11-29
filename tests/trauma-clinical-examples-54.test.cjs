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
    [56, 0, [87, 93, 94], true], [56, 0, [96, 93, 94], false],
    [56, 0, [87, 96, 96], false],
    [57, 0, [40, 80, 50], 10], [57, 0, [20, 99, 20], 0],
    // Expansion puts 32% of 120 at 38.4 units, below 39. Thirty percent of 110 is exactly 33.
    [57, 1, [39, 20, 32], true], [57, 1, [33, 10, 30], false],
    [58, 0, [39, 38, 38], true], [58, 0, [39, 37, 38], false],
    [58, 0, [38, 37, 38], false],
    // Replacing exactly the old 9 mL in the tube delivers no new fluid yet.
    [58, 1, [9, 3, 3], true], [58, 1, [7, 2, 5], false],
    [59, 0, [350, 200, 200], true], [59, 0, [450, 200, 200], false],
    [59, 0, [250, 300, 100], false],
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
    [64, 0, ['accept', 'refuse', 'refuse'], true], [64, 0, ['accept', 'accept', 'accept'], false],
    [64, 0, ['accept', 'refuse', 'defer'], false],
    [64, 1, [5, 4, 'awake'], true], [64, 1, [3, 4, 'awake'], false],
    [64, 1, [5, 4, 'drowsy'], false],
    // The rival's need is 5 without blood and gain is 3. Best alternatives 3 and 4 give gains 2 and 3.
    [65, 0, [2, 3, 5], true], [65, 0, [4, 1, 7], false],
    [65, 0, [6, 3, 7], false],
    // A smaller positive gain qualifies; harm or no benefit cannot.
    [65, 0, [2, 1, 3], true], [65, 0, [4, 1, 3], false], [65, 0, [2, 3, 3], false],
    // B outranks C on both. In the second case, A and C separately outrank B, on different criteria.
    [65, 1, ['ABC', 'BCA', 'C'], true], [65, 1, ['ABC', 'CBA', 'B'], false],
    [66, 0, ['blood', 'blood', 'no'], true], [66, 0, ['blood', 'surgery', 'no'], false],
    [66, 0, ['blood', 'blood', 'yes'], false],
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
    [69, 1, [6, 7, 5], true], [69, 1, [6, 7, 7], false],
    [70, 0, [6, 3, 4], true], [70, 0, [4, 5, 4], false],
    [70, 1, ['BCA', 'CAB', 'B'], true], [70, 1, ['CBA', 'ABC', 'B'], false],
    [70, 1, ['CBA', 'ABC', 'A'], false],
  ]);
});

test('Clinical uncertainty and metacognition distinguish possibility, corroboration, reversal and peak risk, 71–80', async () => {
  await checkClinicalExamples([
    [71, 0, [4, 7, 3], true], [71, 0, [2, 7, 3], false], [71, 0, [6, 5, 2], false],
    [71, 1, [3, 4, 2], true], [71, 1, [1, 4, 4], false],
    // A different known wrist proves a mismatch; an untraced lab tube leaves the source unknown.
    [72, 0, ['A', 'B→8', 8], true], [72, 0, ['A', 'B→8', 7], false],
    [72, 0, ['A', 'A→8', 8], false],
    [72, 1, [3, 6, 4], true], [72, 1, [3, 4, 4], false], [72, 1, [3, 6, 2], false],
    [73, 0, ['clear', 'closed', 'clear'], true], [73, 0, ['clear', 'clear', 'closed'], false],
    [73, 0, ['clear', 'closed', 'narrow'], false],
    [73, 1, [-3, 3, 1], true], [73, 1, [-1, 0, -2], false],
    [74, 0, ['tear', 'tear', '7/7'], true], [74, 0, ['tear', 'tear', '4/7'], false],
    [74, 0, ['clear', 'clear', '7/7'], false],
    // 1/4 can become 6/9. At worst 1/5 becomes 2/6; 2/4 already contradicts “under half”.
    [74, 1, [9, 4, 1], true], [74, 1, [6, 5, 1], false], [74, 1, [6, 4, 2], false],
    [75, 0, [4, 4, 6], true], [75, 0, [4, 2, 6], false], [75, 0, [7, 6, 3], false],
    [76, 0, ['warm', 4, 3], true], [76, 0, ['cold', 4, 3], false], [76, 0, ['warm', 3, 3], false],
    [76, 1, [82, 96, 'yes'], true], [76, 1, [118, 96, 'no'], true], [76, 1, [106, 96, 'yes'], false],
    [77, 0, ['chest', 'chest', 'artefact'], true], [77, 0, ['chest', 'belly', 'artefact'], false],
    [77, 0, ['chest', 'chest', 'bleed'], false],
    [77, 1, [95, 3, 6], true], [77, 1, [95, 7, 6], false], [77, 1, [105, 3, 6], false],
    [78, 0, ['insulin', 'heparin', 'insulin'], true], [78, 0, ['heparin', 'heparin', 'heparin'], false],
    [78, 0, ['insulin', 'heparin', 'heparin'], false],
    // Replacing one incorrect preparation with another is still a wrong-drug infusion.
    [78, 0, ['saline', 'heparin', 'insulin'], false],
    [78, 1, [85, 80, 'starved'], true], [78, 1, [75, 80, 'starved'], false],
    [78, 1, [85, 80, 'adequate'], false],
    [79, 0, [2, 9, 4], true], [79, 0, [5, 9, 4], false], [79, 0, [5, 6, 7], false],
    [79, 1, [150, 70, 20], true], [79, 1, [150, 100, 40], false],
    // The worst shortfall falls respectively immediately before transfusion, at repair after
    // transfusion, and at repair before late blood arrives.
    [80, 0, [18, 8, 3], 54], [80, 0, [24, 11, 3], 164], [80, 0, [18, 5, 7], 90],
    [80, 1, [13, 2, 4], true], [80, 1, [13, 3, 4], false], [80, 1, [8, 4, 6], false],
  ]);
});

test('A blood drain can return all of the original loss, but cannot return more', async () => {
  const { clinicalForm } = await import('../trauma-medicine/clinical-forms.js');
  const { clinicalProfiles } = await import('../trauma-medicine/clinical-evidence.js');
  const drain = clinicalForm(79, 1);
  const profiles = clinicalProfiles(drain);
  assert.ok(profiles.some(({ values: [lost, collected, rinse] }) => collected - rinse === lost));
  assert.ok(!profiles.some(({ values: [lost, collected, rinse] }) => collected - rinse > lost));
  assert.equal(drain.valid(100, 160, 40), false);
});

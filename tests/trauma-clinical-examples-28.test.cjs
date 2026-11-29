'use strict';

const test = require('node:test');
const { checkClinicalExamples } = require('./helpers/trauma-clinical-examples.cjs');

test('Hierarchy, space, time, structure and meaning change the clinical decision', async () => {
  await checkClinicalExamples([
    [28, 0, ['HDU', 'ward', 'ICU'], true],
    [28, 0, ['HDU', 'HDU', 'HDU'], false],
    [28, 1, ['A', 'A1', 'A2x'], true],
    [28, 1, ['B', 'A1', 'A2x'], false],
    [29, 0, [5, 4, 7], 1/2], // Two centimetres of clearance.
    [29, 0, [4, 4, 7], 0],   // On the wall, outside the strict interior.
    [29, 1, [9, 3, 12], true], // One clockwise quarter-turn from body nine.
    [29, 1, [6, 3, 3], false], // Rotating the scan half a turn gives body nine.
    [30, 0, [1, 4, 3], true],
    [30, 0, [1, 4, 5], false], // At the recheck, paralysis was already present.
    [30, 1, [3, 1, 8], 4],    // Latest collapse at four, incision at eight.
    [31, 0, [6, 4, 4], true],
    [31, 0, [6, 4, 6], false],
    [31, 1, ['B', 'BA', 'A'], true],
    [31, 1, ['A', 'BA', 'B'], false],
    [32, 0, ['antero', 2, 1], true],
    [32, 0, ['both', 2, 1], false],
    [32, 1, ['obstruct', 0, 2], true],
    [32, 1, ['central', 0, 2], false],
    [32, 1, ['neither', 1, 0], true],
  ]);
});

test('Quantitative calls apply the clinical reference, counterfactual and denominator', async () => {
  await checkClinicalExamples([
    [33, 0, [40, 8, 6], 32/38], // Among positive scans there are 32 true and six false.
    [33, 1, [20, 60, 30], 36],  // 12 in the bleed branch plus 24 in the other branch.
    [34, 0, [500, 300, 50], 4],
    [34, 1, [34, 44, 41], 7],   // Both agree and the nearer repeat is seven higher.
    [34, 1, [34, 38, 47], 0],   // Repeats nine apart cannot corroborate a low.
    [35, 0, [16, 6, 5], 50],
    [36, 0, [3, 5, 20], true],
    [36, 0, [2, 3, 12], false], // Doubling consumes all twelve, within stock.
    [36, 1, [1, 3, 2], true],
    [36, 1, [1, 3, -2], false], // The original labels already match.
    [37, 0, [3, 9, 2], -3],
    [37, 1, [6, 2, 7], 2],      // Half the leak leaves five delivered versus seven needed.
    [38, 0, [7, 14, 3], 3/22], // From 7/11 traced to 7/14 overall.
    [38, 0, [7, 16, 5], 35/176], // Larger percentage-point decrease despite a smaller relative decrease.
    [38, 0, [5, 14, 5], 25/126],
    [38, 1, [2, 10, 3], 7/15],
    [39, 0, [7, 2, 5], 1],      // Eight projected versus previous peak seven.
    [39, 0, [7, 4, 5], 0],      // The last rise repeats, yet six is below seven.
    [39, 1, [90, 70, 2], -60],
    [39, 1, [90, 70, 1], -50],
    [40, 0, [5, 2, 1], 1/4],
    [40, 1, [8, 2, 4], 1],
    [41, 0, [6, 12, 24], 6],    // Arterial gain of six and opposing pressure gain of twelve.
    [41, 1, [80, 60, 70], 0.664],
  ]);
});

test('Interacting systems, competing teams, guarantees and optimal allocations', async () => {
  await checkClinicalExamples([
    [42, 0, ['↓', '↑', '↓'], true],
    [42, 0, ['↑', '↑', '↓'], false],
    [42, 0, ['↑', '0', '↓'], false],
    [42, 1, [20, 25, 10], 8.75], // Each pass retains 3/4, then adds ten: 25, then 28.75.
    [42, 1, [60, 50, 20], 0],
    [43, 0, [12, 10, 6], true],
    [43, 0, [8, 10, 2], false],  // Already too late before scanning.
    [43, 0, [16, 10, 6], false], // Delayed repair fits exactly.
    [43, 1, [4, 5, 6], true],
    [43, 1, [4, 5, 9], false],   // Rescue itself cannot support nine.
    [44, 0, [4, 6, 5], -10],
    [44, 0, [8, 6, 5], -5],
    [44, 1, [4, 4, 'B'], 4],    // Their tie goes to chest, so belly is an additional site.
    [44, 1, [4, 4, 'C'], 0],
    [45, 0, [1, 6, 5], 6],
    [45, 1, [9, 6, 3], 3],
    [46, 0, [180, 12, 32], 380], // Fastest-per-minute alone gives 360; one plus two standard bags gives 380.
    [46, 0, [220, 12, 26], 440], // Two listed bags alone beat every mix using a standard bag.
    [46, 0, [150, 18, 45], 400], // Four standard bags alone beat every mix using a listed bag.
    [46, 1, [2, 7, 4], -3],     // All four to the larger deficit leaves gaps of two and three.
    [47, 0, [10, 14, 'draws'], true],
    [47, 0, [10, 12, 'draws'], false],
    [47, 1, [6, 5, 6], true],   // At threshold an alarm rings; one unit below stays silent.
    [48, 0, [20, 4, 6], true],
    [48, 0, [12, 2, 6], false], // Fully offset but not overtaken.
    [48, 1, [15, 3, 7], 6],
    [49, 0, [20, 4, 4], 4],
    [49, 1, [40, 8, 10], 0.8],
    [50, 0, [60, 6, 4], 0.2],   // 40% break-even means a 20 percentage-point margin.
    [50, 0, [40, 3, 2], 0],
    [51, 0, [2, 3, 'up'], true],
    [51, 0, [4, 4, 'flat'], true],
    [51, 0, [4, 4, 'up'], false],
    [51, 1, [1, 4, 'weak'], true],
    [51, 1, [1, 4, 'good'], false],
    [51, 1, [3, 4, 'good'], true],
    [51, 1, [3, 4, 'weak'], false],
    [52, 0, [7, 3, 6], true],
    [52, 0, [7, 1, 6], false],  // A stop at collapse is not a stop before collapse.
    [52, 1, [3, 2, 4], 2],
    [53, 0, ['1–4', '1–4', 3], 3],  // Either site alone or a split across both.
    [53, 0, ['3–6', '2–6', 3], 2],  // Each alone fits. Together they lose at least five.
    [53, 1, ['BP', 'BA', 'P'], 2],
  ]);
});

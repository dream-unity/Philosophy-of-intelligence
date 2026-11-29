'use strict';

const test = require('node:test');
const { checkClinicalExamples } = require('./helpers/trauma-clinical-examples.cjs');

test('diagnostic, formal and relational ward calls have independently worked clinical outcomes', async () => {
  await checkClinicalExamples([
    // Moving only the measured concentration reverses the competing forecasts' advantage.
    [1, 0, [6, 9, 7], 1],
    [1, 0, [6, 9, 8], 0],
    [1, 0, [6, 8, 7], 0],
    // Both causes can show gains. Compare the targeted responses from the same starting oxygen.
    [1, 1, [86, 82, 94], 8],
    [1, 1, [86, 90, 94], 4],
    [1, 1, [86, 94, 90], 0],
    [1, 1, [82, 86, 90], 4],
    [1, 1, [90, 86, 90], 0],
    // A common signed offset must explain both observed errors; closeness on one gauge is insufficient.
    [2, 0, [-5, 2, -1], -4],
    [2, 0, [-5, 2, 2], -7],
    [2, 0, [3, 5, 5], -2],
    // Dye at 2 fits rash at 3 and wheeze at 5. The antibiotic can fit neither, one or both.
    [2, 1, [2, 5, '3/5'], 2],
    [2, 1, [2, 3, '3/5'], 1],
    [2, 1, [2, 1, '3/5'], 0],
    [2, 1, [4, 7, '3/5'], 0], // A dye that explains only the wheeze cannot win.
    [2, 1, [4, 7, '8/5'], 1], // Inclusive endpoints work even when wheeze comes first.
    // A 5-minute delay qualifies at the upper edge of the review window.
    [3, 0, [1, 7, 2], true],
    [3, 0, [6, 7, 2], false],
    [3, 1, [2, 1, 3], true],
    [3, 1, [2, 1, 1], false],
    [4, 0, [280, 380, 280], true],
    [4, 0, [280, 380, 350], false],
    [5, 0, [7, 10, 12], true],
    [5, 0, [7, 10, 6], false],
    [5, 1, [4, 9, 2], 3],
    // A future kink cannot cause an earlier interruption; an expired reserve cannot be ruled out by early stopping.
    [6, 0, [6, 5, 6], 3],
    [6, 0, [6, 6, 8], 1],
    [6, 0, [6, 8, 6], 0],
    [6, 0, [6, 3, 6], 0],
    [6, 0, [2, 5, 6], 0],
    [6, 1, [5, 3, 3], 2],
    [6, 1, [5, 3, 2], 0],
    // Skull drainage stops helping at the venous floor, which can already be limiting before drainage.
    [7, 0, [20, 6, 15], 5],
    [7, 0, [20, 12, 9], 8],
    [7, 0, [12, 6, 18], 0],
    // 90 carriers at 88% occupy 79.2, down from 84.
    [7, 1, [10, 84, 4], 4.8],
    [8, 0, [48, 6, 45], true],
    [8, 0, [48, 2, 45], false],
    [8, 1, [48, 6, 5], 3],
    [9, 0, ['A', 'B', 'a'], 1],
    [9, 0, ['A', 'B', 'A'], 2],
    [9, 1, [85, 86, 3], 1],
    // The second scan acts on the updated odds, not the original odds.
    [10, 0, [1, 3, 0.25], 0.25],
    [10, 0, [0.25, 4, 0.25], 0],
    [10, 1, [2, 8, 4], 4],
    [11, 0, [92, 90, 92], true],
    [11, 0, [88, 86, 92], false],
    [11, 1, [70, 15, 30], 25],
    // The same initial calibration and current display imply different truths under the two learned models.
    [12, 0, [4, 6, 8], 2], // +2 gives true 6.
    [12, 0, [4, 8, 8], 4], // ×2 gives true 4.
    [12, 0, [2, 4, 9], 0], // The identity fits both models and yields the same prediction.
    [12, 0, [3, 6, 6], 2], // ×1.5 gives true 4.
    [12, 1, [8, 3, 'S'], 5],
    [12, 1, [8, 3, 'B'], 0],
    [12, 1, [2, 7, 'B'], 5],
    // A tear implies a scan, hence an 8 mL dose; allow for every possible missing entry.
    [13, 0, [2, 3, 'tear'], 3],
    [13, 0, [2, 3, 'both'], 3],
    [13, 0, [2, 3, 'kink'], 0],
    [13, 0, [6, 3, 'tear'], 0],
    [14, 0, ['narrower', 26, 16], 10],
    [14, 0, ['same', 26, 16], 0],
    [14, 1, ['open', 5, 5], true],
    [14, 1, ['?', 5, 7], false],
    // For A→G→C→V, the first and last sensors face the opposite direction.
    [15, 0, [-8, 3, -2], 13],
    [15, 0, [-8, 3, 4], 7],
    [15, 0, [2, -2, 4], -8],
    [15, 1, [2, '24', '49'], true],
    [15, 1, [2, '24', '59'], false],
    // Either line might fail: the guaranteed margin uses the weaker survivor.
    [16, 0, [20, 80, 35], -15],
    [16, 0, [60, 40, 35], 5],
    [16, 0, [60, 60, 55], 5],
    [16, 1, [70, 40, 80], 30],
    [16, 1, [90, 40, 80], 0],
    [17, 0, [420, 345, 95], true],
    [17, 0, [450, 345, 95], false],
    [17, 1, ['−', '+', 'A'], 2],
    [17, 1, ['?', '+', 'AB'], 0],
    [18, 0, [104, 64, 76], true],
    [18, 0, [72, 64, 76], false],
    // Flush 1 leaves 10+4=14. Flush 2 leaves 7+3=10.
    [18, 1, [20, 4, 3], 10],
    [19, 0, [15, 25, 55], true],
    [19, 0, [10, 35, 70], false],
    [19, 1, ['12', '13', '123'], true],
    [19, 1, ['1', '13', '13'], false],
    [19, 1, ['1', '13', '134'], false],
    [20, 0, [3, 4, 9], true],
    [20, 0, [7, 4, 9], false],
    // With all views covered, a one-point ranking offset keeps zero reserve eligible.
    [20, 1, [3, 3, 3], 1],
    [20, 1, [4, 3, 1], 0],
    [21, 0, [140, 130, 110], 1],
    [21, 0, [120, 120, 110], 0],
    [21, 1, [8, 4, 6], 1],
    [22, 0, [20, 60, 170], 70],
    [22, 1, [75, 95, 4], 5],
    [23, 0, [70, 75, 'sealed'], true],
    [23, 0, [90, 75, 'sealed'], false],
    [23, 0, [35, 35, 'sealed'], false], // The return must be later.
    [23, 0, [35, 45, 'open'], false],
    [23, 0, [35, 45, 'empty'], false],
    [23, 1, [4, 6, 2], false],
    [23, 1, [4, 6, 4], true],
    [24, 0, [20, 100, 80], 40],
    [24, 0, [10, 50, 60], -20], // Ranking stays defined when mirror is closer.
    [25, 0, [95, 73, 15], 7],
    [25, 0, [95, 78, 25], -8], // A narrowing gap still has a signed change.
    [25, 1, [4, 2, 6], 1],
    [25, 1, [2, 3, 8], -2 / 3],
    [26, 0, [78, 50, 4], 7],
    [26, 1, [8, 3, 5], 8],
    [27, 0, [100, 60, 36], true],
    [27, 0, [100, 60, 30], false],
    // All rankings can match without a shared offset. A tie in just one variable disagrees.
    [27, 1, ['4/2', '6/4', '8/7'], 3],
    [27, 1, ['4/2', '4/6', '8/6'], 1],
    [27, 1, ['8/2', '6/4', '4/6'], 0],
    [27, 1, ['4/2', '4/2', '8/6'], 3],
  ]);
});

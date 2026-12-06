const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const relational = import('../cognivision/relational.mjs');

test('all 12 levels exist, are area-free, and never mention IQ anywhere in rules or HTML', async () => {
  const { MIN_LEVEL, MAX_LEVEL, LEVELS, getLevelRule } = await relational;
  assert.equal(MIN_LEVEL, 1);
  assert.equal(MAX_LEVEL, 12);
  assert.equal(LEVELS.length, 12);
  const iqPattern = /\bIQ\b/i;
  const areaPattern = /outlined\s+areas?|different\s+areas?|dashed\s+area/i;
  for (let lv = 1; lv <= 12; lv += 1) {
    const rule = getLevelRule(lv);
    const text = `${rule.name} ${rule.description} ${rule.parts.join(' ')}`;
    assert.equal(iqPattern.test(text), false, `Level ${lv} must never mention IQ`);
    assert.equal(areaPattern.test(text), false, `Level ${lv} must be area-free`);
  }
  const html = fs.readFileSync(path.join(__dirname, '../cognivision/mazevision/index.html'), 'utf8');
  assert.equal(iqPattern.test(html), false, 'HTML must never mention IQ');
  assert.equal(areaPattern.test(html), false, 'HTML must not contain outlined/different areas');
  assert.ok(html.includes('id="maze-canvas"'), 'HTML must host the Canvas2D stage');
});

test('every level 1..12 has at least 1,600 distinct verifiable strategic patterns', async () => {
  const { getLevelCatalogueCount } = await relational;
  for (let lv = 1; lv <= 12; lv += 1) {
    const count = getLevelCatalogueCount(lv);
    assert.ok(count >= 1600, `Level ${lv} has ${count} patterns; expected >= 1600`);
  }
});

test('Level 1 is kid-friendly: 5x5 grid, gentle manifold, Orb copy, zero areas', async () => {
  const { createPatternMaze, getLevelRule, extractPattern } = await relational;
  const rule = getLevelRule(1);
  assert.ok(rule.description.includes('Orb'), 'Level 1 description uses friendly Orb phrasing');
  for (let i = 0; i < 12; i += 1) {
    const maze = createPatternMaze({ level: 1, seed: `kid-l1-${i}` });
    assert.equal(maze.size, 5);
    assert.equal(maze.regions.length, 0, 'Zero artificial region/area boxes');
    assert.ok(maze.solution.length >= 3 && maze.solution.length <= 16);
    const extracted = extractPattern(maze);
    assert.equal(extracted.level, 1);
    assert.equal(extracted.features[0].id, 'upright-path');
  }
});

test('zero-trust interactive playState solver parity across all 12 levels', async () => {
  const {
    createPatternMaze, extractPattern, solveMazeStrategy,
    createInitialPlayState, applyPlayStep, isGoalState,
  } = await relational;

  for (let lv = 1; lv <= 12; lv += 1) {
    for (let sample = 0; sample < 4; sample += 1) {
      const maze = createPatternMaze({ level: lv, seed: `parity-L${lv}-${sample}` });
      assert.equal(maze.regions.length, 0, `Level ${lv} must be area-free`);
      const solved = solveMazeStrategy(maze);
      assert.ok(solved, `Level ${lv} sample ${sample} must be solvable`);
      assert.ok(solved.dirs.length > 0, `Level ${lv} sample ${sample} must require real steps`);

      // Replay every single action through the live interactive physics engine
      let state = createInitialPlayState(maze);
      for (const dir of solved.dirs) {
        const next = dir === -1
          ? applyPlayStep(maze, state, 0, true)
          : applyPlayStep(maze, state, dir, false);
        assert.ok(next, `Level ${lv} sample ${sample}: action ${dir} must succeed`);
        state = next;
      }
      assert.equal(isGoalState(maze, state), true, `Level ${lv} sample ${sample} must reach goal via interactive steps`);
      const extracted = extractPattern(maze);
      assert.equal(extracted.level, lv);
      assert.equal(extracted.signature, maze.pattern.signature);
    }
  }
});

test('dihedral invariance holds on Levels 2..12 and Level 1 stays upright-sensitive', async () => {
  const { createPatternMaze, extractPattern, patternsMatch, transformMaze } = await relational;
  const l1 = createPatternMaze({ level: 1, seed: 'l1-orient' });
  const l1Rot = transformMaze(l1, { turns: 1, reflect: false });
  assert.equal(patternsMatch(extractPattern(l1), extractPattern(l1Rot)), false, 'Level 1 preserves upright compass directions');

  for (let lv = 2; lv <= 12; lv += 1) {
    const base = createPatternMaze({ level: lv, seed: `dihedral-L${lv}` });
    const basePattern = extractPattern(base);
    for (const turns of [1, 2, 3]) {
      const rotated = transformMaze(base, { turns, reflect: false });
      assert.equal(
        patternsMatch(basePattern, extractPattern(rotated)),
        true,
        `Level ${lv} must remain invariant under ${turns * 90}° rotation`,
      );
    }
  }
});

test('match generation produces genuine non-identical layouts on Levels 2..12 and honors avoidPattern', async () => {
  const { createPatternMaze, extractPattern, patternsMatch } = await relational;
  for (let lv = 1; lv <= 12; lv += 1) {
    const source = createPatternMaze({ level: lv, seed: `match-src-L${lv}` });
    const match = createPatternMaze({
      level: lv,
      seed: `match-dst-L${lv}`,
      sourceMaze: source,
      matchPattern: source.pattern,
    });
    assert.equal(patternsMatch(extractPattern(source), extractPattern(match)), true, `Level ${lv} match must match`);
    if (lv >= 2) {
      assert.notDeepEqual(match.cells, source.cells, `Level ${lv} match must not duplicate exact source wall layout`);
    }

    const diff = createPatternMaze({
      level: lv,
      seed: `diff-dst-L${lv}`,
      sourceMaze: source,
      avoidPattern: source.pattern,
      nearMiss: lv >= 2,
    });
    assert.equal(patternsMatch(extractPattern(source), extractPattern(diff)), false, `Level ${lv} non-match must differ`);
  }
});

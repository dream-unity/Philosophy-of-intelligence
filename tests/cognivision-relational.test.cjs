const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const relationalPromise = import('../cognivision/relational.mjs');

test('12 area-free strategic levels exist with zero IQ mentions anywhere in copy or HTML', async () => {
  const { MIN_LEVEL, MAX_LEVEL, LEVELS, getLevelRule } = await relationalPromise;
  assert.equal(MIN_LEVEL, 1);
  assert.equal(MAX_LEVEL, 12);
  assert.equal(LEVELS.length, 12);

  for (let level = 1; level <= 12; level += 1) {
    const rule = getLevelRule(level);
    assert.equal(rule.level, level);
    const combined = `${rule.name} ${rule.short} ${rule.description} ${rule.parts.join(' ')}`;
    assert.equal(/\bIQ\b/i.test(combined), false, `Level ${level} copy must never mention IQ`);
    assert.equal(/outlined areas|different areas/i.test(combined), false, `Level ${level} must not use artificial area boxes`);
  }

  const html = fs.readFileSync(path.join(__dirname, '../cognivision/mazevision/index.html'), 'utf8');
  assert.equal(/\bIQ\b/i.test(html), false, 'HTML must never mention IQ');
  assert.equal(/outlined areas/i.test(html), false, 'HTML must not reference outlined areas');
});

test('every level 1–12 provides well over 1,000 mathematically distinct patterns', async () => {
  const { getLevelCatalogueCount } = await relationalPromise;
  for (let level = 1; level <= 12; level += 1) {
    const count = getLevelCatalogueCount(level);
    assert.ok(count >= 1600, `Level ${level} must have >= 1600 distinct patterns (found ${count})`);
  }
});

test('Level 1 Bright Path is genuinely age-5 playable: 5x5 upright, short 4–6 steps, no area clutter', async () => {
  const { createPatternMaze, extractPattern } = await relationalPromise;
  for (let i = 0; i < 12; i += 1) {
    const maze = createPatternMaze({ level: 1, seed: `kid-check-${i}` });
    assert.equal(maze.size, 5, 'Level 1 uses a clear 5x5 grid');
    assert.equal(maze.regions.length, 0, 'Zero artificial area boxes');
    assert.ok(maze.optimalSteps >= 4 && maze.optimalSteps <= 6, `Level 1 steps (${maze.optimalSteps}) must be 4–6`);
    assert.ok(maze.world.morphAmplitude <= 0.2, 'Level 1 keeps manifold motion gentle');
    const extracted = extractPattern(maze);
    assert.equal(extracted.features[0].id, 'upright-path');
    assert.equal(extracted.features[1].id, 'kid-strategy');
  }
});

test('all 12 levels build zero-trust verified, area-free boards with exact interactive playState solver parity', async () => {
  const {
    createPatternMaze, extractPattern, createInitialPlayState, applyPlayStep, isGoalState, DIRS,
  } = await relationalPromise;

  const replaySolution = maze => {
    let state = createInitialPlayState(maze);
    const path = maze.solution;
    assert.ok(Array.isArray(path) && path.length >= 2, `Level ${maze.level} must have a valid solution`);
    for (let i = 1; i < path.length; i += 1) {
      const prev = path[i - 1];
      const curr = path[i];
      const dx = (curr % maze.size) - (prev % maze.size);
      const dy = Math.floor(curr / maze.size) - Math.floor(prev / maze.size);
      const dist = Math.abs(dx) + Math.abs(dy);
      let next = null;
      if (dist > 1) {
        next = applyPlayStep(maze, state, 0, true);
      } else if (dist === 1) {
        const dirName = dx === 1 ? 'E' : dx === -1 ? 'W' : dy === 1 ? 'S' : 'N';
        next = applyPlayStep(maze, state, DIRS.indexOf(dirName), false);
      } else {
        // Level 10 wall-stall step: find a wall-blocked direction that advances partner
        for (let d = 0; d < 4; d += 1) {
          const cand = applyPlayStep(maze, state, d, false);
          if (cand && cand.cell === curr && (!maze.partnerSolution || cand.partnerCell === maze.partnerSolution[i])) {
            next = cand;
            break;
          }
        }
      }
      assert.ok(next, `Step ${i} on Level ${maze.level} must be legal via applyPlayStep`);
      state = next;
    }
    assert.equal(isGoalState(maze, state), true, `Replaying solution on Level ${maze.level} must reach goal state`);
  };

  for (let level = 1; level <= 12; level += 1) {
    for (let s = 0; s < 3; s += 1) {
      const maze = createPatternMaze({ level, seed: `parity-L${level}-${s}` });
      assert.equal(maze.regions.length, 0, `Level ${level} must have zero artificial area boxes`);
      const extracted = extractPattern(maze);
      assert.deepEqual(extracted, maze.pattern, `Level ${level} zero-trust extraction must agree`);
      replaySolution(maze);
    }
  }
});

test('Levels 2–12 preserve relational patterns under rotations and reflections (dihedral invariance)', async () => {
  const { createPatternMaze, transformMaze, extractPattern, patternsMatch } = await relationalPromise;
  for (let level = 2; level <= 12; level += 1) {
    const base = createPatternMaze({ level, seed: `dihedral-L${level}` });
    const basePattern = extractPattern(base);
    for (const turns of [1, 2, 3]) {
      for (const reflect of [false, true]) {
        const rotated = transformMaze(base, { turns, reflect });
        const rotatedPattern = extractPattern(rotated);
        assert.equal(
          patternsMatch(basePattern, rotatedPattern),
          true,
          `Level ${level} must remain invariant under turns=${turns}, reflect=${reflect}`,
        );
      }
    }
  }
});

test('Level 12 Pure Isomorphism matches identical Constraint-Symmetry Classes across swapped surface physics', async () => {
  const { createPatternMaze, extractPattern, patternsMatch } = await relationalPromise;
  let swappedPhysicsObserved = false;
  for (let i = 0; i < 8; i += 1) {
    const first = createPatternMaze({ level: 12, seed: `iso-a-${i}` });
    const pat = extractPattern(first);
    const second = createPatternMaze({ level: 12, seed: `iso-b-${i}`, sourceMaze: first, matchPattern: pat });
    assert.equal(patternsMatch(pat, extractPattern(second)), true);
    if (first.surfaceVariant !== second.surfaceVariant) {
      swappedPhysicsObserved = true;
    }
  }
  assert.equal(swappedPhysicsObserved, true, 'Level 12 matching trials must swap physical surface mechanics');
});

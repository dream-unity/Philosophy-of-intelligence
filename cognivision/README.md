# Cognivision

An unlisted standalone planning and rolling n-back recall game at `/cognivision/`.
The root homepage and `/games/` do not link to it. Directory-index routing works
on both the repository's Express server and GitHub Pages. The root service worker
bypasses this directory; no application registration or external service is used.

## First playable foundation

The player traces a continuous path from a maze's start to its exit. Each maze is
a connected tree, so its start-to-exit solution is unique. A **pattern feature** is
the screen direction (N/up, E/right, S/down, W/left) chosen when leaving a fork on
that final solution. Corridor bends and exploratory dead-end excursions do not
count. All forks are marked; only the solved route's forks are numbered, after
submission, so the markings do not reveal the route in advance.

The recall target is the pattern from exactly `n` completed mazes earlier. For
example, at 2-back, maze 3 asks for maze 1, maze 4 asks for maze 2, and so on. The
player can enter that older pattern while solving the current maze. Submission
requires both a completed current route and a complete recall response. Feedback
then shows the current pattern to encode and, on a miss, the older correct answer.
Each round is scored once and a miss permits continuing.

- Levels 1–6 contain exactly 1–6 meaningful solution forks.
- N-back distance 1–5 is a separate setting.
- A session has `n` unscored warm-up mazes and 8 scored recalls.
- Finishing a session offers a new session at the next level, retaining `n`.
- Changing settings starts a fresh memory stream.
- Maze solutions have at least `size + 2 * level` cells, and at least half of
  their forks have a wrong branch containing at least three cells.
- Independent maze generation permits repeated patterns without forcing an
  artificial cycle of n repeating solutions.

## Implementation

- `engine.mjs`: pure seeded maze generation, pattern extraction, history indexing,
  answer grading, and immutable session progression.
- `game.mjs`: SVG board, pointer/keyboard controls, memory input, feedback,
  progression, and defensive persistence.
- `game.css`: responsive layout with no external assets, fonts, or animations.
- `index.html`: accessible controls and instructions; noindex metadata.

Patterns use `{ kind: 'route', features: ['N', 'W', ...] }`. Future pattern types
can provide their own extraction, response controls and grading. This foundation
deliberately implements only route choices.

Progress uses the isolated local-storage key `poi.cognivision.session.v1`. Saves
contain the session seed, settings, completed responses and unfinished inputs.
Reload reconstructs the deterministic history instead of trusting stored scores
or arbitrary maze data. Invalid saves start a new session; unavailable storage
does not prevent play. Increment the save version if generation semantics change
in future, since existing seeds encode the current maze algorithm.

## Verification

```sh
node --check cognivision/engine.mjs
node --check cognivision/game.mjs
node --test tests/cognivision.test.cjs
node --test --test-name-pattern='sw.js passes syntax' tests/pwa.test.cjs
```

The generator tests inspect 600 mazes across all levels for reciprocal walls,
connectivity, acyclicity, valid leaf endpoints, exact fork count, meaningful route
length, and decoy branches. Session tests cover all five lags, warm-up, ordering,
correct and incorrect answers, immutable advancement, and serialization.

Browser verification covers keyboard and pointer play, undo, mid-maze and
feedback reload, a complete level-2 2-back session including an intentional miss,
the final score and next-level transition, plus 320px, 390px and 768px layouts.

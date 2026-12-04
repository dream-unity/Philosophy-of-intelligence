# Cognivision

An unlisted standalone planning and timed n-back game at `/cognivision/`.
The root homepage and `/games/` do not link to it. Directory-index routing works
on both the repository's Express server and GitHub Pages. The root service worker
bypasses this directory; no application registration or external service is used.

## Version 2: timed match responses

The player plans or traces a continuous path from a maze's start to its exit.
Each maze is a connected tree with a unique start-to-exit solution. A **pattern
feature** is the screen direction (N/up, E/right, S/down, W/left) chosen when
leaving a fork on that canonical solution. Corridor bends and exploratory
dead-end excursions do not count. Level 1 has one solution fork; each level adds
one feature, up to six at level 6. Maze generation remains unchanged.

Each ordered fork is a separate n-back channel. Compare the current maze's
solution direction at that fork with the direction at the same fork exactly `n`
**presented mazes** earlier. At 2-back, maze 3 compares with maze 1, maze 4 with
maze 2, and so on. A maze enters the history even if its route was not finished.
Matches are independent: one fork can match while another differs.

Click the channel or press its letter when it matches. The first response is
recorded immediately; repeated clicks or key presses cannot change it. Leave a
nonmatching channel untouched. There is no pattern retyping, response-confirmation
step, or manual next-maze action. The bottom response bar shows the active fork
channels and their shortcuts, alongside the session control.

| Channel | Default shortcut |
| --- | --- |
| Fork 1 | A |
| Fork 2 | F |
| Fork 3 | J |
| Fork 4 | L |
| Fork 5 | S |
| Fork 6 | K |

Shortcuts can be reassigned to unique ASCII letters or digits. Arrow keys control
maze movement, so letter shortcuts remain available for responses.

## Timing and settings

Configure the session before pressing Play:

| Setting | Range | Default |
| --- | --- | --- |
| Level / fork channels | 1–6 | 1 |
| N-back distance | 1–5 | 1 |
| Time per maze | 1–300 seconds | 20 seconds |
| Start countdown | 0–10 seconds | 3 seconds |
| Total trials, including warm-up | 10–999 | 35 |
| Response feedback | Show or hide | Show |

After the start countdown, each maze has its own response deadline. At that
deadline, all responses and omissions are scored and the next maze appears
automatically. Neither a finished route nor a response is required for advancement.
Finishing a route early does not shorten the interval. Route completion is
recorded separately from n-back accuracy.

Pause hides the maze and freezes the remaining interval. Resume continues from
that remaining time. Reloading an active session restores it paused, retaining
the saved remaining time and already recorded responses rather than granting a
fresh interval. Changing session settings starts a fresh memory stream.

## Scoring contract

`nback.mjs` is the authoritative implementation of the active game's session and
scoring rules. Its outcomes and accuracy formula match `N-tropy/engine.mjs`:

| Actual comparison | Response | Outcome |
| --- | --- | --- |
| Match | Press | Hit |
| Match | No press | Miss |
| No match | Press | False alarm |
| No match | No press | Correct rejection |

The first `n` trials have no earlier comparison and therefore no targets. As in
N-tropy, pressing during these warm-up trials is a false alarm; silence is a
correct rejection. Warm-up trials count toward the configured session length.

```text
accuracy = round(100 * hits / (hits + misses + falseAlarms))
```

When the denominator is zero, accuracy is 100. Correct rejections are recorded
in both aggregate and per-fork results but excluded from the accuracy denominator.
Responses at or after a trial's deadline are rejected. Each trial is finalized
once; stale callbacks cannot finalize a subsequent trial.

## Implementation and persistence

- `engine.mjs`: unchanged seeded maze generation, navigation, and canonical
  pattern extraction. Its original recall-session helpers remain for legacy
  regression coverage and are not the active v2 session or scoring implementation.
- `nback.mjs`: sanitized settings, deterministic timed trial progression,
  per-fork match targets, one-shot responses, scoring, and pure deadline clocks.
- `game.mjs`: SVG board, pointer and keyboard controls, response bar, countdown,
  automatic transitions, pause/resume, feedback, and defensive persistence.
- `game.css`: responsive layout and response-bar styling.
- `index.html`: accessible settings, controls, instructions, and noindex metadata.

Patterns use `{ kind: 'route', features: ['N', 'W', ...] }`. Their ordered values
come from the canonical solution, independent of the path a player explores.
Future pattern types can add their own extraction and channel definitions. This
foundation implements route choices only.

Settings use `poi.cognivision.settings.v2`; progress uses
`poi.cognivision.session.v2`. Session saves retain the seed, settings, completed
responses, current responses, route, and remaining clock state. Restoration
replays the deterministic trial history and recomputes scores rather than
trusting stored score totals or arbitrary maze data. Invalid saves start a fresh
session, and unavailable storage does not prevent play. The old v1 reconstruction
session is not treated as a v2 timed session. Change the save version if future
generation semantics change, since seeds encode the current maze algorithm.

## Verification

Run the focused syntax and behavior checks from the repository root:

```sh
node --check cognivision/engine.mjs
node --check cognivision/nback.mjs
node --check cognivision/game.mjs
node --test tests/cognivision.test.cjs tests/cognivision-nback.test.cjs tests/cognivision-controls.test.cjs
node --test --test-name-pattern='sw.js passes syntax' tests/pwa.test.cjs
```

The original generator tests inspect 600 mazes across all levels for reciprocal
walls, connectivity, acyclicity, valid leaf endpoints, exact fork count,
meaningful route length, and decoy branches. Their legacy recall-helper tests
continue to guard the unchanged engine.

The v2 tests check exact N-tropy scoring parity, all levels and n-back distances,
history advancement without solved routes or responses, warm-up outcomes,
one-shot response and deadline gating, stale-callback protection, serialization,
and deadline clocks across pause, resume, and zero-length countdowns.

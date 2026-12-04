# CogniVision

The game suite at `/cognivision/`, listed on `/games/`. Its front page presents
three modules in one row: two playable stages, each opening its complete setup
screen, and a prominent Stage 3 placeholder:

| Stage | Game | Entry point |
| --- | --- | --- |
| 1 | MazeVision | `/cognivision/mazevision/` |
| 2 | NumberVision | `/cognivision/numbervision/` |
| 3 | Coming soon | Non-interactive placeholder |

The header displays the beta message directly below CogniVision. Stage 3 is
highlighted alongside the two playable modules, with horizontal scrolling for
the row on narrow phones. Each game links back to **CogniVision ·
All stages**. The former `/numbervision/` entry redirects to Stage 2, preserving
its query and fragment.

The stage pages reuse the existing game assets. MazeVision's runtime remains in
this directory; NumberVision's remains in `/numbervision/`. The suite and each stage share their respective module storage, so moving
between the suite and a stage does not reset a session. MazeVision migrates
preferences to its revised format as described below. Returning to a stage restores active progress
paused. The root service worker already bypasses this directory and all nested
stage routes. Directory-index routing works on Express and GitHub Pages.

## Settings in both modules

Each module opens with a prominent **Game settings** panel before its board.
Pattern difficulty, N-back memory distance, time per item, preparation countdown,
session length, feedback and response key are all visible with explanations.
**Use beginner settings** restores the original starting values without starting
play. Current settings remain visible during play, pause and results, and the
header and fixed response dock both provide a labelled settings button.

Opening the settings dialog pauses an active game. Changes and the beginner
preset in that dialog are drafts until **Start a new session** is pressed;
closing keeps the existing game paused with its remaining time. NumberVision retains its original settings and session storage. MazeVision uses
the versioned storage described below for the revised pattern rules.

## Stage 1 · MazeVision

MazeVision combines finding a route with timed n-back comparison. Its new levels
begin with one small, visible idea and add relationships between the successful
path and the organisation of the entire maze. The player-facing instructions
use plain language, and the rules for the selected level remain visible beside
the board. There is one Pattern response, recorded by a click or its chosen key.

### Learning with actual comparisons

**Learn with pictures** opens a level-selectable gallery. There are three
comparisons at each of six levels: one matching pair and two different pairs,
for **18 comparisons and 36 real maze drawings**. Each pair shows its earlier
and current maze together. The correct routes are visible by default and can
be hidden for practice. At Level 6 the alternative destination has a separate
purple route. Each answer is computed by the same extractor and matcher used
in live sessions, with explanations of the individual parts that agree or differ.
A shareable Level 1 picture guide is available as `mazevision/learn-level-1.svg`
and `mazevision/learn-level-1.png`; the teaching dialog links to the SVG download.

`/cognivision/mazevision/#examples` opens the teaching gallery directly. Reading
instructions pauses an existing session and keeps its remaining time and response.
The gallery does not read or modify the player's live memory stream. N-back
memory distance is explained separately from pattern difficulty.

### Version 4: one additional layer at each level

| Level | Plain-language task | Additional relationship compared |
| --- | --- | --- |
| 1 | A small path | Shape of the correct route inside the starting area; Level 1 has only one small area |
| 2 | Path through areas | Ordered shapes of the route inside the other areas it visits |
| 3 | How areas connect | Connections between every outlined area, including areas outside the correct route |
| 4 | Inside each area | Which complete internal passage structure belongs at each place in that map |
| 5 | The path's place | How the successful route is assigned to the parts of that map |
| 6 | Two destinations | How the main route and the route to OUT2 share and leave parts of the map |

Every selected layer must agree together. Level and n-back distance are separate:
a harder pattern does not silently increase how far back the player must remember.

At Level 1, the entire successful path is deliberately small: straight, one bend,
a U, or a zigzag. At higher levels the introductory feature describes the route
inside the first outlined area. The second feature describes the order of the
other local route shapes; it does not turn the entire board into an unbounded
list of compass moves. Outlined areas are visible spatial groupings of real
passages, not hidden labels assigned to otherwise indistinguishable drawings.

Later features compare actual connections and assignments. The same numbers of
areas, passages or turns can occur in different patterns. In particular, a map
with the same internal components can differ when those components occupy
different positions, or when the successful route uses different parts of it.
The second exit at Level 6 introduces a second plan; it does not replace OUT as
the main destination for tracing and completion statistics.

Straight corridor lengths, the absolute screen orientation and an overall
reflection are incidental. The exact meaningful relations are stated by the
selected level. No area identifier, colour, seed or intended target flag defines
a match. The extractor reads the actual passages, visible area membership and
destination markers, and reconstructs the required routes and relations.

### Timing and responses

| Setting | Range | Default |
| --- | --- | --- |
| Pattern difficulty | Levels 1–6 | Level 1 |
| Memory distance | 1–5 mazes | 1-back |
| Time for each maze | 1–300 seconds | 20 seconds |
| Preparation countdown | 0–10 seconds | 3 seconds |
| Mazes per session | 10–999, including warm-up | 35 |
| Feedback | During play or only in results | During play |
| Pattern response key | One letter or digit | A |

Find the way from IN to OUT mentally or trace it. Compare all the parts listed
for the level with the maze exactly n presented trials earlier. Press Pattern
once for a match and leave it untouched otherwise. No confirmation is required.
The timer scores and advances each trial even if the route is unfinished or no
response is entered. Reaching the exit early does not shorten the interval.

| Actual comparison | Response | Result |
| --- | --- | --- |
| Match | Press | Hit: spotted the match |
| Match | No press | Miss: missed the match |
| Different | Press | False alarm: pressed on a different pattern |
| Different | No press | Correct rejection: correctly left it alone |

Scoring follows N-tropy: `round(100 * hits / (hits + misses + falseAlarms))`.
Correct rejections are recorded separately; an empty denominator gives 100%.
There is one score opportunity per presented maze. The first n mazes have no
earlier comparison, so silence is a correct rejection and a press a false alarm.
Route tracing is optional and reported separately from n-back accuracy.

Inputs at or after a deadline cannot answer the replacement maze. Stop scores
only the maze already presented; stopping the preparation countdown does not
score an unseen maze. Pause hides the board and retains the exact remaining
interval. Reload restores the new-format session paused rather than granting
fresh time. Opening settings pauses play; closing keeps the session, while
starting with changed settings begins a new memory stream.

### Automatic memory-distance progression

After a full session, its displayed n-back accuracy sets the next session's
memory distance automatically: **75% or higher raises n by one; below 35%
lowers n by one; 35% to under 75% keeps n unchanged.** The existing range is
1-back to 5-back. Pattern difficulty and all timing settings remain independent.

The result panel states the adjustment, and the primary button starts a session
at that new n. No acceptance step is required. A session ended before all trials
are completed does not adjust n. Results retain the original session settings;
the new setting is persisted separately. Reload derives the same result from
the original n and recomputed score, so it cannot promote or demote again.
Both MazeVision and NumberVision use `progression.mjs` for this rule.

### Generation and close nonmatches

The new generator composes bounded small areas and connects them with real
corridors. All active passages form a connected tree, so each destination has
one simple route from IN. Unused grid cells are closed and are not displayed as
walkable passages. The beginner level has a hard complexity budget; it cannot
hide an arbitrarily complicated region behind a low advertised level.

True targets preserve the required extracted relationships while changing the
maze drawing. A bounded search first varies details that the current level does
not score: the beginner side path, unscored internal layouts at Levels 2–3, or
internal geometry that retains all selected relations at later levels. Every
candidate is re-extracted and checked. Rotation, reflection and corridor
stretching then vary the presentation, with a verified fallback when a suitable
base variation is unavailable. Identical-looking mazes are not required for a match.

The timed stream schedules roughly 30% whole-pattern matches after warm-up.
Nonmatches request a close difference at a selected layer, with layer requests
shuffled in seeded cycles. Earlier layers are preserved where the construction
allows, and the final comparison is always re-extracted and checked. Generator
metadata records actual changed layers when a preferred construction is not
available. Counting objects or identifying a conspicuous first-feature mismatch
is therefore not a sufficient general strategy.

All generation is deterministic for a session seed. The stimulus sequence and
match schedule do not depend on whether the player presses, makes errors or
traces a path.

### Implementation and saved sessions

- `relational.mjs`: bounded area composition, actual route and map extraction,
  level rules, exact comparison and explanations.
- `drawing.mjs`: shared SVG geometry for the live board and worked examples.
- `examples.mjs`: deterministic comparison pairs and the teaching gallery.
- `nback.mjs`: timed one-response sessions, exact lag, target scheduling,
  outcome scoring and pause-safe clocks.
- `game.mjs`: setup, route interaction, visible level instructions, response
  controls, timing, persistence and the connection to the teaching gallery.
- `mazevision/index.html` and `game.css`: the Stage 1 entry, prominent settings,
  responsive controls and plain-language instructions.
- `engine.mjs` and `patterns.mjs`: retained earlier generators and regression
  coverage. The previous branching-only matcher does not define the new levels.

New settings use `poi.cognivision.settings.v4`; progress uses
`poi.cognivision.session.v4`. Previous timing, memory-distance and key preferences
can carry forward, while the revised progression starts at Level 1. Old response
histories are not reinterpreted under new rules and their stored data is retained.
New saves retain the seed, settings, responses, route and remaining clock. Restore
regenerates stimuli and recomputes scores rather than trusting saved totals or
arbitrary maze data. Storage failure does not prevent play.

### Reasoning demand and evidence limits

The progression is designed to add relational integration: ordering route
segments, comparing connections, binding internal patterns to their positions,
and relating two plans to the same environment. It is not calibrated as an IQ
test, and no score or level is assigned an IQ value.

The design distinction between adding objects and adding relationships is
informed by original research, including [Chuderski (2014)](https://pubmed.ncbi.nlm.nih.gov/24222318/)
and [Bunge, Helskog and Wendelken (2009)](https://www.sciencedirect.com/science/article/abs/pii/S1053811909001128).
Those studies do not establish that practising MazeVision improves general
intelligence. Claims about the game's training effects would need separate data.

### Verification

Focused checks cover active-cell connectivity and reciprocal walls, unique
routes, bounded beginner complexity, each additional comparison layer, same-count
and same-component nonmatches, redraw invariance, deterministic replay, all
levels and n-back distances, scoring, deadlines, Stop, paused and active save
restoration, and every illustrated comparison.

```sh
node --check cognivision/relational.mjs
node --check cognivision/drawing.mjs
node --check cognivision/examples.mjs
node --check cognivision/game.mjs
node --test tests/cognivision-relational.test.cjs tests/cognivision-nback.test.cjs tests/cognivision-controls.test.cjs tests/cognivision-examples.test.cjs
```

Browser verification checks the actual beginner instructions and comparisons,
advanced examples, live click/keyboard responses, automatic transitions,
reload, and phone/tablet/landscape layouts. The CogniVision suite, NumberVision,
beta message, Stage 3 placeholder and Games entry remain part of the current site.

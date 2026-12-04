# Xytelligence — continuous relational n-back

Xytelligence lives at `/xyintelligence/`. The display name intentionally differs
from the requested URL spelling. It is an unlisted public page: no link is added
to the homepage, Games catalogue, or CogniVision stage selector. The document
includes `noindex,nofollow`, and the homepage service worker excludes this route.

## One pulse is one trial

The game runs as one continuous stream. Every pulse opens one response window,
shows one new relationship to remember, accepts one intervention, and settles
that intervention together with a relationship from exactly **N trials ago**.
The next pulse opens immediately. Feedback is a short, nonblocking message and
movement animation; there is no separate study, answer, or review round.

At 1-back:

| Pulse | Relationship shown now | Relationship acting at the pulse boundary |
| --- | --- | --- |
| 1 | A | Warm-up: no delayed relationship yet |
| 2 | B | A |
| 3 | C | B |
| 4 | D | C |

At 2-back, A acts on pulse 3 while C is being encoded. The first N pulses keep the
same rhythm and allow practice sends, but are unscored. A session's trial count
includes these warm-up pulses; the default 35-pulse, 1-back session contains 34
scored decisions. There is exactly one action opportunity and one clock per
pulse. Selecting a response does not advance the clock or start another trial.

The player's charge distribution persists across pulses, goal changes, mistakes,
pausing, and restoration. The world is not replaced by a fresh puzzle after each
answer.

## The shared world

There are four reservoirs: Sun, Moon, Leaf, and Wave. They share exactly **six
units of charge**. Each reservoir holds zero to four units.

A selected reservoir sends one unit to its fixed clockwise neighbor:

| Selected reservoir | Intervention |
| --- | --- |
| Sun | Send one from Sun to Moon |
| Moon | Send one from Moon to Leaf |
| Leaf | Send one from Leaf to Wave |
| Wave | Send one from Wave to Sun |
| Hold | Make no intervention; let the remembered flow run |

A send needs a nonempty source and room at its destination. The interface rejects
an impossible send. **Hold is an explicit response.** An unanswered pulse still
allows the world's automatic flow to run, but is recorded as an omission and
cannot earn a correct decision.

At each boundary:

1. Apply the selected clockwise send, or Hold.
2. Retrieve the relationship announced exactly N pulses earlier.
3. Apply the current visible modifier to that remembered relationship.
4. Evaluate its gates against the state after the player's intervention.
5. Execute its transfers in their stated order.
6. Carry the resulting world directly into the next trial.

Every transfer moves the same amount out of one reservoir and into another.
Transfers are limited by the available charge and free destination capacity.
Charge is never created, silently clipped away, or discarded. Even Hold can
produce substantial movement because the remembered relationship still acts.

## A relational grammar

The announced relationship identifies which reservoirs influence which others.
Its roles change throughout the stream. Consecutive announced relationships
never repeat the same effective rule exactly.

| Family | Behavior |
| --- | --- |
| Direct flow | A source transfers one or two units to a destination. |
| Chain | A source transfers to an intermediate reservoir; that reservoir then transfers to another. |
| Gate | A transfer runs only when a third reservoir meets a charge threshold. |
| Conditional reversal | A third reservoir's charge decides which direction a relationship runs. |
| Feedback | A destination returns charge when the preceding transfer leaves it at or above its threshold. |
| Competing flows | One source supplies two destinations in order; the first transfer can leave less for the second. |

A visible pulse modifier uses the remembered direction, reverses it, or doubles
its transfers. Reversal reverses a chain's order and direction. It reverses both
arrows of a split. Doubling changes transfer amounts while preserving capacity
and conservation. Conditional rules and modifiers compose: a conditional
reversal followed by the visible reverse modifier can restore the original
direction.

The four relational levels introduce these families without increasing the
number of reservoirs:

| Level | Families |
| --- | --- |
| 1 · Flow | Direct flows |
| 2 · Chains | Direct flows and chains |
| 3 · Conditions | Direct flows, chains, gates, and conditional reversals |
| 4 · Feedback | Chains, gates, conditional reversals, feedback, and competing flows |

## Planning through a persistent deadline

A goal specifies a future charge balance, such as “Leaf exactly 3 · Moon at most
1.” It remains fixed for its displayed deadline, normally two to four pulses.
The player chooses only the next intervention and must reconsider the remaining
plan as relationships, visible modifiers, and the carried state evolve.

Goal generation starts from the **actual current world**. The exact solver
accepts only goals reachable under every disclosed future scenario. Generation
prefers objectives with constrained first moves and a decision that changes if
the player confuses the remembered relationship with the conspicuous new cue.

A mistaken intervention is not undone, and the target is not changed to excuse
it. If the old goal becomes unreachable, the solver still identifies the best
remaining repair. A new goal is generated from the resulting world when the
current deadline is reached. The generator has a recovery path that shortens a
goal's horizon if necessary; it never substitutes a tautological objective such
as “Sun has at least zero.”

### Independent memory distance and horizon

N ranges from 1 to 5. The planning horizon ranges from 2 to 4 and does not depend
on N. Relationships already announced are definite future events, even when the
player must retrieve them from memory. Future events not yet announced have an
explicit public envelope of two possible relationships. The exact branch is
announced at its normal pulse before it eventually acts.

For example, with 1-back and a three-pulse horizon:

- The current automatic relationship is remembered from the preceding pulse.
- The next automatic relationship is the cue shown on the current pulse.
- The third automatic relationship has two displayed possibilities. Its exact
  branch will be announced on the next pulse, before the player's next action.

The player can prepare for either possibility now, then adapt once the
announcement supplies the missing information.

## Fair contingent planning

The engine's planner receives only the current world, the goal, and the disclosed
forecast. It does not read the session seed or call the actual future-card
selector. An unknown slot contains `cards: [optionA, optionB]` and a `revealAt`
step. The solver branches at **announcement**, before that step's intervention,
rather than waiting until the relationship's later execution. This lets a
future policy use information at precisely the point it becomes available.

The decision objective is lexicographic:

1. Minimize the worst-case distance from the requested balance at the deadline.
2. Among equally good final outcomes, minimize cumulative distance from that
   balance along the way.

This means preserving future reachability takes priority over a superficially
helpful immediate move. When final outcomes tie, bringing the world closer to
balance earlier is preferable. Internally, cost is `terminalDistance * 1000 +
runningDistance`; the multiplier dominates every possible intermediate cost in
the supported horizon. `terminalCost` and `runningCost` are separately exposed.
A goal is reachable when `terminalCost === 0`, even if `bestCost` is positive.

**All equally best legal actions are accepted.** The game does not force answers
to alternate. An action is graded relative to the information available when it
was chosen, not to a later hidden branch. Reaching a goal and choosing a strong
intervention are recorded separately.

## Cadence, controls, and recovery

The default interval is six seconds per pulse, configurable from three to
fifteen seconds. The player can revise the selected intervention until the
boundary. There is no “run a whole plan” button. The guided stream uses the same
continuous timing with a visible remembered link and suggested move.

| Input | Action |
| --- | --- |
| Tap a reservoir or its dock control | Select that reservoir's clockwise send |
| A / F / J / L, or 1 / 2 / 3 / 4 | Select Sun / Moon / Leaf / Wave |
| Space | Select Hold |
| Backspace | Clear the current selection |
| P | Pause or resume |
| Settings or Help | Pause the clock while the dialog is open |

Switching to a hidden browser tab pauses the session. Restored running sessions
open paused with their remaining time retained. A long elapsed-time gap can
settle at most one pulse; it cannot generate a chain of unseen misses. Pausing
does not reveal hidden relationships. The interface supports reduced motion,
light and dark presentation, and optional synthesized transition bells.

## Scoring and practice adaptation

The main accuracy is the percentage of scored pulses with an explicit,
unassisted, equally best intervention. Omissions and assisted pulses do not
count as independent successes. Revealing a remembered relationship marks the
current pulse as assisted. Guided streams are excluded from progression and
practice history.

After a completed ordinary session, automatic progression raises N by one at
75% or higher, lowers it below 35%, and otherwise retains it. N remains within
1–5. Relational level, planning horizon, and pulse speed remain separate choices.
Ending a session early does not change N.

Optional practice focus uses the latest twenty saved session summaries. A
relationship family becomes eligible only after at least **six explicit,
unassisted observations** and an accuracy below 80%. Omissions are excluded
from that evidence. The controller selects among sixteen deterministic candidate
seeds to increase the frequency of the eligible family with the lowest observed
accuracy. It changes the **next session's mix**, never an already announced
relationship or a future envelope during the current game.

These observations do not identify why a response failed. The system does not
infer whether an error came from memory, relational understanding, timing,
attention, or interface use, and does not claim to estimate six independent
cognitive abilities. The seed bias is a practice heuristic, not a diagnosis.

## Modules and API

| File | Responsibility |
| --- | --- |
| `engine.mjs` | Conserved transfers, relational grammar, deterministic cards, contingent search, and goal generation |
| `session.mjs` | The single running-phase stream, exact N-back indexing, timing, choices, deadlines, scoring, and canonical restoration |
| `scene.mjs` | Animated shared reservoir board, charge transitions, and transfer visualization |
| `app.mjs` | UI, controls, coaching, sound, history, and practice seed selection |
| `index.html` / `style.css` | Responsive full-screen composition, dock, dialogs, and themes |

Important engine exports:

- `initialWorld(seed)`, `isValidWorld(world)`, `legalAction(world, action)`.
- `cardAt(seed, index, level)` and `forecastCards(seed, index, level)`.
- `modifierAt(seed, index, level)`.
- `stepWorld(world, action, card, modifier)` returns the next world, intermediate
  world, legality, ordered transfers, and descriptions. `HOLD` is `-1`.
- `evaluateChoices(world, forecast, goal)` returns every action's cost,
  `bestActions`, `bestCost`, `terminalCost`, `runningCost`, and `reachable`.
- `chooseGoal(world, forecast, seed, options)` returns the generated goal, its
  analysis, and counterfactual memory-relevance diagnostics.
- `scoreGoal`, `counterfactualAudit`, and the descriptive presentation helpers.

Important session exports:

- `createSession`, `currentTrial`, `relationAt`, `getForecast`.
- `chooseAction`, `clearAction`, `revealMemory`.
- `settleTrial` / `advance`, `tick`, `pauseSession`, `resumeSession`, `endSession`.
- `summarize`, `serializeSession`, `restoreSession`, and `normalizeSettings`.

A forecast slot contains `cards`, `modifier`, and `revealAt`. The current slot is
always definite. Unknown future slots branch at their announcement step. Session
metadata adds the source index, pulse, and visibility classification.

## Local records

Version-two preferences, session inputs, history, and practice context are stored
under `poi.xytelligence.*.v2`; the existing theme key remains version one. Old
study–puzzle session records are not interpreted as continuous-stream sessions.
Preferences and the latest fifty session summaries remain in the browser.

Restoration saves and replays canonical inputs: seed, settings, actual choices,
assistance, and clock state. It regenerates relationships, goals, carried worlds,
and outcomes instead of trusting supplied score totals or arbitrary saved
worlds. Malformed records are rejected. Storage failure does not prevent play.
The game makes no analytics or remote model calls.

## Verification and limits of the audit

Run the focused automated checks:

```sh
node --check xyintelligence/engine.mjs
node --check xyintelligence/session.mjs
node --check xyintelligence/app.mjs
node --check xyintelligence/scene.mjs
node --test tests/xytelligence-engine.test.cjs tests/xytelligence-session.test.cjs
```

The thirty focused tests cover conservation through thousands of pulses, rule
composition, invalid sends, deterministic cards, exact search against exhaustive
enumeration, contingent information timing, unknown-branch independence, goal
feasibility, uninterrupted one-pulse progression, exact N-back retrieval,
omissions, assistance, deadlines, pause/restore, and progression. One information
fairness fixture is deliberately solvable when a future relationship is
announced early, but impossible when the same information is withheld until its
execution.

A separate deterministic design audit followed 3,100 optimal-path pulses across
all four levels, N=1–5, and horizons 2–4. It generated 1,100 reachable goals with
no horizon shortening. Of those pulses, 73.2% had one best action; 2.7% tied every
legal action. Substituting the conspicuous current cue for the correct N-back
relationship changed the optimal action set on 75.8% of pulses; on 52.4%, the two
sets had no action in common. These are engineering observations from that
sample, not population performance data or guarantees about every future seed.

The same intervention can legitimately remain best on consecutive pulses.
Conditional flows can be dormant. The design requires reassessment as the
world evolves; it does not claim that every pulse requires a different button,
or that memory distinguishes every otherwise tied action. Browser verification
must additionally inspect the live cadence, animations, input, responsive
layouts, and deployment.

Xytelligence is an experimental game designed to engage memory, relational
integration, and prospective control. Scores describe this task. No IQ value,
academic improvement, or transfer to everyday reasoning is established by its
implementation or these checks.

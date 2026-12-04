# Xytelligence — a continuously changing relational field

Xytelligence lives at `/xyintelligence/`, with the requested URL spelling. It is
unlisted from the homepage, Games catalogue, and CogniVision stage selector.
The document carries `noindex,nofollow`; the homepage service worker excludes
this route.

## The defining mechanic

The object is one coupled field with six persistent channels between Sun, Moon,
Leaf, and Wave. Several relationships act simultaneously. Their strengths change
continuously; overlapping routes grow, narrow, reverse, and respond to the
changing charge elsewhere in the object.

This replaces version 3's three separate stage diagrams and three timed unit
transfers. There is no phase counter, discrete stage execution, or decorative
animation pretending to change an otherwise static relationship.

The same temporal field returns as an **echo exactly N trials later**. During
each trial the player observes the current field, remembers earlier behaviour,
and selects one intervention to perform before the remembered echo. The next
trial opens immediately from the carried state.

A concise explanation is:

> Watch how the whole field changes. Remember its behaviour. Shape its return.

There is one response window per trial. A goal lasting two or more trials does
not introduce a second answer round: the player makes a new choice every trial.
The first N trials fill the memory stream and are unscored, but their fields
still evolve and their interventions still affect the world.

## Continuous physics

Four reservoirs share six units of charge. Each holds zero to four. Charge is
fractional; the display shows one decimal place and an analogue level gauge.
All operations conserve the total and respect capacity.

Each field contains four numerical configurations: its opening, two interior
configurations, and closing. The interior configurations are reached at 26% and
74% of the trial. Strengths smoothly interpolate throughout those intervals;
these are interpolation control points, not separate game phases.

A signed channel strength represents direction and influence. Positive flows
from the channel's first object to its second; negative flows back. Reversal
passes through zero. At each instant:

`flow = effective signed strength × source charge × free destination space ÷ 12`

Thus an almost-empty source and an almost-full destination gradually slow their
route. Changes to one reservoir continuously alter the flows of other routes.
Even ordinary fields have state-dependent, interacting relationships.

The engine integrates 120 fixed steps per normalized trial. Every step computes
all proposed flows from the same opening state, then applies their combined
changes simultaneously. There is no arbitrary sequence of edges. The bounded
rate path is mathematically unable to overdraw; an explicit simultaneous supply
and capacity limiter also handles unusually strong custom fields.

The seconds-per-trial setting changes how much observation time is available,
not the physical result. Split elapsed-time updates and a single equivalent
update execute the same logical steps with no end-of-call rounding.

The renderer samples this same numerical field: width comes from effective
strength, flow movement from actual flux, and controller tethers from actual
control influence. Turning off smooth motion does not remove the logical
changes or physical consequences.

## Relationships that change relationships

Higher difficulties add state-dependent control:

| Family | Continuous effect |
| --- | --- |
| Flow | Interdependent routes supply and drain shared reservoirs. |
| Reversal | A changing signed strength passes through zero and reverses. |
| Gate | A third reservoir progressively opens a route. |
| Switch | A third reservoir changes a route's effective direction. |
| Feedback | A receiver regulates and can reverse its own inflow. |

Control is smooth across a displayed threshold band. Its influence fades in
and out with `sin²(π × trial progress)`. This gives full influence halfway
through a trial and zero at either boundary.

The closing base rates of one trial exactly equal the opening rates of the
next. New controller assignments therefore do not create an unexplained visual
or physical discontinuity at the boundary. The chosen intervention and echo
still produce their stated physical consequences there.

The generator retains six channels at every difficulty, with three to six
substantial routes. Eligible condition families vary between fields so a
practice preference can change their exposure. Greater difficulty increases
causal interaction rather than merely multiplying objects.

## Interventions and the continuous stream

A / F / J / L, 1 / 2 / 3 / 4, or touching a reservoir selects a clockwise send:

| Selection | Intervention |
| --- | --- |
| Sun | Send up to one unit to Moon. |
| Moon | Send up to one unit to Leaf. |
| Leaf | Send up to one unit to Wave. |
| Wave | Send up to one unit to Sun. |
| Hold / Space | Make no send; the remembered field still acts. |

Selection can be revised throughout the trial. It commits at the deadline,
after the current live evolution and immediately before the N-back echo.
Sources that are presently empty remain selectable because live flow may fill
them before commitment. A still-blocked send is distinct from deliberate Hold
and cannot earn a correct independent decision. No response is an omission.

The echo can replay the observed trajectory normally, replay time backward
while reversing every flow, or replay at double strength. The modifier is
visible during the decision window. Its conditions respond to the state at
replay time, not to historical reservoir values.

## Why temporal observation matters

Every public pair shares its opening and closing numerical configurations.
The alternatives swap the two interior configurations. A final frame cannot
identify which trajectory occurred.

The evolving field changes a shared state while several routes act. The two
orders can therefore produce different worlds and different best interventions,
even when the closing geometry is identical. Earlier geometry is not retained
as a complete reference chart during ordinary play.

Memory assistance reveals the remembered field's complete ordered numerical
trajectory. It marks the trial as assisted. Session review can also disclose
that information after play.

## Planning and fair uncertainty

Targets normally lie two to four trials ahead. They use visible bands or
upper/lower limits instead of demanding exact hidden fractional values.
Generated bounds align to one decimal place. A tolerance of 0.05 units matches
half a display increment.

The future public envelope contains both possible interior configurations,
the shared opening and closing rates, all six channel strengths, all control
rules and thresholds, interpolation timing, and the flow law. The optional
Look ahead details disclose this complete information. They do not identify
which interior configuration will come first.

The exact planner uses only those disclosed alternatives. A trajectory has one
identity across its future live appearance and later echo; the planner cannot
choose incompatible orders for the same trajectory. Future actions may adapt
after the corresponding field has been observed.

At a current decision, remaining live integration happens before the action.
Already-integrated steps are excluded. Scoring a partially observed trial must
therefore agree with scoring the same trial from its initial state after full
live evolution.

The planner first minimizes worst-case target violation at the deadline. Among
equally good final outcomes it minimizes accumulated distance from the target
along the way. Terminal and running costs are separate fractional quantities;
there is no integer truncation. When the target is reachable, a strong choice must also reach it; an
extra action tolerance cannot excuse a missed achievable band. A 0.05-unit
per-trial running-cost tolerance accepts close planning ties. If the target is
already unreachable, a 0.05-unit terminal tolerance also accepts near-optimal
repairs.

Goal generation verifies reachability from the actual carried state. It probes
attainable limits, checks candidate bands, and gives priority to targets where
a greedy immediate move is rejected by forward planning when such targets are
available. It also prefers targets where recalling a different field or a
different temporal order changes the best choice. This does not imply every
trial has one unique answer or every error makes a goal irrecoverable.

The field's transfer rate is deliberately bounded to preserve the consequences
of earlier interventions. Rapid mixing would let a later action repair almost
anything and make the apparent planning task largely greedy.

Physical search trees are built once and scored against multiple candidate
targets. The engine uses full numerical states and unambiguous cache keys;
rendering does not run the planner every frame. Existing targets remain fixed
after mistakes, and the next action is graded as the best available repair.

## Controls, persistence, and progression

Backspace clears a selection. P pauses or resumes. Opening Help or Settings,
or hiding the browser tab, pauses the stream. Saved sessions restore paused,
including selected intervention, partial field evolution, and remaining time.
Canonical replay reconstructs worlds and scores from the seed, settings, and
inputs. A long elapsed gap may settle at most one trial; it cannot create a
chain of unseen omissions.

The default is 1-back, Conditions difficulty, a two-trial horizon, twelve seconds
per trial, and 35 trials. Settings support N=1–5, four relational levels,
horizons of two to four, and six to twenty-four seconds per trial.

Independent accuracy raises N after a completed session at 75% or above,
lowers it below 35%, and otherwise retains it. Ending early and guided play do
not alter N. Reasoning difficulty, horizon, and duration remain separate choices.
Practice focus is an exposure heuristic based on observed decisions, not a
diagnosis of a cognitive weakness. Records stay in browser-local storage.

## Source contracts

- `sampleField(world, field, progress, modifier)` returns the six current links,
  signed effective strengths, actual signed fluxes, controller influence, and
  four instantaneous state velocities.
- `advanceField(world, field, fromStep, toStep, modifier)` integrates the fixed
  logical steps and returns the world and aggregate transfers.
- `applyProgramme` applies a complete field, or the suffix identified by
  `field.startStep`. Underlying identity excludes that execution offset.
- `stepWorld` performs one selected intervention before the field echo.
- `evaluateChoices` performs exact contingent planning with correlated identities.
- `chooseGoal` / `makeGoal` construct a verified future target.
- `describeForecastDetails(cards)` discloses the complete public possibilities;
  `{ordered:true}` reveals an actual remembered order for assisted play only.
- `session.mjs` owns time, trial boundaries, goals, n-back distance, and recovery.
- `scene.mjs` owns the large connected object and its meaningful visual mappings.

Engine and session tests cover continuous intermediate evolution, conservation,
simultaneous flows, controllers, exact chunked replay, endpoint continuity,
temporal-order effects, independent exhaustive planning comparisons, correlated
uncertainty, target precision, real forward-planning counterexamples, scoring,
and persistence.

## Scope of the training claim

This game exercises observation, relational memory, and planning within its own
environment. This implementation does not establish improvements in general
intelligence, A-level performance, everyday planning, or clinical outcomes.
Those remain hypotheses requiring independent outcome measures.

# Xytelligence — a live relational object

Xytelligence lives at `/xyintelligence/`, with the requested URL spelling. It is
unlisted from the homepage, Games catalogue, and CogniVision stage selector. Its
document carries `noindex,nofollow`; the homepage service worker excludes this
route.

## The defining change

The relationships themselves change **during a trial**. Each observed programme
contains three ordered relational stages. Those stages physically change the
same carried world while the response window remains open. The graph shows the
currently unfolding stage; the earlier stages are not left as a reference chart.

That programme returns as an **echo N trials later**. The player's one selected
intervention happens immediately before the remembered echo. The next trial
starts from the world that those events created.

A concise explanation is:

> Watch it act now. It returns N trials later. Choose one move before the return.

There is one response window per trial, with no separate study, answer, or
feedback round. The first N trials fill the memory stream, but their live stages
still act and the player can still intervene. They are excluded from scoring.

## Within a trial

The three visual stages begin at progress 0%, 32%, and 64%. Their actual transfers
settle at 24%, 56%, and 88%. This leaves each stage time to become readable before
it acts. The scene interpolates the relational geometry continuously between
these meaningful states. It does not advance the simulation itself.

At the trial boundary:

1. Finish any remaining live events, once each.
2. Apply the player's selected send, or explicit Hold.
3. Execute the entire programme observed exactly N trials earlier, in order.
4. Record the decision and any goal deadline.
5. Open the next trial immediately, retaining the resulting world.

The input window stays open while live stages execute. The player can revise the
selection throughout the trial. Selecting an empty reservoir is allowed because
a later live event may fill it before commitment. The send's physical validity
is evaluated at the boundary. A send that is still blocked is not silently
credited as Hold.

## One shared world

Four reservoirs—Sun, Moon, Leaf, and Wave—share exactly six units. Each holds zero
to four. Every operation conserves charge and respects capacity. There are no
hidden resets after errors, live stage changes, goal changes, or pauses.

The intervention is intentionally simple:

| Selection | Boundary intervention |
| --- | --- |
| Sun | Send one unit to Moon |
| Moon | Send one unit to Leaf |
| Leaf | Send one unit to Wave |
| Wave | Send one unit to Sun |
| Hold | Make no send; the remembered programme still acts |

The causal programme is not restricted to those clockwise routes. Its relations
can connect other reservoirs, depend on a third reservoir, reverse direction,
compete for limited charge, or trigger further transfers.

## The relational grammar

| Stage family | Effect |
| --- | --- |
| Direct flow | Transfer one or two units between two reservoirs. |
| Chain | Transfer through an intermediate reservoir in stated order. |
| Gate | Transfer only if a third reservoir meets a threshold. |
| Conditional reversal | A third reservoir determines a relation's direction. |
| Feedback | A transfer can cause its receiver to send charge back. |
| Competing flows | Supply two destinations in order from the same source. |

The generator deliberately makes the first live stage affect a source or
controller needed by the second. This makes order potentially consequential.
Higher levels combine these operations while retaining the same four objects.

A visible echo modifier uses the remembered programme as observed, reverses its
**whole order and every direction**, or doubles transfer amounts. Gates are
evaluated against the state at their actual point of execution. A gate can
therefore change because an earlier stage altered its controller.

## Why a final snapshot is insufficient

Every public possibility pair contains the same three stages. Its alternatives
swap the first two stages and share the same final stage:

- First → second → closing stage.
- Second → first → the same closing stage.

The last visible relationship therefore cannot identify the observed programme.
For a concrete fixture, begin at Sun 2, Moon 0, Leaf 1, Wave 3:

1. Sun sends Moon 2.
2. Moon sends Leaf 2.
3. Wave sends Sun 1.

This produces `[1, 0, 3, 2]`. Swapping the first two stages produces `[1, 2, 1, 2]`,
although the closing Wave-to-Sun relationship is identical. Under a Leaf-equals-2
goal, those two recalled orders require different best interventions.

Ordinary play shows the current stage, not a permanent full programme transcript.
Assisted play and after-session review may disclose the ordered programme and
are distinguished from independent performance.

## Planning and disclosed uncertainty

Goals describe a future charge balance, with a deadline normally two to four
trials ahead. The same goal persists through those trials. The player chooses
only the next intervention, reconsidering the remaining plan as the world and
observed information change.

Memory distance and planning horizon are independent. The default is 1-back,
Chains difficulty, a two-trial horizon, nine seconds per trial, and 35 trials.
Settings support N=1–5, four relational levels, horizons of two to four, and
six to twenty-four seconds per trial.

The future live programme's **unordered relation set** is disclosed, including
which stage closes it. The first two stages can occur in either order. The
solver considers both alternatives; the actual order is learned from the live
object before that future trial's intervention. It never uses the hidden actual
branch to grade an earlier choice.

A programme has one identity across its live appearance and later echo. If the
future live programme takes one order, its later echo must use that same order.
The planner does not independently randomize those two occurrences or invent
impossible combinations.

For one trial, the conceptual transition is:

`carried world → current live programme → intervention → N-back echo → next world`

During the current trial, already executed live stages are removed from the
forecast. Re-evaluating the current choice therefore does not apply them twice.

## Exact decision scoring

The planner performs finite contingent search over the conserved charge world.
Each future action can depend on the programme order observed before that action.

It first minimizes the worst-case distance from the target at its deadline.
Among equally good final outcomes, it minimizes cumulative distance from the
balance along the way. Internally this is `terminalDistance * 1000 +
runningDistance`; terminal and running costs are reported separately.

All equally best legal actions are accepted. Selecting the same action twice
can be appropriate; the game does not force arbitrary button alternation.
Explicit Hold is a legitimate intervention. An unanswered trial is an omission,
which physically holds but cannot earn an independent correct decision.

Goal generation starts from the actual carried world, including its remaining
live programme. It accepts only reachable objectives under the public future
alternatives. It prefers targets where remembering the right programme and its
temporal order change the best action. If an earlier error makes the existing
goal unreachable, the target stays fixed and the next choice is graded on the
best available repair. New goals begin only at the old deadline.

## Recovery, controls, and records

A / F / J / L (or 1 / 2 / 3 / 4) select Sun / Moon / Leaf / Wave. Space selects
Hold, Backspace clears selection, and P pauses or resumes. Touch controls and the
large reservoirs offer the same actions.

Opening Help or Settings pauses play. Hiding the browser tab pauses it. Saved
sessions replay canonical inputs and restore paused, including partially
completed live stages, remaining time, and selected intervention. A long elapsed
gap may complete at most one trial; it cannot create a chain of unseen misses.

Reduced motion disables optional decorative movement and smoothing. It does not
remove the semantic stage changes or their physical effects.

Independent scored accuracy raises N after a completed session at 75% or above,
lowers it below 35%, and otherwise retains it, bounded to 1–5. Ending early and
guided play do not change N. Relational level, horizon, and speed remain separate
choices.

Practice focus uses observed unassisted explicit decisions in the component
relation families. It can emphasize a weaker family in a later session, after
sufficient observations. This is a practice heuristic, not a diagnosis of a
particular cognitive deficit. Browser-local records contain no account identity
or server submission.

## Source contracts

- `engine.mjs`: deterministic programme generation, physical transitions,
  semantic graph links, exact correlated planning, target generation.
- `session.mjs`: within-trial event clock, continuous boundaries, n-back queue,
  canonical persistence, summaries.
- `scene.mjs`: large morphing causal graph and actual transfer animation.
- `app.mjs`: controls, rendering, assistance, feedback, history, and settings.
- `tests/xytelligence-engine.test.cjs`: conserved transitions, programme order,
  public uncertainty and shared live/echo identities, exact planning, goals.
- `tests/xytelligence-session.test.cjs`: timing, exactly-once live events,
  boundaries, scoring, pause/restore, canonical replay.

`cardAt` returns `{kind:'programme', id, index, stages:[stage,stage,stage]}`.
`forecastCards` returns its two public possible orders. `describeStage` describes
one stage; whole-programme descriptions are for assistance and review.

`applyProgramme(world, programme, modifier)` executes without an intervention.
`stepWorld(world, action, programme, modifier)` executes the intervention once,
then the ordered programme. Both accept a single stage for simple fixtures.

`stageLinks(world, stage, modifier)` returns structural edges even when blocked.
Each includes `from`, `to`, requested `amount`, transferable `actual`, `open`,
`enabled`, operation `kind`, and `order`; controller, threshold, reversal, and
blocking details are included where relevant. Rendering can therefore show the
same conditions used by physical simulation.

A forecast slot contains `liveCards` and `liveId` before the action, `cards` and
`echoId` after it, plus the echo modifier and reveal timing. Repeated IDs share
one unknown order. Current `liveCards` contains only the unexecuted suffix.

## Scope of the training claim

This is a procedural relational-memory and planning game. It exercises those
operations within its own environment. Improvements in general intelligence,
A-level performance, everyday planning, or clinical outcomes have not been
established by this implementation. The live object is a design hypothesis that
can be studied with independent outcome measures.

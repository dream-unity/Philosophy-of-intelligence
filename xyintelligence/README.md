# Xytelligence

Xytelligence is an experimental relational n-back planning game at
`/xyintelligence/`. The display name intentionally differs from the requested
URL spelling. The page is reached directly and is not added to the homepage,
Games catalogue, or CogniVision stage selector. Its document includes
`noindex,nofollow`. This is an unlisted public route, not an authentication
boundary.

The visual reference is N-tropy's warm, uncluttered full-screen interface: a
large central interaction area, a compact status header, clearly labelled
settings, and a floating control dock. Xytelligence uses its own planning
mechanic rather than N-tropy's position, colour, scene, or sound comparisons.

## What the player does

1. Study a small system of relationships. Each node has a name, symbol, and
   colour; these identities have no permanent causal role.
2. Remember the original relationships while intervening briefings appear.
3. Retrieve the system from exactly **n briefings earlier**.
4. Apply one explicitly shown rule change. All other rules from that earlier
   system still apply.
5. Enter an ordered sequence of node activations, then run the complete plan.
6. Review the consequences and continue to the next briefing.

This is an n-back **retrieval-and-application** variant. There is no separate
match/non-match button. The remembered information determines which present
plan reaches the goal.

### Exact lag and warm-up

Each tick introduces a new briefing. Once there is sufficient history, that
tick also asks the player to solve the changed mission introduced n ticks ago.
For 2-back:

| Tick | New briefing | Changed mission to solve |
| --- | --- | --- |
| 1 | A | Warm-up |
| 2 | B | Warm-up |
| 3 | C | A |
| 4 | D | B |
| 5 | E | C |

The first n briefings are unscored. The configured session length counts scored
missions; the stream therefore contains n additional preparation briefings.
The final n newly studied systems are not separately scored after the session
ends, as with a bounded n-back stream.

## Activation rules

All activation requirements are checked against the state **before** the action.
If they are met, the action switches its specified targets off and lights its
own node. Effects happen immediately and persist until another action changes
them.

| Rule | Exact meaning |
| --- | --- |
| Needs Sun | Sun must already be lit. |
| Needs Sun and Leaf | Every named prerequisite must already be lit. |
| Needs Sun or Leaf | At least one named alternative must already be lit. |
| Moon must be off | The action is blocked while Moon is lit. |
| Switches Leaf off | A successful activation extinguishes Leaf. |

An already lit node cannot be activated again. A node that was switched off can
be activated again if its requirements are satisfied. Plans can therefore
contain the same node more than once.

Each activation uses one action. The visible allowance is the shortest possible
number of actions for that mission, computed by an exact solver. Any plan that
meets all goals within that allowance succeeds; the player is not required to
copy one particular solver-produced sequence. Some goals require several nodes
lit together or another node off at the end.

During planning, the interface does not simulate queued actions or expose which
choices are legal. Undo and Clear edit the proposed sequence before commitment.
Feedback runs after submission and explains the first failed action or unmet
goal. A shortest example plan is shown after an unsuccessful attempt.

## Guided example

The untimed example uses four rules:

- Sun can be lit immediately.
- Leaf needs Sun.
- Wave needs Sun; lighting Wave switches Leaf off.
- Star originally needs Leaf.

The original plan is **Sun, Leaf, Star**. The changed rule says that Star needs
**both Leaf and Wave**. The new successful plan is **Sun, Wave, Leaf, Star**.

**Sun, Leaf, Wave, Star** fails: Wave extinguishes Leaf, leaving Star without
one of its requirements. The example uses the same simulator as normal play.
Tutorial outcomes do not enter session statistics.

## Difficulty and timing

Memory distance and reasoning difficulty are independent settings.

| Reasoning level | System size and relationships |
| --- | --- |
| 1 | Four nodes and changing prerequisites. |
| 2 | Five nodes, shared requirements, and actions that switch other nodes off. |
| 3 | Six nodes, alternative prerequisites, blocking, and side effects. |
| 4 | Seven nodes, mixed conditions, joint objectives, and competing dependencies. |

N ranges from 1 to 5. The default is 1-back, reasoning level 1, twelve scored
missions, twelve seconds per briefing, and forty-five seconds to plan.
Automatic advance is enabled by default. Reviews last six seconds.

The player can use self-paced play by disabling automatic advance, or leave
briefings and reviews automatic while choosing an untimed planning phase.
Planning timeout submits the entered sequence, including an empty sequence.
Opening a guide or settings pauses the session. Switching to another browser
tab pauses it too. A restored active session resumes in a paused state with its
remaining time retained.

### Controls

| Input | Action |
| --- | --- |
| Tap or click a node | Append that node to the plan. |
| Keys 1–7 | Append the node with that displayed key number. |
| Enter | Run the plan or continue, when not activating a focused control. |
| Backspace | Undo the latest proposed action. |
| Delete | Clear the proposed plan. |
| P | Pause or resume. |
| Sound control | Enable or mute synthesized transition bells. |
| Theme control | Switch between light and dark presentation. |

Keyboard numbers refer to the displayed ordering of this board, not the
engine's permanent IDs. Standard keyboard activation remains available for
focused buttons and links.

## Scoring and progression

The main score is the percentage of scored missions solved independently.
Using **Show earlier rules** marks the current mission as assisted. Assisted
goals remain visible in the results but do not count as independent successes.

After a complete session, automatic progression changes the next session's N:

- At least 75% independent success: increase N by one.
- Below 35%: decrease N by one.
- Otherwise: retain N.

N remains within 1–5. Reasoning difficulty does not change automatically. Ending
a session early retains completed responses without changing N. An unfinished
mission is not graded by the End session action.

The results include a review of each mission's changed rule, submitted plan,
outcome, full revised rules, and a shortest successful sequence. The game does
not infer a specific cognitive diagnosis from an error and does not assign IQ
values to levels or scores.

## Generator and solver

`engine.mjs` is a pure deterministic module. A seed generates an original
activation system and one changed version. Node identities are shuffled among
causal roles; generation varies the dependencies and effects themselves.

For each candidate, a breadth-first search over the finite set of lit/unlit
states verifies the original and revised solutions. Candidate mutations are
rejected if they leave the original best plan optimal, if the changed action
does not participate in the revised solution, or if the solution has no
remaining memory-relevant relationship. Bounded generation has a known-valid
construction as its fallback.

The original best sequence must fail under the new rule or exceed the revised
move allowance. The first action can remain useful while later steps need to
change. The generator does not force alternating answers.

`session.mjs` derives an independent deterministic seed for every briefing from
the session seed and index. The exact n-back index is therefore stable across
pausing, reviewing, and restoring. Stimuli do not depend on the player's
responses. The session module deliberately does not validate actions during
queue entry, avoiding feedback that would reveal hidden relationships.

## Files

| File | Responsibility |
| --- | --- |
| `index.html` | Page structure, dialogs, and controls. |
| `style.css` | Responsive layout, themes, board, and control styling. |
| `app.mjs` | Rendering, input, sound, tutorial, playback, and persistence. |
| `engine.mjs` | Rule descriptions, activation, exact search, and generation. |
| `session.mjs` | N-back indexing, timing, queueing, scoring, and restoration. |

The route uses ordinary directory-index hosting and ES modules. The homepage's
service worker excludes `/xyintelligence/`, so it does not substitute the
homepage or apply the homepage asset cache to this game.

## Local data

No account is required. Preferences and game records remain in the browser's
local storage for this origin:

| Key | Contents |
| --- | --- |
| `poi.xytelligence.settings.v1` | Selected memory, difficulty, timing, and sound preferences. |
| `poi.xytelligence.session.v1` | Session seed, phase, remaining time, plan, and response records. |
| `poi.xytelligence.results.v1` | The most recent fifty session summaries. |
| `poi.xytelligence.theme.v1` | Theme preference. |

Restoration regenerates missions and recomputes outcomes from the recorded
inputs. It does not trust saved score totals or supplied board data. Malformed
or incompatible records are rejected. Storage failures do not prevent play and
are reported in the interface. The game has no analytics or remote model calls;
bells are synthesized locally with Web Audio.

## Verification

Run the focused automated checks from the repository root:

```sh
node --check xyintelligence/engine.mjs
node --check xyintelligence/session.mjs
node --check xyintelligence/app.mjs
node --test tests/xytelligence-engine.test.cjs tests/xytelligence-session.test.cjs
```

Engine tests cover the worked example, exact activation semantics, shortest
plans, relighting, unreachable goals, determinism, non-mutation, invalid plans,
and hundreds of generated missions across all levels. Structural tests check
that advanced pools include different dependency configurations, alternatives,
blocking, side effects, and multiple goal conditions.

Session tests cover exact lag and warm-up, grading, independent versus assisted
success, automatic progression, timeouts, pause-safe clocks, and canonical
restoration. Browser checks must additionally examine actual interactions,
dialog behaviour, the tutorial, responsive layouts, and the deployed route.

## Scope of claims

Xytelligence is designed to require memory retrieval, integration of
relationships, and prospective planning within the game. Its scores report
performance on those generated missions. The game has not been validated as a
measure of general intelligence or as a method for improving academic or
everyday performance outside the task.

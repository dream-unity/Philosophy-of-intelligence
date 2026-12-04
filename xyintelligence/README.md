# Xytelligence

Xytelligence is an unlisted continuous relational n-back task at `/xyintelligence/`.

## Core Design

Every trial is one unified response window combining:
- **Present observation**: four reservoirs share six conserved units of charge (`0` to `4` each) across six persistent channels that continuously evolve through opening, early peak (26%), late peak (74%), and closing configurations—including gates, inhibitors, conditional switches, feedback loops, higher-order meta-rules, within-trial control migration (`handoffTo`), and enable/inhibit polarity morphing (`morphToKind`).
- **Past retrieval (N-back)**: at the trial boundary, the complete evolving pattern from `N` trials earlier returns as an echo (possibly reversed in time and direction, or doubled in strength), rendered via a non-blocking causal ripple while the next trial immediately opens.
- **Future planning & overlapping commitments**: targets persist across `2–4` trials with optional ongoing reserve constraints (`Keep X ≥ floor`) and overlapping binding commitments (the approaching target is disclosed before the current one finishes and promotes without adapting away poor preparation).
- **Interventions**: clockwise transfers (`A`, `F`, `J`, `L`), deliberate `Hold` (`Space`), and cooldown-limited `Anchor` (`E`, dampening the returning echo to 0.45× and neutralizing `reverse`/`double` surges).

## Architecture

- `xyintelligence/engine.mjs` — Deterministic continuous-field integrator (`120` fixed steps/trial), relational families (`flow`, `reversal`, `gate`, `inhibitor`, `switch`, `feedback`, `hierarchy`, `migration`, `morph`), `STABILIZE` / `Anchor` semantics, ongoing constraints, live role inference (`inferElementRoles`), exact contingent minimax planner (`evaluateChoices`), counterfactual error diagnosis (`diagnoseDecision`), and guided strategic contrast (`explainContrast`).
- `xyintelligence/session.mjs` — Single-loop session clock, overlapping binding commitment promotion, 6 independent difficulty dimensions, objective-aligned scoring, multidimensional practice recommender, and canonical v4 save/restore.
- `xyintelligence/scene.mjs` — Unified SVG/HTML living relational object with continuity motifs, dynamic functional role badges, migrating control tethers, morphing gate/inhibitor apertures, player plan pinning (`Shift+Click` / right-click), and non-blocking causal ripples.
- `xyintelligence/app.mjs` — UI orchestration, dual themes, live HUD, guided contrast coaching, and simulation-faithful 5-stage post-session board inspection.

## Scientific Scope

Scores, error diagnostics, and practice recommendations describe within-task behavioral patterns only and make no claim of proven general intelligence gains or academic transfer.

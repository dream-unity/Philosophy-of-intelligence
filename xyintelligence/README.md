# Xytelligence

Experimental continuous relational n-back module at `/xyintelligence/`. Kept unlisted from the homepage, `/games/`, and `/cognivision/` (`noindex,nofollow`) during active development.

## Core Design

Xytelligence integrates **past** (N-back retrieval of evolving relational transformations), **present** (continuous within-trial relational morphing across six coupled channels), and **future** (multi-trial contingent planning and active intervention) inside one continuous trial rhythm.

### Relational Physics (`engine.mjs`)
- **Conserved state**: Four reservoirs (`Sun`, `Moon`, `Leaf`, `Wave`) share `6` conserved units of fractional charge (`0–4` capacity each), integrated over `120` fixed steps per normalized trial.
- **Continuous within-trial evolution**: All six pairwise channels interpolate smoothly across Opening (`0%`) → Early peak (`26%`) → Late peak (`74%`) → Closing (`100%`). Adjacent trials share boundary base rates while controller influence follows `sin²(π·p)` so transitions remain physically continuous.
- **Relational operations**:
  - `flow` — simultaneous proportional charge transfer (`signedStrength × source × freeSpace / 12`)
  - `reversal` — continuous sign inversion through zero within a single trial
  - `gate` — a controller reservoir smoothly opens a channel as its charge rises
  - `inhibitor` — a controller reservoir smoothly clamps/suppresses a channel as its charge rises
  - `switch` — a controller reservoir smoothly reverses another channel's direction through zero
  - `feedback` — a receiving reservoir self-regulates its own incoming channel
  - `hierarchy` (meta-rule) — a distinct `metaController` reservoir continuously inverts (`invert`) or overrides (`dampen`) how a lower-order controller governs its channel
- **Planning & Target Selection**: Exact contingent search over disclosed future alternatives (never leaking hidden interior order). Target selection scores candidates for forward non-myopic planning, N-back memory relevance, within-trial temporal order sensitivity, resistance to static endpoint snapshots, and fresh strategic reevaluation.
- **Counterfactual Decision Diagnostics**: `diagnoseDecision()` compares suboptimal choices against myopic, memory-lure, swapped-order, endpoint-snapshot, bare-flow (higher-order miss), and prior-move persistence models.

### Multidimensional Adaptation (`session.mjs`)
Six dimensions can be configured independently while preserving v4 save compatibility:
1. **Temporal memory** (`1–5`-back)
2. **Relational depth** (`1` Flow · `2` Chains & reversals · `3` Gates, inhibitors & switches · `4` Feedback & hierarchy)
3. **Planning horizon** (`2–4` pulses ahead)
4. **Relational breadth** (`1–4`, active coupled channels)
5. **Strategic flexibility** (`1–3`, reversal & modifier intensity)
6. **Uncertainty management** (`1–3`, disclosed next pulse vs. paired future alternatives)

Guided and memory-assisted trials remain strictly separated from independent accuracy, N progression, and evidence-based practice focus.

### Presentation & Interface (`index.html`, `style.css`, `scene.mjs`, `app.mjs`)
- **Unobstructed opening screen**: Displays the full-scale living relational sculpture with a single centered `Play` control; settings live in Settings, and visual legend/rules/guided practice live in Help.
- **Unified living object**: Distinct visual encodings for flow width, directional chevrons, reversal inflection rings, gate apertures, crimson inhibitor clamps, rotating switch diamonds, feedback loops, and dotted gold meta-rule tethers; reservoirs feature 1-unit graduation ticks, dual-encoded target bands, hover send previews, and boundary net-delta pulses.
- **Post-session inspection**: Review any scored trial directly on the board (`Start → After live → After echo`) alongside counterfactual error evidence.

## Scientific Honesty

Task scores, diagnostic tags, and practice focus reflect observed behaviour **within Xytelligence** only. This implementation does not claim proven general intelligence (IQ) gains, academic exam transfer, or clinical outcomes.

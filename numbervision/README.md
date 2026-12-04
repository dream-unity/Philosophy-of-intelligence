# NumberVision

Stage 2 of the CogniVision suite, at `/cognivision/numbervision/`.

NumberVision pairs single-response N-back memory (1–12-back) with a **12-level multi-order relational reasoning engine**, where **every single level contains over 1,000 mathematically distinct, uniquely inferable patterns** to eliminate practice effects.

## Twelve Relational Levels (1,000+ Distinct Patterns Each)

| Level | Focus | Terms | Distinct Playable Patterns |
|---:|---|---:|---:|
| 1 | **Tiny step shapes** (Age 5+, positive 1–12, steps 0–3, visual block towers, high-contrast non-matches) | 5 | 2,371 |
| 2 | **Small two-step rhythms** (positive 1–99, +/− only) | 5 | 1,224 |
| 3 | **Mixed two-step cycles** (signed +, −, ×2..4, ÷2..4) | 5 | 2,018 |
| 4 | **Three-step cycles** (asymmetric 3-op mixed cycles) | 7 | > 39,000 |
| 5 | **Four-step cycles** (primitive 4-op mixed cycles) | 9 | > 610,000 |
| 6 | **Changing steps (2nd-order)** (meta-drift, scaling, alternating drift, mixed meta-cycle; invariant across start & opening gap) | 6 | 1,461 |
| 7 | **Two-term recurrences** (`xₙ = w₁·xₙ₋₁ + w₂·xₙ₋₂ + c`, exact rank-3 verified) | 7 | 1,312 |
| 8 | **Interleaved dual streams** (independent odd/even channels) | 8 | 1,406 |
| 9 | **State-gated conditional rules** (value-dependent sign/parity IF/ELSE branching, non-alternating) | 8 | 1,194 |
| 10 | **Coupled cross-stream systems** (`B→A`, `A→B`, and mutual `A↔B` feedback) | 8 | 1,732 |
| 11 | **Higher-order dual dynamics** (interleaved 2nd-order accelerating & steady streams) | 10 | 1,896 |
| 12 | **Pure structural isomorphism** (100% parameter-free qualitative causal architectures across dual, coupled, and 4-step symbolic schemas) | 10 | 1,024 |

## Architecture

- `relational-core.mjs`, `relational-high.mjs`, `relational-apex.mjs`, `relational.mjs`: zero-trust 12-level relational engine.
- `engine.mjs` & `legacy-engine-v1.mjs`: unified engine preserving exact replay for legacy saved sessions (`generatorVersion` 1 and 2).
- `nback.mjs`: deterministic 1–12-back scheduler with jittered anti-counting match blocks, universal wrong-distance lures, targeted near-misses, timed/self-paced modes, and Signal-Detection Theory diagnostics (`d'`, criterion `c`, lure profile).
- `examples.mjs`: 36 live-verified worked comparisons (Match, Close Lure, Distinct non-match across Levels 1–12).
- `game.mjs`, `game.css`, `../cognivision/numbervision/index.html`: responsive UI with Level 1 visual block towers, presets, and full session persistence.

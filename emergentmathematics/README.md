# Emergent Mathematics

An unlisted mathematics game extracted from the existing website's `/emergent-mathematics/` page. Its intended destination for this dedicated repository is `/emergentmathematics/`; see the [repository README](https://github.com/dream-unity/Emergent-mathematics#readme) for publication and integration status. A player observes a changing model, reconstructs its reasoning from jumbled operations, and progressively works without supplied steps. The website page should stay absent from the homepage, main navigation and games listing.

## Curriculum and scope

The explicit reference is Cambridge International Mathematics **9709** and Further Mathematics **9231**, **2026–2027**. The learner's actual examination board and paper entry remain a choice, not an assumption. The default is **Explore every Mathematics component**, a collection broader than one valid examination entry.

The catalogue includes all **38 Mathematics sections** across Pure 1, AS-only Pure 2, Pure 3, Mechanics, Statistics 1 and Statistics 2, plus all **24 Further Mathematics sections** across Further Pure 1 and 2, Further Mechanics and Further Probability & Statistics. Every declared practice objective has an executable exercise mapping. The original 20 scenario families remain available alongside the extension packs.

Further Mathematics is an optional, separate course with separate progress. Full Mathematics routes use P1/P3/S1 with either Mechanics or S2. P1/P2 is an AS-only route and cannot be carried forward to full Cambridge A level. The full Further route includes all four Further papers; the two supported AS Further routes use FP1 with either Further Mechanics or Further Statistics. Selecting an exercise or prerequisite within a route preserves that route. Shared P2/P3 exercises use the selected route's display section and prerequisites.

This is an original practice bank. It does not reproduce official examination questions, exhaust every possible problem, mark unrestricted written proofs, award a qualification or predict a grade. Use unfamiliar written questions, externally reviewed methods and complete past papers to assess examination readiness. No cognitive or clinical benefit is claimed.

Detailed mappings and evidence:

- [Release and coverage audit](CURRICULUM_AND_RELEASE_AUDIT.md)
- [Complete objective-to-variant checklist](CURRICULUM_CHECKLIST.csv)
- [Pure Mathematics coverage audit](PURE_COVERAGE_AUDIT.md)
- [Applied Mathematics coverage audit](APPLIED_COVERAGE.md)
- [Further Mathematics coverage audit](FURTHER_COVERAGE.md)
- [Content authoring contract](CONTENT_AUTHORING.md)

## How the learning progression works

1. **Order all the steps:** reconstruct the dependency relationships using every supplied card.
2. **Choose the right steps:** identify mathematically meaningful misconceptions and leave them behind.
3. **Fill a missing value:** reconstruct the operations and calculate the requested blank; worked numerical calculations are concealed.
4. **Solve without cards:** produce a method, enter numerical results or expressions, and compare the reasoning afterwards.

Automatic progression requires three distinct first-attempt, unassisted cases at the chosen numerical setting or above in each preceding stage, with at least two named variants where available. A player can choose any support mode directly. Fresh scenarios balance different reasoning variants rather than merely changing numbers. Numerical settings vary coefficients only where a generator supports that variation; some variants deliberately use common ranges. They are not grades or a calibrated difficulty scale.

Independent mixed review draws from the active course route, removes cards and hides subject and question-type labels until settlement. It has no timer. Stories and mathematical givens remain visible. Prerequisite links support revisiting earlier material without locking the player out of an exercise.

Numerical checks do not prove a written argument. Tasks requiring proofs, sketches, exact symbolic reasoning, model justification or statistical interpretation have review criteria and a separate written outcome. Self-review is explicitly labelled as self-review. Correct first-attempt numerical answers, later corrections, hints, solution reveals, skipped work and written work are distinguished.

The progress catalogue separates practice availability from learner evidence. Repeated independent checks require distinct cases, multiple question types, separate learner-local calendar days and a successful mixed-review case. This status is not a mastery certificate. Original aggregate progress is retained, without inventing missing case-level records. New work in the original families now has conservative objective mappings.

Progress and settings use browser-local storage. Each family keeps a bounded 300-record history, retaining actual evidence of completed support stages so long-term independent practice does not reset a learner to the initial stage. Session history is bounded at 100 entries. Working notes belong to the current scenario; they are not a permanent notebook. Downloads provide the progress record as JSON and a syllabus checklist as CSV, with counts based on variants that actually practise each objective.

## Maintained source structure

| File | Responsibility |
| --- | --- |
| `content-kit.js` | Shared exercise, answer, scene and numerical helpers. |
| `content.js` | Original 20 families, reproducible generation, pack registration and per-variant objective metadata. |
| `content-pure.js` | Ordinary Pure 1, Pure 2 and Pure 3. |
| `content-applied.js` | Ordinary Mechanics, Statistics 1 and Statistics 2. |
| `content-further.js` | All four Further Mathematics components. |
| `curriculum.js` | Routes, variant eligibility, coverage and evidence rules. |
| `engine.js` | Strict expression parsing, answer tolerances and dependency-aware reasoning checks. |
| `scenes.js` | Canvas diagrams, mathematical scans and legacy physical models. |
| `game.js` | Interaction, selection, feedback, storage, progress and exports. |
| `game.css` / `index.html` | Responsive interface and ordered release references. |

`EMContent.generate(topicId, level, seed, variant)` is reproducible. Every problem supplies known information, a question, assumptions, a mathematically justified dependency graph, corrective distractors, answer tolerances, worked reasoning and a changing mathematical model. The engine accepts any valid topological ordering, including independent steps in either order; it rejects a false card or a step before its prerequisites. The shuffled bank is prevented from accidentally appearing as a complete valid explanation.

Input accepts numbers and strict expressions including fractions, powers, `sqrt`, `cbrt`, `pi`, trigonometric/inverse-trigonometric functions in radians, hyperbolic/inverse-hyperbolic functions, and `fact(n)` for nonnegative integer n up to 170. It does not evaluate arbitrary JavaScript. Numerical fields state the precision. Coefficient questions state the requested form, domain, branch and basis convention where needed.

## Mathematical scenes and references

The 20 original physical and abstract scenes remain: motion, flow, angular change, sequences, decay, independent vector paths, forces and collisions, distributions and root searches. Expanded subjects also use full-canvas mathematical graphs and changing structures. A graph scan need not represent physical time; its axis labels state the actual variable.

Curves follow the supplied model. Declared discontinuities break the plotted path. Restricted functions remain undefined outside their domain; readouts never replace an undefined value with zero. Discrete bounds sample integer support so narrow probability peaks remain visible. New exact readouts are concealed until settlement, preventing the moving display from supplying an answer. Spatial projections disclose omitted dimensions. Reflection diagrams use shared axis extents.

Statistical references are fixed or explicit. The standard-normal lookup begins empty and accepts a learner-entered standardised value or probability; it never reads the active question's answer. Central normal probabilities use 32-point Gauss–Legendre quadrature; tails use a Mills-ratio continued fraction, avoiding cancellation in small upper-tail probabilities. Inverse normal probabilities use bisection. Special-distribution critical values and rank references are supplied in their relevant questions.

## Build, verification and publication

From the repository root:

```bash
node scripts/build-emergent-mathematics.mjs
node --test tests/emergent-*.test.cjs
```

The release builder copies exact maintained bytes to filenames with 12-character SHA-256 prefixes and updates only the marked asset block in `index.html`. It loads the helper, original content, three packs, curriculum, engine, renderer and controller in dependency order. It removes only recognised superseded assets in this game's directory. Commit source, HTML and generated assets together. Startup fails clearly if any of the 62 declared sections is missing.

Tests cover independently calculated mathematical invariants across every named variant, all numerical settings and varied/boundary seeds; expression parsing and domains; alternative valid reasoning orders; exact and rounded answers; curriculum routes and per-variant objectives; evidence and history retention; diagrams and discontinuities; and exact source-to-release asset matching. Browser QA verifies real interaction, written review, mixed review, reference lookup and responsive layouts. See the release audit for exact counts and remaining limitations.

The page requests `noindex, nofollow`; being unlisted is not access control. When connecting this dedicated source to the website, ensure the parent service worker excludes the new route and its assets. This repository does not register a service worker or claim the website's root custom domain. The game is static and can be served from a directory without an application server. Publication and synchronization status are described in the repository README.

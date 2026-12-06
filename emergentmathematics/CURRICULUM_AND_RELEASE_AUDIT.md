# Emergent Mathematics — curriculum expansion and release audit

**Revision:** 2026-12-05.3. **Reference date:** 5 December 2026, Australia/Melbourne.

This release implements the discussion following the original 20-family repair: complete mapped Mathematics practice, calculus throughout the appropriate components, optional Further Mathematics, explicit prerequisites, distinct reasoning variants, independent mixed review and honest evidence of practice.

## Implemented inventory

| Course | Syllabus sections | Declared practice objectives | Exercise families | Named question types |
| --- | ---: | ---: | ---: | ---: |
| Mathematics 9709 | 38 | 162 | 63 | 234 |
| Further Mathematics 9231 | 24 | 85 | 24 | 148 |
| **Total** | **62** | **247** | **87** | **382** |

These are executable question types, not merely catalogue headings. They generate parameterised cases; 20 types preserve the original game, 135 are added ordinary Pure types, 79 are added ordinary Applied types, and 148 are Further types. The totals count each type once even when legitimate P2/P3 content is shared. A declared objective groups related practice skills; it is not asserted to reproduce one official syllabus bullet verbatim.

Every declared objective has both a family mapping and a generated variant that exercises it. Registration caches each variant's exact objective subset; the integration tests verify that the subset stays stable across tested numerical settings and seeds. Coverage exports count only the variants that actually map to that objective.

The curriculum references are the official [Mathematics 9709 syllabus](https://www.cambridgeinternational.org/Images/697427-2026-2027-syllabus.pdf) and [Further Mathematics 9231 syllabus](https://www.cambridgeinternational.org/Images/697357-2026-2027-syllabus.pdf), both for 2026–2027. The user's examination board and route have not been assumed settled.

## Subjects and route boundaries

| Component | Implemented subject groups |
| --- | --- |
| Pure Mathematics 1 | Quadratics; functions; coordinate geometry; circular measure; trigonometry; series; differentiation; integration. |
| Pure Mathematics 2, AS only | Algebra; logarithmic/exponential functions; trigonometry; differentiation; integration, including trapezium estimates; numerical solutions. |
| Pure Mathematics 3 | Algebra and partial fractions; logarithmic/exponential functions; trigonometry; differentiation; integration; numerical solutions; vectors; differential equations; complex numbers. |
| Mechanics | Forces/equilibrium; straight-line kinematics; momentum; Newton's laws and connected particles; work, energy and power. |
| Statistics 1 | Data representations and summaries; counting; probability and conditioning; discrete distributions including binomial/geometric; normal models. |
| Statistics 2 | Poisson models and approximations; random-variable combinations; continuous densities; sampling/estimation; hypothesis tests, decision errors and power. |
| Further Pure 1 | Polynomial roots; rational graphs; summation; matrices and transformations; polar coordinates/areas; spatial vectors and planes; induction. |
| Further Pure 2 | Hyperbolic functions; systems/eigenvalues; further derivatives and local series; further integration and geometric measures; de Moivre/complex roots; linear differential equations. |
| Further Mechanics | Projectiles; rigid-body equilibrium; circular motion; elastic strings/springs; variable-force motion; momentum and restitution. |
| Further Statistics | Continuous distributions and transformations; normal/t inference; chi-squared comparisons; sign and rank procedures; probability generating functions. |

The full Mathematics choices are P1/P3/M1/S1 and P1/P3/S1/S2. The three AS choices are P1/P2, P1/M1 and P1/S1. P1/P2 is AS only and is not a carry-forward route to full A level. The default **Explore every Mathematics component** is deliberately broader than one examination entry. Full Further Mathematics includes FP1/FP2/FM/FS, with the two AS Further routes FP1/FM and FP1/FS available separately.

The route filter applies to sections, exercise families and named variants. Catalogue or prerequisite navigation preserves the current route when the selected section belongs to it. A shared P2/P3 exercise displays the section and prerequisites belonging to the active route. Further Mathematics is optional; its progress records and course view remain separate.

The [complete objective-to-variant checklist](CURRICULUM_CHECKLIST.csv) supplies all 247 mappings as a portable CSV, captured for this release. Detailed source-to-practice audits: [Pure](PURE_COVERAGE_AUDIT.md), [Applied](APPLIED_COVERAGE.md), [Further](FURTHER_COVERAGE.md).

## Learning behaviour implemented

The original progression remains: observe a changing model, arrange its operations, distinguish valid from false steps, calculate a concealed value, then develop an independent method. Named variants change reasoning or representation as well as parameters. Automatic selection balances under-practised types. Incorrect cards represent specific misconceptions and explain the error.

Support is reduced only after three distinct first-attempt unassisted cases at the selected numerical setting or above, with at least two variants where available. Players can directly choose a support mode. Some generators use common coefficient ranges across the three numerical settings; the interface states that these are not calibrated grades or guaranteed difficulty increments.

Independent mixed review draws across the chosen route without cards or advance subject/type labels. It keeps the mathematical givens and story. It is untimed. Prerequisites are helpful links, not artificial locks.

**168 named variants require written review.** Proofs, exact symbolic arguments, sketches, model conditions and contextual interpretations are checked against explicit criteria by the learner or a reviewer. Numerical checkpoints are checked automatically, while the written outcome remains separate. All other independent numerical tasks also offer a general method-review checklist. A correct number never certifies a proof.

Progress distinguishes first-try unassisted results, results after errors or hints, solution review, skipped work and written work. Repeated independent evidence requires distinct cases, variant variety, separate learner-local calendar days and a successful mixed-review case. Historical aggregate totals are retained; missing historical objective evidence is not invented. Bounded history retains actual qualifying support-stage records, preventing a long-practised exercise from reverting to introductory support merely because recent records displaced older ones.

The course catalogue is searchable by subject or skill and shows each objective's practice availability separately from learner evidence. Downloads provide JSON progress and an objective-by-objective CSV checklist. Working notes remain attached to the current scenario, not a permanent notebook.

## Important mathematical and interface corrections

- Restricted inverse curves respect their actual domain and use matching axis extents. An undefined graph value remains undefined rather than becoming a fabricated zero.
- Discontinuities break a plotted path; the renderer does not draw a spurious connecting segment across a declared jump or pole.
- Discrete distribution bounds include integer-support peaks. Spatial diagrams label projections and disclose omitted depth.
- Complete-mode cards and their error feedback conceal worked numerical results. Precise graph readouts in the new packs appear only after settlement.
- Normal references are fixed. The separate lookup has no prefilled problem value and supports left tails, right tails and inverse probabilities.
- Sensitive fractional givens remain exact, avoiding acceptance keys calculated from more precise data than the learner sees. ODE coefficient fields specify basis and root ordering where equivalent reordered solutions would otherwise be ambiguous.
- Statistical method selection presents four distinct sampling designs as separately selectable variants. Each has an exact, stable objective subset. Test assumptions, variance conventions, tails, degrees of freedom and interpretation requirements are stated.
- The normal probability implementation uses central Gaussian quadrature and a tail continued fraction. Independent SciPy comparisons at 3,001 CDF points and 17 inverse probabilities found maximum absolute discrepancies of 6.014e-16 and 8.655e-11 respectively; these sampled checks are not a global proof of numerical error.
- Phone and tablet layouts use readable stacked content, full-width graph space, touch controls and a quick scene/reasoning jump. The final 320-pixel frame was checked after script loading: its document width and scroll width both equalled 305 pixels, accounting for the frame scrollbar. No horizontal overflow remained.

## Verification completed

**439 Emergent Mathematics tests pass; all 6 related PWA tests pass.**

| Verification | Evidence |
| --- | --- |
| Original content | 24 regression tests for the existing 20 families and their mathematical invariants. |
| Pure pack | 142 tests; 3,510 generated mathematical-invariant cases, including seeded and generator-boundary cases. |
| Applied pack | 84 tests; 1,422 independently checked cases covering mechanics, counting, distributions, estimation and inference. |
| Further pack | 151 tests; 4,440 independently checked cases across all three numerical settings, seeded streams and both generator endpoints. |
| Curriculum/evidence | 13 tests for exact section sets, executable objective mappings, routes, variant metadata, distinct-case progression, local-day evidence, history retention, mathematical input domains and concealed feedback. The general per-variant pass checks 3,438 generated cases across 382 types, three settings and three seeds. |
| Input/reasoning engine | 14 tests for parsing, tolerances, numeric gaps, misconceptions and alternative valid dependency orders. |
| Scene renderer | 6 tests for independent path geometry, readouts, complex transitions, graph discontinuities, restricted domains and discrete peaks. |
| Release assets | 5 tests for byte-identical hashed assets, dependency order, resolved references, an unlisted route, service-worker exclusion and bounded/idempotent asset cleanup. |

Pack checks use independent substitutions, polynomial reconstruction, quadrature, finite differences, enumeration, matrix identities, force/energy/momentum balances, and statistical tail/moment checks. They do not merely compare the generator with itself. A peer audit additionally integrated 198 Further differential-equation IVPs using RK4, with maximum relative discrepancy about 1.5e-12 from the closed solutions.

Browser checks exercised course and route changes; P2 labels; wrong and correct exact-expression answers; written review; mixed-review label concealment; missing-value card feedback and correction; catalogue search and objective evidence; manual normal lookup at 0 and inverse probability 0.975; and phone/tablet rendering. The final new sampling-design split changes only explicit content variants and passed the shared integration suite before rebuilding the release assets.

The entire repository has unrelated pre-existing test failures outside this game's scope. A local full-suite run also encounters the absent optional `@google/genai` dependency in an unrelated server test. The focused game and PWA results above are the release-specific evidence; they must not be represented as a clean repository-wide suite. The pull request records the comparison with the existing CI baseline.

## Publication and limits

Source, documentation, tests and generated content-hashed assets are released together on the existing GitHub Pages repository. The tree is based on the current remote main branch, updating only this game's owned paths and dedicated build/tests. The homepage, navigation and games listing do not link to the game. Its `noindex, nofollow` and parent-service-worker exclusion are preserved. Unlisted does not mean private or access-controlled.

This release completes the mapped scope described here. Finite parameterised examples do not exhaust examination combinations, and an automated numerical checker cannot validate every written argument. The game does not certify mastery, award a grade or establish admission eligibility. External written practice and review remain necessary for assessing those outcomes.

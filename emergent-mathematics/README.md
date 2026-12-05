# Emergent Mathematics

An unlisted, self-contained game page for learning mathematics through moving models and reconstructing mathematical reasoning. The intended route is `/emergent-mathematics/`; it is deliberately absent from the site's homepage and games navigation.

## Learning scope

The initial bank contains 20 parameterised families: quadratic maxima, intersections, composite functions, radian sectors, trigonometric crossings, arithmetic series, geometric series, related rates, accumulation by integration, exponential decay, fixed-point iteration, vector intersections, separable differential equations, complex multiplication, forces and acceleration, coalescing-cart momentum, work/energy/power, conditional probability, binomial probabilities, and normal tails.

These are selected A-level topics, not a complete course or an exam-readiness certification. Written exercises, proofs, unfamiliar examination questions and timed papers remain necessary. The provisional curriculum reference is [Cambridge International Mathematics 9709, 2026–2027 syllabus](https://www.cambridgeinternational.org/Images/697427-2026-2027-syllabus.pdf), version 5 (November 2026), checked 5 December 2026. Full A-level routes use Pure Mathematics 1 and 3 plus Statistics 1 and either Mechanics or Statistics 2. The game currently contains selected Pure, Mechanics and Statistics 1 material; it does not implement the whole Statistics 2 component. The user's examination board and route have not been assumed settled.

Scenarios are original educational examples. They are not reproductions of examination questions, and no cognitive enhancement or clinical benefit is claimed.

## Content API

`content.js` is classic JavaScript with a small UMD wrapper: `globalThis.EMContent` in the browser and `module.exports` in Node. It exports `TOPICS`, `SOURCES`, `generate(topicId, level, seed)`, `seededRng(seed)`, and a number formatting helper.

Generation is reproducible for a fixed topic, level and seed. Each problem contains a clear question, known information, modelling assumptions, solution steps, distractors with corrective explanations, numerical answers and marking tolerances, a hint, conceptual insight, an imagination-transfer prompt, and a mathematical scene. Levels vary numerical demand within the chosen topic; they are not IQ levels.

Steps have stable IDs and `requires` dependencies. The canonical array is one valid topological order; the checker must accept other orders satisfying the same prerequisites. A step with a numeric `gap` includes `before`, `after`, `value`, `precision` and `tolerance`. Quantities usually request 2 decimal places; probabilities and some intermediate approximations request 4. The full-precision answer remains internal. Displayed irrational approximations use `≈`.

The card bank is seeded but must not accidentally present a valid finished explanation. If its correct cards already form a valid order, the engine reverses an actual prerequisite relationship. Missing-value cards, dependent calculations and ordering feedback conceal the requested result; distractors use symbolic forms wherever their numbers would disclose it. The normal-distribution reference supplies the same full set of relevant table entries in every scenario, so players must standardise before choosing an entry.

## Animation contracts

All scene curves are actual functions of the stated model. `tMin/tMax` define replay progress; `xMin/xMax` define the plot domain and need not be physical time. Plot and scene units are specified by the content.

| Kind | Scene parameters |
| --- | --- |
| arc | `height(t)`, `maxHeight`, `ground`, `unit`. Physical motion is vertical; the plot is height against time. |
| flow | `amount(t)`, `rate(t)`, `capacity`, `unit`; expanding-sphere tasks additionally have `radius(t)` and `requestedRadius`. |
| orbit | `radius`, `angle(t)`, `sector`; tide tasks add `height(t)`, `centreHeight`, `targetHeight`. |
| sequence | `term(n)`, `sum(n)`, `count`, optional `ratio`, `unit`. Indices are discrete. |
| decay | `value(t)`, `initial`, `target`, `unit`. |
| vectors | `origin`, `direction`, `position(t)`, optional second-path equivalents. Parameters are independent, not a common collision time. Complex tasks set `complex`, `multiplier`; `scene.planeBounds` describes the illustration bounds. |
| force | `position(t)`, `velocity(t)`, `mass`; pulling tasks include `force` and `friction`; collisions include `secondPosition(t)`, `secondVelocity(t)`, `mass1`, `mass2`, `collisionTime`; lifts set `vertical`. |
| distribution | `discrete`, `probability(x)`, and applicable `population`, `marked`, `trials`, `successes`, `p`, `mean`, `sd`, `threshold`. The normal curve is explicitly a density. |
| root | `iterations`, `equation(x)`, `bracket`. |
| graph | Mathematical curves; function machines provide `transformInput(t)`, `transformOutput(t)` and `initialInput`. |

Animations and statistical distributions are illustrations of explicit models. Sampling is not used as evidence for exact probabilities. The controlled-pod model is not presented as Earth-gravity free fall. Collision velocities are signed and momentum is conserved; joining carts do not conserve kinetic energy. Lift data are generated consistently with constant acceleration.

Survey paths use independent parameters rather than a shared physical time. Each plot marker follows the corresponding point in the moving illustration; the playback readout explicitly labels this as a path scan. Complex multiplication retains its separate transformation-fraction display and graph bounds contain both coordinate components.

## Build and release

Maintain `game.css`, `content.js`, `engine.js`, `scenes.js`, and `game.js` in this directory. After editing any of these files, run the dedicated release builder from the repository root:

```bash
node scripts/build-emergent-mathematics.mjs
node --test tests/emergent-*.test.cjs
```

The builder copies the exact source bytes to `assets/<name>.<sha256-prefix>.<extension>`, with a 12-character hash, and updates only the marked stylesheet/script block in this page's head. The four classic scripts retain their dependency order and `defer` attributes. Content hashes in filenames prevent a cache that ignores query strings from serving an older script under a new version query. Only recognised, superseded generated assets in this game's `assets/` directory are removed; other files and source versions are preserved.

Commit the source files, updated `index.html`, and generated assets together. GitHub Pages serves the route as a static directory; no application server change or global build-script change is needed. The parent service worker excludes `/emergent-mathematics` and its assets. The page remains unlisted in the homepage and games interface and requests `noindex, nofollow` from search engines; this is not access control.

For local preview, build first, then serve the repository root using `python3 -m http.server 8000` and open `http://localhost:8000/emergent-mathematics/`.

## Verification

Run `node --test tests/emergent-content.test.cjs`. The tests exercise all topics across three levels and varied seeds, then verify independent mathematical invariants: stationary maxima, intersecting equations, sector geometry, both trigonometric crossings, series sums, numerical derivatives, exponential thresholds, iterative roots, vector coincidences, complex products, Newton's law, conservation of momentum, work-energy balance, probability normalisation and normal-tail quadrature. These checks supplement browser interaction and layout tests.

`emergent-engine.test.cjs` checks mathematical input parsing, marking tolerances, dependency-based reasoning orders, distractors, and numeric gaps. `emergent-release.test.cjs` checks that published assets exactly match their maintained sources, all asset references resolve, dependency order is preserved, the route remains unlisted, and the release builder leaves unrelated files intact. The release test intentionally fails if source edits have not been rebuilt.

`emergent-scenes.test.cjs` checks survey-path markers and traced segments against the actual model coordinates at multiple playback positions and canvas sizes, including transitions to complex multiplication. Exact input supports square and cube roots plus trigonometric and inverse-trigonometric functions, all using radians.

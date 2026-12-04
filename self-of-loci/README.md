# Self of Loci

Standalone practice at `/self-of-loci/`, served by the existing static site and GitHub Pages. It has no homepage card, navigation entry or root-router dependency.

## Practice

- **Build and encode:** arrive, choose a place, make a route, choose a specific real moment, associate a mnemonic reminder with a location, retrieve it and choose a next action.
- **Recall and use:** revisit a palace and attempt retrieval before revealing its written reminder.
- **Observe and allow:** let the imagery recede and attend to present experience; a brief mindfulness-inspired practice.
- **Examine a thought:** a CBT-inspired sequence for distinguishing a situation, feelings, a conclusion, supporting and limiting evidence, a balanced interpretation and a response.

Three route choices support learning: a familiar place, an imagined extension to a familiar route, and an entirely imagined palace. New palaces are added to the collection without replacing existing ones. Three initial stops are examples that can be renamed; notes and additional stops are optional.

The page describes a memory and reflection practice. It makes no claim that the combined method has established therapeutic, identity or cognitive effects.

## Shared metronome

`../src/geometry.js` supplies the fourteen existing shapes. `../src/exercises.js` supplies the current `ExerciseClock`, `ExerciseAudio` and complete original `BODY_STEPS` prompts, questions, pairings and examples. The older `src/breath.js` pacer is not mounted.

| Shape | Added Signal dimension |
| --- | --- |
| Circle | Awareness |
| Half-circle | Attention |
| Triangle | Location and boundary |
| Square | Quality |
| Pentagon | Intensity |
| Hexagon | Time and rhythm |
| Heptagon | Movement |
| Octagon | Direction |
| Triangular prism | Felt tone |
| Cube | Impulse |
| Dodecahedron | Coherence |
| Icosahedron | Meaning |
| Geodesic sphere | Confidence and uncertainty |
| Sphere | Responsiveness |

Each shape exposes all dimensions up to its position in this sequence. The focus can move once per complete paced breath, or stay on a manually selected dimension. Shape complexity does not determine palace capacity or memory count.

One monotonic clock drives the session, breath phase, countdown, orb and automatic focus. Pause excludes inactive time. Timing changes restart the inhale and retain the focused dimension. The selected shape, guided step and palace stop are independent; a timer event never records a memory or completes a learning step. Natural breathing keeps the session timer and uses manual focus selection.

Sound is off initially and starts through user interaction. Breath bells, ambient pulse, 0–150% bell volume and a separate test-bell audio instance use the shared synthesis engine. Changing sound settings does not insert an extra breath-boundary cue. The practice pauses when the document is hidden and cleans up sound when leaving.

## State and privacy

`core.js` owns a versioned, allowlisted data model under `self-of-loci-v1`. Each palace has an ordered set of locations; a reminder separates its mnemonic cue, remembered event, current meaning and next action. The page sends no notes to a server and adds no analytics or external assets. Browser storage is local to the origin, browser and device and is not encrypted by this app.

Notes save locally when storage is available. A read error prevents overwriting the existing store; a write error is shown explicitly. Updates from another tab also prevent silent overwrites. Users can download JSON backups and restore validated backups after an explicit replacement confirmation. Restore validates all note records before normalization; malformed stops cannot silently replace notes with blanks. UTF-8 file sizes and decoded character limits are checked separately.

Limits: 30 palaces, 12 stops per palace, 120 characters per name and 4,000 characters per note field. No typing is needed to practise.

## Files and verification

- `index.html`: standalone accessible document and controls.
- `self-of-loci.css`: responsive parchment layout; reduced-motion handling.
- `content.js`: route guidance, four practice sequences and fourteen loci interpretations.
- `core.js`: state validation, storage, backup parsing and cumulative focus arithmetic.
- `self-of-loci.js`: DOM controller, shared clock/audio integration and user-directed workflow.

Run the relevant checks from the repository root:

```sh
node --test tests/self-of-loci.test.cjs tests/exercises.test.cjs tests/geometry.test.cjs
node --check self-of-loci/self-of-loci.js
npm run check
npm run build
```

The existing build prepares the homepage's offline edition; this standalone page is served directly and is not embedded in that download. The origin's existing service worker uses stale-while-revalidate for scripts/styles and ignores query strings in cache matching. For future releases, use changed asset filenames when immediate cache invalidation is necessary.

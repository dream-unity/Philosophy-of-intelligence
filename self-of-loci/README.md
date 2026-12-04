# Self of Loci

Standalone practice at `/self-of-loci/`, served by the existing static site and GitHub Pages. It has no homepage card, navigation entry or root-router dependency.

## Practice

- **Build and encode:** arrive, choose a place, make a route, choose a specific real moment, associate a mnemonic reminder with a location, retrieve it and choose a next action.
- **Recall and use:** revisit a palace and attempt retrieval before revealing its written reminder.
- **Observe and allow:** let the imagery recede and attend to present experience; a brief mindfulness-inspired practice.
- **Examine a thought:** distinguish a situation, feelings, a conclusion, supporting and limiting evidence, a balanced interpretation and a response.

Three route choices support learning: a familiar place, an imagined extension to a familiar route, and an entirely imagined palace. New palaces join the collection without replacing existing ones. Three initial stops are examples that can be renamed; writing and additional stops are optional.

`content.js` supplies a breath-by-breath course for each mode. Start advances the main instruction automatically on each full cycle and distributes the practice stages across the selected session length. Build tours the first three actual stops, then returns to the stop selected at Start for encoding and retrieval. Recall visits every actual stop. Place-building cues change with the selected route type.

**Stay here** keeps the current instruction while the breathing clock continues. **Pause** freezes the whole session. Back, Skip ahead and stage dots are optional overrides. Typing in a reminder temporarily holds the guide so a changing stop cannot redirect a note midway through entry. Finishing a timed guide does not certify that a memory has been learned. The page makes no claim that the combined method has established therapeutic or identity effects.

## Shared metronome

`src/geometry.js` supplies all fourteen existing shapes. `src/exercises.js` supplies the site's current `ExerciseClock`, `ExerciseAudio` and complete original `BODY_STEPS` prompts, questions, pairings and examples. The older `src/breath.js` pacer is not mounted.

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

Each shape exposes every dimension up to its position in this sequence, with full text labels. `metronome.css` follows the original three-column practice, geometry crop, shape-specific orb proportions, active label and rhythm controls. The right panel switches between the Loci interpretation and the original Signal exercise. Selecting another shape ends the current session and prepares a fresh Start, as in the original practice. Shape complexity does not determine palace capacity or memory count.

One monotonic clock drives the session, phase, decimal countdown, orb, instructions and automatic focus. Pause excludes paused time. **Apply rhythm** applies draft timing changes together, restarts at inhale and retains the current instruction and focused dimension. Merely editing a field does not restart breathing. A complete paced breath advances the selected quality when enabled. Natural breathing keeps timed instructions, the original gentle visual pulse and only the completion bell; the quality is selected manually.

Defaults match the existing practice: **15 minutes, 5 seconds in / 5 seconds out, bell on, ambient on at 10 Hz, 100% bell volume**. Initial timing can inherit the site's valid `form-breath-timing-v1` preference. Bell and ambient sound still require a user gesture to start. The visible bell button supports immediate muting; Sound settings provide ambient frequency, 0–150% bell volume and Test bell. Breath-boundary and completion sounds come from the shared synthesis engine. Audio failure is reported while visual guidance remains usable.

Changing ambient settings does not insert an extra breath cue. Turning the bell back on during a running paced practice provides a current-phase cue. The test bell uses its own audio instance and does not suppress the live metronome. Tab visibility alone does not stop a session; throttled rendering catches up without replaying missed bells. Leaving the page pauses the clock and destroys audio; returning through the back-forward cache offers Resume.

## State and privacy

`core.js` owns a versioned, allowlisted data model under the existing key `self-of-loci-v1`. Version 2 migrates the first release's silent/manual defaults to the corrected metronome defaults, preserving all palace IDs, routes, locations, notes and session records. Later explicit sound choices are retained. Both v1 and v2 backups are supported.

A reminder separates its mnemonic cue, remembered event, current meaning and next action. The page sends no notes to a server and adds no analytics or external assets. Browser storage is local to the origin, browser and device and is not encrypted by this app.

Notes save locally when storage is available. A read error prevents overwriting the existing store; a write error is shown explicitly. Updates from another tab also prevent silent overwrites. Users can download JSON backups and restore validated backups after a replacement confirmation. Restore validates note records before normalization; malformed stops cannot silently replace notes with blanks. UTF-8 file sizes and decoded character limits are checked separately.

Limits: 30 palaces, 12 stops per palace, 120 characters per name and 4,000 characters per note field. No typing is needed to practise.

## Source and release

- `index.html`: standalone accessible document and controls.
- `self-of-loci.css`, `metronome.css`: responsive layout and original metronome presentation, with reduced-motion support.
- `content.js`: route guidance, four automatic courses and fourteen Loci interpretations.
- `core.js`: state validation, migration, storage, backup parsing and focus arithmetic.
- `sequence.js`: deterministic allocation and advancement of timed stages and breath cues.
- `self-of-loci.js`: DOM controller and shared clock/audio integration.
- `scripts/build-self-of-loci.mjs`: syntax-checks and bundles the above with the shared geometry/audio sources, writes content-hashed assets and updates this page's asset references.

After changing a source file, run from the repository root:

```sh
node --test tests/self-of-loci.test.cjs tests/self-of-loci-sequence.test.cjs tests/self-of-loci-content.test.cjs tests/exercises.test.cjs tests/geometry.test.cjs
node scripts/build-self-of-loci.mjs
```

Publish the source changes, generated `self-of-loci/assets/practice.<hash>.js` and `.css`, and updated `self-of-loci/index.html` together. Changed filenames avoid the existing root service worker's query-insensitive script/style cache. The builder is deterministic and removes only its own superseded local hash files. The repository's separate `npm run build` prepares the homepage's offline edition; this standalone page is served directly and is not embedded in that download.

Browser verification should cover an entire automatic sequence without Next, both breath phases and bell dispatch, Pause/Resume, Stay here, applying a rhythm during practice, each shape and a narrow viewport. The optional `data-bell-count` and `data-bell-phase` attributes on the visible bell control reflect successful shared-engine cue dispatches; they do not assert anything about a device's speaker volume.

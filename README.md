# Philosophy of Intelligence

A manual practice of organising relationships in the stream of consciousness.

[Open the site](https://www.philosophyofintelligence.life/) · [Practice guide](docs/PRACTICE_GUIDE.md) · [Offline edition](https://www.philosophyofintelligence.life/dist/Philosophy-of-Intelligence-Offline.html)

## Start a practice

Choose **Beginner**, **Intermediate** or **Advanced** on the home page. Under **Unity Psiduction**, choose a task and then one of the fourteen shapes beneath it. **Back to levels** returns to the three choices. You can practise [Beginner Wave at Circle](https://www.philosophyofintelligence.life/#practice/beginner/wave/circle) and [Advanced Signal at Triangle](https://www.philosophyofintelligence.life/#practice/advanced/signal/triangle) independently.

Each level runs from Circle through Sphere. Beginner starts with noticing, Intermediate asks you to identify relationships deliberately, and Advanced invites you to develop symbols for those relationships. The shape sets the structure within each task. Mark a shape as mastered when you can do the exercise comfortably. You can undo that choice. Completing all fourteen marks the level complete for that task. All levels and shapes are available from the start.

| Task | What to practise |
| --- | --- |
| Signal Psiduction | Follow bodily sensations. Each shape adds a dimension of attention to the sequence. |
| Frequency Psiduction | Explore a felt state through Heart Activation, Transmutation and Frequency Practice. |
| Wave Psiduction | Compare relationships in your stream across breaths. Each shape has five worked situations. |
| Oscillatory Psiduction | Place experiences in a memory palace, connect their cues and practise returning. |
| Synchronised Psiduction | Let these skills arise together as your stream unfolds. The selected shape supplies an optional cue. |

### Wave N-back

Set the distance from 1 to 10 breaths before starting. A full inhale and exhale count as one breath. At 2-back, keep the first two experiences. On the third exhale compare the third relationship with the first. On the fourth, compare the fourth with the second. Look for what holds, changes or reverses, even when the objects differ.

At Beginner, let a scene arise on the inhale and notice its connections on the exhale. At Intermediate, find the relationships on the inhale. At Advanced, express them symbolically on the inhale, then hold both structures together on the exhale and express their relationship as a transformation or equation. The [practice guide](docs/PRACTICE_GUIDE.md) walks through a complete example.

The paced guide shows the current breath and the earlier one to retrieve. With **My own rhythm**, count silently. The **Intuitive**, **Integrated** and **Symbolic** controls change how the examples appear. The six study steps advance manually and leave the breath count alone.

## Development notes

- The practice route is `#practice/<level>/<task>/<shape>`. A level alone opens Signal at Circle. Earlier bookmarks such as `#practice/circle/wave` open the same task and shape at Beginner. The engine loads separately from the landing page.
- `src/training.js` manages the shared practice controller, task selection, breath guide and mastery. `src/practice-levels.js` supplies cues for the other four tasks. `src/wave-practice.js` connects the breath count to the reader, with examples and mesh models in `src/wave-examples.js` and `src/wave-models.js`.
- Mastery is keyed by level, task and shape. Frequency modules share a mastery mark, as do Oscillatory steps. Oscillatory lesson unlocks are separate for each level. Breath timing is shared across levels.
- Beginner retains the original `poi.manual-practice.v1` browser record. Intermediate and Advanced append `.intermediate` and `.advanced` respectively. Older heart and body records load without an automatic rewrite. These records stay on the device.
- The Archive and Theory pages have been retired. The site no longer reads or writes `form.progress.v1`. Any old archive data remains untouched in the browser, with no way to view or export it through the site. All three practice levels retain their existing storage.
- The visible Wave symbol pad holds temporary notes for each level, shape, situation and step. Reloading clears them. The older private notebook, practice record controls and four-turn rehearsal are hidden. The **Learn more** button is currently disabled.
- The retained notebook code counts one to four committed entries within the same shape, exercise and stream. It locks the current source and lag before recall, then locks recollection before revealing the earlier source. Saved observations are append-only. Validation protects the exact target and preserves existing records on conflicts or invalid input. Each level allows up to 500 observations and 500 sessions, with 3,000 characters per text field. At session capacity, timed practice continues without adding another period.

## Run and develop

No account, API key or npm installation is required. Use Node.js 20 or later for development.

```bash
git submodule update --init -- music-video/assets dist
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000), or use the offline edition. Browser profiles and origins have separate storage.

```bash
npm test
npm run build
npm run check
```

The [music-video](https://github.com/dream-unity/music-video) repository supplies the 2904 × 1080 WebP and original stereo MP3 at `music-video/assets/`. Both listening pages embed the same 2904 × 1080 AVIF of the coastal scene with sea salt on the low wooden rail. The AVIF and WebP were encoded from the approved 2056 × 765 artwork scaled to the original display dimensions. The player replaces the AVIF with the WebP once the latter has decoded. The offline build uses the WebP directly.

The page delivers the first 43,987 bytes of the recording with the controls. Eight small groups after the controls and navigation extend that reserve to 131,155 bytes (about six seconds). Browsers that can stream MP3 through MediaSource append that opening and continue from the next byte using HTTP ranges. Before Play the download is capped at 256 KiB including the embedded bytes, or 512 KiB on narrow links to build a longer reserve. Other browsers start native preloading during parsing. Unsupported ranges, decoding errors and seeks beyond the buffer use the same native audio element and original file.

Edit the homepage markup in `index.html` and the controls in `music-video/player.js`. Run `node scripts/prepare-homepage.mjs` to regenerate the direct listening page and cache versions. Run the checks above and `node music-video/check-playback.mjs` using Chrome or a Chrome binary specified by `CHROME_BIN`. The existing offline practice downloads stay pinned at their historical `dist` revision. Local offline builds embed the print without the recording.

The build embeds local scripts, styles and artwork in both offline filenames. The home symbol, parchment appearance and geometry remain the visual reference. See [verification](docs/VERIFICATION.md) for checks actually performed.

- [Design](docs/DESIGN.md)
- [Implementation contract](docs/IMPLEMENTATION_CONTRACT.md)
- [Sources and boundaries](docs/REFERENCE_NOTES.md)

The teaching follows the revised project manual and working conventions. Shapes are not IQ values or a validated intelligence scale. The application has no physiological sensors, analytics, remote AI calls or automatic upload of personal records.

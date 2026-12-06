# CogniVision repository connection

The editable CogniVision suite and both games live in
[dream-unity/cogni-vision](https://github.com/dream-unity/cogni-vision).
This website mounts that repository's verified `web-release` branch at its
`cognivision` Git submodule.

| Route | Page |
| --- | --- |
| `/cognivision/` | Stage selection |
| `/cognivision/mazevision/` | Stage 1: MazeVision |
| `/cognivision/numbervision/` | Stage 2: NumberVision |

The existing `/games/` entry continues to open the suite. The domain and its
GitHub Pages configuration remain on this website repository.

## Updating the games

Make game changes in the `cogni-vision` repository's `main` branch. Its workflow
checks the current games and publishes their files to `web-release`. This
website's existing `Update site modules` workflow advances the Git submodule
reference to that release and requests the Pages build. It is scheduled four
times per hour; GitHub can delay scheduled jobs. It can also run manually.

For a local clone, initialize the mounted game with:

```sh
git submodule update --init cognivision
```

Game tests, their source inventory and historical documentation are maintained
in the game repository. This connection transfers the twelve original game
test files there; it does not discard their assertions. See its migration notes
for the existing NumberVision relational test mismatch.

## Existing bookmarks and cached pages

The old `/numbervision/` page and `suite-redirect.js` continue to forward old
bookmarks to `/cognivision/numbervision/` while preserving queries and fragments.
The historical `/numbervision/` assets remain here so older cached HTML can
finish loading. They are compatibility files: the live suite now loads all
NumberVision resources from `/cognivision/numbervision/` in the game repository.
Make current game changes in that repository, rather than these compatibility
copies. Saved sessions use their existing keys on the same website origin.

`sw.js` already excludes both suite and legacy routes from the main website's
shell cache. The existing site navigation and other games are unchanged.

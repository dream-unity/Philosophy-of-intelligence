# Emergent Mathematics repository connection

`dream-unity/Emergent-mathematics` is the source repository for
`https://www.philosophyofintelligence.life/emergentmathematics/`.
Edit the game in that dedicated repository. Its inner `emergent-mathematics/`
directory supplies the website's `emergentmathematics/` publication directory.
Direct edits to that generated website directory are replaced on the next sync.

## Publication

The **Sync Emergent Mathematics** workflow checks the public source repository
every 15 minutes, at minutes 8, 23, 38 and 53. It also supports **Run workflow**
and runs when its integration code changes. GitHub may delay scheduled jobs;
updates are eventual rather than instantaneous. Public-repository schedules
can be disabled after 60 days without repository activity. If necessary,
re-enable the workflow in Actions and run it manually.

The first successful run creates the route and source manifest. Later runs
record the exact upstream commit and each imported file's SHA-256 digest in
`.github/emergent-mathematics-source.json`. An unchanged source revision can
still repair missing or changed generated files.

The prepare job uses read-only permissions to check out one exact upstream
commit, build it, run the game's test suite and package only its static game
directory. A separate publisher runs trusted website-side import code, never
upstream scripts. It checks paths, file types, symlinks, size limits and local
asset references, then commits only the dedicated route and source manifest.
Shallow, sparse website checkouts avoid downloading unrelated game assets.
The publisher rebases only its newly created import commit and never force-pushes;
conflicting concurrent edits fail for review rather than being overwritten.

The publisher uses only the website repository's short-lived `GITHUB_TOKEN`,
with `contents: write` and `pages: write`. No cross-repository secret or personal
access token is needed. Since a workflow-token push does not start branch-source
Pages publication automatically, the publisher explicitly requests a Pages build.
Every sync run checks that build state, including when no source changed, so a
failed request or failed build can be retried. An active build of an older
website revision does not suppress publication of the new import.

## Website behavior

The website retains its domain configuration and existing Pages publishing
source. The original `/emergent-mathematics/` stays unchanged as its existing
snapshot; future releases use `/emergentmathematics/`. The homepage and games
navigation stay unchanged. The new page retains `noindex, nofollow` metadata,
and both game routes bypass the parent service worker.

The game runs on the existing website origin without an iframe and retains
its storage key. Existing progress is therefore available in the same browser
on the same `www` hostname, subject to the browser's normal storage settings.

## Local verification

```sh
node --test tests/emergent-site-integration.test.cjs
```

These tests use isolated fixtures and work before the new route or manifest
exists. They verify first import, provenance, preservation of other site
paths, output repair, invalid-import rejection, Pages recovery and service-worker
exclusions. The workflow separately validates and tests the actual upstream
release before it imports any files.

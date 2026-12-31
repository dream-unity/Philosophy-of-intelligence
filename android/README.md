# Cross-domain Worlds for Android

The APK loads the same self-contained game as the HTML and ZIP editions. The app has no internet, microphone or storage permission. Both games use one Android media playback service. It plays live speech cues through a stereo AudioTrack, reports consumed frames and exposes a MediaSession for the lock screen and headset. The WebView still owns the game rules, random choices, responses and scores. No game session is exported.

## Playing

Use Android 8 or later with a current Android System WebView. Start an automatic session with the built-in voices. If the setup offers **Use locked-screen settings**, select it to adapt incompatible options. Wait for the first spoken trial and check for **Android audio**, then lock the phone. A silent Imagi Loci interval lasts for the selected duration unless spoken number trials are enabled.

You can play music in another app while you train. Start either app first. In Worlds, **Master volume** changes the premises, digits, cue and Imagi Loci numbers together without changing the music. It works on sounds already queued, including three-way numbers. Use **Number volume** under Imagi Loci to balance the numbers against the premises. Choose 100% for the strongest number level. The standalone Sentience game keeps its own volume. Phone volume buttons adjust the shared media volume. When two players are active, use their own controls if the headset buttons reach the other app.

Use **Premise speed** below **Three-way headphone mode**. The single voice and headphone trio remember separate settings. Choose 0.5× to give each premise twice as long. In a trio, all three voices start together and the next group waits for the longest reading. Changing the speed during speech replays the current trial. Changing it during a thinking interval preserves that interval. Digits and cues retain their own speed.

Play and Pause control the active game. During scored number trials, Next means Match and Previous means No Match. In Worlds, those controls retain the normal advance and repeat actions. In manual cadence a round still waits for input. A spoken number palace within a manual round uses Android playback until it hands control back. Device narration, custom spoken letter keys and previews require the foreground.

The APK and each browser edition have separate settings and history. An explicit Stop, force stop, closing the task or unplugging the headset can end or pause playback. The Android player leaves audio focus with the music app. It holds its playback position while Android reports ringing or call mode. A new trial is never scored merely because wall time elapsed.

### Pentagon Advanced

Tick **Pentagon Advanced** near Start session. It starts at 1-back with ten trials and a 50% chance of a match per comparison. Set your own N, trial count or match rate. Untick to return to the previous settings. The mode uses one premise with one voice, or text only. Imagi Loci keeps its separate headphone settings.

Each of the five directions compares the letter just spoken with the next letter. The last compares the fifth with the first. Use two consistent rankings for the two components of each diagonal. Imagine worlds as fast or slow and bright or dim, for example. Ignore distances.

Compare only the two trials N places apart. Use their single shared letter to work out where the **earlier first letter** stands relative to the **current first letter**. Answer mentally. If you can deduce both rankings, name the diagonal for a match. Otherwise say “no match” and name the one certain direction. Open the review to see both paths and any unresolved axis. A match requires all ten links. The ordinary Worlds matching rule stays available when the checkbox is off.

## Building

Run these commands at the repository root with JDK 17, Python 3, zip, the Android 35 platform and build tools 35.0.1. Set ANDROID_HOME and use a fresh WORLDS_OUT directory for each build.

```sh
export WORLDS_OUT="$(mktemp -d)"
bash android/build.sh
python3 scripts/build-cross-domain-offline.py --check
```

The unsigned APK is at `$WORLDS_OUT/game.apk`. For an update, increase versionCode, use the original signing identity and verify the resulting APK. Keep the signing material outside the repository. The offline web workflow updates only HTML and ZIP. Rebuild and sign the app separately when the embedded game changes.

## Testing

```sh
node --test tests/*.test.cjs
export WORLDS_OUT="$(mktemp -d)"
javac -d "$WORLDS_OUT" android/src/life/poi/worlds/PcmQueue.java android/tests/PcmQueueTest.java
java -cp "$WORLDS_OUT" life.poi.worlds.PcmQueueTest
bash android/build.sh --test
```

The test build uses a throwaway signing identity. The separate instrumentation APK has no role in the release. The Check Worlds Android workflow runs the tests on a disposable Linux runner with KVM, an Android 15 emulator and no lock credentials. The test first plays a Pentagon round with the screen off, checks the logic review and returns to the standard setup. It checks the master during Imagi Loci by measuring the same queued stereo digits at 0%, 80%, 100% and 150%. The screen-off test samples AudioTrack progress every five seconds during three-way Worlds and number palaces, validates history, and exercises standalone Sentience and media keys. A separate foreground service in the test APK plays a quiet test tone with media focus. The test starts each player first in turn and checks that both playback clocks advance while locked. It cannot evaluate sound quality or device-specific power management.

For a device check, use headphones and the intended cadence and palace durations. Run past the previous interruption point with the phone locked, pause and resume using headset controls, then compare the displayed trial counts with what you heard. Repeat with standalone Sentience, including a scored answer from the headset.

## Android 1.4

The application ID is `life.poi.worlds`, version code 5. This release uses APK signature schemes v2 and v3. Its only permissions are the CPU wake lock, foreground service and media playback foreground service.

| SHA-256 | Digest |
| --- | --- |
| Signing certificate | `147cdff091de0fb8705939e2a21344bbf513358d0f62d882e20b913acc85cc79` |
| Cross-domain-Worlds.apk | `86891301114f7a7c94d16cdce8e25e253dbb776a5abb7bc4f262101eff32a0c4` |

#!/usr/bin/env bash
set -euo pipefail
out=${WORLDS_OUT:-/tmp/worlds-build}
img="system-images;android-35;google_apis;x86_64"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
sudo chmod a+rw /dev/kvm
sdkmanager "$img" > /tmp/sdk.log || { tail -c 2000 /tmp/sdk.log; exit 1; }
echo no | avdmanager create avd -n worlds -k "$img" --force
"$ANDROID_HOME/emulator/emulator" -avd worlds -no-snapshot -no-window -no-boot-anim -no-audio -no-metrics \
    -gpu swiftshader_indirect -memory 3072 > /tmp/emulator.log 2>&1 &
trap 'tail -n 30 /tmp/emulator.log; adb emu kill || true' EXIT
timeout 150 adb wait-for-device
for i in $(seq 1 100); do
    if adb shell getprop sys.boot_completed | grep -q 1; then break; fi
    sleep 2
done
adb shell getprop sys.boot_completed | grep -q 1
adb shell input keyevent 82
adb install "$out/game.apk"
adb install -t "$out/smoke.apk"
timeout 500 adb shell am instrument -w -r life.poi.worlds.smoke/.Smoke | tee /tmp/result || echo "Instrumentation exited early"
if ! grep -q 'INSTRUMENTATION_RESULT: worlds=PASS' /tmp/result || ! grep -q 'INSTRUMENTATION_CODE: -1' /tmp/result; then
    adb logcat -b crash -d | tail -n 40
    adb logcat -d | grep -E 'chromium|WebView|worlds|AndroidRuntime' | tail -n 70
    exit 1
fi

#!/usr/bin/env bash
# Run from the repository root. Output is unsigned unless --test is given.
set -euo pipefail
out=${WORLDS_OUT:-/tmp/worlds-build}
sdk="$ANDROID_HOME/platforms/android-35/android.jar"
tools="$ANDROID_HOME/build-tools/35.0.1"
if [[ -e "$out/game" ]]; then
    echo "Please set WORLDS_OUT to a fresh build directory." >&2
    exit 1
fi
mkdir -p "$out"
python3 scripts/build-cross-domain-offline.py
python3 android/package.py "$out/assets/index.html"
"$tools/aapt2" compile --dir android/res -o "$out/res.zip"
build() {
    local name=$1 manifest=$2 src=$3
    shift 3
    local dir="$out/$name"
    mkdir -p "$dir"/{gen,classes,dex}
    "$tools/aapt2" link -o "$dir/base.apk" -I "$sdk" --manifest "$manifest" --java "$dir/gen" "$@"
    find "$src" "$dir/gen" -name '*.java' > "$dir/sources"
    javac -encoding UTF-8 -source 8 -target 8 -cp "$sdk" -d "$dir/classes" @"$dir/sources"
    find "$dir/classes" -name '*.class' > "$dir/classes.list"
    "$tools/d8" --min-api 26 --lib "$sdk" --output "$dir/dex" @"$dir/classes.list"
    zip -qj "$dir/base.apk" "$dir/dex/classes.dex"
    "$tools/zipalign" -f 4 "$dir/base.apk" "$out/$name.apk"
}
build game android/AndroidManifest.xml android/src -A "$out/assets" "$out/res.zip"
if [[ ${1:-} == --test ]]; then
    build smoke android/tests/smoke/AndroidManifest.xml android/tests/smoke
    keytool -genkeypair -storetype PKCS12 -keystore "$out/test.p12" -alias smoke -keyalg RSA \
        -keysize 2048 -dname "CN=Worlds emulator only" -validity 2 -storepass android
    for name in game smoke; do
        "$tools/apksigner" sign --ks "$out/test.p12" --ks-pass pass:android "$out/$name.apk"
        "$tools/apksigner" verify --verbose "$out/$name.apk"
    done
fi

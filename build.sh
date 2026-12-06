#!/bin/bash
# Builds and signs the APK with the Android SDK tools directly (no Gradle).
# Usage: ./build.sh [version-name] [version-code]
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_SDK_ROOT:-/tmp/sdk/android-sdk}"
BT="$SDK/build-tools/34.0.0"
AJ="$SDK/platforms/android-34/android.jar"
SRC="$ROOT/app/src/main"
OUT="${BUILD_DIR:-/tmp/adhkar-build}"
VER_NAME="${1:-1.0}"
VER_CODE="${2:-1}"
KEYSTORE="$ROOT/keystore/adhkar.jks"
KEYPASS_FILE="$ROOT/keystore/pass.txt"

JAVA_BIN="java"
JAVAC_BIN="javac"
KEYTOOL_BIN="keytool"
if [ -n "$JAVA_HOME" ]; then
  JAVA_BIN="$JAVA_HOME/bin/java"
  JAVAC_BIN="$JAVA_HOME/bin/javac"
  KEYTOOL_BIN="$JAVA_HOME/bin/keytool"
fi

rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$ROOT/dist"

"$BT/aapt2" compile --dir "$SRC/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$AJ" \
  --manifest "$SRC/AndroidManifest.xml" -A "$SRC/assets" \
  -R "$OUT/res.zip" --java "$OUT/gen" --auto-add-overlay \
  --min-sdk-version 21 --target-sdk-version 34 \
  --version-code "$VER_CODE" --version-name "$VER_NAME"

"$JAVAC_BIN" -encoding UTF-8 -source 1.8 -target 1.8 -bootclasspath "$AJ" -classpath "$AJ" \
  -d "$OUT/classes" $(find "$SRC/java" "$OUT/gen" -name '*.java')

"$BT/d8" --min-api 21 --lib "$AJ" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')

cp "$OUT/base.apk" "$OUT/app.apk"
(cd "$OUT/dex" && zip -q -j "$OUT/app.apk" classes.dex)
"$BT/zipalign" -f 4 "$OUT/app.apk" "$OUT/app-aligned.apk"

if [ ! -f "$KEYSTORE" ]; then
  mkdir -p "$ROOT/keystore"
  if [ ! -f "$KEYPASS_FILE" ]; then
    head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 22 > "$KEYPASS_FILE"
  fi
  PASS="$(cat "$KEYPASS_FILE")"
  "$KEYTOOL_BIN" -genkeypair -keystore "$KEYSTORE" -alias adhkar \
    -keyalg RSA -keysize 2048 -validity 12000 \
    -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=Adhkar, OU=Personal, O=Personal, L=Giza, C=EG" >/dev/null 2>&1
fi
PASS="$(cat "$KEYPASS_FILE")"

APK="$ROOT/dist/adhkar-$VER_NAME.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$PASS" --key-pass "pass:$PASS" \
  --min-sdk-version 21 --out "$APK" "$OUT/app-aligned.apk"
"$BT/apksigner" verify --print-certs "$APK" | head -3
"$BT/aapt2" dump badging "$APK" | head -4
ls -lh "$APK"

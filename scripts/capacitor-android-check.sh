#!/usr/bin/env bash
# Installs the debug APK in the running emulator, opens it and checks that the login screen (S01) shows.
# Run from apps/learner after `gradlew assembleDebug`. Used by the CI job "Capacitor Android test build".
set -euo pipefail

APK=android/app/build/outputs/apk/debug/app-debug.apk
PKG=vn.shuoba.learner
OUT=${1:-capacitor-android-artifacts}
mkdir -p "$OUT"

adb install -r "$APK"
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1

found=0
for i in $(seq 1 30); do
  sleep 3
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1 || true
  adb exec-out screencap -p > "$OUT/s01.png" || true
  if grep -q "Đăng nhập" "$OUT/ui.xml" 2>/dev/null; then
    found=1
    break
  fi
done

adb logcat -d > "$OUT/logcat.txt" || true
if [ "$found" -ne 1 ]; then
  echo "S01 (text 'Đăng nhập') did not show in the emulator within 90 seconds" >&2
  exit 1
fi
echo "S01 is showing in the emulator"

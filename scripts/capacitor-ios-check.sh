#!/usr/bin/env bash
# Boots an iPhone simulator, installs the debug app, opens it and keeps a screenshot of what shows.
# Run from apps/learner after `xcodebuild ... build`. Used by the CI job "Capacitor iOS test build".
set -euo pipefail

APP=ios/App/build/Build/Products/Debug-iphonesimulator/App.app
BUNDLE=vn.shuoba.learner
OUT=${1:-capacitor-ios-artifacts}
mkdir -p "$OUT"

UDID=$(xcrun simctl list devices available | grep -m1 "iPhone" | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
echo "Using simulator $UDID"
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP"
xcrun simctl launch "$UDID" "$BUNDLE"
sleep 15
xcrun simctl io "$UDID" screenshot "$OUT/s01.png"

# The app must still be running after 15 seconds (a crash on start fails the job).
if ! xcrun simctl spawn "$UDID" launchctl list | grep -q "$BUNDLE"; then
  echo "The app is not running in the simulator" >&2
  exit 1
fi
echo "The app opened in the simulator; see s01.png"

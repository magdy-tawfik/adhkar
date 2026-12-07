#!/usr/bin/env bash
# Runs inside the GitHub Actions emulator: installs the APK and takes real screenshots.
set -x
mkdir -p shots
PKG=com.tawfik.adhkar

shot() { adb exec-out screencap -p > "shots/$1.png"; }

adb shell settings put system screen_off_timeout 1800000
adb shell settings put global hide_error_dialogs 1
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
sleep 20
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell getprop ro.build.version.sdk > shots/device.txt
adb shell wm size >> shots/device.txt
adb shell wm density >> shots/device.txt

APK=$(ls apk/*.apk | head -1)
adb install -r "$APK"
adb shell pm list packages | grep -i adhkar

focused() { adb shell dumpsys window 2>/dev/null | grep -q "mCurrentFocus.*$PKG"; }

# start the app with an optional page query (?tab= ?t= ?open=)
open_app() {
  adb shell am force-stop $PKG
  sleep 1
  if [ -n "$1" ]; then
    adb shell am start -n $PKG/.MainActivity -d "'adhkar://start?$1'" > /dev/null 2>&1 || true
  else
    adb shell am start -n $PKG/.MainActivity > /dev/null 2>&1 || true
  fi
  for i in $(seq 1 25); do
    if focused; then break; fi
    sleep 1
  done
  sleep 7
}

# position of the open sheet's primary button, found from the live screen
action_xy() { python3 ci/tapbtn.py; }

back() { adb shell input keyevent KEYCODE_BACK; sleep 2; }

# ---------- 1. the list ----------
open_app
shot 01_list

# ---------- 2. an open card (details + virtue) ----------
open_app "open=m7"
shot 02_details

# ---------- 3. counting inside the card (السبحة) ----------
XY=$(action_xy)
echo "action button at ${XY}"
if [ -n "$XY" ]; then
  for i in 1 2 3; do adb shell input tap $XY; sleep 1; done
  sleep 1
  shot 03_counting
  for i in 1 2 3 4; do adb shell input tap $XY; sleep 1; done
  sleep 1
fi
back

# ---------- 4. today's progress after a few adhkar ----------
count_dhikr() {
  open_app "open=$1"
  local xy
  xy=$(action_xy)
  echo "counting $1 x$2 at ${xy}"
  if [ -n "$xy" ]; then
    for i in $(seq 1 $2); do adb shell input tap $xy; sleep 0.9; done
  fi
  sleep 1
  back
}
count_dhikr m1 1
count_dhikr m5 1
count_dhikr m6 1
count_dhikr m3 3
count_dhikr m4 3
open_app
shot 04_progress

# ---------- 5. a completed card with its check mark ----------
adb shell input swipe 540 1700 540 700 320
sleep 2
shot 05_scrolled
adb shell input swipe 540 700 540 1700 320
sleep 2

# ---------- 6. dark mode ----------
open_app "t=dark"
shot 06_dark

# ---------- 7. evening adhkar ----------
open_app "tab=evening&t=light"
shot 07_evening

adb shell dumpsys window 2>/dev/null | grep -m1 mCurrentFocus >> shots/device.txt
adb shell input keyevent KEYCODE_HOME
adb logcat -d -v brief | tail -400 > shots/logcat.txt
adb shell dumpsys package $PKG | head -30 > shots/package.txt
ls -l shots

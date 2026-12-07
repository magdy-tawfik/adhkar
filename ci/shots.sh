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

# launch [open-id] [tab 1=morning 2=evening] [theme 1=light 2=dark]
launch() {
  adb shell am force-stop $PKG
  sleep 1
  local A="-n $PKG/.MainActivity"
  if [ -n "$1" ]; then A="$A --es open $1"; fi
  if [ -n "$2" ]; then A="$A --ei tab $2"; fi
  if [ -n "$3" ]; then A="$A --ei theme $3"; fi
  adb shell am start $A > /dev/null 2>&1 || true
  for i in $(seq 1 25); do
    if focused; then break; fi
    sleep 1
  done
  sleep 6
}

back() { adb shell input keyevent KEYCODE_BACK; sleep 2; }

# screen size in pixels
read -r W H < <(adb shell wm size | sed 's/.*: //; s/x/ /')
echo "screen ${W}x${H}" >> shots/device.txt
fx() { python3 -c "print(int($W*$1))"; }
fy() { python3 -c "print(int($H*$1))"; }

# position of the open sheet's primary button, found from the live screen
action_xy() { python3 ci/tapbtn.py; }

# if the sheet is not open, tap the first card to open it
ensure_sheet() {
  if [ -z "$(action_xy)" ]; then
    adb shell input tap "$(fx 0.5)" "$(fy 0.445)"
    sleep 3
  fi
}

# ---------- 1. the list ----------
launch "" 1
shot 01_list

# ---------- 2. an open card: text, virtue ----------
launch m7 1
ensure_sheet
shot 02_details

# ---------- 3. counting inside the card ----------
XY=$(action_xy)
echo "action button at ${XY}"
if [ -n "$XY" ]; then
  adb shell input tap $XY; sleep 1
  adb shell input tap $XY; sleep 2
fi
shot 03_counting
if [ -n "$XY" ]; then
  adb shell input tap $XY; sleep 1
  adb shell input tap $XY; sleep 1
fi
back

# ---------- 4. today's progress ----------
count_dhikr() {
  launch "$1" 1
  ensure_sheet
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
count_dhikr m3 3
count_dhikr m5 1
count_dhikr m6 1
launch "" 1
shot 04_progress

# ---------- 5. scrolled list ----------
adb shell input swipe "$(fx 0.5)" "$(fy 0.75)" "$(fx 0.5)" "$(fy 0.3)" 350
sleep 2
adb shell input swipe "$(fx 0.5)" "$(fy 0.75)" "$(fx 0.5)" "$(fy 0.4)" 350
sleep 3
shot 05_scrolled

# ---------- 6. dark mode ----------
launch "" 1 2
shot 06_dark

# ---------- 7. evening adhkar ----------
launch "" 2 1
shot 07_evening

adb shell dumpsys window 2>/dev/null | grep -m1 mCurrentFocus >> shots/device.txt
adb shell input keyevent KEYCODE_HOME
adb logcat -d -v brief | tail -400 > shots/logcat.txt
adb shell dumpsys package $PKG | head -30 > shots/package.txt
ls -l shots

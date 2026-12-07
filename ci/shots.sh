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

# launch [open-id] [tab 1=morning 2=evening] [theme 1=light 2=dark] [variant 1=A 2=B]
launch() {
  adb shell am force-stop $PKG
  sleep 1
  local A="-n $PKG/.MainActivity"
  if [ -n "$1" ]; then A="$A --es open $1"; fi
  if [ -n "$2" ]; then A="$A --ei tab $2"; fi
  if [ -n "$3" ]; then A="$A --ei theme $3"; fi
  if [ -n "$4" ]; then A="$A --ei variant $4"; fi
  adb shell am start $A > /dev/null 2>&1 || true
  for i in $(seq 1 25); do
    if focused; then break; fi
    sleep 1
  done
  sleep 7
}

# ---------- variant A: list + open card ----------
launch "" 1 "" 1
shot 01_a_list
launch m7 1 "" 1
shot 02_a_card

# ---------- variant B: list + open card ----------
launch "" 1 "" 2
shot 03_b_list
launch m7 1 "" 2
shot 04_b_card

adb shell dumpsys window 2>/dev/null | grep -m1 mCurrentFocus >> shots/device.txt
adb shell input keyevent KEYCODE_HOME
adb logcat -d -v brief | tail -400 > shots/logcat.txt
adb shell dumpsys package $PKG | head -30 > shots/package.txt
ls -l shots

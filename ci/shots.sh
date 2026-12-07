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
adb shell input keyevent KEYCODE_BACK || true
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell getprop ro.build.version.sdk > shots/device.txt
adb shell wm size >> shots/device.txt
adb shell wm density >> shots/device.txt

APK=$(ls apk/*.apk | head -1)
adb install -r "$APK"
adb shell pm list packages | grep -i adhkar

launch() { adb shell am start -n $PKG/.MainActivity > /dev/null 2>&1 || true; }
focused() { adb shell dumpsys window 2>/dev/null | grep -q "mCurrentFocus.*$PKG"; }

# never send BACK here: it can close the app while it is still starting
wait_app() {
  for i in $(seq 1 40); do
    if focused; then return 0; fi
    sleep 2
    if [ "$i" -eq 15 ]; then launch; fi
  done
  return 1
}

launch
wait_app
sleep 10
shot 00_warmup

# real screen size from the PNG header
read -r W H < <(python3 - <<'PY'
import struct
with open('shots/00_warmup.png', 'rb') as f:
    head = f.read(33)
w, h = struct.unpack('>II', head[16:24])
print(w, h)
PY
)
echo "screen ${W}x${H}" >> shots/device.txt
tap() { adb shell input tap "$1" "$2"; sleep 1; }
# a dialog can steal the next tap; re-assert our activity before each step
ensure() { if ! focused; then launch; sleep 8; fi; }
fx() { python3 -c "print(int($W*$1))"; }
fy() { python3 -c "print(int($H*$1))"; }

TABS_Y=0.395
MORNING_X=0.75
EVENING_X=0.30
CARD_Y=0.55
COUNT_X=0.16
THEME_X=0.22
THEME_Y=0.118

shot 01_first_launch

# morning wird
ensure
tap "$(fx $MORNING_X)" "$(fy $TABS_Y)"
sleep 3
shot 02_morning

# complete the first dhikr (repeat = 1) -> done state + progress
tap "$(fx $COUNT_X)" "$(fy $CARD_Y)"
sleep 2
shot 03_counted

# details sheet
tap "$(fx 0.55)" "$(fy $CARD_Y)"
sleep 3
shot 04_details
adb shell dumpsys window 2>/dev/null | grep -m1 mCurrentFocus >> shots/device.txt
adb shell input keyevent KEYCODE_BACK
sleep 2

# dark mode
tap "$(fx $THEME_X)" "$(fy $THEME_Y)"
sleep 3
shot 05_dark
tap "$(fx $THEME_X)" "$(fy $THEME_Y)"
sleep 2

# evening wird
tap "$(fx $EVENING_X)" "$(fy $TABS_Y)"
sleep 3
shot 06_evening

# scrolled list
adb shell input swipe "$(fx 0.5)" "$(fy 0.8)" "$(fx 0.5)" "$(fy 0.35)" 350
sleep 2
adb shell input swipe "$(fx 0.5)" "$(fy 0.8)" "$(fx 0.5)" "$(fy 0.4)" 350
sleep 3
shot 07_scrolled

adb shell input keyevent KEYCODE_HOME
adb logcat -d -v brief | tail -300 > shots/logcat.txt
adb shell dumpsys package $PKG | head -30 > shots/package.txt
ls -l shots

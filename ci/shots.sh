#!/usr/bin/env bash
# Runs inside the GitHub Actions emulator: installs the APK and takes real screenshots.
set -x
mkdir -p shots
PKG=com.tawfik.adhkar

shot() { adb exec-out screencap -p > "shots/$1.png"; }

adb shell settings put system screen_off_timeout 1800000
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell getprop ro.build.version.sdk > shots/android-version.txt
adb shell wm size >> shots/android-version.txt
adb shell wm density >> shots/android-version.txt

APK=$(ls apk/*.apk | head -1)
adb install -r "$APK"
adb shell pm list packages | grep -i adhkar

adb shell am start -n $PKG/.MainActivity
sleep 8
shot 01_morning
adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' >> shots/android-version.txt

# scroll down the list
adb shell input swipe 540 1700 540 800 350
sleep 2
adb shell input swipe 540 1700 540 900 350
sleep 3
shot 02_list_scrolled

# open the details sheet of whatever card is in the middle of the screen
adb shell input tap 760 1150
sleep 3
shot 03_details
adb shell input keyevent KEYCODE_BACK
sleep 2

# dark mode
adb shell input tap 130 200
sleep 3
shot 04_dark
adb shell input tap 130 200
sleep 2

# evening tab (left half of the tab strip)
adb shell input swipe 540 700 540 1800 300
sleep 2
adb shell input tap 300 620
sleep 3
shot 05_evening

adb shell input keyevent KEYCODE_HOME
adb logcat -d -v brief | tail -200 > shots/logcat.txt
adb shell dumpsys package $PKG | head -30 > shots/package.txt
ls -l shots

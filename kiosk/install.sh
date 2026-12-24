#!/bin/bash
# Puts the app on a tablet, locks the tablet to it and restarts it.
#
#   kiosk/install.sh path/to/kiosk.apk [serial]
#
# Connect the tablet over USB with USB debugging on, or first run "adb connect <address>".
# The tablet must have no Google or other account: Android then refuses to lock it.
# Running this again updates the app and keeps its settings and imported content.
set -euo pipefail

apk=${1:?"Usage: $0 path/to/kiosk.apk [serial]"}
app=org.hindusaints.kiosk
adb=$(command -v adb || echo "${ANDROID_HOME:-/opt/homebrew/share/android-commandlinetools}/platform-tools/adb")
[ -x "$adb" ] || { echo "adb is missing. It comes with Android's platform-tools."; exit 1; }
[ -f "$apk" ] || { echo "There is no app at $apk"; exit 1; }

serial=${2:-$("$adb" devices | awk 'NR > 1 && $2 == "device" { print $1 }')}
[ "$(echo "$serial" | wc -w)" -eq 1 ] || { echo "Expected one tablet, found: ${serial:-none}. Name one: $0 $apk <serial>"; exit 1; }
on() { "$adb" -s "$serial" shell "$@" < /dev/null | tr -d '\r'; }
locked() { [[ $(on dumpsys activity activities) == *mLockTaskModeState=LOCKED* ]]; }
owned() { [[ $(on dumpsys device_policy | grep -A3 'Device Owner') == *"$app"* ]]; }

echo "Tablet:     $(on getprop ro.product.manufacturer) $(on getprop ro.product.model)"
echo "Android:    $(on getprop ro.build.version.release)"
echo "Screen:     $(on wm size | paste -sd' ' -)"
echo "Processor:  $(on getprop ro.board.platform), $(on 'cat /sys/devices/system/cpu/present' | sed 's/.*-//' | awk '{ print $1 + 1 }') cores"
echo "Memory:     $(on cat /proc/meminfo | awk '/MemTotal/ { printf "%.1f GB", $2 / 1048576 }')"
echo "Free space: $(on df -k /data | awk 'END { printf "%.1f GB", $4 / 1048576 }')"

echo "Installing. This takes a few minutes over USB."
"$adb" -s "$serial" install -r "$apk"

reason=
owned || reason=$(on dpm set-device-owner "$app/.system.AdminReceiver" 2>&1 || true)
on settings put secure immersive_mode_confirmations confirmed
# The app locks the tablet when it is opened, so this has to happen before the restart.
on am start -n "$app/.MainActivity" > /dev/null
for _ in $(seq 30); do locked && break; sleep 1; done
if ! locked; then
  echo "The app runs, but Android did not let it lock the tablet, so visitors can leave the app. Android says:"
  echo "$reason" | sed -n 's/.*Exception: //p; s/^Error: //p' | head -n 1
  echo "Remove every account under Settings > Accounts and any other kiosk app, then run this again."
  exit 1
fi

echo "Locked. Restarting the tablet, so that the app is also its home screen."
# Android writes down which app is home only some ten seconds after it was told.
sleep 20
"$adb" -s "$serial" reboot
sleep 10
"$adb" -s "$serial" wait-for-device
for _ in $(seq 180); do [ "$(on getprop sys.boot_completed 2>/dev/null || true)" = 1 ] && break; sleep 1; done
for _ in $(seq 30); do locked && break; sleep 1; done
locked && echo "Done. Hold the lower left corner of the screen for three seconds to choose a PIN." || { echo "The app did not start after the restart."; exit 1; }

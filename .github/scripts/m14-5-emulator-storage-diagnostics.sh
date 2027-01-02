#!/usr/bin/env bash
set +e
echo "runner_temp=${RUNNER_TEMP:-unset}"
echo "github_workspace=${GITHUB_WORKSPACE:-unset}"
echo "pwd=$PWD"
if [ -z "${RUNNER_TEMP:-}" ] || [ -z "${GITHUB_WORKSPACE:-}" ]; then
  echo "Required GitHub runner path environment is missing" >&2
  exit 1
fi
OUT="$RUNNER_TEMP/m14-5-emulator-diagnostics"
mkdir -pv "$OUT"
test -d "$OUT" || { echo "Diagnostics output directory was not created: $OUT" >&2; exit 1; }

capture() {
  name="$1"
  shift
  {
    echo "### $name"
    echo "captured_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
    "$@"
    echo "exit_code=$?"
  } > "$OUT/$name.txt" 2>&1
}

adb wait-for-device
capture adb-devices adb devices -l

# ADB connectivity is not equivalent to Android boot completion.
# Poll for a bounded period and preserve the final state either way.
BOOT_READY=0
for i in $(seq 1 60); do
  BOOT_STATE="$(adb shell getprop sys.boot_completed 2>&1 | tr -d '\r')"
  echo "boot_poll=$i sys.boot_completed=$BOOT_STATE" >> "$OUT/boot-readiness-poll.txt"
  if [ "$BOOT_STATE" = "1" ]; then
    BOOT_READY=1
    break
  fi
  sleep 5
done
capture boot-properties adb shell getprop
capture boot-completed adb shell getprop sys.boot_completed
capture sdk-version adb shell getprop ro.build.version.sdk
echo "boot_ready=$BOOT_READY" >> "$OUT/boot-readiness-poll.txt"
if [ "$BOOT_READY" -ne 1 ]; then
  capture boot-timeout-last-logcat adb logcat -d -b all -v threadtime
  capture boot-timeout-mount-list adb shell sm list-volumes all
  capture boot-timeout-storage adb shell dumpsys storage
  echo "boot readiness timed out; diagnostics captured" > "$OUT/boot-readiness-status.txt"
else
  echo "boot readiness confirmed" > "$OUT/boot-readiness-status.txt"
fi
capture mount-list adb shell sm list-volumes all
capture filesystem-space adb shell df -h
capture dumpsys-mount adb shell dumpsys mount
capture dumpsys-storage adb shell dumpsys storage
capture dumpsys-media-services adb shell sh -c "dumpsys -l | grep -i media"

# Sample volume state over time to detect mount transitions without
# creating files, querying media content, or changing permissions.
for i in 1 2 3 4 5 6; do
  {
    echo "sample=$i"
    echo "captured_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
    adb shell sm list-volumes all
    adb shell df -h /storage/emulated/0 /data
  } >> "$OUT/volume-stability-samples.txt" 2>&1
  sleep 10
done

# Discover installed MediaProvider package names and live media/FUSE
# processes rather than assuming one process name is universal.
capture media-provider-packages adb shell sh -c "pm list packages -f | grep -i media"
capture media-provider-package-details adb shell dumpsys package com.google.android.providers.media.module
capture media-provider-processes adb shell sh -c "ps -A | grep -iE 'media|fuse|externalstorage'"
capture media-provider-exit-info adb shell dumpsys activity exit-info
capture media-metrics adb shell dumpsys media.metrics

adb logcat -d -b all -v threadtime 2>&1 | grep -iE 'MediaProvider|MediaStore|external_primary|VolumeInfo|StorageManager|FUSE|fuse|mount|ANR|Fatal signal|has died' > "$OUT/mediaprovider-storage-logcat-filtered.txt"
echo "logcat_capture_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$OUT/mediaprovider-storage-logcat-filtered.txt"

capture final-adb-state adb get-state
capture final-volume-state adb shell sm list-volumes all

{
  echo "diagnostics_only=true"
  echo "lifecycle_tests_executed=false"
  echo "production_files_modified=false"
  echo "manifest_modified=false"
  echo "MP04_executed=false"
} > "$OUT/scope-and-safety.txt"

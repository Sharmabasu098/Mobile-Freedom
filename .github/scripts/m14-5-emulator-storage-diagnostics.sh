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

capture_shell() {
  name="$1"
  command_text="$2"
  {
    echo "### $name"
    echo "captured_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
    adb shell sh -c "$command_text"
    echo "exit_code=$?"
  } > "$OUT/$name.txt" 2>&1
}

capture_media_process_state() {
  label="$1"
  {
    echo "label=$label"
    echo "captured_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
    echo "--- volume state ---"
    adb shell sm list-volumes all
    echo "--- storage and mount services ---"
    adb shell dumpsys mount
    echo "--- MediaProvider / FUSE processes ---"
    adb shell ps -A | grep -iE 'media|fuse|externalstorage' || true
    echo "--- candidate MediaProvider PIDs ---"
    adb shell pidof com.google.android.providers.media.module
    adb shell pidof com.android.providers.media.module
    echo "--- MediaProvider service registrations ---"
    adb shell dumpsys -l | grep -iE 'media|storage|mount' || true
    echo "--- MediaProvider package discovery ---"
    adb shell pm list packages -f | grep -iE 'media|externalstorage' || true
    echo "--- exit-info ---"
    adb shell dumpsys activity exit-info
  } > "$OUT/$label.txt" 2>&1
}

adb wait-for-device
capture adb-devices adb devices -l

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
  capture boot-timeout-mount-service adb shell dumpsys mount
  echo "boot readiness timed out; diagnostics captured" > "$OUT/boot-readiness-status.txt"
else
  echo "boot readiness confirmed" > "$OUT/boot-readiness-status.txt"
fi

# Fresh-boot baseline: capture state immediately, then after a quiet settling window.
capture_media_process_state baseline-immediate
capture filesystem-space adb shell df -h
capture mount-service-baseline adb shell dumpsys mount
capture storage-manager-service-list adb shell dumpsys -l
capture media-provider-package-list adb shell pm list packages -f
capture media-provider-package-filtered adb shell sh -c "pm list packages -f | grep -iE 'media|externalstorage' || true"
capture dropbox-data-app-anr-baseline adb shell dumpsys dropbox --print data_app_anr
capture dropbox-system-app-anr-baseline adb shell dumpsys dropbox --print system_app_anr
capture anr-directory-baseline adb shell sh -c "ls -la /data/anr 2>&1"
sleep 60
capture_media_process_state baseline-after-settle

# High-resolution timeline: sample volume state, MediaProvider process identity,
# service registrations and process exit history together at each interval.
for i in $(seq 1 12); do
  capture_media_process_state "timeline-sample-$i"
  sleep 5
done

# Capture ANR traces and dropbox after timeline. Access may be denied on user builds;
# preserve the exact command output and exit status rather than assuming availability.
capture anr-directory-final adb shell sh -c "ls -la /data/anr 2>&1"
capture anr-trace-file-metadata adb shell sh -c "find /data/anr -maxdepth 1 -type f -exec ls -l {} \\; 2>&1"
capture anr-traces-readable adb shell sh -c 'for f in /data/anr/*; do [ -f "$f" ] || continue; echo "===== $f ====="; cat "$f"; done 2>&1'
capture dropbox-data-app-anr-final adb shell dumpsys dropbox --print data_app_anr
capture dropbox-system-app-anr-final adb shell dumpsys dropbox --print system_app_anr
capture final-exit-info adb shell dumpsys activity exit-info
capture final-mount-service adb shell dumpsys mount
capture final-storage-service adb shell dumpsys storage
capture final-media-metrics adb shell dumpsys media.metrics

adb logcat -d -b all -v threadtime 2>&1 | grep -iE 'MediaProvider|MediaStore|ExternalStorageService|external_primary|VolumeInfo|StorageManager|StorageSession|FUSE|fuse|mount|ANR|Fatal signal|has died' > "$OUT/mediaprovider-storage-logcat-timeline.txt"
echo "logcat_capture_utc=$(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$OUT/mediaprovider-storage-logcat-timeline.txt"

capture final-adb-state adb get-state
capture final-volume-state adb shell sm list-volumes all

{
  echo "diagnostics_only=true"
  echo "fresh_emulator_boot=true"
  echo "stable_volume_baseline_window_seconds=60"
  echo "timeline_samples=12"
  echo "timeline_interval_seconds=5"
  echo "lifecycle_tests_executed=false"
  echo "production_files_modified=false"
  echo "manifest_modified=false"
  echo "MP04_executed=false"
} > "$OUT/scope-and-safety.txt"

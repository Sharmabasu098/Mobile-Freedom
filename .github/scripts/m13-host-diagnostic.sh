#!/usr/bin/env bash
set +e
diag="$GITHUB_WORKSPACE/m13-host-diagnostics"
mkdir -p "$diag" || exit 1
echo "=== Emulator observation start ===" | tee "$diag/host-timeline.log"
date -u +"UTC %Y-%m-%dT%H:%M:%SZ" | tee -a "$diag/host-timeline.log"
adb devices -l | tee "$diag/adb-before-observation.txt"
adb shell getprop sys.boot_completed | tee "$diag/guest-boot-state.txt"
adb logcat -c
adb logcat -v threadtime -b all > "$diag/guest-logcat-live.txt" 2>&1 &
LOGCAT_PID=$!
(
  for sample in $(seq 1 24); do
    echo "=== SAMPLE $sample UTC $(date -u +%Y-%m-%dT%H:%M:%SZ) ==="
    vm_stat
    echo "--- emulator/qemu process list ---"
    pgrep -alf 'emulator|qemu' || true
    ps -axo pid,ppid,state,%cpu,%mem,rss,etime,command | grep -E '[e]mulator|[q]emu' || true
    sleep 5
  done
) > "$diag/host-resource-timeline.log" 2>&1 &
MONITOR_PID=$!
wait "$MONITOR_PID"
echo "=== Emulator observation end ===" | tee -a "$diag/host-timeline.log"
date -u +"UTC %Y-%m-%dT%H:%M:%SZ" | tee -a "$diag/host-timeline.log"
adb devices -l > "$diag/adb-after-observation.txt" 2>&1 || true
adb shell getprop sys.boot_completed > "$diag/guest-boot-state-after.txt" 2>&1 || true
adb logcat -d -v threadtime -t 10000 > "$diag/guest-logcat-final.txt" 2>&1 || true
{
  echo "=== Emulator/qemu processes before runner cleanup ==="
  pgrep -alf 'emulator|qemu' || true
  ps -axo pid,ppid,state,%cpu,%mem,rss,etime,command | grep -E '[e]mulator|[q]emu' || true
} > "$diag/emulator-process-before-cleanup.txt" 2>&1
{
  echo "=== Host memory before runner cleanup ==="
  vm_stat
} > "$diag/host-memory-before-cleanup.txt" 2>&1
kill "$LOGCAT_PID" 2>/dev/null || true
wait "$LOGCAT_PID" 2>/dev/null || true
exit 0

#!/usr/bin/env bash
# Isolated a11y1001 run and live-emulator diagnostics.
# Keep this as one Bash process: android-emulator-runner invokes each script
# line separately when given a multiline inline script.
set +e
mkdir -p m13-a11y1001-diagnostics/anr
CAPTURE_LOG="m13-a11y1001-diagnostics/in-emulator-thread-dump-capture.log"

adb logcat -c
adb logcat -b all -v threadtime > m13-a11y1001-diagnostics/logcat-live.txt 2>&1 &
LOGCAT_PID=$!

chmod +x ./scripts/gradle-with-429-retry.sh
./scripts/gradle-with-429-retry.sh ./gradlew --no-parallel --max-workers=1 :app:connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class=in.mobilefreedom.toolkit.M13A11y1001LargeFontInstrumentedTest#a11y1001_largeFontCategoryChipsStaySingleLineAndHorizontallyScrollable
TEST_EXIT=$?
echo "a11y1001 instrumentation exit code: $TEST_EXIT"

# Capture guest-side ANR evidence while the emulator is still available.
{
  echo "=== Capture timestamp (UTC) ==="
  date -u
  echo "=== ADB devices before emulator teardown ==="
  adb devices -l
  echo "=== Emulator boot state ==="
  adb shell getprop sys.boot_completed
  echo "=== system_server PID ==="
  SYSTEM_SERVER_PID="$(adb shell pidof system_server | tr -d '\r')"
  echo "$SYSTEM_SERVER_PID"
  echo "=== Last Activity ANR report ==="
  adb shell dumpsys activity lastanr
  echo "=== ANR trace directory listing ==="
  adb shell ls -lt /data/anr
  echo "=== Attempt adb root for readable emulator ANR traces ==="
  adb root
  adb wait-for-device
  echo "=== Request Java thread dump from system_server (SIGQUIT) ==="
  SYSTEM_SERVER_PID="$(adb shell pidof system_server | tr -d '\r')"
  echo "$SYSTEM_SERVER_PID"
  if [ -n "$SYSTEM_SERVER_PID" ]; then
    adb shell kill -3 "$SYSTEM_SERVER_PID"
    echo "SIGQUIT request exit code: $?"
    sleep 5
  else
    echo "system_server PID unavailable; SIGQUIT dump not requested."
  fi
  echo "=== Pull system ANR traces ==="
  adb pull /data/anr m13-a11y1001-diagnostics/anr
  echo "ANR trace pull exit code: $?"
  echo "=== Pull current traces.txt if present ==="
  adb pull /data/anr/traces.txt m13-a11y1001-diagnostics/anr/traces.txt
  echo "traces.txt pull exit code: $?"
  echo "=== Guest memory ==="
  adb shell dumpsys meminfo
  echo "=== Guest CPU ==="
  adb shell dumpsys cpuinfo
} > "$CAPTURE_LOG" 2>&1

# Stop logcat only after all guest-side captures have been attempted.
kill "$LOGCAT_PID" 2>/dev/null || true
wait "$LOGCAT_PID" 2>/dev/null || true
grep -E 'M13_A11Y1001_LIFECYCLE|ActivityTaskManager|ActivityManager' m13-a11y1001-diagnostics/logcat-live.txt > m13-a11y1001-diagnostics/lifecycle-live.log || true
echo "Capture log: $CAPTURE_LOG"
echo "Lifecycle log bytes: $(wc -c < m13-a11y1001-diagnostics/lifecycle-live.log 2>/dev/null)"
exit "$TEST_EXIT"

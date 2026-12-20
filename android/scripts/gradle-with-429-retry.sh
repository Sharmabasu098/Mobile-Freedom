#!/usr/bin/env bash
set -euo pipefail

# Run emulator readiness checks and a Gradle command with bounded HTTP 429 retries.
adb wait-for-device
adb shell 'until [ "$(getprop sys.boot_completed)" = "1" ]; do sleep 2; done'
adb get-state
adb shell getprop ro.build.version.sdk
adb shell dumpsys meminfo
chmod +x ./gradlew

if [ "$#" -eq 0 ]; then
  echo "Usage: $0 <gradle-command> [args...]" >&2
  exit 2
fi

run_gradle_with_429_retry() {
  local attempt=1
  local max_attempts=4
  local delay_seconds=15
  local log_file
  local exit_code

  while true; do
    log_file="/tmp/gradle-attempt-${attempt}.log"
    echo "Gradle attempt ${attempt}/${max_attempts}: $*"
    if "$@" >"${log_file}" 2>&1; then
      cat "${log_file}"
      return 0
    else
      exit_code=$?
      cat "${log_file}"
      if ! grep -Eqi 'HTTP 429|Too Many Requests|status code: 429' "${log_file}"; then
        echo "Gradle failed for a non-429 reason; not retrying."
        return "${exit_code}"
      fi
      if [ "${attempt}" -ge "${max_attempts}" ]; then
        echo "Maven Central HTTP 429 persisted after ${max_attempts} attempts."
        return "${exit_code}"
      fi
      echo "Maven Central HTTP 429 detected; waiting ${delay_seconds}s before retry."
      sleep "${delay_seconds}"
      attempt=$((attempt + 1))
      delay_seconds=$((delay_seconds * 2))
    fi
  done
}

run_gradle_with_429_retry "$@"

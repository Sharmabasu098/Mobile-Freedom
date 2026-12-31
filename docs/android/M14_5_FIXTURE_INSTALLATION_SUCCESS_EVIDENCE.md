# M14.5 — Fixture Installation Success Evidence

Status: FIXTURE INSTALLATION VERIFIED — separate from Android instrumentation outcome.
Branch: `m14.5-exact-duplicate-test-first`
Workflow: M14.5 Android Instrumentation Readiness
Run: #32
Run ID: `52859753861`
Job ID: `163637959752`
Commit: `2d58f984207165eb2e2462c9fa542b4dae46bb5b`
Date: 2026-12-30 UTC

## 1. Pre-install ADB and Package Manager state

Immediately before installing the fixture APK, the workflow recorded:

- ADB device: `emulator-5554`, state `device`.
- `adb get-state`: `device`.
- `sys.boot_completed`: `1`.
- `service check package`: `Service package: found`.
- `cmd package list packages`: completed successfully and returned package entries.

This is the observed pre-install baseline for this run.

## 2. Fixture APK installation result

Command:

```sh
adb install -r permissionfixture/build/outputs/apk/debug/permissionfixture-debug.apk
```

Observed exit code: `0`

Observed command output:

```text
Performing Streamed Install
Success
```

The fixture package listing then returned:

```text
package:in.mobilefreedom.permissionfixture
```

## 3. Installed APK path verification

Command:

```sh
adb shell pm path in.mobilefreedom.permissionfixture
```

Observed output:

```text
package:/data/app/~~UD_sn4qp8i4vn6eeYJ3U7A==/in.mobilefreedom.permissionfixture-kKx4LHou4i97vATV1mTmFg==/base.apk
```

The workflow validated that the result contained a `package:/data/app/` path. Package Manager also listed the fixture provider authority `in.mobilefreedom.permissionfixture.media`.

Conclusion: **Fixture APK installation and package-path verification succeeded in Run #32.** This is installation evidence only; it is not permission-lifecycle acceptance evidence and does not establish provider resolution from the instrumentation process.

## 4. Separate Emulator / Graphics failure

After the fixture installation and path checks, the workflow proceeded to build the instrumentation APK and launch `:app:connectedDebugAndroidTest`.

During that test task, the emulator log recorded:

```text
ERROR | Failed to find ColorBuffer: 118
ERROR | Failed to bind to texture: invalid color buffer.
```

Gradle then reported `:app:connectedDebugAndroidTest FAILED` because there were failing tests. The workflow action subsequently terminated the emulator; the later always-run diagnostics therefore found no connected device.

Classification: **separate Emulator/Graphics diagnostic failure during the instrumentation stage**. It must not be reclassified as fixture installation failure. The available excerpt does not by itself prove that the graphics errors were the sole cause of every test failure; the JUnit report requires its own test-level inspection.

## 5. Scope and exclusions

- This record documents Run #32 installation evidence only.
- No provider-resolution conclusion is made.
- MP-01–MP-06 are not evaluated or advanced by this record.
- No production-code changes are included in this evidence commit.
- Existing PASS tests are not modified or rerun as part of this documentation.
- No merge is authorized.
- M14.5 and M14 remain IN PROGRESS.


## 6. JUnit artifact clarification (Run #32)

The uploaded Android JUnit XML was separately downloaded and inspected. It reports 16 test methods total: 9 existing M14.5 Android adapter/detector tests passed, and 7 methods in `M14MediaStorePermissionLifecycleInstrumentedTest` failed. All 7 failures occurred in the shared cleanup/setup path at `fixtureResolver()`, with the assertion that the fixture provider was not visible to the instrumentation APK (`in.mobilefreedom.toolkit.test`). The failure happened before the MP permission-lifecycle assertions could execute.

This is **not valid RED or GREEN evidence for MP-01–MP-06**, and no permission behavior conclusion can be drawn from those six MP method failures. It also means the prior workflow run did in fact include the MP test class despite the intended boundary. This evidence addendum records that fact transparently; it does not authorize continuing provider-resolution work or rerunning MP tests.

The 9 existing M14.5 Android adapter/detector tests in this same run are reported PASS, but this run is not being used to replace the preserved earlier baseline or to claim a new overall milestone PASS.

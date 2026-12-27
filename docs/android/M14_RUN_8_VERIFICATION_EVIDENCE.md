# M14 Run #8 — Targeted Verification Evidence

**Status:** PASS for the scoped M14 analyzer tests in this run only. This is not an M14 milestone PASS.

## Run identity

- Repository: `Sharmabasu098/Mobile-Freedom`
- Branch: `m14-storage-implementation`
- Workflow: `M14 Storage Analyzer Targeted Tests`
- Run: **#8**
- Run ID: `52082883962`
- Result: **completed / success**
- Workflow configuration commit (run-triggering HEAD): `d5da7875f5661f95a5fee6d5b773d913cdb7b323`
- Run URL: https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52082883962
- Job ID: `161043541023`
- Job: `M14 focused unit and storage instrumentation tests`
- Job result: **completed / success**

## Verified steps

All setup and test steps in the single job completed successfully:

1. Checkout M14 implementation branch — PASS
2. Set up JDK 17 — PASS
3. Set up Android SDK — PASS
4. Set up Gradle — PASS
5. Run only M14 JVM unit tests — PASS
   - Exact command: `./gradlew --no-daemon :app:testDebugUnitTest --tests "in.mobilefreedom.toolkit.M14StorageAnalyzerTest"`
   - Log reports `BUILD SUCCESSFUL in 15s`.
6. Run M14 StatFs test on Android emulator — PASS
   - Emulator: AVD `test`, API 35
   - Exact command: `./gradlew --no-daemon :app:connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class=in.mobilefreedom.toolkit.M14StorageAnalyzerStorageInstrumentedTest`
   - Log confirms `Running tests on devices: test(AVD) - 15` and `BUILD SUCCESSFUL in 3m 17s`.
7. Emulator termination and job cleanup — completed successfully.

## Scope covered

- M14 JVM test class: `M14StorageAnalyzerTest` (the focused unit-test suite for storage argument validation, large-file threshold boundaries, and SHA-256 behavior).
- Android instrumentation class: `M14StorageAnalyzerStorageInstrumentedTest` (executes the `StatFs`-backed filesystem-capacity check on Android runtime using the app's internal files directory).
- Workflow ran only the named M14 JVM test class and the named M14 instrumentation test class.

## Audit notes

- Run #7 failed before executing the Android instrumentation test because the hosted Linux runner could not start the emulator with hardware acceleration disabled. The log showed: `Software CPU emulation (-accel off) is not supported`.
- The isolated workflow configuration was updated to set `ANDROID_I_WANT_MY_TCG=yes` for the emulator step.
- Run #8 then completed successfully, including emulator startup, the M14 JVM unit-test step, and the M14 Android instrumentation step.
- The Run #8 artifact listing returned no uploaded workflow artifacts. The authoritative retained execution evidence is the GitHub Actions run and its job logs at the URL above.

## Explicit limitations

This evidence proves only the focused analyzer contracts exercised by these tests. It does **not** establish completion or PASS of the full M14 milestone. MediaStore media analysis, large-file discovery/listing over user content, duplicate detection over real media, results review, permission/partial-access behavior, cancellation, and broader device/API coverage remain separate M14 work and verification.

No merge to `main` was performed as part of this evidence capture. Existing M13 PASS tests were not selected by this targeted workflow.

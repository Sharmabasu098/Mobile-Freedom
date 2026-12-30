# M14.5 — Test-First RED Evidence

**Status:** API-absence RED confirmed only; behavioral RED is not yet established.  
**Branch:** `m14.5-exact-duplicate-test-first`  
**Workflow run:** [Run #2 — 52434534146](https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52434534146)  
**Test commit:** `2cfc0ae9e1a2af38aec9b3886b3eec64c39481d6`  
**Workflow-targeting commit:** `70dceedfb2cf5603db1793f3372cde37fe03e333`

## Isolated execution

The workflow `.github/workflows/m14-media-test-first.yml` was updated only on this test-first branch to:
- trigger on pushes to `m14.5-exact-duplicate-test-first`;
- include the new M14.5 contract test path in its path filter;
- run only `in.mobilefreedom.toolkit.M14ExactDuplicateDetectorContractTest` using `:app:testDebugUnitTest`.

The following setup steps completed successfully: checkout, JDK 17, Android SDK, and Gradle setup.

Exact command:
```bash
./gradlew --no-daemon :app:testDebugUnitTest --tests "in.mobilefreedom.toolkit.M14ExactDuplicateDetectorContractTest"
```

## Observed result

- Test class discovered and executed: yes.
- Tests completed: **15**
- Failures: **15**
- Errors: **0** (Gradle summary)
- Cause: `java.lang.ClassNotFoundException` for the not-yet-implemented M14.5 contract types, originating at `M14ExactDuplicateDetectorContractTest.java:29`.
- Build outcome: expected non-zero exit (1), test task failed.
- Infrastructure/setup: successful; failure occurred in the selected test execution step.

This is valid RED evidence that the isolated test class is being compiled and executed and that the M14.5 production API does not yet exist. It is **not** evidence that the detailed behavioral contracts (hash correctness, streaming, cancellation, permission errors, grouping, savings, resource closure, or read-only behavior) have been fully tested. Those behavior tests must be added test-first before implementation is accepted.

## Scope and safety

- Only the new M14.5 test class and its isolated workflow targeting were added/updated.
- No production implementation was added.
- Existing M14.1–M14.4 PASS test files or evidence were not modified or rerun.
- No merge occurred; `main` was not changed.
- M14 remains **IN PROGRESS**.

## Next step

Expand the M14.5 test-first suite with behavioral tests using injectable fake readers/streams and deterministic fixtures. Keep the expected RED limited to absent M14.5 behavior. Only after the frozen contract tests are comprehensive should implementation begin.


## Addendum — Run #8 (final reviewed test-only suite)

**Workflow run:** [Run #8 — 52436378218](https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52436378218)  
**Commit:** `e8222c7f9b32abb0c7e7eb0b23c52e40f15d07dd`

- JDK 17, Android SDK, Gradle setup: successful.
- Main Android Java compilation: successful.
- M14.5 test source compilation: successful. The prior `Progress implements InvocationHandler` compile error was corrected in this commit.
- Tests executed: **22**
- Failed: **21**
- Passed: **1**
- Failure cause: `ClassNotFoundException` at the reflective lookup of the M14.5 production API types. The behavioral assertions did not reach a real detector implementation.
- Build outcome: test task failed with exit code 1, as expected while the production API is absent.

### Correct interpretation

Run #8 proves that the test sources compile and the selected tests execute. It confirms **API-absence RED only**. It does not establish behavioral RED or validate SHA-256, streaming, cancellation, error classification, duplicate grouping, savings, progress, or stream closure against production behavior.

### Scope confirmation

No fake detector, fake production class, or M14.5 production implementation was added. No M14.1–M14.4 PASS evidence was changed or rerun. No merge occurred. Production implementation requires separate project-owner authorization. M14 remains **IN PROGRESS**.


## Implementation authorization and first verification

The project owner explicitly authorized starting M14.5 implementation on the isolated test-first branch. The following production components were added there:
- `M14ContentReader` (single read-only `open(String)` method);
- `M14ScanCancellation` and `M14ScanProgressListener`;
- `M14ExactDuplicateDetector` with bounded 8192-byte SHA-256 streaming, cancellation checks, per-item error mapping, and try-with-resources stream closure;
- immutable `M14ItemScanOutcome`, `M14DuplicateGroup`, and `M14DuplicateScanResult`.

**First completed implementation verification:** [Run #17 — 52443367751](https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52443367751)  
**Commit:** `7e3706600dfd3a596449107db3cddd0a37df4bd8`  
**Result:** selected Gradle task `:app:testDebugUnitTest` completed successfully (`BUILD SUCCESSFUL in 14s`). The workflow executed both M14.5 test classes. This is an initial targeted unit/contract verification, not a milestone PASS or full Android acceptance result.

A later workflow-only update adds artifact retention for JUnit XML and HTML reports so future runs preserve exact test counts and failure details.

## Remaining verification and scope

- Add/verify remaining edge assertions (null constructor/list behavior, immutable result collections, and any additional contract gaps found during review).
- Review the uploaded JUnit XML from the report-retaining workflow run.
- Continue isolated M14.5 regression only; do not rerun M14.1–M14.4 PASS suites.
- No merge; no main changes. M14 remains **IN PROGRESS**.


## Follow-up implementation verification — Run #20

**Workflow:** [Run #20 — 52443698164](https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52443698164)  
**Tested commit:** `c7b9dca54901035cb775b3ba7a12c1608a8ada81`  
**JUnit artifact:** `m14-5-unit-test-reports-20` (artifact ID `18112960933`; retained until 2027-01-28)

JUnit XML was downloaded and inspected directly:
- `M14ExactDuplicateDetectorContractTest`: **7 tests, 0 failures, 0 errors, 0 skipped**.
- `M14ExactDuplicateDetectorBehaviorTest`: **17 tests, 0 failures, 0 errors, 0 skipped**.
- Total: **24 tests, 24 passed**.

The added runtime tests now verify immutable result collections, null reader/list rejection, and safe null cancellation/progress defaults. The earlier placeholder immutability assertion was removed.

**Interpretation:** This is a successful isolated JVM unit/contract test run for the current streaming detector and result model. It does not yet verify a concrete Android `ContentResolver` adapter, actual MediaStore permission/revocation behavior on devices, end-to-end UI wiring, or the complete M14.5 acceptance matrix. It is not M14.5 final PASS and does not change M14 overall status.


## Android instrumentation verification — Run #20

**Workflow:** [M14.5 Android Instrumentation Readiness — Run #20](https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52721807388)  
**Unit workflow:** [M14.5 Exact Duplicate Detector Verification — Run #35](https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52721807479)  
**Tested commit:** `db95dac10ad6aa14af7c0cf4d711ac072b61126e`  
**Branch:** `m14.5-exact-duplicate-test-first`  
**Android report artifact:** `m14-5-android-instrumentation-reports-20` (artifact ID `18230262661`; SHA-256 `36f61860a0cad92dff81cd4628c4b1b97c815c1ddd6f2965618d5b2416260939`; expires 2027-01-29)  
**Readiness artifact:** `m14-5-emulator-readiness-20` (artifact ID `18229609683`)

### Independently inspected JUnit XML

The Android report ZIP was downloaded and its JUnit XML inspected directly:

- `M14AndroidContentResolverReaderInstrumentedTest`: **5 tests, 0 failures, 0 errors, 0 skipped**.
- `M14ExactDuplicateDetectorAndroidAcceptanceTest`: **4 tests, 0 failures, 0 errors, 0 skipped**.
- **Total: 9 tests, 9 passed, 0 failures, 0 errors, 0 skipped.**

The passing Android tests cover the controlled ContentResolver adapter's URI validation, synthetic permission-denied and missing-item propagation, large-stream reading, early stream closure, detector grouping of identical content, bounded-buffer hashing, cancellation/stream closure, and per-item failure outcomes.

### Fixture and workflow readiness

The same workflow run completed successfully. Its readiness step passed ADB transport verification, Package Manager command readiness, installation of the separate-UID permission fixture APK, package registration verification, and `pm path` verification before running instrumentation tests.

### Scope and limitations

- This is **Android instrumentation gate PASS for the selected 9 tests** on the API 34 emulator.
- The controlled instrumentation ContentProvider is a synthetic test provider. Its permission-denied response does **not** establish real Android MediaStore runtime permission, revocation, or Android 14 selected/partial photo-library behavior.
- MP-01–MP-06 real MediaStore permission lifecycle tests remain pending; no real permission lifecycle acceptance is claimed here.
- This evidence is not M14.5 final PASS and does not change M14 overall status: **IN PROGRESS**.
- No merge occurred. The work remains on the isolated branch; M14.1–M14.4 PASS evidence and tests were not changed or rerun.

### Next gated step

Proceed with the separately planned non-owned MediaStore image/video fixture and MP-01–MP-06 test-first RED evidence. Do not add production manifest permission declarations until the real permission tests and fixture behavior have first been established as planned.

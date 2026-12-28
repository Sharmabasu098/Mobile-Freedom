# M14.2 — Targeted Acceptance Evidence Reconciliation

**Repository:** Sharmabasu098/Mobile-Freedom  
**Milestone:** M14 — Device Storage Analyzer  
**Scope recorded here:** M14.2 — read-only large-media discovery and MediaStore edge contracts  
**Evidence status:** TARGETED M14.2 ACCEPTANCE PASS  
**Overall M14 status:** NOT DECLARED PASS by this record  
**Change boundary:** Documentation-only commit; no production code or test changes in this evidence commit.

> This record preserves exact workflow/run and commit boundaries. A successful targeted M14.2 test run is not evidence that every M14 acceptance area, UI flow, device permission scenario, performance target, or the whole M14 milestone has passed.

## 1. Large-file discovery and Android MediaStore integration — Run #6

- GitHub Actions run: https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52317214079
- Run ID: `52317214079`
- Tested branch: `m14.2-large-file-implementation`
- Exact tested commit: `02eab3dad7312b0175dbfa20560396a1471cea22`
- Workflow conclusion: **SUCCESS**
- Job: **M14.2 targeted JVM and Android storage tests**
- JVM task: `:app:testDebugUnitTest --tests "in.mobilefreedom.toolkit.M14LargeFileDiscoveryTest"` — Gradle **BUILD SUCCESSFUL**.
- Android instrumentation job completed successfully; emulator boot and teardown steps completed successfully.
- Instrumentation report artifact: `m14-2-android-storage-reports-52317214079`
- Artifact ID: `18059116805`
- Artifact SHA-256: `e64aea4aa7cb35be97a9b24d256d166cf1fa8763acc4ea622945542cc089b487`
- The downloaded instrumentation XML reports **2 tests, 2 passed, 0 failures, 0 errors, 0 skipped**.

### Verified test coverage

The JVM contract class `M14LargeFileDiscoveryTest` covers:

- Inclusive threshold boundary.
- Exclusion below the threshold.
- Both image and video media kinds.
- Descending size ordering.
- Stable source ordering for equal sizes.
- Null list rejection.
- Non-positive threshold rejection.
- Null entry rejection.
- Unmodifiable result list.
- No mutation of the source list or media metadata.

The Android instrumentation class `M14LargeFileDiscoveryMediaStoreInstrumentedTest` covers:

- Read-only filtering/order of MediaStore image and video metadata.
- Controlled valid JPEG rows verifying threshold inclusion/exclusion and descending order.
- Cleanup restricted to the exact test-created MediaStore rows.

## 2. MediaStore edge contracts — Run #2

- GitHub Actions run: https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52320798386
- Run ID: `52320798386`
- Tested branch: `m14.2-query-edge-test-only`
- Exact tested commit: `8eebd0de0515d410b37c1ab0ee0ffca1c53c5db6`
- Workflow conclusion: **SUCCESS**
- Job: **Run only M14.2 MediaStore edge-case tests**
- Targeted Gradle task: `:app:testDebugUnitTest --tests "in.mobilefreedom.toolkit.M14MediaStoreQueryEdgeCaseTest"`
- Gradle output: **BUILD SUCCESSFUL**.
- The five test methods in the targeted class completed under the successful Gradle test task.
- No XML artifact was uploaded for this run; therefore this record does not claim an independently inspected XML report for Run #2.

### Verified test coverage

- Null image/video cursors return empty lists.
- Empty image/video cursors return empty lists and both cursors are closed.
- Provider `SecurityException` is propagated.
- Provider runtime exception is propagated.
- Cursor with a missing required column is rejected and still closed.

The two failing cases from the initial edge-contract Run #1 were addressed within the test harness: the test no longer relies on the Android framework URI constant for cursor selection, and it uses a JVM-safe tracked Cursor test double instead of `MatrixCursor`. Both cursor-close assertions remain present. The remaining three test methods' logic was retained.

## 3. Acceptance disposition

| Acceptance area | Evidence | Disposition |
|---|---|---|
| Large-file threshold and filtering | Run #6 JVM tests | PASS |
| Image and video metadata handling | Run #6 JVM + instrumentation | PASS |
| Descending/stable ordering | Run #6 JVM + instrumentation | PASS |
| Input validation and immutable results | Run #6 JVM tests | PASS |
| Real MediaStore controlled JPEG integration | Run #6 instrumentation XML | PASS |
| Null and empty cursor handling | Run #2 targeted edge class | PASS |
| Cursor closure, including malformed cursor | Run #2 targeted edge class | PASS |
| Provider exception propagation | Run #2 targeted edge class | PASS |

**M14.2 targeted disposition: PASS**, limited to the test contracts and integration checks listed above.

## 4. Explicit limits and change control

This evidence does not, by itself, establish:

- Full M14 Device Storage Analyzer acceptance.
- Complete permission-denied/revocation behavior on all supported Android versions/devices.
- Large-library performance or memory benchmark acceptance.
- Full UI/manual acceptance for M14.
- Any M15 cleanup or deletion functionality.

Preserve these successful runs and their exact tested commits. Do not rerun already-passing tests or change passing code without a concrete acceptance gap or failure. Keep production code unchanged for evidence-only updates. No merge is authorized by this document; any merge requires explicit project-owner permission.

**Final statement:** M14.2 targeted acceptance is recorded as PASS on the evidence above. Overall M14 remains subject to its remaining acceptance checklist and must not be marked PASS solely from this M14.2 record.

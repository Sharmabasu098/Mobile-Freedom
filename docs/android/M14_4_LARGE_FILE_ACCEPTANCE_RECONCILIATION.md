# M14.4 — Large-file Detection Acceptance Reconciliation

**Roadmap milestone:** M14.4 — Large-file detection  
**Status:** Targeted large-file discovery implementation and its recorded JVM/Android integration checks are PASS. Broader M14 acceptance remains IN PROGRESS.  
**Evidence branch:** `m14.2-large-file-implementation` (historical implementation branch name retained; no branch rename).  
**No merge:** No merge to `main` was performed.

## Roadmap acceptance intent

M14.4 requires a reliable list of large files with correct sizes. This record maps the existing historical “M14.2 Large File Discovery” implementation slice to the locked roadmap's M14.4 scope. It does not change roadmap names or order.

## Existing implementation

- `android/app/src/main/java/in/mobilefreedom/toolkit/M14LargeFileDiscovery.java`
- `android/app/src/main/java/in/mobilefreedom/toolkit/M14MediaStoreQuery.java`
- `android/app/src/main/java/in/mobilefreedom/toolkit/M14MediaItem.java`

The discovery utility:
- Uses MediaStore metadata records supplied by the caller; it does not open media content.
- Includes items whose size is greater than or equal to the positive threshold.
- Rejects a null list, null entries, and non-positive thresholds.
- Supports image and video metadata records.
- Sorts by size descending and preserves source order for equal sizes.
- Returns an unmodifiable result list containing the original records.
- Does not modify or delete source records or user media.

## Preserved targeted verification

### JVM implementation tests

- Branch: `m14.2-large-file-implementation`
- Workflow: M14.2 Large File Discovery Implementation Verification
- Run ID: `52292291520`
- Result: completed / success
- Run URL: https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52292291520
- Targeted class: `in.mobilefreedom.toolkit.M14LargeFileDiscoveryTest`
- Existing suite: 10 targeted test methods.
- No rerun requested; this existing PASS evidence is preserved.

### Android MediaStore integration

- Branch: `m14.2-large-file-implementation`
- Workflow: M14.2 MediaStore Large File Android Integration
- Run: **#6**
- Run ID: `52317214079`
- Tested commit: `02eab3dad7312b0175dbfa20560396a1471cea22`
- Result: completed / success
- Run URL: https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52317214079
- Job: `M14.2 targeted JVM and Android storage tests`
- Exact Android instrumentation class: `in.mobilefreedom.toolkit.M14LargeFileDiscoveryMediaStoreInstrumentedTest`
- Android instrumentation XML: 2 tests, 0 failures, 0 errors, 0 skipped.
- Artifact: `m14-2-android-storage-reports-52317214079`
- Artifact ID: `18059116805`
- Artifact SHA-256: `e64aea4aa7cb35be97a9b24d256d166cf1fa8763acc4ea622945542cc089b487`

Run #6 job steps verified the focused JVM test, KVM availability, API 35 emulator boot, the named Android instrumentation class, emulator teardown, and report upload. This is targeted evidence, not a complete M14 milestone result.

## Contract-to-evidence mapping

| Acceptance behavior | Existing evidence |
|---|---|
| Inclusive threshold boundary | JVM test `includesItemExactlyAtThreshold`; Android fixture threshold checks |
| Exclude below-threshold items | JVM test `excludesItemsBelowThreshold`; Android fixture checks |
| Images and videos supported | JVM mixed image/video test; MediaStore query integration |
| Correct descending size order | JVM ordering test; Android controlled MediaStore rows |
| Stable order for equal sizes | JVM test `preservesInputOrderForEqualSizes` |
| Null list / invalid threshold rejected | JVM validation tests |
| Null entries rejected | JVM validation test |
| Immutable returned list | JVM immutability test |
| Source list and metadata unchanged | JVM source-preservation test |
| Exact byte sizes from MediaStore metadata | Android fixture compares returned sizes to encoded JPEG byte lengths |
| User media is not modified by discovery | Discovery utility is metadata-only; integration fixture deletes only the exact rows it created |

## Test-fixture safety note

The Android integration test creates controlled JPEG rows to verify actual MediaStore size metadata. Its cleanup deletes only the exact URIs inserted by that test. This fixture setup/cleanup is test-only behavior; it is not a production large-file discovery operation and does not authorize deleting user media.

## Remaining M14.4 acceptance review

The existing evidence supports the core large-file filtering and MediaStore size integration slice. Before marking the roadmap M14.4 acceptance fully complete, review whether the approved product requirements additionally require:
- Explicit user-facing threshold selection/default and units.
- Behavior for inaccessible or permission-revoked MediaStore rows.
- Large result-set/paging or cancellation behavior, if required by the approved specification.
- End-to-end UI presentation of file name, media type, exact size, and limitations (otherwise tracked under M14.6).

Do not add these as new scope without checking the approved product specification. Do not rerun existing PASS tests merely to refresh evidence.

## Change-control record

- This reconciliation is documentation-only.
- No production source or test file was changed.
- Existing M14.2/JVM/Android PASS evidence was not rerun or altered.
- No other milestone's tests were selected or changed.
- No merge to `main` was performed.
- M14.4 targeted evidence is recorded; **overall M14 remains IN PROGRESS and must not be marked PASS**.

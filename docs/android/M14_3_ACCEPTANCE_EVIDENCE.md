# M14.3 — MediaStore Query Acceptance Evidence

**Status:** TARGETED PASS for the 13 frozen MediaStore query contracts only.  
**Milestone status:** M14 remains IN PROGRESS. This record does not declare M14 or M14.3's broader media-analysis scope complete.  
**Branch:** `m14-mediastore-query-implementation`  
**No merge:** No merge to `main` was performed.

## Verified run

- Repository: `Sharmabasu098/Mobile-Freedom`
- Workflow: `M14.3 MediaStore Query — Reliable Instrumented Test`
- Run number: **#13**
- Run ID: `52430377065`
- Result: **completed / success**
- Tested commit: `d3cd4a5b4a59c8cf2c67bdd9a6a44e991befaba9`
- Run URL: https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52430377065
- Artifact: `m14-3-query-reliability-52430377065`
- Artifact ID: `18106791470`
- Artifact SHA-256: `c3810453d30a29e0695a4f6499f482ce6e919a90f6623bc086b8bf4aba7b4e5e`
- Workflow commit: `d3cd4a5b4a59c8cf2c67bdd9a6a44e991befaba9`

## Execution evidence

All workflow stages completed successfully:

1. Checkout exact implementation-branch workflow commit — PASS
2. JDK 17 setup — PASS
3. Runner-provided Android SDK configuration — PASS
4. Required SDK package installation and verification — PASS
5. Android emulator host library installation — PASS
6. KVM preflight, with no TCG fallback — PASS
7. API 35 emulator creation and boot — PASS
8. ADB device readiness and Android boot completion — PASS
9. Exact targeted instrumentation class execution — PASS
10. Device diagnostics capture — PASS
11. Emulator teardown — PASS
12. XML/HTML/diagnostic artifact upload — PASS

Exact instrumentation class:

`in.mobilefreedom.toolkit.M14MediaStoreQueryInstrumentedTest`

Exact Gradle task:

```bash
./gradlew --no-daemon :app:connectedDebugAndroidTest "-Pandroid.testInstrumentationRunnerArguments.class=in.mobilefreedom.toolkit.M14MediaStoreQueryInstrumentedTest"
```

## Frozen 13-contract results

The uploaded Android instrumentation XML was inspected. It records **13 tests, 0 failures, 0 errors, 0 skipped**.

| # | Frozen contract | Result |
|---:|---|---|
| 1 | Query Images collection and map metadata | PASS |
| 2 | Query Videos collection and map metadata | PASS |
| 3 | Reject null query client | PASS |
| 4 | Null cursor returns empty list | PASS |
| 5 | Empty cursor returns empty list | PASS |
| 6 | Skip rows with invalid required metadata | PASS |
| 7 | Close cursor after successful query | PASS |
| 8 | Close cursor when rows are skipped | PASS |
| 9 | Query path exposes only read operation | PASS |
| 10 | Skip rows with null required metadata | PASS |
| 11 | Missing required cursor column fails clearly | PASS |
| 12 | Propagate provider SecurityException | PASS |
| 13 | Propagate provider runtime failure | PASS |

The read-only boundary is also visible in the implementation: `M14MediaStoreQueryClient` exposes only `query(Uri, String[])`; the `ContentResolver` adapter calls `ContentResolver.query()`. No insert, update, delete, file-open, or content-mutation method is present in this query slice.

## Implementation reviewed

- `android/app/src/main/java/in/mobilefreedom/toolkit/M14MediaStoreQuery.java`
- `android/app/src/main/java/in/mobilefreedom/toolkit/M14MediaStoreQueryClient.java`
- `android/app/src/main/java/in/mobilefreedom/toolkit/M14MediaItem.java`
- `android/app/src/androidTest/java/in/mobilefreedom/toolkit/M14MediaStoreQueryInstrumentedTest.java`

The query engine uses separate external Images and Videos collection URIs, requests a fixed metadata projection, treats a null cursor as empty, skips invalid rows, fails clearly for missing projected columns, propagates provider/security failures, and closes non-null cursors in a `finally` block.

## Evidence correction / parser history

Run #12 (`52426601647`) executed the same 13 contracts and its XML artifact recorded 13 tests, 0 failures, 0 errors, 0 skipped, but the workflow job was marked failed because its summary parser inspected the outer XML root rather than nested `testsuite` elements.

The parser was corrected in commit `d3cd4a5b4a59c8cf2c67bdd9a6a44e991befaba9`. Run #13 then completed successfully, including the test step, report validation, artifact upload, and job completion. Run #13 is the authoritative end-to-end workflow PASS record.

## Scope boundaries and remaining M14 acceptance work

This evidence verifies only the frozen query contracts for Images and Videos. It does **not** prove complete media-analysis functionality for every other approved media category, Android permission/partial-access behavior across API versions, cancellation, paging/large result sets, or end-to-end UI/results review.

| M14 area | Current evidence/status | Remaining acceptance work |
|---|---|---|
| M14.1 — Android capability and permission audit | Contract/JVM evidence exists; Android runtime/API permission audit is not fully verified here | Complete documented API-level permission and SAF/MediaStore behavior review and required device/runtime checks |
| M14.2 — Storage information engine | Targeted storage and metadata evidence exists on its dedicated branches | Review complete acceptance checklist and retain existing PASS evidence; no unnecessary reruns |
| M14.3 — Media analysis | **13 frozen Images/Videos query contracts PASS** in Run #13 | Confirm approved media-category scope; verify permission/partial-access behavior, broader analysis integration, and any required cancellation/paging behavior |
| M14.4 — Large-file detection | Targeted large-file discovery evidence exists on its dedicated branch | Confirm end-to-end listing, exact byte sizes, threshold boundaries, inaccessible/invalid items, and supported media coverage against acceptance criteria |
| M14.5 — Duplicate detection | Not established by this Run #13 evidence | Verify exact duplicates only, hashing/input failure behavior, and false-positive boundaries with dedicated acceptance tests |
| M14.6 — Results UI and acceptance verification | Not established by this Run #13 evidence | Verify result presentation, limitations, permission/provider errors, empty states, accessibility, and complete M14 acceptance matrix |

## Change-control record

- No M14.3 production source or test file was modified to obtain Run #13.
- No existing PASS test from M13, M14.1, M14.2, or another milestone was changed or rerun as part of this evidence record.
- This commit adds documentation only.
- No merge to `main` is authorized or performed.
- **Overall M14 status remains IN PROGRESS; do not mark M14 PASS.**

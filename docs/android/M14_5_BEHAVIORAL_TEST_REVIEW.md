# M14.5 Behavioral Test Suite Review

**Branch:** `m14.5-exact-duplicate-test-first`  
**Review status:** API alignment reviewed; test suite requires the listed refinements before implementation authorization.  
**Production code:** unchanged.  
**Review basis:** frozen product contract, clarified test API contract, current ContractTest and BehaviorTest.

## 1. API alignment

| Contract surface | Current suite | Review |
|---|---|---|
| Reader injection | Reflection proxy for `M14ContentReader`; constructor lookup | Aligned in concept; contract test must assert exact public interface method signature and no mutation methods |
| Scan entry point | Finds any public three-argument `scan` method | Too permissive; assert exact `List, M14ScanCancellation, M14ScanProgressListener` signature and result type |
| Cancellation | Proxy invokes `isCancelled` | Aligned; test must also assert scan-level cancelled flag and no subsequent item opens |
| Progress | Proxy counts callbacks only | Incomplete; validate callback arguments, monotonic bytes, bounds, and completed-item progression |
| Outcome model | Reads status/hash reflectively | Incomplete; assert item reference, exact enum status, error behavior, and input-order outcomes |
| Group model | Reads digest, members, savings | Incomplete; assert member URI ordering and group digest ordering |
| Result model | Reads groups/outcomes/savings | Incomplete; assert cancellation flag and immutable result collections |
| Read-only boundary | Fake reader rejects unknown method at invocation | Insufficient alone; API contract test must verify the interface declares only `open(String)` |
| Stream lifecycle | Success and mid-read failure closure checked | Missing explicit open-failure, close-failure and cancellation/no-further-open assertions |

## 2. Existing behavioral assertions

The current 10 behavioral tests cover:
- known SHA-256 `abc` vector;
- same bytes across different names/MIME values;
- different bytes with matching metadata;
- large stream chunk bound;
- two empty files;
- mid-stream I/O failure with later-item continuation;
- permission denial without digest;
- cancellation and active stream closure;
- progress callback existence and successful closure;
- empty and singleton result/savings behavior.

These are useful foundations, but do not yet cover the entire frozen acceptance outline.

## 3. Required corrections before implementation authorization

1. **Large fixture memory:** current 4 MiB test allocates the complete payload twice (source and stream fixture). Replace with a deterministic generated InputStream and incremental expected SHA-256 calculation. Track the requested `len` argument as well as actual returned chunk size; asserting only actual read size does not prove the detector uses a bounded buffer.
2. **Cancellation:** make cancellation deterministic after a known read; include at least one second item and assert it is never opened. Assert `result.isCancelled()`, current status `CANCELLED`, no digest, and active stream closure.
3. **Failure mapping:** add separate tests for `SecurityException`, `FileNotFoundException`, checked `IOException`, and provider runtime exception. Assert exact status enum, no digest, and continuation for item-level failures.
4. **Close failures:** add a stream whose `close()` throws. The outcome must be `IO_FAILURE` with no digest even if EOF was reached.
5. **Savings:** cover three identical members and multiple duplicate groups. Define the retained member as the first member after deterministic URI sorting; savings = sum of sizes minus that retained member's size. Use equal-size fixtures for normal savings cases.
6. **Determinism:** assert members sorted by URI, groups sorted by SHA-256, and outcomes remain in input order.
7. **Progress:** capture callback tuples and assert nonnegative, bounded, monotonic bytes read; completed item count never decreases and stays within total items.
8. **Edge inputs:** assert null constructor reader and null item list rejection; null cancellation/progress listener use their documented defaults.
9. **No mutation:** verify `M14ContentReader` has exactly one declared method, `open(String)`, and no mutation surface.
10. **Hash correctness:** assert lowercase 64-character digest and include a multi-block known vector, not only `abc`.

## 4. Contract clarifications

- The detector must not rely on metadata size to stop reading or declare success. EOF is the only complete-content boundary; metadata size is used for progress and informational savings.
- A stream close failure invalidates an otherwise complete digest.
- A null stream from a reader is treated as `ITEM_UNAVAILABLE` (equivalent to missing content), not as an empty file.
- If cancellation is already true before an item starts, do not open that item's URI; return a `CANCELLED` outcome and mark the scan cancelled.
- Deterministic retained member: after sorting a group's members by content URI ascending, the first member is the retained member for savings calculation.
- For inconsistent fake metadata where equal bytes have different sizes, savings is computed using metadata sizes and the deterministic retained member rule; such a fixture tests arithmetic only, not normal provider correctness.

## 5. RED and implementation boundary

Run #4 compiled the test sources and executed 25 tests, but all failed at class lookup. That is API-absence RED only. It is not behavioral RED because none of the behavioral assertions reached the detector.

A behavioral assertion cannot truthfully execute against a missing production detector without substituting a test-only implementation. Such a substitute is prohibited because it would test itself, not production code. Therefore:
- refine and statically review tests while production types are absent;
- do not add fake detector/algorithm classes;
- do not label API absence as behavioral RED;
- obtain separate project-owner authorization before adding production M14.5 classes;
- once authorized, run only the isolated M14.5 suite and record the first true behavioral result.

## 6. Scope guard

No production implementation, Android permission changes, UI changes, changes to M14.1–M14.4, reruns of their PASS tests, or merge. M14 remains IN PROGRESS.

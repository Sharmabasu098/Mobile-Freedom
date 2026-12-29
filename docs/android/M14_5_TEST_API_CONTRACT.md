# M14.5 — Exact Duplicate Detector Test API Contract

**Status:** TEST CONTRACT — design clarification only; not production implementation.
**Branch:** `m14.5-exact-duplicate-test-first`
**Authority:** `M14_5_EXACT_DUPLICATE_CONTRACT_FROZEN.md` remains the product/acceptance source of truth.
**Change boundary:** This document defines the minimum Java API required by the test suite. It does not authorize production classes, Android permission changes, UI work, or merge.

## 1. Required production API shape

All types are in package `in.mobilefreedom.toolkit`.

### `M14ContentReader`
A public interface with exactly one content-access operation:

```java
InputStream open(String contentUri) throws IOException;
```

- The detector owns and must close every non-null stream returned by `open`.
- Implementations may throw `SecurityException` for denied/revoked access, `FileNotFoundException` for missing/unavailable content, other `IOException` for read/provider I/O failure, or provider runtime exceptions.
- No write, update, delete, rename, move, insert, or mutation method belongs on this interface.

### `M14ScanCancellation`
A public interface:

```java
boolean isCancelled();
```

The detector checks cancellation before opening each item and between bounded stream reads. Once cancellation is observed, it stops opening/reading further items, closes the active stream, and marks the in-flight item CANCELLED with no digest.

### `M14ScanProgressListener`
A public interface:

```java
void onProgress(long bytesRead, long totalBytes, int completedItems, int totalItems);
```

Progress is best-effort and monotonic within one scan. `totalBytes` is the sum of nonnegative metadata sizes and may be zero. Progress must not require retaining file content. The detector may report an initial/final callback; tests should assert at least one callback for a non-empty readable scan, not an exact callback count.

### `M14ExactDuplicateDetector`
A public final class with an injectable reader constructor and one scan entry point:

```java
public M14ExactDuplicateDetector(M14ContentReader reader);
public M14DuplicateScanResult scan(
    List<M14MediaItem> items,
    M14ScanCancellation cancellation,
    M14ScanProgressListener progressListener);
```

- Null reader is rejected by the constructor.
- Null item list is rejected; an empty list is valid.
- Null cancellation means never cancelled; null progress listener means no-op.
- Each item is isolated: a non-cancellation failure becomes that item's outcome and processing continues.
- The detector uses a fixed-size buffer no larger than 8192 bytes. It never allocates a byte array proportional to file size and never reads the entire library into memory.
- A digest is published only after EOF is reached successfully and the stream closes successfully. A read or close failure invalidates the digest.
- A scan-level cancellation stops further items. Completed prior items may remain in the result; the in-flight item has CANCELLED status and no digest.

## 2. Result model

### `M14ItemScanOutcome`
Immutable value with:
- `getItem(): M14MediaItem`
- `getStatus(): Status`
- `getSha256(): String` — lowercase 64-character hex only for SUCCESS; null otherwise.
- `getError(): Throwable` — null for SUCCESS; diagnostic cause for failure where available.

Status enum values are exactly:
- `SUCCESS`
- `PERMISSION_DENIED` (including revoked access)
- `ITEM_UNAVAILABLE`
- `IO_FAILURE` (including provider read/runtime failure)
- `CANCELLED`

No non-success outcome may enter a duplicate group.

### `M14DuplicateGroup`
Immutable value with:
- `getSha256(): String`
- `getMembers(): List<M14MediaItem>` sorted by content URI ascending.
- `getPotentialSavingsBytes(): long` = sum of member sizes minus one retained member's size.

Only groups with at least two SUCCESS items sharing the complete SHA-256 digest are returned. Groups are sorted by digest ascending.

### `M14DuplicateScanResult`
Immutable value with:
- `getDuplicateGroups(): List<M14DuplicateGroup>`
- `getItemOutcomes(): List<M14ItemScanOutcome>` in input order.
- `getPotentialSavingsBytes(): long` = sum of group savings.
- `isCancelled(): boolean`

Empty, singleton, and all-unique inputs return no groups and zero savings. Empty files are valid; two empty files have the same SHA-256 and therefore form a group with zero byte savings.

## 3. Test fixture and assertion rules

- Fake reader maps content URI strings to synthetic `InputStream` instances; no real MediaStore, ContentResolver, disk file, or network access.
- Tracking streams record requested/read chunk sizes, bytes consumed, close calls, and injected failures.
- Large-file fixtures should generate bytes incrementally (or use a deterministic generated stream) rather than allocating a whole multi-megabyte source array; this keeps the test itself memory-bounded.
- Assert digest against independent known vectors and deterministic generated-content digests.
- For cancellation, trigger cancellation after a known read and assert: no further URI is opened, the current stream is closed, current outcome has no digest, and scan result is cancelled.
- For close failure, assert no digest is published even if EOF was reached.
- Permission, missing-item, checked I/O, and provider runtime failures must map to the distinct statuses above and must not abort later items.
- For groups of three equal-size files, savings are two file sizes. For distinct sizes sharing a digest (only possible with an inconsistent fake metadata fixture), savings uses the first retained member's metadata size; this edge should be separately identified as metadata inconsistency rather than treated as real content behavior.
- A fake reader has only `open`; this statically enforces the no-mutation boundary.

## 4. Current test status and honest RED interpretation

The current behavioral tests use reflection so they compile while the production API is absent. Run #4 compiled both test classes but all 25 tests failed at class lookup (`ClassNotFoundException`) before behavioral assertions ran. This is API-absence evidence only, not behavioral RED evidence.

**Important limitation:** Behavioral assertions cannot execute against a missing production detector without either (a) adding a fake detector/algorithm to test sources, which would not test production behavior and is not permitted, or (b) implementing the production API. Therefore this phase will not claim behavioral RED until the real implementation is introduced in its separately authorized implementation phase. Before then, tests can be refined and reviewed, but no fake production substitute will be added.

## 5. Out of scope

No production source changes; no Android permissions or UI changes; no changes to M14.1–M14.4; no reruns of their PASS tests; no merge. M14 remains IN PROGRESS.

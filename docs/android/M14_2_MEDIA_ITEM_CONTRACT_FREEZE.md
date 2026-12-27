# M14.2 MediaStore Item Contract Freeze

**Status:** FROZEN for the first `M14MediaItem` implementation slice.
**Test-first branch:** `m14-media-test-first`
**Scope:** Immutable metadata value object only. No MediaStore query, permission request, file I/O, or mutation is included in this slice.

## Contract

Factory signature:

`M14MediaItem.fromMediaStoreValues(String contentUri, String displayName, String mimeType, long sizeBytes, long modifiedAtSeconds)`

Successful creation returns an immutable record exposing:

- `getContentUri()`
- `getDisplayName()`
- `getMimeType()`
- `getSizeBytes()`
- `getModifiedAtSeconds()`
- `getMediaKind()` — `IMAGE` for image MIME types, `VIDEO` for video MIME types.

## Validation rules

1. URI must be a syntactically valid absolute `content://` URI with a non-empty authority.
2. Display name must not be null, empty, or whitespace-only. The supplied nonblank value is preserved.
3. MIME type must not be null, empty, or whitespace-only and must identify `image/*` or `video/*`. The supplied value is preserved.
4. Size in bytes must be non-negative. Zero is valid.
5. Modified timestamp in Unix seconds must be non-negative. Zero is valid.
6. Invalid input throws `IllegalArgumentException`.
7. The object is metadata-only and read-only; it does not open, copy, rename, move, delete, or modify the referenced content.

## Nine existing test contracts

| # | Test | Expected |
|---|---|---|
| 1 | `createsImageRecordAndPreservesMetadata` | IMAGE record preserves URI, name, MIME, size and timestamp |
| 2 | `createsVideoRecord` | Video MIME yields VIDEO kind |
| 3 | `acceptsZeroByteAndZeroTimestampValues` | Zero size and zero timestamp are accepted |
| 4 | `rejectsNullContentUri` | Null URI rejected |
| 5 | `rejectsNonContentUri` | `file://` URI rejected |
| 6 | `rejectsUnsupportedMimeType` | `text/plain` rejected |
| 7 | `rejectsNegativeSize` | Negative byte size rejected |
| 8 | `rejectsNegativeModifiedTime` | Negative timestamp rejected |
| 9 | `rejectsBlankDisplayNameAndMimeType` | Blank name and MIME rejected |

## Explicit boundaries

- These tests validate the metadata value object, not MediaStore access or device permissions.
- Android 13+ media permissions, Android 14+ selected-photo access, query projection, cursor handling, cancellation and permission revocation remain separate contracts.
- No storage permission is added by this slice.
- No M13 tests are changed or selected by the M14-only workflow.
- The earlier M14 Run #8 evidence remains on the separate `m14-storage-implementation` branch and is not modified here.

## RED baseline

- Workflow: M14 MediaStore Contract Tests
- Run #1 ID: `52085506094`
- Result: 9 tests completed, 9 failed at class lookup because `M14MediaItem` did not yet exist.
- This is a RED baseline, not evidence that the nine behaviors were individually exercised.
- Run: https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52085506094

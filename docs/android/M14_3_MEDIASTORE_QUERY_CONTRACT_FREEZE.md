# M14.3 MediaStore Query Contract Freeze

Status: **CONTRACT FROZEN — TEST-ONLY; NOT IMPLEMENTED; NOT PASS**

Branch: `m14-mediastore-query-test-first`

## Scope and safety boundary

This contract covers read-only metadata queries for images and videos through MediaStore. It does not request permissions, open media contents, modify files, delete files, or perform cleanup. Permission acquisition and user-consent flows remain outside this query component. No production query implementation is included in this freeze.

## Frozen behavior

1. Image query uses only `MediaStore.Images.Media.EXTERNAL_CONTENT_URI`.
2. Video query uses only `MediaStore.Video.Media.EXTERNAL_CONTENT_URI`.
3. The explicit projection is `_ID`, `DISPLAY_NAME`, `MIME_TYPE`, `SIZE`, and `DATE_MODIFIED`.
4. Each valid row maps to an immutable `M14MediaItem`; its item content URI is the selected collection URI with the row ID appended.
5. A null query client is rejected with `IllegalArgumentException`.
6. A null cursor or an empty cursor returns an empty list.
7. Rows with null/blank required metadata, unsupported MIME type, negative size, or negative modified timestamp are skipped. Other valid rows remain in the result.
8. A cursor missing a required projected column is a provider/schema contract violation and must fail clearly; it must not silently return partial results.
9. Every non-null cursor is closed after processing, including when row processing fails.
10. The query client exposes only a read operation; no insert, update, or delete API is part of this contract.
11. Provider/runtime errors propagate to the caller. In particular, `SecurityException` is not converted into an empty result.
12. A null cursor means no result; it is distinct from a thrown provider/permission error.

## Test coverage

The instrumented suite contains 13 contract tests:

- image collection and metadata mapping, including item content URI
- video collection and metadata mapping, including item content URI
- null query client rejection
- null cursor returns empty
- empty cursor returns empty
- invalid required metadata rows are skipped
- cursor closes after successful processing
- cursor closes when rows are skipped
- read-only query seam
- null required metadata rows are skipped
- missing required cursor column fails clearly
- provider `SecurityException` propagates
- provider runtime failure propagates

Tests use in-memory `MatrixCursor` data and a dynamic proxy for `M14MediaStoreQueryClient`. They do not access or mutate user media.

## Evidence and execution policy

- Earlier M14.3 RED evidence (Runs #7 and #9) remains historical evidence that the query engine was absent; it is not a behavioral validation of these 13 contracts.
- The report-capture workflow remains configured to upload HTML and XML instrumentation reports after failures.
- No workflow dispatch or CI run is part of this contract freeze.
- No old M13 PASS tests are to be rerun.
- No changes to `main`, no production query implementation, and no merge are authorized by this document.
- M14 milestone is not PASS. M14.3 remains test-contract frozen and implementation pending.

## Next stage

Implementation may be considered only as a separate, explicitly authorized stage and on a separate implementation branch. This frozen contract and the test-only branch must remain unchanged during that stage unless a contract change is explicitly approved.

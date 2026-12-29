# M14.5 — Exact Duplicate Detection Frozen Contract

**Status:** FROZEN — project-owner delegated product decisions applied for broad-device and large-library safety.  
**Milestone:** M14.5 — Exact duplicate detection only.  
**Branch:** `m14-media-test-first`  
**Scope:** Android-side, read-only exact duplicate identification for MediaStore Images and Videos.  
**Change control:** This freezes the contract only. It does not authorize production implementation, test edits, workflow edits, permissions changes, or merge.

## Product decisions

1. **Supported inputs:** MediaStore Images and Videos only, matching M14.3. Other file classes are out of scope unless separately approved.
2. **Hash access:** M14.5 may open read-only content streams for hashing. M14.3 metadata-query behavior remains unchanged.
3. **Large files:** No arbitrary fixed file-size cap. Hash using bounded-memory streaming. A file is eligible only if the platform/provider permits complete reading. If access fails, report an item-level error; never silently skip it or hash a partial stream.
4. **Cancellation and progress:** Required. The scan must support cooperative cancellation and report progress without requiring the full library in memory. Cancellation must stop further reads promptly, close the active stream, and must not produce a digest or duplicate result for an incompletely read item.
5. **Grouping and savings:** Group only by complete SHA-256 digest. Potential savings are informational only; no automatic deletion. Group members and groups must have deterministic ordering (members by stable content URI string; groups by digest).
6. **Failure reporting:** Keep per-item outcomes distinguishable: success/read-and-hash complete; permission/access denied or revoked; item missing/unavailable; I/O or provider read failure; cancelled. Any non-success outcome has no digest and cannot enter a duplicate group. One item's failure must not abort other items unless the whole scan is explicitly cancelled.
7. **Read-only guarantee:** No source file writes, metadata changes, rename, move, copy-over, insert, update, delete, or cleanup.

## Frozen acceptance contracts

| # | Contract | Expected behavior |
|---:|---|---|
| 1 | Identical content | Two or more readable files with identical bytes are grouped, even if names or MIME metadata differ. |
| 2 | Different content | Different bytes are never grouped, even if names, sizes, timestamps, or MIME types match. |
| 3 | Same name, different content | Same display name is not evidence of duplication. |
| 4 | SHA-256 correctness | Hash every byte in the complete stream; return canonical 64-character lowercase hexadecimal SHA-256. |
| 5 | Empty files | Zero-byte files are valid. Two empty files may group; empty and non-empty files do not. |
| 6 | Unreadable or inaccessible item | Report a typed item-level failure; do not treat it as empty or as a non-duplicate success. |
| 7 | Continue after item failure | Continue evaluating other items after a per-item failure. |
| 8 | Bounded memory | Use a fixed, bounded read buffer; never load an entire file or whole media library into memory. |
| 9 | Cancellation | Cancellation stops further work promptly, closes active resources, and excludes incomplete items from results. |
| 10 | Read-only | No source mutation or destructive operation. |
| 11 | Potential savings | For a group, sum member byte sizes minus one retained member's size. Informational only. |
| 12 | Empty / singleton / unique input | No duplicate groups and zero potential savings. |
| 13 | Deterministic output | Sort members by stable content URI string and groups by digest. |
| 14 | Resource lifecycle | Every opened stream is closed on success, failure, and cancellation. |
| 15 | Permission and provider failures | Distinguish access denial/revocation, missing/unavailable item, I/O/provider failure, and cancellation; never emit a digest for a failed or partial read. |

## Implementation constraints

- Metadata may shortlist candidates for efficiency, but metadata equality is never proof of duplication.
- SHA-256 over the complete content stream is the only duplicate identity criterion.
- Read in bounded chunks. The implementation must not allocate a byte array proportional to file size.
- A partial read, stream exception, access revocation, missing item, or cancellation invalidates the item's digest.
- Do not add arbitrary size thresholds or silently skip large files. Provider/platform limits are represented as item-level failures when a complete read cannot be obtained.
- Keep processing isolated per item. A single item failure does not abort the scan; explicit user cancellation does.
- Keep the feature on-device; no upload or remote hashing.

## Frozen acceptance test outline

- Identical bytes with different names group together.
- Identical bytes with differing MIME labels (where the provider allows) group together.
- Different bytes with the same name and size remain separate.
- Different bytes with the same name but different size remain separate.
- Known SHA-256 vectors produce exact digests.
- Two empty files group; empty plus non-empty do not.
- A stream that throws after partial data produces a typed failure and no digest.
- A failed item followed by readable duplicate files does not prevent those files from grouping.
- Cancellation during a stream closes it, produces no digest for that item, and stops additional reads.
- Progress advances without retaining all file contents.
- Permission revocation, missing content, I/O failure, and provider runtime failure are separately represented.
- Every stream closes on success, error, and cancellation.
- Source bytes, metadata, and URI identity remain unchanged.
- No insert, update, delete, rename, move, or overwrite operation occurs.
- Savings are correct for groups of two and three identical files and multiple groups.
- Empty, singleton, and all-unique input produce no groups and zero savings.
- Ordering is stable across repeated runs over the same item set.

## Explicit exclusions

- Visually similar images or similar videos.
- Perceptual hashes, ORB/SIFT matching, crop similarity, or fuzzy matching.
- Automatic deletion, cleanup, or deduplication.
- Reworking M14.1–M14.4 or rerunning their existing PASS tests.
- Changes to M13 or any other milestone.

## Next authorized phase

The contract is frozen. The next phase is a separate test-first implementation branch: add only the M14.5 contract tests first, verify expected RED against the absent implementation, then implement the minimum Android read-only streaming hasher and grouping logic. Preserve all existing PASS tests and evidence. Do not merge without separate explicit project-owner permission.

**M14 overall status remains IN PROGRESS.**

# M14.5 — Exact Duplicate Detection Contract Proposal

**Status:** PROPOSED — pending explicit project-owner approval.  
**Milestone:** M14.5 — Duplicate detection (exact duplicates only).  
**Scope:** Android-side, read-only exact duplicate identification for supported media.  
**Change control:** This proposal does not authorize implementation, test changes, workflow changes, permission changes, or merge.

## Goal

Identify files as duplicates only when their complete content is byte-for-byte identical, verified by SHA-256. Similar-looking images, visually similar videos, matching names, matching sizes, or matching metadata alone must never be reported as exact duplicates.

## Proposed frozen contracts

| # | Contract | Expected behavior |
|---:|---|---|
| 1 | Identical content | Two or more readable files with identical bytes are grouped as exact duplicates, even if names or MIME metadata differ. |
| 2 | Different content | Files with different bytes are not grouped, even when their names, sizes, timestamps, or MIME types match. |
| 3 | Same name, different content | Same display name is not evidence of duplication; different bytes must remain separate. |
| 4 | SHA-256 correctness | Hash is computed over the complete file byte stream and represented as a canonical 64-character lowercase hexadecimal SHA-256 digest. |
| 5 | Empty files | Zero-byte files are valid inputs. Two zero-byte files have identical content and may be grouped; a zero-byte file is not grouped with a non-empty file. |
| 6 | Unreadable / inaccessible file | A file that cannot be opened or read is not classified as duplicate. Its failure is reported as a per-item hash/read error; it must not be silently treated as an empty file. |
| 7 | Continue after hash failure | A read/hash failure for one item does not abort processing of other items. Other readable files are still evaluated and grouped correctly. |
| 8 | Read-only guarantee | Detection must not modify, rename, move, copy-over, or delete any source file. No destructive operation is part of this milestone. |
| 9 | Potential storage savings | For each exact-duplicate group, savings are calculated as the sum of all group member byte sizes minus the size of one retained member. For byte-identical files this is `(group count - 1) × file size`. No deletion is performed. |
| 10 | Single-item / no duplicates | Empty input, one readable file, or all-unique readable files produce no duplicate groups and zero potential savings. |

## Proposed algorithm and safety boundaries

1. Use metadata only to shortlist candidate files if useful; metadata equality is never sufficient to declare a duplicate.
2. Read each candidate through the approved Android content access mechanism in bounded chunks. Do not load an unbounded whole-file buffer into memory.
3. Compute SHA-256 over every byte read. A partial read, stream exception, revoked access, or read failure invalidates that item's digest.
4. Group only by the complete successful SHA-256 digest. Do not use perceptual similarity, file name, MIME type, size, or timestamp as the final duplicate criterion.
5. Keep all results informational. No automatic deletion, cleanup, or mutation.
6. Expose per-item failures distinctly from "not a duplicate" so unreadable content is not misrepresented.

## Clarifications required before freezing

These decisions require project-owner approval before test-first implementation:

- **Supported inputs:** Confirm M14.5 covers only MediaStore Images and Videos, matching the current M14.3 media scope, or another explicitly approved set.
- **Hash access mechanism:** Confirm the implementation may open read-only content streams for hashing, while M14.3 query remains metadata-only.
- **Large-file handling:** Confirm whether all supported file sizes must be hashable with bounded streaming, or whether an explicit maximum size is allowed. A silent skip or arbitrary 50 MiB cap is not proposed as default Android behavior.
- **Cancellation:** Confirm whether cancellation/interruption is required for long-running hashes.
- **Duplicate grouping and savings:** Confirm whether savings are informational only and whether group result ordering needs a deterministic rule.
- **Failure reporting:** Confirm the expected representation for permission revocation, missing content, I/O failure, and provider runtime failure.

## Acceptance test outline (proposal only)

- Same bytes, different names → one duplicate group.
- Same bytes, different MIME labels where permitted → one duplicate group.
- Different bytes, same name and same size → no duplicate group.
- Different bytes, same name but different size → no duplicate group.
- Known SHA-256 test vectors → exact expected digest.
- Two empty files → one duplicate group; empty plus non-empty → no group.
- A stream that throws after partial data → item-level failure, never a digest of partial content.
- A failed item followed by readable duplicate files → readable files still group.
- Verify source content, metadata and URI identity remain unchanged.
- Verify no insert, update, delete, rename, move, or overwrite calls are made.
- Verify savings for groups of two and three identical files, plus multiple independent groups.
- Verify no duplicate group and zero savings for empty, singleton, and all-unique inputs.

## Explicit exclusions

- Visually similar images or similar videos.
- Perceptual hashes, ORB/SIFT matching, crop similarity, or fuzzy matching.
- Automatic deletion or cleanup.
- Reworking M14.1–M14.4 or rerunning their existing PASS tests.
- Changes to M13 or any other milestone.

## Approval gate

This document is a proposal, not a frozen contract. Do not implement or modify tests until the project owner explicitly approves the contract and resolves the clarification items above. After approval, copy the approved contract into a frozen record and create an isolated test-first branch. No merge without separate explicit permission.

**M14 overall status remains IN PROGRESS.**

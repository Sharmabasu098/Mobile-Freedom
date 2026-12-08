# M12 — Storage Trend & Prediction Plan

**Milestone:** M12 — Storage Trend & Prediction  
**Document status:** Historical planning record — aligned with the merged M12 implementation  
**Roadmap:** v1.0 LOCKED; no scope or order changes  
**Original planning branch:** `m12-storage-trend-prediction`

> **Implementation status:** M12 implementation work was merged through PRs #29–#33. This document records the original plan and its final disposition; it is not a replacement for the locked milestone acceptance documents. Do not use the superseded proposals below as implementation requirements.

## Purpose

Use storage snapshots explicitly supplied or saved by the user to show storage history, measured trends, low-space warnings, and cautious estimates when sufficient valid history exists. The website must not claim continuous device monitoring.

## Implemented work and merge record

| PR | Scope | Merge commit |
|---|---|---|
| #29 | M12.1 — Storage Snapshot Data Model | `5e2e512b372d58bf8f3b8f14222b97aff0bd16ab` |
| #30 | M12.2 — Storage History | `ce6229a8317e97885140871a2a00c51baf44d496` |
| #31 | M12.3 — Storage Trend Analysis | `5df14e6e616520eb584fd7f15736c78052826c52` |
| #32 | M12.4 — Storage Prediction | `adb007bb07dfc34778590b64acdeb79b900f715c` |
| #33 | M12 — Storage History, Trend, and Prediction UI integration | `1b1d2e72aef2f9370e03674f99f073f87c388233` |

These PRs are already merged into `main`. Their merge status does not, by itself, assert that every M12 acceptance criterion has been independently re-audited or that the overall milestone is PASS.

## Authoritative acceptance documents

The implementation and any future M12 verification must follow these documents on `main`:

- `docs/M12.3-ACCEPTANCE-CRITERIA.md` — M12.3 trend analysis acceptance baseline.
- `docs/M12.4-STORAGE-PREDICTION-ACCEPTANCE-LOCK.md` — locked M12.4 prediction parameters, acceptance criteria, and scope boundaries.

If this historical plan conflicts with either authoritative document, the locked acceptance documents take precedence.

## Final locked prediction guardrails

The following are the M12.4 locked parameters, not the earlier planning proposals:

- Minimum history: **7 valid, unique snapshots**.
- Minimum time span: **7 days**.
- Method: **Robust Median Daily Growth**, calculated from adjacent snapshot pairs using actual elapsed time; project from the latest usage.
- Supported horizons: **7, 14, or 30 days** only; maximum 30 days.
- Irregular intervals are permitted only when intervals are positive and all data, count, and span gates pass.
- Do not predict capacity. Withhold a free-space forecast when capacity stability cannot be established.
- Invalid records, duplicate IDs, non-positive intervals, insufficient history/span, unusable numeric values, or excessive noise must result in safe no-prediction.
- Predictions are advisory and must disclose method and limitations. **No confidence claims.**

## Superseded planning proposals — not requirements

The original draft proposed a minimum of 3 snapshots, a confidence/quality label, and a candidate 10% available-capacity warning threshold. Those were review-stage proposals only and are **superseded**. They must not override the locked 7-snapshot/7-day gates or introduce confidence claims. This plan does not establish a new numeric warning threshold.

The original dependency note that M11.5 must be completed before M12 implementation is also historical planning text; it does not change the locked roadmap or retroactively alter the merged M12 PR sequence.

## Data boundaries and safety

- Use only user-provided or otherwise explicitly available snapshot data.
- Do not claim background, continuous, or device-wide storage monitoring by the website.
- Do not fabricate or extrapolate measured snapshot values.
- Do not delete or modify user files.
- No automatic filesystem scanning, cleanup, or file deletion.
- Android/device storage access and continuous monitoring remain outside this website milestone and belong to later, separately scoped Android work.
- Withhold predictions when the locked validity, history, capacity-stability, or noise gates are not met.

## Verification and milestone status

The M12 implementation PRs listed above are merged. The project owner's Test-First Audit is recorded as completed separately. Any declaration of overall **M12 PASS** must still be based on explicit evidence against the applicable locked acceptance criteria, including regression, typecheck, production build, CI, and scope-safety requirements; merged PR status alone is not sufficient.

This document is retained as a historical planning record and must not be treated as a new or modified acceptance baseline.

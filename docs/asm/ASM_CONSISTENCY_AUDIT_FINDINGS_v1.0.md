# ASM Consistency Audit Findings Register v1.0

**Status:** DOCUMENTATION FINDINGS REGISTER — AUD-01–AUD-08 RECORDED; AUD-01–AUD-06 CORRECTIONS RECORDED; AUD-07/AUD-08 CLARIFICATIONS APPLIED — NOT IMPLEMENTATION APPROVAL / NOT TEST PASS  
**Repository:** Sharmabasu098/Mobile-Freedom  
**Branch:** `asm-test-preparation-v1.4`  
**Scope:** Documentation consistency only. This register does not authorize native implementation, executable acceptance-test changes, PR creation, or merge.

## 1. Purpose and review boundary

This register records the ASM Consistency Audit findings AUD-01 through AUD-08 and tracks their documentation treatment. Approved high-level contracts must remain distinct from deferred implementation details. A recorded finding or documentation correction does not establish that ASM implementation exists, that acceptance tests have been executed, or that any milestone has passed.

The detailed ASM-01–ASM-46 acceptance wording remains a reconstructed draft because the original full ASM Test Matrix v1.4 verbatim wording was not available in the inspected repository sources.

## 2. Findings AUD-01–AUD-06

The following findings were previously reviewed and their documentation corrections were applied on the isolated branch. They are retained here for traceability; this register does not reopen their decisions.

| Finding | Area | Recorded inconsistency | Documentation treatment |
|---|---|---|---|
| AUD-01 | OTD Register, Section 2 | OTD-08–OTD-10 were described as open despite OTD-08/09 approvals and OTD-10 repository evidence review/deferment. | Status wording reconciled with recorded OTD decisions. |
| AUD-02 | OTD Register title status | Title-level status conflicted with the decision status recorded in the body. | Title-level status aligned with the recorded decision state. |
| AUD-03 | Acceptance Draft, Section 9 | Approved high-level contracts and deferred implementation details were mixed together. | Approved contracts separated from deferred implementation details. |
| AUD-04 | Consent Assertion Audit Draft | Checklist wording did not reflect OTD-01/02 approvals while the original-source wording gap remained. | Checklist aligned with approved consent/setup contracts; source-fidelity warning retained. |
| AUD-05 | ASM-13/ASM-14 | WorkManager wording could imply that concrete scheduler configuration/policy had already been approved. | Concrete configuration and KEEP/REPLACE policy identified as deferred; no specific policy is selected here. |
| AUD-06 | ASM-27 | “Selected scope” could imply single-snapshot or selected-subset deletion. | Initial approved deletion scope clarified as complete ASM snapshot history only; single/selected-subset deletion remains unauthorized. |

## 3. AUD-07 — Deterministic tie-break key

**Affected decisions/criteria:** OTD-06; ASM-24 and ASM-29.

**Finding:** OTD-06 approves the deterministic tie-break principle for records with the same capture timestamp. It requires stable selection for the same records, independence from input order, and use of stable record data. It does not select a concrete stable key or define a final tie-resolution rule if candidate records remain equal under that key.

**Risk:** ASM-24 wording that refers to an “approved tie-breaker” can be read as if the concrete key has already been approved.

**Approved contract that must be preserved:**
- Same-timestamp records do not count as separate time points.
- Selection must be deterministic and independent of input order.
- Stable record data must be used.
- Source records must not be mutated during trend ordering/calculation.

**Deferred details (not approved):**
- Concrete stable tie-break key.
- Final tie-resolution rule where candidate values remain equal.
- Exact implementation and executable assertion specification for this selection.

**Documentation correction:** ASM-24 now states that the principle is approved under OTD-06 while the concrete key and final tie resolution remain deferred and require separate documentation/review before implementation or executable assertions rely on them. OTD-06's implementation boundary now states the same limitation.

**Status:** CLARIFIED IN DOCUMENTATION — CONCRETE KEY STILL DEFERRED.

## 4. AUD-08 — WebView origin and bridge configuration

**Affected decisions/criteria:** OTD-07; ASM-40, ASM-41, ASM-42, and ASM-44.

**Finding:** OTD-07 approves the WebView security contract, but does not establish the actual deployment origins or concrete bridge API configuration.

**Risk:** Phrases such as “approved bridge object/interface” and “explicitly approved HTTPS origin(s)” can imply that concrete origin and bridge configuration values already exist and have been approved.

**Approved security contract that must be preserved:**
- Exact HTTPS scheme, hostname, and port matching.
- No wildcard or lookalike origins.
- Production origin must be verified against the actual published deployment before allowlisting.
- Preview origins are excluded from the production allowlist.
- Development origins are denied by default unless separately approved and isolated.
- Only the approved main frame receives minimal read-only bridge access; subframes do not.
- Redirect destinations are revalidated.
- Origin verification fails closed.
- Bridge operations cannot mutate files, database records, snapshots, or monitoring/scheduling state.
- Request/response payloads must be documented and versioned; invalid/unsupported requests return explicit errors.

**Deferred details (not approved):**
- Actual production, preview, and development origin values, including hostname and port.
- Bridge technology and object/interface name.
- Concrete method names and operation list.
- Request/response payload fields and schema versions.
- Exact error-code catalogue.

**Documentation correction:** ASM-40–ASM-42 now distinguish the approved security contract from deferred concrete configuration. OTD-07 now explicitly states that production origin values require verification against the actual published deployment and that bridge API details require deployment/Android implementation evidence and separate review.

**Status:** CLARIFIED IN DOCUMENTATION — ACTUAL ORIGINS AND BRIDGE API STILL DEFERRED.

## 5. Change boundary and evidence status

- Changes are limited to this findings register, the reconstructed ASM acceptance-criteria draft, and the OTD register.
- No Android/native implementation was added or changed.
- No executable acceptance tests were added or changed.
- No tests were run; no RED/GREEN evidence is claimed.
- This register does not approve the reconstructed acceptance draft as the original verbatim matrix.
- No milestone is declared PASS by these documentation changes.
- Main branch is not a target of this work.
- PR creation and merge require separate explicit owner approval.

**Register conclusion:** AUD-01–AUD-08 are recorded. The AUD-07 and AUD-08 wording ambiguities have been clarified in documentation; their concrete deferred technical details remain open and must not be invented or treated as approved.

# ASM-01–ASM-05 — Consent & Initial Setup Acceptance Criteria v1.4 (Reconstructed Draft)

**Status:** NEW DRAFT FOR OWNER REVIEW — NOT APPROVED / NOT EXECUTED / NOT PASS  
**Branch:** `asm-test-preparation-v1.4`  
**Baseline:** ASM Test Matrix v1.4 FINAL LOCK (46 test IDs; group allocation retained)  
**Purpose:** Restore explicit, reviewable wording for the first five Consent & Setup tests. This document is a newly prepared detailed draft, not a recovered copy of the missing full v1.4 wording.

## Source and reconstruction note

The prior conversation contains the following v1.3 summary wording:

- **ASM-01:** First setup opens — Setup screen and monitoring purpose visible.
- **ASM-02:** Consent information — data fields, purpose, local storage, and limits clear.
- **ASM-03:** Without consent — no background work or snapshot.
- **ASM-04:** After consent — initial snapshot attempted and valid data saved.
- **ASM-05:** Reject — monitoring stays off; other website features work.

The same prior discussion recorded three cross-cutting assertions: default consent is not granted; a previous state must not be falsely shown; and old background jobs must not create a snapshot without consent.

The criteria below expand that recovered v1.3 summary into testable v1.4 draft wording, using the already agreed ASM architecture and safety boundaries. Any added detail is marked as a proposed clarification. This document does not silently amend the 46-ID locked matrix or claim that the expanded wording was previously approved.

## Shared scope and safety boundaries

1. These five tests cover first-time setup, consent disclosure, consent gating, initial snapshot attempt, and decline behavior.
2. Consent must be an explicit affirmative user action. Opening, viewing, dismissing, or navigating away from setup is not consent.
3. The default state is **Not Granted**. Missing, invalid, or unreadable consent state must never be interpreted as granted.
4. ASM data remains local-only. The disclosed purpose and limits must match the agreed architecture: supported device-wide storage metrics only; no access to other apps' private files; no cloud upload/sync.
5. No test may delete user files or snapshots. No real background job should be scheduled during a web-only unit test.
6. Web/Vitest evidence can verify UI/state contracts and injected adapter calls. It cannot prove Android WorkManager, Room, process restart, or actual device metrics.
7. The Section 4 classification remains **Some tests** for ASM-01–05. Each case below identifies where Android evidence is required.

---

## ASM-01 — First Setup Screen and Monitoring Purpose

**Acceptance criterion (draft wording)**  
When the user opens Automatic Storage Monitoring setup for the first time, the setup screen must be displayed and must clearly explain that the feature monitors device storage. Monitoring consent must default to **Not Granted**. Merely opening or viewing the setup screen must not start monitoring, collect a snapshot, or schedule background work.

**Preconditions**
- Fresh installation or deterministic test state with no valid consent record.
- Setup screen can be opened.
- Collection and scheduling boundaries are observable through test adapters.

**Test actions**
1. Open ASM setup for the first time.
2. Inspect the visible setup screen and monitoring-purpose explanation.
3. Do not select the affirmative consent action.
4. Dismiss or leave setup without granting consent.
5. Inspect consent, monitoring, collection, and scheduling state.

**Expected results**
- Setup screen is visible and the monitoring purpose is understandable.
- Consent state is Not Granted by default.
- Monitoring remains disabled.
- No initial snapshot or background work is started.
- Opening, viewing, dismissing, or leaving setup does not change consent to Granted.

**Negative / boundary cases**
- User opens setup and takes no action.
- User navigates back or dismisses setup.
- Consent record is absent, malformed, or unreadable.
- Previously stored state is unavailable: UI must not invent or falsely display a granted/active state.

**Evidence and platform**
- Web/Vitest: initial UI/state assertions and zero-call assertions for collection/scheduler adapters.
- Android: first-run setup screenshot and evidence that no native work is scheduled before consent.
- Device required: Android first-run/native scheduler evidence; pure UI/state cases may run without device.

**Traceability**
- Recovered v1.3 summary: first setup opens; setup screen and monitoring purpose visible.
- Cross-cutting assertion: default consent is Not Granted; previous state must not be falsely shown.
- DEC mapping: none assigned.

---

## ASM-02 — Consent Disclosure: Data, Purpose, Local Storage, and Limits

**Acceptance criterion (draft wording)**  
Before the user can grant consent, the setup flow must present clear consent information describing the storage data/metrics to be collected, the purpose of collection, local-only storage, and the feature's access limitations. The user must be able to make an informed affirmative or negative choice. The disclosure must not imply access to other applications' private files or cloud transfer of ASM snapshots.

**Preconditions**
- Setup screen is available.
- Consent has not been granted.
- The consent disclosure content is visible before the affirmative action.

**Test actions**
1. Open the consent information in setup.
2. Verify that the disclosure identifies the data/metrics collected.
3. Verify that it explains why the data is collected.
4. Verify that it states ASM snapshot data is stored locally and is not cloud-synced/uploaded.
5. Verify that access is limited to supported OS-exposed storage metrics and does not include other apps' private files.
6. Confirm that affirmative consent and decline are distinct user actions.

**Expected results**
- All four disclosure topics are present and understandable: data fields, purpose, local storage, and limits.
- Disclosure is available before consent is granted.
- No wording promises unsupported access or capabilities.
- Consent is not granted merely by opening or reading the disclosure.

**Negative / boundary cases**
- One or more required disclosure topics are missing.
- Disclosure incorrectly claims access to other apps' private files.
- Disclosure implies cloud upload/sync.
- User reads the disclosure but does not affirm.
- Consent control is unavailable until disclosure is presented.

**Evidence and platform**
- Web/Vitest: required disclosure content/structure assertions and consent-state transition assertions.
- Android: screenshot of the actual consent screen and confirmation that the native flow presents the disclosure before consent.
- Device required: actual Android consent UI evidence; static content contract can be tested without device.

**Traceability**
- Recovered v1.3 summary: data fields, purpose, local storage, and limits must be clear.
- Agreed ASM architecture: local-only data; supported OS metrics only; no other apps' private data.
- DEC mapping: none assigned.

---

## ASM-03 — No Background Work or Snapshot Without Consent

**Acceptance criterion (draft wording)**  
Unless explicit consent has been granted, ASM must not start or perform background monitoring work and must not create an automatic storage snapshot. A previously enqueued or stale background job must re-check the current consent/monitoring gate when it executes and must exit without collecting or saving a snapshot if consent is absent, declined, withdrawn, or unreadable.

**Preconditions**
- Consent is Not Granted, or is Declined/Withdrawn.
- Collection and persistence adapters are observable.
- Scheduler/work state can be inspected through a test seam.

**Test actions**
1. Open setup but do not grant consent.
2. Attempt to reach the dashboard or another website feature.
3. Simulate execution of a previously enqueued/stale background job.
4. Repeat with missing, malformed, or unreadable consent state.
5. Inspect collection, snapshot persistence, and scheduler invocation counts.

**Expected results**
- No background collection begins without valid explicit consent.
- No automatic snapshot is created or persisted.
- A stale job re-checks consent at execution time and exits safely.
- Missing/invalid/unreadable consent fails closed.
- No code path silently converts decline into consent.

**Negative / boundary cases**
- Fresh install with no consent.
- Consent prompt dismissed or declined.
- Consent withdrawn after a job was enqueued but before it executes.
- Stale job runs after app relaunch.
- Consent storage read fails.
- Dashboard or unrelated website feature is opened while ASM consent is absent.

**Evidence and platform**
- Web/Vitest: injected job/collector/store spies prove zero collection and persistence calls for each negative state.
- Android: WorkManager inspection/logs and device reproduction proving stale/previously enqueued work exits without a snapshot.
- Device required: actual WorkManager/stale-job behavior; mocked adapter cases can run without device.

**Traceability**
- Recovered v1.3 summary: without consent, no background work or snapshot.
- Cross-cutting assertion: old background jobs cannot create a snapshot without consent.
- Agreed architecture: collection only while valid consent and active state permit it.
- DEC mapping: no direct DEC-01–DEC-05 mapping assigned.

---

## ASM-04 — Initial Snapshot Attempt After Consent

**Acceptance criterion (draft wording)**  
After the user explicitly grants consent and the required setup is successfully completed, ASM must attempt the initial storage snapshot using supported Android storage metrics. A snapshot may be recorded as successful only when the required metric values are actually obtained and pass validation. If collection fails or returns incomplete/invalid data, ASM must report the attempt as unsuccessful and must not fabricate or save a successful snapshot.

**Preconditions**
- User has explicitly granted consent.
- Required setup has completed successfully.
- Collection and persistence boundaries are observable.
- Test fixtures distinguish valid, unavailable, incomplete, and invalid metric results.

**Test actions**
1. Complete the consent flow with an explicit affirmative action.
2. Complete required setup.
3. Trigger or observe the initial collection attempt.
4. Supply valid supported metric values in the success case.
5. Repeat with collection failure, unavailable metrics, and invalid/incomplete values.
6. Inspect the persisted snapshot and its provenance/status.

**Expected results**
- Initial collection is attempted only after explicit consent and successful setup.
- On valid collection, the resulting snapshot contains actual returned values, passes validation, and is saved locally.
- On failed, unavailable, incomplete, or invalid collection, no successful snapshot is recorded.
- No metric value is fabricated or silently substituted.
- The result/status distinguishes successful collection from a failed attempt.

**Negative / boundary cases**
- Consent granted but setup incomplete.
- Setup complete but consent absent.
- Native metric API unavailable or throws an error.
- Returned values are incomplete, negative, inconsistent, or otherwise invalid under the agreed snapshot validation contract.
- Persistence fails after collection; UI must not claim that a snapshot was saved.

**Evidence and platform**
- Web/Vitest: deterministic gate, validation, and persistence-adapter tests using fixtures; these prove the contract only.
- Android: device comparison with supported native metrics, initial collection logs, and Room persistence evidence.
- Device required: actual native initial collection and Android persistence evidence; pure gate/validation cases may run without device.

**Traceability**
- Recovered v1.3 summary: after consent, initial snapshot is attempted and valid data is saved.
- Agreed plan: collection only after consent and setup completion; unsupported/incomplete metrics must fail clearly; no fabricated values.
- DEC mapping: none assigned.

---

## ASM-05 — Declining Consent Keeps Monitoring Off; Website Remains Usable

**Acceptance criterion (draft wording)**  
If the user declines ASM consent, monitoring must remain disabled and no automatic snapshot or background monitoring work may start. Declining ASM consent must not disable or break unrelated website features. The setup/dashboard must not falsely display monitoring as active or consent as granted.

**Preconditions**
- ASM setup and unrelated website features are available.
- Consent has not previously been granted, or test state is reset to a clean decline scenario.
- Monitoring, collection, scheduling, and unrelated feature boundaries are observable.

**Test actions**
1. Open ASM setup.
2. Select Decline / Not now (the explicit negative choice).
3. Inspect consent and monitoring status.
4. Verify no collection, snapshot persistence, or background scheduling occurs.
5. Navigate to unrelated website tools/features and exercise a representative non-ASM action.
6. Reopen ASM setup/dashboard and inspect the displayed state.

**Expected results**
- Consent remains Declined/Not Granted.
- Monitoring remains disabled.
- No automatic snapshot is created and no background monitoring work is started.
- Unrelated website features remain available and behave normally.
- ASM UI accurately displays the declined/inactive state; it does not show consent granted or monitoring active.

**Negative / boundary cases**
- Decline followed by setup/dashboard reopen.
- Decline followed by page reload or app relaunch.
- Decline while a stale background job exists: the job must still fail closed (also covered by ASM-03).
- Consent state cannot be read: ASM remains inactive, while unrelated website features remain usable where their operation does not depend on ASM.
- Declining ASM must not globally disable the website or unrelated tools.

**Evidence and platform**
- Web/Vitest: decline-state assertions, zero-call assertions for ASM adapters, and regression tests for unrelated website feature availability.
- Android: verify native monitoring remains inactive after decline; device evidence for native work suppression.
- Device required: actual native monitoring status; website regression cases may run without device.

**Traceability**
- Recovered v1.3 summary: reject means monitoring stays off and other website features work.
- Cross-cutting assertion: default consent is Not Granted and previous state must not be falsely shown.
- DEC mapping: no direct DEC-01–DEC-05 mapping assigned.

---

## Review and approval checklist

Before these drafts are converted into executable tests, review and approve:

- [ ] The five criterion statements preserve the recovered v1.3 intent.
- [ ] The expanded v1.4 details are acceptable clarifications, not unapproved scope changes.
- [ ] The exact consent disclosure wording accurately reflects the final product UI.
- [ ] The definition of “required setup complete” is explicit and testable.
- [ ] The initial snapshot success/failure contract is agreed.
- [ ] The stale-job consent re-check is included in the intended native design.
- [ ] Unrelated website features selected for ASM-05 regression coverage are identified.
- [ ] Device-required cases match the locked Section 4 classification (Some tests).
- [ ] No unsupported DEC-01–DEC-05 mapping has been introduced.

## Current gate

- Acceptance criteria: **Draft prepared; owner review required**
- Original v1.4 wording recovery: **Not available in inspected prior record**
- Executable assertions: **Not written**
- Tests run: **No**
- RED/GREEN evidence: **None**
- Implementation: **Unchanged**
- PR / merge: **None**
- Main branch: **Untouched**

**Next gate:** Owner review of this reconstructed draft. Only after approval should ASM-01–ASM-05 be translated into executable tests.

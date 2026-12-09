# ASM-01–ASM-05 — Consent & Setup Assertion Audit (Draft)

**Status:** DRAFT FOR ASSERTION REVIEW — NOT EXECUTED / NOT PASS  
**Branch:** `asm-test-preparation-v1.4`  
**Plan reference:** `docs/asm/ASM_SNAPSHOT_AND_TEST_EXECUTION_PLAN_v1.0.md`  
**Test file reference:** `tests/asm/consent.test.ts`

## Source fidelity notice

The currently available branch test file contains five `it.todo()` titles. The full original locked wording for ASM-01–ASM-05 was not present in the inspected file or plan. The assertions below are therefore **proposed test design details derived from the recorded test titles and agreed architecture**, not a transcription or amendment of the original locked Acceptance Criteria. They must be checked against the original ASM Test Matrix v1.4 wording before executable tests are written.

## Shared test boundaries

- Consent must be explicit, informed, and user initiated.
- No collection or scheduling before consent and completed setup.
- Decline must leave monitoring inactive.
- A persisted consent record must not be interpreted as active monitoring if the monitoring state is paused/stopped or native runtime state says otherwise.
- No test in this group may trigger real background collection, inspect user files, or delete snapshots.
- Web/Vitest tests can verify pure consent state logic and UI state contracts. They cannot prove Android permission dialogs, Android app restart persistence, WorkManager scheduling, or actual device collection.
- Device requirement follows the locked Section 4 classification: **Some tests**. Identify the individual device-required cases below.

---

## ASM-01 — Monitoring disabled before explicit user consent

**Working source title:** Monitoring is disabled before explicit user consent.

**Proposed preconditions**
- Fresh install or cleared test application state.
- No consent record exists.
- Monitoring service/work state is observable through a test seam.

**Proposed checks**
1. Initial state is disabled / not consented.
2. Opening the dashboard or setup screen does not start collection.
3. Merely viewing or dismissing the consent explanation does not grant consent.
4. A missing, malformed, or unreadable consent state fails closed to disabled.
5. No background work is enqueued before consent.

**Expected result**
- Monitoring remains disabled until an explicit affirmative user action is recorded.
- No snapshot is created and no collection/scheduler start is requested.

**Negative cases**
- No interaction; dismiss; back navigation; malformed stored consent; consent-storage read failure.

**Platform / evidence**
- Web/Vitest: state reducer/service contract and UI initial-state assertions.
- Android device: verify fresh-install state and absence of actual scheduled work where native implementation exists.
- Evidence: assertion output; consent UI screenshot; Android scheduler/work inspection for device case.

**DEC mapping**
- Consent gate is an agreed architecture requirement. No direct DEC-01–DEC-05 mapping is currently established for ASM-01; do not invent one.

**Device required:** Some individual cases; native initial-state/scheduler evidence requires Android.

**Review status:** Proposed assertions; original AC wording confirmation pending.

---

## ASM-02 — Consent records selected device-wide monitoring scope

**Working source title:** Granting consent records the selected device-wide monitoring scope.

**Proposed preconditions**
- Consent screen clearly explains device-wide storage metrics and limitations.
- User has not yet consented.

**Proposed checks**
1. Consent is granted only through the explicit affirmative control.
2. The consent record identifies the selected scope as device-wide, not a broader private-file/app-data permission.
3. The stored scope matches the scope presented to and selected by the user.
4. The consent UI does not imply access to other apps' private files or unrestricted storage.
5. Invalid or missing scope data cannot be treated as valid device-wide consent.

**Expected result**
- A valid affirmative action records the agreed device-wide monitoring scope and its consent state.
- Scope is not silently widened.

**Negative cases**
- No selection; decline; altered/malformed scope; stale consent record with unknown scope.

**Platform / evidence**
- Web/Vitest: consent payload/state contract and UI copy/selection assertions.
- Android device: verify actual native consent persistence and user-facing flow when implemented.
- Evidence: consent screen capture; serialized state/payload assertion; Android app state evidence.

**DEC mapping**
- No direct DEC-01–DEC-05 mapping confirmed. Treat as consent/scope architecture requirement unless the original matrix specifies otherwise.

**Device required:** Some individual cases; actual Android consent flow requires device.

**Review status:** Proposed assertions; original AC wording confirmation pending.

---

## ASM-03 — Declining consent prevents collection and scheduling

**Working source title:** Declining consent prevents collection and scheduling.

**Proposed preconditions**
- Fresh or reset test state.
- Consent prompt visible.
- Collection and scheduling boundaries observable through injected test doubles on web and native test seams on Android.

**Proposed checks**
1. Decline leaves consent false and monitoring inactive.
2. No collection request is invoked after decline.
3. No daily WorkManager task is enqueued after decline.
4. Reopening the app does not convert a decline into consent.
5. Only a later explicit affirmative action may change consent state.

**Expected result**
- Decline is a non-consenting state; no collection or scheduling starts.
- No snapshot is generated as a side effect of declining.

**Negative cases**
- Decline followed by app relaunch; decline followed by dashboard navigation; repeated decline; consent-state persistence read error.

**Platform / evidence**
- Web/Vitest: verify no calls to collection/scheduler adapters using spies.
- Android device: verify no actual WorkManager work and no native collection after decline.
- Evidence: test output with invocation counts; WorkManager inspection/logs; device state.

**DEC mapping**
- Consent gate / user control architecture. No direct DEC-01–DEC-05 mapping confirmed.

**Device required:** Some individual cases; actual scheduler absence requires Android.

**Review status:** Proposed assertions; original AC wording confirmation pending.

---

## ASM-04 — First collection begins only after consent and setup complete

**Working source title:** First collection begins only after consent and setup complete.

**Proposed preconditions**
- Consent and setup completion are separately observable states.
- Collection boundary is injectable/observable.

**Proposed checks**
1. Consent without completed setup does not start collection.
2. Completed setup without consent does not start collection.
3. Collection is eligible only after both consent and setup are complete.
4. If either prerequisite becomes invalid before collection begins, the attempt is blocked.
5. Failed setup does not create a valid snapshot or mark monitoring active.

**Expected result**
- First collection is gated by both explicit consent and successful setup completion.
- No partial/fabricated snapshot is recorded when prerequisites are unmet.

**Negative cases**
- Consent only; setup only; setup failure; missing prerequisite state; state read error.

**Platform / evidence**
- Web/Vitest: prerequisite gate contract and no-call assertions.
- Android device: first actual native collection ordering and device metric capture, once native implementation exists.
- Evidence: ordered state-transition assertions; native collection logs and snapshot record provenance.

**DEC mapping**
- No direct DEC-01–DEC-05 mapping confirmed from the available locked decision register.

**Device required:** Some individual cases; actual first native collection requires Android.

**Review status:** Proposed assertions; original AC wording confirmation pending.

---

## ASM-05 — Consent state survives app restart and remains user-controllable

**Working source title:** Consent state survives app restart and remains user-controllable.

**Proposed preconditions**
- A consent state has been explicitly recorded.
- Native persistence mechanism and monitoring state are independently observable.

**Proposed checks**
1. A valid consent record is persisted and restored after application process restart.
2. Missing/corrupt/unreadable consent data fails closed rather than granting consent.
3. The user can inspect the current consent/monitoring state.
4. The user can withdraw consent or use the approved pause/stop controls.
5. Restoring a consent record alone must not misreport monitoring as active when the actual runtime/scheduler state is inactive.
6. A restart must not silently re-enable a state the user had paused/stopped or withdrawn.

**Expected result**
- Valid consent state survives restart, while remaining subject to user control and actual runtime state.
- Persistence failure does not grant consent or falsely report active monitoring.

**Negative cases**
- Corrupt record; storage read/write failure; restart after decline; restart after withdrawal/pause/stop; stale consent versus inactive runtime.

**Platform / evidence**
- Web/Vitest: pure persistence adapter contract can be tested with deterministic storage doubles; this does not prove Android process-restart behavior.
- Android device: actual process restart, persistence, withdrawal and status reconciliation.
- Evidence: before/after state record; Android restart reproduction steps; UI screenshot; native logs.

**DEC mapping**
- DEC-04 may be relevant only to the force-stop/resume behavior in ASM-19–20; do not map DEC-04 to ASM-05 without original matrix support. User-control and privacy requirements apply generally.

**Device required:** Some individual cases; real app restart persistence requires Android.

**Review status:** Proposed assertions; original AC wording confirmation pending.

---

## Cross-test review checklist

Before converting these proposals into executable tests, reviewers must confirm:

- [ ] Exact original ASM-01–ASM-05 wording and any sub-conditions. This remains pending because the full original verbatim matrix wording is not available in the inspected sources.
- [ ] Consent disclosure and the five approved consent-record fields match OTD-01: `consentStatus`, `disclosureVersion`, `decisionTimestamp`, `scope`, and `recordVersion`.
- [ ] Consent scope is limited to device-wide supported OS storage metrics and does not imply access to other apps' private files or unrestricted storage.
- [ ] Setup completion is checked against OTD-02 as a separate persisted marker; missing, corrupt, or unreadable setup state fails closed.
- [ ] Consent, setup completion, Pause, Stop, and withdrawal remain distinct states, with effective monitoring state checked separately.
- [ ] Individual cases requiring Android device evidence are identified under Section 4.
- [ ] No test creates real scheduled work or performs collection before explicit approval.
- [ ] Expected results and negative cases are checked against the original locked acceptance criteria when that source wording is available; this draft remains proposed assertion design, not a transcription or amendment of the original matrix.
- [ ] DEC mappings are only assigned where supported by the locked decisions.

## Current result

**Specification:** Draft prepared  
**Executable assertions:** Not written  
**Tests run:** No  
**RED/GREEN evidence:** None  
**Implementation:** None  
**Acceptance:** NOT RUN / NOT PASS

Next gate: source-wording and assertion review. Only after that review should these proposals be translated into executable tests.

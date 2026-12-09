# ASM-01–ASM-46 — Automatic Storage Monitoring Acceptance Criteria v1.4 (Reconstructed Draft)

**Status:** RECONSTRUCTED DRAFT — OWNER REVIEW REQUIRED — NOT APPROVED / NOT EXECUTED / NOT PASS  
**Project:** Mobile Freedom — The Essential Mobile Toolkit  
**Repository:** Sharmabasu098/Mobile-Freedom  
**Branch:** `asm-test-preparation-v1.4`  
**Architecture baseline:** Hybrid Architecture v1.2  
**Matrix structure:** 46 IDs in the seven previously recorded test groups  
**Related decisions:** DEC-01 through DEC-05  
**Purpose:** Establish one complete, traceable working wording for all 46 ASM test IDs so future test design and implementation do not depend on scattered summaries.

## 1. Important source and version statement

The previously recorded ASM Test Matrix v1.4 FINAL LOCK confirms the 46 test IDs, seven group allocations, required evidence categories, and device classifications. The repository's earlier plan explicitly says it is a concise index and does not reproduce the original full wording. The prior conversation contains a v1.3 summary for ASM-01–ASM-05, but the full original v1.4 wording for ASM-01–ASM-46 was not available in the inspected sources.

Therefore this document is a **newly reconstructed v1.4 wording proposal**, not a recovered verbatim copy of the original locked matrix. It preserves the recorded 46 IDs, their existing group boundaries, the five locked decisions, the agreed architecture, and the test titles in the seven placeholder files. It must be reviewed and explicitly approved by the project owner before it becomes the authoritative detailed wording. No test ID is added, removed, renamed, merged, or skipped.

### Recovered v1.3 summary for ASM-01–ASM-05

- ASM-01: First setup opens — Setup screen and monitoring purpose visible.
- ASM-02: Consent information — data fields, purpose, local storage, and limits clear.
- ASM-03: Without consent — no background work or snapshot.
- ASM-04: After consent — initial snapshot attempted and valid data saved.
- ASM-05: Reject — monitoring stays off and other website features work.

Previously noted cross-cutting assertions: default consent is Not Granted; the UI must not falsely display a previous/granted state; an old background job must not create a snapshot without valid consent. The detailed criteria below expand these summaries and the existing test titles; expansions are proposals for review.

## 2. Architecture and global acceptance constraints

1. Native monitoring is an Android Kotlin capability. Storage metrics use supported `StatFs` APIs and `StorageStatsManager` only where supported and permitted.
2. Daily background scheduling uses WorkManager. Periodic execution is approximate and may be delayed by Doze, battery restrictions, or OS scheduling. The product must not promise an exact clock time.
3. ASM snapshots are stored locally in Room. ASM snapshot data must not be uploaded or cloud-synchronized.
4. The Android dashboard runs in a WebView with an HTTPS exact-origin allowlist and a minimal read-only JavaScript bridge.
5. A normal browser may show only the limited browser dashboard. It must not claim native device-wide monitoring access.
6. Collection is permitted only after explicit user consent, successful setup, and while the current monitoring state permits it.
7. Only supported OS-exposed storage metrics may be read. The system must not inspect other applications' private files or content.
8. Missing, invalid, stale, or unreadable consent/state must fail closed. A persisted consent flag alone must not be reported as active monitoring if the scheduler/runtime is inactive, paused, stopped, or force-stopped.
9. Unsupported, failed, incomplete, or invalid metric reads must not create a fabricated successful snapshot.
10. Snapshot identity, timestamp, metric values, and provenance must be validated. Exact final Room schema remains subject to implementation review; tests must not invent mandatory fields beyond the approved schema.
11. Pausing or stopping must not silently delete existing history. Snapshot deletion is allowed only at the user's direction and with the applicable confirmation.
12. Database recovery must be non-destructive. Recoverable history must not be silently cleared.
13. Prediction must use only eligible automatic snapshots (DEC-05). User-provided and browser-derived records must not be treated as automatic device snapshots.
14. No ASM operation may scan, modify, clean, move, or delete user files.
15. A mocked web test is not evidence of Android API, WorkManager, Room, force-stop, or WebView runtime behavior.

## 3. Locked decisions — unchanged

| Decision | Locked rule | Required traceability |
|---|---|---|
| DEC-01 | “Snapshot केवल उपयोगकर्ता के निर्देश पर Delete होंगे” | ASM-27 and related history-retention safety |
| DEC-02 | “Database Recovery Non-destructive होगी” | ASM-25–26 |
| DEC-03 | “HTTPS Exact-Origin Allowlist” | ASM-40–42 |
| DEC-04 | “Force-stop के बाद वास्तविक Status और User Resume” | ASM-19–20 |
| DEC-05 | “Prediction में केवल Automatic Snapshots” | ASM-30–31 and ASM-33 |

No criterion below changes these decisions. Any change requires explicit owner approval and a separately documented decision.

## 4. Acceptance criteria and testable requirements

Each criterion contains its intended pass condition and essential negative boundary. Detailed executable assertions, fixtures, and exact implementation seams must be specified and reviewed separately before tests are run.

### Group A — Consent and Setup (ASM-01–ASM-05)

**ASM-01 — First Setup Screen and Monitoring Purpose**

When the user opens ASM setup for the first time, the setup screen must be displayed and explain the monitoring purpose. Consent defaults to Not Granted. Opening, viewing, dismissing, or leaving setup must not enable monitoring, collect a snapshot, or enqueue background work.

- Verify fresh-install/default state and visible setup-purpose explanation.
- Verify no affirmative action means consent remains Not Granted and monitoring remains disabled.
- Missing, malformed, or unreadable consent state must not be interpreted as granted.
- Evidence: consent UI, state assertions, zero collection/scheduler calls; Android evidence for native initial state and scheduled-work absence.
- Device: **Some** — native first-run/scheduler evidence requires Android.

**ASM-02 — Consent Disclosure and Device-wide Scope**

Before consent is granted, the user must be shown clear information describing the storage data/metrics, purpose, local-only storage, and access limitations. The selected monitoring scope must be device-wide storage metrics only, as supported by Android APIs; it must not imply access to other apps' private files or unrestricted file access.

- Verify data, purpose, local storage, and limits are disclosed before affirmative consent.
- Verify the recorded scope matches the scope presented to the user and is not silently widened.
- Reading the disclosure is not itself consent; invalid or unknown scope cannot be treated as valid consent.
- Evidence: consent UI screenshot, disclosure/content assertions, consent payload/state, native flow evidence.
- Device: **Some** — actual Android consent flow requires device evidence.

**ASM-03 — No Background Work or Snapshot Without Consent**

Without valid explicit consent, ASM must not start background monitoring work or create an automatic snapshot. Any previously enqueued/stale job must re-check the current consent and monitoring gate when it executes and exit without collection or persistence if consent is absent, declined, withdrawn, or unreadable.

- Verify no collector, snapshot persistence, or scheduler-start call before consent.
- Verify stale work after decline/withdrawal/relaunch fails closed.
- Verify consent read errors do not grant consent.
- Evidence: invocation-count assertions and Android WorkManager/job logs.
- Device: **Some** — actual WorkManager/stale-job behavior requires Android.

**ASM-04 — Initial Collection After Consent and Setup**

After explicit consent and successful completion of required setup, ASM must attempt the initial device storage collection using supported Android metrics. Only valid, complete returned metrics may be recorded as a successful snapshot. Failed, unavailable, incomplete, or invalid collection must not produce a fabricated or successful snapshot.

- Verify consent alone with incomplete setup does not start collection; setup alone without consent does not start collection.
- Verify valid metrics are validated and persisted locally.
- Verify collection/persistence failures are surfaced as unsuccessful and do not create a false success state.
- Evidence: state-transition and persistence assertions; Android metric comparison, native logs, and Room record.
- Device: **Some** — actual native initial collection requires Android.

**ASM-05 — Consent State Survives App Restart and Remains User-controllable**

An explicitly recorded ASM consent decision must persist across application process restart and remain inspectable and user-controllable. Restoring consent must not, by itself, be treated as proof that monitoring is currently active: effective monitoring status must remain distinct from consent, pause/stop state, and actual scheduler/runtime state. The user must be able to withdraw consent through the supported control. A previously declined or withdrawn decision must not silently become granted, and a paused or stopped monitoring state must not silently reactivate after restart.

- Verify an explicitly granted consent decision is restored after application process restart.
- Verify declined or withdrawn consent remains not granted after restart.
- Verify missing, corrupt, or unreadable consent storage fails closed and never becomes granted.
- Verify the user can inspect the recorded consent decision and withdraw it through the supported user control.
- Verify restored consent is not misreported as active monitoring when monitoring is paused/stopped or the scheduler/runtime is inactive.
- Verify restart does not silently reactivate paused/stopped monitoring or bypass a withdrawn consent decision.
- Evidence: before/after consent-state records, restart reproduction steps, UI screenshots, native consent and scheduler/runtime logs.
- Device: **Some** — deterministic persistence/state-contract cases may be unit-tested; actual Android process-restart and native state reconciliation require device evidence.

### Group B — Device Storage Collection (ASM-06–ASM-12)

**ASM-06 — Read Device-wide Total Storage**

The native collector must obtain total device storage from supported Android storage APIs (`StatFs`, and `StorageStatsManager` only where supported/permitted). It must identify the metric source and report unavailable/unsupported values explicitly rather than guessing.

- Verify returned total is derived from the supported API result and uses bytes consistently.
- Verify unsupported API/device states return a defined failure/unavailable result.
- Evidence: unit results, API/device comparison, native logs.
- Device: **Yes**.

**ASM-07 — Used and Free Storage Consistency**

The collector must obtain used storage and derive or obtain free storage consistently with the supported metric contract. Values must reconcile with total storage within the documented API semantics; rounding or reserved-space differences must be handled explicitly rather than hidden.

- Verify the documented relationship among total, used, and free values.
- Verify inconsistent source values are rejected or reported, not silently coerced.
- Evidence: unit assertions and Android metrics comparison.
- Device: **Yes**.

**ASM-08 — Byte Values Valid and Reconciled**

All stored byte quantities must be non-negative safe integers in the web-layer representation and must satisfy the approved consistency rules. Invalid, overflowing, fractional, negative, or internally inconsistent values must be rejected.

- Verify valid boundary values and invalid numeric cases.
- Verify no unsafe integer precision loss.
- Verify reconciliation follows the source API's documented semantics.
- Evidence: unit test output and metric fixtures.
- Device: **Yes**, for native metric accuracy comparison.

**ASM-09 — Timestamp with Explicit Time Semantics**

Each successful snapshot must record a timestamp representing the actual collection time with unambiguous instant/timezone semantics. Invalid or ambiguous timestamps must not be accepted as valid snapshot time.

- Verify timestamp is generated for collection, not fabricated from a scheduled target time.
- Verify serialization/parsing preserves the same instant and timezone semantics.
- Verify malformed or timezone-ambiguous values are rejected according to the approved schema.
- Evidence: unit assertions and native collection log correlation.
- Device: **Yes**, for actual collection-time evidence.

**ASM-10 — Unsupported or Restricted Metrics Fail Safely**

If a storage metric is unsupported, restricted, unavailable, or permission/API access fails, the collector must report a clear unavailable/error result and must not estimate, guess, substitute, or fabricate the value.

- Verify API unsupported and exception paths.
- Verify no successful snapshot is created from missing metrics.
- Verify the user-facing status does not claim a successful collection.
- Evidence: negative unit tests and Android API/device logs.
- Device: **Yes**.

**ASM-11 — Collection Failure Does Not Create Partial/Fabricated Snapshot**

A failed or incomplete collection must not be persisted or presented as a valid completed snapshot. Any partial values must remain clearly marked as failed/transient and must not enter history or prediction as a valid snapshot.

- Verify failure at each required metric read.
- Verify failed validation or persistence does not produce a successful snapshot.
- Verify history and prediction exclude invalid/failed records.
- Evidence: fault-injection results, persistence checks, native logs.
- Device: **Yes** for native collector failure behavior.

**ASM-12 — No Access to Other Apps' Private Files or Content**

ASM collection must be limited to supported OS-exposed device storage metrics. It must not enumerate, open, read, copy, or inspect other applications' private files or content.

- Verify collector dependencies and permissions do not request unrelated private-data access.
- Verify no file traversal/content-reading path is invoked by collection.
- Verify API use is limited to the approved storage metrics.
- Evidence: permission/API review, code-level tests, Android runtime/log inspection.
- Device: **Yes**.

### Group C — Daily Monitoring Scheduler (ASM-13–ASM-20)

**ASM-13 — Unique Periodic Daily Work**

When consent and setup permit monitoring, the native scheduler must register one unique periodic daily WorkManager task using the approved work identity and constraints. The system must describe it as periodic/daily, not guarantee an exact execution time.

- Verify work identity, periodic interval/configuration, and required constraints.
- Verify schedule registration is observable and durable according to WorkManager behavior.
- Evidence: WorkManager inspection/logs and scheduler tests.
- Device: **Yes**.

**ASM-14 — Repeated Setup Does Not Duplicate Work**

Repeated setup, app launches, or repeated scheduling requests must not create multiple competing daily monitoring tasks for the same monitoring configuration.

- Verify unique-work policy and stable work identity.
- Verify repeated registration leaves exactly one eligible periodic task.
- Verify replacement/keep policy matches the approved scheduler design.
- Evidence: WorkManager database/inspection and repeated-action logs.
- Device: **Yes**.

**ASM-15 — Scheduler Respects Consent**

The scheduler must not enqueue or execute monitoring work unless valid consent, completed setup, and active monitoring state permit it. The worker must re-check the gate at execution time, not rely only on the state at enqueue time.

- Verify no work is enqueued before consent.
- Verify worker exits without collection if consent is revoked or unreadable after enqueue.
- Verify no snapshot is written from a blocked worker.
- Evidence: WorkManager logs and consent-gate tests.
- Device: **Yes**.

**ASM-16 — Pause Prevents Future Scheduled Collection**

When the user pauses monitoring, future scheduled work must not collect or save new snapshots while paused. Existing history must remain intact.

- Verify pause updates the effective monitoring state and prevents worker collection.
- Verify an already queued/running worker re-checks state at its safe execution boundary.
- Verify pause does not delete snapshots.
- Evidence: pause action, WorkManager logs, history comparison.
- Device: **Yes**.

**ASM-17 — Resume Restores One Daily Schedule After User Action**

Monitoring may resume only after the user explicitly selects Resume and all required consent/setup conditions remain valid. Resume must restore one eligible daily schedule, not duplicate work.

- Verify no automatic resume merely from app launch or persisted consent.
- Verify explicit resume schedules one unique periodic task.
- Verify withdrawn consent cannot be bypassed by Resume.
- Evidence: user action trace and WorkManager inspection.
- Device: **Yes**.

**ASM-18 — Doze and Battery Restrictions Are Reported Honestly**

The scheduler must tolerate Android Doze, battery restrictions, and OS scheduling delays. UI/logging must report actual status and must not claim the task ran at an exact promised time or treat a permitted delay as fabricated success.

- Verify delayed execution does not create duplicate snapshots or false timestamps.
- Verify status distinguishes scheduled, delayed/not yet run, running, and failed where supported by implementation.
- Verify no exact-time guarantee is shown.
- Evidence: controlled device scheduling/Doze logs and status screenshots.
- Device: **Yes**.

**ASM-19 — Force-stop Is Not Reported as Active Monitoring**

After Android force-stop, the application must not report monitoring as actively running merely because consent or a prior schedule record exists. The displayed status must reflect the actual OS/runtime state and must not claim background work is executing when it is not.

- Verify force-stop/relaunch state reconciliation.
- Verify persisted consent is distinct from active scheduler/runtime state.
- Verify status does not falsely show active monitoring.
- Evidence: force-stop reproduction steps, OS/WorkManager state, app status screenshot/log.
- Device: **Yes**.

**ASM-20 — User Resume Required After Force-stop**

After force-stop, monitoring must resume only through the required explicit user action. The app must show the actual inactive/force-stopped state and provide the user-controlled resume path; it must not silently restart monitoring just because the app is reopened.

- Verify app reopen alone does not silently reactivate monitoring.
- Verify explicit user resume restores one valid schedule when consent remains valid.
- Verify withdrawn/invalid consent blocks resume.
- Evidence: force-stop/reopen/resume sequence and WorkManager logs.
- Device: **Yes**.

### Group D — Local Database and Snapshot Lifecycle (ASM-21–ASM-27)

**ASM-21 — Local Room Persistence Without Cloud Upload**

Successful ASM snapshots must be persisted in the local Room database. ASM snapshot records must not be uploaded or cloud-synchronized during normal operation, errors, retries, or dashboard access.

- Verify records can be read after app restart from local persistence.
- Verify ASM data paths do not invoke cloud upload/sync services.
- Verify network availability does not change the local persistence rule.
- Evidence: Room tests, network inspection, local persistence/restart evidence.
- Device: **Some** — Room unit/instrumentation evidence may vary; actual network/device integration requires Android.

**ASM-22 — Stable Unique Identifier and Provenance**

Each snapshot must have a stable unique identifier and an explicit provenance/source that distinguishes automatic native monitoring from user-provided or browser-derived records. The exact source enum/schema must be approved before implementation; tests must not invent an unapproved literal.

- Verify identifier remains stable across reads/restarts.
- Verify provenance is preserved through persistence and retrieval.
- Verify unknown/missing provenance is not silently treated as automatic.
- Evidence: Room/entity tests and serialized record inspection.
- Device: **Some** — database contract can be unit-tested; Room persistence requires native test evidence.

**ASM-23 — Duplicate Snapshot IDs Rejected Safely**

The persistence layer must reject or safely resolve a duplicate snapshot identifier according to the approved database contract without overwriting an unrelated valid snapshot or corrupting history.

- Verify duplicate insert behavior is deterministic and reported.
- Verify the original record remains unchanged.
- Verify no silent destructive replacement occurs.
- Evidence: database constraint tests and fault results.
- Device: **Some** — native Room constraint behavior requires Android evidence.

**ASM-24 — Deterministic Chronological History Retrieval**

Snapshot history must be returned in deterministic chronological order using the approved timestamp semantics. Equal timestamps and invalid records must be handled deterministically according to the documented query/validation policy. The deterministic tie-break principle is approved under OTD-06; the concrete stable key and final tie-resolution rule remain deferred and must be documented and separately reviewed before implementation or executable test assertions rely on them. No new snapshot field or key is authorized by this criterion.

- Verify ascending/descending order as required by each consuming API.
- Verify stable ordering for equal timestamps using a deterministic tie-break independent of input order. The concrete stable key and final tie-resolution rule remain deferred under OTD-06 and must be separately documented/reviewed before implementation or executable assertions rely on them.
- Verify invalid records do not silently distort valid history.
- Evidence: unit and Room query tests.
- Device: **Some**.

**ASM-25 — Non-destructive Recovery on Corruption or Migration Failure**

When Room detects database corruption or a migration failure, recovery must follow a non-destructive strategy. It must not silently delete the database or all snapshots as a shortcut. Recoverable data must be preserved and the failure/recovery state reported.

- Verify supported migration paths preserve records.
- Verify corruption/failure path does not silently clear recoverable data.
- Verify unrecoverable data loss, if unavoidable, is explicitly surfaced and not misreported as successful recovery.
- Evidence: Room migration/fault tests, before/after database evidence, logs.
- Device: **Some** — native Room fault/migration testing required for platform proof.

**ASM-26 — Recoverable Data Never Silently Cleared**

During recovery, retry, migration, or initialization, all data identified as recoverable must be retained. No automatic destructive reset, table wipe, or silent history clear is allowed.

- Verify recovery preserves known-good records and metadata.
- Verify failed recovery does not run a fallback destructive clear.
- Verify user-facing state communicates unresolved recovery rather than showing an empty history as a successful result.
- Evidence: seeded database fault tests and before/after record comparison.
- Device: **Some**.

**ASM-27 — Snapshot Deletion Only on User Direction and Confirmation**

A snapshot or history deletion must occur only after an explicit user-directed delete action and the applicable confirmation. No scheduler, cleanup routine, capacity policy, recovery path, or similarity/maintenance process may automatically delete ASM snapshots.

- Verify no deletion on pause, stop, restart, migration, recovery, or ordinary retention maintenance unless separately approved.
- Verify cancel/dismiss of confirmation leaves data unchanged.
- Verify confirmed user-directed deletion affects only the selected scope.
- Evidence: UI flow, database before/after state, safety logs.
- Device: **Some** — user UI/device evidence where native dashboard is used.

### Group E — Intelligence and Dashboard (ASM-28–ASM-34)

**ASM-28 — Dashboard Shows Accurate Status and Local History**

The dashboard must display monitoring status and available local snapshot history from the actual data source. It must distinguish no history, unavailable data, inactive monitoring, and loading/error states rather than presenting misleading values.

- Verify displayed status agrees with native/runtime status.
- Verify history rows match persisted snapshots and timestamps/provenance.
- Verify empty/error states are not presented as successful monitoring.
- Evidence: dashboard UI assertions/screenshots and Android integration status.
- Device: **Some**.

**ASM-29 — Trend Uses Valid Chronological Snapshots**

Trend analysis must use valid snapshots in chronological order and clearly report when there is insufficient or invalid history to calculate a meaningful trend. Invalid, duplicate, or out-of-order data must not silently produce a misleading trend.

- Verify valid chronological fixture produces the expected trend.
- Verify insufficient history and invalid sequence return the defined unavailable/insufficient result.
- Verify timestamps and units are represented consistently.
- Evidence: trend unit assertions and dashboard UI evidence.
- Device: **Some**.

**ASM-30 — Prediction Uses Automatic Snapshots Only**

Prediction must include only eligible automatic native monitoring snapshots. User-provided and browser-derived snapshots must be excluded, even if their values appear valid. Provenance must be retained and validated before prediction.

- Verify mixed-source history includes only eligible automatic snapshots.
- Verify missing, unknown, user-provided, and browser-derived provenance is excluded.
- Verify no fallback treats a non-automatic record as automatic.
- Evidence: prediction assertions and source/provenance fixtures.
- Device: **Some** — algorithm can be unit-tested; native provenance integration requires Android evidence.

**ASM-31 — Prediction Withheld When Minimum History Is Not Met**

Prediction must not be generated unless at least **7 valid, unique, eligible automatic snapshots spanning at least 7 days** are available. These count/span thresholds are taken from the separately locked M12.4 acceptance contract. Insufficient history must produce a clear unavailable/insufficient result, not a fabricated estimate.

- Verify 6 eligible snapshots are insufficient.
- Verify 7 eligible snapshots spanning less than 7 days are insufficient.
- Verify 7 eligible snapshots spanning at least 7 days satisfy only the count/span gates; all other prediction validity and safety gates still apply.
- Verify invalid, duplicate, user-provided, browser-derived, missing-provenance, or unknown-provenance records do not count toward the minimum.
- Verify the UI explains why prediction is unavailable.
- Evidence: prediction unit assertions and dashboard state, including exact fixture count and elapsed span.
- Device: **Some** — count/span algorithm cases may be unit-tested; native automatic provenance requires Android integration evidence.

**ASM-32 — Only Approved Prediction Horizons**

The prediction interface and calculation must support only the approved 7-day, 14-day, and 30-day horizons. Unsupported horizon values must be rejected or reported unavailable; the system must not silently substitute another horizon.

- Verify each approved horizon is calculated and labelled correctly.
- Verify unsupported values are rejected.
- Verify displayed horizon matches the calculation input/output.
- Evidence: unit assertions and dashboard UI.
- Device: **Some**.

**ASM-33 — Free-space Forecast Withheld When Capacity Is Unstable**

When storage capacity changes or stability cannot be established, the free-space forecast must be withheld. Under the separately locked M12.4 contract, this does not automatically require withholding an otherwise valid used-storage estimate; capacity itself must not be predicted. The system must not silently normalize capacity changes or produce a misleading free-space estimate from incompatible capacity baselines.

- Verify stable-capacity history may produce a free-space forecast when all other prediction gates pass.
- Verify unstable/changed capacity withholds the free-space forecast.
- Verify the used-storage estimate follows the locked M12.4 behavior and is not incorrectly removed solely because free-space forecasting is withheld.
- Verify capacity itself is never forecast and no silent normalization hides a capacity change.
- Evidence: prediction assertions with stable/unstable fixtures and UI result, separately checking used-storage and free-space outputs.
- Device: **Some** — algorithm behavior may be unit-tested; native capacity data provenance/collection requires Android integration evidence.

**ASM-34 — Dashboard Explains Estimate and Actual Monitoring State**

The dashboard must communicate that prediction/trend values are estimates, identify the supported method/limitations at the agreed product level, and show actual monitoring state. It must not imply guaranteed outcomes, exact scheduling, or active monitoring when runtime state is inactive.

- Verify estimate labels, horizon, and limitations are visible where results are shown.
- Verify status reflects actual consent/runtime/scheduler state.
- Verify normal-browser mode does not claim native device monitoring.
- Evidence: UI screenshots and rendering assertions.
- Device: **Some**.

### Group F — Privacy, Safety and User Control (ASM-35–ASM-39)

**ASM-35 — Pause Immediately Prevents New Collection and Retains History**

When the user pauses monitoring, ASM must prevent subsequent collection and snapshot persistence while paused. Existing snapshots/history must remain available and unchanged.

- Verify pause action updates effective state before another collection can be accepted.
- Verify scheduled/stale work re-checks pause state and exits.
- Verify history count/content remains unchanged by pause.
- Evidence: device pause/worker logs and before/after history.
- Device: **Yes**.

**ASM-36 — Stop Disables Monitoring Without Deleting Snapshots**

When the user selects Stop, monitoring and future scheduling must be disabled according to the approved stop semantics. Existing snapshots must not be deleted as a side effect.

- Verify stop cancels/disables future monitoring work.
- Verify stale worker exits without collecting.
- Verify history is retained and status accurately reports stopped.
- Evidence: safety logs, WorkManager state, history comparison.
- Device: **Yes**.

**ASM-37 — No File Scan, Mutation, Cleanup, or Deletion**

ASM must not scan user files or perform file-level mutation, cleanup, move, rename, or deletion. Its purpose is storage metrics and snapshot history only.

- Verify no file enumeration/content access or file-operation API is used by ASM paths.
- Verify monitoring actions do not alter user files.
- Verify no hidden cleanup routine is triggered.
- Evidence: permission/code review, runtime logs, controlled device file-state comparison.
- Device: **Yes**.

**ASM-38 — Local-only Boundary in Normal and Failure Paths**

ASM snapshot data must remain local-only in normal operation and in error, retry, crash, recovery, dashboard, and connectivity-change paths. No ASM snapshot payload may be sent to a cloud endpoint or third-party service.

- Verify no network request contains ASM snapshot values or history.
- Verify retry/error paths do not queue uploads.
- Verify online/offline transitions do not alter the local-only guarantee.
- Evidence: network inspection, request logs, Android device testing.
- Device: **Yes**.

**ASM-39 — User Can Inspect and Control Monitoring State**

The user must be able to inspect the actual monitoring/consent state and access the supported user controls for consent, pause, resume, and stop. UI state must reflect the actual runtime/scheduler state and must not confuse consent with active monitoring.

- Verify each control is reachable and performs only its documented state transition.
- Verify invalid transitions (e.g., resume without valid consent) are blocked.
- Verify status after restart/force-stop is accurate.
- Evidence: UI flow, screenshots, native state/scheduler logs.
- Device: **Yes**.

### Group G — Integration and Security (ASM-40–ASM-46)

**ASM-40 — WebView Uses Approved Local Read-only Bridge**

The Android WebView dashboard may communicate with the native ASM component only through a minimal read-only bridge that satisfies the approved OTD-07 security contract. Bridge availability must be restricted to the approved dashboard context and must not expose arbitrary native capabilities. The concrete bridge technology, object/interface name, and method names remain deferred until the Android implementation is available for review.

- Verify only the approved bridge object/interface is exposed.
- Verify returned data is limited to dashboard-required read-only status/history/summary.
- Verify no file, database mutation, scheduler-control, or arbitrary native method is exposed through the read-only bridge.
- Evidence: Android WebView integration tests and bridge surface inspection.
- Device: **Yes**.

**ASM-41 — HTTPS Exact-origin Allowlist**

The WebView bridge must enforce the approved HTTPS exact-origin security contract. Non-HTTPS, unlisted, lookalike, malformed, or origin-confused URLs must be rejected. The actual production origin must be verified against the published deployment before it is added to the production allowlist. Preview origins are excluded from the production allowlist; development origins remain denied by default unless separately approved.

- Verify scheme, host, and port are matched according to exact-origin semantics.
- Verify subdomain/lookalike, alternate port, HTTP, and malformed origin cases are rejected unless individually allowlisted.
- Verify navigation/redirect does not bypass validation.
- Evidence: allowlist unit tests plus actual WebView runtime security tests.
- Device: **Yes**.

**ASM-42 — Only Allowlisted Read-only Bridge Operations**

The bridge must expose only approved read-only dashboard operations and validated inputs. Concrete method names, request/response payload fields, schema versions, and error codes remain deferred until the bridge implementation contract is separately documented and reviewed. Unknown methods, mutation requests, arbitrary method names, malformed arguments, and unexpected payloads must be rejected.

- Verify allowlisted reads return only approved fields.
- Verify write/delete/scheduler/file operations are unavailable through the bridge.
- Verify unknown method and malformed payload fail closed.
- Evidence: bridge contract tests and Android runtime inspection.
- Device: **Yes**.

**ASM-43 — Normal Browser Dashboard Does Not Claim Native Monitoring**

When the website is opened in a normal browser without the native Android bridge, the dashboard must operate only in its limited browser mode. It must not claim it can collect device-wide native metrics or that native background monitoring is active.

- Verify browser mode is detected and labelled accurately.
- Verify native-only controls/data are unavailable or clearly marked unsupported.
- Verify no simulated/browser-derived data is represented as an automatic native snapshot.
- Evidence: normal-browser screenshots, browser tests, network/API inspection.
- Device: **Yes**, per locked group evidence requirement; browser runtime can be supplemented by desktop/mobile browser evidence.

**ASM-44 — Bridge and Native-service Failures Fail Closed**

If the bridge is unavailable, native service is unavailable, origin validation fails, or payloads are malformed, the dashboard must fail safely. It must not fabricate monitoring status/data, expose an unapproved fallback interface, or execute a mutation.

- Verify bridge disconnect, service exception, timeout, and malformed response cases.
- Verify no false active status or fabricated snapshot is displayed.
- Verify recovery/retry does not bypass origin or read-only checks.
- Evidence: negative integration tests, Android logs, UI error state.
- Device: **Yes**.

**ASM-45 — Android and Website Status/Provenance Consistency**

Where the Android WebView dashboard displays native data, its monitoring status, snapshot values, timestamps, and provenance must match the native source of truth. The website must not relabel browser-derived or user-provided records as automatic native snapshots.

- Verify values/status/provenance across native and WebView boundaries.
- Verify stale/cache data is labelled or invalidated according to the approved freshness policy.
- Verify mismatch/error is surfaced rather than silently reconciled to a false state.
- Evidence: paired native/UI records, integration assertions, screenshots.
- Device: **Yes**.

**ASM-46 — Local Data Remains Local Across Dashboard and Network Changes**

ASM snapshots and history must remain on-device across dashboard integration, WebView navigation, network availability changes, and bridge failures. Dashboard access must not trigger cloud synchronization or export of snapshot data.

- Verify online/offline changes do not send ASM payloads.
- Verify bridge/dashboard navigation does not move data outside local Room storage.
- Verify local history remains available after supported reconnect/restart paths without cloud restore.
- Evidence: network inspection, Room/local persistence evidence, Android integration logs.
- Device: **Yes**.

## 5. Test-group evidence and device classification

These classifications preserve the previously recorded Section 4 matrix. The per-ID device notes above refine, but do not change, the group-level classification.

| Test group | Required evidence | Device required? |
|---|---|---|
| ASM-01–05 | Consent UI, Negative Tests | Some tests |
| ASM-06–12 | Unit Results, Android Metrics Comparison | Yes |
| ASM-13–20 | WorkManager Logs, Scheduling Evidence | Yes |
| ASM-21–27 | Room Tests, Persistence and Fault Results | Some tests |
| ASM-28–34 | Trend/Prediction Assertions, UI Evidence | Some tests |
| ASM-35–39 | Pause/Stop/Delete and Safety Logs | Yes |
| ASM-40–46 | Network Inspection, Bridge Security, Browser Evidence | Yes |

“Some tests” means individual test cases must be classified as device or non-device; it does not mean every case in the group requires a physical device.

## 6. Platform boundary

**Web/Vitest can verify:** pure TypeScript validation, state gates, byte/timestamp contracts, history ordering, trend/prediction algorithms, dashboard rendering, browser-limited behavior, pure allowlist contract logic, and mocked failures/state transitions. Mock evidence must be labelled as mocked.

**Android Native must verify:** actual `StatFs`/`StorageStatsManager` metrics, native consent lifecycle, WorkManager scheduling and force-stop behavior, Room persistence/migrations/corruption recovery, actual WebView origin validation and bridge exposure, and native/device integration.

A Vitest mock cannot establish Android platform behavior. Device-required criteria cannot be marked PASS on web-only evidence.

## 7. Per-test evidence record (mandatory)

For every ID, retain:
- Exact ID and approved wording version.
- Platform: Web/Vitest, Android Native, or both.
- Device requirement and rationale.
- Preconditions, fixtures, and environment/device details.
- Reproducible actions.
- Expected result and explicit failure condition.
- Actual result for every assertion.
- Evidence: assertion output, logs, screenshots, network capture, metric comparison, or database evidence as applicable.
- DEC mapping (or “none” when not directly applicable).
- Result: NOT RUN / RED / GREEN / BLOCKED.
- Exact tested commit SHA and CI run URL.
- Reviewer and approval record.

A committed test file, green CI summary, mock pass, or successful build is not sufficient by itself for milestone PASS. All required per-assertion and platform evidence must be reviewed.

## 8. Test-first workflow and change control

1. Owner reviews and approves this reconstructed wording as the detailed v1.4 working baseline, or requests corrections.
2. Freeze the approved wording in a versioned document; preserve this draft and record the approval/commit.
3. Map each criterion to specific executable assertions, fixtures, negative cases, evidence, platform, device requirement, and DEC.
4. Review the assertion matrix before running tests.
5. Run approved tests on an isolated branch and preserve genuine RED evidence.
6. Implement only after the relevant tests/assertions are reviewed.
7. Run targeted GREEN tests against the exact commit SHA, then relevant regression, typecheck/build, and native device checks.
8. Mark PASS only after all required evidence is reviewed. Do not merge without explicit owner approval.

## 9. Approved contracts and remaining deferred design details

The following contracts have already been approved in the OTD Register and must not be described as unresolved:

- **Consent (OTD-01):** approved disclosure copy, consent-record fields (`consentStatus`, `disclosureVersion`, `decisionTimestamp`, `scope`, `recordVersion`), consent states, and fail-closed behavior.
- **Setup completion (OTD-02):** a successful setup-complete state/marker, separate from consent, with missing/corrupt/unreadable state treated as incomplete.
- **Snapshot provenance (OTD-03):** `ANDROID_AUTOMATIC`, `USER_PROVIDED`, and `BROWSER_DERIVED`; only valid, unique eligible automatic snapshots count toward prediction.
- **WorkManager high-level policy (OTD-04):** stable unique-work identity, daily approximate periodic scheduling, execution-time consent/setup/Pause/Stop checks, duplicate prevention, and retry only for recoverable failures.
- **Trend history (OTD-06):** at least two valid snapshots with distinct timestamps, individual invalid-record exclusion, snapshot-ID deduplication, deterministic same-timestamp selection, and non-mutating chronological ordering.
- **WebView security contract (OTD-07):** exact HTTPS origin matching and a minimal read-only main-frame bridge with fail-closed behavior; concrete environment/API configuration remains deferred.
- **Dashboard freshness/cache (OTD-08):** capture-time freshness, 48-hour Fresh threshold, no persistent native-response cache, session-only last-known response, and distinct Offline / Native Unavailable states.
- **Deletion scope (OTD-09):** explicit user action plus confirmation; initial scope is full ASM snapshot history only. Single-snapshot and selected-subset deletion are not authorized.

The following implementation details remain deferred and must not be invented or treated as approved literals:

- Physical Room tables/entities, SQL column types, schema version, and migrations.
- Exact WorkManager unique-work name, interval/flex values, constraints, retry/backoff values, and concrete unique-work policy (including KEEP/REPLACE).
- The exact stable data key used for deterministic equal-timestamp tie-breaking; it must be documented in the implementation/test specification.
- A numeric capacity-stability threshold; none is currently approved. Apply the locked rule to withhold the free-space forecast when capacity stability cannot be established.
- Actual production/preview/development origins, bridge technology/object and method names, payload schema/version details, and error-code catalogue.
- Actual Android project/module path and available device-test infrastructure; re-check repository evidence before implementation.

Where implementation details remain deferred, tests must target only the approved contract and must not assume arbitrary configuration values. The full original ASM v1.4 verbatim wording remains unavailable in the inspected sources; this reconstructed draft must not be represented as the original matrix.

## 10. Current status and explicit non-actions

- Detailed ASM-01–ASM-46 wording: **reconstructed draft prepared; owner review required**.
- Original verbatim full v1.4 wording: **not available in inspected prior sources**.
- Matrix ID count/group structure: **preserved at 46 IDs / seven groups**.
- Executable assertions: **not written by this document**; existing files remain placeholders until separately approved and updated.
- Tests run: **No**.
- RED/GREEN evidence: **None**.
- Monitoring implementation: **not changed by this document**.
- PR / merge: **none created by this document**.
- Main branch: **not modified**.

This document does not authorize test execution, implementation, PR creation, merge, snapshot deletion, database reset, or changes to DEC-01–DEC-05. Continue only after owner review and explicit approval.

**Acceptance status:** NOT RUN / NOT PASS.  
**Document status:** RECONSTRUCTED DRAFT — REVIEW REQUIRED.

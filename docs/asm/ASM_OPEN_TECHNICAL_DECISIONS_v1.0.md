# ASM — Open Technical Decisions Register v1.0

**Status:** OWNER DECISIONS RECORDED — OTD-01–OTD-09 APPROVED; OTD-10 REPOSITORY EVIDENCE REVIEWED — ANDROID-SPECIFIC DECISIONS DEFERRED; REVIEW REGISTER ONLY — NOT IMPLEMENTATION APPROVAL  
**Branch:** `asm-test-preparation-v1.4`  
**Related baseline:** ASM Test Matrix v1.4 (46 IDs / seven groups); reconstructed acceptance draft; ASM Snapshot & Test Execution Plan v1.0  
**Purpose:** Record unresolved implementation contracts without silently choosing values or changing locked acceptance decisions.

> This register separates decisions already locked elsewhere from details that remain open. It is not implementation authorization, does not replace the original full ASM v1.4 wording, and does not claim test evidence.

## 1. Decisions already locked — do not reopen here

| Area | Locked contract | Source / coverage |
|---|---|---|
| Snapshot deletion | “Snapshot केवल उपयोगकर्ता के निर्देश पर Delete होंगे” | DEC-01; ASM-27 |
| Database recovery | Non-destructive recovery; no silent clearing of recoverable data | DEC-02; ASM-25–26 |
| WebView trust boundary | HTTPS exact-origin allowlist | DEC-03; ASM-40–42 |
| Force-stop | Actual status after force-stop and explicit user Resume | DEC-04; ASM-19–20 |
| Prediction provenance | Prediction uses automatic snapshots only | DEC-05; ASM-30–31, ASM-33 |
| Prediction minimum history | 7 valid, unique snapshots spanning at least 7 days | Locked M12.4 acceptance contract; ASM-31 |
| Prediction method | Robust Median Daily Growth from adjacent snapshot pairs using actual elapsed time; median rate projects from latest usage | Locked M12.4 acceptance contract |
| Prediction horizons | 7, 14, or 30 days only; maximum 30 days | Locked M12.4 acceptance contract; ASM-32 |
| Capacity behavior | Do not predict capacity; withhold free-space forecast if capacity stability cannot be established. This does not automatically withhold a valid used-storage estimate. | Locked M12.4 acceptance contract; ASM-33 |
| OTD-01 consent contract | Approved disclosure copy; five consent-record fields; explicit GRANTED/DECLINED/WITHDRAWN states with initial NOT_GRANTED; fail-closed missing/corrupt/unreadable record; consent remains separate from active monitoring and Pause/Stop. | Owner approval on 2026-12-08; ASM-02, ASM-05, ASM-39 |
| OTD-02 setup-complete contract | `setupComplete` becomes true only after successful required setup; explicit persisted marker; separate from consent; missing/corrupt/unreadable state fails closed; collection/scheduling also require valid consent and permitted effective monitoring state; no invented extra permissions. | Owner approval on 2026-12-09; ASM-04, ASM-15 |
| OTD-03 snapshot provenance contract | `ANDROID_AUTOMATIC`, `USER_PROVIDED`, `BROWSER_DERIVED`; unknown/missing provenance ineligible; logical snapshot fields and provenance integrity; only valid unique automatic snapshots count toward locked 7-snapshot/7-day gate; no fabricated metrics. Physical Room schema/migrations deferred to Android project inspection. | Owner approval on 2026-12-09; ASM-22, ASM-30, ASM-31, ASM-33, ASM-45 |
| OTD-04 WorkManager policy | Stable unique-work identity; daily approximate periodic schedule; duplicate prevention; execution-time recheck of consent/setup/Pause/Stop/effective state; retry only recoverable failures; Pause/Stop preserves history; force-stop requires explicit Resume. Exact name/interval/flex/constraints/backoff/policy deferred to Android review. | Owner approval on 2026-12-09; ASM-13–ASM-20, ASM-35–ASM-36 |
| OTD-05 Pause race and safe execution boundary | Once Pause is effective, no new collection starts; an in-flight metric read may finish but its result is discarded; recheck effective monitoring state immediately before persistence; no snapshot is saved while paused; existing history is preserved; Resume requires explicit user action. | Owner approval on 2026-12-09; ASM-16, ASM-35 |
| OTD-06 Trend history and deterministic ordering | Trend requires at least 2 valid snapshots with distinct timestamps; exclude invalid records individually; deduplicate repeated snapshot IDs; same-timestamp records do not count as separate time points and use a deterministic tie-break; sort out-of-order input by capture timestamp without mutating source records; report Unavailable / Insufficient History when too few distinct valid time points remain. Prediction's separate 7-snapshot / 7-day gate is unchanged. | Owner approval on 2026-12-09; ASM-24, ASM-29 |
| OTD-07 WebView origin allowlist and bridge security contract | Exact HTTPS scheme/hostname/port matching; no wildcard or lookalike origins; production origin must be verified from actual deployment; preview excluded from production; development origin denied by default unless separately approved; only approved main frame may access a minimal read-only dashboard bridge; subframes denied; revalidate redirects; fail closed on origin verification failure; bridge cannot mutate files/database/snapshots or control monitoring/scheduler; versioned documented payloads and explicit errors. Actual domains, bridge technology/method names and payload schema deferred until deployment/Android implementation evidence exists. | Owner approval on 2026-12-09; ASM-40–ASM-42, ASM-44 |
| OTD-08 Dashboard freshness and cache policy | Freshness is based on actual snapshot capture timestamp; data age up to 48 hours is Fresh and older data is Stale; do not persistently cache native responses; last-known response may remain in current session only and must retain its timestamp/status; distinguish Offline from Native Unavailable; invalid/unknown timestamp is Unknown; never present stale data as current or silently reconcile native/UI mismatch. | Owner approval on 2026-12-09; ASM-28, ASM-34, ASM-45 |
| OTD-09 User-directed snapshot deletion confirmation and scope | Only an explicit user-directed action followed by clear confirmation may delete ASM history; initial approved scope is full ASM snapshot history only; no single/selected-snapshot deletion is authorized; Cancel/Dismiss leaves all data unchanged; Pause/Stop/Restart/Migration/Recovery never delete snapshots; failure is reported honestly; unrelated app data remains untouched. | Owner approval on 2026-12-09; DEC-01, ASM-27, ASM-39 |

The M12.4 lock does not provide a numeric capacity-stability threshold. Do not invent one. Apply the locked rule that free-space forecast is withheld when stability cannot be established.

### OTD-01 — Consent disclosure and consent record contract
<badge color="success">OWNER APPROVED</badge>

- **Decision:** Approved exactly as proposed by the owner.
- **Related criteria:** ASM-02, ASM-05, ASM-39.
- **Approved disclosure copy:**

  > **Automatic Storage Monitoring**
  >
  > यह सुविधा आपके Android डिवाइस की उपलब्ध storage जानकारी और उसके बदलावों को समझने के लिए supported system storage metrics एकत्र करेगी।
  >
  > - डेटा केवल इसी डिवाइस पर स्थानीय रूप से सुरक्षित रहेगा।
  > - कोई cloud upload या synchronization नहीं होगा।
  > - दूसरे apps की private files या उनके content को access नहीं किया जाएगा।
  > - Monitoring को आप नियंत्रित कर सकेंगे और अपनी सहमति वापस ले सकेंगे।
  > - Consent देने से पहले कोई automatic monitoring या snapshot collection शुरू नहीं होगा।

- **Approved consent-record fields:**
  - `consentStatus`: `GRANTED`, `DECLINED`, `WITHDRAWN`; initial/missing state is `NOT_GRANTED`.
  - `disclosureVersion`: identifies the disclosure version accepted or declined.
  - `decisionTimestamp`: timestamp of the user's decision.
  - `scope`: approved device-wide supported OS storage metrics only.
  - `recordVersion`: consent-record format version.
- **Approved state rules:**
  - Initial state is `NOT_GRANTED`.
  - Only an explicit affirmative user action may set `GRANTED`.
  - An explicit refusal sets `DECLINED`; later withdrawal sets `WITHDRAWN`.
  - Missing, corrupt, or unreadable consent record fails closed; monitoring is not permitted.
  - Consent may be restored after app restart, but this alone must never reactivate monitoring or override Pause/Stop state.
- **Contract boundary:** Consent is separate from effective monitoring/runtime/scheduler state. Local-only storage and the stated access limitations remain mandatory.
- **Implementation note:** The field names above are the approved contract names; they do not claim that a native schema or implementation already exists.
- **Owner approval:** Explicit approval received in conversation on 2026-12-08.

## 2. Remaining open / deferred implementation details

OTD-01 through OTD-09 are OWNER APPROVED and recorded in section 1 and their decision entries below. OTD-10 repository evidence has been reviewed; Android-specific decisions remain deferred until an actual Android project and device-test infrastructure are available. This review does not authorize implementation.

### OTD-02 — Definition of “setup complete”
<badge color="success">OWNER APPROVED</badge>

- **Decision:** Approved exactly as proposed by the owner.
- **Related criteria:** ASM-04, ASM-15.
- **Approved contract:**
  1. `setupComplete` becomes `true` only after the required ASM setup flow has completed successfully.
  2. Setup completion has an explicit, persisted state/marker.
  3. Setup completion and consent remain separate states.
  4. Missing, corrupt, or unreadable setup state is treated as incomplete (fail closed).
  5. Initial collection and scheduling are eligible only when setup is complete, valid consent is present, and effective monitoring state permits it.
  6. Setup completion alone must not request or imply any additional Android permission or unrestricted storage access.
- **Implementation boundary:** The actual setup-flow steps and storage mechanism must be established by inspecting the Android project/design. This approval does not invent permission requirements, onboarding steps, or a concrete persistence implementation.
- **Owner approval:** Explicit approval received in conversation on 2026-12-09.

### OTD-03 — Native automatic snapshot provenance and Room schema
<badge color="success">OWNER APPROVED</badge>

- **Decision:** Approved exactly as proposed by the owner.
- **Related criteria:** ASM-22, ASM-30, ASM-31, ASM-33, ASM-45.
- **Approved provenance values:**
  - `ANDROID_AUTOMATIC`: captured automatically by Android Native; eligible for prediction only after all other validation and locked history requirements pass.
  - `USER_PROVIDED`: supplied by the user; not eligible for automatic prediction.
  - `BROWSER_DERIVED`: obtained through limited normal-browser capability; not eligible for automatic prediction.
  - Missing or unknown provenance: ineligible for prediction and must not be silently inferred as automatic.
- **Approved logical snapshot fields:** unique snapshot ID; capture timestamp; storage capacity and available/used metrics where supported; provenance; record validation/status.
- **Approved integrity rules:**
  - Provenance must remain intact through persistence, retrieval, and WebView serialization.
  - User-provided or browser-derived records must never be relabelled as Android automatic.
  - Prediction counts only valid, unique, eligible `ANDROID_AUTOMATIC` snapshots.
  - The locked M12.4 prediction gate remains at least 7 valid, unique eligible automatic snapshots spanning at least 7 days.
  - Missing/unsupported metrics must not be fabricated to make a record appear complete.
- **Implementation boundary:** Actual Room table/entity names, SQL column types, schema version, and migration strategy remain to be determined after inspecting the Android project and existing data model. This approval does not claim those native structures already exist.
- **Owner approval:** Explicit approval received in conversation on 2026-12-09.

### OTD-04 — WorkManager identity and scheduling policy
<badge color="success">OWNER APPROVED</badge>

- **Decision:** Approved exactly as proposed by the owner.
- **Related criteria:** ASM-13–ASM-20, ASM-35–ASM-36.
- **Approved contract:**
  1. Use a stable unique-work identity so repeated setup/reconciliation does not create duplicate daily monitoring work.
  2. Use daily periodic scheduling; execution is approximate and may be delayed by Android/OS scheduling. No exact clock-time guarantee is made.
  3. Scheduling policy must prevent unnecessary duplicate work during ordinary restart or repeated setup.
  4. Every worker execution re-checks current consent, `setupComplete`, Pause/Stop, and effective monitoring state before collection.
  5. Retry/backoff applies only to recoverable failures; a blocked consent/setup/state gate must not be treated as a transient collection failure to retry around.
  6. Pause/Stop prevents future collection; existing snapshots/history remain preserved.
  7. After force-stop, actual status is shown and explicit user Resume is required in accordance with DEC-04.
- **Implementation boundary:** Exact unique-work name, interval/flex values, constraints, retry/backoff durations, and concrete unique-work policy remain subject to Android project/implementation review. No arbitrary numeric values or KEEP/REPLACE policy is locked by this approval.
- **Owner approval:** Explicit approval received in conversation on 2026-12-09.

### OTD-05 — Pause race and safe execution boundary
<badge color="success">OWNER APPROVED</badge>

- **Decision:** Approved exactly as proposed by the owner.
- **Related criteria:** ASM-16, ASM-35.
- **Approved execution contract:**
  1. When the user activates Pause, Pause becomes effective immediately.
  2. If a platform metric read is already in progress and cannot safely be cancelled, it may finish.
  3. Any result from that in-flight read is discarded after Pause becomes effective; it is not accepted as a collection result.
  4. No new collection may start while paused.
  5. Re-check effective monitoring state immediately before snapshot persistence.
  6. No snapshot may be persisted while paused.
  7. Existing snapshots/history remain unchanged.
  8. Monitoring resumes only after an explicit user Resume action.
- **Implementation boundary:** This contract does not assume every OS API call can be cancelled. The implementation must enforce the discard and pre-persistence state check without relying solely on cancellation.
- **Owner approval:** Explicit approval received in conversation on 2026-12-09.

### OTD-06 — Trend history and deterministic ordering rules
<badge color="success">OWNER APPROVED</badge>

- **Decision:** Approved exactly as proposed by the owner.
- **Related criteria:** ASM-24, ASM-29.
- **Approved trend contract:**
  1. A trend result requires at least 2 valid snapshots with distinct capture timestamps.
  2. Invalid records are excluded individually; the remaining valid records may still be used if the minimum history requirement is met.
  3. Repeated snapshot IDs are counted only once.
  4. Snapshots with the same capture timestamp do not count as separate time points. A deterministic tie-break is used to select the record for that timestamp; the selection must be stable for the same input records and must not depend on input order.
  5. Out-of-order input is sorted by capture timestamp for trend calculation; source records are not mutated.
  6. If fewer than 2 distinct valid time points remain, trend status is **Unavailable / Insufficient History**.
- **Prediction boundary:** The locked M12.4 prediction gate of at least 7 valid, unique eligible automatic snapshots spanning at least 7 days remains separate and unchanged. This OTD-06 approval does not relax or redefine prediction eligibility.
- **Implementation boundary:** The deterministic tie-break key must use stable record data and be documented in the implementation/test specification; no new snapshot fields are authorized by this decision. The concrete stable key and final tie-resolution rule remain deferred and require separate documentation/review before implementation or executable test assertions rely on them.
- **Owner approval:** Explicit approval received in conversation on 2026-12-09.

### OTD-07 — WebView origin allowlist and bridge contract
<badge color="success">OWNER APPROVED</badge>

- **Decision:** The security contract is approved; environment-specific configuration and concrete bridge API remain deferred until verified evidence exists.
- **Related criteria:** ASM-40–ASM-42, ASM-44.
- **Approved security contract:**
  1. Origin validation requires an exact match of HTTPS scheme, hostname, and port.
  2. Wildcard origins and lookalike domains are prohibited.
  3. Production origin may be allowlisted only after verification against the actual published deployment.
  4. Preview origins are not included in the production allowlist.
  5. Development origins are denied by default; any exception requires separate explicit owner approval and must remain isolated from production.
  6. Only an approved main-frame origin may access the minimal read-only dashboard bridge.
  7. Subframes receive no bridge access.
  8. Redirect destinations must be revalidated before any bridge access is granted.
  9. Origin-verification failure is fail-closed: no bridge data or capability is exposed.
  10. The bridge is limited to dashboard-required read-only status, history, and summary data.
  11. The bridge cannot mutate files, database records, or snapshots, and cannot control monitoring or scheduling (including Start/Pause/Stop/Resume).
  12. Request/response payloads must be documented and versioned; invalid or unsupported requests return explicit errors without exposing sensitive implementation details.
- **Deferred configuration (not approved or invented here):** Actual production/preview/development origin values (including exact hostname and port); bridge technology/object/interface name; method names and operation list; exact request/response payload fields and schema versions; exact error-code catalogue. Production origin may be added to the production allowlist only after verification against the actual published deployment. These details require deployment and Android implementation evidence plus separate review before they can be locked.
- **Evidence reviewed:** Repository deployment workflow uses GitHub Pages and deploys on pushes to main or manual workflow dispatch, with Vite build base /Mobile-Freedom/. The reviewed branch did not establish a verified published origin or contain an Android Native/WebView bridge implementation. Therefore no concrete origin or bridge API name is recorded by this decision.
- **Owner approval:** Explicit approval received in conversation on 2026-12-09.

### OTD-08 — Dashboard freshness and cache policy
<badge color="success">OWNER APPROVED</badge>

- **Decision:** Approved as proposed by the owner on 2026-12-09.
- **Related criteria:** ASM-28, ASM-34, ASM-45.
- **Approved freshness contract:**
  1. Freshness age is calculated from the snapshot's actual capture timestamp; dashboard display/refresh time must not be substituted for capture time.
  2. Data up to and including 48 hours old is labelled **Fresh**. Data older than 48 hours is labelled **Stale**.
  3. If the capture timestamp is missing, invalid, or cannot be interpreted safely, freshness is **Unknown**; do not guess or label it Fresh.
  4. Native responses are not persistently cached by the dashboard. A last-known native response may remain in current-session memory only.
  5. Any last-known response retained in memory must keep its original capture timestamp and Fresh/Stale/Unknown status; refresh attempts must not make old data appear newly captured.
  6. Show **Offline** when network connectivity is unavailable and **Native Unavailable** when the native source cannot be reached. These are distinct from data freshness and from each other.
  7. If last-known data is displayed while offline or native-unavailable, visibly retain its freshness label and capture time; never present it as current.
  8. Do not silently reconcile or overwrite a mismatch between native and dashboard/UI state. Preserve the distinction and expose the unavailable/mismatch condition.
  9. Cache/session-memory failure is not a successful refresh and must not create a new snapshot or update the capture timestamp.
- **Implementation boundary:** This decision does not define server caching, persistent browser caching, per-screen freshness windows, or automatic conflict resolution. Those remain out of scope unless separately reviewed and approved.
- **Owner approval:** Explicit approval received in conversation on 2026-12-09.

### OTD-09 — User-directed snapshot deletion confirmation and scope
<badge color="success">OWNER APPROVED</badge>

- **Decision:** Approved on 2026-12-09, using the recommended narrow initial deletion scope.
- **Related criteria:** DEC-01, ASM-27, ASM-39.
- **Approved deletion contract:**
  1. ASM snapshot deletion may occur only after an explicit user-directed Delete action followed by a clear confirmation.
  2. The initially authorized deletion scope is **the complete ASM snapshot history only**.
  3. Single-snapshot deletion and selected-subset deletion are **not authorized** by this decision.
  4. Confirmation must clearly state that the complete ASM snapshot history will be permanently deleted and that monitoring state and unrelated app data are not affected.
  5. Cancel, dismiss, or any non-confirming action leaves every ASM snapshot unchanged.
  6. Pause, Stop, app/process restart, migration, recovery, scheduling, retention, and ordinary maintenance must never trigger ASM snapshot deletion.
  7. Deletion must be restricted to the dedicated ASM history data; unrelated app data and other storage keys remain untouched.
  8. If deletion fails, report failure honestly; do not show success or imply the history was deleted.
  9. The deletion flow must not silently change consent, setup, or monitoring state.
- **Approved confirmation wording:**
  > क्या आप Automatic Storage Monitoring की पूरी snapshot history हटाना चाहते हैं? यह कार्रवाई आपकी ASM history को मिटा देगी। Monitoring और अन्य app data इससे प्रभावित नहीं होंगे। यह कार्रवाई वापस नहीं की जा सकेगी।
- **Implementation boundary:** This approval authorizes the contract and initial full-history-only scope. It does not authorize implementation, executable test changes, a second confirmation step, single/selected-record deletion, or any additional deletion scope.
- **Owner approval:** Explicit approval received in conversation on 2026-12-09.

### OTD-10 — Android project and device-test infrastructure
- **Related criteria:** ASM-06–ASM-27, ASM-35–ASM-46.
- **Repository evidence reviewed:** Branch `asm-test-preparation-v1.4`, HEAD `e99a45100ada71296cd3ebdc568a65b9897e18fb` (2026-12-09). The recursive Git tree contained 139 paths. No Android module/project directory, Gradle settings/build files, Gradle Wrapper, Kotlin/Java source, `AndroidManifest.xml`, Room implementation, WorkManager implementation, Android instrumentation tests, emulator/device workflow, or native WebView runtime security tests were present.
- **Existing CI evidence:** `package.json` defines TypeScript/Vite/Vitest scripts and dependencies. `.github/workflows/build.yml` runs Node.js 22, `npm test`, and `npm run build` on Ubuntu; it does not configure Android SDK, Gradle, or an emulator.
- **Repository-readiness conclusion:** The inspected branch currently provides a web/TypeScript test and build environment only. It does not yet provide evidence to select or verify Android API levels, Gradle configuration, device/emulator matrix, instrumentation setup, Room migration/fault tests, WorkManager behavior, force-stop behavior, or actual WebView runtime security.
- **Recommended handling:** Record repository readiness as reviewed, but defer Android-specific configuration choices until an actual Android project/module and its supported test environment are available. Do not invent API levels, device coverage, Gradle settings, or test infrastructure in advance.
- **Must preserve:** Web/Vitest mocks cannot establish Android API, WorkManager, Room, force-stop, or actual WebView runtime PASS. This review is not implementation authorization and does not approve native code changes.
- **Next gate:** Revisit the deferred Android-specific decisions after the Android module, build configuration, and available device/emulator environment are present and inspectable.

## 3. Cross-criterion consistency notes

1. **ASM-05:** The full reconstructed matrix now follows the GitHub placeholder title and separate ASM-01–05 reconstructed draft: consent state survives process restart and remains user-controllable. It distinguishes consent from effective monitoring/scheduler state.
2. **ASM-16 vs ASM-35:** Keep scheduler/worker scheduling assertions distinct from end-to-end collection/persistence and history-retention assertions.
3. **ASM-17 vs ASM-20:** Normal explicit Resume and explicit Resume after force-stop remain separately evidenced.
4. **ASM-25 vs ASM-26:** Recovery behavior and preservation/no-silent-clear guarantees remain distinct.
5. **ASM-40 vs ASM-42:** Bridge exposure surface and allowlisted operation/payload contract remain distinct.
6. **ASM-31:** Use the locked M12.4 minimum of 7 valid unique eligible automatic snapshots spanning at least 7 days.
7. **ASM-33:** Withhold free-space forecast when capacity is unstable; do not automatically discard an otherwise valid used-storage estimate solely for that reason.

## 4. Approval and implementation gates

For each OTD item, record:
- Owner decision and date.
- Approved contract wording/value.
- Affected ASM IDs and any required draft revision.
- Web/Vitest contract tests, Android Native tests, or both.
- Required device evidence.
- Reviewer and approval reference.

Execution sequence remains:
1. Owner reviews and resolves open decisions.
2. Acceptance wording is reconciled with the locked source matrix.
3. Web/Vitest and Android Native test specifications are prepared separately.
4. Assertions are reviewed before any implementation.
5. Approved tests run RED on an isolated branch.
6. Implementation begins only against approved tests and contracts.
7. Exact-commit GREEN evidence and platform-specific verification are collected.
8. PR/merge requires separate explicit approval.

## 5. Current status

- ASM-01–ASM-46 IDs/groups: **46 IDs / seven groups preserved**.
- ASM-05 full-matrix wording: **aligned to Restart and User Control title**.
- ASM-31 minimum prediction history: **aligned to locked M12.4 7-snapshot / 7-day contract**.
- ASM-33 capacity behavior: **aligned to locked M12.4 free-space forecast rule**.
- OTD-01: **OWNER APPROVED** (disclosure, five record fields, consent states, fail-closed rule, separation from monitoring state).
- OTD-02: **OWNER APPROVED** (successful setup gate, persisted marker, separate consent state, fail-closed missing/corrupt state, no invented permissions).
- OTD-03: **OWNER APPROVED** (provenance values, logical snapshot fields, integrity rules, locked prediction eligibility; physical Room schema deferred to project inspection).
- OTD-04: **OWNER APPROVED** (stable unique-work identity, daily approximate schedule, execution-time gate checks, retry only for recoverable failures, Pause/Stop history retention, explicit post-force-stop Resume; concrete WorkManager configuration deferred to Android review).
- OTD-08: **OWNER APPROVED** (48-hour Freshness threshold, capture-time semantics, no persistent native-response cache, session-only last-known response, distinct Offline/Native Unavailable states, Unknown invalid timestamp, no silent mismatch reconciliation).
- Original full ASM v1.4 verbatim wording: **not available in inspected sources**.
- Executable assertions: **not written**.
- Tests run / RED-GREEN evidence: **none**.
- Native ASM implementation: **not changed**.
- PR / merge: **none**.
- Main branch: **untouched**.

**Register status:** OTD-01–OTD-09 APPROVED; OTD-10 REPOSITORY EVIDENCE REVIEWED — ANDROID-SPECIFIC DECISIONS DEFERRED; NOT IMPLEMENTATION APPROVAL.

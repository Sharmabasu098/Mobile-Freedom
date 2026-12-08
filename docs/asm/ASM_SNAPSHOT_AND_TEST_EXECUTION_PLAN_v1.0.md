# ASM — Automatic Storage Monitoring: Snapshot & Test Execution Plan v1.0

**Status:** PLAN / REVIEW BASELINE — NOT IMPLEMENTED, NOT EXECUTED, NOT PASS  
**Project:** Mobile Freedom — The Essential Mobile Toolkit  
**Repository:** `Sharmabasu098/Mobile-Freedom`  
**Target branch:** `asm-test-preparation-v1.4`  
**Architecture baseline:** Hybrid Architecture v1.2  
**Test matrix baseline:** ASM Test Matrix v1.4 — FINAL LOCK (ASM-01–ASM-46)  
**Purpose:** Preserve the agreed snapshot design, locked decisions, test-platform boundaries, and evidence requirements in the repository so later work can follow one traceable reference.

> This document records the agreed plan and execution framework. It does not replace the original full wording of ASM-01–ASM-46. Where the original acceptance-criterion wording is not reproduced here, the existing locked matrix remains authoritative. Do not infer or rewrite missing original criteria from this plan.

---

## 1. Scope and goals

Automatic Storage Monitoring (ASM) is intended to collect device-wide storage snapshots on Android, retain them locally, and provide storage history, trend, prediction, and dashboard information.

The plan covers:
- Explicit user consent and monitoring controls.
- Device-wide storage metrics using supported Android APIs.
- Daily background scheduling.
- Local Room persistence and safe recovery.
- Trend and prediction based on eligible snapshots.
- Android WebView dashboard integration through a restricted read-only bridge.
- A limited normal-browser dashboard that must not claim native device monitoring.
- Privacy, security, negative testing, and evidence collection.

## 2. Agreed architecture

| Area | Planned design |
|---|---|
| Native platform | Android Kotlin component |
| Storage metrics | `StatFs`; `StorageStatsManager` where supported and permitted |
| Daily scheduling | WorkManager periodic work; execution time is not guaranteed and may be delayed by Doze/battery restrictions |
| Local persistence | Room database |
| Android dashboard | WebView with HTTPS exact-origin allowlist and minimal read-only bridge |
| Normal browser | Limited dashboard only; no claim of native device-wide monitoring |
| Data boundary | Local-only; no cloud sync or upload for ASM snapshots |
| Permissions/data access | Only metrics and data exposed through supported OS APIs; no inspection of other apps' private data |
| User safety | Consent, pause/resume/stop controls; no automatic file deletion or file mutation |

WorkManager periodic execution is approximate, not an exact clock-time guarantee. The UI and logs must report actual monitoring/scheduling state rather than promise exact daily execution time.

## 3. Snapshot lifecycle and data rules

1. Monitoring remains disabled until the user gives explicit consent and setup is complete.
2. Collection may occur only while the user's monitoring consent and active state permit it.
3. A successful collection must be based on supported Android metrics. Unsupported or unavailable metrics must fail clearly; the system must not fabricate values.
4. A failed or incomplete collection must not be presented as a valid completed snapshot.
5. Snapshots are stored locally in Room; ASM snapshot data must not be uploaded or synchronized to a cloud service.
6. Snapshot identity, timestamp, metric values, and provenance must be validated before persistence and use.
7. History retrieval must preserve valid chronological ordering and provenance.
8. Prediction must use only eligible automatic snapshots, as required by DEC-05. Manual or browser-derived records must not be silently treated as automatic device snapshots.
9. Pausing or stopping monitoring must not silently delete existing history.
10. Snapshot deletion occurs only at the user's direction and with the applicable confirmation.
11. Database migration/corruption recovery must be non-destructive: do not silently clear recoverable history.
12. No ASM operation may scan, modify, clean, or delete user files.

### Snapshot provenance

The planned native monitoring flow must distinguish automatically collected device snapshots from user-provided or browser-derived data. The existing web storage model was observed to use `user-provided` and `browser-derived` sources; it does not, by itself, establish the native automatic-snapshot implementation. The automatic provenance value and its persistence contract must be defined and reviewed as part of the native implementation and DEC-05 tests before claiming prediction compliance.

### Snapshot fields

The exact final Room entity/schema is not locked by this document. At minimum, the implementation and tests must account for:
- A stable unique snapshot identifier.
- A recorded timestamp with unambiguous timezone/instant semantics.
- Total, used, and free storage byte values, validated as nonnegative safe values where represented in the web layer.
- Snapshot provenance/source.
- Validation that the reported values are internally consistent where the platform metrics support that relationship.

Do not treat this list as a substitute for the original locked data model or acceptance wording.

## 4. Locked decisions — do not change without owner approval

| Decision | Locked wording / rule | Test coverage |
|---|---|---|
| DEC-01 | “Snapshot केवल उपयोगकर्ता के निर्देश पर Delete होंगे” | ASM-27; related pause/stop/history-retention safety checks |
| DEC-02 | “Database Recovery Non-destructive होगी” | ASM-25–26 |
| DEC-03 | “HTTPS Exact-Origin Allowlist” | ASM-40–42; related bridge failure checks |
| DEC-04 | “Force-stop के बाद वास्तविक Status और User Resume” | ASM-19–20 |
| DEC-05 | “Prediction में केवल Automatic Snapshots” | ASM-30–31 and ASM-33 |

These decisions are locked. Any proposed change requires explicit project-owner approval and a documented review; implementation convenience is not approval to change them.

## 5. Test groups and required evidence

The following device requirements and evidence categories are the agreed Test Execution Matrix:

| Test Group | Required evidence | Device required? |
|---|---|---|
| ASM-01–05 | Consent UI, Negative Tests | Some tests |
| ASM-06–12 | Unit Results, Android Metrics Comparison | Yes |
| ASM-13–20 | WorkManager Logs, Scheduling Evidence | Yes |
| ASM-21–27 | Room Tests, Persistence and Fault Results | Some tests |
| ASM-28–34 | Trend/Prediction Assertions, UI Evidence | Some tests |
| ASM-35–39 | Pause/Stop/Delete and Safety Logs | Yes |
| ASM-40–46 | Network Inspection, Bridge Security, Browser Evidence | Yes |

“Some tests” means the device requirement must be decided at individual-test level; it does not mean every test in that group requires a physical device.

## 6. Test platform boundaries

### Web / Vitest may verify
- Pure TypeScript validation and storage contracts.
- Byte-value and timestamp validation.
- Trend/prediction algorithms and insufficient-history behavior.
- Dashboard rendering and source/provenance presentation.
- Browser-limited behavior and claims.
- Pure bridge-contract allowlist logic, if represented as a separately testable contract.
- Mocked failure and state-transition behavior, clearly labelled as mocks.

### Android Native tests must verify
- Real `StatFs` and supported `StorageStatsManager` metrics on devices.
- Android consent lifecycle and persisted monitoring state.
- WorkManager scheduling, duplicate-work behavior, pause/resume, Doze constraints, and force-stop/re-entry behavior.
- Room persistence, migrations, corruption/fault handling, and non-destructive recovery.
- Actual WebView origin validation and JavaScript bridge exposure/security.
- Native service and device integration behavior.

A Vitest mock is not proof of Android API, WorkManager, Room, force-stop, or WebView runtime behavior. Do not mark a device-required criterion PASS using web-only evidence.

## 7. ASM-01–ASM-46 Test Register (working index)

This is a concise index of the test-preparation titles, not the complete original acceptance-criteria wording.

| ID | Working test focus | Primary evidence |
|---|---|---|
| ASM-01 | Monitoring disabled before explicit consent | Consent UI / negative test |
| ASM-02 | Consent records selected device-wide scope | Consent state |
| ASM-03 | Decline prevents collection and scheduling | Negative test |
| ASM-04 | First collection only after consent and setup complete | Device log |
| ASM-05 | Consent state survives restart and remains controllable | Persistence / device |
| ASM-06 | Device-wide total storage via supported Android APIs | Android metrics |
| ASM-07 | Used/free consistency | Unit + device comparison |
| ASM-08 | Byte values are nonnegative safe integers and reconcile | Unit results |
| ASM-09 | Timestamp has timezone semantics | Unit results |
| ASM-10 | Unsupported/restricted metrics fail without guessing | Negative test / API log |
| ASM-11 | Collection failure creates no fabricated/partial snapshot | Fault result |
| ASM-12 | No inspection of other apps' private files/content | Privacy evidence |
| ASM-13 | Unique daily periodic work | WorkManager log |
| ASM-14 | Repeated setup does not duplicate scheduled work | Scheduler evidence |
| ASM-15 | Scheduler respects consent | Device log |
| ASM-16 | Pause prevents future scheduled collection | Device log |
| ASM-17 | Resume restores one daily schedule after user action | Device log |
| ASM-18 | Doze/battery delay is handled without false timing claims | Scheduling evidence |
| ASM-19 | Force-stop is not reported as active monitoring | Device status |
| ASM-20 | After force-stop, resume requires explicit user action | Device evidence |
| ASM-21 | Snapshots persist locally in Room without cloud upload | Room / network evidence |
| ASM-22 | Stable unique identifier and provenance | Database result |
| ASM-23 | Duplicate IDs are safely rejected | Negative test |
| ASM-24 | Deterministic chronological retrieval | Unit / Room result |
| ASM-25 | Corruption/migration failure uses non-destructive recovery | Fault result |
| ASM-26 | Recoverable data is preserved; no silent clear | Recovery evidence |
| ASM-27 | Delete only on explicit user direction and confirmation | Safety log |
| ASM-28 | Dashboard displays status/history accurately | UI evidence |
| ASM-29 | Trend uses valid chronological snapshots and reports insufficient history | Trend assertions |
| ASM-30 | Prediction uses automatic snapshots only | Prediction assertions |
| ASM-31 | Prediction withheld when minimum history is unmet | Negative assertion |
| ASM-32 | Only 7/14/30-day horizons | Unit assertions |
| ASM-33 | Prediction withheld when capacity is unstable | Prediction assertions |
| ASM-34 | Dashboard explains method, limitations, and actual monitoring state | UI evidence |
| ASM-35 | Pause immediately prevents collection and retains history | Safety/device logs |
| ASM-36 | Stop disables monitoring/scheduling without deleting snapshots | Safety/device logs |
| ASM-37 | No scan/file mutation/cleanup/deletion | Safety evidence |
| ASM-38 | Local-only boundary holds in normal and failure paths | Network inspection |
| ASM-39 | User can inspect state and control consent/pause/resume/stop | UI + device |
| ASM-40 | Android WebView dashboard uses approved local read-only bridge | Android integration |
| ASM-41 | Bridge rejects non-HTTPS/non-allowlisted origins | Bridge security |
| ASM-42 | Bridge exposes only allowlisted read-only operations | Bridge security |
| ASM-43 | Normal browser dashboard is limited and does not claim native monitoring | Browser evidence |
| ASM-44 | Bridge/service/payload failures fail closed | Negative / Android tests |
| ASM-45 | Android and website dashboard status/provenance are consistent | Integration evidence |
| ASM-46 | Local data remains local through dashboard/network changes | Network + device evidence |

## 8. Per-test evidence record

Every ASM test must have a traceable record containing:

- Test ID and exact original acceptance-criteria wording.
- Platform: Web/Vitest, Android Native, or both.
- Device requirement: Yes / Some / No, justified per test.
- Preconditions and test data.
- Reproducible test steps.
- Expected result and explicit failure condition.
- Actual result.
- Evidence artifact(s): assertion output, logs, screenshots, network capture, or device comparison as applicable.
- DEC mapping.
- Result: NOT RUN / RED / GREEN / BLOCKED.
- Exact tested commit SHA and CI run URL where applicable.
- Reviewer and review outcome.

Do not convert “test file exists”, “CI green”, “mock passed”, or “build succeeded” into an acceptance PASS without the required per-assertion evidence.

## 9. Test-first workflow and change control

1. **Source audit:** compare each test to the original locked ASM v1.4 wording.
2. **Specification:** prepare Web/Vitest and Android Native tests separately.
3. **Assertion review:** verify expected results, negative cases, evidence, device requirement, and DEC mapping.
4. **RED phase:** run approved tests on an isolated branch and preserve genuine failure evidence.
5. **Implementation:** implement only after the corresponding tests and assertions are reviewed.
6. **GREEN phase:** run targeted tests against the exact commit SHA.
7. **Regression:** run relevant regression, typecheck/build, and platform-specific verification.
8. **Acceptance:** review all required evidence before considering PASS.

No milestone or test group is PASS merely because its plan or test files have been committed.

## 10. Current repository preparation status

At the time this plan was drafted, the ASM test-preparation branch had seven test files for the seven groups, containing `it.todo()` placeholders. These are placeholders, not executable acceptance assertions. The recorded preparation had not run tests, changed implementation, created a PR, or merged into main.

Before further work, re-check the live branch and commit state. Do not assume this historical status remains current.

No Android Kotlin/Gradle project files were found in the previously inspected repository structure. Re-check the repository before planning native implementation. If the native project is still absent, Android-specific tests remain specifications until the Android project exists.

## 11. Explicit non-actions and safety boundaries

This plan commit must not:
- Change the main branch.
- Implement monitoring, scheduler, Room, or WebView bridge behavior.
- Execute tests or claim RED/GREEN evidence.
- Create or merge a pull request.
- Delete or migrate any existing snapshots.
- Weaken consent, local-only, exact-origin, or non-destructive recovery requirements.

All future implementation work must use an isolated branch and preserve the exact locked decisions unless the project owner explicitly approves a documented change.

---

**Document status:** Plan recorded; source-to-assertion audit and implementation remain pending.  
**Acceptance status:** NOT RUN.  
**Production status:** NOT IMPLEMENTED / NOT VERIFIED.

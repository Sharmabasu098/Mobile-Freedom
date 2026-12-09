# M13 — Initial Android Screen UI Acceptance Draft v1.0

**Status:** PROPOSED DRAFT — OWNER REVIEW REQUIRED — NOT LOCKED  
**Repository:** `Sharmabasu098/Mobile-Freedom`  
**Branch:** `asm-test-preparation-v1.4`  
**Related device evidence:** `docs/asm/ANDROID_PHASE1_DEVICE_TEST_EVIDENCE_2026-12-09.md`  
**Scope:** Define acceptance for the currently blank initial app screen. This is a test/acceptance document only; it does not authorize implementation or code changes.

## 1. Observed baseline

Owner-provided first-launch and relaunch screenshots show:
- app bar title “Mobile Freedom”;
- a blank main content area;
- no visible crash dialog or error screen.

The current app is a minimal scaffold. No product feature or storage functionality is implied by the screen.

## 2. Proposed acceptance criteria

| ID | Proposed assertion | Verification method | Proposed expected result |
|---|---|---|---|
| M13-UI-01 | App identity is visible on the initial screen. | Install and launch on a supported physical Android device; inspect screenshot. | App bar displays “Mobile Freedom”. |
| M13-UI-02 | Initial screen does not present an unexplained empty content area. | Inspect the full screen below the app bar on first launch and relaunch. | A deliberate, owner-approved foundation state is visible; no accidental blank screen. Exact content must be approved before implementation. |
| M13-UI-03 | Initial screen renders without a visible crash, error, or stuck loading state. | Cold launch and relaunch; observe screen after rendering settles. | Screen remains responsive and no crash/error UI appears. |
| M13-UI-04 | Layout remains usable on the target phone viewport. | Inspect portrait layout and system bars/navigation insets on physical device. | App content is not obscured or clipped by system UI; text and controls, if any, remain readable/tappable. |
| M13-UI-05 | Initial screen does not request permissions unrelated to the approved Phase 1 scope. | Observe first launch and inspect manifest/runtime permission behavior. | No storage/media permission prompt appears for the scaffold screen. |
| M13-UI-06 | Relaunch returns to a valid initial state. | Leave app and reopen it. | App returns to the approved initial screen without crash or unexplained blank state. |

## 3. Explicit non-goals

This initial-screen UI draft does not define or authorize:
- Storage Analyzer functionality or storage metrics;
- file/media browsing, scanning, or analysis;
- cleanup, deletion, or file mutation;
- Automatic Storage Monitoring, WorkManager, or Room;
- consent persistence or storage permissions;
- WebView integration or website feature parity;
- release signing or Play Store distribution.

Those require separate test-first scope and explicit approval.

## 4. Decisions required before locking

The owner must approve what the initial foundation screen should intentionally contain. This draft deliberately does not invent product copy, navigation, cards, dashboard metrics, or feature controls. After owner approval, the acceptance criteria can be locked and only then used to guide a separate test-first UI implementation slice.

## 5. Current result

- M13-UI-01: observed PASS in supplied screenshots.
- M13-UI-02: NOT PASS / unresolved; blank content area observed.
- M13-UI-03: visual smoke check PASS for supplied launch/relaunch captures only.
- M13-UI-04: not fully assessed.
- M13-UI-05: no permission prompt is visible in supplied launch captures; manifest/permission inventory remains the stronger evidence.
- M13-UI-06: relaunch observed, but returns to blank content; therefore only lifecycle launch behavior is observed, not acceptance of the intended UI.

**Overall UI acceptance: PENDING OWNER REVIEW. No code change or implementation approval is granted by this draft.**

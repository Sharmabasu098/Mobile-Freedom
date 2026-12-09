# M13 / Android Phase 1 — Physical Device Test Evidence

**Date:** 2026-12-09  
**Repository:** `Sharmabasu098/Mobile-Freedom`  
**Branch:** `asm-test-preparation-v1.4`  
**Evidence baseline commit:** `e4262a99525309b4ca3bd8e3ea26177dacb730a9`  
**APK source:** GitHub Actions Run #4 — [Mobile Freedom Android Build](https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/48264768584)  
**Artifact:** `mobile-freedom-debug-apk`  
**Artifact size reported by GitHub:** 874,216 bytes (854 KB in UI)  
**Artifact ID:** `16264687181`  
**Artifact status at verification:** present, not expired  
**Scope:** Record owner-provided physical Android device screenshots and observed results. This report does not claim full M13 completion.

## 1. CI and APK provenance

Run #4 completed with conclusion `success` on exact HEAD `e4262a99525309b4ca3bd8e3ea26177dacb730a9`.

Verified workflow steps:
- Android SDK setup — PASS
- Gradle setup — PASS
- Gradle wrapper verification — PASS
- `:app:testDebugUnitTest` — PASS (`BUILD SUCCESSFUL`)
- `:app:assembleDebug` — PASS (`BUILD SUCCESSFUL`)
- Upload Android debug APK artifact — PASS

The workflow uploaded `android/app/build/outputs/apk/debug/app-debug.apk` as `mobile-freedom-debug-apk`.

## 2. Owner-provided device screenshot evidence

The following screenshots were supplied by the owner in the ChatGPT conversation on 2026-12-09. The observations below are limited to what is visible in those images.

| Evidence ID | Screenshot observation | Result |
|---|---|---|
| DEV-P1-01 | Android package installer / Play Protect screen names the app “Mobile Freedom” and offers “Scan app” / “Don't install app”. | Installation flow reached; this screen alone does not establish scan outcome. |
| DEV-P1-02 | App screen displays the title “Mobile Freedom” in the top app bar; the remaining content area is blank. | App opened; minimal launcher Activity visible. |
| DEV-P1-03 | Android launcher shows a “Mobile Freedom” app icon and label. | Installed app icon/launcher entry visible. |
| DEV-P1-04 | Owner then reopened the app; screenshot again shows the “Mobile Freedom” app bar and blank content area. | Relaunch observed; no crash/error screen visible in supplied screenshot. |

**Screenshot storage limitation:** The screenshots are present as owner-provided conversation attachments, but this commit records their observations and evidence IDs only. The original image binaries have not been added to the repository. Do not describe these Markdown records as repository-hosted screenshot files.

## 3. Individual device-test results

| Test ID | Assertion | Evidence | Result |
|---|---|---|---|
| AND-P1-DEVICE-01 | APK reaches Android installation flow and is installed sufficiently to appear in launcher. | DEV-P1-01, DEV-P1-03, DEV-P1-02 | PASS |
| AND-P1-DEVICE-02 | Installed app launches and displays its app identity/title. | DEV-P1-02 | PASS |
| AND-P1-DEVICE-03 | App can be reopened after leaving the first app session. | DEV-P1-03, DEV-P1-04 | PASS |
| AND-P1-DEVICE-04 | No crash/error screen is visible during the supplied launch/relaunch observations. | DEV-P1-02, DEV-P1-04 | PASS — visual observation only |
| AND-P1-DEVICE-05 | Main screen meets the intended product UI/content acceptance criteria. | DEV-P1-02, DEV-P1-04 show a blank content area | NOT PASS / separate UI acceptance required |

## 4. Observed UI limitation

The app bar title is visible, but the main content area is blank in both launch screenshots. The current scaffold therefore proves basic install/launch behavior, not a completed product screen or usable Mobile Freedom feature.

A separate proposed UI acceptance document has been prepared:
`docs/asm/M13_INITIAL_SCREEN_UI_ACCEPTANCE_DRAFT_v1.0.md`.

That draft is not implementation authorization and is not marked owner-approved. No code change is made by this evidence record.

## 5. Safety and scope

- No storage permission was requested in the shown flow.
- No storage scan, data collection, file access, cleanup, deletion, Room, WorkManager, or WebView bridge was tested or claimed.
- No code changes were made as part of this evidence-recording action.
- No PR or merge was created.
- The isolated branch remains `asm-test-preparation-v1.4`; main remains untouched.

## 6. Conclusion

**Physical device install/launch smoke checks: PASS for the limited assertions above.**  
**Initial-screen UI acceptance: pending.**  
**M13 overall: NOT YET PASS.**

The supplied screenshots establish a visible launcher entry, first launch, and a subsequent relaunch. They do not establish full feature behavior, UI completeness, API 23 compatibility, or all M13 acceptance criteria.

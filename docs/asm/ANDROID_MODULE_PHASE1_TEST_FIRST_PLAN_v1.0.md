# Android Module — Phase 1 Test-First Plan v1.0

**Status:** PHASE 1 SCAFFOLD COMMITTED — ANDROID CI/BUILD VERIFICATION PENDING — NOT PASS
**Repository:** Sharmabasu098/Mobile-Freedom
**Target branch:** `asm-test-preparation-v1.4`
**Fresh RED baseline HEAD:** `2518ab10b7ad0a70f7f37a278e44fc2883a59cfa`  
**Scaffold commit:** `89ee89450851952004770e339aab286c4d326735`
**Scope:** Establish verifiable acceptance checks before introducing the first Android project/module files.

## 1. Safety and authority boundary

- Work must remain on `asm-test-preparation-v1.4`; do not write to `main`.
- The Android toolchain and identity are recorded in `docs/asm/ANDROID_TOOLCHAIN_LOCK_v1.0.md`.
- Owner has authorized the Phase 1 scaffold only, subject to fresh per-test RED evidence and all exclusions below.
- No production implementation, permissions, data collection, background work, Room database, or WebView bridge is included in Phase 1.
- The detailed ASM-01–ASM-46 document remains a reconstructed draft; this plan does not treat it as recovered verbatim source.
- OTD-01–OTD-09 approved contracts remain constraints. OTD-10 repository evidence review is not implementation approval.

## 2. Locked project identity and layout

- Namespace: `in.mobilefreedom.toolkit`
- Application ID: `in.mobilefreedom.toolkit`
- Application module: `app`
- Module directory: `android/app`
- Gradle project root: `android/`
- Toolchain versions: use the exact pins in `docs/asm/ANDROID_TOOLCHAIN_LOCK_v1.0.md`.

Do not change the locked identity or toolchain without a new explicit owner decision.

## 3. Phase 1 objective

Introduce a genuine, buildable Android project/module. The first implementation slice is limited to project scaffolding and a minimal Android test harness. It must not claim that Automatic Storage Monitoring is implemented.

## 4. Test-first acceptance checks

The following checks are required. They must be executed individually against the exact current branch HEAD before implementation.

| Test ID | Required assertion | Expected failure before scaffold (RED) | Evidence required for PASS |
|---|---|---|---|
| AND-P1-01 | Repository contains an Android Gradle project with a valid settings file and at least one included application module. | Project/module paths absent. | Exact paths and parsed module inclusion. |
| AND-P1-02 | Gradle wrapper files are present and wrapper invocation uses the repository-pinned distribution. | Wrapper absent. | Wrapper files plus successful wrapper version output. |
| AND-P1-03 | Android application module has a valid Android plugin configuration, namespace/application identity, and SDK configuration matching the approved toolchain lock. | Module build file absent. | Parsed configuration and successful Gradle configuration. |
| AND-P1-04 | Android manifest exists and is valid; Phase 1 requests no runtime/storage permissions because no collection feature is implemented. | Manifest absent. | Manifest parse and permission inventory. |
| AND-P1-05 | A minimal Android unit-test source set and at least one deterministic test are discoverable by Gradle. | Android test source set absent. | Gradle test discovery and individual assertion result. |
| AND-P1-06 | Android build/test workflow is isolated from and does not replace existing Node.js website CI. | Android workflow absent. | Workflow file plus evidence existing Node CI remains present and unchanged. |
| AND-P1-07 | CI uses the locked JDK/AGP/Gradle/SDK baseline and reports configuration/build/test failures as failures. | Android CI absent. | Successful workflow run tied to exact commit, with build and test task results. |
| AND-P1-08 | No ASM collection, WorkManager scheduling, Room persistence, WebView bridge, or user-data access is introduced in the scaffolding slice. | No Android module currently exists. | Changed-file review and permission/API inventory. |

## 5. Required RED evidence

Before implementation, run the structural checks against the current branch and record:
- exact branch and HEAD;
- each AND-P1 test ID and its individual result;
- command/workflow used;
- expected versus actual failure;
- confirmation that no files were changed during RED.

The previous repository inspection at HEAD `ab8e8032d5e587538e7e97c3fd977e9f3e611918` reported AND-P1-01–07 RED and AND-P1-08 PASS, but this is historical evidence and not a substitute for a newly executed per-test run on the current HEAD.

## 6. Implementation gate

The owner has authorized Phase 1 scaffold. Proceed only after recording fresh RED evidence. Use the locked project identity and layout above. Resolve the still-open CI details (exact GitHub Actions action versions, SDK installation implementation, emulator image/API matrix and KVM strategy) explicitly in the CI implementation; do not claim emulator coverage unless it actually runs.

## 7. Explicit exclusions

Phase 1 does not implement or authorize:
- storage collection through `StatFs` or `StorageStatsManager`;
- consent UI or persistent consent storage;
- Room entities, migrations, or snapshot persistence;
- WorkManager jobs or scheduling policy;
- prediction/trend logic;
- WebView origin allowlist or JavaScript bridge;
- file scanning, file mutation, cleanup, or deletion.

Those require their own test-first slices and must honor the approved OTD contracts and any still-deferred details.

## 8. Completion reporting

Phase 1 may be reported complete only when every AND-P1 assertion has individual evidence on the exact branch HEAD, the Android build and tests pass, existing website CI remains intact, and a changed-file review confirms the exclusions above. A green workflow alone is insufficient.

**Current result:** Phase 1 scaffold committed on the isolated branch. AND-P1-01–06 have structural artifacts in place; AND-P1-07 awaits an actual successful Android CI run; AND-P1-08 requires post-change review and is recorded in the scaffold evidence report. No Android build, unit test, emulator/device test, PR, merge, or milestone PASS is claimed.


## 9. Physical device smoke-test update — 2026-12-09

The Android CI and debug APK artifact were verified on Run #4:
- Run: https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/48264768584
- Exact tested commit: `e4262a99525309b4ca3bd8e3ea26177dacb730a9`
- Workflow conclusion: SUCCESS.
- `:app:testDebugUnitTest`: BUILD SUCCESSFUL.
- `:app:assembleDebug`: BUILD SUCCESSFUL.
- Artifact `mobile-freedom-debug-apk` uploaded and verified present, not expired.

Owner-provided physical Android screenshots were reviewed and their observations recorded in:
`docs/asm/ANDROID_PHASE1_DEVICE_TEST_EVIDENCE_2026-12-09.md`.

Limited device smoke-test results:
- APK installation / launcher entry visible — PASS.
- First launch and app title visible — PASS.
- App relaunch observed — PASS.
- No crash/error screen visible in supplied captures — PASS (visual observation only).
- Initial-screen UI acceptance — pending; the main content area is blank in both launch captures.

A separate proposed UI acceptance draft is recorded in:
`docs/asm/M13_INITIAL_SCREEN_UI_ACCEPTANCE_DRAFT_v1.0.md`.
It is explicitly proposed and requires owner review; it does not authorize code changes.

**Updated conclusion:** CI, unit-test task, debug APK assembly/upload, and limited physical-device install/launch smoke checks have passed. M13 overall remains NOT PASS until the remaining individual acceptance criteria are evidenced, including review/approval and resolution of the initial-screen UI acceptance gap. No feature implementation, code change, PR, or merge is authorized by this evidence update.

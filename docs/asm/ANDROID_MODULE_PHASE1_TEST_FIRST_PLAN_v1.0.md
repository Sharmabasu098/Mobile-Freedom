# Android Module — Phase 1 Test-First Plan v1.0

**Status:** TOOLCHAIN LOCK RECORDED — TEST-FIRST PLAN — NOT IMPLEMENTED / NOT PASS  
**Repository:** Sharmabasu098/Mobile-Freedom  
**Target branch:** `asm-test-preparation-v1.4`  
**Starting HEAD reviewed:** `b0d6ef13529124592ce4ec81414b44a1e09161d9`  
**Scope:** Establish verifiable acceptance checks before introducing the first Android project/module files.

## 1. Safety and authority boundary

- Work must remain on `asm-test-preparation-v1.4`; do not write to `main`.
- The Android toolchain is now recorded in `docs/asm/ANDROID_TOOLCHAIN_LOCK_v1.0.md`.
- The toolchain lock does not authorize a PR, merge, release, scaffold, implementation, or milestone PASS.
- No production implementation, permissions, data collection, background work, Room database, or WebView bridge is included in Phase 1.
- The detailed ASM-01–ASM-46 document remains a reconstructed draft; this plan does not treat it as recovered verbatim source.
- OTD-01–OTD-09 approved contracts remain constraints. OTD-10 repository evidence review is not implementation approval.

## 2. Phase 1 objective

Introduce a genuine, buildable Android project/module only after the owner separately authorizes scaffold work and the agreed structural/build acceptance checks have been prepared. The first implementation slice is limited to project scaffolding and a minimal Android test harness. It must not claim that Automatic Storage Monitoring is implemented.

## 3. Test-first acceptance checks

The following are proposed checks for review. They are not yet executable tests and have not been run.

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

## 4. Required RED evidence

Before implementation, run the agreed structural checks against the current branch and record:
- exact branch and HEAD;
- each AND-P1 test ID and its individual result;
- command/workflow used;
- expected versus actual failure;
- confirmation that no files were changed during RED.

The repository inspection at the previously recorded HEAD established that the Android project/module, Gradle files/wrapper, manifest, Kotlin/Java sources, Android-specific tests, and Android/emulator CI were absent. This is repository-state evidence, not a substitute for a newly executed, per-test RED run.

## 5. Implementation gate after RED

Do not create the Android project scaffold until the owner separately authorizes that work. Before scaffold, review the still-open project/bootstrap choices:
- namespace and applicationId;
- module name and directory layout;
- signing configuration (only if needed for the chosen slice);
- exact GitHub Actions action versions and SDK installation implementation;
- emulator image/API matrix and KVM strategy.

The toolchain values themselves are locked in `docs/asm/ANDROID_TOOLCHAIN_LOCK_v1.0.md` and must not be silently changed. Any proposed toolchain upgrade requires a separate compatibility review and owner approval.

## 6. Explicit exclusions

Phase 1 does not implement or authorize:
- storage collection through `StatFs` or `StorageStatsManager`;
- consent UI or persistent consent storage;
- Room entities, migrations, or snapshot persistence;
- WorkManager jobs or scheduling policy;
- prediction/trend logic;
- WebView origin allowlist or JavaScript bridge;
- file scanning, file mutation, cleanup, or deletion.

Those require their own test-first slices and must honor the approved OTD contracts and any still-deferred details.

## 7. Completion reporting

Phase 1 may be reported complete only when every AND-P1 assertion has individual evidence on the exact branch HEAD, the Android build and tests pass, existing website CI remains intact, and a changed-file review confirms the exclusions above. A green workflow alone is insufficient.

**Current result:** TOOLCHAIN LOCK RECORDED ONLY — no Android module created, no implementation, no PR, no merge, no Android build/device tests, and no milestone PASS. Scaffold requires separate explicit owner authorization.

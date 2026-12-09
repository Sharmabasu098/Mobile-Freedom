# Android Module — Phase 1 Test-First Plan v1.0

**Status:** TEST-FIRST PLAN — PROPOSED ASSERTIONS — NOT EXECUTED / NOT PASS  
**Repository:** Sharmabasu098/Mobile-Freedom  
**Target branch:** `asm-test-preparation-v1.4`  
**Starting HEAD reviewed:** `b0d6ef13529124592ce4ec81414b44a1e09161d9`  
**Scope:** Establish verifiable acceptance checks before introducing the first Android project/module files.

## 1. Safety and authority boundary

- Work must remain on `asm-test-preparation-v1.4`; do not write to `main`.
- This plan does not authorize a PR, merge, release, or milestone PASS.
- No production implementation, permissions, data collection, background work, Room database, or WebView bridge is included in Phase 1.
- The detailed ASM-01–ASM-46 document remains a reconstructed draft; this plan does not treat it as recovered verbatim source.
- OTD-01–OTD-09 approved contracts remain constraints. OTD-10 repository evidence review is not implementation approval.
- Do not invent Android Gradle Plugin/Kotlin/Gradle versions, compile/target/min SDK values, application ID, namespace, signing configuration, or permissions. Record and review those choices before the project bootstrap commit.

## 2. Phase 1 objective

Introduce a genuine, buildable Android project/module only after its structural and build acceptance checks have been written and reviewed. The first implementation slice is limited to project scaffolding and a minimal Android test harness. It must not claim that Automatic Storage Monitoring is implemented.

## 3. Test-first acceptance checks

The following are proposed checks for review. They are not yet executable tests and have not been run.

| Test ID | Required assertion | Expected failure before scaffold (RED) | Evidence required for PASS |
|---|---|---|---|
| AND-P1-01 | Repository contains an Android Gradle project with a valid settings file and at least one included application module. | Project/module paths absent. | Exact paths and parsed module inclusion. |
| AND-P1-02 | Gradle wrapper files are present and wrapper invocation uses the repository-pinned distribution. | Wrapper absent. | Wrapper files plus successful wrapper version output. |
| AND-P1-03 | Android application module has a valid Android plugin configuration, namespace/application identity, and SDK configuration. | Module build file absent. | Parsed configuration and successful Gradle configuration. |
| AND-P1-04 | Android manifest exists and is valid; Phase 1 requests no runtime/storage permissions because no collection feature is implemented. | Manifest absent. | Manifest parse and permission inventory. |
| AND-P1-05 | A minimal Android unit-test source set and at least one deterministic test are discoverable by Gradle. | Android test source set absent. | Gradle test discovery and individual assertion result. |
| AND-P1-06 | Android build/test workflow is isolated from and does not replace existing Node.js website CI. | Android workflow absent. | Workflow file plus evidence existing Node CI remains present and unchanged. |
| AND-P1-07 | CI uses a supported Android SDK/Gradle environment and reports configuration/build/test failures as failures. | Android CI absent. | Successful workflow run tied to exact commit, with build and test task results. |
| AND-P1-08 | No ASM collection, WorkManager scheduling, Room persistence, WebView bridge, or user-data access is introduced in the scaffolding slice. | No Android module currently exists. | Changed-file review and permission/API inventory. |

## 4. Required RED evidence

Before implementation, run the agreed structural checks against the current branch and record:
- exact branch and HEAD;
- each AND-P1 test ID and its individual result;
- command/workflow used;
- expected versus actual failure;
- confirmation that no files were changed during RED.

The recent repository inspection already establishes that the Android project/module, Gradle files/wrapper, manifest, Kotlin/Java sources, Android-specific tests, and Android/emulator CI were absent at HEAD `b0d6ef13529124592ce4ec81414b44a1e09161d9`. This is repository-state evidence, not a substitute for a newly executed, per-test RED run.

## 5. Implementation gate after RED

Do not create the Android project scaffold until the owner has reviewed the concrete bootstrap choices:
- Android Gradle Plugin, Gradle wrapper, Kotlin and JDK compatibility versions;
- compile SDK, target SDK and minimum SDK;
- namespace and application ID;
- module name and directory layout;
- CI runner/SDK setup and whether emulator tests are required in this first slice.

Only values supported by current repository compatibility, official toolchain requirements, and the project’s locked architecture may be proposed. Any required external/version research must be recorded with its source and review date.

## 6. Toolchain candidate — owner-selected for further verification only

**Owner direction:** Keep the following candidate as the primary option for compatibility verification. This is not a final version lock and does not authorize Android scaffold implementation.

- Android Gradle Plugin: `9.5.0`.
- Gradle Wrapper: `9.6.0` (AGP 9.5 minimum/default).
- JDK: `17` (AGP 9.5 minimum/default).
- Kotlin: use AGP 9.5 built-in Kotlin support; do not add a separate `org.jetbrains.kotlin.android` plugin without a documented need. AGP 9.5's built-in Kotlin runtime dependency defaults to KGP `2.2.10`.
- Compile SDK: `36` is the proposed stable baseline for initial compatibility review. AGP 9.5 supports up to API 37, but Android 17 is currently Beta; API 37 is not selected as the initial baseline.
- Target SDK and minimum SDK: still OPEN; require a separate compatibility and product-support review.
- Namespace, application ID, module layout, Android Studio/CI image and emulator strategy: still OPEN.

**Official-source review (2026-12-09):**
- AGP 9.5.0 compatibility: Gradle 9.6.0, JDK 17, SDK Build Tools 36.0.0; maximum supported API 37. https://developer.android.com/build/releases/agp-9-5-0-release-notes
- Android Gradle Plugin compatibility table: AGP 9.5 requires Gradle 9.6.0. https://developer.android.com/build/releases/about-agp
- Built-in Kotlin: AGP 9.0+ enables built-in Kotlin; AGP 9.0–9.5 uses KGP 2.2.10 as its default/minimum runtime dependency. https://developer.android.com/build/migrate-to-built-in-kotlin
- Android platform status: Android 16 is Stable; Android 17 is Beta. https://developer.android.com/latest-updates

**Verification still required before version lock:** confirm the chosen Android Studio stable release supports AGP 9.5; validate plugin and dependency compatibility; validate SDK installation and CI runner availability; run a disposable compatibility build/test once a separately approved scaffold exists. Do not use a Beta platform SDK as the production target by default.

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

**Current result:** PLAN RECORDED ONLY — no executable tests run, no Android module created, no implementation, no PR, no merge, and no milestone PASS.

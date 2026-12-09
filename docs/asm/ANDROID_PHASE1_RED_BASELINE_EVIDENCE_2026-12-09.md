# Android Phase 1 — Fresh Structural Baseline Evidence

**Repository:** Sharmabasu098/Mobile-Freedom
**Branch:** `asm-test-preparation-v1.4`
**Exact inspected HEAD:** `2518ab10b7ad0a70f7f37a278e44fc2883a59cfa`
**Recursive tree:** `f0fb5f4a5bbefc34e8d4ab37eb74b0c7d270d8e3`
**Tree result:** 142 entries; `truncated=false`
**Inspection date:** 2026-12-09
**Method:** GitHub branch HEAD and recursive Git tree inspection; exact existing Node workflow and package manifest fetched from this branch. No repository writes occurred during inspection.

## Individual acceptance results

| Test ID | Result | Observed evidence | Expected baseline |
|---|---|---|---|
| AND-P1-01 | RED | Recursive tree contains no `settings.gradle`/`.kts`, Android root build file, or included Android app module. No `android/` project directory exists. | RED: Android Gradle project/module absent. |
| AND-P1-02 | RED | Recursive tree contains no `gradlew`, `gradlew.bat`, or Gradle wrapper directory/properties/JAR. | RED: Gradle wrapper absent. |
| AND-P1-03 | RED | No Android application module build file exists; therefore no Android plugin configuration, namespace, applicationId, compileSdk/targetSdk/minSdk configuration is present. | RED: Android module configuration absent. |
| AND-P1-04 | RED | No Android `AndroidManifest.xml` exists in the repository tree. Manifest validity and permission inventory cannot yet be exercised. | RED: Android manifest absent. |
| AND-P1-05 | RED | Existing repository has TypeScript/Vitest tests (including `src/**` and `tests/asm/**`), but no Android `src/test` or `src/androidTest` source set and no Android Gradle test task. | RED: Android unit-test source set absent. Existing web tests are not Android tests. |
| AND-P1-06 | RED | Existing `.github/workflows/build.yml` is the Node 22/Vite website CI. No separate Android build/test workflow exists in the recursive tree. Existing workflow is present and must remain unchanged. | RED: isolated Android workflow absent. |
| AND-P1-07 | RED | No Android workflow exists, so there is no CI evidence for locked JDK 17, AGP 9.5.3, Gradle 9.6.0, SDK Platform 36/Build Tools 36.0.0, Android build or Android unit-test execution. | RED: Android CI baseline absent. |
| AND-P1-08 | PASS (baseline safety) | No Android project/module/source exists. Tree contains no Android implementation paths for `StatFs`, `StorageStatsManager`, WorkManager scheduling, Room persistence, WebView bridge or Android runtime/storage permissions. | PASS: prohibited ASM feature implementation is absent at baseline. Recheck changed files after scaffold. |

## Existing website CI preservation evidence

Fetched `.github/workflows/build.yml` at this HEAD:
- Node.js 22 setup.
- `npm install`, `npm test`, `npm run build`.
- `test -s dist/index.html`.
- Existing workflow remains present; this baseline inspection made no edits.

Fetched `package.json`: existing test command is `vitest run`; this is the website TypeScript/Vitest test suite and does not satisfy AND-P1-05.

## RED-run integrity

- Inspected exact branch: `asm-test-preparation-v1.4`.
- Inspected exact HEAD: `2518ab10b7ad0a70f7f37a278e44fc2883a59cfa`.
- Individual outcomes: AND-P1-01 RED; AND-P1-02 RED; AND-P1-03 RED; AND-P1-04 RED; AND-P1-05 RED; AND-P1-06 RED; AND-P1-07 RED; AND-P1-08 PASS (expected safety baseline).
- No repository files were changed during the inspection itself.
- This document records repository-tree structural RED evidence. It does not claim a Gradle invocation, Android build, emulator test, or executable Android test was run; those cannot run before the Android project scaffold exists.

## Gate decision

Fresh structural baseline evidence is recorded. Phase 1 scaffold may now proceed using the locked identity:
- Namespace: `in.mobilefreedom.toolkit`
- Application ID: `in.mobilefreedom.toolkit`
- Module: `app`
- Module path: `android/app`
- Gradle project root: `android/`

Scaffold must remain limited to build configuration, wrapper, permission-free manifest, minimal deterministic Android unit-test harness and a separate Android CI workflow. No ASM collection, permissions, WorkManager jobs, Room persistence, WebView bridge, file scanning/mutation, PR, merge or release is authorized.

**Baseline conclusion:** AND-P1-01–07 RED; AND-P1-08 PASS (safety baseline). No Android scaffold or Android build/test has yet been performed.

# Android Phase 1 — Scaffold Commit Review

**Repository:** Sharmabasu098/Mobile-Freedom
**Branch:** `asm-test-preparation-v1.4`
**Fresh RED baseline HEAD:** `2518ab10b7ad0a70f7f37a278e44fc2883a59cfa`
**RED evidence commit:** `45019024813b556a9356bd66c1dcfd08d7e2e044`
**Scaffold commit:** `89ee89450851952004770e339aab286c4d326735`
**Current branch HEAD at review:** `89ee89450851952004770e339aab286c4d326735`
**main HEAD at review:** `26852361130d781b6fbfbc890e820e162e898c5b`
**Commit diff:** scaffold commit adds only `.github/workflows/android-build.yml` and files under `android/`. Existing website workflows and website source were not changed.

## Scaffold contents

- Android Gradle project root: `android/`
- Application module: `android/app`
- Namespace and applicationId: `in.mobilefreedom.toolkit`
- AGP: 9.5.3
- Gradle Wrapper: 9.6.0, wrapper scripts and wrapper JAR
- JDK baseline: 17 (CI configuration)
- compileSdk/targetSdk: 36; minSdk: 23
- Permission-free manifest and minimal launcher Activity
- Two deterministic local JUnit identity assertions
- Separate `.github/workflows/android-build.yml` workflow

## Post-scaffold acceptance status

| Test ID | Current status | Evidence / remaining gate |
|---|---|---|
| AND-P1-01 | STRUCTURAL PASS — build pending | `android/settings.gradle.kts` includes `:app`; project and module build files are present. Gradle configuration/build must still execute. |
| AND-P1-02 | FILES PRESENT — invocation pending | Wrapper scripts, wrapper JAR and pinned `gradle-9.6.0-bin.zip` URL are present. `./gradlew --version` must run successfully in CI. |
| AND-P1-03 | CONFIG PRESENT — Gradle validation pending | App plugin, namespace, applicationId and SDK values match the lock. Successful Gradle configuration/build is not yet evidenced. |
| AND-P1-04 | STRUCTURAL PASS — parser validation pending | Manifest exists and declares no permissions. Android manifest merge/build validation remains pending. |
| AND-P1-05 | TEST SOURCE PRESENT — execution pending | `ProjectIdentityTest` contains two deterministic JUnit assertions. Gradle test discovery and individual test results are pending. |
| AND-P1-06 | STRUCTURAL PASS | Separate Android workflow added; existing Node/Vite workflow was not changed in the scaffold commit. |
| AND-P1-07 | PENDING | Workflow defines JDK 17, Android SDK Platform 36/Build Tools 36.0.0, Gradle wrapper invocation, unit tests and debug APK assembly. No workflow run result was returned at review time. |
| AND-P1-08 | PASS — changed-file review | Scaffold diff contains no StatFs/StorageStatsManager, WorkManager scheduling, Room persistence, WebView bridge, runtime/storage permissions, file scanning or file mutation. Recheck on future implementation changes. |

## CI configuration review

- `android-actions/setup-android@v3` declares a `packages` input; the workflow uses it for Platform 36 and Build Tools 36.0.0.
- `gradle/actions/setup-gradle@v4` uses the project wrapper.
- The workflow has separate build/test steps and does not replace the website Node/Vite workflow.
- No run for the scaffold commit was returned by the commit workflow-run lookup at the time of review.

## Scope and safety

No ASM storage collection, permissions, consent persistence, WorkManager jobs, Room database, WebView bridge, file scanning/mutation/deletion, signing or release setup was introduced. No PR was opened and no merge was performed. The main branch remains at the recorded HEAD above.

**Conclusion:** Scaffold artifacts are committed. This is not Phase 1 PASS. AND-P1-07 and actual Gradle configuration, Android unit-test execution and APK assembly remain unverified until a successful workflow run tied to the exact commit is inspected.

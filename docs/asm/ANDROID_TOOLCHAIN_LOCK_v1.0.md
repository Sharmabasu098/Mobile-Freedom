# Mobile Freedom — Android Toolchain Lock v1.0

**Status:** OWNER-APPROVED TOOLCHAIN + ANDROID IDENTITY LOCK — PHASE 1 SCAFFOLD AUTHORIZED, NOT IMPLEMENTED
**Repository:** Sharmabasu098/Mobile-Freedom
**Branch:** `asm-test-preparation-v1.4`
**Parent HEAD reviewed:** `12f00c3393cf2beb559f47dfa6ef961ae7cb793d`
**Approval:** Explicit owner approval received in conversation on 2026-12-09.
**Scope:** Lock the Android build toolchain and project identity baseline. Phase 1 scaffold is authorized only within the exclusions and test-first gate in the Phase 1 plan.

## 1. Locked toolchain

| Component | Locked value | Basis |
|---|---|---|
| Android Studio | Rabbit 2, 2026.2.2 Patch 3 (Stable) | Official Stable release; supports AGP 9.5 |
| Android Gradle Plugin | 9.5.3 | Latest Rabbit 2 Patch 3 pairing; stays within published Studio compatibility |
| Gradle Wrapper | 9.6.0 | AGP 9.5 minimum/default |
| JDK | 17 | AGP 9.5 minimum/default |
| SDK Build Tools | 36.0.0 | AGP 9.5 default |
| Kotlin | AGP built-in Kotlin; KGP 2.2.10 runtime | AGP 9.5 built-in Kotlin default/minimum |
| compileSdk | 36 | Stable Android 16 baseline |
| targetSdk | 36 | Google Play new app/update target requirement from 2026-08-31 |
| minSdk | 23 (Android 6.0) | Owner-selected support floor |
| Room | 2.8.5 | Room 2.8 line requires API 23 |
| WorkManager | 2.11.2 | Last compatible 2.11 patch line; 2.12.0 raises minSdk to API 24 |

Versions above are exact pins, not floating ranges. Any future upgrade requires compatibility review and an explicit recorded decision. Do not silently raise minSdk.

## 2. Locked Android identity

| Setting | Locked value |
|---|---|
| Namespace | `in.mobilefreedom.toolkit` |
| Application ID | `in.mobilefreedom.toolkit` |
| Application module | `app` |
| Module directory | `android/app` |
| Gradle project root | `android/` |

The namespace and applicationId are intentionally identical for the initial application module. Treat the applicationId as the app's long-lived published identity; changing it after distribution creates a different Android application identity. Do not alter either value without a new explicit owner decision.

## 3. Compatibility rationale

- Android Studio Rabbit 2 (2026.2.2) Stable supports AGP versions through 9.5. Its Patch 3 release is paired with AGP 9.5.3. AGP 9.6.0 is not selected because the current Stable compatibility table does not list it.
- AGP 9.5 requires Gradle 9.6.0, JDK 17 and uses SDK Build Tools 36.0.0.
- AGP 9.5 built-in Kotlin uses KGP 2.2.10 by default/minimum. Do not apply the separate `org.jetbrains.kotlin.android` plugin unless a documented future requirement and compatibility review justify it.
- Room 2.8.0 raised its Android minSdk to API 23; Room 2.8.5 is the selected stable patch.
- WorkManager 2.12.0 raises minSdk from API 23 to API 24. To preserve Android 6.0 support, use WorkManager 2.11.2; do not upgrade to 2.12.x without a new decision about the support floor.
- Google Play requires new apps and app updates to target API 36 or higher from 2026-08-31. targetSdk 36 does not prevent installation on API 23; minSdk controls the lower install boundary.

## 4. CI baseline

- Keep the existing Node/Vite workflow unchanged.
- Android CI must be a separate workflow.
- Proposed hosted runner: `ubuntu-latest`.
- Configure JDK 17 and install Android SDK Platform 36, Build Tools 36.0.0 and required command-line/platform tools explicitly.
- CI runner availability is supported by GitHub-hosted runner documentation, but this repository has not yet executed an Android workflow. The exact action versions, emulator/KVM strategy and test matrix remain to be established in the CI implementation/test-first slice.
- A successful CI run tied to the exact commit, including Android configuration/build and unit-test results, is required before claiming build verification.

## 5. API 23 support acceptance

Before any Android release or ASM implementation PASS:
- Build and install on API 23 (Android 6.0) emulator or physical device.
- Exercise launch, lifecycle, database behavior when Room is introduced, and background scheduling behavior when WorkManager is introduced.
- Verify API-gated features and graceful fallback when unavailable.
- Include at least one newer supported API in regression coverage.
- Do not claim API 23 support from Gradle configuration alone.

## 6. Explicitly open decisions

- Signing configuration and release/distribution setup.
- Exact GitHub Actions action versions and SDK installation implementation.
- Emulator image/API matrix, KVM strategy and whether emulator tests run on every PR.
- Additional libraries (Compose, KSP, navigation, dependency injection, etc.); none are authorized by this lock.
- Device-specific OEM background restrictions and user-facing guidance.

Each requires its own review. Do not infer or invent values.

## 7. Safety and authority boundary

Phase 1 scaffold authorization is limited to the project structure, pinned build configuration, manifest with no runtime/storage permissions, and a minimal deterministic Android unit-test harness plus a separate Android CI workflow required by AND-P1-01–07. Work only on `asm-test-preparation-v1.4`.

This authorization does NOT authorize:
- storage collection through `StatFs` or `StorageStatsManager`;
- runtime/storage permissions or user-data access;
- consent UI or persistent consent storage;
- WorkManager scheduling implementation;
- Room database/entities/migrations/persistence;
- WebView bridge or origin allowlist implementation;
- file scanning, mutation, cleanup or deletion;
- changes to existing Node/Vite or deployment workflows;
- PR creation, merge, release or milestone PASS.

Fresh individual AND-P1-01–08 RED evidence on the exact current branch HEAD must be recorded before scaffold changes. The main branch must remain untouched.

## 8. Official references reviewed 2026-12-09

- Android Studio releases and AGP compatibility: https://developer.android.com/studio/releases/index
- Android Studio Rabbit 2 closed issues / Patch 3 pairing with AGP 9.5.3: https://developer.android.com/studio/releases/fixed-bugs/studio/2026.2.2.html
- AGP compatibility table: https://developer.android.com/build/releases/about-agp
- AGP 9.5.0 compatibility (Gradle 9.6.0, JDK 17, Build Tools 36.0.0): https://developer.android.com/build/releases/agp-9-5-0-release-notes
- Built-in Kotlin and KGP behavior: https://developer.android.com/build/migrate-to-built-in-kotlin
- Room release notes (Room 2.8 minSdk API 23; 2.8.5): https://developer.android.com/jetpack/androidx/releases/room
- WorkManager release notes (2.12.0 minSdk API 24; 2.11.2 patch): https://developer.android.com/jetpack/androidx/releases/work/
- Google Play target API requirements: https://support.google.com/googleplay/android-developer/answer/11926878

**Final status:** TOOLCHAIN AND ANDROID IDENTITY LOCKED; PHASE 1 SCAFFOLD COMMITTED ON `asm-test-preparation-v1.4`. Android CI/build/unit-test verification remains pending. No emulator/device tests, PR, merge, release or milestone PASS is claimed.

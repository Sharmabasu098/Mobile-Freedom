# M14.5 — Run #32 Failure Reconciliation

Status: EVIDENCE RECONCILIATION ONLY — no implementation or test changes.
Branch: `m14.5-exact-duplicate-test-first`
Workflow run: #32 (`52859753861`)
Job: `163637959752`
Run commit: `2d58f984207165eb2e2462c9fa542b4dae46bb5b`

## Confirmed evidence

1. **Pre-install readiness:** ADB reported `emulator-5554 device`; `adb get-state` returned `device`; `sys.boot_completed` returned `1`; `service check package` returned `Service package: found`; package listing succeeded.
2. **Fixture installation:** `adb install -r permissionfixture/build/outputs/apk/debug/permissionfixture-debug.apk` returned exit code `0`. Output was `Performing Streamed Install` followed by `Success`.
3. **Package registration/path:** Package listing returned `package:in.mobilefreedom.permissionfixture`. `pm path` returned a `package:/data/app/.../base.apk` path. Package Manager listed provider authority `in.mobilefreedom.permissionfixture.media`.
4. **JUnit result:** Run #32 Android JUnit artifact was downloaded and inspected: 16 test methods total — 9 existing Android adapter/detector tests passed; 7 methods in `M14MediaStorePermissionLifecycleInstrumentedTest` failed during `fixtureResolver()` setup/provider visibility assertion.
5. **Instrumentation boundary:** The seven MP-class methods did not reach their permission-lifecycle assertions. Their failures are not valid permission RED/GREEN evidence.
6. **Emulator/graphics log:** During `:app:connectedDebugAndroidTest`, the emulator logged `Failed to find ColorBuffer: 118` and `Failed to bind to texture: invalid color buffer.` Gradle then reported failing tests. The emulator action terminated the emulator; the later always-run diagnostics therefore had no connected device.

## Classification

| Area | Reconciled status |
|---|---|
| Fixture APK installation | **SUCCESS** — independently evidenced by exit 0 and Success output |
| Fixture package registration and `pm path` | **SUCCESS** |
| Existing Android adapter/detector tests in Run #32 | **9 PASS** |
| MP-01–MP-06 permission assertions | **NOT EXECUTED / NO VALID RESULT** |
| Provider visibility from instrumentation process | **UNRESOLVED** — setup assertion failed |
| ColorBuffer graphics issue | **SEPARATE emulator/graphics error observed**; sole causation of test failures not established |
| Post-failure emulator diagnostics | **INCOMPLETE** — action had already terminated emulator |

## Unresolved causes — do not infer

- Why the instrumentation package's `PackageManager.resolveContentProvider()` returned null / why `fixtureResolver()` could not see the registered provider, despite fixture installation and provider authority appearing in Package Manager output.
- Whether the ColorBuffer errors caused, contributed to, or were incidental to the JUnit failures.
- No conclusion is made about MP permission behavior, selected-photo access, revocation, or re-grant.

## Scope guard

- Do not proceed to provider-resolution debugging or MP-01–MP-06 without the project owner's explicit next-step approval.
- No production code, manifest permission, fixture implementation, or existing PASS test changes are included here.
- Do not rerun preserved PASS tests.
- No PR merge is authorized.
- M14.5 and M14 remain IN PROGRESS.

## Evidence references

- Fixture installation details: `docs/android/M14_5_FIXTURE_INSTALLATION_SUCCESS_EVIDENCE.md`
- Run #32: GitHub Actions run `52859753861`
- Run #32 job: `163637959752`
- Android report artifact: `18288095884`
- Installation evidence commit: `b8ba9cbfc2798524d1f212f63d4a02c392215ed7`
- JUnit clarification commit: `0d04a7256fba6d2cb92c13363bb24ff7f27740ed`

# M14.5 — Real MediaStore Permission Lifecycle Test Plan

Status: TEST PLAN ONLY — no production permission or runtime behavior changes in this commit.

Branch: m14.5-exact-duplicate-test-first

## Current verified setup

- Android app targetSdk is 36.
- Current emulator workflow uses Android API 34.
- Main app manifest currently declares no READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, or READ_MEDIA_VISUAL_USER_SELECTED permissions.
- Existing 9/9 Android instrumentation tests use the controlled M14 test provider. They do not verify MediaStore runtime permission policy.
- M14AndroidContentResolverReader opens content URIs through ContentResolver and preserves SecurityException / FileNotFoundException.

## Acceptance test cases and execution readiness

### MP-01 — No media permission
On API 34, with READ_MEDIA_IMAGES and READ_MEDIA_VIDEO denied, verify that the app cannot enumerate/read a non-owned seeded MediaStore image/video URI. A denied read must produce a PERMISSION_DENIED outcome and no SHA-256 digest.

### MP-02 — Full image permission grant
Grant READ_MEDIA_IMAGES to the target app using the Android runtime permission mechanism. Verify a seeded non-owned image URI can be opened and hashed through M14AndroidContentResolverReader + M14ExactDuplicateDetector.

### MP-03 — Permission revocation
After MP-02, revoke READ_MEDIA_IMAGES using the supported Android test permission mechanism. Re-open the same non-owned URI and verify access is denied, the item outcome is PERMISSION_DENIED, and no digest is returned.

### MP-04 — Android 14 selected/partial image access (BLOCKED / NOT EXECUTABLE)
Do not treat UiAutomation.grantRuntimePermission(READ_MEDIA_VISUAL_USER_SELECTED) as a user selection: it does not establish the system-managed selected-URI allowlist. A real Android 14 system permission/photo-selection dialog harness is required. Until implemented and reviewed, MP-04 is explicitly ignored/skipped and cannot be counted as PASS. Capture selected URI state and actual read outcome for both selected and unselected test-owned images.

### MP-05 — Video permission separation
Grant image access only. Verify a non-owned video URI is not treated as readable merely because image permission exists. Then grant READ_MEDIA_VIDEO and verify access according to the platform result.

### MP-06 — Re-grant after revocation
Re-grant image permission after MP-03 and verify the same eligible URI becomes readable again. Confirm the detector does not reuse a prior failure or partial digest.

## Test fixture and safety requirements

- Use only app-owned, uniquely identified test media fixtures created by the instrumentation setup, or a dedicated fixture provider whose ownership and permission behavior is independently demonstrated. A same-app-owned MediaStore row is not sufficient to prove read-permission enforcement because owners retain access to their own media.
- Any test-created MediaStore rows must be tracked by exact URI and cleaned up only by the test fixture after verification; never touch unrelated user media.
- Prefer an isolated emulator with no personal media.
- Capture API level, target SDK, permission state before/after each test, exact URI category (image/video, not personal path/name), exception class, and detector outcome.
- Do not log file contents, names, or personal media metadata.
- Keep M14.1–M14.4 and the existing 24 unit/contract baseline untouched.
- Keep existing 9 Android tests unchanged unless an observed shared fixture conflict requires a narrowly scoped test-only fix.
- No merge. M14.5 and M14 remain IN PROGRESS until the full acceptance review.

## Test-only debug permission declarations

The proposed `android/app/src/debug/AndroidManifest.xml` contains READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, and READ_MEDIA_VISUAL_USER_SELECTED plus fixture package/provider queries. These declarations are debug-build-only; the main/release manifest is unchanged. They permit exercising permission declarations in the isolated debug acceptance harness and do not establish production permission policy.

## Important platform limitation

The API 34 emulator can verify Android 14 runtime permissions and selected-photo access. It cannot establish behavior for every Android version or OEM. Record the tested API/target SDK combination in the evidence report.

## Gate before implementation

Do not add manifest permissions or runtime permission UI in production code until the test fixture proves that it can exercise permission checks against non-owned MediaStore rows. First make the new tests compile and demonstrate the expected RED state on the isolated branch; then add only the minimum permission declarations / test harness needed to turn the intended cases GREEN.

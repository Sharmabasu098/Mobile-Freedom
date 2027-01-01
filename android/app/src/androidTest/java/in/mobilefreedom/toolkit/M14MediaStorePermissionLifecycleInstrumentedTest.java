package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.Manifest;
import android.content.ContentResolver;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.pm.ProviderInfo;
import android.content.pm.ApplicationInfo;
import android.os.Bundle;
import android.os.Build;
import android.net.Uri;
import android.util.Log;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.After;
import org.junit.Before;
import org.junit.Ignore;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.util.Collections;

/**
 * M14.5 real MediaStore permission lifecycle tests.
 *
 * Fixtures are inserted by the separate-UID permissionfixture app. Every
 * acceptance assertion goes through the production M14 ContentResolver reader
 * and exact-duplicate detector, not a test-only direct stream probe.
 */
@RunWith(AndroidJUnit4.class)
public final class M14MediaStorePermissionLifecycleInstrumentedTest {
    private static final String FIXTURE_AUTHORITY = "in.mobilefreedom.permissionfixture.media";
    private static final String IMAGE_PERMISSION = Manifest.permission.READ_MEDIA_IMAGES;
    private static final String VIDEO_PERMISSION = Manifest.permission.READ_MEDIA_VIDEO;
    private static final String SELECTED_PERMISSION = "android.permission.READ_MEDIA_VISUAL_USER_SELECTED";
    private static final long FIXTURE_BYTES = 8L * 4096L;

    private Context targetContext;
    private ContentResolver targetResolver;
    private M14ExactDuplicateDetector detector;
    private String imageUri;
    private String secondImageUri;
    private String videoUri;

    @Before public void createNonOwnedMediaStoreFixtures() {
        targetContext = InstrumentationRegistry.getInstrumentation().getTargetContext();
        targetResolver = targetContext.getContentResolver();
        detector = new M14ExactDuplicateDetector(
                new M14AndroidContentResolverReader(targetResolver));
        imageUri = createFixture("createImage", "mp01_image");
        secondImageUri = createFixture("createImage", "mp04_unselected_image");
        videoUri = createFixture("createVideo", "mp05_video");
        revokeIfDeclared(IMAGE_PERMISSION);
        revokeIfDeclared(VIDEO_PERMISSION);
        revokeIfDeclared(SELECTED_PERMISSION);
    }

    @After public void cleanupOnlyFixtureOwnedRowsAndResetPermissions() {
        revokeIfDeclared(IMAGE_PERMISSION);
        revokeIfDeclared(VIDEO_PERMISSION);
        revokeIfDeclared(SELECTED_PERMISSION);
        Bundle result = fixtureResolver().call(Uri.parse("content://" + FIXTURE_AUTHORITY),
                        "cleanupOwned", null, null);
        assertNotNull("fixture cleanup response", result);
        assertNull("fixture cleanup error", result.getString("error"));
    }

    private ContentResolver fixtureResolver() {
        Context instrumentationContext = InstrumentationRegistry.getInstrumentation().getContext();
        ProviderInfo provider = instrumentationContext.getPackageManager()
                .resolveContentProvider(FIXTURE_AUTHORITY, 0);
        assertNotNull("fixture provider must be visible to instrumentation APK; authority="
                + FIXTURE_AUTHORITY + ", testPackage=" + instrumentationContext.getPackageName()
                + ", targetPackage=" + targetContext.getPackageName(), provider);
        assertEquals("fixture provider must belong to separate-UID fixture app",
                "in.mobilefreedom.permissionfixture", provider.packageName);
        return instrumentationContext.getContentResolver();
    }

    private String createFixture(String method, String token) {
        Bundle extras = new Bundle();
        extras.putString("token", token);
        Bundle result = fixtureResolver().call(Uri.parse("content://" + FIXTURE_AUTHORITY),
                        method, null, extras);
        assertNotNull("fixture provider response for " + method, result);
        assertNull("fixture creation error: " + result.getString("error"), result.getString("error"));
        String uri = result.getString("uri");
        assertNotNull("fixture URI", uri);
        return uri;
    }

    private void grant(String permission) {
        InstrumentationRegistry.getInstrumentation().getUiAutomation()
                .grantRuntimePermission(targetContext.getPackageName(), permission);
        assertEquals("permission grant must be visible to target app: " + permission,
                PackageManager.PERMISSION_GRANTED, targetContext.checkSelfPermission(permission));
    }

    private void revoke(String permission) {
        InstrumentationRegistry.getInstrumentation().getUiAutomation()
                .revokeRuntimePermission(targetContext.getPackageName(), permission);
        assertEquals("permission revoke must be visible to target app: " + permission,
                PackageManager.PERMISSION_DENIED, targetContext.checkSelfPermission(permission));
    }

    private void revokeIfDeclared(String permission) {
        try {
            InstrumentationRegistry.getInstrumentation().getUiAutomation()
                    .revokeRuntimePermission(targetContext.getPackageName(), permission);
        } catch (SecurityException | IllegalArgumentException ignored) {
            // A missing manifest declaration is an expected RED condition before implementation.
        }
    }

    private M14ItemScanOutcome scan(String contentUri, String displayName, String mimeType) {
        M14MediaItem item = M14MediaItem.fromMediaStoreValues(
                contentUri, displayName, mimeType, FIXTURE_BYTES, 1L);
        M14DuplicateScanResult result = detector.scan(
                Collections.singletonList(item), null, null);
        assertNotNull("detector result", result);
        assertFalse("permission lifecycle scan must not be cancelled", result.isCancelled());
        assertEquals("one fixture must produce exactly one item outcome", 1,
                result.getItemOutcomes().size());
        return result.getItemOutcomes().get(0);
    }

    private M14ItemScanOutcome assertReadable(String contentUri, String displayName, String mimeType) {
        M14ItemScanOutcome outcome = scan(contentUri, displayName, mimeType);
        assertEquals("detector must read and hash eligible non-owned media",
                M14ItemScanOutcome.Status.SUCCESS, outcome.getStatus());
        assertNotNull("successful detector outcome must include SHA-256", outcome.getSha256());
        assertTrue("successful detector outcome must expose canonical SHA-256",
                outcome.getSha256().matches("[0-9a-f]{64}"));
        assertNull("successful detector outcome must not include an error", outcome.getError());
        return outcome;
    }

    private M14ItemScanOutcome assertPermissionDenied(
            String contentUri, String displayName, String mimeType) {
        M14ItemScanOutcome outcome = scan(contentUri, displayName, mimeType);
        assertEquals("detector must preserve an explicit permission denial",
                M14ItemScanOutcome.Status.PERMISSION_DENIED, outcome.getStatus());
        assertNull("permission-denied outcome must never expose a partial digest", outcome.getSha256());
        assertNotNull("permission-denied outcome should retain its cause", outcome.getError());
        assertTrue("permission-denied cause must be SecurityException",
                outcome.getError() instanceof SecurityException);
        return outcome;
    }

    private M14ItemScanOutcome assertNotReadable(
            String contentUri, String displayName, String mimeType) {
        M14ItemScanOutcome outcome = scan(contentUri, displayName, mimeType);
        assertTrue("item without matching grant must not be hashed; observed=" + outcome.getStatus(),
                outcome.getStatus() == M14ItemScanOutcome.Status.PERMISSION_DENIED
                        || outcome.getStatus() == M14ItemScanOutcome.Status.ITEM_UNAVAILABLE);
        assertNull("unreadable outcome must not expose a partial digest", outcome.getSha256());
        assertFalse("unreadable item must not appear in a duplicate group",
                outcome.getStatus() == M14ItemScanOutcome.Status.SUCCESS);
        return outcome;
    }

    @Test public void diagnostic_captureInstrumentationIdentityAndFixtureResolution() {
        Context instrumentationContext = InstrumentationRegistry.getInstrumentation().getContext();
        PackageManager pm = instrumentationContext.getPackageManager();
        ApplicationInfo testApp = instrumentationContext.getApplicationInfo();
        ApplicationInfo targetApp = targetContext.getApplicationInfo();
        ProviderInfo resolved = pm.resolveContentProvider(FIXTURE_AUTHORITY, 0);
        Log.i("M14_PROVIDER_DIAG", "instrumentationPackage=" + instrumentationContext.getPackageName()
                + ", instrumentationUid=" + testApp.uid
                + ", instrumentationSourceDir=" + testApp.sourceDir
                + ", targetPackage=" + targetContext.getPackageName()
                + ", targetUid=" + targetApp.uid
                + ", targetSourceDir=" + targetApp.sourceDir
                + ", fixtureResolve=" + (resolved == null ? "null" : resolved.packageName + "/" + resolved.name));
        try {
            ApplicationInfo fixtureApp = pm.getApplicationInfo("in.mobilefreedom.permissionfixture", 0);
            Log.i("M14_PROVIDER_DIAG", "fixtureVisible=true, fixtureUid=" + fixtureApp.uid
                    + ", fixtureSourceDir=" + fixtureApp.sourceDir);
        } catch (PackageManager.NameNotFoundException missing) {
            Log.i("M14_PROVIDER_DIAG", "fixtureVisible=false, exception=" + missing.getClass().getName());
        }
        assertNotNull("diagnostic: fixture provider resolution from instrumentation PackageManager",
                resolved);
    }

    @Test public void MP01_noMediaPermissionCannotReadNonOwnedImageOrVideo() {
        assertEquals(PackageManager.PERMISSION_DENIED, targetContext.checkSelfPermission(IMAGE_PERMISSION));
        assertEquals(PackageManager.PERMISSION_DENIED, targetContext.checkSelfPermission(VIDEO_PERMISSION));
        assertPermissionDenied(imageUri, "mp01_image.jpg", "image/jpeg");
        assertPermissionDenied(videoUri, "mp05_video.mp4", "video/mp4");
    }

    @Test public void MP02_grantImagesPermissionAllowsImageReadOnly() {
        grant(IMAGE_PERMISSION);
        assertReadable(imageUri, "mp01_image.jpg", "image/jpeg");
        assertNotReadable(videoUri, "mp05_video.mp4", "video/mp4");
    }

    @Test public void MP03_revokingImagesPermissionRemovesPreviouslyGrantedImageAccess() {
        grant(IMAGE_PERMISSION);
        assertReadable(imageUri, "mp01_image.jpg", "image/jpeg");
        revoke(IMAGE_PERMISSION);
        assertNotReadable(imageUri, "mp01_image.jpg", "image/jpeg");
    }

    @Ignore("BLOCKED: requires a real Android 14 system photo-selection dialog harness; granting READ_MEDIA_VISUAL_USER_SELECTED alone does not create a selected-URI allowlist.")
    @Test public void MP04_android14SelectedPhotoPermissionIsGrantedAndSelectedScopeIsEnforced() {
        assertEquals("MP-04 requires Android 14/API 34+", 34, Build.VERSION.SDK_INT);
        fail("MP-04 is intentionally not executable until the real user-selection harness is implemented.");
    }

    @Test public void MP05_imageAndVideoPermissionsAreIndependent() {
        grant(IMAGE_PERMISSION);
        assertReadable(imageUri, "mp01_image.jpg", "image/jpeg");
        assertNotReadable(videoUri, "mp05_video.mp4", "video/mp4");
        grant(VIDEO_PERMISSION);
        assertReadable(videoUri, "mp05_video.mp4", "video/mp4");
    }

    @Test public void MP06_regrantAfterRevocationRestoresImageAccessWithoutStaleFailure() {
        grant(IMAGE_PERMISSION);
        M14ItemScanOutcome firstGrant = assertReadable(imageUri, "mp01_image.jpg", "image/jpeg");
        revoke(IMAGE_PERMISSION);
        assertNotReadable(imageUri, "mp01_image.jpg", "image/jpeg");
        grant(IMAGE_PERMISSION);
        M14ItemScanOutcome regrant = assertReadable(imageUri, "mp01_image.jpg", "image/jpeg");
        assertEquals("same fixture content must produce the same digest after re-grant",
                firstGrant.getSha256(), regrant.getSha256());
    }
}

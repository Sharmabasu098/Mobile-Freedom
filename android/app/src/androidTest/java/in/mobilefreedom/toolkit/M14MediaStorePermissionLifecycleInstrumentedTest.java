package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.Manifest;
import android.content.ContentResolver;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.pm.ProviderInfo;
import android.content.pm.ApplicationInfo;
import android.util.Log;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.provider.MediaStore;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.After;
import org.junit.Before;
import org.junit.Ignore;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.InputStream;

/**
 * M14.5 real MediaStore permission lifecycle tests.
 *
 * Fixtures are inserted by the separate-UID permissionfixture app. All reads
 * are performed through the target application Context/ContentResolver so
 * permission checks apply to in.mobilefreedom.toolkit, not the test APK.
 */
@RunWith(AndroidJUnit4.class)
public final class M14MediaStorePermissionLifecycleInstrumentedTest {
    private static final String FIXTURE_AUTHORITY = "in.mobilefreedom.permissionfixture.media";
    private static final String IMAGE_PERMISSION = Manifest.permission.READ_MEDIA_IMAGES;
    private static final String VIDEO_PERMISSION = Manifest.permission.READ_MEDIA_VIDEO;
    private static final String SELECTED_PERMISSION = "android.permission.READ_MEDIA_VISUAL_USER_SELECTED";

    private Context targetContext;
    private ContentResolver targetResolver;
    private String imageUri;
    private String secondImageUri;
    private String videoUri;

    @Before public void createNonOwnedMediaStoreFixtures() {
        targetContext = InstrumentationRegistry.getInstrumentation().getTargetContext();
        targetResolver = targetContext.getContentResolver();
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

    private enum ReadResult {
        READABLE,
        PERMISSION_DENIED,
        ITEM_UNAVAILABLE,
        IO_FAILURE
    }

    private ReadResult readResult(String value) {
        try (InputStream stream = targetResolver.openInputStream(Uri.parse(value))) {
            if (stream == null) return ReadResult.ITEM_UNAVAILABLE;
            return stream.read() >= 0 ? ReadResult.READABLE : ReadResult.ITEM_UNAVAILABLE;
        } catch (SecurityException denied) {
            return ReadResult.PERMISSION_DENIED;
        } catch (java.io.FileNotFoundException missing) {
            return ReadResult.ITEM_UNAVAILABLE;
        } catch (java.io.IOException failure) {
            return ReadResult.IO_FAILURE;
        } catch (RuntimeException failure) {
            return ReadResult.IO_FAILURE;
        }
    }

    private void assertReadable(String value) {
        assertEquals("target app should read non-owned MediaStore item: " + value,
                ReadResult.READABLE, readResult(value));
    }

    private void assertPermissionDenied(String value) {
        assertEquals("target app should receive an explicit permission denial for: " + value,
                ReadResult.PERMISSION_DENIED, readResult(value));
    }

    private void assertNotReadable(String value) {
        ReadResult result = readResult(value);
        assertTrue("target app must not read item without matching grant; observed=" + result
                        + ", uri=" + value,
                result == ReadResult.PERMISSION_DENIED || result == ReadResult.ITEM_UNAVAILABLE);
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
        assertPermissionDenied(imageUri);
        assertPermissionDenied(videoUri);
    }

    @Test public void MP02_grantImagesPermissionAllowsImageReadOnly() {
        grant(IMAGE_PERMISSION);
        assertReadable(imageUri);
        assertNotReadable(videoUri);
    }

    @Test public void MP03_revokingImagesPermissionRemovesPreviouslyGrantedImageAccess() {
        grant(IMAGE_PERMISSION);
        assertReadable(imageUri);
        revoke(IMAGE_PERMISSION);
        assertNotReadable(imageUri);
    }

    @Ignore("BLOCKED: requires a real Android 14 system photo-selection dialog harness; UiAutomation permission grant does not create a selected-URI allowlist.")
    @Test public void MP04_android14SelectedPhotoPermissionIsGrantedAndSelectedScopeIsEnforced() {
        assertEquals("MP-04 requires Android 14/API 34+", 34, Build.VERSION.SDK_INT);
        fail("MP-04 is intentionally not executable until the real user-selection harness is implemented.");
    }

    @Test public void MP05_imageAndVideoPermissionsAreIndependent() {
        grant(IMAGE_PERMISSION);
        assertReadable(imageUri);
        assertNotReadable(videoUri);
        grant(VIDEO_PERMISSION);
        assertReadable(videoUri);
    }

    @Test public void MP06_regrantAfterRevocationRestoresImageAccessWithoutStaleFailure() {
        grant(IMAGE_PERMISSION);
        assertReadable(imageUri);
        revoke(IMAGE_PERMISSION);
        assertNotReadable(imageUri);
        grant(IMAGE_PERMISSION);
        assertReadable(imageUri);
    }
}

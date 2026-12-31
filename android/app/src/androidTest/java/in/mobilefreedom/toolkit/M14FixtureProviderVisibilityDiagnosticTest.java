package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ProviderInfo;
import android.util.Log;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * M14.5 isolated provider-visibility diagnostic.
 * No fixture rows are created, no permissions are changed, and no media is read.
 */
@RunWith(AndroidJUnit4.class)
public final class M14FixtureProviderVisibilityDiagnosticTest {
    private static final String FIXTURE_PACKAGE = "in.mobilefreedom.permissionfixture";
    private static final String FIXTURE_AUTHORITY = "in.mobilefreedom.permissionfixture.media";
    private static final String TAG = "M14_PROVIDER_DIAG";

    @Test public void captureProviderVisibilityFromInstrumentationAndTargetContexts() throws Exception {
        Context instrumentation = InstrumentationRegistry.getInstrumentation().getContext();
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();
        PackageManager testPm = instrumentation.getPackageManager();
        PackageManager targetPm = target.getPackageManager();

        ApplicationInfo testApp = testPm.getApplicationInfo(instrumentation.getPackageName(), 0);
        ApplicationInfo targetApp = targetPm.getApplicationInfo(target.getPackageName(), 0);

        String testResolution = describe(testPm.resolveContentProvider(FIXTURE_AUTHORITY, 0));
        String targetResolution = describe(targetPm.resolveContentProvider(FIXTURE_AUTHORITY, 0));

        String fixtureFromTestPm = describeApplication(testPm, FIXTURE_PACKAGE);
        String fixtureFromTargetPm = describeApplication(targetPm, FIXTURE_PACKAGE);

        Log.i(TAG, "instrumentationPackage=" + instrumentation.getPackageName()
                + ", instrumentationUid=" + testApp.uid
                + ", instrumentationSourceDir=" + testApp.sourceDir);
        Log.i(TAG, "targetPackage=" + target.getPackageName()
                + ", targetUid=" + targetApp.uid
                + ", targetSourceDir=" + targetApp.sourceDir);
        Log.i(TAG, "authority=" + FIXTURE_AUTHORITY
                + ", instrumentationResolve=" + testResolution
                + ", targetResolve=" + targetResolution);
        Log.i(TAG, "fixtureFromInstrumentationPm=" + fixtureFromTestPm
                + ", fixtureFromTargetPm=" + fixtureFromTargetPm);

        assertTrue("fixture package must be visible to instrumentation PackageManager; "
                + fixtureFromTestPm, fixtureFromTestPm.startsWith("visible:"));
        assertTrue("fixture provider must resolve from instrumentation PackageManager; "
                + testResolution, testResolution.startsWith("resolved:"));
    }

    private static String describe(ProviderInfo provider) {
        return provider == null ? "null" : "resolved:" + provider.packageName + "/" + provider.name
                + ",exported=" + provider.exported + ",enabled=" + provider.enabled;
    }

    private static String describeApplication(PackageManager pm, String packageName) {
        try {
            ApplicationInfo app = pm.getApplicationInfo(packageName, 0);
            return "visible:uid=" + app.uid + ",sourceDir=" + app.sourceDir;
        } catch (PackageManager.NameNotFoundException missing) {
            return "not-visible:" + missing.getClass().getSimpleName();
        }
    }
}

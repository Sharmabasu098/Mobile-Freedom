package in.mobilefreedom.toolkit;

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
 * M14.5 fixture registration and PackageManager visibility diagnostic.
 * The workflow installs the fixture APK before this test. This test performs
 * package/provider metadata lookups only; it does not create media or change permissions.
 */
@RunWith(AndroidJUnit4.class)
public final class M14FixtureProviderVisibilityDiagnosticTest {
    private static final String FIXTURE_PACKAGE = "in.mobilefreedom.permissionfixture";
    private static final String AUTHORITY = "in.mobilefreedom.permissionfixture.media";
    private static final String TAG = "M14_PROVIDER_DIAG";

    @Test
    public void captureFixtureVisibilityFromBothContexts() {
        Context instrumentation = InstrumentationRegistry.getInstrumentation().getContext();
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();

        logApplicationInfo("instrumentationContext.fixture.getApplicationInfo", instrumentation);
        logApplicationInfo("targetContext.fixture.getApplicationInfo", target);
        logProviderResolution("instrumentationContext.resolveContentProvider", instrumentation);
        logProviderResolution("targetContext.resolveContentProvider", target);
    }

    private static void logApplicationInfo(String label, Context context) {
        try {
            ApplicationInfo info = context.getPackageManager().getApplicationInfo(FIXTURE_PACKAGE, 0);
            if (info == null) {
                Log.i(TAG, label + " status=NULL package=" + FIXTURE_PACKAGE);
                return;
            }
            Log.i(TAG, label + " status=SUCCESS package=" + FIXTURE_PACKAGE
                    + " uid=" + info.uid + " sourceDir=" + info.sourceDir
                    + " enabled=" + info.enabled);
        } catch (PackageManager.NameNotFoundException exception) {
            Log.i(TAG, label + " status=EXCEPTION type="
                    + exception.getClass().getName() + " message=" + exception.getMessage());
        } catch (RuntimeException exception) {
            Log.i(TAG, label + " status=EXCEPTION type="
                    + exception.getClass().getName() + " message=" + exception.getMessage());
        }
    }

    private static void logProviderResolution(String label, Context context) {
        try {
            ProviderInfo provider = context.getPackageManager().resolveContentProvider(AUTHORITY, 0);
            if (provider == null) {
                Log.i(TAG, label + " status=NULL authority=" + AUTHORITY);
                return;
            }
            Log.i(TAG, label + " status=SUCCESS authority=" + AUTHORITY
                    + " package=" + provider.packageName + " name=" + provider.name
                    + " exported=" + provider.exported + " enabled=" + provider.enabled);
        } catch (RuntimeException exception) {
            Log.i(TAG, label + " status=EXCEPTION authority=" + AUTHORITY
                    + " type=" + exception.getClass().getName()
                    + " message=" + exception.getMessage());
        }
    }
}

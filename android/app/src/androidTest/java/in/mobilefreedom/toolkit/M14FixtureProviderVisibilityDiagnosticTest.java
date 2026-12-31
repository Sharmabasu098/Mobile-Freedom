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
 * M14.5 isolated PackageManager API diagnostic.
 * Performs no fixture setup, permission changes, or media operations.
 */
@RunWith(AndroidJUnit4.class)
public final class M14FixtureProviderVisibilityDiagnosticTest {
    private static final String AUTHORITY = "in.mobilefreedom.permissionfixture.media";
    private static final String TAG = "M14_PROVIDER_DIAG";

    @Test
    public void captureIndependentPackageManagerApiResults() {
        Context instrumentation = InstrumentationRegistry.getInstrumentation().getContext();
        Context target = InstrumentationRegistry.getInstrumentation().getTargetContext();

        logApplicationInfo("instrumentationContext.getApplicationInfo",
                instrumentation, instrumentation.getPackageName());
        logApplicationInfo("targetContext.getApplicationInfo",
                target, target.getPackageName());

        logProviderResolution("instrumentationContext.resolveContentProvider",
                instrumentation, AUTHORITY);
        logProviderResolution("targetContext.resolveContentProvider",
                target, AUTHORITY);
    }

    private static void logApplicationInfo(String label, Context context, String packageName) {
        try {
            ApplicationInfo info = context.getPackageManager().getApplicationInfo(packageName, 0);
            if (info == null) {
                Log.i(TAG, label + " status=NULL package=" + packageName);
                return;
            }
            Log.i(TAG, label + " status=SUCCESS package=" + packageName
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

    private static void logProviderResolution(String label, Context context, String authority) {
        try {
            ProviderInfo provider = context.getPackageManager().resolveContentProvider(authority, 0);
            if (provider == null) {
                Log.i(TAG, label + " status=NULL authority=" + authority);
                return;
            }
            Log.i(TAG, label + " status=SUCCESS authority=" + authority
                    + " package=" + provider.packageName + " name=" + provider.name
                    + " exported=" + provider.exported + " enabled=" + provider.enabled);
        } catch (RuntimeException exception) {
            Log.i(TAG, label + " status=EXCEPTION authority=" + authority
                    + " type=" + exception.getClass().getName()
                    + " message=" + exception.getMessage());
        }
    }
}

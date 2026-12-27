package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import androidx.test.ext.junit.runners.AndroidJUnit4;

import java.io.File;

import org.junit.Test;
import org.junit.runner.RunWith;

/** Android-runtime verification for the StatFs-backed storage capacity API. */
@RunWith(AndroidJUnit4.class)
public final class M14StorageAnalyzerStorageInstrumentedTest {
    @Test
    public void storageInfoReportsNonNegativeValuesAndAvailableNotAboveTotal() {
        File appStorage = androidx.test.platform.app.InstrumentationRegistry
                .getInstrumentation().getTargetContext().getFilesDir();

        M14StorageAnalyzer.StorageInfo info =
                M14StorageAnalyzer.readStorageInfo(appStorage);

        assertNotNull("M14: storage info must be returned", info);
        assertTrue("total bytes must be non-negative", info.getTotalBytes() >= 0L);
        assertTrue("available bytes must be non-negative", info.getAvailableBytes() >= 0L);
        assertTrue("available bytes cannot exceed total bytes",
                info.getAvailableBytes() <= info.getTotalBytes());
    }
}

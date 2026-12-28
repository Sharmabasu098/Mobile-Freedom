package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import java.util.ArrayList;
import java.util.List;

import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Android integration check: query the real MediaStore metadata providers and
 * feed their results into the read-only large-file discovery filter.
 *
 * No media content is opened, written, changed, or deleted by this test.
 */
@RunWith(AndroidJUnit4.class)
public final class M14LargeFileDiscoveryMediaStoreInstrumentedTest {
    @Test
    public void mediaStoreImageAndVideoResultsCanBeFilteredReadOnly() {
        android.content.ContentResolver resolver = InstrumentationRegistry
                .getInstrumentation().getTargetContext().getContentResolver();

        M14MediaStoreQuery query = new M14MediaStoreQuery(resolver);
        List<M14MediaItem> media = new ArrayList<>();
        media.addAll(query.queryImages());
        media.addAll(query.queryVideos());

        List<M14MediaItem> large = M14LargeFileDiscovery.findLargeFiles(media, 1L);

        assertNotNull("large-file discovery must return a result list", large);
        assertTrue("result count cannot exceed queried metadata count",
                large.size() <= media.size());

        long previousSize = Long.MAX_VALUE;
        for (M14MediaItem item : large) {
            assertNotNull("MediaStore result must not contain null items", item);
            assertTrue("large-file result must meet the inclusive threshold",
                    item.getSizeBytes() >= 1L);
            assertTrue("results must be sorted largest first",
                    item.getSizeBytes() <= previousSize);
            assertTrue("only image and video records are supported",
                    item.getMediaKind() == M14MediaItem.MediaKind.IMAGE
                            || item.getMediaKind() == M14MediaItem.MediaKind.VIDEO);
            previousSize = item.getSizeBytes();
        }

        // Empty results are valid when the app has no visible media or media
        // permissions are unavailable. This test verifies the provider-to-filter
        // integration without requesting broader permissions or touching user files.
    }
}

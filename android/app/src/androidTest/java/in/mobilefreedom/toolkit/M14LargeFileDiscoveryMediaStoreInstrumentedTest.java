package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Android integration checks for read-only large-file discovery over real MediaStore rows.
 * Only rows created by this test are deleted during cleanup.
 */
@RunWith(AndroidJUnit4.class)
public final class M14LargeFileDiscoveryMediaStoreInstrumentedTest {
    private static final long THRESHOLD_BYTES = 1024L;
    private static final String SMALL_IMAGE = "m14_test_small_image.jpg";
    private static final String LARGE_IMAGE = "m14_test_large_image.jpg";
    private static final String LARGE_VIDEO = "m14_test_large_video.mp4";

    @Test
    public void mediaStoreImageAndVideoResultsCanBeFilteredReadOnly() {
        ContentResolver resolver = InstrumentationRegistry.getInstrumentation()
                .getTargetContext().getContentResolver();

        M14MediaStoreQuery query = new M14MediaStoreQuery(resolver);
        List<M14MediaItem> media = new ArrayList<>();
        media.addAll(query.queryImages());
        media.addAll(query.queryVideos());

        List<M14MediaItem> large = M14LargeFileDiscovery.findLargeFiles(media, 1L);

        assertNotNull("large-file discovery must return a result list", large);
        assertTrue("result count cannot exceed queried metadata count", large.size() <= media.size());

        long previousSize = Long.MAX_VALUE;
        for (M14MediaItem item : large) {
            assertNotNull("MediaStore result must not contain null items", item);
            assertTrue("large-file result must meet the inclusive threshold", item.getSizeBytes() >= 1L);
            assertTrue("results must be sorted largest first", item.getSizeBytes() <= previousSize);
            assertTrue("only image and video records are supported",
                    item.getMediaKind() == M14MediaItem.MediaKind.IMAGE
                            || item.getMediaKind() == M14MediaItem.MediaKind.VIDEO);
            previousSize = item.getSizeBytes();
        }
    }

    @Test
    public void controlledMediaStoreRowsVerifyThresholdAndDescendingOrder() throws Exception {
        ContentResolver resolver = InstrumentationRegistry.getInstrumentation()
                .getTargetContext().getContentResolver();
        List<Uri> ownedRows = new ArrayList<>();
        try {
            Uri smallImage = insertTestMedia(resolver, SMALL_IMAGE, "image/jpeg",
                    Environment.DIRECTORY_PICTURES, 128);
            ownedRows.add(smallImage);
            Uri largeImage = insertTestMedia(resolver, LARGE_IMAGE, "image/jpeg",
                    Environment.DIRECTORY_PICTURES, 2048);
            ownedRows.add(largeImage);
            Uri largeVideo = insertTestMedia(resolver, LARGE_VIDEO, "video/mp4",
                    Environment.DIRECTORY_MOVIES, 4096);
            ownedRows.add(largeVideo);

            M14MediaStoreQuery query = new M14MediaStoreQuery(resolver);
            List<M14MediaItem> media = new ArrayList<>();
            media.addAll(query.queryImages());
            media.addAll(query.queryVideos());

            List<M14MediaItem> large = M14LargeFileDiscovery.findLargeFiles(
                    media, THRESHOLD_BYTES);

            M14MediaItem image = findByName(large, LARGE_IMAGE);
            M14MediaItem video = findByName(large, LARGE_VIDEO);
            assertNotNull("large image must be returned by MediaStore and discovery", image);
            assertNotNull("large video must be returned by MediaStore and discovery", video);
            assertNull("below-threshold image must be excluded", findByName(large, SMALL_IMAGE));
            assertTrue("video should sort before the smaller image",
                    large.indexOf(video) < large.indexOf(image));
            assertEquals(4096L, video.getSizeBytes());
            assertEquals(2048L, image.getSizeBytes());
        } finally {
            // Delete only the exact MediaStore rows inserted by this test.
            for (Uri ownedRow : ownedRows) {
                resolver.delete(ownedRow, null, null);
            }
        }
    }

    private static Uri insertTestMedia(ContentResolver resolver, String name, String mimeType,
            String relativeDirectory, int byteCount) throws Exception {
        boolean image = mimeType.startsWith("image/");
        Uri collection = image
                ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                : MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
        values.put(MediaStore.MediaColumns.RELATIVE_PATH,
                relativeDirectory + "/MobileFreedomM14Test/");
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);

        Uri inserted = resolver.insert(collection, values);
        if (inserted == null) {
            throw new AssertionError("MediaStore did not create controlled test row: " + name);
        }

        boolean published = false;
        try {
            byte[] bytes = new byte[byteCount];
            Arrays.fill(bytes, (byte) 0x5A);
            try (OutputStream output = resolver.openOutputStream(inserted, "w")) {
                if (output == null) {
                    throw new AssertionError("Could not write controlled test row: " + name);
                }
                output.write(bytes);
                output.flush();
            }
            ContentValues publish = new ContentValues();
            publish.put(MediaStore.MediaColumns.IS_PENDING, 0);
            if (resolver.update(inserted, publish, null, null) != 1) {
                throw new AssertionError("Could not publish controlled test row: " + name);
            }
            published = true;
            return inserted;
        } finally {
            if (!published) {
                resolver.delete(inserted, null, null);
            }
        }
    }

    private static M14MediaItem findByName(List<M14MediaItem> items, String name) {
        for (M14MediaItem item : items) {
            if (name.equals(item.getDisplayName())) {
                return item;
            }
        }
        return null;
    }
}

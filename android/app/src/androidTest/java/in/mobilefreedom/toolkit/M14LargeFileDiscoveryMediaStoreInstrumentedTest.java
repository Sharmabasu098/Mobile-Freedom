package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Android integration checks for read-only large-file discovery over real MediaStore rows.
 * Test rows contain valid JPEG-encoded image data. Only rows created by this test are deleted.
 */
@RunWith(AndroidJUnit4.class)
public final class M14LargeFileDiscoveryMediaStoreInstrumentedTest {
    private static final long THRESHOLD_BYTES = 1024L;
    private static final String SMALL_IMAGE = "m14_test_small_image.jpg";
    private static final String LARGE_IMAGE = "m14_test_large_image.jpg";
    private static final String LARGEST_IMAGE = "m14_test_largest_image.jpg";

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
    public void validJpegMediaStoreRowsVerifyThresholdAndDescendingOrder() throws Exception {
        ContentResolver resolver = InstrumentationRegistry.getInstrumentation()
                .getTargetContext().getContentResolver();
        List<Uri> ownedRows = new ArrayList<>();
        try {
            byte[] smallBytes = createJpeg(8, 8, 7);
            byte[] largeBytes = createJpeg(96, 96, 17);
            byte[] largestBytes = createJpeg(192, 192, 29);

            assertTrue("small valid JPEG must be below threshold", smallBytes.length < THRESHOLD_BYTES);
            assertTrue("large valid JPEG must meet threshold", largeBytes.length >= THRESHOLD_BYTES);
            assertTrue("largest JPEG must be larger than large JPEG", largestBytes.length > largeBytes.length);

            Uri smallImage = insertTestImage(resolver, SMALL_IMAGE, smallBytes);
            ownedRows.add(smallImage);
            Uri largeImage = insertTestImage(resolver, LARGE_IMAGE, largeBytes);
            ownedRows.add(largeImage);
            Uri largestImage = insertTestImage(resolver, LARGEST_IMAGE, largestBytes);
            ownedRows.add(largestImage);

            M14MediaStoreQuery query = new M14MediaStoreQuery(resolver);
            List<M14MediaItem> media = new ArrayList<>();
            media.addAll(query.queryImages());
            media.addAll(query.queryVideos());

            List<M14MediaItem> large = M14LargeFileDiscovery.findLargeFiles(
                    media, THRESHOLD_BYTES);

            M14MediaItem mediumItem = findByName(large, LARGE_IMAGE);
            M14MediaItem largestItem = findByName(large, LARGEST_IMAGE);
            assertNotNull("large valid JPEG must be returned by MediaStore and discovery", mediumItem);
            assertNotNull("largest valid JPEG must be returned by MediaStore and discovery", largestItem);
            assertNull("below-threshold valid JPEG must be excluded", findByName(large, SMALL_IMAGE));
            assertTrue("largest image should sort before the smaller large image",
                    large.indexOf(largestItem) < large.indexOf(mediumItem));
            assertEquals(largeBytes.length, mediumItem.getSizeBytes());
            assertEquals(largestBytes.length, largestItem.getSizeBytes());
        } finally {
            // Delete only the exact MediaStore rows inserted by this test.
            for (Uri ownedRow : ownedRows) {
                resolver.delete(ownedRow, null, null);
            }
        }
    }

    private static byte[] createJpeg(int width, int height, int seed) {
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        try {
            for (int y = 0; y < height; y++) {
                for (int x = 0; x < width; x++) {
                    int value = (x * 37 + y * 61 + x * y * seed) & 0xFF;
                    bitmap.setPixel(x, y, Color.rgb(value, (value * 3) & 0xFF,
                            (value * 7 + seed) & 0xFF));
                }
            }
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            if (!bitmap.compress(Bitmap.CompressFormat.JPEG, 95, output)) {
                throw new AssertionError("Android JPEG encoder failed");
            }
            return output.toByteArray();
        } finally {
            bitmap.recycle();
        }
    }

    private static Uri insertTestImage(ContentResolver resolver, String name, byte[] bytes)
            throws Exception {
        ContentValues values = new ContentValues();
        values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        values.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
        values.put(MediaStore.MediaColumns.RELATIVE_PATH,
                Environment.DIRECTORY_PICTURES + "/MobileFreedomM14Test/");
        values.put(MediaStore.MediaColumns.IS_PENDING, 1);

        Uri inserted = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
        if (inserted == null) {
            throw new AssertionError("MediaStore did not create controlled test row: " + name);
        }

        boolean published = false;
        try {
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

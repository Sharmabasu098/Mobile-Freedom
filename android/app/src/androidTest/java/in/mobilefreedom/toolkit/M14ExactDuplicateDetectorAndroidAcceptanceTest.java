package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.net.Uri;
import android.os.Bundle;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.InputStream;
import java.util.Arrays;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Android end-to-end acceptance tests for detector + ContentResolver adapter.
 * The controlled provider is a test fixture; it does not claim to emulate
 * Android 14 MediaStore runtime-permission or partial-library selection policy.
 */
@RunWith(AndroidJUnit4.class)
public final class M14ExactDuplicateDetectorAndroidAcceptanceTest {
    private static final String BASE = "content://in.mobilefreedom.toolkit.m14test/item/";
    private M14AndroidContentResolverReader reader() {
        return new M14AndroidContentResolverReader(
                InstrumentationRegistry.getInstrumentation().getContext().getContentResolver());
    }

    private M14MediaItem item(String id, String mode, long bytes) {
        return M14MediaItem.fromMediaStoreValues(
                BASE + id + "?mode=" + mode + "&length=" + bytes,
                id + ".jpg", "image/jpeg", bytes, 1L);
    }

    private boolean writerClosed() {
        Bundle state = InstrumentationRegistry.getInstrumentation().getContext()
                .getContentResolver().call(Uri.parse(BASE + "state"), "state", null, null);
        return state != null && state.getBoolean("writerClosed", false);
    }

    private void awaitWriterClosed() throws InterruptedException {
        long deadline = android.os.SystemClock.elapsedRealtime() + 5000L;
        while (!writerClosed()
                && android.os.SystemClock.elapsedRealtime() < deadline) {
            Thread.sleep(20L);
        }
        assertTrue("provider writer must report closure", writerClosed());
    }

    @Test public void detectorAndResolverAdapterGroupIdenticalContentEndToEnd() {
        long size = 256L * 1024L;
        M14ExactDuplicateDetector detector = new M14ExactDuplicateDetector(reader());
        M14DuplicateScanResult result = detector.scan(
                Arrays.asList(item("101", "stream", size), item("102", "stream", size)),
                () -> false, null);

        assertFalse(result.isCancelled());
        assertEquals(2, result.getItemOutcomes().size());
        assertEquals(M14ItemScanOutcome.Status.SUCCESS, result.getItemOutcomes().get(0).getStatus());
        assertEquals(M14ItemScanOutcome.Status.SUCCESS, result.getItemOutcomes().get(1).getStatus());
        assertEquals(1, result.getDuplicateGroups().size());
        assertEquals(2, result.getDuplicateGroups().get(0).getMembers().size());
        assertEquals(2L * size - size, result.getPotentialSavingsBytes());
    }

    @Test public void detectorPreservesPermissionAndMissingFailuresWithoutDigest() {
        M14ExactDuplicateDetector detector = new M14ExactDuplicateDetector(reader());
        M14DuplicateScanResult result = detector.scan(
                Arrays.asList(item("201", "denied", 0), item("202", "missing", 0),
                        item("203", "stream", 64)),
                () -> false, null);

        assertEquals(M14ItemScanOutcome.Status.PERMISSION_DENIED,
                result.getItemOutcomes().get(0).getStatus());
        assertNull(result.getItemOutcomes().get(0).getSha256());
        assertEquals(M14ItemScanOutcome.Status.ITEM_UNAVAILABLE,
                result.getItemOutcomes().get(1).getStatus());
        assertNull(result.getItemOutcomes().get(1).getSha256());
        assertEquals(M14ItemScanOutcome.Status.SUCCESS,
                result.getItemOutcomes().get(2).getStatus());
    }

    @Test public void detectorHashesLargeAndroidStreamWithBoundedWorkingBuffer() throws InterruptedException {
        long size = 24L * 1024L * 1024L;
        M14DuplicateScanResult result = new M14ExactDuplicateDetector(reader()).scan(
                Collections.singletonList(item("301", "stream", size)), () -> false, null);
        assertEquals(M14ItemScanOutcome.Status.SUCCESS, result.getItemOutcomes().get(0).getStatus());
        assertNotNull(result.getItemOutcomes().get(0).getSha256());
        assertEquals(64, result.getItemOutcomes().get(0).getSha256().length());
        awaitWriterClosed();
    }

    @Test public void detectorCancellationClosesActiveAndroidStreamAndSkipsNextItem() {
        long size = 128L * 1024L * 1024L;
        AtomicBoolean cancelled = new AtomicBoolean(false);
        M14DuplicateScanResult result = new M14ExactDuplicateDetector(reader()).scan(
                Arrays.asList(item("401", "stream", size), item("402", "stream", size)),
                cancelled::get,
                (bytesRead, totalBytes, completedItems, totalItems) -> {
                    if (bytesRead >= 8192L) cancelled.set(true);
                });

        assertTrue(result.isCancelled());
        assertEquals(M14ItemScanOutcome.Status.CANCELLED, result.getItemOutcomes().get(0).getStatus());
        assertNull(result.getItemOutcomes().get(0).getSha256());
        assertEquals(M14ItemScanOutcome.Status.CANCELLED, result.getItemOutcomes().get(1).getStatus());
        assertNull(result.getItemOutcomes().get(1).getSha256());
        assertTrue("active Android stream must be closed", writerClosed());
    }
}

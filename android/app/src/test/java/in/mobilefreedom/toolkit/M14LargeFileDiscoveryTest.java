package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import org.junit.Test;

/**
 * M14.2 test-first contract for read-only large media discovery.
 *
 * Contract: filter immutable MediaStore metadata only; include items whose size is
 * greater than or equal to a positive threshold; order results largest-first;
 * preserve source records; never open, modify, or delete media content.
 */
public final class M14LargeFileDiscoveryTest {
    private static final long ONE_MIB = 1024L * 1024L;

    private static M14MediaItem image(String name, long size) {
        return M14MediaItem.fromMediaStoreValues(
                "content://media/external/images/media/" + name.hashCode(),
                name, "image/jpeg", size, 100L);
    }

    private static M14MediaItem video(String name, long size) {
        return M14MediaItem.fromMediaStoreValues(
                "content://media/external/video/media/" + name.hashCode(),
                name, "video/mp4", size, 100L);
    }

    @Test
    public void includesItemExactlyAtThreshold() {
        List<M14MediaItem> result = M14LargeFileDiscovery.findLargeFiles(
                Collections.singletonList(image("at-threshold.jpg", ONE_MIB)), ONE_MIB);
        assertEquals(1, result.size());
        assertEquals(ONE_MIB, result.get(0).getSizeBytes());
    }

    @Test
    public void excludesItemsBelowThreshold() {
        List<M14MediaItem> result = M14LargeFileDiscovery.findLargeFiles(
                Arrays.asList(image("small.jpg", ONE_MIB - 1L),
                        image("large.jpg", ONE_MIB + 1L)), ONE_MIB);
        assertEquals(1, result.size());
        assertEquals("large.jpg", result.get(0).getDisplayName());
    }

    @Test
    public void includesBothImagesAndVideos() {
        List<M14MediaItem> result = M14LargeFileDiscovery.findLargeFiles(
                Arrays.asList(image("large.jpg", 3L * ONE_MIB),
                        video("large.mp4", 4L * ONE_MIB)), ONE_MIB);
        assertEquals(2, result.size());
        assertEquals(M14MediaItem.MediaKind.VIDEO, result.get(0).getMediaKind());
        assertEquals(M14MediaItem.MediaKind.IMAGE, result.get(1).getMediaKind());
    }

    @Test
    public void ordersResultsBySizeDescending() {
        List<M14MediaItem> result = M14LargeFileDiscovery.findLargeFiles(
                Arrays.asList(image("two.jpg", 2L * ONE_MIB),
                        video("four.mp4", 4L * ONE_MIB),
                        image("three.jpg", 3L * ONE_MIB)), ONE_MIB);
        assertEquals(4L * ONE_MIB, result.get(0).getSizeBytes());
        assertEquals(3L * ONE_MIB, result.get(1).getSizeBytes());
        assertEquals(2L * ONE_MIB, result.get(2).getSizeBytes());
    }

    @Test
    public void preservesInputOrderForEqualSizes() {
        List<M14MediaItem> result = M14LargeFileDiscovery.findLargeFiles(
                Arrays.asList(image("first.jpg", 2L * ONE_MIB),
                        video("second.mp4", 2L * ONE_MIB)), ONE_MIB);
        assertEquals("first.jpg", result.get(0).getDisplayName());
        assertEquals("second.mp4", result.get(1).getDisplayName());
    }

    @Test
    public void rejectsNullMediaList() {
        try {
            M14LargeFileDiscovery.findLargeFiles(null, ONE_MIB);
            fail("null media list must be rejected");
        } catch (IllegalArgumentException expected) {
            // Expected contract.
        }
    }

    @Test
    public void rejectsNonPositiveThreshold() {
        for (long threshold : new long[] {0L, -1L}) {
            try {
                M14LargeFileDiscovery.findLargeFiles(Collections.emptyList(), threshold);
                fail("non-positive threshold must be rejected");
            } catch (IllegalArgumentException expected) {
                // Expected contract.
            }
        }
    }

    @Test
    public void rejectsNullMediaEntries() {
        List<M14MediaItem> items = new ArrayList<>();
        items.add(image("valid.jpg", 2L * ONE_MIB));
        items.add(null);
        try {
            M14LargeFileDiscovery.findLargeFiles(items, ONE_MIB);
            fail("null media entries must be rejected");
        } catch (IllegalArgumentException expected) {
            // Expected contract.
        }
    }

    @Test
    public void returnsUnmodifiableResults() {
        List<M14MediaItem> result = M14LargeFileDiscovery.findLargeFiles(
                Collections.singletonList(image("large.jpg", 2L * ONE_MIB)), ONE_MIB);
        try {
            result.clear();
            fail("result list must be immutable");
        } catch (UnsupportedOperationException expected) {
            // Expected contract.
        }
    }

    @Test
    public void doesNotMutateSourceListOrMediaMetadata() {
        M14MediaItem original = image("preserve.jpg", 2L * ONE_MIB);
        List<M14MediaItem> source = new ArrayList<>(Collections.singletonList(original));
        List<M14MediaItem> result = M14LargeFileDiscovery.findLargeFiles(source, ONE_MIB);
        assertEquals(1, source.size());
        assertSame(original, source.get(0));
        assertSame(original, result.get(0));
        assertEquals("preserve.jpg", original.getDisplayName());
        assertEquals(2L * ONE_MIB, original.getSizeBytes());
    }
}

package in.mobilefreedom.toolkit;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/**
 * Read-only filtering and ordering of MediaStore image/video metadata.
 *
 * This class operates only on M14MediaItem metadata supplied by the caller.
 * It does not query storage capacity, open content URIs, request permissions,
 * or modify/delete media files.
 */
public final class M14LargeFileDiscovery {
    private M14LargeFileDiscovery() {
        // Utility class.
    }

    /**
     * Returns media items at or above the supplied size threshold, largest first.
     * Equal-sized items retain their original input order.
     *
     * @param mediaItems immutable metadata records obtained from MediaStore
     * @param thresholdBytes positive minimum media size, inclusive
     * @return an unmodifiable list containing the original qualifying records
     * @throws IllegalArgumentException if the list is null, contains null entries,
     *         or the threshold is not positive
     */
    public static List<M14MediaItem> findLargeFiles(
            List<M14MediaItem> mediaItems, long thresholdBytes) {
        if (mediaItems == null) {
            throw new IllegalArgumentException("Media item list must not be null");
        }
        if (thresholdBytes <= 0L) {
            throw new IllegalArgumentException("Large-file threshold must be positive");
        }

        List<M14MediaItem> matches = new ArrayList<>();
        for (M14MediaItem item : mediaItems) {
            if (item == null) {
                throw new IllegalArgumentException("Media item list must not contain null entries");
            }
            if (item.getSizeBytes() >= thresholdBytes) {
                matches.add(item);
            }
        }

        // List.sort/Collections.sort are stable: equal sizes preserve source order.
        Collections.sort(matches, new Comparator<M14MediaItem>() {
            @Override
            public int compare(M14MediaItem first, M14MediaItem second) {
                return Long.compare(second.getSizeBytes(), first.getSizeBytes());
            }
        });

        return Collections.unmodifiableList(matches);
    }
}

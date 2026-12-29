package in.mobilefreedom.toolkit;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Read-only, bounded-memory exact duplicate scanner for MediaStore image/video items.
 * It hashes complete content streams; metadata is never used as duplicate proof.
 */
public final class M14ExactDuplicateDetector {
    private static final int BUFFER_SIZE = 8192;
    private final M14ContentReader reader;

    public M14ExactDuplicateDetector(M14ContentReader reader) {
        if (reader == null) throw new IllegalArgumentException("Content reader is required");
        this.reader = reader;
    }

    public M14DuplicateScanResult scan(List<M14MediaItem> items,
            M14ScanCancellation cancellation, M14ScanProgressListener progressListener) {
        if (items == null) throw new IllegalArgumentException("Items must not be null");
        for (M14MediaItem item : items) {
            if (item == null) throw new IllegalArgumentException("Items must not contain null");
        }

        M14ScanCancellation cancel = cancellation == null ? () -> false : cancellation;
        M14ScanProgressListener progress = progressListener == null
                ? (bytes, total, done, count) -> { } : progressListener;
        long totalBytes = 0L;
        for (M14MediaItem item : items) totalBytes = saturatedAdd(totalBytes, item.getSizeBytes());

        List<M14ItemScanOutcome> outcomes = new ArrayList<>(items.size());
        Map<String, List<M14MediaItem>> byDigest = new TreeMap<>();
        long bytesRead = 0L;
        boolean wasCancelled = false;
        report(progress, bytesRead, totalBytes, 0, items.size());

        for (int index = 0; index < items.size(); index++) {
            M14MediaItem item = items.get(index);
            if (wasCancelled || safeCancelled(cancel)) {
                wasCancelled = true;
                outcomes.add(cancelled(item, null));
                report(progress, bytesRead, totalBytes, index + 1, items.size());
                continue;
            }

            ItemRead read = readAndHash(item, cancel, progress, bytesRead, totalBytes,
                    index, items.size());
            bytesRead = saturatedAdd(bytesRead, read.bytesRead);
            if (read.status == M14ItemScanOutcome.Status.SUCCESS) {
                outcomes.add(new M14ItemScanOutcome(item, read.status, read.digest, null));
                byDigest.computeIfAbsent(read.digest, ignored -> new ArrayList<>()).add(item);
            } else {
                outcomes.add(new M14ItemScanOutcome(item, read.status, null, read.error));
            }
            report(progress, bytesRead, totalBytes, index + 1, items.size());
            if (read.status == M14ItemScanOutcome.Status.CANCELLED) wasCancelled = true;
        }

        List<M14DuplicateGroup> groups = new ArrayList<>();
        for (Map.Entry<String, List<M14MediaItem>> entry : byDigest.entrySet()) {
            if (entry.getValue().size() >= 2) groups.add(new M14DuplicateGroup(entry.getKey(), entry.getValue()));
        }
        groups.sort(Comparator.comparing(M14DuplicateGroup::getSha256));
        return new M14DuplicateScanResult(groups, outcomes, wasCancelled);
    }

    private ItemRead readAndHash(M14MediaItem item, M14ScanCancellation cancellation,
            M14ScanProgressListener progress, long bytesBefore, long totalBytes,
            int itemIndex, int itemCount) {
        InputStream stream = null;
        long consumed = 0L;
        MessageDigest digest;
        try {
            digest = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException impossible) {
            return new ItemRead(M14ItemScanOutcome.Status.IO_FAILURE, null, impossible, 0L);
        }

        try {
            stream = reader.open(item.getContentUri());
            if (stream == null) {
                return new ItemRead(M14ItemScanOutcome.Status.ITEM_UNAVAILABLE, null,
                        new FileNotFoundException("Content stream is unavailable"), 0L);
            }
            byte[] buffer = new byte[BUFFER_SIZE];
            boolean complete = false;
            while (true) {
                if (safeCancelled(cancellation)) {
                    return new ItemRead(M14ItemScanOutcome.Status.CANCELLED, null, null, consumed);
                }
                int count = stream.read(buffer, 0, buffer.length);
                if (count < 0) {
                    complete = true;
                    break;
                }
                if (count == 0) continue;
                digest.update(buffer, 0, count);
                consumed = saturatedAdd(consumed, count);
                report(progress, saturatedAdd(bytesBefore, consumed), totalBytes,
                        itemIndex, itemCount);
                if (safeCancelled(cancellation)) {
                    return new ItemRead(M14ItemScanOutcome.Status.CANCELLED, null, null, consumed);
                }
            }
            if (!complete) {
                return new ItemRead(M14ItemScanOutcome.Status.IO_FAILURE, null,
                        new IOException("Content stream ended without EOF"), consumed);
            }
        } catch (SecurityException denied) {
            return new ItemRead(M14ItemScanOutcome.Status.PERMISSION_DENIED, null, denied, consumed);
        } catch (FileNotFoundException missing) {
            return new ItemRead(M14ItemScanOutcome.Status.ITEM_UNAVAILABLE, null, missing, consumed);
        } catch (IOException | RuntimeException failure) {
            return new ItemRead(M14ItemScanOutcome.Status.IO_FAILURE, null, failure, consumed);
        } finally {
            // Closing is performed below by closeOutcome to ensure close failures invalidate the digest.
        }

        try {
            stream.close();
            stream = null;
            return new ItemRead(M14ItemScanOutcome.Status.SUCCESS, toHex(digest.digest()), null, consumed);
        } catch (IOException | RuntimeException closeFailure) {
            return new ItemRead(M14ItemScanOutcome.Status.IO_FAILURE, null, closeFailure, consumed);
        } finally {
            if (stream != null) {
                try { stream.close(); } catch (IOException | RuntimeException ignored) { }
            }
        }
    }

    private static final class ItemRead {
        final M14ItemScanOutcome.Status status;
        final String digest;
        final Throwable error;
        final long bytesRead;
        ItemRead(M14ItemScanOutcome.Status status, String digest, Throwable error, long bytesRead) {
            this.status = status; this.digest = digest; this.error = error; this.bytesRead = bytesRead;
        }
    }

    private static ItemRead cancelled(M14MediaItem item, Throwable error) {
        return new ItemRead(M14ItemScanOutcome.Status.CANCELLED, null, error, 0L);
    }

    private static boolean safeCancelled(M14ScanCancellation cancellation) {
        return cancellation != null && cancellation.isCancelled();
    }

    private static void report(M14ScanProgressListener listener, long bytes, long total,
            int completed, int count) {
        try { listener.onProgress(bytes, total, completed, count); }
        catch (RuntimeException ignored) { /* UI/progress observers must not abort read-only scanning. */ }
    }

    private static long saturatedAdd(long left, long right) {
        return Long.MAX_VALUE - left < right ? Long.MAX_VALUE : left + right;
    }

    private static String toHex(byte[] bytes) {
        StringBuilder result = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) result.append(String.format(java.util.Locale.ROOT, "%02x", value & 0xff));
        return result.toString();
    }
}

package in.mobilefreedom.toolkit;

import java.io.File;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Read-only M14 storage primitives.
 *
 * Storage capacity is reported for the filesystem volume containing the supplied
 * path. It is not a measurement of the total size of user media.
 */
public final class M14StorageAnalyzer {
    private M14StorageAnalyzer() {
        // Utility class.
    }

    /**
     * Returns filesystem capacity for the volume containing {@code path}.
     *
     * @throws IllegalArgumentException when the path is null, does not exist,
     *         cannot be read, or cannot be queried as a storage path.
     */
    public static StorageInfo readStorageInfo(File path) {
        if (path == null) {
            throw new IllegalArgumentException("Storage path must not be null");
        }
        if (!path.exists()) {
            throw new IllegalArgumentException("Storage path does not exist");
        }
        if (!path.isDirectory()) {
            throw new IllegalArgumentException("Storage path must be a directory");
        }
        if (!path.canRead()) {
            throw new IllegalArgumentException("Storage path is not readable");
        }

        try {
            // File space queries work on Android and in the local JVM unit-test runtime.
            // Both values describe the filesystem containing this directory, not media totals.
            long total = path.getTotalSpace();
            long available = path.getUsableSpace();
            if (total < 0L || available < 0L || available > total) {
                throw new IllegalArgumentException("Storage path returned invalid capacity values");
            }
            return new StorageInfo(total, available);
        } catch (SecurityException | IllegalArgumentException error) {
            if (error instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) error;
            }
            throw new IllegalArgumentException("Storage path cannot be queried", error);
        } catch (RuntimeException error) {
            throw new IllegalArgumentException("Storage path cannot be queried", error);
        }
    }

    /**
     * Returns true when a non-negative file size meets or exceeds a positive threshold.
     */
    public static boolean isLargeFile(long fileSizeBytes, long thresholdBytes) {
        if (fileSizeBytes < 0L) {
            throw new IllegalArgumentException("File size must not be negative");
        }
        if (thresholdBytes <= 0L) {
            throw new IllegalArgumentException("Large-file threshold must be positive");
        }
        return fileSizeBytes >= thresholdBytes;
    }

    /**
     * Computes the SHA-256 digest of the supplied bytes.
     *
     * @return a new 32-byte SHA-256 digest; empty input is valid.
     * @throws IllegalArgumentException when input is null.
     */
    public static byte[] sha256(byte[] input) {
        if (input == null) {
            throw new IllegalArgumentException("Hash input must not be null");
        }
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 is unavailable on this runtime", impossible);
        }
    }

    /** Immutable filesystem-capacity snapshot. */
    public static final class StorageInfo {
        private final long totalBytes;
        private final long availableBytes;

        private StorageInfo(long totalBytes, long availableBytes) {
            this.totalBytes = totalBytes;
            this.availableBytes = availableBytes;
        }

        public long getTotalBytes() {
            return totalBytes;
        }

        public long getAvailableBytes() {
            return availableBytes;
        }
    }
}

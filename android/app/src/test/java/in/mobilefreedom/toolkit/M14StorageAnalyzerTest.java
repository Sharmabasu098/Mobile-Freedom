package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import java.io.File;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.security.MessageDigest;
import org.junit.Test;

/**
 * M14 test-first contract.
 * These tests intentionally remain RED until the M14 production analyzer is implemented.
 * Do not change or rerun existing M13 PASS tests as part of this suite.
 *
 * Contract under test:
 * M14StorageAnalyzer.readStorageInfo(File)
 * M14StorageAnalyzer.isLargeFile(long, long)
 * M14StorageAnalyzer.sha256(byte[])
 * readStorageInfo reports filesystem capacity for the volume containing the supplied
 * existing readable directory; regular files are rejected. It does not report the size
 * of user media. Null, nonexistent, inaccessible paths, and regular files are rejected
 * with IllegalArgumentException.
 * returned StorageInfo exposes getTotalBytes() and getAvailableBytes().
 *
 * isLargeFile rejects negative sizes and non-positive thresholds.
 * sha256 returns exactly 32 digest bytes; null is rejected and empty input is valid.
 */
public final class M14StorageAnalyzerTest {
    private Class<?> analyzer() throws Exception {
        return Class.forName("in.mobilefreedom.toolkit.M14StorageAnalyzer");
    }

    private Method method(String name, Class<?>... parameters) throws Exception {
        return analyzer().getMethod(name, parameters);
    }

    private void assertIllegalArgument(String message, String methodName,
            Class<?>[] parameterTypes, Object... arguments) throws Exception {
        try {
            method(methodName, parameterTypes).invoke(null, arguments);
            fail(message);
        } catch (InvocationTargetException expected) {
            assertTrue(message, expected.getCause() instanceof IllegalArgumentException);
        }
    }

    @Test
    public void storageInfoReportsNonNegativeValuesAndAvailableNotAboveTotal() throws Exception {
        Object info = method("readStorageInfo", File.class).invoke(null, new File("."));
        assertNotNull("M14 RED: storage info must be returned", info);
        long total = ((Number) info.getClass().getMethod("getTotalBytes").invoke(info)).longValue();
        long available = ((Number) info.getClass().getMethod("getAvailableBytes").invoke(info)).longValue();
        assertTrue("total bytes must be non-negative", total >= 0);
        assertTrue("available bytes must be non-negative", available >= 0);
        assertTrue("available bytes cannot exceed total bytes", available <= total);
    }

    @Test
    public void nullStoragePathIsRejected() throws Exception {
        assertIllegalArgument("M14 RED: null storage path must be rejected",
                "readStorageInfo", new Class<?>[] {File.class}, new Object[] {null});
    }

    @Test
    public void nonexistentStoragePathIsRejected() throws Exception {
        File missing = new File(System.getProperty("java.io.tmpdir"),
                "mobile-freedom-m14-missing-" + System.nanoTime());
        assertFalse("test precondition: path must not exist", missing.exists());
        assertIllegalArgument("M14 RED: nonexistent storage path must be rejected",
                "readStorageInfo", new Class<?>[] {File.class}, missing);
    }

    @Test
    public void regularFileStoragePathIsRejected() throws Exception {
        File file = File.createTempFile("m14-storage-contract-", ".tmp");
        try {
            assertTrue("test precondition: path must be a regular file", file.isFile());
            assertIllegalArgument("M14 RED: regular-file storage path must be rejected",
                    "readStorageInfo", new Class<?>[] {File.class}, file);
        } finally {
            assertTrue("temporary test file cleanup", file.delete());
        }
    }

    @Test
    public void largeFileThresholdIsInclusive() throws Exception {
        assertTrue((Boolean) method("isLargeFile", long.class, long.class).invoke(null, 100L, 100L));
        assertFalse((Boolean) method("isLargeFile", long.class, long.class).invoke(null, 99L, 100L));
    }

    @Test
    public void zeroByteFileIsNotLargeForPositiveThreshold() throws Exception {
        assertFalse((Boolean) method("isLargeFile", long.class, long.class).invoke(null, 0L, 1L));
    }

    @Test
    public void negativeFileSizeIsRejected() throws Exception {
        assertIllegalArgument("M14 RED: negative file size must be rejected",
                "isLargeFile", new Class<?>[] {long.class, long.class}, -1L, 100L);
    }

    @Test
    public void nonPositiveLargeFileThresholdIsRejected() throws Exception {
        assertIllegalArgument("M14 RED: zero threshold must be rejected",
                "isLargeFile", new Class<?>[] {long.class, long.class}, 100L, 0L);
    }

    @Test
    public void negativeLargeFileThresholdIsRejected() throws Exception {
        assertIllegalArgument("M14 RED: negative threshold must be rejected",
                "isLargeFile", new Class<?>[] {long.class, long.class}, 100L, -1L);
    }

    @Test
    public void sha256IsDeterministicAndUsesStandardDigest() throws Exception {
        byte[] input = "mobile-freedom-m14".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        byte[] actual = (byte[]) method("sha256", byte[].class).invoke(null, (Object) input);
        byte[] expected = MessageDigest.getInstance("SHA-256").digest(input);
        assertEquals("SHA-256 digest must contain exactly 32 bytes", 32, actual.length);
        assertArrayEquals(expected, actual);
    }

    @Test
    public void identicalContentProducesIdenticalHashes() throws Exception {
        byte[] first = "same-content".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        byte[] second = "same-content".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        byte[] firstHash = (byte[]) method("sha256", byte[].class).invoke(null, (Object) first);
        byte[] secondHash = (byte[]) method("sha256", byte[].class).invoke(null, (Object) second);
        assertArrayEquals(firstHash, secondHash);
    }

    @Test
    public void nullHashInputIsRejected() throws Exception {
        assertIllegalArgument("M14 RED: null hash input must be rejected",
                "sha256", new Class<?>[] {byte[].class}, new Object[] {null});
    }

    @Test
    public void emptyHashInputIsValidAndMatchesStandardSha256() throws Exception {
        byte[] input = new byte[0];
        byte[] actual = (byte[]) method("sha256", byte[].class).invoke(null, (Object) input);
        byte[] expected = MessageDigest.getInstance("SHA-256").digest(input);
        assertEquals("SHA-256 digest must contain exactly 32 bytes", 32, actual.length);
        assertArrayEquals(expected, actual);
    }
}

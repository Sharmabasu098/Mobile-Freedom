package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import java.io.ByteArrayInputStream;
import java.io.File;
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
 * returned StorageInfo exposes getTotalBytes() and getAvailableBytes().
 */
public final class M14StorageAnalyzerTest {
    private Class<?> analyzer() throws Exception {
        return Class.forName("in.mobilefreedom.toolkit.M14StorageAnalyzer");
    }

    private Method method(String name, Class<?>... parameters) throws Exception {
        return analyzer().getMethod(name, parameters);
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
        try {
            method("isLargeFile", long.class, long.class).invoke(null, -1L, 100L);
            fail("M14 RED: negative file size must be rejected");
        } catch (java.lang.reflect.InvocationTargetException expected) {
            assertTrue(expected.getCause() instanceof IllegalArgumentException);
        }
    }

    @Test
    public void nonPositiveLargeFileThresholdIsRejected() throws Exception {
        try {
            method("isLargeFile", long.class, long.class).invoke(null, 100L, 0L);
            fail("M14 RED: non-positive threshold must be rejected");
        } catch (java.lang.reflect.InvocationTargetException expected) {
            assertTrue(expected.getCause() instanceof IllegalArgumentException);
        }
    }

    @Test
    public void sha256IsDeterministicAndUsesStandardDigest() throws Exception {
        byte[] input = "mobile-freedom-m14".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        byte[] actual = (byte[]) method("sha256", byte[].class).invoke(null, (Object) input);
        byte[] expected = MessageDigest.getInstance("SHA-256").digest(input);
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
}

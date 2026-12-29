package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.lang.reflect.Constructor;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.Test;

/**
 * Behavioral contract tests for M14.5. All content access is supplied by a
 * fake, read-only reader; no Android ContentResolver or real media is used.
 *
 * Expected API shape is intentionally explicit:
 * detector(M14ContentReader), scan(List<M14MediaItem>, cancellation, progress);
 * reader.open(String contentUri) returns InputStream.
 */
public final class M14ExactDuplicateDetectorBehaviorTest {
    private static final String BASE = "in.mobilefreedom.toolkit.";
    private static final int CHUNK = 8192;

    private static Class<?> type(String name) throws Exception {
        return Class.forName(BASE + name);
    }

    private static Object proxy(String name, InvocationHandler handler) throws Exception {
        return Proxy.newProxyInstance(type(name).getClassLoader(),
                new Class<?>[]{type(name)}, handler);
    }

    private static M14MediaItem item(String id, String name, String mime, long size) {
        return M14MediaItem.fromMediaStoreValues(
                "content://media/external/" + id, name, mime, size, 123L);
    }

    private static final class TrackingStream extends InputStream {
        private final byte[] bytes;
        private final int maxRead;
        private final int failAfter;
        private int offset;
        private int largestRead;
        private boolean closed;
        private final AtomicBoolean cancelOnRead;

        TrackingStream(byte[] bytes, int maxRead, int failAfter, AtomicBoolean cancelOnRead) {
            this.bytes = bytes;
            this.maxRead = maxRead;
            this.failAfter = failAfter;
            this.cancelOnRead = cancelOnRead;
        }

        @Override public int read() throws IOException {
            byte[] one = new byte[1];
            int count = read(one, 0, 1);
            return count < 0 ? -1 : one[0] & 0xff;
        }

        @Override public int read(byte[] target, int off, int len) throws IOException {
            if (closed) throw new IOException("read after close");
            if (cancelOnRead != null && offset > 0) cancelOnRead.set(true);
            if (failAfter >= 0 && offset >= failAfter) throw new IOException("synthetic mid-stream failure");
            if (offset >= bytes.length) return -1;
            int count = Math.min(Math.min(len, maxRead), bytes.length - offset);
            if (failAfter >= 0) count = Math.min(count, failAfter - offset);
            if (count <= 0) throw new IOException("synthetic mid-stream failure");
            System.arraycopy(bytes, offset, target, off, count);
            offset += count;
            largestRead = Math.max(largestRead, count);
            return count;
        }

        @Override public void close() { closed = true; }
    }

    private static final class FakeReader implements InvocationHandler {
        final Map<String, InputStream> streams = new HashMap<>();
        final Map<String, RuntimeException> runtimeFailures = new HashMap<>();
        final Map<String, IOException> ioFailures = new HashMap<>();
        final List<String> opened = new ArrayList<>();

        Object asProxy() throws Exception {
            return proxy("M14ContentReader", this);
        }

        @Override public Object invoke(Object ignored, Method method, Object[] args) throws Throwable {
            if (!"open".equals(method.getName())) {
                throw new AssertionError("Reader must expose read-only open(); got " + method.getName());
            }
            String uri = String.valueOf(args[0]);
            opened.add(uri);
            if (runtimeFailures.containsKey(uri)) throw runtimeFailures.get(uri);
            if (ioFailures.containsKey(uri)) throw ioFailures.get(uri);
            InputStream stream = streams.get(uri);
            if (stream == null) throw new java.io.FileNotFoundException(uri);
            return stream;
        }
    }

    private static Object cancellation(AtomicBoolean cancelled) throws Exception {
        return proxy("M14ScanCancellation", (p, m, a) ->
                "isCancelled".equals(m.getName()) && cancelled.get());
    }

    private static Object progress(AtomicInteger callbacks) throws Exception {
        return proxy("M14ScanProgressListener", (p, m, a) -> {
            if ("onProgress".equals(m.getName())) callbacks.incrementAndGet();
            return null;
        });
    }

    private static Object scan(FakeReader reader, List<M14MediaItem> items,
            AtomicBoolean cancelled, AtomicInteger callbacks) throws Exception {
        Object detector = type("M14ExactDuplicateDetector")
                .getConstructor(type("M14ContentReader")).newInstance(reader.asProxy());
        for (Method method : type("M14ExactDuplicateDetector").getMethods()) {
            if (!"scan".equals(method.getName()) || method.getParameterTypes().length != 3) continue;
            return method.invoke(detector, items, cancellation(cancelled), progress(callbacks));
        }
        fail("Expected scan(List<M14MediaItem>, M14ScanCancellation, M14ScanProgressListener)");
        return null;
    }

    private static Object call(Object target, String method) throws Exception {
        return target.getClass().getMethod(method).invoke(target);
    }

    private static String sha256(byte[] bytes) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(bytes);
        StringBuilder out = new StringBuilder();
        for (byte b : digest) out.append(String.format("%02x", b & 0xff));
        return out.toString();
    }

    private static byte[] bytes(int size, int seed) {
        byte[] result = new byte[size];
        for (int i = 0; i < size; i++) result[i] = (byte) ((i * 31 + seed) & 0xff);
        return result;
    }

    @Test public void knownSha256VectorAndCompleteContentAreReported() throws Exception {
        byte[] payload = "abc".getBytes("UTF-8");
        FakeReader reader = new FakeReader();
        reader.streams.put("content://media/external/1", new TrackingStream(payload, 2, -1, null));
        Object result = scan(reader, Collections.singletonList(item("1", "a.jpg", "image/jpeg", 3)),
                new AtomicBoolean(false), new AtomicInteger());
        List<?> groups = (List<?>) call(result, "getDuplicateGroups");
        List<?> outcomes = (List<?>) call(result, "getItemOutcomes");
        assertEquals(1, outcomes.size());
        assertEquals(sha256(payload), call(outcomes.get(0), "getSha256"));
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
                call(outcomes.get(0), "getSha256"));
        assertTrue(groups.isEmpty());
    }

    @Test public void identicalBytesGroupAcrossDifferentNamesAndMimeTypes() throws Exception {
        byte[] payload = bytes(4097, 7);
        FakeReader reader = new FakeReader();
        reader.streams.put("content://media/external/1", new TrackingStream(payload, 127, -1, null));
        reader.streams.put("content://media/external/2", new TrackingStream(payload, 113, -1, null));
        Object result = scan(reader, Arrays.asList(
                item("2", "renamed.mp4", "video/mp4", payload.length),
                item("1", "photo.jpg", "image/jpeg", payload.length)),
                new AtomicBoolean(false), new AtomicInteger());
        List<?> groups = (List<?>) call(result, "getDuplicateGroups");
        assertEquals(1, groups.size());
        assertEquals(2, ((List<?>) call(groups.get(0), "getMembers")).size());
        assertEquals((long) payload.length, ((Number) call(groups.get(0),
                "getPotentialSavingsBytes")).longValue());
    }

    @Test public void differentBytesWithMatchingMetadataDoNotGroup() throws Exception {
        byte[] first = bytes(2048, 1), second = bytes(2048, 2);
        FakeReader reader = new FakeReader();
        reader.streams.put("content://media/external/1", new TrackingStream(first, 256, -1, null));
        reader.streams.put("content://media/external/2", new TrackingStream(second, 256, -1, null));
        Object result = scan(reader, Arrays.asList(
                item("1", "same.jpg", "image/jpeg", 2048),
                item("2", "same.jpg", "image/jpeg", 2048)),
                new AtomicBoolean(false), new AtomicInteger());
        assertTrue(((List<?>) call(result, "getDuplicateGroups")).isEmpty());
        assertEquals(0L, ((Number) call(result, "getPotentialSavingsBytes")).longValue());
    }

    @Test public void largeFilesAreReadInBoundedChunksAndNeverAsOneWholeArray() throws Exception {
        byte[] payload = bytes(4 * 1024 * 1024, 19);
        TrackingStream stream = new TrackingStream(payload, 4096, -1, null);
        FakeReader reader = new FakeReader();
        reader.streams.put("content://media/external/1", stream);
        Object result = scan(reader, Collections.singletonList(
                item("1", "large.bin", "image/jpeg", payload.length)),
                new AtomicBoolean(false), new AtomicInteger());
        assertEquals(sha256(payload), call(((List<?>) call(result, "getItemOutcomes")).get(0), "getSha256"));
        assertTrue(stream.largestRead <= CHUNK);
        assertTrue(stream.closed);
    }

    @Test public void emptyFilesAreValidAndTwoEmptyFilesCanGroup() throws Exception {
        FakeReader reader = new FakeReader();
        reader.streams.put("content://media/external/1", new TrackingStream(new byte[0], 16, -1, null));
        reader.streams.put("content://media/external/2", new TrackingStream(new byte[0], 16, -1, null));
        Object result = scan(reader, Arrays.asList(
                item("1", "empty-a.jpg", "image/jpeg", 0),
                item("2", "empty-b.jpg", "image/jpeg", 0)),
                new AtomicBoolean(false), new AtomicInteger());
        assertEquals(1, ((List<?>) call(result, "getDuplicateGroups")).size());
        assertEquals(0L, ((Number) call(result, "getPotentialSavingsBytes")).longValue());
    }

    @Test public void midStreamIoFailureHasNoPartialDigestAndOtherItemsContinue() throws Exception {
        byte[] payload = bytes(1000, 3);
        FakeReader reader = new FakeReader();
        TrackingStream broken = new TrackingStream(payload, 100, 250, null);
        reader.streams.put("content://media/external/1", broken);
        reader.streams.put("content://media/external/2", new TrackingStream(payload, 100, -1, null));
        reader.streams.put("content://media/external/3", new TrackingStream(payload, 100, -1, null));
        Object result = scan(reader, Arrays.asList(
                item("1", "broken.jpg", "image/jpeg", payload.length),
                item("2", "good-a.jpg", "image/jpeg", payload.length),
                item("3", "good-b.jpg", "image/jpeg", payload.length)),
                new AtomicBoolean(false), new AtomicInteger());
        List<?> outcomes = (List<?>) call(result, "getItemOutcomes");
        assertNull(call(outcomes.get(0), "getSha256"));
        assertEquals(1, ((List<?>) call(result, "getDuplicateGroups")).size());
        assertTrue(broken.closed);
    }

    @Test public void permissionDeniedIsTypedFailureWithoutDigest() throws Exception {
        FakeReader reader = new FakeReader();
        reader.runtimeFailures.put("content://media/external/1",
                new SecurityException("permission revoked"));
        Object result = scan(reader, Collections.singletonList(
                item("1", "private.jpg", "image/jpeg", 20)),
                new AtomicBoolean(false), new AtomicInteger());
        Object outcome = ((List<?>) call(result, "getItemOutcomes")).get(0);
        assertNull(call(outcome, "getSha256"));
        assertTrue(String.valueOf(call(outcome, "getStatus")).toUpperCase().contains("PERMISSION")
                || String.valueOf(call(outcome, "getStatus")).toUpperCase().contains("ACCESS"));
    }

    @Test public void cancellationClosesActiveStreamAndExcludesIncompleteItem() throws Exception {
        AtomicBoolean cancelled = new AtomicBoolean(false);
        byte[] payload = bytes(1024 * 1024, 9);
        TrackingStream stream = new TrackingStream(payload, 1024, -1, cancelled);
        FakeReader reader = new FakeReader();
        reader.streams.put("content://media/external/1", stream);
        Object result = scan(reader, Collections.singletonList(
                item("1", "cancel.jpg", "image/jpeg", payload.length)),
                cancelled, new AtomicInteger());
        Object outcome = ((List<?>) call(result, "getItemOutcomes")).get(0);
        assertNull(call(outcome, "getSha256"));
        assertTrue(stream.closed);
    }

    @Test public void progressIsReportedAndEverySuccessfulStreamCloses() throws Exception {
        byte[] payload = bytes(32768, 4);
        TrackingStream stream = new TrackingStream(payload, 512, -1, null);
        FakeReader reader = new FakeReader();
        reader.streams.put("content://media/external/1", stream);
        AtomicInteger callbacks = new AtomicInteger();
        scan(reader, Collections.singletonList(item("1", "progress.jpg", "image/jpeg", payload.length)),
                new AtomicBoolean(false), callbacks);
        assertTrue(callbacks.get() > 0);
        assertTrue(stream.closed);
    }

    @Test public void noDuplicateSavingsForEmptySingletonOrUniqueInputs() throws Exception {
        FakeReader reader = new FakeReader();
        Object empty = scan(reader, Collections.emptyList(), new AtomicBoolean(false), new AtomicInteger());
        assertTrue(((List<?>) call(empty, "getDuplicateGroups")).isEmpty());
        assertEquals(0L, ((Number) call(empty, "getPotentialSavingsBytes")).longValue());

        byte[] payload = bytes(8, 5);
        reader.streams.put("content://media/external/1", new TrackingStream(payload, 8, -1, null));
        Object singleton = scan(reader, Collections.singletonList(item("1", "one.jpg", "image/jpeg", 8)),
                new AtomicBoolean(false), new AtomicInteger());
        assertTrue(((List<?>) call(singleton, "getDuplicateGroups")).isEmpty());
        assertEquals(0L, ((Number) call(singleton, "getPotentialSavingsBytes")).longValue());
    }
}

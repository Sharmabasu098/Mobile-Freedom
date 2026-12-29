package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import java.io.*;
import java.lang.reflect.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.Test;

/** M14.5 behavioral contract tests. Fake content only; no Android/provider access. */
public final class M14ExactDuplicateDetectorBehaviorTest {
    private static final String BASE = "in.mobilefreedom.toolkit.";
    private static Class<?> type(String n) throws Exception { return Class.forName(BASE + n); }
    private static Object proxy(String n, InvocationHandler h) throws Exception {
        Class<?> t = type(n);
        return Proxy.newProxyInstance(t.getClassLoader(), new Class<?>[]{t}, h);
    }
    private static M14MediaItem item(String id, String name, String mime, long size) {
        return M14MediaItem.fromMediaStoreValues("content://media/external/" + id, name, mime, size, 123L);
    }
    private static String uri(String id) { return "content://media/external/" + id; }
    private static String hex(byte[] digest) {
        StringBuilder s = new StringBuilder();
        for (byte b : digest) s.append(String.format(Locale.ROOT, "%02x", b & 255));
        return s.toString();
    }

    /** Generates deterministic bytes without allocating a file-sized byte array. */
    private static final class GeneratedStream extends InputStream {
        final long length;
        final int seed;
        final int maxReturned;
        final long failAt;
        final AtomicBoolean cancelAfterFirstChunk;
        long position;
        int maxRequested;
        int maxReturnedObserved;
        boolean closed;
        boolean failOnClose;

        GeneratedStream(long length, int seed, int maxReturned, long failAt,
                AtomicBoolean cancelAfterFirstChunk) {
            this.length = length; this.seed = seed; this.maxReturned = maxReturned;
            this.failAt = failAt; this.cancelAfterFirstChunk = cancelAfterFirstChunk;
        }
        private int value(long p) { return (int)((p * 31L + seed) & 255); }
        @Override public int read() throws IOException {
            byte[] one = new byte[1];
            int n = read(one, 0, 1);
            return n < 0 ? -1 : one[0] & 255;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (closed) throw new IOException("read after close");
            maxRequested = Math.max(maxRequested, len);
            if (failAt >= 0 && position >= failAt) throw new IOException("synthetic read failure");
            if (position >= length) return -1;
            int n = (int)Math.min(Math.min((long)len, maxReturned), length - position);
            if (failAt >= 0) n = (int)Math.min(n, failAt - position);
            if (n <= 0) throw new IOException("synthetic read failure");
            for (int i = 0; i < n; i++) b[off+i] = (byte)value(position+i);
            position += n;
            maxReturnedObserved = Math.max(maxReturnedObserved, n);
            if (cancelAfterFirstChunk != null) cancelAfterFirstChunk.set(true);
            return n;
        }
        @Override public void close() throws IOException {
            closed = true;
            if (failOnClose) throw new IOException("synthetic close failure");
        }
    }

    private static final class FakeReader implements InvocationHandler {
        final Map<String, InputStream> streams = new HashMap<>();
        final Map<String, Throwable> failures = new HashMap<>();
        final List<String> opened = new ArrayList<>();
        Object asProxy() throws Exception { return proxy("M14ContentReader", this); }
        @Override public Object invoke(Object p, Method m, Object[] a) throws Throwable {
            if (m.getDeclaringClass() == Object.class) {
                if ("toString".equals(m.getName())) return "FakeReader";
                if ("hashCode".equals(m.getName())) return System.identityHashCode(p);
                if ("equals".equals(m.getName())) return p == a[0];
            }
            if (!"open".equals(m.getName()) || a == null || a.length != 1)
                throw new AssertionError("Reader API must expose only open(String)");
            String u = (String)a[0]; opened.add(u);
            Throwable failure = failures.get(u);
            if (failure != null) throw failure;
            return streams.get(u);
        }
    }
    private static Object cancellation(AtomicBoolean value) throws Exception {
        return proxy("M14ScanCancellation", (p,m,a) -> "isCancelled".equals(m.getName()) && value.get());
    }
    private static final class Progress implements InvocationHandler {
        final List<long[]> calls = new ArrayList<>();
        @Override public Object invoke(Object p, Method m, Object[] a) {
            if (m.getDeclaringClass() == Object.class) {
                if ("toString".equals(m.getName())) return "Progress";
                if ("hashCode".equals(m.getName())) return System.identityHashCode(p);
                if ("equals".equals(m.getName())) return p == a[0];
            }
            if ("onProgress".equals(m.getName())) {
                long bytes = ((Number)a[0]).longValue();
                long total = ((Number)a[1]).longValue();
                int done = ((Number)a[2]).intValue();
                int count = ((Number)a[3]).intValue();
                calls.add(new long[]{bytes,total,done,count});
            }
            return null;
        }
        Object asProxy() throws Exception {
            return proxy("M14ScanProgressListener", this);
        }
    }
    private static Object scan(FakeReader reader, List<M14MediaItem> items,
            AtomicBoolean cancelled, Progress progress) throws Exception {
        Object detector = type("M14ExactDuplicateDetector")
                .getConstructor(type("M14ContentReader")).newInstance(reader.asProxy());
        return type("M14ExactDuplicateDetector")
                .getMethod("scan", List.class, type("M14ScanCancellation"), type("M14ScanProgressListener"))
                .invoke(detector, items, cancellation(cancelled), progress.asProxy());
    }
    private static Object get(Object target, String name) throws Exception {
        return target.getClass().getMethod(name).invoke(target);
    }
    private static String expectedGeneratedHash(long length, int seed) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[4096];
        long pos = 0;
        while (pos < length) {
            int n = (int)Math.min(buffer.length, length-pos);
            for (int i=0;i<n;i++) buffer[i]=(byte)(((pos+i)*31L+seed)&255);
            md.update(buffer,0,n); pos += n;
        }
        return hex(md.digest());
    }
    private static Object outcome(Object result, int i) throws Exception {
        return ((List<?>)get(result,"getItemOutcomes")).get(i);
    }
    private static String status(Object outcome) throws Exception {
        return String.valueOf(get(outcome,"getStatus"));
    }
    private static void assertNoDigest(Object outcome) throws Exception {
        assertNull(get(outcome,"getSha256"));
    }

    @Test public void knownSha256VectorAndLowercaseCanonicalDigest() throws Exception {
        FakeReader r = new FakeReader();
        r.streams.put(uri("1"), new ByteArrayInputStream("abc".getBytes("UTF-8")));
        Object result = scan(r, Collections.singletonList(item("1","a.jpg","image/jpeg",3)),
                new AtomicBoolean(false), new Progress());
        String digest = (String)get(outcome(result,0),"getSha256");
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", digest);
        assertEquals(64,digest.length()); assertEquals(digest.toLowerCase(Locale.ROOT),digest);
    }

    @Test public void largeGeneratedFileUsesBoundedRequestedBufferAndCompleteHash() throws Exception {
        long size = 32L * 1024L * 1024L;
        GeneratedStream stream = new GeneratedStream(size,19,4096,-1,null);
        FakeReader r = new FakeReader(); r.streams.put(uri("1"),stream);
        Object result = scan(r,Collections.singletonList(item("1","large.bin","image/jpeg",size)),
                new AtomicBoolean(false),new Progress());
        assertEquals(expectedGeneratedHash(size,19),get(outcome(result,0),"getSha256"));
        assertTrue("requested buffer must be <= 8192",stream.maxRequested <= 8192);
        assertTrue(stream.maxReturnedObserved <= 8192);
        assertEquals(size,stream.position); assertTrue(stream.closed);
    }

    @Test public void identicalContentGroupsAcrossNamesAndMimeTypes() throws Exception {
        FakeReader r = new FakeReader();
        r.streams.put(uri("2"),new GeneratedStream(4097,7,127,-1,null));
        r.streams.put(uri("1"),new GeneratedStream(4097,7,113,-1,null));
        Object result=scan(r,Arrays.asList(item("2","renamed.mp4","video/mp4",4097),
                item("1","photo.jpg","image/jpeg",4097)),new AtomicBoolean(false),new Progress());
        List<?> groups=(List<?>)get(result,"getDuplicateGroups");
        assertEquals(1,groups.size()); assertEquals(2,((List<?>)get(groups.get(0),"getMembers")).size());
        assertEquals(4097L,((Number)get(groups.get(0),"getPotentialSavingsBytes")).longValue());
        List<?> members=(List<?>)get(groups.get(0),"getMembers");
        assertEquals(uri("1"),((M14MediaItem)members.get(0)).getContentUri());
    }

    @Test public void sameMetadataButDifferentBytesDoNotGroup() throws Exception {
        FakeReader r=new FakeReader();
        r.streams.put(uri("1"),new GeneratedStream(2048,1,256,-1,null));
        r.streams.put(uri("2"),new GeneratedStream(2048,2,256,-1,null));
        Object result=scan(r,Arrays.asList(item("1","same.jpg","image/jpeg",2048),
                item("2","same.jpg","image/jpeg",2048)),new AtomicBoolean(false),new Progress());
        assertTrue(((List<?>)get(result,"getDuplicateGroups")).isEmpty());
        assertEquals(0L,((Number)get(result,"getPotentialSavingsBytes")).longValue());
    }

    @Test public void emptyFilesAreValidAndMayGroupWithZeroSavings() throws Exception {
        FakeReader r=new FakeReader();
        r.streams.put(uri("1"),new ByteArrayInputStream(new byte[0]));
        r.streams.put(uri("2"),new ByteArrayInputStream(new byte[0]));
        Object result=scan(r,Arrays.asList(item("1","a.jpg","image/jpeg",0),item("2","b.jpg","image/jpeg",0)),
                new AtomicBoolean(false),new Progress());
        assertEquals(1,((List<?>)get(result,"getDuplicateGroups")).size());
        assertEquals(0L,((Number)get(result,"getPotentialSavingsBytes")).longValue());
    }

    @Test public void midStreamIoFailureHasNoDigestAndLaterItemsStillGroup() throws Exception {
        FakeReader r=new FakeReader();
        GeneratedStream broken=new GeneratedStream(1000,3,100,250,null);
        r.streams.put(uri("1"),broken);
        r.streams.put(uri("2"),new GeneratedStream(1000,3,100,-1,null));
        r.streams.put(uri("3"),new GeneratedStream(1000,3,100,-1,null));
        Object result=scan(r,Arrays.asList(item("1","bad.jpg","image/jpeg",1000),
                item("2","good-a.jpg","image/jpeg",1000),item("3","good-b.jpg","image/jpeg",1000)),
                new AtomicBoolean(false),new Progress());
        assertNoDigest(outcome(result,0)); assertEquals("IO_FAILURE",status(outcome(result,0)));
        assertEquals(1,((List<?>)get(result,"getDuplicateGroups")).size()); assertTrue(broken.closed);
    }

    @Test public void permissionMissingIoAndProviderRuntimeFailuresAreDistinct() throws Exception {
        FakeReader r=new FakeReader();
        r.failures.put(uri("1"),new SecurityException("revoked"));
        r.failures.put(uri("2"),new FileNotFoundException("gone"));
        r.failures.put(uri("3"),new IOException("read failed"));
        r.failures.put(uri("4"),new IllegalStateException("provider failed"));
        r.streams.put(uri("5"),new GeneratedStream(9,1,9,-1,null));
        Object result=scan(r,Arrays.asList(item("1","1.jpg","image/jpeg",1),item("2","2.jpg","image/jpeg",1),
                item("3","3.jpg","image/jpeg",1),item("4","4.jpg","image/jpeg",1),
                item("5","5.jpg","image/jpeg",9)),new AtomicBoolean(false),new Progress());
        assertEquals("PERMISSION_DENIED",status(outcome(result,0)));
        assertEquals("ITEM_UNAVAILABLE",status(outcome(result,1)));
        assertEquals("IO_FAILURE",status(outcome(result,2)));
        assertEquals("IO_FAILURE",status(outcome(result,3)));
        for(int i=0;i<4;i++) assertNoDigest(outcome(result,i));
        assertEquals("SUCCESS",status(outcome(result,4)));
    }

    @Test public void nullStreamIsUnavailableNotEmptySuccess() throws Exception {
        FakeReader r=new FakeReader(); r.streams.put(uri("1"),null);
        Object result=scan(r,Collections.singletonList(item("1","missing.jpg","image/jpeg",0)),
                new AtomicBoolean(false),new Progress());
        assertEquals("ITEM_UNAVAILABLE",status(outcome(result,0))); assertNoDigest(outcome(result,0));
    }

    @Test public void cancellationClosesCurrentStreamAndDoesNotOpenNextItem() throws Exception {
        AtomicBoolean cancelled=new AtomicBoolean(false);
        GeneratedStream active=new GeneratedStream(1024*1024,9,1024,-1,cancelled);
        FakeReader r=new FakeReader(); r.streams.put(uri("1"),active);
        r.streams.put(uri("2"),new GeneratedStream(4,2,4,-1,null));
        Object result=scan(r,Arrays.asList(item("1","cancel.jpg","image/jpeg",1024*1024),
                item("2","must-not-open.jpg","image/jpeg",4)),cancelled,new Progress());
        assertTrue(active.closed); assertNoDigest(outcome(result,0));
        assertEquals("CANCELLED",status(outcome(result,0)));
        assertTrue((Boolean)get(result,"isCancelled"));
        assertEquals(Collections.singletonList(uri("1")),r.opened);
    }

    @Test public void cancellationBeforeFirstItemDoesNotOpenAnyStream() throws Exception {
        AtomicBoolean cancelled=new AtomicBoolean(true);
        FakeReader r=new FakeReader();
        Object result=scan(r,Collections.singletonList(item("1","x.jpg","image/jpeg",1)),
                cancelled,new Progress());
        assertTrue(r.opened.isEmpty()); assertTrue((Boolean)get(result,"isCancelled"));
        assertEquals("CANCELLED",status(outcome(result,0))); assertNoDigest(outcome(result,0));
    }

    @Test public void closeFailureInvalidatesDigestEvenAfterEof() throws Exception {
        GeneratedStream stream=new GeneratedStream(32,1,8,-1,null); stream.failOnClose=true;
        FakeReader r=new FakeReader(); r.streams.put(uri("1"),stream);
        Object result=scan(r,Collections.singletonList(item("1","close.jpg","image/jpeg",32)),
                new AtomicBoolean(false),new Progress());
        assertTrue(stream.closed); assertEquals("IO_FAILURE",status(outcome(result,0)));
        assertNoDigest(outcome(result,0));
    }

    @Test public void progressIsMonotonicBoundedAndReportsItemCounts() throws Exception {
        FakeReader r=new FakeReader();
        r.streams.put(uri("1"),new GeneratedStream(10000,1,512,-1,null));
        r.streams.put(uri("2"),new GeneratedStream(20000,2,512,-1,null));
        Progress p=new Progress();
        scan(r,Arrays.asList(item("1","a.jpg","image/jpeg",10000),item("2","b.jpg","image/jpeg",20000)),
                new AtomicBoolean(false),p);
        assertFalse(p.calls.isEmpty());
        long previous=-1; int previousDone=0;
        for(long[] c:p.calls) {
            assertTrue(c[0]>=0 && c[0]<=30000); assertTrue(c[0]>=previous);
            assertEquals(30000L,c[1]); assertTrue(c[2]>=previousDone && c[2]<=2); assertEquals(2L,c[3]);
            previous=c[0]; previousDone=(int)c[2];
        }
    }

    @Test public void threeMembersAndMultipleGroupsHaveCorrectSavingsAndStableOrdering() throws Exception {
        FakeReader r=new FakeReader();
        for(String id:Arrays.asList("3","1","2")) r.streams.put(uri(id),new GeneratedStream(100,5,64,-1,null));
        for(String id:Arrays.asList("6","4","5")) r.streams.put(uri(id),new GeneratedStream(50,8,64,-1,null));
        Object result=scan(r,Arrays.asList(item("6","f","video/mp4",50),item("3","c","image/jpeg",100),
                item("5","e","video/mp4",50),item("1","a","image/jpeg",100),item("4","d","video/mp4",50),
                item("2","b","image/jpeg",100)),new AtomicBoolean(false),new Progress());
        List<?> groups=(List<?>)get(result,"getDuplicateGroups"); assertEquals(2,groups.size());
        String previous=""; long savings=0;
        for(Object g:groups) {
            String digest=(String)get(g,"getSha256"); assertTrue(digest.compareTo(previous)>=0); previous=digest;
            List<?> members=(List<?>)get(g,"getMembers"); String last="";
            for(Object m:members) { String u=((M14MediaItem)m).getContentUri(); assertTrue(u.compareTo(last)>=0); last=u; }
            savings+=((Number)get(g,"getPotentialSavingsBytes")).longValue();
        }
        assertEquals(300L,savings); assertEquals(savings,((Number)get(result,"getPotentialSavingsBytes")).longValue());
    }

    @Test public void emptySingletonAndUniqueInputsHaveNoGroupsOrSavings() throws Exception {
        FakeReader r=new FakeReader();
        Object empty=scan(r,Collections.emptyList(),new AtomicBoolean(false),new Progress());
        assertTrue(((List<?>)get(empty,"getDuplicateGroups")).isEmpty());
        assertEquals(0L,((Number)get(empty,"getPotentialSavingsBytes")).longValue());
        r.streams.put(uri("1"),new GeneratedStream(8,1,8,-1,null));
        Object one=scan(r,Collections.singletonList(item("1","one.jpg","image/jpeg",8)),
                new AtomicBoolean(false),new Progress());
        assertTrue(((List<?>)get(one,"getDuplicateGroups")).isEmpty());
        assertEquals(0L,((Number)get(one,"getPotentialSavingsBytes")).longValue());
    }
    @Test public void resultCollectionsAreActuallyImmutable() throws Exception {
        FakeReader r=new FakeReader();
        Object result=scan(r,Collections.emptyList(),new AtomicBoolean(false),new Progress());
        List<?> groups=(List<?>)get(result,"getDuplicateGroups");
        List<?> outcomes=(List<?>)get(result,"getItemOutcomes");
        try { ((List)groups).clear(); fail("groups must be immutable"); }
        catch (UnsupportedOperationException expected) { }
        try { ((List)outcomes).clear(); fail("outcomes must be immutable"); }
        catch (UnsupportedOperationException expected) { }
    }

    @Test public void nullReaderAndNullItemsAreRejected() throws Exception {
        try {
            type("M14ExactDuplicateDetector").getConstructor(type("M14ContentReader")).newInstance(new Object[]{null});
            fail("null reader must be rejected");
        } catch (InvocationTargetException expected) {
            assertTrue(expected.getCause() instanceof IllegalArgumentException);
        }
        FakeReader r=new FakeReader();
        Object detector=type("M14ExactDuplicateDetector")
                .getConstructor(type("M14ContentReader")).newInstance(r.asProxy());
        try {
            type("M14ExactDuplicateDetector").getMethod("scan",List.class,
                    type("M14ScanCancellation"),type("M14ScanProgressListener"))
                    .invoke(detector,null,null,null);
            fail("null item list must be rejected");
        } catch (InvocationTargetException expected) {
            assertTrue(expected.getCause() instanceof IllegalArgumentException);
        }
    }

    @Test public void nullCancellationAndProgressListenersUseSafeDefaults() throws Exception {
        FakeReader r=new FakeReader();
        r.streams.put(uri("1"),new GeneratedStream(16,3,8,-1,null));
        Object detector=type("M14ExactDuplicateDetector")
                .getConstructor(type("M14ContentReader")).newInstance(r.asProxy());
        Object result=type("M14ExactDuplicateDetector")
                .getMethod("scan",List.class,type("M14ScanCancellation"),type("M14ScanProgressListener"))
                .invoke(detector,Collections.singletonList(item("1","x.jpg","image/jpeg",16)),null,null);
        assertEquals("SUCCESS",status(outcome(result,0)));
    }

}

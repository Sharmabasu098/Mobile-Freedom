package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.atomic.AtomicBoolean;

/** Android framework integration tests for the read-only ContentResolver adapter. */
@RunWith(AndroidJUnit4.class)
public final class M14AndroidContentResolverReaderInstrumentedTest {
    private static final String AUTHORITY = "in.mobilefreedom.toolkit.m14test";
    private static final String URI = "content://" + AUTHORITY + "/item/1";

    /** Provider is registered only in the instrumentation APK manifest. */
    public static final class ControlledProvider extends ContentProvider {
        static final int MODE_STREAM = 0;
        static final int MODE_DENIED = 1;
        static final int MODE_MISSING = 2;
        static volatile int mode = MODE_STREAM;
        static volatile long streamLength = 0L;
        static volatile AtomicBoolean writerClosed = new AtomicBoolean(false);

        @Override public boolean onCreate() { return true; }
        @Override public String getType(Uri uri) { return "application/octet-stream"; }
        @Override public Cursor query(Uri uri, String[] p, String s, String[] a, String o) { return null; }
        @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException("read-only test provider"); }
        @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException("read-only test provider"); }
        @Override public int update(Uri uri, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException("read-only test provider"); }

        @Override public ParcelFileDescriptor openFile(Uri uri, String accessMode) throws FileNotFoundException {
            if (!"r".equals(accessMode)) throw new FileNotFoundException("write mode is not supported");
            if (mode == MODE_DENIED) throw new SecurityException("synthetic permission revoked");
            if (mode == MODE_MISSING) throw new FileNotFoundException("synthetic MediaStore item missing");
            try {
                ParcelFileDescriptor[] pipe = ParcelFileDescriptor.createPipe();
                final long length = streamLength;
                final ParcelFileDescriptor writeEnd = pipe[1];
                new Thread(() -> {
                    byte[] block = new byte[8192];
                    long remaining = length;
                    try (OutputStream out = new ParcelFileDescriptor.AutoCloseOutputStream(writeEnd)) {
                        while (remaining > 0) {
                            int count = (int)Math.min(block.length, remaining);
                            for (int i = 0; i < count; i++) block[i] = (byte)((i * 17 + 31) & 255);
                            out.write(block, 0, count);
                            remaining -= count;
                        }
                    } catch (IOException ignored) {
                        // Reader cancellation closes the pipe; expected.
                    } finally {
                        writerClosed.set(true);
                    }
                }, "m14-test-content-writer").start();
                return pipe[0];
            } catch (IOException error) {
                throw new FileNotFoundException(error.toString());
            }
        }
    }

    private M14AndroidContentResolverReader reader() {
        return new M14AndroidContentResolverReader(
                InstrumentationRegistry.getInstrumentation().getContext().getContentResolver());
    }

    private void reset(int mode, long length) {
        ControlledProvider.mode = mode;
        ControlledProvider.streamLength = length;
        ControlledProvider.writerClosed = new AtomicBoolean(false);
    }

    @Test public void adapterRejectsNullResolverAndNonContentUri() throws Exception {
        try { new M14AndroidContentResolverReader(null); fail("null resolver must fail"); }
        catch (IllegalArgumentException expected) { }
        try { reader().open("file:///tmp/not-content"); fail("non-content URI must fail"); }
        catch (IllegalArgumentException expected) { }
    }

    @Test public void permissionDeniedAndRevokedAccessArePropagated() throws Exception {
        reset(ControlledProvider.MODE_DENIED, 0);
        try { reader().open(URI); fail("permission denial must propagate"); }
        catch (SecurityException expected) { assertTrue(expected.getMessage().contains("revoked")); }
    }

    @Test public void missingContentItemIsReportedAsFileNotFound() throws Exception {
        reset(ControlledProvider.MODE_MISSING, 0);
        try { reader().open(URI); fail("missing item must propagate"); }
        catch (FileNotFoundException expected) { assertTrue(expected.getMessage().contains("missing")); }
    }

    @Test public void largeContentStreamsWithoutMaterializingWholeFile() throws Exception {
        reset(ControlledProvider.MODE_STREAM, 24L * 1024L * 1024L);
        try (InputStream input = reader().open(URI)) {
            byte[] buffer = new byte[8192];
            long total = 0L;
            int count;
            while ((count = input.read(buffer)) != -1) total += count;
            assertEquals(24L * 1024L * 1024L, total);
        }
        assertTrue(ControlledProvider.writerClosed.get());
    }

    @Test public void earlyCloseCancelsPipeProducerAndClosesReaderStream() throws Exception {
        reset(ControlledProvider.MODE_STREAM, 128L * 1024L * 1024L);
        InputStream input = reader().open(URI);
        assertTrue(input.read() >= 0);
        input.close();
        long deadline = android.os.SystemClock.elapsedRealtime() + 3000L;
        while (!ControlledProvider.writerClosed.get()
                && android.os.SystemClock.elapsedRealtime() < deadline) Thread.sleep(20L);
        assertTrue("producer must observe closed pipe", ControlledProvider.writerClosed.get());
    }
}

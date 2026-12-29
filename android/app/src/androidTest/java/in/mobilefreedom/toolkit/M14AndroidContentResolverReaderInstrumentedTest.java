package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.test.mock.MockContentResolver;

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

    private static final class ControlledProvider extends ContentProvider {
        static final int MODE_STREAM = 0;
        static final int MODE_DENIED = 1;
        static final int MODE_MISSING = 2;
        volatile int mode = MODE_STREAM;
        volatile long streamLength = 0L;
        volatile AtomicBoolean writerClosed = new AtomicBoolean(false);

        @Override public boolean onCreate() { return true; }
        @Override public String getType(Uri uri) { return "application/octet-stream"; }
        @Override public Cursor query(Uri uri, String[] p, String s, String[] a, String o) { return null; }
        @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException("read-only test provider"); }
        @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException("read-only test provider"); }
        @Override public int update(Uri uri, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException("read-only test provider"); }

        @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
            if (!"r".equals(mode)) throw new FileNotFoundException("write mode is not supported");
            if (this.mode == MODE_DENIED) throw new SecurityException("synthetic permission revoked");
            if (this.mode == MODE_MISSING) throw new FileNotFoundException("synthetic MediaStore item missing");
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
                        // Reader cancellation closes the pipe; this is expected.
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

    private static final class Fixture {
        final MockContentResolver resolver;
        final ControlledProvider provider;
        final M14AndroidContentResolverReader reader;
        Fixture() {
            resolver = new MockContentResolver();
            provider = new ControlledProvider();
            provider.attachInfo(InstrumentationRegistry.getInstrumentation().getTargetContext(),
                    new android.content.pm.ProviderInfo() {{ authority = AUTHORITY; exported = false; }});
            resolver.addProvider(AUTHORITY, provider);
            reader = new M14AndroidContentResolverReader(resolver);
        }
        String uri() { return "content://" + AUTHORITY + "/item/1"; }
    }

    @Test public void adapterRejectsNullResolverAndNonContentUri() {
        try { new M14AndroidContentResolverReader(null); fail("null resolver must fail"); }
        catch (IllegalArgumentException expected) { }
        Fixture f = new Fixture();
        try { f.reader.open("file:///tmp/not-content"); fail("non-content URI must fail"); }
        catch (IllegalArgumentException expected) { }
    }

    @Test public void permissionDeniedIsPropagatedWithoutDigestingPartialContent() throws Exception {
        Fixture f = new Fixture();
        f.provider.mode = ControlledProvider.MODE_DENIED;
        try { f.reader.open(f.uri()); fail("permission denial must propagate"); }
        catch (SecurityException expected) { assertTrue(expected.getMessage().contains("revoked")); }
    }

    @Test public void missingContentItemIsReportedAsFileNotFound() throws Exception {
        Fixture f = new Fixture();
        f.provider.mode = ControlledProvider.MODE_MISSING;
        try { f.reader.open(f.uri()); fail("missing item must propagate"); }
        catch (FileNotFoundException expected) { assertTrue(expected.getMessage().contains("missing")); }
    }

    @Test public void largeContentStreamsWithoutMaterializingWholeFile() throws Exception {
        Fixture f = new Fixture();
        f.provider.streamLength = 24L * 1024L * 1024L;
        try (InputStream input = f.reader.open(f.uri())) {
            byte[] buffer = new byte[8192];
            long total = 0L;
            int count;
            while ((count = input.read(buffer)) != -1) total += count;
            assertEquals(24L * 1024L * 1024L, total);
        }
        assertTrue(f.provider.writerClosed.get());
    }

    @Test public void earlyCloseCancelsPipeProducerAndClosesReaderStream() throws Exception {
        Fixture f = new Fixture();
        f.provider.streamLength = 128L * 1024L * 1024L;
        InputStream input = f.reader.open(f.uri());
        assertTrue(input.read() >= 0);
        input.close();
        // Pipe closure is asynchronous; allow the producer to observe cancellation.
        long deadline = android.os.SystemClock.elapsedRealtime() + 3000L;
        while (!f.provider.writerClosed.get() && android.os.SystemClock.elapsedRealtime() < deadline) {
            Thread.sleep(20L);
        }
        assertTrue("producer must observe closed pipe", f.provider.writerClosed.get());
    }

    @Test public void missingMediaStoreItemIsNotTreatedAsEmptyFile() throws Exception {
        Uri missing = MediaStore.Images.Media.EXTERNAL_CONTENT_URI.buildUpon()
                .appendPath("987654321012345678").build();
        try {
            InstrumentationRegistry.getInstrumentation().getTargetContext()
                    .getContentResolver().openInputStream(missing);
            fail("nonexistent MediaStore row must not open");
        } catch (FileNotFoundException | SecurityException expected) {
            // Either no row exists or platform access policy denies the synthetic ID.
        }
    }
}

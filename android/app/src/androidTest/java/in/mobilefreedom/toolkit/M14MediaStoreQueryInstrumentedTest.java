package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.provider.BaseColumns;
import android.provider.MediaStore;

import androidx.test.ext.junit.runners.AndroidJUnit4;

import java.lang.reflect.Constructor;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.List;

import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * M14.3 query contracts. Report capture validation run: keep this test suite isolated.
 * Reflection keeps this test source compilable before
 * M14MediaStoreQuery exists. A dynamic proxy supplies its top-level M14MediaStoreQueryClient contract;
 * MatrixCursor provides in-memory rows only, never user media.
 */
@RunWith(AndroidJUnit4.class)
public final class M14MediaStoreQueryInstrumentedTest {
    private static final String[] PROJECTION = {
            BaseColumns._ID,
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.MIME_TYPE,
            MediaStore.MediaColumns.SIZE,
            MediaStore.MediaColumns.DATE_MODIFIED
    };

    private static final class Fixture implements InvocationHandler {
        Cursor cursor;
        Uri lastUri;
        String[] lastProjection;
        boolean queried;
        RuntimeException queryFailure;
        final Object client;

        Fixture() throws Exception {
            Class<?> clientType = Class.forName(
                    "in.mobilefreedom.toolkit.M14MediaStoreQueryClient");
            client = Proxy.newProxyInstance(clientType.getClassLoader(),
                    new Class<?>[] {clientType}, this);
        }

        @Override
        public Object invoke(Object proxy, Method method, Object[] args) {
            if ("query".equals(method.getName())) {
                queried = true;
                if (queryFailure != null) throw queryFailure;
                lastUri = (Uri) args[0];
                lastProjection = args[1] == null ? null : ((String[]) args[1]).clone();
                return cursor;
            }
            if ("toString".equals(method.getName())) return "M14 test query client";
            if ("hashCode".equals(method.getName())) return System.identityHashCode(proxy);
            if ("equals".equals(method.getName())) return proxy == args[0];
            throw new UnsupportedOperationException("Unexpected query client method: " + method);
        }

        void rows(Object[][] values) {
            MatrixCursor matrix = new MatrixCursor(PROJECTION);
            for (Object[] row : values) matrix.addRow(row);
            cursor = matrix;
        }

        void empty() { rows(new Object[0][]); }

        void columns(String[] columns, Object[] row) {
            MatrixCursor matrix = new MatrixCursor(columns);
            if (row != null) matrix.addRow(row);
            cursor = matrix;
        }

        Object queryObject() throws Exception {
            Class<?> type = Class.forName("in.mobilefreedom.toolkit.M14MediaStoreQuery");
            Class<?> clientType = Class.forName(
                    "in.mobilefreedom.toolkit.M14MediaStoreQueryClient");
            Constructor<?> constructor = type.getConstructor(clientType);
            return constructor.newInstance(client);
        }
    }

    private List<M14MediaItem> invokeQuery(Fixture fixture, String methodName) throws Exception {
        Object target = fixture.queryObject();
        Method method = target.getClass().getMethod(methodName);
        try {
            @SuppressWarnings("unchecked")
            List<M14MediaItem> result = (List<M14MediaItem>) method.invoke(target);
            return result;
        } catch (InvocationTargetException error) {
            throw new AssertionError("Query method threw", error.getCause());
        }
    }

    @Test
    public void queriesImagesFromImagesCollectionAndMapsMetadata() throws Exception {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, "photo.jpg", "image/jpeg", 2048L, 1700000000L}});
        List<M14MediaItem> items = invokeQuery(f, "queryImages");
        assertEquals(1, items.size());
        assertEquals(M14MediaItem.MediaKind.IMAGE, items.get(0).getMediaKind());
        assertEquals("photo.jpg", items.get(0).getDisplayName());
        assertEquals(2048L, items.get(0).getSizeBytes());
        assertEquals(Uri.withAppendedPath(
                MediaStore.Images.Media.EXTERNAL_CONTENT_URI, "12").toString(),
                items.get(0).getContentUri());
        assertEquals(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, f.lastUri);
        assertArrayEquals(PROJECTION, f.lastProjection);
    }

    @Test
    public void queriesVideosFromVideosCollectionAndMapsMetadata() throws Exception {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{7L, "clip.mp4", "video/mp4", 4096L, 1700000001L}});
        List<M14MediaItem> items = invokeQuery(f, "queryVideos");
        assertEquals(1, items.size());
        assertEquals(M14MediaItem.MediaKind.VIDEO, items.get(0).getMediaKind());
        assertEquals(Uri.withAppendedPath(
                MediaStore.Video.Media.EXTERNAL_CONTENT_URI, "7").toString(),
                items.get(0).getContentUri());
        assertEquals(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, f.lastUri);
    }

    @Test
    public void nullQueryClientIsRejected() throws Exception {
        Class<?> type = Class.forName("in.mobilefreedom.toolkit.M14MediaStoreQuery");
        Class<?> clientType = Class.forName(
                "in.mobilefreedom.toolkit.M14MediaStoreQueryClient");
        Constructor<?> constructor = type.getConstructor(clientType);
        try {
            constructor.newInstance(new Object[] {null});
            fail("null query client must be rejected");
        } catch (InvocationTargetException expected) {
            assertTrue(expected.getCause() instanceof IllegalArgumentException);
        }
    }

    @Test
    public void nullCursorReturnsEmptyList() throws Exception {
        Fixture f = new Fixture();
        f.cursor = null;
        assertTrue(invokeQuery(f, "queryImages").isEmpty());
    }

    @Test
    public void emptyCursorReturnsEmptyList() throws Exception {
        Fixture f = new Fixture();
        f.empty();
        assertTrue(invokeQuery(f, "queryVideos").isEmpty());
    }

    @Test
    public void skipsRowsWithInvalidRequiredMetadata() throws Exception {
        Fixture f = new Fixture();
        f.rows(new Object[][] {
                {1L, "good.jpg", "image/jpeg", 10L, 1L},
                {2L, "bad.jpg", "image/jpeg", -1L, 1L},
                {3L, " ", "image/jpeg", 10L, 1L},
                {4L, "bad.txt", "text/plain", 10L, 1L}
        });
        List<M14MediaItem> items = invokeQuery(f, "queryImages");
        assertEquals(1, items.size());
        assertEquals("good.jpg", items.get(0).getDisplayName());
    }

    @Test
    public void closesCursorAfterSuccessfulQuery() throws Exception {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, "photo.jpg", "image/jpeg", 2048L, 1L}});
        Cursor cursor = f.cursor;
        invokeQuery(f, "queryImages");
        assertTrue(cursor.isClosed());
    }

    @Test
    public void closesCursorWhenRowsAreSkipped() throws Exception {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, " ", "image/jpeg", 2048L, 1L}});
        Cursor cursor = f.cursor;
        assertTrue(invokeQuery(f, "queryImages").isEmpty());
        assertTrue("cursor must be closed after skipped rows", cursor.isClosed());
    }

    @Test
    public void queryUsesOnlyReadOperation() throws Exception {
        Fixture f = new Fixture();
        f.empty();
        invokeQuery(f, "queryImages");
        assertTrue(f.queried);
    }

    @Test
    public void skipsRowsWithNullRequiredMetadata() throws Exception {
        Fixture f = new Fixture();
        f.rows(new Object[][] {
                {1L, "good.jpg", "image/jpeg", 10L, 1L},
                {2L, null, "image/jpeg", 10L, 1L},
                {3L, "missing-mime.jpg", null, 10L, 1L},
                {4L, "negative-time.jpg", "image/jpeg", 10L, -1L}
        });
        List<M14MediaItem> items = invokeQuery(f, "queryImages");
        assertEquals(1, items.size());
        assertEquals("good.jpg", items.get(0).getDisplayName());
    }

    @Test
    public void missingRequiredCursorColumnFailsClearly() throws Exception {
        Fixture f = new Fixture();
        f.columns(new String[] {BaseColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME},
                new Object[] {1L, "photo.jpg"});
        try {
            invokeQuery(f, "queryImages");
            fail("missing projected column must not be silently accepted");
        } catch (AssertionError expected) {
            assertNotNull(expected.getCause());
            assertTrue(expected.getCause() instanceof IllegalArgumentException
                    || expected.getCause() instanceof IllegalStateException);
        }
    }

    @Test
    public void providerSecurityExceptionIsPropagated() throws Exception {
        Fixture f = new Fixture();
        f.queryFailure = new SecurityException("Media access denied");
        try {
            invokeQuery(f, "queryImages");
            fail("permission errors must remain visible to caller");
        } catch (AssertionError expected) {
            assertTrue(expected.getCause() instanceof SecurityException);
        }
    }

    @Test
    public void providerRuntimeFailureIsPropagated() throws Exception {
        Fixture f = new Fixture();
        f.queryFailure = new IllegalStateException("Media provider unavailable");
        try {
            invokeQuery(f, "queryVideos");
            fail("provider errors must remain visible to caller");
        } catch (AssertionError expected) {
            assertTrue(expected.getCause() instanceof IllegalStateException);
            assertEquals("Media provider unavailable", expected.getCause().getMessage());
        }
    }

}

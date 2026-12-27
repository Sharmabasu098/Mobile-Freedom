package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.database.Cursor;
import android.database.MatrixCursor;
import android.content.ContentResolver;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.pm.ProviderInfo;
import android.net.Uri;
import android.provider.BaseColumns;
import android.provider.MediaStore;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.mock.MockContentResolver;

import java.util.List;

import org.junit.Test;
import org.junit.runner.RunWith;
import java.lang.reflect.Constructor;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

/**
 * M14.3 MediaStore query contracts.
 *
 * M14MediaStoreQuery accepts an injectable QueryClient whose query(Uri, projection)
 * method returns a Cursor. Production will adapt ContentResolver to this seam; tests
 * use an in-memory MatrixCursor and never access the user's media library.
 *
 * queryImages/queryVideos select only their matching MediaStore collection and map
 * _ID, DISPLAY_NAME, MIME_TYPE, SIZE and DATE_MODIFIED into immutable M14MediaItem
 * snapshots. Null client is rejected. Null cursor and empty cursor yield empty lists.
 * Invalid rows are skipped. Any returned cursor is closed, including when rows are
 * skipped or row mapping fails. The query seam exposes no write operation.
 */
@RunWith(AndroidJUnit4.class)
public final class M14MediaStoreQueryInstrumentedTest {
    private static final String[] PROJECTION = new String[] {
            BaseColumns._ID,
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.MIME_TYPE,
            MediaStore.MediaColumns.SIZE,
            MediaStore.MediaColumns.DATE_MODIFIED
    };

    private static final class FakeMediaProvider extends ContentProvider {
        MatrixCursor cursor;
        Uri lastUri;
        String[] lastProjection;
        boolean queried;

        @Override
        public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
            queried = true;
            lastUri = uri;
            lastProjection = projection == null ? null : projection.clone();
            return cursor;
        }
        @Override public boolean onCreate() { return true; }
        @Override public String getType(Uri uri) { return "vnd.android.cursor.dir/item"; }
        @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
        @Override public int delete(Uri uri, String selection, String[] args) { throw new UnsupportedOperationException(); }
        @Override public int update(Uri uri, ContentValues values, String selection, String[] args) { throw new UnsupportedOperationException(); }
    }

    private static final class Fixture {
        final FakeMediaProvider provider = new FakeMediaProvider();
        final ContentResolver resolver;

        Fixture() {
            Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
            MockContentResolver mock = new MockContentResolver(context);
            ProviderInfo info = new ProviderInfo();
            info.authority = "media";
            provider.attachInfo(context, info);
            mock.addProvider("media", provider);
            resolver = mock;
        }

        void rows(Object[][] values) {
            MatrixCursor cursor = new MatrixCursor(PROJECTION);
            for (Object[] row : values) cursor.addRow(row);
            provider.cursor = cursor;
        }

        void empty() { rows(new Object[0][]); }
        Object query() throws Exception {
            Class<?> type = Class.forName("in.mobilefreedom.toolkit.M14MediaStoreQuery");
            Constructor<?> constructor = type.getConstructor(ContentResolver.class);
            return constructor.newInstance(resolver);
        }
    }

    private List<M14MediaItem> invokeQuery(Fixture fixture, String methodName) throws Exception {
        Object target = fixture.query();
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
        assertEquals(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, f.provider.lastUri);
        assertArrayEquals(PROJECTION, f.provider.lastProjection);
    }

    @Test
    public void queriesVideosFromVideosCollectionAndMapsMetadata() throws Exception {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{7L, "clip.mp4", "video/mp4", 4096L, 1700000001L}});
        List<M14MediaItem> items = invokeQuery(f, "queryVideos");
        assertEquals(1, items.size());
        assertEquals(M14MediaItem.MediaKind.VIDEO, items.get(0).getMediaKind());
        assertEquals(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, f.provider.lastUri);
    }

    @Test
    public void nullResolverIsRejected() throws Exception {
        Class<?> type = Class.forName("in.mobilefreedom.toolkit.M14MediaStoreQuery");
        Constructor<?> constructor = type.getConstructor(ContentResolver.class);
        try {
            constructor.newInstance(new Object[] {null});
            fail("null resolver must be rejected");
        } catch (InvocationTargetException expected) {
            assertTrue(expected.getCause() instanceof IllegalArgumentException);
        }
    }

    @Test
    public void nullCursorReturnsEmptyList() {
        Fixture f = new Fixture();
        f.client.cursor = null;
        assertTrue(invokeQuery(f, "queryImages").isEmpty());
    }

    @Test
    public void emptyCursorReturnsEmptyList() {
        Fixture f = new Fixture();
        f.empty();
        assertTrue(invokeQuery(f, "queryVideos").isEmpty());
    }

    @Test
    public void skipsRowsWithInvalidRequiredMetadata() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {
                {1L, "good.jpg", "image/jpeg", 10L, 1L},
                {2L, "bad.jpg", "image/jpeg", -1L, 1L},
                {3L, " ", "image/jpeg", 10L, 1L},
                {4L, "bad.txt", "text/plain", 10L, 1L}
        });
        List<M14MediaItem> items = f.query().queryImages();
        assertEquals(1, items.size());
        assertEquals("good.jpg", items.get(0).getDisplayName());
    }

    @Test
    public void closesCursorAfterSuccessfulQuery() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, "photo.jpg", "image/jpeg", 2048L, 1L}});
        Cursor cursor = f.provider.cursor;
        f.query().queryImages();
        assertTrue(cursor.isClosed());
    }

    @Test
    public void closesCursorWhenRowsAreSkipped() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, " ", "image/jpeg", 2048L, 1L}});
        Cursor cursor = f.client.cursor;
        assertTrue(f.query().queryImages().isEmpty());
        assertTrue("cursor must be closed after skipped rows", cursor.isClosed());
    }

    @Test
    public void queryUsesOnlyReadOperation() {
        Fixture f = new Fixture();
        f.empty();
        f.query().queryImages();
        assertTrue(f.provider.queried);
    }
}

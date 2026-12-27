package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.provider.BaseColumns;
import android.provider.MediaStore;

import androidx.test.ext.junit.runners.AndroidJUnit4;

import java.util.List;

import org.junit.Test;
import org.junit.runner.RunWith;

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

    private static final class FakeQueryClient implements M14MediaStoreQuery.QueryClient {
        Cursor cursor;
        Uri lastUri;
        String[] lastProjection;
        boolean queried;

        @Override
        public Cursor query(Uri uri, String[] projection) {
            queried = true;
            lastUri = uri;
            lastProjection = projection == null ? null : projection.clone();
            return cursor;
        }
    }

    private static final class Fixture {
        final FakeQueryClient client = new FakeQueryClient();

        void rows(Object[][] values) {
            MatrixCursor cursor = new MatrixCursor(PROJECTION);
            for (Object[] row : values) cursor.addRow(row);
            client.cursor = cursor;
        }

        void empty() { rows(new Object[0][]); }
        M14MediaStoreQuery query() { return new M14MediaStoreQuery(client); }
    }

    @Test
    public void queriesImagesFromImagesCollectionAndMapsMetadata() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, "photo.jpg", "image/jpeg", 2048L, 1700000000L}});
        List<M14MediaItem> items = f.query().queryImages();
        assertEquals(1, items.size());
        assertEquals(M14MediaItem.MediaKind.IMAGE, items.get(0).getMediaKind());
        assertEquals("photo.jpg", items.get(0).getDisplayName());
        assertEquals(2048L, items.get(0).getSizeBytes());
        assertEquals(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, f.client.lastUri);
        assertArrayEquals(PROJECTION, f.client.lastProjection);
    }

    @Test
    public void queriesVideosFromVideosCollectionAndMapsMetadata() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{7L, "clip.mp4", "video/mp4", 4096L, 1700000001L}});
        List<M14MediaItem> items = f.query().queryVideos();
        assertEquals(1, items.size());
        assertEquals(M14MediaItem.MediaKind.VIDEO, items.get(0).getMediaKind());
        assertEquals(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, f.client.lastUri);
    }

    @Test
    public void nullQueryClientIsRejected() {
        try {
            new M14MediaStoreQuery(null);
            fail("null query client must be rejected");
        } catch (IllegalArgumentException expected) {
            // Expected.
        }
    }

    @Test
    public void nullCursorReturnsEmptyList() {
        Fixture f = new Fixture();
        f.client.cursor = null;
        assertTrue(f.query().queryImages().isEmpty());
    }

    @Test
    public void emptyCursorReturnsEmptyList() {
        Fixture f = new Fixture();
        f.empty();
        assertTrue(f.query().queryVideos().isEmpty());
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
        Cursor cursor = f.client.cursor;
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
        assertTrue(f.client.queried);
    }
}

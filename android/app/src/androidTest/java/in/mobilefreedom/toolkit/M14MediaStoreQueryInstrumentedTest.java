package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.content.ContentProvider;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.pm.ProviderInfo;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.provider.BaseColumns;
import android.provider.MediaStore;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;

import java.util.ArrayList;
import java.util.List;

import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * M14.3 MediaStore query contracts.
 *
 * M14MediaStoreQuery.queryImages(ContentResolver) and queryVideos(ContentResolver)
 * return immutable snapshots of supported MediaStore rows. Query only the matching
 * collection; construct each item URI from the collection URI and _ID.
 *
 * Null resolver is rejected. Null cursor yields an empty list. Cursor is always closed.
 * Rows with missing/blank required metadata, negative size/time, or invalid URI metadata
 * are skipped without failing the whole query. An empty cursor yields an empty list.
 * This test provider is local to the test process; it does not read user media.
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

        @Override public boolean onCreate() { return true; }

        @Override
        public Cursor query(Uri uri, String[] projection, String selection,
                String[] selectionArgs, String sortOrder) {
            queried = true;
            lastUri = uri;
            lastProjection = projection == null ? null : projection.clone();
            return cursor;
        }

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
            android.test.mock.MockContentResolver mock =
                    new android.test.mock.MockContentResolver(context);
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
    }

    private M14MediaStoreQuery queryClass() {
        return new M14MediaStoreQuery();
    }

    @Test
    public void queriesImagesFromImagesCollectionAndMapsMetadata() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, "photo.jpg", "image/jpeg", 2048L, 1700000000L}});
        List<M14MediaItem> items = queryClass().queryImages(f.resolver);
        assertEquals(1, items.size());
        assertEquals(M14MediaItem.MediaKind.IMAGE, items.get(0).getMediaKind());
        assertEquals("photo.jpg", items.get(0).getDisplayName());
        assertEquals(2048L, items.get(0).getSizeBytes());
        assertEquals(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, f.provider.lastUri);
        assertArrayEquals(PROJECTION, f.provider.lastProjection);
    }

    @Test
    public void queriesVideosFromVideosCollectionAndMapsMetadata() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{7L, "clip.mp4", "video/mp4", 4096L, 1700000001L}});
        List<M14MediaItem> items = queryClass().queryVideos(f.resolver);
        assertEquals(1, items.size());
        assertEquals(M14MediaItem.MediaKind.VIDEO, items.get(0).getMediaKind());
        assertEquals(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, f.provider.lastUri);
    }

    @Test
    public void nullResolverIsRejected() {
        try {
            queryClass().queryImages(null);
            fail("null resolver must be rejected");
        } catch (IllegalArgumentException expected) {
            // Expected.
        }
    }

    @Test
    public void nullCursorReturnsEmptyList() {
        Fixture f = new Fixture();
        f.provider.cursor = null;
        assertTrue(queryClass().queryImages(f.resolver).isEmpty());
    }

    @Test
    public void emptyCursorReturnsEmptyList() {
        Fixture f = new Fixture();
        f.empty();
        assertTrue(queryClass().queryVideos(f.resolver).isEmpty());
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
        List<M14MediaItem> items = queryClass().queryImages(f.resolver);
        assertEquals(1, items.size());
        assertEquals("good.jpg", items.get(0).getDisplayName());
    }

    @Test
    public void closesCursorAfterSuccessfulQuery() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, "photo.jpg", "image/jpeg", 2048L, 1L}});
        Cursor cursor = f.provider.cursor;
        queryClass().queryImages(f.resolver);
        assertTrue(cursor.isClosed());
    }

    @Test
    public void closesCursorWhenRowsAreSkipped() {
        Fixture f = new Fixture();
        f.rows(new Object[][] {{12L, " ", "image/jpeg", 2048L, 1L}});
        Cursor cursor = f.provider.cursor;
        assertTrue(queryClass().queryImages(f.resolver).isEmpty());
        assertTrue("cursor must be closed after skipped rows", cursor.isClosed());
    }

    @Test
    public void queryUsesOnlyReadOperation() {
        Fixture f = new Fixture();
        f.empty();
        queryClass().queryImages(f.resolver);
        assertTrue(f.provider.queried);
    }
}

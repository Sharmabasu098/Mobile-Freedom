package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.database.MatrixCursor;
import android.provider.BaseColumns;
import android.provider.MediaStore;

import java.util.Collections;

import org.junit.Test;

/**
 * M14.2 test-only edge contracts for empty MediaStore results, provider errors,
 * and cursor lifecycle. No media content is opened or modified.
 */
public final class M14MediaStoreQueryEdgeCaseTest {
    private static final String[] REQUIRED_COLUMNS = {
            BaseColumns._ID,
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.MIME_TYPE,
            MediaStore.MediaColumns.SIZE,
            MediaStore.MediaColumns.DATE_MODIFIED
    };

    @Test
    public void nullImageAndVideoCursorsProduceEmptyListsAndNoLargeFiles() {
        M14MediaStoreQuery query = new M14MediaStoreQuery((uri, projection) -> null);

        assertTrue(query.queryImages().isEmpty());
        assertTrue(query.queryVideos().isEmpty());
        assertTrue(M14LargeFileDiscovery.findLargeFiles(
                Collections.emptyList(), 1024L).isEmpty());
    }

    @Test
    public void emptyImageAndVideoCursorsProduceEmptyListsAndCloseCursors() {
        MatrixCursor images = new MatrixCursor(REQUIRED_COLUMNS);
        MatrixCursor videos = new MatrixCursor(REQUIRED_COLUMNS);
        M14MediaStoreQuery query = new M14MediaStoreQuery((uri, projection) ->
                uri.equals(MediaStore.Images.Media.EXTERNAL_CONTENT_URI) ? images : videos);

        assertTrue(query.queryImages().isEmpty());
        assertTrue(query.queryVideos().isEmpty());
        assertTrue("image cursor must be closed", images.isClosed());
        assertTrue("video cursor must be closed", videos.isClosed());
    }

    @Test
    public void securityExceptionFromProviderIsPropagated() {
        SecurityException denied = new SecurityException("permission denied");
        M14MediaStoreQuery query = new M14MediaStoreQuery((uri, projection) -> {
            throw denied;
        });

        try {
            query.queryImages();
            fail("permission failure must not be converted into an empty result");
        } catch (SecurityException actual) {
            assertSame(denied, actual);
        }
    }

    @Test
    public void providerRuntimeFailureIsPropagated() {
        IllegalStateException providerFailure =
                new IllegalStateException("provider unavailable");
        M14MediaStoreQuery query = new M14MediaStoreQuery((uri, projection) -> {
            throw providerFailure;
        });

        try {
            query.queryVideos();
            fail("provider failure must be visible to the caller");
        } catch (IllegalStateException actual) {
            assertSame(providerFailure, actual);
        }
    }

    @Test
    public void cursorIsClosedWhenRequiredColumnIsMissing() {
        MatrixCursor malformed = new MatrixCursor(new String[] {BaseColumns._ID});
        M14MediaStoreQuery query = new M14MediaStoreQuery((uri, projection) -> malformed);

        try {
            query.queryImages();
            fail("malformed provider cursor must be rejected");
        } catch (IllegalStateException expected) {
            assertTrue(expected.getMessage().contains("missing required column"));
        }
        assertTrue("malformed cursor must still be closed", malformed.isClosed());
    }
}

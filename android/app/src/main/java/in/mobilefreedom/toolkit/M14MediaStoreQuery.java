package in.mobilefreedom.toolkit;

import android.content.ContentResolver;
import android.database.Cursor;
import android.net.Uri;
import android.provider.BaseColumns;
import android.provider.MediaStore;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Read-only metadata query for image and video rows exposed by MediaStore.
 *
 * This class does not request permissions, open media contents, or mutate files.
 * Permission acquisition and user consent belong to the calling feature.
 */
public final class M14MediaStoreQuery {
    private static final String[] PROJECTION = {
            BaseColumns._ID,
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.MIME_TYPE,
            MediaStore.MediaColumns.SIZE,
            MediaStore.MediaColumns.DATE_MODIFIED
    };

    private final M14MediaStoreQueryClient queryClient;

    /**
     * Creates a query engine using the Android ContentResolver.
     *
     * @throws IllegalArgumentException when resolver is null.
     */
    public M14MediaStoreQuery(ContentResolver resolver) {
        this(createClient(resolver));
    }

    /**
     * Creates a query engine with an injected read-only query client.
     *
     * @throws IllegalArgumentException when queryClient is null.
     */
    public M14MediaStoreQuery(M14MediaStoreQueryClient queryClient) {
        if (queryClient == null) {
            throw new IllegalArgumentException("Query client must not be null");
        }
        this.queryClient = queryClient;
    }

    private static M14MediaStoreQueryClient createClient(ContentResolver resolver) {
        if (resolver == null) {
            throw new IllegalArgumentException("ContentResolver must not be null");
        }
        return (uri, projection) -> resolver.query(uri, projection, null, null, null);
    }

    /** Returns valid image metadata rows. A null/empty provider result is an empty list. */
    public List<M14MediaItem> queryImages() {
        return queryCollection(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                M14MediaItem.MediaKind.IMAGE);
    }

    /** Returns valid video metadata rows. A null/empty provider result is an empty list. */
    public List<M14MediaItem> queryVideos() {
        return queryCollection(MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
                M14MediaItem.MediaKind.VIDEO);
    }

    private List<M14MediaItem> queryCollection(Uri collectionUri,
            M14MediaItem.MediaKind expectedKind) {
        Cursor cursor = queryClient.query(collectionUri, PROJECTION.clone());
        if (cursor == null) {
            return Collections.emptyList();
        }

        try {
            int idColumn = requiredColumn(cursor, BaseColumns._ID);
            int nameColumn = requiredColumn(cursor, MediaStore.MediaColumns.DISPLAY_NAME);
            int mimeColumn = requiredColumn(cursor, MediaStore.MediaColumns.MIME_TYPE);
            int sizeColumn = requiredColumn(cursor, MediaStore.MediaColumns.SIZE);
            int modifiedColumn = requiredColumn(cursor, MediaStore.MediaColumns.DATE_MODIFIED);

            List<M14MediaItem> items = new ArrayList<>();
            while (cursor.moveToNext()) {
                // Null required values and invalid row IDs are malformed rows, not fatal scans.
                if (cursor.isNull(idColumn) || cursor.isNull(sizeColumn)
                        || cursor.isNull(modifiedColumn)) {
                    continue;
                }

                long id = cursor.getLong(idColumn);
                if (id < 0L) {
                    continue;
                }

                String displayName = cursor.isNull(nameColumn)
                        ? null : cursor.getString(nameColumn);
                String mimeType = cursor.isNull(mimeColumn)
                        ? null : cursor.getString(mimeColumn);
                long sizeBytes = cursor.getLong(sizeColumn);
                long modifiedAtSeconds = cursor.getLong(modifiedColumn);
                String contentUri = Uri.withAppendedPath(
                        collectionUri, Long.toString(id)).toString();

                try {
                    M14MediaItem item = M14MediaItem.fromMediaStoreValues(
                            contentUri, displayName, mimeType, sizeBytes, modifiedAtSeconds);
                    if (item.getMediaKind() == expectedKind) {
                        items.add(item);
                    }
                } catch (IllegalArgumentException invalidRow) {
                    // Invalid metadata is isolated to this row; continue with remaining rows.
                }
            }
            return Collections.unmodifiableList(items);
        } finally {
            cursor.close();
        }
    }

    private static int requiredColumn(Cursor cursor, String columnName) {
        int index = cursor.getColumnIndex(columnName);
        if (index < 0) {
            throw new IllegalStateException(
                    "MediaStore cursor is missing required column: " + columnName);
        }
        return index;
    }
}

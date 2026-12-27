package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

import org.junit.Test;

/**
 * M14.2 MediaStore row contract tests.
 *
 * Contract: M14MediaItem.fromMediaStoreValues(contentUri, displayName, mimeType,
 * sizeBytes, modifiedAtSeconds) creates an immutable, read-only media record.
 * Only content:// URIs and image/* or video/* MIME types are accepted.
 * Required text fields must be non-blank; byte size and modified time are non-negative.
 * Zero-byte items and zero timestamps are valid.
 */
public final class M14MediaItemTest {
    private Class<?> itemClass() throws Exception {
        return Class.forName("in.mobilefreedom.toolkit.M14MediaItem");
    }

    private Object create(String uri, String name, String mime, long size, long modified)
            throws Exception {
        Method factory = itemClass().getMethod("fromMediaStoreValues",
                String.class, String.class, String.class, long.class, long.class);
        return factory.invoke(null, uri, name, mime, size, modified);
    }

    private void assertIllegalArgument(String message, String uri, String name,
            String mime, long size, long modified) throws Exception {
        try {
            create(uri, name, mime, size, modified);
            fail(message);
        } catch (InvocationTargetException expected) {
            assertTrue(message, expected.getCause() instanceof IllegalArgumentException);
        }
    }

    @Test
    public void createsImageRecordAndPreservesMetadata() throws Exception {
        Object item = create("content://media/external/images/media/12",
                "photo.jpg", "image/jpeg", 2048L, 1700000000L);
        assertEquals("content://media/external/images/media/12",
                itemClass().getMethod("getContentUri").invoke(item));
        assertEquals("photo.jpg", itemClass().getMethod("getDisplayName").invoke(item));
        assertEquals("image/jpeg", itemClass().getMethod("getMimeType").invoke(item));
        assertEquals(2048L, ((Number) itemClass().getMethod("getSizeBytes").invoke(item)).longValue());
        assertEquals(1700000000L,
                ((Number) itemClass().getMethod("getModifiedAtSeconds").invoke(item)).longValue());
        assertEquals("IMAGE", String.valueOf(itemClass().getMethod("getMediaKind").invoke(item)));
    }

    @Test
    public void createsVideoRecord() throws Exception {
        Object item = create("content://media/external/video/media/7",
                "clip.mp4", "video/mp4", 4096L, 1700000001L);
        assertEquals("VIDEO", String.valueOf(itemClass().getMethod("getMediaKind").invoke(item)));
    }

    @Test
    public void acceptsZeroByteAndZeroTimestampValues() throws Exception {
        Object item = create("content://media/external/images/media/1",
                "empty.png", "image/png", 0L, 0L);
        assertEquals(0L, ((Number) itemClass().getMethod("getSizeBytes").invoke(item)).longValue());
        assertEquals(0L,
                ((Number) itemClass().getMethod("getModifiedAtSeconds").invoke(item)).longValue());
    }

    @Test
    public void rejectsNullContentUri() throws Exception {
        assertIllegalArgument("null content URI must be rejected",
                null, "photo.jpg", "image/jpeg", 1L, 0L);
    }

    @Test
    public void rejectsNonContentUri() throws Exception {
        assertIllegalArgument("non-content URI must be rejected",
                "file:///sdcard/photo.jpg", "photo.jpg", "image/jpeg", 1L, 0L);
    }

    @Test
    public void rejectsUnsupportedMimeType() throws Exception {
        assertIllegalArgument("non-image/video MIME type must be rejected",
                "content://media/external/files/1", "notes.txt", "text/plain", 1L, 0L);
    }

    @Test
    public void rejectsNegativeSize() throws Exception {
        assertIllegalArgument("negative media size must be rejected",
                "content://media/external/images/media/1", "photo.jpg", "image/jpeg", -1L, 0L);
    }

    @Test
    public void rejectsNegativeModifiedTime() throws Exception {
        assertIllegalArgument("negative modified time must be rejected",
                "content://media/external/images/media/1", "photo.jpg", "image/jpeg", 1L, -1L);
    }

    @Test
    public void rejectsBlankDisplayNameAndMimeType() throws Exception {
        assertIllegalArgument("blank display name must be rejected",
                "content://media/external/images/media/1", "  ", "image/jpeg", 1L, 0L);
        assertIllegalArgument("blank MIME type must be rejected",
                "content://media/external/images/media/1", "photo.jpg", " ", 1L, 0L);
    }
}

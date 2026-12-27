package in.mobilefreedom.toolkit;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

/**
 * Immutable, metadata-only description of one MediaStore image or video row.
 *
 * This value object never opens or modifies the referenced content.
 */
public final class M14MediaItem {
    public enum MediaKind {
        IMAGE,
        VIDEO
    }

    private final String contentUri;
    private final String displayName;
    private final String mimeType;
    private final long sizeBytes;
    private final long modifiedAtSeconds;
    private final MediaKind mediaKind;

    private M14MediaItem(String contentUri, String displayName, String mimeType,
            long sizeBytes, long modifiedAtSeconds, MediaKind mediaKind) {
        this.contentUri = contentUri;
        this.displayName = displayName;
        this.mimeType = mimeType;
        this.sizeBytes = sizeBytes;
        this.modifiedAtSeconds = modifiedAtSeconds;
        this.mediaKind = mediaKind;
    }

    /**
     * Creates an immutable media metadata record from values returned by MediaStore.
     *
     * @throws IllegalArgumentException if any required value is invalid.
     */
    public static M14MediaItem fromMediaStoreValues(String contentUri, String displayName,
            String mimeType, long sizeBytes, long modifiedAtSeconds) {
        validateContentUri(contentUri);
        validateNonBlank(displayName, "Display name");
        MediaKind kind = validateMimeType(mimeType);
        if (sizeBytes < 0L) {
            throw new IllegalArgumentException("Media size must not be negative");
        }
        if (modifiedAtSeconds < 0L) {
            throw new IllegalArgumentException("Modified timestamp must not be negative");
        }
        return new M14MediaItem(contentUri, displayName, mimeType,
                sizeBytes, modifiedAtSeconds, kind);
    }

    private static void validateContentUri(String value) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException("Content URI must not be blank");
        }
        try {
            URI parsed = new URI(value);
            String scheme = parsed.getScheme();
            String authority = parsed.getRawAuthority();
            if (scheme == null || !"content".equalsIgnoreCase(scheme)
                    || authority == null || authority.trim().isEmpty()) {
                throw new IllegalArgumentException("A content URI with authority is required");
            }
        } catch (URISyntaxException error) {
            throw new IllegalArgumentException("Content URI is malformed", error);
        }
    }

    private static void validateNonBlank(String value, String fieldName) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(fieldName + " must not be blank");
        }
    }

    private static MediaKind validateMimeType(String value) {
        validateNonBlank(value, "MIME type");
        String normalized = value.trim().toLowerCase(Locale.ROOT);
        if (normalized.startsWith("image/") && normalized.length() > "image/".length()) {
            return MediaKind.IMAGE;
        }
        if (normalized.startsWith("video/") && normalized.length() > "video/".length()) {
            return MediaKind.VIDEO;
        }
        throw new IllegalArgumentException("Only image and video MIME types are supported");
    }

    public String getContentUri() {
        return contentUri;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getMimeType() {
        return mimeType;
    }

    public long getSizeBytes() {
        return sizeBytes;
    }

    public long getModifiedAtSeconds() {
        return modifiedAtSeconds;
    }

    public MediaKind getMediaKind() {
        return mediaKind;
    }
}

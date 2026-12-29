package in.mobilefreedom.toolkit;

import android.content.ContentResolver;
import android.net.Uri;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;

/**
 * Read-only adapter from Android ContentResolver to the M14.5 stream contract.
 * It does not query, insert, update, delete, or modify MediaStore metadata.
 */
public final class M14AndroidContentResolverReader implements M14ContentReader {
    private final ContentResolver contentResolver;

    public M14AndroidContentResolverReader(ContentResolver contentResolver) {
        if (contentResolver == null) {
            throw new IllegalArgumentException("ContentResolver is required");
        }
        this.contentResolver = contentResolver;
    }

    @Override
    public InputStream open(String contentUri) throws IOException {
        if (contentUri == null || contentUri.trim().isEmpty()) {
            throw new IllegalArgumentException("Content URI must not be blank");
        }
        final Uri uri;
        try {
            uri = Uri.parse(contentUri);
        } catch (RuntimeException malformed) {
            throw new IllegalArgumentException("Content URI is malformed", malformed);
        }
        if (!ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())
                || uri.getAuthority() == null || uri.getAuthority().trim().isEmpty()) {
            throw new IllegalArgumentException("A content URI with authority is required");
        }

        // Preserve SecurityException and FileNotFoundException so the detector can
        // report permission denial/revocation and missing items independently.
        InputStream stream = contentResolver.openInputStream(uri);
        if (stream == null) {
            throw new FileNotFoundException("ContentResolver returned no stream for " + uri);
        }
        return stream;
    }
}

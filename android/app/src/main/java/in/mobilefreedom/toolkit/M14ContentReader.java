package in.mobilefreedom.toolkit;

import java.io.IOException;
import java.io.InputStream;

/** Read-only access to a media item's content stream. */
public interface M14ContentReader {
    InputStream open(String contentUri) throws IOException;
}

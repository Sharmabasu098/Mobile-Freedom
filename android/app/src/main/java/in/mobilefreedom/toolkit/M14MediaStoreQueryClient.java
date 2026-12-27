package in.mobilefreedom.toolkit;

import android.database.Cursor;
import android.net.Uri;

/**
 * Read-only query seam for the M14 MediaStore query engine.
 *
 * This interface is a contract only: it performs no query itself and grants no
 * additional permissions. Implementations must return a Cursor or null.
 */
public interface M14MediaStoreQueryClient {
    Cursor query(Uri collectionUri, String[] projection);
}

package in.mobilefreedom.toolkit;

import android.database.Cursor;
import android.net.Uri;

/**
 * Read-only query seam for the M14 MediaStore query engine.
 *
 * Contract:
 * - query receives a MediaStore collection URI and an explicit projection.
 * - It returns a Cursor or null when the provider has no result.
 * - It exposes no insert, update, delete, or other mutation operation.
 * - Runtime provider and permission failures (including SecurityException) propagate
 *   to the caller; they must not be converted into an empty result.
 *
 * Cursor ownership transfers to the query engine, which must close every non-null
 * cursor after processing, including when row mapping fails.
 */
public interface M14MediaStoreQueryClient {
    Cursor query(Uri collectionUri, String[] projection);
}

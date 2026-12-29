package in.mobilefreedom.permissionfixture;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;

import java.io.OutputStream;
import java.util.ArrayList;

/**
 * Test-only app with a distinct UID. Creates and deletes only its own uniquely
 * named MediaStore fixtures so the target app must exercise real read grants.
 */
public final class MediaStoreFixtureProvider extends ContentProvider {
    private static final String PREFIX = "m14_permission_fixture_";
    private final ArrayList<Uri> ownedUris = new ArrayList<>();

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return getContext().getContentResolver().getType(uri); }
    @Override public Cursor query(Uri uri, String[] p, String s, String[] a, String o) {
        return getContext().getContentResolver().query(uri, p, s, a, o);
    }
    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException("call createFixture"); }
    @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException("call cleanupOwned"); }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException("read-only fixture provider"); }

    @Override public synchronized Bundle call(String method, String arg, Bundle extras) {
        Bundle result = new Bundle();
        try {
            if ("createImage".equals(method) || "createVideo".equals(method)) {
                boolean video = "createVideo".equals(method);
                String token = extras == null ? "default" : extras.getString("token", "default");
                String displayName = PREFIX + token + (video ? ".mp4" : ".jpg");
                Uri collection = video
                        ? MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                        : MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, displayName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, video ? "video/mp4" : "image/jpeg");
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/M14PermissionFixture/");
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri item = getContext().getContentResolver().insert(collection, values);
                if (item == null) throw new IllegalStateException("MediaStore insert returned null");
                try (OutputStream out = getContext().getContentResolver().openOutputStream(item, "w")) {
                    if (out == null) throw new IllegalStateException("MediaStore output stream null");
                    byte[] block = new byte[4096];
                    for (int i = 0; i < 8; i++) out.write(block);
                }
                ContentValues publish = new ContentValues();
                publish.put(MediaStore.MediaColumns.IS_PENDING, 0);
                getContext().getContentResolver().update(item, publish, null, null);
                ownedUris.add(item);
                result.putString("uri", item.toString());
                result.putString("kind", video ? "video" : "image");
                return result;
            }
            if ("cleanupOwned".equals(method)) {
                int deleted = 0;
                for (Uri item : new ArrayList<>(ownedUris)) {
                    deleted += getContext().getContentResolver().delete(item, null, null);
                }
                ownedUris.clear();
                result.putInt("deleted", deleted);
                return result;
            }
            if ("listOwned".equals(method)) {
                result.putStringArrayList("uris", new ArrayList<String>() {{
                    for (Uri item : ownedUris) add(item.toString());
                }});
                return result;
            }
            result.putString("error", "unknown method");
        } catch (Exception error) {
            result.putString("error", error.getClass().getName() + ": " + error.getMessage());
        }
        return result;
    }
}

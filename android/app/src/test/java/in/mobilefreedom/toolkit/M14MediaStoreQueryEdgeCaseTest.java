package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.database.Cursor;
import android.provider.BaseColumns;
import android.provider.MediaStore;

import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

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
        TrackedCursor images = new TrackedCursor(REQUIRED_COLUMNS);
        TrackedCursor videos = new TrackedCursor(REQUIRED_COLUMNS);
        AtomicInteger queryIndex = new AtomicInteger();
        M14MediaStoreQuery query = new M14MediaStoreQuery((uri, projection) ->
                queryIndex.getAndIncrement() == 0 ? images.cursor() : videos.cursor());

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
        TrackedCursor malformed = new TrackedCursor(new String[] {BaseColumns._ID});
        M14MediaStoreQuery query = new M14MediaStoreQuery((uri, projection) -> malformed.cursor());

        try {
            query.queryImages();
            fail("malformed provider cursor must be rejected");
        } catch (IllegalStateException expected) {
            assertTrue(expected.getMessage().contains("missing required column"));
        }
        assertTrue("malformed cursor must still be closed", malformed.isClosed());
    }

    /**
     * Minimal JVM-safe Cursor double. A dynamic proxy avoids Android's
     * MatrixCursor implementation, whose methods are unavailable in local
     * unit tests without an Android runtime.
     */
    private static final class TrackedCursor implements InvocationHandler {
        private final String[] columns;
        private final AtomicBoolean closed = new AtomicBoolean();
        private final Cursor cursor;

        TrackedCursor(String[] columns) {
            this.columns = columns.clone();
            this.cursor = (Cursor) Proxy.newProxyInstance(
                    Cursor.class.getClassLoader(),
                    new Class<?>[] {Cursor.class},
                    this);
        }

        Cursor cursor() {
            return cursor;
        }

        boolean isClosed() {
            return closed.get();
        }

        @Override
        public Object invoke(Object proxy, Method method, Object[] args) {
            String name = method.getName();
            if ("getColumnIndex".equals(name)) {
                String requested = (String) args[0];
                for (int i = 0; i < columns.length; i++) {
                    if (columns[i].equals(requested)) {
                        return i;
                    }
                }
                return -1;
            }
            if ("moveToNext".equals(name)) {
                return false;
            }
            if ("close".equals(name)) {
                closed.set(true);
                return null;
            }
            if ("isClosed".equals(name)) {
                return closed.get();
            }
            if ("toString".equals(name)) {
                return "TrackedCursor";
            }
            if ("hashCode".equals(name)) {
                return System.identityHashCode(proxy);
            }
            if ("equals".equals(name)) {
                return proxy == args[0];
            }
            Class<?> returnType = method.getReturnType();
            if (returnType == boolean.class) return false;
            if (returnType == int.class) return 0;
            if (returnType == long.class) return 0L;
            if (returnType == float.class) return 0f;
            if (returnType == double.class) return 0d;
            return null;
        }
    }
}

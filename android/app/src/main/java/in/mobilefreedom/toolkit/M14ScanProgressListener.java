package in.mobilefreedom.toolkit;

/** Receives bounded, monotonic scan progress updates. */
public interface M14ScanProgressListener {
    void onProgress(long bytesRead, long totalBytes, int completedItems, int totalItems);
}

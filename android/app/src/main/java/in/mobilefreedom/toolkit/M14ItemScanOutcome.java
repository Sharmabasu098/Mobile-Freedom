package in.mobilefreedom.toolkit;

/** Immutable result for one media item. */
public final class M14ItemScanOutcome {
    public enum Status {
        SUCCESS, PERMISSION_DENIED, ITEM_UNAVAILABLE, IO_FAILURE, CANCELLED
    }

    private final M14MediaItem item;
    private final Status status;
    private final String sha256;
    private final Throwable error;

    public M14ItemScanOutcome(M14MediaItem item, Status status, String sha256, Throwable error) {
        if (item == null || status == null) throw new IllegalArgumentException("Item and status are required");
        if (status == Status.SUCCESS) {
            if (sha256 == null || !sha256.matches("[0-9a-f]{64}") || error != null)
                throw new IllegalArgumentException("Successful outcome requires canonical SHA-256 and no error");
        } else if (sha256 != null) {
            throw new IllegalArgumentException("Failed outcome must not expose a digest");
        }
        this.item = item;
        this.status = status;
        this.sha256 = sha256;
        this.error = error;
    }

    public M14MediaItem getItem() { return item; }
    public Status getStatus() { return status; }
    public String getSha256() { return sha256; }
    public Throwable getError() { return error; }
}

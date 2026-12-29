package in.mobilefreedom.toolkit;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/** Immutable group of items with the same complete SHA-256 digest. */
public final class M14DuplicateGroup {
    private final String sha256;
    private final List<M14MediaItem> members;
    private final long potentialSavingsBytes;

    public M14DuplicateGroup(String sha256, List<M14MediaItem> members) {
        if (sha256 == null || !sha256.matches("[0-9a-f]{64}") || members == null || members.size() < 2)
            throw new IllegalArgumentException("A digest and at least two members are required");
        List<M14MediaItem> sorted = new ArrayList<>(members);
        sorted.sort(Comparator.comparing(M14MediaItem::getContentUri));
        long total = 0L;
        for (M14MediaItem item : sorted) {
            if (item == null) throw new IllegalArgumentException("Members must not contain null");
            total = saturatedAdd(total, item.getSizeBytes());
        }
        this.sha256 = sha256;
        this.members = Collections.unmodifiableList(sorted);
        this.potentialSavingsBytes = Math.max(0L, total - sorted.get(0).getSizeBytes());
    }

    private static long saturatedAdd(long a, long b) {
        return Long.MAX_VALUE - a < b ? Long.MAX_VALUE : a + b;
    }
    public String getSha256() { return sha256; }
    public List<M14MediaItem> getMembers() { return members; }
    public long getPotentialSavingsBytes() { return potentialSavingsBytes; }
}

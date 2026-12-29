package in.mobilefreedom.toolkit;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/** Immutable aggregate result for one exact-duplicate scan. */
public final class M14DuplicateScanResult {
    private final List<M14DuplicateGroup> duplicateGroups;
    private final List<M14ItemScanOutcome> itemOutcomes;
    private final long potentialSavingsBytes;
    private final boolean cancelled;

    public M14DuplicateScanResult(List<M14DuplicateGroup> groups,
            List<M14ItemScanOutcome> outcomes, boolean cancelled) {
        if (groups == null || outcomes == null) throw new IllegalArgumentException("Result lists are required");
        List<M14DuplicateGroup> sortedGroups = new ArrayList<>(groups);
        sortedGroups.sort(Comparator.comparing(M14DuplicateGroup::getSha256));
        this.duplicateGroups = Collections.unmodifiableList(sortedGroups);
        this.itemOutcomes = Collections.unmodifiableList(new ArrayList<>(outcomes));
        long savings = 0L;
        for (M14DuplicateGroup group : sortedGroups) {
            long value = group.getPotentialSavingsBytes();
            savings = Long.MAX_VALUE - savings < value ? Long.MAX_VALUE : savings + value;
        }
        this.potentialSavingsBytes = savings;
        this.cancelled = cancelled;
    }

    public List<M14DuplicateGroup> getDuplicateGroups() { return duplicateGroups; }
    public List<M14ItemScanOutcome> getItemOutcomes() { return itemOutcomes; }
    public long getPotentialSavingsBytes() { return potentialSavingsBytes; }
    public boolean isCancelled() { return cancelled; }
}

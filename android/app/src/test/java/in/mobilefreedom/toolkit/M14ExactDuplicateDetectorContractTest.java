package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.util.Arrays;
import java.util.List;

import org.junit.Test;

/**
 * M14.5 frozen-contract API tests.
 *
 * These tests intentionally use reflection so the test-first branch can compile
 * before the Android duplicate detector exists. The implementation must provide:
 * M14ExactDuplicateDetector, M14ContentReader, M14ScanCancellation,
 * M14ScanProgressListener, M14DuplicateScanResult, M14DuplicateGroup and
 * M14ItemScanOutcome in this package. The detector must stream complete content,
 * use bounded memory, support cancellation/progress, close streams, and never
 * mutate source media. Behavioral tests will be added against this API before
 * implementation is accepted.
 */
public final class M14ExactDuplicateDetectorContractTest {
    private static final String BASE = "in.mobilefreedom.toolkit.";

    private Class<?> type(String simpleName) throws Exception {
        return Class.forName(BASE + simpleName);
    }

    private Method method(Class<?> owner, String name) {
        for (Method candidate : owner.getMethods()) {
            if (candidate.getName().equals(name)) return candidate;
        }
        fail("Required public method missing: " + owner.getName() + "." + name);
        return null;
    }

    private void assertPublicType(String simpleName) throws Exception {
        Class<?> value = type(simpleName);
        assertTrue(simpleName + " must be public", Modifier.isPublic(value.getModifiers()));
    }

    @Test public void detectorTypeExists() throws Exception {
        assertPublicType("M14ExactDuplicateDetector");
    }

    @Test public void contentReaderAbstractionExists() throws Exception {
        assertPublicType("M14ContentReader");
    }

    @Test public void cancellationContractExists() throws Exception {
        assertPublicType("M14ScanCancellation");
    }

    @Test public void progressContractExists() throws Exception {
        assertPublicType("M14ScanProgressListener");
    }

    @Test public void scanResultTypeExists() throws Exception {
        assertPublicType("M14DuplicateScanResult");
    }

    @Test public void duplicateGroupTypeExists() throws Exception {
        assertPublicType("M14DuplicateGroup");
    }

    @Test public void itemOutcomeTypeExists() throws Exception {
        assertPublicType("M14ItemScanOutcome");
    }

    @Test public void detectorHasInjectableReaderConstructor() throws Exception {
        Class<?> detector = type("M14ExactDuplicateDetector");
        Class<?> reader = type("M14ContentReader");
        Constructor<?> constructor = detector.getConstructor(reader);
        assertTrue(Modifier.isPublic(constructor.getModifiers()));
    }

    @Test public void detectorExposesScanEntryPoint() throws Exception {
        method(type("M14ExactDuplicateDetector"), "scan");
    }

    @Test public void readerExposesReadOnlyOpenOperation() throws Exception {
        method(type("M14ContentReader"), "open");
    }

    @Test public void cancellationCanBeQueried() throws Exception {
        method(type("M14ScanCancellation"), "isCancelled");
    }

    @Test public void progressCanBeReported() throws Exception {
        method(type("M14ScanProgressListener"), "onProgress");
    }

    @Test public void resultExposesDuplicateGroupsAndItemOutcomes() throws Exception {
        Class<?> result = type("M14DuplicateScanResult");
        method(result, "getDuplicateGroups");
        method(result, "getItemOutcomes");
        method(result, "getPotentialSavingsBytes");
    }

    @Test public void duplicateGroupExposesDigestAndMembers() throws Exception {
        Class<?> group = type("M14DuplicateGroup");
        method(group, "getSha256");
        method(group, "getMembers");
        method(group, "getPotentialSavingsBytes");
    }

    @Test public void itemOutcomeExposesTypedStatusAndNoPartialDigestContract() throws Exception {
        Class<?> outcome = type("M14ItemScanOutcome");
        method(outcome, "getStatus");
        method(outcome, "getSha256");
        method(outcome, "getError");
    }
}

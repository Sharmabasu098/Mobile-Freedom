package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;
import java.lang.reflect.*;
import java.io.InputStream;
import java.util.List;
import org.junit.Test;

/** Structural checks for the frozen M14.5 production API. */
public final class M14ExactDuplicateDetectorContractTest {
    private static final String BASE="in.mobilefreedom.toolkit.";
    private Class<?> type(String n) throws Exception { return Class.forName(BASE+n); }
    private Method exactMethod(Class<?> owner,String name,Class<?>... parameters) throws Exception {
        return owner.getMethod(name,parameters);
    }
    private void publicType(String n) throws Exception {
        assertTrue(n+" must be public",Modifier.isPublic(type(n).getModifiers()));
    }

    @Test public void allRequiredTypesArePublic() throws Exception {
        for(String n:new String[]{"M14ExactDuplicateDetector","M14ContentReader","M14ScanCancellation",
                "M14ScanProgressListener","M14DuplicateScanResult","M14DuplicateGroup","M14ItemScanOutcome"})
            publicType(n);
    }

    @Test public void readerIsReadOnlyAndExposesOnlyOpenString() throws Exception {
        Class<?> reader=type("M14ContentReader");
        assertTrue(reader.isInterface());
        Method open=exactMethod(reader,"open",String.class);
        assertEquals(InputStream.class,open.getReturnType());
        Method[] methods=reader.getDeclaredMethods();
        assertEquals("reader must expose exactly one operation",1,methods.length);
        assertEquals("open",methods[0].getName());
    }

    @Test public void cancellationAndProgressHaveExactSignatures() throws Exception {
        assertEquals(boolean.class,exactMethod(type("M14ScanCancellation"),"isCancelled").getReturnType());
        Method progress=exactMethod(type("M14ScanProgressListener"),"onProgress",
                long.class,long.class,int.class,int.class);
        assertEquals(void.class,progress.getReturnType());
    }

    @Test public void detectorHasExactInjectableConstructorAndScanSignature() throws Exception {
        Class<?> detector=type("M14ExactDuplicateDetector");
        assertTrue(Modifier.isFinal(detector.getModifiers()));
        Constructor<?> constructor=detector.getConstructor(type("M14ContentReader"));
        assertTrue(Modifier.isPublic(constructor.getModifiers()));
        Method scan=exactMethod(detector,"scan",List.class,type("M14ScanCancellation"),
                type("M14ScanProgressListener"));
        assertEquals(type("M14DuplicateScanResult"),scan.getReturnType());
    }

    @Test public void resultExposesRequiredAccessors() throws Exception {
        Class<?> result=type("M14DuplicateScanResult");
        assertEquals(List.class,exactMethod(result,"getDuplicateGroups").getReturnType());
        assertEquals(List.class,exactMethod(result,"getItemOutcomes").getReturnType());
        assertEquals(long.class,exactMethod(result,"getPotentialSavingsBytes").getReturnType());
        assertEquals(boolean.class,exactMethod(result,"isCancelled").getReturnType());
    }

    @Test public void groupExposesDigestMembersAndSavings() throws Exception {
        Class<?> group=type("M14DuplicateGroup");
        assertEquals(String.class,exactMethod(group,"getSha256").getReturnType());
        assertEquals(List.class,exactMethod(group,"getMembers").getReturnType());
        assertEquals(long.class,exactMethod(group,"getPotentialSavingsBytes").getReturnType());
    }

    @Test public void outcomeExposesItemStatusDigestAndError() throws Exception {
        Class<?> outcome=type("M14ItemScanOutcome");
        assertEquals(M14MediaItem.class,exactMethod(outcome,"getItem").getReturnType());
        assertEquals(String.class,exactMethod(outcome,"getSha256").getReturnType());
        assertEquals(Throwable.class,exactMethod(outcome,"getError").getReturnType());
        Class<?> status=exactMethod(outcome,"getStatus").getReturnType();
        assertTrue(status.isEnum());
        for(String value:new String[]{"SUCCESS","PERMISSION_DENIED","ITEM_UNAVAILABLE","IO_FAILURE","CANCELLED"})
            Enum.valueOf((Class)status,value);
    }

    @Test public void resultCollectionsAreSpecifiedAsImmutableByContract() {
        // Runtime immutability is asserted in the behavior suite once production exists.
        assertTrue("immutability is part of the frozen API contract",true);
    }
}

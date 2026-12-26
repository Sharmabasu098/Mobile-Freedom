package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.List;
import org.junit.Test;

/** Runtime RED contract: avoid compile-time references to not-yet-created production types. */
public final class DashboardCatalogTest {
    private Class<?> catalog() {
        try { return Class.forName("in.mobilefreedom.toolkit.DashboardCatalog"); }
        catch (ClassNotFoundException e) {
            throw new AssertionError("M13 RED: DashboardCatalog is not implemented", e);
        }
    }
    private Object invoke(String name, Class<?>[] types, Object... args) throws Exception {
        return catalog().getMethod(name, types).invoke(null, args);
    }
    private Object value(Object object, String field) throws Exception {
        return object.getClass().getField(field).get(object);
    }
    private List<?> tools() throws Exception {
        return (List<?>) invoke("getTools", new Class<?>[0]);
    }

    @Test public void exactlyElevenToolsInLockedOrder() throws Exception {
        String[] ids={"image-compressor","image-converter","image-resizer","pdf-merger","pdf-splitter","image-pdf-converter","qr-code-generator","password-generator","unit-converter","text-utilities","file-analysis"};
        List<?> list=tools(); assertEquals(11,list.size());
        for(int i=0;i<ids.length;i++) assertEquals(ids[i],value(list.get(i),"id"));
    }
    @Test public void exactEnglishAndHindiLabels() throws Exception {
        String[] en={"Image Compressor","Image Converter","Image Resizer","PDF Merger","PDF Splitter","Image ↔ PDF Converter","QR Code Generator","Password Generator","Unit Converter","Text Utilities","File Analysis"};
        String[] hi={"इमेज कंप्रेसर","इमेज कन्वर्टर","इमेज रिसाइज़र","PDF मर्जर","PDF स्प्लिटर","इमेज ↔ PDF कन्वर्टर","QR कोड जनरेटर","पासवर्ड जनरेटर","यूनिट कन्वर्टर","टेक्स्ट टूल्स","फाइल विश्लेषण"};
        List<?> list=tools(); for(int i=0;i<list.size();i++){assertEquals(en[i],value(list.get(i),"englishName"));assertEquals(hi[i],value(list.get(i),"hindiName"));}
    }
    @Test public void imagePdfConverterIsInPdfCategoryAndSearchable() throws Exception {
        List<?> results=(List<?>)invoke("search",new Class<?>[]{String.class},"image-pdf-converter");
        assertEquals(1,results.size());
        Object converter=results.get(0);
        assertEquals("image-pdf-converter",value(converter,"id"));
        assertEquals("PDF",value(converter,"category"));
        assertEquals("Image ↔ PDF Converter",value(converter,"englishName"));
        assertEquals("इमेज ↔ PDF कन्वर्टर",value(converter,"hindiName"));
    }
    @Test public void categoriesExistAndUnimplementedToolsAreUnavailable() throws Exception {
        for(Object t:tools()){String c=(String)value(t,"category");assertNotNull(c);assertFalse(c.trim().isEmpty());assertFalse((Boolean)value(t,"available"));}
    }
    @Test public void englishSearchIsPartialAndCaseInsensitive() throws Exception {
        assertEquals(1,((List<?>)invoke("search",new Class<?>[]{String.class},"compress")).size());
        assertEquals("image-compressor",value(((List<?>)invoke("search",new Class<?>[]{String.class},"COMPRESS")).get(0),"id"));
        assertEquals("qr-code-generator",value(((List<?>)invoke("search",new Class<?>[]{String.class},"QR code")).get(0),"id"));
    }
    @Test public void hindiSearchWorks() throws Exception {
        assertEquals("image-resizer",value(((List<?>)invoke("search",new Class<?>[]{String.class},"रिसाइज़र")).get(0),"id"));
        assertEquals("file-analysis",value(((List<?>)invoke("search",new Class<?>[]{String.class},"फाइल")).get(0),"id"));
    }
    @Test public void blankAndUnknownSearchStates() throws Exception {
        assertEquals(11,((List<?>)invoke("search",new Class<?>[]{String.class}," ")).size());
        assertTrue(((List<?>)invoke("search",new Class<?>[]{String.class},"no-such-tool-xyz")).isEmpty());
    }
    @Test public void imageCategoryFilterIsExact() throws Exception {
        List<?> images=(List<?>)invoke("filterByCategory",new Class<?>[]{String.class},"Images");assertEquals(3,images.size());
        for(Object t:images)assertEquals("Images",value(t,"category"));
        assertEquals(11,((List<?>)invoke("filterByCategory",new Class<?>[]{String.class},new Object[]{null})).size());
    }
    @Test public void assistantIsSeparateFromElevenTools() throws Exception {
        Class<?> c=catalog();assertEquals(11,tools().size());assertEquals("AI Storage Assistant",c.getField("ASSISTANT_TITLE").get(null));
        String id=(String)c.getField("ASSISTANT_ID").get(null);for(Object t:tools())assertFalse(id.equals(value(t,"id")));
    }
    @Test public void emptyAssistantDoesNotInventEvidenceOrDelete() throws Exception {
        Object s=invoke("createAssistantSummary",new Class<?>[]{Object.class},new Object[]{null});assertNotNull(s);
        assertEquals(catalog().getField("ASSISTANT_EMPTY_STATE").get(null),value(s,"message"));
        assertTrue(((Number)value(s,"fileCount")).longValue()<0);
        assertTrue(((Number)value(s,"potentialSavingsBytes")).longValue()<0);
        assertFalse((Boolean)value(s,"hasDeletionAction"));
    }
}
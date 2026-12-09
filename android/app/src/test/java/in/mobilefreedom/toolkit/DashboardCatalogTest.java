package in.mobilefreedom.toolkit;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import java.util.List;
import org.junit.Test;

/**
 * M13 Home Dashboard acceptance tests.
 *
 * These tests intentionally describe the required contract before the
 * DashboardCatalog implementation exists. The first run must be RED.
 */
public final class DashboardCatalogTest {
    @Test
    public void catalogueContainsExactlyTenToolsInLockedOrder() {
        List<DashboardCatalog.Tool> tools = DashboardCatalog.getTools();

        assertEquals(10, tools.size());
        assertEquals("image-compressor", tools.get(0).id);
        assertEquals("image-converter", tools.get(1).id);
        assertEquals("image-resizer", tools.get(2).id);
        assertEquals("pdf-merger", tools.get(3).id);
        assertEquals("pdf-splitter", tools.get(4).id);
        assertEquals("qr-code-generator", tools.get(5).id);
        assertEquals("password-generator", tools.get(6).id);
        assertEquals("unit-converter", tools.get(7).id);
        assertEquals("text-utilities", tools.get(8).id);
        assertEquals("file-analysis", tools.get(9).id);
    }

    @Test
    public void cataloguePreservesExactEnglishAndHindiLabels() {
        List<DashboardCatalog.Tool> tools = DashboardCatalog.getTools();
        String[] english = {
            "Image Compressor", "Image Converter", "Image Resizer",
            "PDF Merger", "PDF Splitter", "QR Code Generator",
            "Password Generator", "Unit Converter", "Text Utilities",
            "File Analysis"
        };
        String[] hindi = {
            "इमेज कंप्रेसर", "इमेज कन्वर्टर", "इमेज रिसाइज़र",
            "PDF मर्जर", "PDF स्प्लिटर", "QR कोड जनरेटर",
            "पासवर्ड जनरेटर", "यूनिट कन्वर्टर", "टेक्स्ट टूल्स",
            "फाइल विश्लेषण"
        };

        for (int i = 0; i < tools.size(); i++) {
            assertEquals(english[i], tools.get(i).englishName);
            assertEquals(hindi[i], tools.get(i).hindiName);
        }
    }

    @Test
    public void everyToolHasAStableCategoryAndHonestUnavailableState() {
        for (DashboardCatalog.Tool tool : DashboardCatalog.getTools()) {
            assertNotNull(tool.category);
            assertFalse(tool.category.trim().isEmpty());
            assertFalse("Unimplemented tools must not be advertised as available: " + tool.id,
                tool.available);
        }
    }

    @Test
    public void englishSearchFindsPartialAndCaseInsensitiveMatches() {
        assertEquals(1, DashboardCatalog.search("compress").size());
        assertEquals("image-compressor", DashboardCatalog.search("COMPRESS").get(0).id);
        assertEquals("qr-code-generator", DashboardCatalog.search("QR code").get(0).id);
    }

    @Test
    public void hindiSearchFindsTheSameCatalogueEntry() {
        assertEquals("image-resizer", DashboardCatalog.search("रिसाइज़र").get(0).id);
        assertEquals("file-analysis", DashboardCatalog.search("फाइल").get(0).id);
    }

    @Test
    public void blankSearchReturnsAllTenAndUnknownSearchReturnsNone() {
        assertEquals(10, DashboardCatalog.search(" ").size());
        assertTrue(DashboardCatalog.search("no-such-tool-xyz").isEmpty());
    }

    @Test
    public void categoryFilterReturnsOnlyMatchingTools() {
        List<DashboardCatalog.Tool> imageTools = DashboardCatalog.filterByCategory("Images");

        assertEquals(3, imageTools.size());
        for (DashboardCatalog.Tool tool : imageTools) {
            assertEquals("Images", tool.category);
        }
        assertEquals(10, DashboardCatalog.filterByCategory(null).size());
    }

    @Test
    public void assistantIsDistinctAndNeverCountedAsAnEleventhTool() {
        assertEquals(10, DashboardCatalog.getTools().size());
        assertEquals("AI Storage Assistant", DashboardCatalog.ASSISTANT_TITLE);
        assertFalse(DashboardCatalog.getTools().stream()
            .anyMatch(tool -> DashboardCatalog.ASSISTANT_ID.equals(tool.id)));
    }

    @Test
    public void assistantEmptyStateDoesNotInventStorageEvidence() {
        DashboardCatalog.AssistantSummary summary =
            DashboardCatalog.createAssistantSummary(null);

        assertNotNull(summary);
        assertEquals(DashboardCatalog.ASSISTANT_EMPTY_STATE, summary.message);
        assertTrue(summary.fileCount < 0);
        assertTrue(summary.potentialSavingsBytes < 0);
        assertFalse(summary.hasDeletionAction);
    }
}

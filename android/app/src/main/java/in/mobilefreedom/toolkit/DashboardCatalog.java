package in.mobilefreedom.toolkit;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/** Local display catalogue only; performs no storage access or file operations. */
public final class DashboardCatalog {
    public static final String ASSISTANT_ID = "ai-storage-assistant";
    public static final String ASSISTANT_TITLE = "AI Storage Assistant";
    public static final String ASSISTANT_EMPTY_STATE =
            "No storage analysis is available yet. No files have been scanned.";

    private static final List<Tool> TOOLS = Collections.unmodifiableList(Arrays.asList(
        new Tool("image-compressor", "Image Compressor", "इमेज कंप्रेसर", "Images", false),
        new Tool("image-converter", "Image Converter", "इमेज कन्वर्टर", "Images", false),
        new Tool("image-resizer", "Image Resizer", "इमेज रिसाइज़र", "Images", false),
        new Tool("pdf-merger", "PDF Merger", "PDF मर्जर", "PDF", false),
        new Tool("pdf-splitter", "PDF Splitter", "PDF स्प्लिटर", "PDF", false),
        new Tool("image-pdf-converter", "Image ↔ PDF Converter", "इमेज ↔ PDF कन्वर्टर", "PDF", false),
        new Tool("qr-code-generator", "QR Code Generator", "QR कोड जनरेटर", "Utilities", false),
        new Tool("password-generator", "Password Generator", "पासवर्ड जनरेटर", "Utilities", false),
        new Tool("unit-converter", "Unit Converter", "यूनिट कन्वर्टर", "Utilities", false),
        new Tool("text-utilities", "Text Utilities", "टेक्स्ट टूल्स", "Utilities", false),
        new Tool("file-analysis", "File Analysis", "फाइल विश्लेषण", "Files", false)
    ));

    private DashboardCatalog() { }

    public static List<Tool> getTools() { return TOOLS; }

    /** Blank queries return all entries; matching covers IDs and both language labels. */
    public static List<Tool> search(String query) {
        String needle = normalize(query);
        if (needle.isEmpty()) return TOOLS;
        List<Tool> matches = new ArrayList<>();
        for (Tool tool : TOOLS) {
            if (normalize(tool.id).contains(needle)
                    || normalize(tool.englishName).contains(needle)
                    || normalize(tool.hindiName).contains(needle)
                    || normalize(tool.category).contains(needle)) {
                matches.add(tool);
            }
        }
        return Collections.unmodifiableList(matches);
    }

    /** Null or blank clears the filter; otherwise category matching is exact and case-insensitive. */
    public static List<Tool> filterByCategory(String category) {
        String requested = normalize(category);
        if (requested.isEmpty()) return TOOLS;
        List<Tool> matches = new ArrayList<>();
        for (Tool tool : TOOLS) {
            if (normalize(tool.category).equals(requested)) matches.add(tool);
        }
        return Collections.unmodifiableList(matches);
    }

    /** No scan is performed. Unknown values remain -1 and destructive actions stay unavailable. */
    public static AssistantSummary createAssistantSummary(Object evidence) {
        return new AssistantSummary(ASSISTANT_EMPTY_STATE, -1L, -1L, false);
    }

    private static String normalize(String value) {
        if (value == null) return "";
        return Normalizer.normalize(value, Normalizer.Form.NFKC)
                .replace("↔", " ")
                .trim().toLowerCase(Locale.ROOT);
    }

    public static final class Tool {
        public final String id;
        public final String englishName;
        public final String hindiName;
        public final String category;
        public final boolean available;

        private Tool(String id, String englishName, String hindiName,
                     String category, boolean available) {
            this.id = id;
            this.englishName = englishName;
            this.hindiName = hindiName;
            this.category = category;
            this.available = available;
        }
    }

    public static final class AssistantSummary {
        public final String message;
        public final long fileCount;
        public final long potentialSavingsBytes;
        public final boolean hasDeletionAction;

        private AssistantSummary(String message, long fileCount,
                                 long potentialSavingsBytes, boolean hasDeletionAction) {
            this.message = message;
            this.fileCount = fileCount;
            this.potentialSavingsBytes = potentialSavingsBytes;
            this.hasDeletionAction = hasDeletionAction;
        }
    }
}
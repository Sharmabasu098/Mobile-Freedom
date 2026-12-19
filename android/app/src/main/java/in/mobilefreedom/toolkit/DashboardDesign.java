package in.mobilefreedom.toolkit;

/** Central design tokens and contrast helpers for the native M13 dashboard. */
public final class DashboardDesign {
    public static final int NAVY = 0xFF0B1220;
    public static final int ROYAL_BLUE = 0xFF356AE6;
    public static final int MINT = 0xFF55D6B0;
    public static final int LIGHT_BACKGROUND = 0xFFF3F6FC;
    public static final int DARK_BACKGROUND = NAVY;
    public static final int LIGHT_SURFACE = 0xFFFFFFFF;
    public static final int DARK_SURFACE = 0xFF151F32;
    public static final int LIGHT_TEXT = 0xFF17243B;
    public static final int DARK_TEXT = 0xFFF3F7FF;
    public static final int LIGHT_MUTED = 0xFF52627A;
    public static final int DARK_MUTED = 0xFFA9B8D0;
    public static final int LIGHT_SELECTED_NAV = 0xFF2457C5;
    public static final int DARK_SELECTED_NAV = MINT;
    public static final int LIGHT_ASSISTANT_SURFACE = 0xFFE8F8F3;
    public static final int DARK_ASSISTANT_SURFACE = 0xFF19384A;
    public static final int LIGHT_ASSISTANT_TEXT = 0xFF123B38;
    public static final int DARK_ASSISTANT_TEXT = 0xFFC6E9DF;
    public static final int MIN_TOUCH_TARGET_DP = 48;
    public static final int NAV_ITEM_MIN_HEIGHT_DP = 64;

    private DashboardDesign() { }

    public static int navigationTextColor(boolean dark, boolean selected) {
        if (selected) return dark ? DARK_SELECTED_NAV : LIGHT_SELECTED_NAV;
        return dark ? DARK_MUTED : LIGHT_MUTED;
    }

    public static double contrastRatio(int foreground, int background) {
        double a = luminance(foreground);
        double b = luminance(background);
        double lighter = Math.max(a, b);
        double darker = Math.min(a, b);
        return (lighter + 0.05d) / (darker + 0.05d);
    }

    private static double luminance(int color) {
        double r = linear((color >> 16) & 0xFF);
        double g = linear((color >> 8) & 0xFF);
        double b = linear(color & 0xFF);
        return 0.2126d * r + 0.7152d * g + 0.0722d * b;
    }

    private static double linear(int channel) {
        double value = channel / 255.0d;
        return value <= 0.04045d ? value / 12.92d
                : Math.pow((value + 0.055d) / 1.055d, 2.4d);
    }

    public static float fontScale(String preference) {
        if ("large".equals(preference)) return 1.15f;
        if ("largest".equals(preference)) return 1.30f;
        return 1.0f;
    }

    public static String toolIcon(String id) {
        if (id == null) return "";
        switch (id) {
            case "image-compressor": return "▧";
            case "image-converter": return "⇄";
            case "image-resizer": return "↗";
            case "pdf-merger": return "▤";
            case "pdf-splitter": return "✂";
            case "image-pdf-converter": return "⇄";
            case "image-pdf-converter": return "⇄";
            case "qr-code-generator": return "▦";
            case "password-generator": return "⌑";
            case "unit-converter": return "⇌";
            case "text-utilities": return "T";
            case "file-analysis": return "▣";
            default: return "";
        }
    }

    public static String navigationIcon(String destination) {
        if ("home".equals(destination)) return "⌂";
        if ("tools".equals(destination)) return "▦";
        if ("assistant".equals(destination)) return "✦";
        if ("settings".equals(destination)) return "⚙";
        return "";
    }
}

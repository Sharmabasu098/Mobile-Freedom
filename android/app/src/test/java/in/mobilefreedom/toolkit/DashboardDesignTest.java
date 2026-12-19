package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import org.junit.Test;

/** M13 premium visual-system contract. RED until DashboardDesign is implemented. */
public final class DashboardDesignTest {
    private Class<?> design() {
        try { return Class.forName("in.mobilefreedom.toolkit.DashboardDesign"); }
        catch (ClassNotFoundException e) {
            throw new AssertionError("M13 RED: DashboardDesign tokens are not implemented", e);
        }
    }
    private int color(String field) throws Exception {
        Field f=design().getField(field);
        return f.getInt(null);
    }
    private int navColor(boolean dark, boolean selected) throws Exception {
        Method m=design().getMethod("navigationTextColor", boolean.class, boolean.class);
        return (Integer)m.invoke(null,dark,selected);
    }
    private double contrast(int foreground,int background) throws Exception {
        return (Double)design().getMethod("contrastRatio",int.class,int.class)
                .invoke(null,foreground,background);
    }
    @Test public void premiumBrandPaletteIsLocked() throws Exception {
        assertEquals(0xFF0B1220,color("NAVY"));
        assertEquals(0xFF356AE6,color("ROYAL_BLUE"));
        assertEquals(0xFF55D6B0,color("MINT"));
    }
    @Test public void lightAndDarkSurfacesAreDistinct() throws Exception {
        assertEquals(0xFFF3F6FC,color("LIGHT_BACKGROUND"));
        assertEquals(0xFF0B1220,color("DARK_BACKGROUND"));
        assertEquals(0xFFFFFFFF,color("LIGHT_SURFACE"));
        assertEquals(0xFF151F32,color("DARK_SURFACE"));
    }
    @Test public void primaryTextMeetsReadableContrastInBothThemes() throws Exception {
        assertTrue(contrast(color("LIGHT_TEXT"),color("LIGHT_BACKGROUND"))>=7.0);
        assertTrue(contrast(color("DARK_TEXT"),color("DARK_BACKGROUND"))>=7.0);
    }
    @Test public void mutedTextMeetsAccessibleContrastInBothThemes() throws Exception {
        assertTrue(contrast(color("LIGHT_MUTED"),color("LIGHT_BACKGROUND"))>=4.5);
        assertTrue(contrast(color("DARK_MUTED"),color("DARK_BACKGROUND"))>=4.5);
    }
    @Test public void bottomNavigationLabelsHaveReadableSelectedAndUnselectedStates() throws Exception {
        assertTrue(contrast(navColor(false,true),color("LIGHT_SURFACE"))>=4.5);
        assertTrue(contrast(navColor(false,false),color("LIGHT_SURFACE"))>=4.5);
        assertTrue(contrast(navColor(true,true),color("DARK_SURFACE"))>=4.5);
        assertTrue(contrast(navColor(true,false),color("DARK_SURFACE"))>=4.5);
    }
    @Test public void navigationTouchTargetMeetsMinimum() throws Exception {
        assertTrue(color("MIN_TOUCH_TARGET_DP")>=48);
        assertTrue(color("NAV_ITEM_MIN_HEIGHT_DP")>=64);
    }
    @Test public void toolIconsAreProvidedForEveryCatalogueEntry() throws Exception {
        Method m=design().getMethod("toolIcon",String.class);
        for(DashboardCatalog.Tool tool:DashboardCatalog.getTools()) {
            String icon=(String)m.invoke(null,tool.id);
            assertNotNull(icon);
            assertFalse(icon.trim().isEmpty());
        }
    }
    @Test public void normalLargeAndLargestFontPreferencesHaveStableScales() throws Exception {
        Method m=design().getMethod("fontScale",String.class);
        assertEquals(1.0f,(Float)m.invoke(null,"normal"),0.001f);
        assertEquals(1.15f,(Float)m.invoke(null,"large"),0.001f);
        assertEquals(1.30f,(Float)m.invoke(null,"largest"),0.001f);
    }
    @Test public void assistantUsesDistinctMintSurfaceAndAccessibleText() throws Exception {
        assertEquals(0xFFE8F8F3,color("LIGHT_ASSISTANT_SURFACE"));
        assertEquals(0xFF19384A,color("DARK_ASSISTANT_SURFACE"));
        assertTrue(contrast(color("LIGHT_ASSISTANT_TEXT"),color("LIGHT_ASSISTANT_SURFACE"))>=4.5);
        assertTrue(contrast(color("DARK_ASSISTANT_TEXT"),color("DARK_ASSISTANT_SURFACE"))>=4.5);
    }
}

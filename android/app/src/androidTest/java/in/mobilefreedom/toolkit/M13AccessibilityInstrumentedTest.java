package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.app.Activity;
import android.graphics.Rect;
import android.os.ParcelFileDescriptor;
import android.provider.Settings;
import android.view.View;
import android.view.ViewGroup;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.TextView;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.rule.ActivityTestRule;

import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.BufferedReader;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

/**
 * M13 A11Y test-first instrumentation contract.
 * Runs against the real Activity/window so measured bounds, insets and hit targets
 * are not inferred from design tokens alone.
 */
@RunWith(AndroidJUnit4.class)
public final class M13AccessibilityInstrumentedTest {
    @Rule public final ActivityTestRule<MainActivity> activityRule =
            new ActivityTestRule<>(MainActivity.class);

    private float originalFontScale;

    @Before public void rememberFontScale() {
        originalFontScale = Settings.System.getFloat(
                InstrumentationRegistry.getInstrumentation().getTargetContext()
                        .getContentResolver(), Settings.System.FONT_SCALE, 1.0f);
    }

    @After public void restoreFontScale() throws Exception {
        setFontScale(originalFontScale);
    }

    private void setFontScale(float scale) throws Exception {
        InstrumentationRegistry.getInstrumentation().getUiAutomation()
                .executeShellCommand("settings put system font_scale " + scale).close();
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        activityRule.getActivity().runOnUiThread(() -> activityRule.getActivity().recreate());
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
    }

    private static int dp(Activity activity, int value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }

    private static void collectTextViews(View view, List<TextView> output) {
        if (view instanceof TextView) output.add((TextView) view);
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                collectTextViews(group.getChildAt(i), output);
            }
        }
    }

    private TextView caption(Activity activity, String expected) {
        List<TextView> all = new ArrayList<>();
        collectTextViews(activity.findViewById(android.R.id.content), all);
        for (TextView candidate : all) {
            if (expected.contentEquals(candidate.getText())) return candidate;
        }
        fail("Missing bottom navigation label: " + expected);
        return null;
    }

    private void assertCaptionFullyVisible(Activity activity, String label) {
        TextView caption = caption(activity, label);
        assertTrue(label + " must be laid out", caption.getWidth() > 0 && caption.getHeight() > 0);
        assertNotNull(label + " must have a text layout", caption.getLayout());
        int lastLine = caption.getLayout().getLineCount() - 1;
        int textBottom = caption.getLayout().getLineBottom(lastLine);
        assertTrue(label + " text is clipped inside TextView",
                textBottom <= caption.getHeight() - caption.getCompoundPaddingBottom());

        Rect visible = new Rect();
        assertTrue(label + " must have a visible global rectangle",
                caption.getGlobalVisibleRect(visible));
        assertEquals(label + " visible height must equal measured height",
                caption.getHeight(), visible.height());

        View item = (View) caption.getParent();
        Rect itemVisible = new Rect();
        assertTrue(label + " navigation item must be visible",
                item.getGlobalVisibleRect(itemVisible));
        assertEquals(label + " item must not be vertically clipped",
                item.getHeight(), itemVisible.height());
    }

    @Test public void a11y0201_normalFont_navigationLabelsAreVisible() {
        Activity activity = activityRule.getActivity();
        assertCaptionFullyVisible(activity, "Home");
        assertCaptionFullyVisible(activity, "Tools");
        assertCaptionFullyVisible(activity, "AI");
        assertCaptionFullyVisible(activity, "Settings");
    }

    @Test public void a11y0202_largeFont_navigationItemsGrowToFitContent() throws Exception {
        setFontScale(1.5f);
        Activity activity = activityRule.getActivity();
        assertCaptionFullyVisible(activity, "Home");
        assertCaptionFullyVisible(activity, "Tools");
        assertCaptionFullyVisible(activity, "AI");
        assertCaptionFullyVisible(activity, "Settings");
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            View item = (View) caption(activity, label).getParent();
            assertTrue(label + " navigation item must meet 48dp touch height",
                    item.getHeight() >= dp(activity, 48));
        }
    }

    @Test public void a11y0203_maximumConfiguredFont_navigationLabelsRemainVisible() throws Exception {
        setFontScale(2.0f);
        Activity activity = activityRule.getActivity();
        assertCaptionFullyVisible(activity, "Home");
        assertCaptionFullyVisible(activity, "Tools");
        assertCaptionFullyVisible(activity, "AI");
        assertCaptionFullyVisible(activity, "Settings");
    }

    @Test public void a11y0301_textViewBoundsContainEveryNavigationLabel() throws Exception {
        setFontScale(2.0f);
        Activity activity = activityRule.getActivity();
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            TextView view = caption(activity, label);
            assertNotNull(label + " layout missing", view.getLayout());
            assertTrue(label + " final text line exceeds TextView bounds",
                    view.getLayout().getLineBottom(view.getLayout().getLineCount() - 1)
                            <= view.getHeight() - view.getCompoundPaddingBottom());
        }
    }

    @Test public void a11y0401_navigationAndLabelsAreNotClippedByParents() throws Exception {
        setFontScale(2.0f);
        Activity activity = activityRule.getActivity();
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            assertCaptionFullyVisible(activity, label);
            View item = (View) caption(activity, label).getParent();
            View nav = (View) item.getParent();
            assertFalse(label + " item has zero visible area", nav.getHeight() == 0);
        }
    }

    @Test public void a11y0501_navigationRemainsAboveSystemNavigationArea() throws Exception {
        setFontScale(2.0f);
        Activity activity = activityRule.getActivity();
        View content = activity.findViewById(android.R.id.content);
        View decor = activity.getWindow().getDecorView();
        View nav = (View) caption(activity, "Home").getParent().getParent();
        Rect navRect = new Rect();
        Rect decorRect = new Rect();
        assertTrue(nav.getGlobalVisibleRect(navRect));
        assertTrue(decor.getGlobalVisibleRect(decorRect));
        assertTrue("Bottom navigation must remain inside the visible app window",
                decorRect.contains(navRect));
        assertTrue("Bottom navigation must have positive visible height", navRect.height() > 0);
    }

    @Test public void a11y0601_allNavigationItemsMeetMinimumTouchTarget() {
        Activity activity = activityRule.getActivity();
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            View item = (View) caption(activity, label).getParent();
            assertTrue(label + " width below 48dp", item.getWidth() >= dp(activity, 48));
            assertTrue(label + " height below 48dp", item.getHeight() >= dp(activity, 48));
        }
    }

    @Test public void a11y0701_navigationItemsDoNotOverlap() {
        Activity activity = activityRule.getActivity();
        View[] items = new View[4];
        String[] labels = {"Home", "Tools", "AI", "Settings"};
        for (int i = 0; i < labels.length; i++) {
            items[i] = (View) caption(activity, labels[i]).getParent();
        }
        for (int i = 0; i < items.length; i++) {
            Rect first = new Rect();
            assertTrue(items[i].getGlobalVisibleRect(first));
            for (int j = i + 1; j < items.length; j++) {
                Rect second = new Rect();
                assertTrue(items[j].getGlobalVisibleRect(second));
                assertFalse(labels[i] + " overlaps " + labels[j], Rect.intersects(first, second));
            }
        }
    }

    @Test public void a11y0901_navigationLabelsExposeAccessibleNames() {
        Activity activity = activityRule.getActivity();
        String[] labels = {"Home", "Tools", "AI", "Settings"};
        for (String label : labels) {
            View item = (View) caption(activity, label).getParent();
            assertEquals(label, item.getContentDescription());
            assertTrue(label + " must be accessibility focusable", item.isFocusable());
        }
    }

    @Test public void a11y0902_navigationItemsAreClickable() {
        Activity activity = activityRule.getActivity();
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            View item = (View) caption(activity, label).getParent();
            assertTrue(label + " must be clickable", item.isClickable());
        }
    }
}

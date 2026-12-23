package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.app.Activity;
import android.os.ParcelFileDescriptor;
import android.provider.Settings;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewParent;
import android.widget.HorizontalScrollView;
import android.widget.TextView;

import androidx.test.ext.junit.rules.ActivityScenarioRule;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Rule;
import org.junit.rules.ExternalResource;
import org.junit.rules.RuleChain;
import org.junit.rules.TestRule;
import org.junit.Test;
import org.junit.runner.RunWith;
import androidx.test.ext.junit.runners.AndroidJUnit4;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Isolated a11y1001 test. The system font scale is set before MainActivity is
 * launched and restored only after ActivityScenario has closed.
 */
@RunWith(AndroidJUnit4.class)
public final class M13A11y1001LargeFontInstrumentedTest {
    private float originalFontScale;
    private final ActivityScenarioRule<MainActivity> scenarioRule =
            new ActivityScenarioRule<>(MainActivity.class);

    private final TestRule configureFontScaleRule = new ExternalResource() {
        @Override protected void before() {
            originalFontScale = Settings.System.getFloat(
                    InstrumentationRegistry.getInstrumentation().getTargetContext()
                            .getContentResolver(), Settings.System.FONT_SCALE, 1.0f);
            runShellCommand("settings put system font_scale 2.0");
            InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        }

        @Override protected void after() {
            runShellCommand("settings put system font_scale " + originalFontScale);
            InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        }
    };

    @Rule public final TestRule lifecycleRules =
            RuleChain.outerRule(configureFontScaleRule).around(scenarioRule);

    private static void runShellCommand(String command) {
        try {
            ParcelFileDescriptor descriptor = InstrumentationRegistry.getInstrumentation()
                    .getUiAutomation(0).executeShellCommand(command);
            try (InputStream output = new ParcelFileDescriptor.AutoCloseInputStream(descriptor)) {
                byte[] buffer = new byte[1024];
                while (output.read(buffer) != -1) { }
            }
        } catch (IOException error) {
            throw new AssertionError("Shell command failed: " + command, error);
        }
    }

    private TextView findText(View root, String expected) {
        if (root instanceof TextView && expected.contentEquals(((TextView) root).getText())) {
            return (TextView) root;
        }
        if (root instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) root;
            for (int i = 0; i < group.getChildCount(); i++) {
                TextView found = findText(group.getChildAt(i), expected);
                if (found != null) return found;
            }
        }
        return null;
    }

    private boolean hasHorizontalScrollAncestor(View view) {
        ViewParent parent = view.getParent();
        while (parent instanceof View) {
            if (parent instanceof HorizontalScrollView) return true;
            parent = parent.getParent();
        }
        return false;
    }

    @Test public void a11y1001_largeFontCategoryChipsStaySingleLineAndHorizontallyScrollable() {
        scenarioRule.getScenario().onActivity(activity -> {
            for (String category : new String[]{"All", "Images", "PDF", "Utilities", "Files"}) {
                TextView chip = findText(activity.getWindow().getDecorView(), category);
                assertNotNull(category + " category chip must be present", chip);
                assertEquals(category + " category chip must be single-line", 1, chip.getMaxLines());
                assertTrue(category + " category chip must not wrap",
                        chip.getLayout() != null && chip.getLayout().getLineCount() == 1);
                assertTrue(category + " category chip must be in horizontal scroll row",
                        hasHorizontalScrollAncestor(chip));
            }
        });
    }
}

package in.mobilefreedom.toolkit;

import static org.junit.Assert.*;

import android.app.Activity;
import android.app.Application;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.graphics.Rect;
import android.os.ParcelFileDescriptor;
import android.provider.Settings;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewParent;
import android.widget.TextView;
import android.widget.HorizontalScrollView;

import androidx.lifecycle.Lifecycle;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.ext.junit.rules.ActivityScenarioRule;
import androidx.test.platform.app.InstrumentationRegistry;

import org.junit.Rule;
import org.junit.rules.ExternalResource;
import org.junit.rules.RuleChain;
import org.junit.rules.TestRule;
import org.junit.Test;
import org.junit.runner.RunWith;

import java.io.IOException;
import java.io.InputStream;
import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

/**
 * M13 A11Y test-first instrumentation contract.
 * Exercises the real Activity/window, not only design tokens.
 */
@RunWith(AndroidJUnit4.class)
public final class M13AccessibilityInstrumentedTest {
    private float originalFontScale;

    private final ActivityScenarioRule<MainActivity> scenarioRule =
            new ActivityScenarioRule<>(MainActivity.class);

    private final TestRule restoreFontScaleRule = new ExternalResource() {
        @Override protected void before() {
            originalFontScale = Settings.System.getFloat(
                    InstrumentationRegistry.getInstrumentation().getTargetContext()
                            .getContentResolver(), Settings.System.FONT_SCALE, 1.0f);
        }

        @Override protected void after() {
            // Restore while instrumentation is still attached and before
            // ActivityScenarioRule performs its independent DESTROYED transition.
            runShellCommand("settings put system font_scale " + originalFontScale);
            InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        }
    };

    @Rule public final TestRule lifecycleRules =
            // Close ActivityScenario before restoring the system font scale.
            // Restoring the setting while the Activity is still managed can
            // leave it PAUSED during ActivityScenarioRule teardown.
            RuleChain.outerRule(restoreFontScaleRule).around(scenarioRule);

    private static void runShellCommand(String command) {
        try {
            ParcelFileDescriptor descriptor = InstrumentationRegistry.getInstrumentation()
                    .getUiAutomation(0).executeShellCommand(command);
            try (InputStream output = new ParcelFileDescriptor.AutoCloseInputStream(descriptor)) {
                byte[] buffer = new byte[1024];
                while (output.read(buffer) != -1) {
                    // Drain command output so the shell process can exit cleanly.
                }
            }
        } catch (IOException error) {
            throw new AssertionError("Shell command failed: " + command, error);
        }
    }

    private Activity activity() {
        AtomicReference<Activity> result = new AtomicReference<>();
        scenarioRule.getScenario().onActivity(result::set);
        return result.get();
    }

    private void setFontScale(float scale) throws Exception {
        // Updating Settings.System.FONT_SCALE dispatches a configuration change.
        // Android automatically relaunches the Activity for that change; calling
        // ActivityScenario.recreate() here causes a second overlapping relaunch
        // and can leave ActivityScenario paused during teardown.
        runShellCommand("settings put system font_scale " + scale);
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        // Synchronize with the system-driven configuration relaunch, then
        // explicitly return the scenario to RESUMED before the rule tears it down.
        // Without this, Android may leave the Activity PAUSED after a font-scale
        // update and ActivityScenarioRule.close() can time out waiting for DESTROYED.
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        scenarioRule.getScenario().moveToState(Lifecycle.State.RESUMED);
        scenarioRule.getScenario().onActivity(a -> { });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
    }

    // Test-only readiness observation: do not infer TTS readiness from elapsed time.
    // The production readiness flag is read reflectively to avoid adding a UI/API hook.
    private boolean isTtsEngineReady(Activity activity) {
        try {
            Field ready = MainActivity.class.getDeclaredField("speechEngineReady");
            ready.setAccessible(true);
            return ready.getBoolean(activity);
        } catch (ReflectiveOperationException error) {
            throw new AssertionError("Unable to inspect TTS engine readiness", error);
        }
    }

    // Diagnostic-only observation of the Activity's existing TTS instance.
    // This does not create a second engine or change production code.
    private void logTtsInitializationEvidence(Activity activity, String tag) {
        try {
            Field readyField = MainActivity.class.getDeclaredField("speechEngineReady");
            readyField.setAccessible(true);
            boolean ready = readyField.getBoolean(activity);

            Field engineField = MainActivity.class.getDeclaredField("textToSpeech");
            engineField.setAccessible(true);
            android.speech.tts.TextToSpeech engine =
                    (android.speech.tts.TextToSpeech) engineField.get(activity);

            Log.i(tag, "APP_TTS_STATE speechEngineReady=" + ready
                    + " enginePresent=" + (engine != null)
                    + " defaultEngine=" + android.speech.tts.TextToSpeech.getDefaultEngine(
                            activity));

            if (engine != null) {
                int languageResult = engine.setLanguage(new java.util.Locale("hi", "IN"));
                Log.i(tag, "APP_TTS_HINDI_SET_LANGUAGE_RESULT=" + languageResult
                        + " LANG_AVAILABLE="
                        + android.speech.tts.TextToSpeech.LANG_AVAILABLE
                        + " LANG_COUNTRY_AVAILABLE="
                        + android.speech.tts.TextToSpeech.LANG_COUNTRY_AVAILABLE
                        + " LANG_COUNTRY_VAR_AVAILABLE="
                        + android.speech.tts.TextToSpeech.LANG_COUNTRY_VAR_AVAILABLE
                        + " LANG_MISSING_DATA="
                        + android.speech.tts.TextToSpeech.LANG_MISSING_DATA
                        + " LANG_NOT_SUPPORTED="
                        + android.speech.tts.TextToSpeech.LANG_NOT_SUPPORTED);
                Log.i(tag, "APP_TTS_LANGUAGE_AFTER_PROBE=" + engine.getLanguage());
            }
        } catch (ReflectiveOperationException | RuntimeException error) {
            Log.e(tag, "APP_TTS_DIAGNOSTIC_ERROR", error);
        }
    }

    private void awaitTtsEngineReady() {
        long deadline = SystemClock.uptimeMillis() + 15000L;
        while (SystemClock.uptimeMillis() < deadline) {
            AtomicReference<Boolean> ready = new AtomicReference<>(false);
            scenarioRule.getScenario().onActivity(a -> ready.set(isTtsEngineReady(a)));
            if (Boolean.TRUE.equals(ready.get())) return;
            InstrumentationRegistry.getInstrumentation().waitForIdleSync();
            // Condition-based polling; the timeout is a failure bound, not a fixed startup delay.
            SystemClock.sleep(50L);
        }
        AtomicReference<Activity> currentActivity = new AtomicReference<>();
        scenarioRule.getScenario().onActivity(currentActivity::set);
        if (currentActivity.get() != null) {
            logTtsInitializationEvidence(currentActivity.get(), "M13_A11Y1202_LIFECYCLE");
        }
        Log.e("M13_A11Y1202_LIFECYCLE",
                "APP_TTS_READY_TIMEOUT elapsedMs=15000");
        fail("TextToSpeech engine did not report ready before voice-control interaction");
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

    private void assertAllEnglishLabelsVisible(Activity activity) {
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            assertCaptionFullyVisible(activity, label);
        }
    }

    @Test public void a11y0201_normalFont_navigationLabelsAreVisible() {
        assertAllEnglishLabelsVisible(activity());
    }

    @Test public void a11y0202_largeFont_navigationItemsGrowToFitContent() throws Exception {
        setFontScale(1.5f);
        Activity activity = activity();
        assertAllEnglishLabelsVisible(activity);
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            View item = (View) caption(activity, label).getParent();
            assertTrue(label + " navigation item must meet 48dp touch height",
                    item.getHeight() >= dp(activity, 48));
        }
    }

    @Test public void a11y0203_twoTimesFontScale_navigationLabelsRemainVisible() throws Exception {
        setFontScale(2.0f);
        assertAllEnglishLabelsVisible(activity());
    }

    @Test public void a11y0301_textViewBoundsContainEveryNavigationLabel() throws Exception {
        setFontScale(2.0f);
        Activity activity = activity();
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
        Activity activity = activity();
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            assertCaptionFullyVisible(activity, label);
            View item = (View) caption(activity, label).getParent();
            assertTrue(label + " parent navigation must have height", ((View) item.getParent()).getHeight() > 0);
        }
    }

    @Test public void a11y0501_navigationRemainsInsideVisibleAppWindow() throws Exception {
        setFontScale(2.0f);
        Activity activity = activity();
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
        Activity activity = activity();
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            View item = (View) caption(activity, label).getParent();
            assertTrue(label + " width below 48dp", item.getWidth() >= dp(activity, 48));
            assertTrue(label + " height below 48dp", item.getHeight() >= dp(activity, 48));
        }
    }

    @Test public void a11y0701_navigationItemsDoNotOverlap() {
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        Activity activity = activity();
        String[] labels = {"Home", "Tools", "AI", "Settings"};
        View[] items = new View[labels.length];
        for (int i = 0; i < labels.length; i++) {
            items[i] = (View) caption(activity, labels[i]).getParent();
        }
        // All navigation items are siblings in one horizontal LinearLayout.
        // Compare their actual parent-relative layout bounds, not clipped global
        // visible rectangles, which can be identical during emulator transitions.
        for (int i = 0; i < items.length; i++) {
            assertTrue(labels[i] + " must have a positive layout width", items[i].getWidth() > 0);
            for (int j = i + 1; j < items.length; j++) {
                boolean separated = items[i].getRight() <= items[j].getLeft()
                        || items[j].getRight() <= items[i].getLeft();
                assertTrue(labels[i] + " overlaps " + labels[j], separated);
            }
        }
    }

    @Test public void a11y1101_settingsExposeThreeFontSizeOptions() {
        scenarioRule.getScenario().onActivity(a -> {
            TextView settings = findText(a.getWindow().getDecorView(), "Settings");
            assertNotNull("Settings navigation must be present", settings);
            ((View) settings.getParent()).performClick();
        });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        scenarioRule.getScenario().onActivity(a -> {
            View decor = a.getWindow().getDecorView();
            assertNotNull("Normal font option missing", findText(decor, "Normal"));
            assertNotNull("Large font option missing", findText(decor, "Large"));
            assertNotNull("Largest font option missing", findText(decor, "Largest"));
        });
    }

    @Test public void a11y0901_navigationLabelsExposeAccessibleNamesAndFocus() {
        Activity activity = activity();
        for (String label : new String[]{"Home", "Tools", "AI", "Settings"}) {
            View item = (View) caption(activity, label).getParent();
            assertTrue(label + " must be the accessible name prefix",
                    item.getContentDescription() != null
                            && item.getContentDescription().toString().startsWith(label));
            assertTrue(label + " must be accessibility focusable", item.isFocusable());
            assertTrue(label + " must be clickable", item.isClickable());
        }
    }

    @Test public void a11y0902_hindiNavigationLabelsRemainVisibleAndNamed() {
        Activity activity = activity();
        // Activity does not expose findViewWithTag; search the actual view hierarchy.
        View languageButton = findViewWithContentDescription(
                activity.getWindow().getDecorView(), "भाषा हिंदी में बदलें");
        assertNotNull("Hindi language toggle must be available", languageButton);
        scenarioRule.getScenario().onActivity(a -> languageButton.performClick());
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        scenarioRule.getScenario().onActivity(a -> {
            for (String label : new String[]{"होम", "टूल्स", "AI", "सेटिंग्स"}) {
                assertCaptionFullyVisible(a, label);
                View item = (View) caption(a, label).getParent();
                assertTrue(label + " must be the accessible name prefix",
                        item.getContentDescription() != null
                                && item.getContentDescription().toString().startsWith(label));
            }
        });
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

    private View findViewWithContentDescription(View root, String description) {
        CharSequence actualDescription = root.getContentDescription();
        if (actualDescription != null && description.contentEquals(actualDescription)) return root;
        if (root instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) root;
            for (int i = 0; i < group.getChildCount(); i++) {
                View found = findViewWithContentDescription(group.getChildAt(i), description);
                if (found != null) return found;
            }
        }
        return null;
    }

    @Test public void a11y1201_aiAssistantShowsVisibleSpeakAndStopSpeechControls() {
        final String diagnosticTag = "M13_A11Y1201_LIFECYCLE";
        final Application application = (Application) InstrumentationRegistry.getInstrumentation()
                .getTargetContext().getApplicationContext();
        final Application.ActivityLifecycleCallbacks lifecycleCallbacks =
                new Application.ActivityLifecycleCallbacks() {
            private void record(String event, Activity activity) {
                Log.i(diagnosticTag, event + " activity=" + activity.getClass().getSimpleName()
                        + " finishing=" + activity.isFinishing()
                        + " changingConfig=" + activity.isChangingConfigurations()
                        + " thread=" + Thread.currentThread().getName()
                        + " mainThread=" + (Looper.myLooper() == Looper.getMainLooper()));
            }
            @Override public void onActivityCreated(Activity a, android.os.Bundle b) { record("CREATED", a); }
            @Override public void onActivityStarted(Activity a) { record("STARTED", a); }
            @Override public void onActivityResumed(Activity a) { record("RESUMED", a); }
            @Override public void onActivityPaused(Activity a) { record("PAUSED", a); }
            @Override public void onActivityStopped(Activity a) { record("STOPPED", a); }
            @Override public void onActivitySaveInstanceState(Activity a, android.os.Bundle b) { record("SAVE_INSTANCE", a); }
            @Override public void onActivityDestroyed(Activity a) { record("DESTROYED", a); }
        };
        application.registerActivityLifecycleCallbacks(lifecycleCallbacks);
        Log.i(diagnosticTag, "TEST_BEGIN thread=" + Thread.currentThread().getName()
                + " mainThread=" + (Looper.myLooper() == Looper.getMainLooper()));
        new Handler(Looper.getMainLooper()).post(() ->
                Log.i(diagnosticTag, "MAIN_LOOPER_HEARTBEAT thread="
                        + Thread.currentThread().getName()
                        + " alive=" + Thread.currentThread().isAlive()));
        scenarioRule.getScenario().onActivity(a -> {
            TextView ai = findText(a.getWindow().getDecorView(), "AI");
            assertNotNull("AI navigation item must be present", ai);
            ((View) ai.getParent()).performClick();
        });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        awaitTtsEngineReady();
        scenarioRule.getScenario().onActivity(a -> {
            TextView speak = findText(a.getWindow().getDecorView(), "Speak Status");
            TextView stop = findText(a.getWindow().getDecorView(), "Stop Speech");
            assertNotNull("Speak Status control must be rendered on AI Assistant", speak);
            assertNotNull("Stop Speech control must be rendered on AI Assistant", stop);
            assertTrue("Speak Status must be visible", speak.isShown()
                    && speak.getVisibility() == View.VISIBLE && speak.getWidth() > 0
                    && speak.getHeight() > 0);
            assertTrue("Stop Speech must be visible", stop.isShown()
                    && stop.getVisibility() == View.VISIBLE && stop.getWidth() > 0
                    && stop.getHeight() > 0);
            assertTrue("Speak Status must be enabled and clickable", speak.isEnabled() && speak.isClickable());
            assertTrue("Stop Speech must be enabled and clickable", stop.isEnabled() && stop.isClickable());
            assertTrue("Speak Status must meet 48dp touch height", speak.getHeight() >= dp(a, 48));
            assertTrue("Stop Speech must meet 48dp touch height", stop.getHeight() >= dp(a, 48));
            assertTrue("Speak Status must meet 48dp touch width", speak.getWidth() >= dp(a, 48));
            assertTrue("Stop Speech must meet 48dp touch width", stop.getWidth() >= dp(a, 48));
            assertTrue("Speak Status click must be handled", speak.performClick());
            assertTrue("Stop Speech click must be handled", stop.performClick());
            Log.i(diagnosticTag, "VOICE_CLICKS_COMPLETE speechControls="
                    + speak.isEnabled() + "/" + stop.isEnabled()
                    + " mainLooper=" + Looper.getMainLooper());
        });
    }


    @Test public void a11y1202_hindiDarkLargestFontVoiceControlsRemainVisibleAndUsable()
            throws Exception {
        final String diagnosticTag = "M13_A11Y1202_LIFECYCLE";
        final Application application = (Application) InstrumentationRegistry.getInstrumentation()
                .getTargetContext().getApplicationContext();
        final Application.ActivityLifecycleCallbacks lifecycleCallbacks =
                new Application.ActivityLifecycleCallbacks() {
            private void record(String event, Activity activity) {
                Log.i(diagnosticTag, event + " activity=" + activity.getClass().getSimpleName()
                        + " finishing=" + activity.isFinishing()
                        + " changingConfig=" + activity.isChangingConfigurations()
                        + " thread=" + Thread.currentThread().getName()
                        + " mainThread=" + (Looper.myLooper() == Looper.getMainLooper()));
            }
            @Override public void onActivityCreated(Activity a, android.os.Bundle b) { record("CREATED", a); }
            @Override public void onActivityStarted(Activity a) { record("STARTED", a); }
            @Override public void onActivityResumed(Activity a) { record("RESUMED", a); }
            @Override public void onActivityPaused(Activity a) { record("PAUSED", a); }
            @Override public void onActivityStopped(Activity a) { record("STOPPED", a); }
            @Override public void onActivitySaveInstanceState(Activity a, android.os.Bundle b) { record("SAVE_INSTANCE", a); }
            @Override public void onActivityDestroyed(Activity a) { record("DESTROYED", a); }
        };
        application.registerActivityLifecycleCallbacks(lifecycleCallbacks);
        Log.i(diagnosticTag, "TEST_BEGIN thread=" + Thread.currentThread().getName()
                + " mainThread=" + (Looper.myLooper() == Looper.getMainLooper()));
        new Handler(Looper.getMainLooper()).post(() ->
                Log.i(diagnosticTag, "MAIN_LOOPER_HEARTBEAT thread="
                        + Thread.currentThread().getName()
                        + " alive=" + Thread.currentThread().isAlive()));
        setFontScale(2.0f);

        scenarioRule.getScenario().onActivity(a -> {
            View languageToggle = findViewWithContentDescription(
                    a.getWindow().getDecorView(), "भाषा हिंदी में बदलें");
            if (languageToggle != null) {
                languageToggle.performClick();
            }
        });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();

        scenarioRule.getScenario().onActivity(a -> {
            TextView settings = findText(a.getWindow().getDecorView(), "सेटिंग्स");
            assertNotNull("Hindi Settings navigation must be present", settings);
            ((View) settings.getParent()).performClick();
        });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();

        scenarioRule.getScenario().onActivity(a -> {
            View decor = a.getWindow().getDecorView();
            TextView lightValue = findText(decor, "लाइट");
            if (lightValue != null) {
                TextView themeToggle = findText(decor, "थीम बदलें");
                assertNotNull("Hindi theme toggle must be present", themeToggle);
                themeToggle.performClick();
            }
            assertNotNull("Dark theme must be active for this test",
                    findText(decor, "डार्क"));
        });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();

        scenarioRule.getScenario().onActivity(a -> {
            TextView largest = findText(a.getWindow().getDecorView(), "सबसे बड़ा");
            assertNotNull("Hindi Largest font option must be present", largest);
            largest.performClick();
        });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();

        scenarioRule.getScenario().onActivity(a -> {
            TextView ai = findText(a.getWindow().getDecorView(), "AI");
            assertNotNull("AI navigation item must be present in Hindi", ai);
            ((View) ai.getParent()).performClick();
        });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        awaitTtsEngineReady();

        scenarioRule.getScenario().onActivity(a -> {
            View decor = a.getWindow().getDecorView();
            TextView speak = findText(decor, "स्थिति सुनें");
            TextView stop = findText(decor, "बोलना रोकें");
            assertNotNull("Hindi Speak Status control must be visible", speak);
            assertNotNull("Hindi Stop Speech control must be visible", stop);
            for (TextView control : new TextView[]{speak, stop}) {
                assertTrue("Voice control must be shown", control.isShown()
                        && control.getVisibility() == View.VISIBLE
                        && control.getWidth() > 0 && control.getHeight() > 0);
                assertTrue("Voice control must meet 48dp touch height",
                        control.getHeight() >= dp(a, 48));
                assertTrue("Voice control must meet 48dp touch width",
                        control.getWidth() >= dp(a, 48));
                assertTrue("Voice control must be enabled and clickable",
                        control.isEnabled() && control.isClickable());
                assertTrue("Voice control click must be handled", control.performClick());
            }
            for (String label : new String[]{"होम", "टूल्स", "AI", "सेटिंग्स"}) {
                assertCaptionFullyVisible(a, label);
            }
        });
    }

}

package in.mobilefreedom.toolkit;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.util.Log;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.HorizontalScrollView;
import android.widget.ScrollView;
import android.widget.TextView;
import android.speech.tts.TextToSpeech;
import java.util.Locale;

import java.util.ArrayList;
import java.util.List;

/**
 * Native, offline-first M13 home dashboard. This screen is catalogue-only:
 * it does not request storage permissions, scan files, or mutate user data.
 */
public final class MainActivity extends Activity {
    private static final String STATE_HINDI = "m13_hindi";
    private static final String STATE_DARK = "m13_dark";
    private static final String STATE_PAGE = "m13_page";
    private static final String STATE_CATEGORY = "m13_category";
    private static final String STATE_QUERY = "m13_query";
    private static final String STATE_FONT_SIZE = "m13_font_size";

    private boolean hindi;
    private boolean dark;
    private String page = "home";
    private String category = "All";
    private String query = "";
    private String fontSize = "normal";
    private LinearLayout root;
    private LinearLayout content;
    private EditText searchField;
    private TextToSpeech textToSpeech;
    private boolean speechEngineReady;

    private float fontMultiplier() { return DashboardDesign.fontScale(fontSize); }

    private int bg() { return dark ? DashboardDesign.DARK_BACKGROUND : DashboardDesign.LIGHT_BACKGROUND; }
    private int surface() { return dark ? DashboardDesign.DARK_SURFACE : DashboardDesign.LIGHT_SURFACE; }
    private int text() { return dark ? DashboardDesign.DARK_TEXT : DashboardDesign.LIGHT_TEXT; }
    private int muted() { return dark ? DashboardDesign.DARK_MUTED : DashboardDesign.LIGHT_MUTED; }
    private int accent() { return DashboardDesign.MINT; }
    private int blue() { return DashboardDesign.ROYAL_BLUE; }
    private int border() { return Color.parseColor(dark ? "#33445F" : "#D8E1EE"); }

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        dark = (getResources().getConfiguration().uiMode
                & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        if (savedInstanceState != null) {
            hindi = savedInstanceState.getBoolean(STATE_HINDI, false);
            dark = savedInstanceState.getBoolean(STATE_DARK, dark);
            page = savedInstanceState.getString(STATE_PAGE, "home");
            category = savedInstanceState.getString(STATE_CATEGORY, "All");
            query = savedInstanceState.getString(STATE_QUERY, "");
            fontSize = savedInstanceState.getString(STATE_FONT_SIZE, fontSize);
        } else {
            fontSize = getPreferences(MODE_PRIVATE).getString(STATE_FONT_SIZE, "normal");
        }
        final int activityInstance = System.identityHashCode(this);
        Log.i("M13_TTS_DIAGNOSTIC", "TTS_INIT_REQUEST activityInstance="
                + activityInstance + " thread=" + Thread.currentThread().getName());
        textToSpeech = new TextToSpeech(this, status -> {
            Log.i("M13_TTS_DIAGNOSTIC", "TTS_ON_INIT activityInstance="
                    + activityInstance + " status=" + status
                    + " thread=" + Thread.currentThread().getName()
                    + " mainThread=" + (android.os.Looper.myLooper()
                            == android.os.Looper.getMainLooper()));
            speechEngineReady = status == TextToSpeech.SUCCESS;
            Log.i("M13_TTS_DIAGNOSTIC", "TTS_READY_FLAG activityInstance="
                    + activityInstance + " ready=" + speechEngineReady);
            if (speechEngineReady) configureSpeechLanguage();
        });
        render();
    }

    private void configureSpeechLanguage() {
        if (textToSpeech == null || !speechEngineReady) return;
        Locale locale = hindi ? new Locale("hi", "IN") : Locale.US;
        int result = textToSpeech.setLanguage(locale);
        if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
            speechEngineReady = false;
        }
    }

    private void speakStatus() {
        if (textToSpeech == null || !speechEngineReady) return;
        configureSpeechLanguage();
        if (!speechEngineReady) return;
        String message = hindi
                ? "अभी स्टोरेज विश्लेषण उपलब्ध नहीं है। कोई फ़ाइल स्कैन नहीं की गई है।"
                : "No storage analysis is available yet. No files have been scanned.";
        textToSpeech.speak(message, TextToSpeech.QUEUE_FLUSH, null, "mobile-freedom-status");
    }

    private void stopSpeech() {
        if (textToSpeech != null) textToSpeech.stop();
    }

    @Override protected void onDestroy() {
        stopSpeech();
        if (textToSpeech != null) {
            textToSpeech.shutdown();
            textToSpeech = null;
        }
        speechEngineReady = false;
        super.onDestroy();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        out.putBoolean(STATE_HINDI, hindi);
        out.putBoolean(STATE_DARK, dark);
        out.putString(STATE_PAGE, page);
        out.putString(STATE_CATEGORY, category);
        out.putString(STATE_QUERY, searchField == null ? query : searchField.getText().toString());
        out.putString(STATE_FONT_SIZE, fontSize);
        super.onSaveInstanceState(out);
    }

    private int dp(float value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }

    private GradientDrawable shape(int color, int strokeColor, int radius) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(color);
        drawable.setCornerRadius(dp(radius));
        if (strokeColor != 0) drawable.setStroke(dp(1), strokeColor);
        return drawable;
    }

    private TextView label(String value, float size, boolean bold, int color) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size * fontMultiplier());
        view.setTextColor(color);
        view.setTypeface(Typeface.create(bold ? "sans-serif-medium" : "sans-serif", Typeface.NORMAL));
        view.setIncludeFontPadding(true);
        view.setGravity(Gravity.CENTER_VERTICAL);
        return view;
    }

    private LinearLayout column() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        return layout;
    }

    private LinearLayout row() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.HORIZONTAL);
        layout.setGravity(Gravity.CENTER_VERTICAL);
        return layout;
    }

    private void gap(LinearLayout parent, int height) {
        View space = new View(this);
        parent.addView(space, new LinearLayout.LayoutParams(1, dp(height)));
    }

    private void render() {
        searchField = null;
        root = column();
        root.setBackgroundColor(bg());
        root.setFocusable(true);
        root.setFocusableInTouchMode(true);

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout pageBody = column();
        pageBody.setPadding(dp(20), dp(22), dp(20), dp(28));
        scroll.addView(pageBody, new ScrollView.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(scroll, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        header(pageBody);
        gap(pageBody, 20);
        content = column();
        pageBody.addView(content, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        if ("tools".equals(page)) renderToolsPage();
        else if ("assistant".equals(page)) renderAssistantPage();
        else if ("settings".equals(page)) renderSettingsPage();
        else renderHomePage();

        bottomNavigation();
        setContentView(root);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            int bottomInset = insets.getSystemWindowInsetBottom();
            view.setPadding(view.getPaddingLeft(), view.getPaddingTop(),
                    view.getPaddingRight(), bottomInset);
            return insets;
        });
        getWindow().setStatusBarColor(bg());
        getWindow().setNavigationBarColor(surface());
        int systemUi = dark ? 0 :
                (View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        getWindow().getDecorView().setSystemUiVisibility(systemUi);
    }

    private void header(LinearLayout parent) {
        LinearLayout top = row();
        LinearLayout brand = column();
        TextView name = label("Mobile Freedom", 23, true, text());
        TextView tagline = label(hindi ? "आपके ज़रूरी मोबाइल टूल्स" : "Your essential mobile toolkit", 13, false, muted());
        brand.addView(name);
        brand.addView(tagline);
        top.addView(brand, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        Button language = smallButton(hindi ? "हिंदी" : "EN");
        language.setContentDescription(hindi ? "Switch language to English" : "भाषा हिंदी में बदलें");
        language.setOnClickListener(v -> { hindi = !hindi; render(); });
        top.addView(language);
        parent.addView(top);
    }

    private Button smallButton(String value) {
        Button button = new Button(this);
        button.setText(value);
        button.setTextSize(12 * fontMultiplier());
        button.setAllCaps(false);
        button.setTextColor(text());
        button.setMinHeight(dp(42));
        button.setPadding(dp(12), 0, dp(12), 0);
        button.setBackground(shape(surface(), border(), 14));
        return button;
    }

    private TextView sectionTitle(String title, String subtitle) {
        LinearLayout block = column();
        block.addView(label(title, 20, true, text()));
        if (subtitle != null) {
            TextView sub = label(subtitle, 13, false, muted());
            block.addView(sub);
        }
        content.addView(block);
        gap(content, 14);
        return (TextView) block.getChildAt(0);
    }

    private void renderHomePage() {
        TextView greeting = label(hindi ? "नमस्ते! आज क्या करना है?" : "What would you like to do today?", 23, true, text());
        greeting.setMaxLines(2);
        content.addView(greeting);
        gap(content, 6);
        content.addView(label(hindi ? "तेज़, आसान और आपकी गोपनीयता का सम्मान करने वाले टूल्स।" :
                "Simple tools, thoughtfully designed around your privacy.", 13, false, muted()));
        gap(content, 18);

        assistantCard();
        gap(content, 22);

        LinearLayout titleRow = row();
        titleRow.addView(label(hindi ? "आपके टूल्स" : "Your tools", 19, true, text()),
                new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        Button seeAll = smallButton(hindi ? "सभी देखें" : "See all");
        seeAll.setOnClickListener(v -> { page = "tools"; render(); });
        titleRow.addView(seeAll);
        content.addView(titleRow);
        gap(content, 12);
        addSearch(content);
        gap(content, 10);
        addCategoryChips(content);
        gap(content, 12);
        addToolCards(content, query, category, true);
    }

    private void assistantCard() {
        LinearLayout card = column();
        card.setPadding(dp(18), dp(18), dp(18), dp(18));
        card.setBackground(shape(dark ? DashboardDesign.DARK_ASSISTANT_SURFACE : DashboardDesign.LIGHT_ASSISTANT_SURFACE,
                dark ? Color.parseColor("#28546A") : Color.parseColor("#D2F0E7"), 24));
        TextView eyebrow = label("✦  " + (hindi ? "स्मार्ट स्टोरेज साथी" : "SMART STORAGE COMPANION"),
                12, true, DashboardDesign.MINT);
        card.addView(eyebrow);
        gap(card, 8);
        TextView title = label("AI Storage Assistant", 21, true,
                dark ? DashboardDesign.DARK_ASSISTANT_TEXT : DashboardDesign.LIGHT_ASSISTANT_TEXT);
        card.addView(title);
        gap(card, 5);
        card.addView(label(hindi ? "अपनी स्टोरेज स्थिति समझने में मदद पाएँ। अभी कोई फ़ाइल स्कैन नहीं हुई है।" :
                "Understand your storage with clear, evidence-based guidance. No files have been scanned yet.",
                14, false, dark ? DashboardDesign.DARK_ASSISTANT_TEXT : Color.parseColor("#315F56")));
        gap(card, 12);
        Button open = new Button(this);
        open.setText(hindi ? "Assistant खोलें  →" : "Open Assistant  →");
        open.setAllCaps(false);
        open.setTextColor(Color.WHITE);
        open.setBackground(shape(Color.parseColor("#167D6B"), 0, 14));
        open.setMinHeight(dp(46));
        open.setOnClickListener(v -> { page = "assistant"; render(); });
        card.addView(open, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        content.addView(card);
    }

    private void addSearch(LinearLayout parent) {
        EditText field = new EditText(this);
        searchField = field;
        field.setSingleLine(true);
        field.setTextSize(15 * fontMultiplier());
        field.setTextColor(text());
        field.setHintTextColor(muted());
        field.setHint(hindi ? "टूल खोजें..." : "Search tools...");
        field.setText(query);
        field.setPadding(dp(15), 0, dp(15), 0);
        field.setBackground(shape(surface(), border(), 14));
        field.setMinHeight(dp(52));
        field.setContentDescription(hindi ? "टूल खोजें" : "Search tools");
        field.addTextChangedListener(new android.text.TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) { }
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {
                query = s.toString();
                if (content != null) {
                    int index = content.indexOfChild(field);
                    if (index >= 0 && index + 4 < content.getChildCount()) {
                        content.removeViewAt(index + 4);
                        addToolCardsAt(content, query, category, true, index + 4);
                    }
                }
            }
            @Override public void afterTextChanged(android.text.Editable s) { }
        });
        parent.addView(field, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(52)));
    }

    private void addCategoryChips(LinearLayout parent) {
        String[] categories = {"All", "Images", "PDF", "Utilities", "Files"};
        String[] hi = {"सभी", "इमेज", "PDF", "यूटिलिटी", "फ़ाइल"};
        // Keep every category label on one line. At larger system font scales,
        // chips grow to their text width and the row scrolls horizontally instead
        // of squeezing labels into equal-width cells or clipping their text.
        HorizontalScrollView chipScroller = new HorizontalScrollView(this);
        chipScroller.setHorizontalScrollBarEnabled(false);
        chipScroller.setFillViewport(false);
        chipScroller.setClipToPadding(false);
        LinearLayout chips = row();
        chips.setClipChildren(false);
        for (int i = 0; i < categories.length; i++) {
            final String item = categories[i];
            Button chip = new Button(this);
            chip.setText(hindi ? hi[i] : item);
            chip.setTextSize(11 * fontMultiplier());
            chip.setAllCaps(false);
            chip.setSingleLine(true);
            chip.setMaxLines(1);
            chip.setMinHeight(dp(DashboardDesign.MIN_TOUCH_TARGET_DP));
            chip.setMinWidth(dp(64));
            chip.setPadding(dp(14), dp(4), dp(14), dp(4));
            boolean selected = category.equals(item);
            chip.setTextColor(selected ? Color.WHITE : text());
            chip.setBackground(shape(selected ? blue() : surface(), selected ? 0 : border(), 18));
            chip.setOnClickListener(v -> {
                category = item;
                // Preserve query and focus state; only replace chip and result regions.
                render();
            });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.setMargins(dp(3), 0, dp(3), 0);
            chips.addView(chip, lp);
        }
        chipScroller.addView(chips, new HorizontalScrollView.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        parent.addView(chipScroller, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
    }

    private void renderToolsPage() {
        sectionTitle(hindi ? "टूल लाइब्रेरी" : "Tool library",
                hindi ? "सभी 10 टूल एक जगह" : "All 10 tools, in one place");
        addSearch(content);
        gap(content, 10);
        addCategoryChips(content);
        gap(content, 12);
        addToolCards(content, query, category, false);
    }

    private void addToolCards(LinearLayout parent, String search, String filter, boolean compact) {
        addToolCardsAt(parent, search, filter, compact, parent.getChildCount());
    }

    private void addToolCardsAt(LinearLayout parent, String search, String filter,
                                boolean compact, int index) {
        List<DashboardCatalog.Tool> matches = new ArrayList<>();
        for (DashboardCatalog.Tool tool : DashboardCatalog.search(search)) {
            if ("All".equals(filter) || tool.category.equalsIgnoreCase(filter)) matches.add(tool);
        }
        if (matches.isEmpty()) {
            TextView empty = label(hindi ? "कोई मेल खाता टूल नहीं मिला।" : "No matching tools found.", 14, false, muted());
            parent.addView(empty, index);
            return;
        }
        LinearLayout list = column();
        for (DashboardCatalog.Tool tool : matches) {
            LinearLayout card = row();
            card.setPadding(dp(14), dp(12), dp(12), dp(12));
            card.setBackground(shape(surface(), border(), 16));
            TextView icon = label(DashboardDesign.toolIcon(tool.id), 23, true, dark ? DashboardDesign.MINT : DashboardDesign.ROYAL_BLUE);
            icon.setGravity(Gravity.CENTER);
            icon.setBackground(shape(dark ? Color.parseColor("#20334B") : Color.parseColor("#EDF2FF"), 0, 14));
            LinearLayout.LayoutParams iconLp = new LinearLayout.LayoutParams(dp(46), dp(46));
            iconLp.rightMargin = dp(12);
            card.addView(icon, iconLp);
            LinearLayout info = column();
            String name = hindi ? tool.hindiName : tool.englishName;
            info.addView(label(name, 16, true, text()));
            info.addView(label(tool.category, 12, false, muted()));
            card.addView(info, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            TextView status = label(hindi ? "जल्द आ रहा है" : "Coming soon", 10, true, muted());
            status.setGravity(Gravity.CENTER);
            status.setTextSize(11 * fontMultiplier());
            status.setPadding(dp(9), dp(7), dp(9), dp(7));
            status.setBackground(shape(dark ? Color.parseColor("#0D1728") : Color.parseColor("#F1F5FC"), border(), 14));
            status.setContentDescription(name + (hindi ? " अभी उपलब्ध नहीं" : " currently unavailable"));
            card.addView(status);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.bottomMargin = dp(8);
            list.addView(card, lp);
        }
        parent.addView(list, index);
    }

    private void renderAssistantPage() {
        sectionTitle(hindi ? "AI स्टोरेज असिस्टेंट" : "AI Storage Assistant",
                hindi ? "स्पष्ट जानकारी, बिना अनुमान के" : "Clear guidance, without invented numbers");
        LinearLayout card = column();
        card.setPadding(dp(18), dp(18), dp(18), dp(18));
        card.setBackground(shape(surface(), border(), 18));
        card.addView(label("✦", 26, true, accent()));
        gap(card, 8);
        card.addView(label(hindi ? "अभी विश्लेषण उपलब्ध नहीं है" : "No storage analysis available yet",
                18, true, text()));
        gap(card, 8);
        card.addView(label(DashboardCatalog.ASSISTANT_EMPTY_STATE, 14, false, muted()));
        gap(card, 12);
        card.addView(label(hindi ?
                "जब तक सुरक्षित और स्पष्ट अनुमति-आधारित विश्लेषण उपलब्ध नहीं होता, कोई फ़ाइल संख्या, बचत या डुप्लिकेट का दावा नहीं किया जाएगा।" :
                "No file count, savings estimate, or duplicate claim will be shown until a safe, evidence-backed analysis exists.",
                13, false, muted()));
        gap(card, 16);
        Button speak = voiceButton(hindi ? "स्थिति सुनें" : "Speak Status", true);
        speak.setOnClickListener(v -> speakStatus());
        card.addView(speak, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        gap(card, 8);
        Button stop = voiceButton(hindi ? "बोलना रोकें" : "Stop Speech", false);
        stop.setOnClickListener(v -> stopSpeech());
        card.addView(stop, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        content.addView(card);
    }

    private Button voiceButton(String title, boolean primary) {
        Button button = new Button(this);
        button.setText(title);
        button.setAllCaps(false);
        button.setTextSize(14 * fontMultiplier());
        button.setTextColor(primary ? Color.WHITE : text());
        button.setMinHeight(dp(48));
        button.setMinimumHeight(dp(48));
        button.setPadding(dp(16), dp(8), dp(16), dp(8));
        button.setBackground(shape(primary ? Color.parseColor("#167D6B") : surface(), primary ? 0 : border(), 16));
        button.setContentDescription(title);
        button.setFocusable(true);
        return button;
    }

    private void renderSettingsPage() {
        sectionTitle(hindi ? "सेटिंग्स" : "Settings",
                hindi ? "अपने अनुभव को अपनी पसंद के अनुसार रखें" : "Make the app feel right for you");
        settingRow(hindi ? "भाषा" : "Language", hindi ? "हिंदी" : "English",
                hindi ? "Switch to English" : "हिंदी में बदलें", () -> { hindi = !hindi; render(); });
        gap(content, 10);
        settingRow(hindi ? "थीम" : "Appearance", dark ? (hindi ? "डार्क" : "Dark") :
                (hindi ? "लाइट" : "Light"), hindi ? "थीम बदलें" : "Toggle theme",
                () -> { dark = !dark; render(); });
        gap(content, 18);
        fontSizeSettings();
        gap(content, 18);
        TextView privacy = label(hindi ?
                "गोपनीयता पहले: होम स्क्रीन कोई स्टोरेज अनुमति नहीं माँगती और न ही फ़ाइलें स्कैन या बदलती है।" :
                "Privacy first: Home does not request storage permission, scan files, or modify your data.",
                13, false, muted());
        privacy.setPadding(dp(15), dp(14), dp(15), dp(14));
        privacy.setBackground(shape(surface(), border(), 14));
        content.addView(privacy);
    }

    private void fontSizeSettings() {
        TextView heading = label(hindi ? "अक्षर का आकार" : "Font size", 15, true, text());
        content.addView(heading);
        gap(content, 4);
        content.addView(label(hindi ? "ऐप में दिखने वाले अक्षरों का आकार चुनें।" :
                "Choose the text size used throughout the app.", 12, false, muted()));
        gap(content, 10);
        LinearLayout choices = row();
        String[] ids = {"normal", "large", "largest"};
        String[] english = {"Normal", "Large", "Largest"};
        String[] hindiLabels = {"सामान्य", "बड़ा", "सबसे बड़ा"};
        for (int i = 0; i < ids.length; i++) {
            final String choice = ids[i];
            boolean selected = fontSize.equals(choice);
            Button option = new Button(this);
            option.setText(hindi ? hindiLabels[i] : english[i]);
            option.setAllCaps(false);
            option.setTextSize(12 * fontMultiplier());
            option.setMinHeight(dp(48));
            option.setPadding(dp(3), dp(4), dp(3), dp(4));
            option.setTextColor(selected ? Color.WHITE : text());
            option.setBackground(shape(selected ? blue() : surface(),
                    selected ? 0 : border(), 14));
            option.setContentDescription((hindi ? hindiLabels[i] : english[i])
                    + (selected ? (hindi ? ", चुना गया" : ", selected") : ""));
            option.setSelected(selected);
            option.setOnClickListener(v -> {
                fontSize = choice;
                getPreferences(MODE_PRIVATE).edit().putString(STATE_FONT_SIZE, choice).apply();
                render();
            });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
            lp.setMargins(i == 0 ? 0 : dp(4), 0, i == 2 ? 0 : dp(4), 0);
            choices.addView(option, lp);
        }
        content.addView(choices, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
    }

    private void settingRow(String title, String value, String action, Runnable callback) {
        LinearLayout card = row();
        card.setPadding(dp(14), dp(12), dp(12), dp(12));
        card.setBackground(shape(surface(), border(), 14));
        LinearLayout words = column();
        words.addView(label(title, 15, true, text()));
        words.addView(label(value, 12, false, muted()));
        card.addView(words, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        Button button = smallButton(action);
        button.setOnClickListener(v -> callback.run());
        card.addView(button);
        content.addView(card);
    }

    private void bottomNavigation() {
        LinearLayout nav = row();
        nav.setPadding(dp(10), dp(8), dp(10), dp(8));
        nav.setBackground(shape(surface(), border(), 0));
        nav.setElevation(dp(10));
        String[] ids = {"home", "tools", "assistant", "settings"};
        String[] en = {"Home", "Tools", "AI", "Settings"};
        String[] hi = {"होम", "टूल्स", "AI", "सेटिंग्स"};
        for (int i = 0; i < ids.length; i++) {
            final String target = ids[i];
            boolean selected = page.equals(target);
            LinearLayout item = column();
            item.setGravity(Gravity.CENTER);
            item.setPadding(dp(3), dp(7), dp(3), dp(7));
            item.setMinimumHeight(dp(DashboardDesign.NAV_ITEM_MIN_HEIGHT_DP));
            item.setBackground(shape(selected
                    ? (dark ? Color.parseColor("#244765") : Color.parseColor("#E5EDFF"))
                    : Color.TRANSPARENT, 0, 14));
            TextView glyph = label(DashboardDesign.navigationIcon(target), 21, true,
                    DashboardDesign.navigationTextColor(dark, selected));
            glyph.setGravity(Gravity.CENTER);
            TextView caption = label(hindi ? hi[i] : en[i], 13, true,
                    DashboardDesign.navigationTextColor(dark, selected));
            caption.setGravity(Gravity.CENTER);
            item.addView(glyph);
            item.addView(caption);
            item.setContentDescription((hindi ? hi[i] : en[i]) + (selected ? (hindi ? ", चुना गया" : ", selected") : ""));
            item.setFocusable(true);
            item.setClickable(true);
            item.setOnClickListener(v -> { page = target; render(); });
            nav.addView(item, new LinearLayout.LayoutParams(
                    0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        }
        root.addView(nav, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
    }

    @Override public void onBackPressed() {
        if (!"home".equals(page)) {
            page = "home";
            render();
        } else {
            super.onBackPressed();
        }
    }
}

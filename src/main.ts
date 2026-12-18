/**
 * Mobile Freedom
 * M4.1 — Responsive Homepage Foundation
 * M4.2 — Live Category and Search Result Count
 */

import "./style.css";
import { createVoiceHomepageController } from "./tools/intelligence/voiceHomepageController";
import { createVoiceInputController, createVoiceOutputController } from "./tools/intelligence/voiceBrowserAdapter";

import { bindHomepageCommandSubmit, dispatchHomepageTool } from "./tools/intelligence/homepageCommandBoundary";
import { getCommandUiCopy } from "./tools/intelligence/commandUi";
import { createShortTermMemory } from "./tools/intelligence/shortTermMemory";

import {
  compressImage,
  processImage,
} from "./tools/image/imageEngine";
import { mergePdfFiles } from "./tools/pdf/pdfMerger";
import { splitPdfFile } from "./tools/pdf/pdfSplitter";
import { convertImagesToPdf, convertPdfToImages } from "./tools/pdf/imagePdfConverter";
import QRCode from "qrcode";

import {
  analyzeFiles,
  findLargeFiles,
  calculateTotalSize,
} from "./tools/storage/fileAnalysis";

import { findExactDuplicates } from "./tools/storage/findDuplicates";
import { findSimilarPhotos } from "./tools/storage/similarPhotos";
import { summarizeStorage } from "./tools/storage/storageDashboard";
import { renderStorageDashboard } from "./tools/storage/storageDashboardView";
import { createBrowserStorageHistoryStore } from "./tools/storage/storageHistory";
import { analyzeStorageHistory } from "./tools/storage/storageTrendAnalysis";
import { predictStorageHistory } from "./tools/storage/storagePrediction";
import { renderStorageHistoryPanel } from "./tools/storage/storageDashboardView";
import { filterMediaFiles } from "./tools/storage/mediaFiles";
import { generateStorageAssistantResponse } from "./tools/storage/storageAssistant";
import { resetStorageAssistantEvidence, isCurrentStorageAssistantSelection } from "./tools/storage/storageAssistantSession";

type Language = "en" | "hi";
type Category = "all" | "image" | "document" | "utility";
type FontSize = "normal" | "large" | "largest";
const FONT_SIZE_STORAGE_KEY = "mobile-freedom-font-size";

function readSavedFontSize(): FontSize {
  try {
    const saved = localStorage.getItem(FONT_SIZE_STORAGE_KEY);
    return saved === "large" || saved === "largest" ? saved : "normal";
  } catch {
    return "normal";
  }
}

// VF-02.2 — Short-Term Memory wired into the homepage command workflow.
const shortTermMemory = createShortTermMemory();
const commandMemoryScope = "mobile-freedom-home-command";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error(
    'Mobile Freedom initialization failed: element "#app" was not found.'
  );
}

const translations = {
  en: {
    tagline: "Useful tools. A little more freedom.",
    aiHeading: "AI Assistant",
    aiDescription: "Enter a command or use voice input to work with available tools.",
    settingsHeading: "Settings",
    settingsDescription: "Choose your language, theme, and text size.",
    description:
      "Everyday tools designed for your phone, with privacy in mind.",
    search: "Search",
    placeholder: "Search available tools...",
    heading: "Explore tools",
    subtitle: "Choose a category or find a tool.",
    all: "All tools",
    image: "Image tools",
    document: "PDF & Documents",
    utility: "Everyday Utilities",
    privacy: "Privacy comes first",
    privacyText:
      "Our goal is to process files locally wherever practical. Each tool will explain its limitations.",
    planned: "Planned — not available yet",
    empty: "No matching tools found. Try another search.",
    results: (count: number) =>
      `${count} ${count === 1 ? "tool" : "tools"} found.`,
    language: "हिन्दी",
    dark: "Dark theme",
    light: "Light theme",
    fontSize: "Font size",
    navHome: "Home",
    navTools: "Tools",
    navAI: "AI",
    navSettings: "Settings",
    normal: "Normal",
    large: "Large",
    largest: "Largest",
    footer: "Built for mobile. Designed with privacy in mind.",
  },
  hi: {
    tagline: "काम के टूल्स। थोड़ी और आज़ादी।",
    aiHeading: "AI सहायक",
    aiDescription: "उपलब्ध टूल्स के साथ काम करने के लिए कमांड लिखें या आवाज़ से बोलें।",
    settingsHeading: "सेटिंग्स",
    settingsDescription: "अपनी भाषा, थीम और अक्षरों का आकार चुनें।",
    description:
      "आपके मोबाइल के लिए उपयोगी टूल्स, गोपनीयता को ध्यान में रखकर।",
    search: "खोजें",
    placeholder: "उपलब्ध टूल खोजें...",
    heading: "टूल्स देखें",
    subtitle: "श्रेणी चुनें या अपना टूल खोजें।",
    all: "सभी टूल्स",
    image: "इमेज टूल्स",
    document: "PDF और दस्तावेज़",
    utility: "रोज़मर्रा के टूल्स",
    privacy: "गोपनीयता सबसे पहले",
    privacyText:
      "जहाँ संभव होगा, फाइलें ब्राउज़र में ही प्रोसेस करने का लक्ष्य है। हर टूल अपनी सीमाएँ स्पष्ट करेगा।",
    planned: "योजना में — अभी उपलब्ध नहीं",
    empty: "कोई मेल खाता टूल नहीं मिला। दूसरा शब्द आज़माएँ।",
    results: (count: number) => `${count} टूल मिले।`,
    language: "English",
    dark: "डार्क थीम",
    light: "लाइट थीम",
    fontSize: "फ़ॉन्ट आकार",
    navHome: "होम",
    navTools: "टूल्स",
    navAI: "AI",
    navSettings: "सेटिंग्स",
    normal: "सामान्य",
    large: "बड़ा",
    largest: "सबसे बड़ा",
    footer: "मोबाइल के लिए बनाया गया, गोपनीयता को ध्यान में रखकर।",
  },
} as const;

const tools = [
  {
    icon: "🗜️",
    category: "image",
    en: "Image Compressor",
    hi: "इमेज कंप्रेसर",
    descriptionEn: "Reduce image file size.",
    descriptionHi: "तस्वीर का फाइल आकार कम करें।",
    keywords: "compress image photo",
  },
  {
    icon: "🖼️",
    category: "image",
    en: "Image Converter",
    hi: "इमेज कन्वर्टर",
    descriptionEn: "Convert supported image formats.",
    descriptionHi: "समर्थित इमेज फॉर्मेट बदलें।",
    keywords: "convert format jpg png webp",
  },
  {
    icon: "↔️",
    category: "image",
    en: "Image Resizer",
    hi: "इमेज रिसाइज़र",
    descriptionEn: "Change image dimensions.",
    descriptionHi: "तस्वीर का आकार बदलें।",
    keywords: "resize dimensions",
  },
  {
    icon: "📚",
    category: "document",
    en: "PDF Merger",
    hi: "PDF मर्जर",
    descriptionEn: "Combine PDF documents.",
    descriptionHi: "PDF दस्तावेज़ जोड़ें।",
    keywords: "pdf merge combine",
  },
  {
    icon: "✂️",
    category: "document",
    en: "PDF Splitter",
    hi: "PDF स्प्लिटर",
    descriptionEn: "Split PDF documents.",
    descriptionHi: "PDF दस्तावेज़ बाँटें।",
    keywords: "pdf split pages",
  },
  {
    icon: "🔄",
    category: "document",
    en: "Image ↔ PDF Converter",
    hi: "इमेज ↔ PDF कन्वर्टर",
    descriptionEn: "Convert images to PDF and PDF pages to images.",
    descriptionHi: "इमेज से PDF और PDF पेज से इमेज बनाएँ।",
    keywords: "image pdf jpg png webp screenshot convert",
  },
  {
    icon: "▦",
    category: "utility",
    en: "QR Code Generator",
    hi: "QR कोड जनरेटर",
    descriptionEn: "Create QR codes from text or links.",
    descriptionHi: "टेक्स्ट या लिंक से QR कोड बनाएँ।",
    keywords: "qr code link",
  },
  {
    icon: "🔐",
    category: "utility",
    en: "Password Generator",
    hi: "पासवर्ड जनरेटर",
    descriptionEn: "Generate secure random passwords.",
    descriptionHi: "सुरक्षित रैंडम पासवर्ड बनाएँ।",
    keywords: "password secure random",
  },
  {
    icon: "⚖️",
    category: "utility",
    en: "Unit Converter",
    hi: "यूनिट कन्वर्टर",
    descriptionEn: "Convert common measurement units.",
    descriptionHi: "माप की इकाइयाँ बदलें।",
    keywords: "unit convert length weight",
  },
  {
    icon: "✍️",
    category: "utility",
    en: "Text Utilities",
    hi: "टेक्स्ट टूल्स",
    descriptionEn: "Useful everyday text tools.",
    descriptionHi: "रोज़मर्रा के उपयोगी टेक्स्ट टूल्स।",
    keywords: "text words characters",
  },
  {
  icon: "📁",
  category: "utility",
  en: "File Analysis",
  hi: "फाइल विश्लेषण",
  descriptionEn: "Analyze file sizes and find large files.",
  descriptionHi: "फाइल का आकार देखें और बड़ी फाइलें खोजें।",
  keywords: "storage file analysis large files size",
},
] as const;

let language: Language = "en";
let category: Category = "all";
let query = "";
let darkMode = false;
let fontSize: FontSize = readSavedFontSize();

app.innerHTML = `
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="#home">
        <span class="brand-mark" aria-hidden="true">MF</span>
        <span>Mobile Freedom</span>
      </a>
      <div class="header-settings">
        <button class="settings-toggle" id="settings-toggle" type="button"
          aria-expanded="false" aria-controls="settings-controls">
          <span class="settings-toggle-icon" aria-hidden="true">⚙</span>
          <span id="settings-toggle-label">Settings</span>
        </button>
        <section class="settings-popover" id="settings-controls" aria-labelledby="settings-heading" hidden>
          <div class="section-heading">
            <h2 id="settings-heading">Settings</h2>
            <p id="settings-description">Choose your language, theme, and text size.</p>
          </div>
          <div class="settings-controls-grid">
            <button class="control-button" id="language" type="button">हिन्दी</button>
            <button class="control-button" id="theme" type="button">Dark theme</button>
            <label class="font-size-control" for="font-size">
              <span id="font-size-label">Font size</span>
              <select class="control-button" id="font-size" name="font-size">
                <option value="normal">Normal</option>
                <option value="large">Large</option>
                <option value="largest">Largest</option>
              </select>
            </label>
          </div>
        </section>
      </div>
    </div>
  </header>

  <main id="home">
    <section class="hero">
      <div class="container">
        <span class="eyebrow">Private by intention</span>
        <h1 id="hero-title"></h1>
        <p id="hero-description"></p>

        <form class="search-wrap" id="search-form" role="search">
          <label for="search-input" aria-label="Search tools">⌕</label>
          <input id="search-input" type="search" />
          <button type="submit" id="search-button"></button>
        </form>
        <p id="search-status" role="status" aria-live="polite"></p>


      </div>
    </section>

    <section class="section destination-section" id="ai" aria-labelledby="ai-heading">
      <div class="container">
        <div class="section-heading">
          <h2 id="ai-heading">AI Assistant</h2>
          <p id="ai-description">Enter a command or use voice input to work with available tools.</p>
        </div>
                <form class="command-wrap" id="command-form" aria-label="Command input">
                  <label id="command-label" for="command-input"></label>
                  <input id="command-input" type="text" autocomplete="off" />
                  <button id="command-button" type="submit"></button>
                  <button id="command-mic" class="command-mic-button" type="button" aria-label="Start voice input">🎙️</button>
                </form>
                <div class="voice-confirm-controls" id="voice-confirm-controls" hidden>
                  <button id="command-confirm" type="button">Confirm voice command</button>
                  <button id="command-cancel" type="button">Cancel</button>
                </div>
                <div class="voice-playback-controls">
                  <button id="command-speak" type="button">🔊 Speak status</button>
                  <button id="command-stop-speech" type="button">Stop speech</button>
                </div>
                <p id="command-status" role="status" aria-live="polite"></p>
      </div>
    </section>

    <section class="section" id="tools" aria-labelledby="tools-heading">
      <div class="container">
        <div class="section-heading">
          <h2 id="tools-heading"></h2>
          <p id="tools-subtitle"></p>
        </div>

        <nav class="category-list" aria-label="Tool categories">
          <button class="category-button" data-category="all"
            aria-pressed="true" type="button"></button>
          <button class="category-button" data-category="image"
            aria-pressed="false" type="button"></button>
          <button class="category-button" data-category="document"
            aria-pressed="false" type="button"></button>
          <button class="category-button" data-category="utility"
            aria-pressed="false" type="button"></button>
        </nav>

        <div class="tool-grid" id="tool-grid"></div>
        <p class="empty-state" id="empty-state" hidden></p>
      </div>
    </section>





    <section class="section">
      <div class="container">
        <aside class="privacy-banner">
          <span aria-hidden="true">🛡️</span>
          <div>
            <strong id="privacy-title"></strong>
            <p id="privacy-text"></p>
          </div>
        </aside>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© <span id="year"></span> Mobile Freedom</span>
      <span id="footer-text"></span>
    </div>
  </footer>

`;

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);

  if (!found) {
    throw new Error(`Required UI element "${id}" was not found.`);
  }

  return found as T;
}

function renderTools(): void {
  const filtered = tools.filter((tool) => {
    const categoryMatches =
      category === "all" || tool.category === category;

    const searchable =
      `${tool.en} ${tool.hi} ${tool.descriptionEn} ` +
      `${tool.descriptionHi} ${tool.keywords}`;

    return (
      categoryMatches &&
      searchable.toLowerCase().includes(query.toLowerCase())
    );
  });

  // Update the count whenever search, category, or language changes.
  element<HTMLParagraphElement>("search-status").textContent =
    translations[language].results(filtered.length);

  element<HTMLDivElement>("tool-grid").innerHTML = filtered
    .map(
      (tool) => `
        <article class="tool-card">
          <span class="tool-icon" aria-hidden="true">${tool.icon}</span>
          <h3>${language === "en" ? tool.en : tool.hi}</h3>
          <p>${
            language === "en"
              ? tool.descriptionEn
              : tool.descriptionHi
          }</p>
          ${
  tool.en === "Image Compressor"
  ? `<button class="tool-status compressor-open" type="button" data-open-compressor>
      ${language === "en" ? "Open tool" : "टूल खोलें"}
    </button>`
  : tool.en === "Image Converter"
    ? `<button class="tool-status compressor-open" type="button" data-open-converter>
        ${language === "en" ? "Open tool" : "टूल खोलें"}
      </button>`
   : tool.en === "Image Resizer"
      ? `<button class="tool-status compressor-open" type="button" data-open-resizer>
          ${language === "en" ? "Open tool" : "टूल खोलें"}
        </button>`
   : tool.en === "PDF Merger"
      ? `<button class="tool-status compressor-open" type="button" data-open-pdf-merger>
          ${language === "en" ? "Open tool" : "टूल खोलें"}
        </button>`
  : tool.en === "Image ↔ PDF Converter"
     ? `<button class="tool-status compressor-open" type="button" data-open-image-pdf-converter>
        ${language === "en" ? "Open tool" : "टूल खोलें"}
       </button>`
  : tool.en === "QR Code Generator"
     ? `<button
        class="tool-status compressor-open"
        type="button"
        data-open-qr-generator
      >
      ${language === "en" ? "Open tool" : "खोलें"}
    </button>`
  : tool.en === "PDF Splitter"
     ? `<button
        class="tool-status compressor-open"
        type="button"
        data-open-pdf-splitter
      >
      ${language === "en" ? "Open tool" : "टूल खोलें"}
    </button>`         
    : tool.en === "Password Generator"
  ? `<button
      class="tool-status compressor-open"
      type="button"
      data-open-password-generator
    >
      ${language === "en" ? "Open tool" : "टूल खोलें"}
    </button>`
   : tool.en === "Unit Converter"
  ? `
    <button
      class="tool-status compressor-open"
      type="button"
      data-open-unit-converter
    >
      ${language === "en" ? "Open tool" : "टूल खोलें"}
    </button>
  `
    : tool.en === "Text Utilities"
  ? `
    <button
      class="tool-status compressor-open"
      type="button"
      data-open-text-utilities
    >
      ${language === "en" ? "Open tool" : "टूल खोलें"}
    </button>
  `
  : tool.en === "File Analysis"
  ? `
    <button
      class="tool-status compressor-open"
      type="button"
      data-open-file-analysis
    >
      ${language === "en" ? "Open tool" : "टूल खोलें"}
    </button>
  `
  : `<span class="tool-status">
      ${translations[language].planned}
    </span>`
          }
        </article>
      `
    )
    .join("");

  const empty = element<HTMLParagraphElement>("empty-state");
  empty.hidden = filtered.length > 0;
  empty.textContent = translations[language].empty;
}

function render(): void {
  const t = translations[language];

  document.documentElement.lang = language;

  element("hero-title").textContent = t.tagline;
  element("settings-toggle-label").textContent = t.navSettings;
  element("ai-heading").textContent = t.aiHeading;
  element("ai-description").textContent = t.aiDescription;
  element("settings-heading").textContent = t.settingsHeading;
  element("settings-description").textContent = t.settingsDescription;
  element("hero-description").textContent = t.description;
  element<HTMLInputElement>("search-input").placeholder = t.placeholder;
  const commandCopy = getCommandUiCopy(language);
  element<HTMLLabelElement>("command-label").textContent = commandCopy.label;
  element<HTMLInputElement>("command-input").placeholder = commandCopy.placeholder;
  element("command-button").textContent = commandCopy.submit;
  element<HTMLButtonElement>("command-mic").textContent = language === "en" ? "🎙️ Speak" : "🎙️ बोलें";
  element<HTMLButtonElement>("command-mic").setAttribute("aria-label", language === "en" ? "Start voice input" : "आवाज़ से बोलकर खोजें");
  element<HTMLButtonElement>("command-confirm").textContent = language === "en" ? "Confirm voice command" : "आवाज़ वाला कमांड चलाएँ";
  element<HTMLButtonElement>("command-cancel").textContent = language === "en" ? "Cancel" : "रद्द करें";
  element<HTMLButtonElement>("command-speak").textContent = language === "en" ? "🔊 Speak status" : "🔊 स्थिति सुनें";
  element<HTMLButtonElement>("command-stop-speech").textContent = language === "en" ? "Stop speech" : "आवाज़ रोकें";
  element("search-button").textContent = t.search;
  element("tools-heading").textContent = t.heading;
  element("tools-subtitle").textContent = t.subtitle;
  element("privacy-title").textContent = t.privacy;
  element("privacy-text").textContent = t.privacyText;
  element("footer-text").textContent = t.footer;
  element("language").textContent = t.language;

  element("theme").textContent = darkMode ? t.light : t.dark;
  element("font-size-label").textContent = t.fontSize;
  const fontSizeControl = element<HTMLSelectElement>("font-size");
  fontSizeControl.options[0].textContent = t.normal;
  fontSizeControl.options[1].textContent = t.large;
  fontSizeControl.options[2].textContent = t.largest;
  fontSizeControl.value = fontSize;

  const labels: Record<Category, string> = {
    all: t.all,
    image: t.image,
    document: t.document,
    utility: t.utility,
  };

  document
    .querySelectorAll<HTMLButtonElement>("[data-category]")
    .forEach((button) => {
      const key = button.dataset["category"] as Category;
      button.textContent = labels[key];
      button.setAttribute("aria-pressed", String(category === key));
    });

  renderTools();
}

element("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  query = element<HTMLInputElement>("search-input").value.trim();
  renderTools();
});

element<HTMLInputElement>("search-input").addEventListener("input", () => {
  query = element<HTMLInputElement>("search-input").value.trim();
  renderTools();
});

const voiceHomepageController = createVoiceHomepageController({
  input: element<HTMLInputElement>("command-input"),
  form: element<HTMLFormElement>("command-form"),
  createInput: (callbacks) => createVoiceInputController(callbacks),
  createOutput: () => createVoiceOutputController(),
  onTranscriptState: (pending) => {
    element<HTMLDivElement>("voice-confirm-controls").hidden = !pending;
    const status = element<HTMLParagraphElement>("command-status");
    if (pending) {
      status.textContent = language === "hi"
        ? "आवाज़ से मिला टेक्स्ट जाँचें, फिर पुष्टि करें।"
        : "Review the recognized text, then confirm to run it.";
    } else if (
      status.textContent === "आवाज़ से मिला टेक्स्ट जाँचें, फिर पुष्टि करें।" ||
      status.textContent === "Review the recognized text, then confirm to run it."
    ) {
      status.textContent = "";
    }
  },
  getLocale: () => language === "hi" ? "hi-IN" : "en-IN",
  onStatus: (voiceStatus) => {
    const status = element<HTMLParagraphElement>("command-status");
    const messages = language === "hi"
      ? { "voice-error": "आवाज़ पहचानने में समस्या हुई। कृपया अनुमति जाँचें या लिखकर खोजें।", "voice-ended": "आवाज़ सुनना बंद हुआ।", "voice-unavailable": "इस ब्राउज़र में voice input उपलब्ध नहीं है।", "voice-started": "सुन रहा हूँ… अब बोलें।" }
      : { "voice-error": "Voice recognition failed. Check microphone permission or type your command.", "voice-ended": "Voice input ended.", "voice-unavailable": "Voice input is not supported in this browser.", "voice-started": "Listening… speak now." };
    status.textContent = messages[voiceStatus];
  },
});
element<HTMLButtonElement>("command-mic").addEventListener("click", () => {
  voiceHomepageController.start();
});
element<HTMLButtonElement>("command-confirm").addEventListener("click", () => {
  voiceHomepageController.confirmTranscript();
});
element<HTMLButtonElement>("command-cancel").addEventListener("click", () => {
  voiceHomepageController.cancelTranscript();
});
element<HTMLButtonElement>("command-speak").addEventListener("click", () => {
  voiceHomepageController.speakResponse(element<HTMLParagraphElement>("command-status").textContent ?? "");
});
element<HTMLButtonElement>("command-stop-speech").addEventListener("click", () => {
  voiceHomepageController.stopSpeaking();
});

const commandStatus = element<HTMLParagraphElement>("command-status");
bindHomepageCommandSubmit(
  element<HTMLFormElement>("command-form"),
  element<HTMLInputElement>("command-input"),
  shortTermMemory,
  commandMemoryScope,
  {
    clarify: () => {
      commandStatus.textContent = getCommandUiCopy(language).clarify;
    },
    openTool: (toolId) => {
      commandStatus.textContent = "";
      dispatchHomepageTool(toolId, {
        "image-compress": openImageCompressor,
        "image-convert": openImageConverter,
        "image-resize": openImageResizer,
        "pdf-merge": openPdfMerger,
        "pdf-split": openPdfSplitter,
        "image-pdf-convert": openImagePdfConverter,
        "qr-generate": openQrGenerator,
        "password-generate": openPasswordGenerator,
        "unit-convert": openUnitConverter,
        "text-utilities": openTextUtilities,
        "file-analysis": openFileAnalysis,
      });
    },
  },
);

document
  .querySelectorAll<HTMLButtonElement>("[data-category]")
  .forEach((button) => {
    button.addEventListener("click", () => {
      category = button.dataset["category"] as Category;
      render();
    });
  });

element("language").addEventListener("click", () => {
  language = language === "en" ? "hi" : "en";
  render();
});

element("theme").addEventListener("click", () => {
  darkMode = !darkMode;
  document.documentElement.dataset["theme"] = darkMode ? "dark" : "light";
  render();
});

function applyFontSizeSelection(control: HTMLSelectElement): void {
  const selected = control.value;
  fontSize = selected === "large" || selected === "largest" ? selected : "normal";
  control.value = fontSize;
  document.documentElement.dataset["fontSize"] = fontSize;

  try {
    localStorage.setItem(FONT_SIZE_STORAGE_KEY, fontSize);
  } catch {
    // Keep the selected size active for this page even when storage is unavailable.
  }
}

const fontSizeControl = element<HTMLSelectElement>("font-size");
// Persist on both native selection events. Some mobile/browser combinations
// dispatch input before change; handling both keeps the preference durable.
fontSizeControl.addEventListener("input", () => applyFontSizeSelection(fontSizeControl));
fontSizeControl.addEventListener("change", () => applyFontSizeSelection(fontSizeControl));

element("year").textContent = String(new Date().getFullYear());

document.documentElement.dataset["fontSize"] = fontSize;

const settingsToggle = element<HTMLButtonElement>("settings-toggle");
const settingsPanel = element<HTMLElement>("settings-controls");

function setSettingsPanelOpen(open: boolean): void {
  settingsPanel.hidden = !open;
  settingsToggle.setAttribute("aria-expanded", String(open));
}

settingsToggle.addEventListener("click", () => {
  setSettingsPanelOpen(settingsPanel.hidden);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !settingsPanel.hidden) {
    setSettingsPanelOpen(false);
    settingsToggle.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Node)) return;
  if (!settingsPanel.contains(event.target) && !settingsToggle.contains(event.target)) {
    setSettingsPanelOpen(false);
  }
});

render();

console.info("Mobile Freedom: M4 homepage initialized.");

// M5.4 — Image Compressor UI Integration

let compressorObjectUrls: string[] = [];

function openImageCompressor(): void {
  shortTermMemory.update(commandMemoryScope, {
    activeTask: "compress image",
    selectedTool: "image-compress",
    currentComponent: "image-compress",
    toolPurpose: "Reduce image file size",
    progress: "Image Compressor opened",
    pendingAction: "Compress selected image(s)",
    nextStep: "Continue with image compression or a related follow-up",
  });
  const home = element<HTMLElement>("home");

  // Prevent duplicate compressor screens.
  document.getElementById("image-compressor-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "image-compressor-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">
        <h2 id="compressor-heading">
          ${language === "en" ? "Image Compressor" : "इमेज कंप्रेसर"}
        </h2>

        <p>
          ${
            language === "en"
              ? "Compress multiple images locally in this browser."
              : "इस ब्राउज़र में ही एक साथ कई इमेज कंप्रेस करें।"
          }
        </p>

        <button
          class="control-button"
          id="compressor-back"
          type="button"
        >
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:22px;">
          <label for="compressor-file">
            <strong>
              ${language === "en" ? "Choose images" : "इमेज चुनें"}
            </strong>
          </label>

          <input
            id="compressor-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            style="display:block; width:100%; margin-top:12px;"
          />

          <p id="compressor-selection-status" role="status"></p>
        </div>

        <div style="margin-top:22px;">
          <label for="compressor-quality">
            <strong>
              ${language === "en" ? "Image quality" : "इमेज क्वालिटी"}
            </strong>:
            <span id="compressor-quality-value">80%</span>
          </label>

          <input
            id="compressor-quality"
            type="range"
            min="10"
            max="100"
            value="80"
            style="display:block; width:100%; margin-top:12px;"
          />

          <p style="color:var(--muted);">
            ${
              language === "en"
                ? "Lower quality may reduce file size more, but can affect image appearance."
                : "कम क्वालिटी से फाइल छोटी हो सकती है, लेकिन तस्वीर की गुणवत्ता प्रभावित हो सकती है।"
            }
          </p>
        </div>

        <button
          class="control-button"
          id="compressor-run"
          type="button"
          style="margin-top:12px; background:var(--accent); color:white;"
        >
          ${language === "en" ? "Compress All Images" : "सभी इमेज कंप्रेस करें"}
        </button>

        <p id="compressor-status" role="status" aria-live="polite"></p>

        <div id="compressor-result" hidden>
          <h3>
            ${language === "en" ? "Compression results" : "कंप्रेशन परिणाम"}
          </h3>

          <div id="compressor-results-list"></div>
        </div>
      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const backButton =
    screen.querySelector<HTMLButtonElement>("#compressor-back");

  const fileInput =
    screen.querySelector<HTMLInputElement>("#compressor-file");

  const qualityInput =
    screen.querySelector<HTMLInputElement>("#compressor-quality");

  const qualityValue =
    screen.querySelector<HTMLElement>("#compressor-quality-value");

  const selectionStatus =
    screen.querySelector<HTMLParagraphElement>(
      "#compressor-selection-status"
    );

  const runButton =
    screen.querySelector<HTMLButtonElement>("#compressor-run");

  const status =
    screen.querySelector<HTMLParagraphElement>("#compressor-status");

  const result =
    screen.querySelector<HTMLDivElement>("#compressor-result");

  const resultsList =
    screen.querySelector<HTMLDivElement>("#compressor-results-list");

  if (
    !backButton ||
    !fileInput ||
    !qualityInput ||
    !qualityValue ||
    !selectionStatus ||
    !runButton ||
    !status ||
    !result ||
    !resultsList
  ) {
    screen.remove();
    home.hidden = false;
    throw new Error("Image Compressor UI initialization failed.");
  }

  function releaseCompressorUrls(): void {
    for (const url of compressorObjectUrls) {
      URL.revokeObjectURL(url);
    }

    compressorObjectUrls = [];
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

    function createResultCard(fileName: string): HTMLDivElement {
    const card = document.createElement("div");
    card.className = "tool-card";
    card.style.marginTop = "16px";

    const heading = document.createElement("h4");
    heading.textContent = fileName;

    const details = document.createElement("p");

    const downloadLink = document.createElement("a");
    downloadLink.className = "control-button";
    downloadLink.style.display = "inline-block";
    downloadLink.style.textDecoration = "none";
    downloadLink.textContent =
      language === "en"
        ? "Download compressed image"
        : "कंप्रेस की गई इमेज डाउनलोड करें";

    card.append(heading, details, downloadLink);

    if (!resultsList) {
  throw new Error("Compression results list is missing.");
}

resultsList.append(card);

    return card;
     }

  qualityInput.addEventListener("input", () => {
    qualityValue.textContent = `${qualityInput.value}%`;
  });

  fileInput.addEventListener("change", () => {
    releaseCompressorUrls();
    result.hidden = true;
    resultsList.replaceChildren();
    status.textContent = "";

    const files = Array.from(fileInput.files ?? []);

    selectionStatus.textContent =
      language === "en"
        ? `${files.length} image(s) selected.`
        : `${files.length} इमेज चुनी गईं।`;
  });

  runButton.addEventListener("click", async () => {
    const files = Array.from(fileInput.files ?? []);

    if (files.length === 0) {
      status.textContent =
        language === "en"
          ? "Please choose images first."
          : "पहले इमेज चुनें।";
      return;
    }

    releaseCompressorUrls();
    resultsList.replaceChildren();
    result.hidden = true;
    runButton.disabled = true;
    fileInput.disabled = true;

    let successfulCount = 0;
        let failedCount = 0;

    status.textContent =
      language === "en"
        ? `Compressing ${files.length} image(s)...`
        : `${files.length} इमेज कंप्रेस की जा रही हैं...`;

    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];

        const card = createResultCard(file.name);

        const details = card.querySelector<HTMLParagraphElement>("p");
        const downloadLink =
          card.querySelector<HTMLAnchorElement>("a");

        if (!details || !downloadLink) {
          throw new Error("Compression result UI is incomplete.");
        }

                details.textContent =
          language === "en"
            ? `Processing image ${index + 1} of ${files.length}...`
            : `${files.length} में से ${index + 1}वीं इमेज प्रोसेस हो रही है...`;

        try {
          const compressed = await compressImage(file, {
            quality: Number(qualityInput.value) / 100,
          });

          const outputUrl = URL.createObjectURL(compressed.blob);
          compressorObjectUrls.push(outputUrl);

          details.textContent =
            `${language === "en" ? "Original size" : "मूल आकार"}: ` +
            `${formatFileSize(compressed.originalBytes)}\n` +
            `${language === "en" ? "Compressed size" : "कंप्रेस आकार"}: ` +
            `${formatFileSize(compressed.outputBytes)}\n` +
            (
              compressed.sizeReduced
                ? (
                    language === "en"
                      ? `Saved ${formatFileSize(compressed.bytesSaved)} (${compressed.percentageSaved.toFixed(1)}%).`
                      : `${formatFileSize(compressed.bytesSaved)} (${compressed.percentageSaved.toFixed(1)}%) आकार बचा।`
                  )
                : (
                    language === "en"
                      ? "The compressed file is not smaller than the original."
                      : "कंप्रेस की गई फाइल मूल फाइल से छोटी नहीं हुई।"
                  )
            );

          downloadLink.href = outputUrl;
          downloadLink.download =
            `${file.name.replace(/\.[^.]+$/, "")}-compressed.webp`;

          successfulCount++;
        } catch (error) {
          failedCount++;

          details.textContent =
            language === "en"
              ? `Failed: ${
                  error instanceof Error
                    ? error.message
                    : "Image compression failed."
                }`
              : `विफल: ${
                  error instanceof Error
                    ? error.message
                    : "इमेज कंप्रेशन विफल हुआ।"
                }`;

          downloadLink.remove();
        }
      }

      result.hidden = false;

      status.textContent =
        language === "en"
          ? `Finished. ${successfulCount} successful, ${failedCount} failed.`
          : `काम पूरा हुआ। ${successfulCount} सफल, ${failedCount} विफल।`;
    } finally {
      runButton.disabled = false;
      fileInput.disabled = false;
    }
  });

  backButton.addEventListener("click", () => {
    releaseCompressorUrls();
    screen.remove();
    home.hidden = false;
    home.scrollIntoView({ behavior: "auto", block: "start" });
  });

  screen.scrollIntoView({ behavior: "auto", block: "start" });
}

// Open the compressor when its Homepage button is tapped.
document.addEventListener("click", (event) => {
  const target = event.target;

  if (!(target instanceof Element)) {
    return;
  }

  if (target.closest("[data-open-compressor]")) {
    openImageCompressor();
    return;
  }

  if (target.closest("[data-open-converter]")) {
    openImageConverter();
    return;
  }

  if (target.closest("[data-open-resizer]")) {
    openImageResizer();
  }

  if (target.closest("[data-open-pdf-merger]")) {
  openPdfMerger();
  }

  if (target.closest("[data-open-image-pdf-converter]")) {
    openImagePdfConverter();
    return;
  }

  if (target.closest("[data-open-pdf-splitter]")) {
  openPdfSplitter();
  return;
  }

  if (target.closest("[data-open-qr-generator]")) {
  openQrGenerator();
  return;
  }

  if (target.closest("[data-open-password-generator]")) {
  openPasswordGenerator();
  return;
  }

  if (target.closest("[data-open-unit-converter]")) {
  openUnitConverter();
  return;
  }

    if (target.closest("[data-open-text-utilities]")) {
    openTextUtilities();
    return;
    }

  if (target.closest("[data-open-file-analysis]")) {
  openFileAnalysis();
  return;
  }
});

 // M5.3 — Batch Image Format Converter

let converterObjectUrls: string[] = [];

function openImageConverter(): void {
  const home = element<HTMLElement>("home");

  document.getElementById("image-converter-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "image-converter-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">
        <h2>${language === "en" ? "Image Format Converter" : "इमेज फॉर्मेट कन्वर्टर"}</h2>

        <p>
          ${language === "en"
            ? "Convert multiple images to JPEG, PNG, or WebP locally in your browser."
            : "अपने ब्राउज़र में कई इमेज को JPEG, PNG या WebP में कन्वर्ट करें।"}
        </p>

        <button id="converter-back" class="control-button" type="button">
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:20px">
          <label for="converter-file">
            ${language === "en" ? "Choose images" : "इमेज चुनें"}
          </label>
          <input
            id="converter-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            style="display:block;width:100%;margin-top:10px"
          />
          <p id="converter-selection" role="status"></p>
        </div>

        <div style="margin-top:20px">
          <label for="converter-format">
            ${language === "en" ? "Output format" : "आउटपुट फॉर्मेट"}
          </label>
          <select id="converter-format" style="display:block;width:100%;margin-top:10px">
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG</option>
            <option value="image/webp">WebP</option>
          </select>
        </div>

        <div style="margin-top:20px">
          <label for="converter-quality">
            ${language === "en" ? "Quality (for JPEG/WebP)" : "क्वालिटी (JPEG/WebP के लिए)"}
            <span id="converter-quality-value">80%</span>
          </label>
          <input
            id="converter-quality"
            type="range"
            min="10"
            max="100"
            value="80"
            style="display:block;width:100%;margin-top:10px"
          />
        </div>

        <button
          id="converter-run"
          class="control-button"
          type="button"
          style="margin-top:20px;background:var(--accent);color:white"
        >
          ${language === "en" ? "Convert All Images" : "सभी इमेज कन्वर्ट करें"}
        </button>

        <p id="converter-status" role="status" aria-live="polite"></p>

        <div id="converter-result" hidden>
          <h3>${language === "en" ? "Conversion Results" : "कन्वर्ज़न परिणाम"}</h3>
          <div id="converter-results-list"></div>
        </div>
      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const fileInput =
    screen.querySelector<HTMLInputElement>("#converter-file");
  const formatInput =
    screen.querySelector<HTMLSelectElement>("#converter-format");
  const qualityInput =
    screen.querySelector<HTMLInputElement>("#converter-quality");
  const qualityValue =
    screen.querySelector<HTMLElement>("#converter-quality-value");
  const selection =
    screen.querySelector<HTMLParagraphElement>("#converter-selection");
  const runButton =
    screen.querySelector<HTMLButtonElement>("#converter-run");
  const backButton =
    screen.querySelector<HTMLButtonElement>("#converter-back");
  const status =
    screen.querySelector<HTMLParagraphElement>("#converter-status");
  const result =
    screen.querySelector<HTMLDivElement>("#converter-result");
  const resultsList =
    screen.querySelector<HTMLDivElement>("#converter-results-list");

  if (
    !fileInput || !formatInput || !qualityInput || !qualityValue ||
    !selection || !runButton || !backButton || !status ||
    !result || !resultsList
  ) {
    screen.remove();
    home.hidden = false;
    throw new Error("Image Converter UI initialization failed.");
  }

  function releaseConverterUrls(): void {
    converterObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    converterObjectUrls = [];
  }

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  qualityInput.addEventListener("input", () => {
    qualityValue.textContent = `${qualityInput.value}%`;
  });

  formatInput.addEventListener("change", () => {
    qualityInput.disabled = formatInput.value === "image/png";
  });

  qualityInput.disabled = formatInput.value === "image/png";

  fileInput.addEventListener("change", () => {
    releaseConverterUrls();
    resultsList.replaceChildren();
    result.hidden = true;
    status.textContent = "";

    const files = Array.from(fileInput.files ?? []);

    selection.textContent = files.length
      ? (language === "en"
          ? `${files.length} image(s) selected.`
          : `${files.length} इमेज चुनी गईं।`)
      : "";
  });

  runButton.addEventListener("click", async () => {
    const files = Array.from(fileInput.files ?? []);

    if (files.length === 0) {
      status.textContent = language === "en"
        ? "Please choose images first."
        : "पहले इमेज चुनें।";
      return;
    }

    releaseConverterUrls();
    resultsList.replaceChildren();
    result.hidden = true;
    runButton.disabled = true;
    fileInput.disabled = true;
    formatInput.disabled = true;
    qualityInput.disabled = true;

    let succeeded = 0;
    let failed = 0;

    const format = formatInput.value as
      "image/jpeg" | "image/png" | "image/webp";

    const extension = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    }[format];

    status.textContent = language === "en"
      ? `Converting ${files.length} image(s)...`
      : `${files.length} इमेज कन्वर्ट हो रही हैं...`;

    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];

        const card = document.createElement("div");
        card.className = "tool-card";
        card.style.marginTop = "12px";

        const heading = document.createElement("h4");
        heading.textContent = file.name;

        const progress = document.createElement("p");
        progress.textContent = language === "en"
          ? `Processing ${index + 1} of ${files.length}...`
          : `${files.length} में से ${index + 1}वीं इमेज प्रोसेस हो रही है...`;

        const details = document.createElement("p");

        card.append(heading, progress, details);
        resultsList.append(card);

        try {
          const converted = await processImage(file, {
            format,
            quality: Number(qualityInput.value) / 100,
          });

          const url = URL.createObjectURL(converted.blob);
          converterObjectUrls.push(url);

          const download = document.createElement("a");
          download.className = "control-button";
          download.style.display = "inline-block";
          download.style.textDecoration = "none";
          download.href = url;
          download.download =
            `${file.name.replace(/\.[^.]+$/, "")}-converted.${extension}`;
          download.textContent = language === "en"
            ? "Download converted image"
            : "कन्वर्ट की गई इमेज डाउनलोड करें";

          details.textContent =
            `${extension.toUpperCase()} · ${formatBytes(converted.outputBytes)} · ` +
            `${converted.width} × ${converted.height}`;

          card.append(download);
          progress.textContent = language === "en"
            ? "Completed successfully"
            : "सफलतापूर्वक पूरा हुआ";

          succeeded++;
        } catch (error) {
          progress.textContent = language === "en"
            ? "Conversion failed"
            : "कन्वर्ज़न विफल हुआ";

          details.textContent = error instanceof Error
            ? error.message
            : (language === "en"
                ? "Could not convert this image."
                : "इस इमेज को कन्वर्ट नहीं किया जा सका।");

          failed++;
        }
      }

      result.hidden = false;

      status.textContent = language === "en"
        ? `Finished. ${succeeded} successful, ${failed} failed.`
        : `पूरा हुआ। ${succeeded} सफल, ${failed} विफल।`;
    } finally {
      runButton.disabled = false;
      fileInput.disabled = false;
      formatInput.disabled = false;
      qualityInput.disabled = formatInput.value === "image/png";
    }
  });

  backButton.addEventListener("click", () => {
    releaseConverterUrls();
    screen.remove();
    home.hidden = false;
    home.scrollIntoView({ behavior: "auto", block: "start" });
  });

  screen.scrollIntoView({ behavior: "auto", block: "start" });
}


 // M5.5 — Batch Image Resizer

let resizerObjectUrls: string[] = [];

function openImageResizer(): void {
  shortTermMemory.update(commandMemoryScope, {
    activeTask: "resize photo",
    selectedTool: "image-resize",
    currentComponent: "image-resize",
    toolPurpose: "Change image dimensions",
    progress: "Image Resizer opened",
    pendingAction: "Resize selected image(s)",
    nextStep: "Continue resizing or provide a related follow-up",
  });
  const home = element<HTMLElement>("home");

  document.getElementById("image-resizer-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "image-resizer-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">
        <h2>${language === "en" ? "Image Resizer" : "इमेज रिसाइज़र"}</h2>

        <p>
          ${language === "en"
            ? "Resize multiple images locally in your browser."
            : "अपने ब्राउज़र में ही एक साथ कई इमेज का आकार बदलें।"}
        </p>

        <button id="resizer-back" class="control-button" type="button">
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:20px">
          <label for="resizer-file">
            ${language === "en" ? "Choose images" : "इमेज चुनें"}
          </label>
          <input
            id="resizer-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            style="display:block;width:100%;margin-top:10px"
          />
          <p id="resizer-selection" role="status"></p>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:20px">
          <label for="resizer-width">
            ${language === "en" ? "Width (px)" : "चौड़ाई (px)"}
            <input
              id="resizer-width"
              type="number"
              min="1"
              step="1"
              style="display:block;width:100%;margin-top:8px"
            />
          </label>

          <label for="resizer-height">
            ${language === "en" ? "Height (px)" : "ऊँचाई (px)"}
            <input
              id="resizer-height"
              type="number"
              min="1"
              step="1"
              style="display:block;width:100%;margin-top:8px"
            />
          </label>
        </div>

        <label style="display:block;margin-top:16px">
          <input id="resizer-ratio" type="checkbox" checked />
          ${language === "en" ? "Keep aspect ratio" : "अनुपात बनाए रखें"}
        </label>

        <button
          id="resizer-run"
          class="control-button"
          type="button"
          style="margin-top:18px;background:var(--accent);color:white"
        >
          ${language === "en" ? "Resize All Images" : "सभी इमेज का आकार बदलें"}
        </button>

        <p id="resizer-status" role="status" aria-live="polite"></p>

        <div id="resizer-result" hidden>
          <h3>${language === "en" ? "Resize Results" : "रिसाइज़ परिणाम"}</h3>
          <div id="resizer-results-list"></div>
        </div>
      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const fileInput =
    screen.querySelector<HTMLInputElement>("#resizer-file");
  const widthInput =
    screen.querySelector<HTMLInputElement>("#resizer-width");
  const heightInput =
    screen.querySelector<HTMLInputElement>("#resizer-height");
  const ratioInput =
    screen.querySelector<HTMLInputElement>("#resizer-ratio");
  const runButton =
    screen.querySelector<HTMLButtonElement>("#resizer-run");
  const backButton =
    screen.querySelector<HTMLButtonElement>("#resizer-back");
  const selection =
    screen.querySelector<HTMLParagraphElement>("#resizer-selection");
  const status =
    screen.querySelector<HTMLParagraphElement>("#resizer-status");
  const result =
    screen.querySelector<HTMLDivElement>("#resizer-result");
  const resultsList =
    screen.querySelector<HTMLDivElement>("#resizer-results-list");

  if (
    !fileInput || !widthInput || !heightInput || !ratioInput ||
    !runButton || !backButton || !selection || !status ||
    !result || !resultsList
  ) {
    screen.remove();
    home.hidden = false;
    throw new Error("Image Resizer UI initialization failed.");
  }

  // Revoke every generated image URL when results are cleared.
  function releaseResizerUrls(): void {
    for (const url of resizerObjectUrls) {
      URL.revokeObjectURL(url);
    }

    resizerObjectUrls = [];
  }

  function formatResizerBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  // The last edited dimension determines the resize direction
  // when aspect ratio is kept.
  let resizeBy: "width" | "height" = "width";

  fileInput.addEventListener("change", async () => {
    releaseResizerUrls();
    resultsList.replaceChildren();
    result.hidden = true;
    status.textContent = "";

    const files = Array.from(fileInput.files ?? []);

    selection.textContent = files.length
      ? (language === "en"
          ? `${files.length} image(s) selected.`
          : `${files.length} इमेज चुनी गईं।`)
      : "";

    if (files.length === 0) {
      widthInput.value = "";
      heightInput.value = "";
      return;
    }

    // Use the first image to initialize the dimension fields.
    try {
      const bitmap = await createImageBitmap(files[0]);

      const originalWidth = bitmap.width;
      const originalHeight = bitmap.height;

      bitmap.close();

      widthInput.value = String(originalWidth);
      heightInput.value = String(originalHeight);

      resizeBy = "width";
    } catch {
      status.textContent = language === "en"
        ? "Could not read the first image. Please choose a supported image."
        : "पहली इमेज पढ़ी नहीं जा सकी। समर्थित इमेज चुनें।";
    }
  });

  widthInput.addEventListener("input", () => {
    resizeBy = "width";
  });

  heightInput.addEventListener("input", () => {
    resizeBy = "height";
  });

  runButton.addEventListener("click", async () => {
    const files = Array.from(fileInput.files ?? []);

    const targetWidth = Number(widthInput.value);
    const targetHeight = Number(heightInput.value);

    if (files.length === 0) {
      status.textContent = language === "en"
        ? "Please choose images first."
        : "पहले इमेज चुनें।";
      return;
    }

    if (
      !Number.isSafeInteger(targetWidth) || targetWidth < 1 ||
      !Number.isSafeInteger(targetHeight) || targetHeight < 1
    ) {
      status.textContent = language === "en"
        ? "Enter valid positive whole numbers for width and height."
        : "चौड़ाई और ऊँचाई के लिए सही सकारात्मक पूर्णांक दर्ज करें।";
      return;
    }

    releaseResizerUrls();
    resultsList.replaceChildren();
    result.hidden = true;

    runButton.disabled = true;
    fileInput.disabled = true;
    widthInput.disabled = true;
    heightInput.disabled = true;
    ratioInput.disabled = true;

    let succeeded = 0;
    let failed = 0;

    status.textContent = language === "en"
      ? `Resizing ${files.length} image(s)...`
      : `${files.length} इमेज का आकार बदला जा रहा है...`;

    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];

        const card = document.createElement("div");
        card.className = "tool-card";
        card.style.marginTop = "12px";

        const heading = document.createElement("h4");
        heading.textContent = file.name;

        const progress = document.createElement("p");
        progress.textContent = language === "en"
          ? `Processing ${index + 1} of ${files.length}...`
          : `${files.length} में से ${index + 1}वीं इमेज प्रोसेस हो रही है...`;

        const details = document.createElement("p");

        card.append(heading, progress, details);
        resultsList.append(card);

        try {
          // Each image has its own original dimensions.
          const bitmap = await createImageBitmap(file);

          const originalWidth = bitmap.width;
          const originalHeight = bitmap.height;

          bitmap.close();

          let width = targetWidth;
          let height = targetHeight;

          if (ratioInput.checked) {
            if (resizeBy === "width") {
              height = Math.max(
                1,
                Math.round(targetWidth * originalHeight / originalWidth)
              );
            } else {
              width = Math.max(
                1,
                Math.round(targetHeight * originalWidth / originalHeight)
              );
            }
          }

          const resized = await processImage(file, {
            width,
            height,
          });

          const outputUrl = URL.createObjectURL(resized.blob);
          resizerObjectUrls.push(outputUrl);

          const extensions: Record<string, string> = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
          };

          const extension = extensions[resized.format];

          if (!extension) {
            URL.revokeObjectURL(outputUrl);
            resizerObjectUrls = resizerObjectUrls.filter(
              (url) => url !== outputUrl
            );
            throw new Error("Unsupported output image format.");
          }

          const download = document.createElement("a");
          download.className = "control-button";
          download.style.display = "inline-block";
          download.style.textDecoration = "none";
          download.href = outputUrl;
          download.download =
            `${file.name.replace(/\.[^.]+$/, "")}-resized.${extension}`;
          download.textContent = language === "en"
            ? "Download resized image"
            : "बदली हुई इमेज डाउनलोड करें";

          details.textContent =
            `${language === "en" ? "Output dimensions" : "आउटपुट आकार"}: ` +
            `${resized.width} × ${resized.height} · ` +
            formatResizerBytes(resized.outputBytes);

          card.append(download);

          progress.textContent = language === "en"
            ? "Completed successfully"
            : "सफलतापूर्वक पूरा हुआ";

          succeeded++;
        } catch (error) {
          progress.textContent = language === "en"
            ? "Resize failed"
            : "रिसाइज़ विफल हुआ";

          details.textContent = error instanceof Error
            ? error.message
            : (language === "en"
                ? "Could not resize this image."
                : "इस इमेज का आकार नहीं बदला जा सका।");

          failed++;
        }
      }

      result.hidden = false;

      status.textContent = language === "en"
        ? `Finished. ${succeeded} successful, ${failed} failed.`
        : `काम पूरा हुआ। ${succeeded} सफल, ${failed} विफल।`;
    } finally {
      runButton.disabled = false;
      fileInput.disabled = false;
      widthInput.disabled = false;
      heightInput.disabled = false;
      ratioInput.disabled = false;
    }
  });

  backButton.addEventListener("click", () => {
    releaseResizerUrls();
    screen.remove();
    home.hidden = false;
    home.scrollIntoView({ behavior: "auto", block: "start" });
  });

  screen.scrollIntoView({ behavior: "auto", block: "start" });
}

// M5.6 — PDF Merger UI Integration

let pdfMergerObjectUrl: string | null = null;

function openPdfMerger(): void {
  const home = element<HTMLElement>("home");

  // Prevent duplicate PDF Merger screens.
  document.getElementById("pdf-merger-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "pdf-merger-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">

        <h2>
          ${language === "en" ? "PDF Merger" : "PDF मर्जर"}
        </h2>

        <p>
          ${
            language === "en"
              ? "Merge multiple PDF files locally in your browser."
              : "अपने ब्राउज़र में ही कई PDF फाइलों को जोड़ें।"
          }
        </p>

        <button
          id="pdf-merger-back"
          class="control-button"
          type="button"
        >
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:20px">
          <label for="pdf-merger-files">
            ${
              language === "en"
                ? "Choose PDF files (at least 2)"
                : "PDF फाइलें चुनें (कम से कम 2)"
            }
          </label>

          <input
            id="pdf-merger-files"
            type="file"
            accept="application/pdf,.pdf"
            multiple
            style="display:block;width:100%;margin-top:10px"
          />

          <p id="pdf-merger-selection" role="status"></p>
        </div>

        <button
          id="pdf-merger-run"
          class="control-button"
          type="button"
          style="margin-top:20px;background:var(--accent);color:white"
        >
          ${language === "en" ? "Merge PDF Files" : "PDF फाइलें जोड़ें"}
        </button>

        <p
          id="pdf-merger-status"
          role="status"
          aria-live="polite"
        ></p>

        <div id="pdf-merger-result" hidden>
          <h3>
            ${language === "en" ? "Merge Result" : "मर्ज परिणाम"}
          </h3>

          <a
            id="pdf-merger-download"
            class="control-button"
            style="display:inline-block;text-decoration:none"
            download="merged.pdf"
          >
            ${language === "en" ? "Download Merged PDF" : "मर्ज की गई PDF डाउनलोड करें"}
          </a>
        </div>

      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const fileInput =
    screen.querySelector<HTMLInputElement>("#pdf-merger-files");

  const selection =
    screen.querySelector<HTMLParagraphElement>("#pdf-merger-selection");

  const runButton =
    screen.querySelector<HTMLButtonElement>("#pdf-merger-run");

  const backButton =
    screen.querySelector<HTMLButtonElement>("#pdf-merger-back");

  const status =
    screen.querySelector<HTMLParagraphElement>("#pdf-merger-status");

  const result =
    screen.querySelector<HTMLDivElement>("#pdf-merger-result");

  const downloadLink =
    screen.querySelector<HTMLAnchorElement>("#pdf-merger-download");

  if (
    !fileInput ||
    !selection ||
    !runButton ||
    !backButton ||
    !status ||
    !result ||
    !downloadLink
  ) {
    screen.remove();
    home.hidden = false;

    throw new Error("PDF Merger UI initialization failed.");
  }

  function releasePdfMergerUrl(): void {
  if (pdfMergerObjectUrl) {
    URL.revokeObjectURL(pdfMergerObjectUrl);
    pdfMergerObjectUrl = null;
  }

  if (downloadLink) {
    downloadLink.removeAttribute("href");
  }
  }

  fileInput.addEventListener("change", () => {
    releasePdfMergerUrl();

    result.hidden = true;
    status.textContent = "";

    const files = Array.from(fileInput.files ?? []);

    selection.textContent =
      language === "en"
        ? `${files.length} PDF file(s) selected.`
        : `${files.length} PDF फाइलें चुनी गईं।`;
  });

  runButton.addEventListener("click", async () => {
    const files = Array.from(fileInput.files ?? []);

    if (files.length < 2) {
      status.textContent =
        language === "en"
          ? "Please select at least two PDF files."
          : "कम से कम दो PDF फाइलें चुनें।";

      return;
    }

    // Check the selected file types.
    const invalidFile = files.find(
      (file) =>
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    );

    if (invalidFile) {
      status.textContent =
        language === "en"
          ? `${invalidFile.name} is not a PDF file.`
          : `${invalidFile.name} PDF फाइल नहीं है।`;

      return;
    }

    releasePdfMergerUrl();
    result.hidden = true;

    runButton.disabled = true;
    fileInput.disabled = true;

    status.textContent =
      language === "en"
        ? "Merging PDF files..."
        : "PDF फाइलें जोड़ी जा रही हैं...";

    try {
      // Call the existing PDF merger implementation.
      const mergedBytes = await mergePdfFiles(files);

      // Create a clean ArrayBuffer for the download.
      const pdfBuffer = mergedBytes.buffer.slice(
        mergedBytes.byteOffset,
        mergedBytes.byteOffset + mergedBytes.byteLength
      ) as ArrayBuffer;

      const blob = new Blob(
        [pdfBuffer],
        { type: "application/pdf" }
      );

      pdfMergerObjectUrl = URL.createObjectURL(blob);

      // Ensure the download link exists before setting href.
      if (!downloadLink) {
        throw new Error("PDF download link is missing.");
      }

      downloadLink.href = pdfMergerObjectUrl;

      result.hidden = false;

      status.textContent =
        language === "en"
          ? "PDF files merged successfully."
          : "PDF फाइलें सफलतापूर्वक जुड़ गईं।";
    } catch (error) {
      status.textContent =
        error instanceof Error
          ? error.message
          : (
              language === "en"
                ? "PDF merging failed."
                : "PDF मर्ज नहीं हो सकी।"
            );
    } finally {
      runButton.disabled = false;
      fileInput.disabled = false;
    }
  });

  backButton.addEventListener("click", () => {
    releasePdfMergerUrl();

    screen.remove();

    home.hidden = false;
    home.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  });

  screen.scrollIntoView({
    behavior: "auto",
    block: "start",
  });
}

// M5.7 — PDF Splitter UI Integration

function openPdfSplitter(): void {
  const home = element<HTMLElement>("home");

  // Prevent duplicate PDF Splitter screens.
  document.getElementById("pdf-splitter-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "pdf-splitter-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">

        <h2>
          ${language === "en" ? "PDF Splitter" : "PDF स्प्लिटर"}
        </h2>

        <p>
          ${
            language === "en"
              ? "Split a PDF into separate single-page PDF files locally in your browser."
              : "अपने ब्राउज़र में ही PDF के हर पेज को अलग PDF फाइल में बाँटें।"
          }
        </p>

        <button
          id="pdf-splitter-back"
          class="control-button"
          type="button"
        >
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:20px">
          <label for="pdf-splitter-file">
            ${
              language === "en"
                ? "Choose a PDF file"
                : "एक PDF फाइल चुनें"
            }
          </label>

          <input
            id="pdf-splitter-file"
            type="file"
            accept="application/pdf,.pdf"
            style="display:block;width:100%;margin-top:10px"
          />

          <p id="pdf-splitter-selection" role="status"></p>
        </div>

        <button
          id="pdf-splitter-run"
          class="control-button"
          type="button"
          style="margin-top:20px;background:var(--accent);color:white"
        >
          ${language === "en" ? "Split PDF" : "PDF बाँटें"}
        </button>

        <p
          id="pdf-splitter-status"
          role="status"
          aria-live="polite"
        ></p>

        <div id="pdf-splitter-result" hidden>
          <h3>
            ${language === "en" ? "Split Result" : "स्प्लिट परिणाम"}
          </h3>

          <div id="pdf-splitter-downloads"></div>
        </div>

      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const fileInput =
    screen.querySelector<HTMLInputElement>("#pdf-splitter-file");

  const selection =
    screen.querySelector<HTMLParagraphElement>("#pdf-splitter-selection");

  const runButton =
    screen.querySelector<HTMLButtonElement>("#pdf-splitter-run");

  const backButton =
    screen.querySelector<HTMLButtonElement>("#pdf-splitter-back");

  const status =
    screen.querySelector<HTMLParagraphElement>("#pdf-splitter-status");

  const result =
    screen.querySelector<HTMLDivElement>("#pdf-splitter-result");

  const downloads =
    screen.querySelector<HTMLDivElement>("#pdf-splitter-downloads");

  if (
    !fileInput ||
    !selection ||
    !runButton ||
    !backButton ||
    !status ||
    !result ||
    !downloads
  ) {
    screen.remove();
    home.hidden = false;

    throw new Error("PDF Splitter UI initialization failed.");
  }

  // Store generated URLs so they can be released.
  const splitterObjectUrls: string[] = [];

  function releaseSplitterUrls(): void {
    splitterObjectUrls.forEach((url) => {
      URL.revokeObjectURL(url);
    });

    splitterObjectUrls.length = 0;
    document.getElementById("pdf-splitter-downloads")?.replaceChildren();
  }

  fileInput.addEventListener("change", () => {
    releaseSplitterUrls();

    result.hidden = true;
    status.textContent = "";

    const file = fileInput.files?.[0];

    selection.textContent = file
      ? file.name
      : "";

  });

  runButton.addEventListener("click", async () => {
    const file = fileInput.files?.[0];

    if (!file) {
      status.textContent =
        language === "en"
          ? "Please select a PDF file."
          : "कृपया एक PDF फाइल चुनें।";

      return;
    }

    // Check the selected file type.
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      status.textContent =
        language === "en"
          ? "Please select a valid PDF file."
          : "कृपया सही PDF फाइल चुनें।";

      return;
    }

    releaseSplitterUrls();
    result.hidden = true;

    runButton.disabled = true;
    fileInput.disabled = true;

    status.textContent =
      language === "en"
        ? "Splitting PDF..."
        : "PDF बाँटी जा रही है...";

    try {
      // Call the existing PDF Splitter implementation.
      const splitFiles = await splitPdfFile(file);

      if (splitFiles.length === 0) {
        throw new Error(
          language === "en"
            ? "No pages found in the PDF."
            : "PDF में कोई पेज नहीं मिला।"
        );
      }

      // Create one download link for each page.
      splitFiles.forEach((pdfBytes, index) => {
        const pdfBuffer = pdfBytes.buffer.slice(
          pdfBytes.byteOffset,
          pdfBytes.byteOffset + pdfBytes.byteLength
        ) as ArrayBuffer;

        const blob = new Blob(
          [pdfBuffer],
          { type: "application/pdf" }
        );

        const objectUrl = URL.createObjectURL(blob);
        splitterObjectUrls.push(objectUrl);

        const link = document.createElement("a");

        link.href = objectUrl;
        link.download = `split-page-${index + 1}.pdf`;
        link.className = "control-button";
        link.style.display = "block";
        link.style.marginTop = "10px";
        link.style.textDecoration = "none";

        link.textContent =
          language === "en"
            ? `Download Page ${index + 1}`
            : `पेज ${index + 1} डाउनलोड करें`;
       downloads.appendChild(link);
      });

      result.hidden = false;

      status.textContent =
        language === "en"
          ? `PDF split successfully into ${splitFiles.length} page(s).`
          : `PDF सफलतापूर्वक ${splitFiles.length} पेजों में बाँटी गई।`;

    } catch (error) {
      status.textContent =
        error instanceof Error
          ? error.message
          : (
              language === "en"
                ? "PDF splitting failed."
                : "PDF नहीं बाँटी जा सकी।"
            );

    } finally {
      runButton.disabled = false;
      fileInput.disabled = false;
    }
  });

  backButton.addEventListener("click", () => {
    releaseSplitterUrls();

    screen.remove();

    home.hidden = false;
    home.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  });

  screen.scrollIntoView({
    behavior: "auto",
    block: "start",
  });
}

// M7.1 — QR Code Generator UI

function openQrGenerator(): void {
  const home = element<HTMLElement>("home");

  // Prevent duplicate QR Generator screens.
  document.getElementById("qr-generator-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "qr-generator-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">

        <h2>
          ${language === "en" ? "QR Code Generator" : "QR कोड जनरेटर"}
        </h2>

        <p>
          ${
            language === "en"
              ? "Create a QR code from text or a URL locally in your browser."
              : "अपने ब्राउज़र में टेक्स्ट या URL से QR कोड बनाएँ।"
          }
        </p>

        <button
          id="qr-generator-back"
          class="control-button"
          type="button"
        >
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:20px">
          <label for="qr-generator-input">
            ${language === "en" ? "Enter text or URL" : "टेक्स्ट या URL लिखें"}
          </label>

          <textarea
            id="qr-generator-input"
            rows="4"
            maxlength="2000"
            style="display:block;width:100%;margin-top:10px"
            placeholder="${language === "en" ? "https://example.com" : "https://example.com"}"
          ></textarea>
        </div>

        <button
          id="qr-generator-run"
          class="control-button"
          type="button"
          style="margin-top:20px;background:var(--accent);color:white"
        >
          ${language === "en" ? "Generate QR Code" : "QR कोड बनाएँ"}
        </button>

        <p id="qr-generator-status" role="status" aria-live="polite"></p>

        <div id="qr-generator-result" hidden style="margin-top:20px">
          <h3>
            ${language === "en" ? "Your QR Code" : "आपका QR कोड"}
          </h3>

          <img
            id="qr-generator-image"
            alt="${language === "en" ? "Generated QR Code" : "बनाया गया QR कोड"}"
            style="display:block;max-width:100%;width:280px;height:auto;margin:15px auto"
          />

          <a
            id="qr-generator-download"
            class="control-button"
            download="mobile-freedom-qr.png"
            style="display:block;text-align:center;text-decoration:none"
          >
            ${language === "en" ? "Download QR Code" : "QR कोड डाउनलोड करें"}
          </a>
        </div>

      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const input =
    screen.querySelector<HTMLTextAreaElement>("#qr-generator-input");

  const runButton =
    screen.querySelector<HTMLButtonElement>("#qr-generator-run");

  const backButton =
    screen.querySelector<HTMLButtonElement>("#qr-generator-back");

  const status =
    screen.querySelector<HTMLParagraphElement>("#qr-generator-status");

  const result =
    screen.querySelector<HTMLDivElement>("#qr-generator-result");

  const qrImage =
    screen.querySelector<HTMLImageElement>("#qr-generator-image");

  const download =
    screen.querySelector<HTMLAnchorElement>("#qr-generator-download");

  if (
    !input ||
    !runButton ||
    !backButton ||
    !status ||
    !result ||
    !qrImage ||
    !download
  ) {
    screen.remove();
    home.hidden = false;

    throw new Error("QR Generator UI initialization failed.");
  }

  let qrObjectUrl: string | null = null;

  function releaseQrUrl(): void {
    if (qrObjectUrl) {
      URL.revokeObjectURL(qrObjectUrl);
      qrObjectUrl = null;
    }

    document.getElementById("qr-generator-image")?.removeAttribute("src");
    document.getElementById("qr-generator-download")?.removeAttribute("href");
  }

  runButton.addEventListener("click", async () => {
    const value = input.value.trim();

    if (!value) {
      status.textContent =
        language === "en"
          ? "Please enter text or a URL."
          : "कृपया टेक्स्ट या URL लिखें।";

      return;
    }

    releaseQrUrl();
    result.hidden = true;

    runButton.disabled = true;

    status.textContent =
      language === "en"
        ? "Generating QR Code..."
        : "QR कोड बनाया जा रहा है...";

    try {
      const dataUrl = await QRCode.toDataURL(value, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 400,
      });

      const response = await fetch(dataUrl);
      const blob = await response.blob();

      qrObjectUrl = URL.createObjectURL(blob);

      document.getElementById("qr-generator-image")?.setAttribute("src", qrObjectUrl);
      document.getElementById("qr-generator-download")?.setAttribute("href", qrObjectUrl);

      result.hidden = false;

      status.textContent =
        language === "en"
          ? "QR Code generated successfully."
          : "QR कोड सफलतापूर्वक बन गया।";

    } catch (error) {
      status.textContent =
        error instanceof Error
          ? error.message
          : (
              language === "en"
                ? "QR Code generation failed."
                : "QR कोड नहीं बन सका।"
            );

    } finally {
      runButton.disabled = false;
    }
  });

  backButton.addEventListener("click", () => {
    releaseQrUrl();
    screen.remove();

    home.hidden = false;

    home.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  });

  screen.scrollIntoView({
    behavior: "auto",
    block: "start",
  });
}

// M7.2 — Password Generator UI

function openPasswordGenerator(): void {
  const home = element<HTMLElement>("home");

  // Prevent duplicate Password Generator screens.
  document.getElementById("password-generator-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "password-generator-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">

        <h2>
          ${
            language === "en"
              ? "Password Generator"
              : "पासवर्ड जनरेटर"
          }
        </h2>

        <p>
          ${
            language === "en"
              ? "Generate a strong password locally in your browser."
              : "अपने ब्राउज़र में सुरक्षित पासवर्ड बनाएँ।"
          }
        </p>

        <button
          id="password-generator-back"
          class="control-button"
          type="button"
        >
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:20px">
          <label for="password-generator-length">
            ${language === "en" ? "Password Length" : "पासवर्ड की लंबाई"}
          </label>

          <input
            id="password-generator-length"
            type="number"
            min="8"
            max="64"
            value="16"
            style="display:block;width:100%;margin-top:10px"
          />
        </div>

        <div style="margin-top:20px">
          <label>
            <input
              id="password-generator-uppercase"
              type="checkbox"
              checked
            />
            ${language === "en" ? "Uppercase (A-Z)" : "बड़े अक्षर (A-Z)"}
          </label>
        </div>

        <div style="margin-top:10px">
          <label>
            <input
              id="password-generator-lowercase"
              type="checkbox"
              checked
            />
            ${language === "en" ? "Lowercase (a-z)" : "छोटे अक्षर (a-z)"}
          </label>
        </div>

        <div style="margin-top:10px">
          <label>
            <input
              id="password-generator-numbers"
              type="checkbox"
              checked
            />
            ${language === "en" ? "Numbers (0-9)" : "अंक (0-9)"}
          </label>
        </div>

        <div style="margin-top:10px">
          <label>
            <input
              id="password-generator-symbols"
              type="checkbox"
              checked
            />
            ${language === "en" ? "Symbols (!@#$)" : "विशेष चिन्ह (!@#$)"}
          </label>
        </div>

        <button
          id="password-generator-run"
          class="control-button"
          type="button"
          style="margin-top:20px;background:var(--accent);color:white"
        >
          ${language === "en" ? "Generate Password" : "पासवर्ड बनाएँ"}
        </button>

        <p
          id="password-generator-status"
          role="status"
          aria-live="polite"
        ></p>

        <div id="password-generator-result" hidden style="margin-top:20px">

          <label for="password-generator-output">
            ${language === "en" ? "Generated Password" : "बनाया गया पासवर्ड"}
          </label>

          <input
            id="password-generator-output"
            type="text"
            readonly
            autocomplete="off"
            style="display:block;width:100%;margin-top:10px"
          />

          <button
            id="password-generator-copy"
            class="control-button"
            type="button"
            style="margin-top:15px"
          >
            ${language === "en" ? "Copy Password" : "पासवर्ड कॉपी करें"}
          </button>

        </div>

      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const lengthInput =
    screen.querySelector<HTMLInputElement>(
      "#password-generator-length"
    );

  const uppercaseInput =
    screen.querySelector<HTMLInputElement>(
      "#password-generator-uppercase"
    );

  const lowercaseInput =
    screen.querySelector<HTMLInputElement>(
      "#password-generator-lowercase"
    );

  const numbersInput =
    screen.querySelector<HTMLInputElement>(
      "#password-generator-numbers"
    );

  const symbolsInput =
    screen.querySelector<HTMLInputElement>(
      "#password-generator-symbols"
    );

  const runButton =
    screen.querySelector<HTMLButtonElement>(
      "#password-generator-run"
    );

  const backButton =
    screen.querySelector<HTMLButtonElement>(
      "#password-generator-back"
    );

  const copyButton =
    screen.querySelector<HTMLButtonElement>(
      "#password-generator-copy"
    );

  const status =
    screen.querySelector<HTMLParagraphElement>(
      "#password-generator-status"
    );

  const result =
    screen.querySelector<HTMLDivElement>(
      "#password-generator-result"
    );

  const output =
    screen.querySelector<HTMLInputElement>(
      "#password-generator-output"
    );

  if (
    !lengthInput ||
    !uppercaseInput ||
    !lowercaseInput ||
    !numbersInput ||
    !symbolsInput ||
    !runButton ||
    !backButton ||
    !copyButton ||
    !status ||
    !result ||
    !output
  ) {
    screen.remove();
    home.hidden = false;

    throw new Error(
      "Password Generator UI initialization failed."
    );
  }

  runButton.addEventListener("click", () => {
    const length = Number(lengthInput.value);

    if (
      !Number.isInteger(length) ||
      length < 8 ||
      length > 64
    ) {
      status.textContent =
        language === "en"
          ? "Password length must be between 8 and 64."
          : "पासवर्ड की लंबाई 8 से 64 के बीच रखें।";

      return;
    }

    let characters = "";

    if (uppercaseInput.checked) {
      characters += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    }

    if (lowercaseInput.checked) {
      characters += "abcdefghijklmnopqrstuvwxyz";
    }

    if (numbersInput.checked) {
      characters += "0123456789";
    }

    if (symbolsInput.checked) {
      characters += "!@#$%^&*()-_=+[]{}?";
    }

    if (!characters) {
      status.textContent =
        language === "en"
          ? "Please select at least one character option."
          : "कम से कम एक character option चुनें।";

      return;
    }

    let password = "";

const randomBuffer = new Uint32Array(1);

const maxValidValue =
  Math.floor(0x100000000 / characters.length) *
  characters.length;

for (let i = 0; i < length; i++) {
  let randomValue: number;

  do {
    crypto.getRandomValues(randomBuffer);
    randomValue = randomBuffer[0];
  } while (randomValue >= maxValidValue);

  const index = randomValue % characters.length;

  password += characters[index];
}

    output.value = password;
    result.hidden = false;

    status.textContent =
      language === "en"
        ? "Password generated successfully."
        : "पासवर्ड सफलतापूर्वक बन गया।";
  });

  copyButton.addEventListener("click", async () => {
    if (!output.value) {
      return;
    }

    try {
      await navigator.clipboard.writeText(output.value);

      status.textContent =
        language === "en"
          ? "Password copied successfully."
          : "पासवर्ड कॉपी हो गया।";
    } catch {
      output.focus();
      output.select();

      status.textContent =
        language === "en"
          ? "Copy was blocked. Select the password and copy it manually."
          : "कॉपी नहीं हो सका। पासवर्ड चुनकर मैन्युअल कॉपी करें।";
    }
  });

  backButton.addEventListener("click", () => {
    screen.remove();
    home.hidden = false;

    home.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  });

  screen.scrollIntoView({
    behavior: "auto",
    block: "start",
  });
}

// M7.3 — Unit Converter UI

function openUnitConverter(): void {
  const home = element<HTMLElement>("home");

  // Prevent duplicate Unit Converter screens.
  document.getElementById("unit-converter-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "unit-converter-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">
        <h2>
          ${language === "en" ? "Unit Converter" : "यूनिट कन्वर्टर"}
        </h2>

        <p>
          ${
            language === "en"
              ? "Convert common units instantly."
              : "आसानी से यूनिट बदलें।"
          }
        </p>

        <button
          id="unit-converter-back"
          class="control-button"
          type="button"
        >
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:20px">
          <label for="unit-converter-category">
            ${language === "en" ? "Category" : "श्रेणी"}
          </label>

          <select
            id="unit-converter-category"
            style="display:block;width:100%;margin-top:10px"
          >
            <option value="length">
              ${language === "en" ? "Length" : "लंबाई"}
            </option>
            <option value="weight">
              ${language === "en" ? "Weight" : "वज़न"}
            </option>
            <option value="temperature">
              ${language === "en" ? "Temperature" : "तापमान"}
            </option>
          </select>
        </div>

        <div style="margin-top:20px">
          <label for="unit-converter-value">
            ${language === "en" ? "Value" : "मान"}
          </label>

          <input
            id="unit-converter-value"
            type="number"
            value="1"
            step="any"
            style="display:block;width:100%;margin-top:10px"
          />
        </div>

        <div style="margin-top:20px">
          <label for="unit-converter-from">
            ${language === "en" ? "From" : "से"}
          </label>

          <select
            id="unit-converter-from"
            style="display:block;width:100%;margin-top:10px"
          ></select>
        </div>

        <div style="margin-top:20px">
          <label for="unit-converter-to">
            ${language === "en" ? "To" : "में"}
          </label>

          <select
            id="unit-converter-to"
            style="display:block;width:100%;margin-top:10px"
          ></select>
        </div>

        <div style="margin-top:20px">
          <strong>
            ${language === "en" ? "Result" : "परिणाम"}:
          </strong>

          <p
            id="unit-converter-result"
            aria-live="polite"
          >1</p>
        </div>
      </div>
    </div>
  `;

  const category = screen.querySelector<HTMLSelectElement>(
    "#unit-converter-category"
  )!;
  const valueInput = screen.querySelector<HTMLInputElement>(
    "#unit-converter-value"
  )!;
  const fromSelect = screen.querySelector<HTMLSelectElement>(
    "#unit-converter-from"
  )!;
  const toSelect = screen.querySelector<HTMLSelectElement>(
    "#unit-converter-to"
  )!;
  const result = screen.querySelector<HTMLElement>(
    "#unit-converter-result"
  )!;

  type UnitDefinition = {
    name: string;
    factor?: number;
    offset?: number;
  };

  const units: Record<string, UnitDefinition[]> = {
    length: [
      { name: "Meters (m)", factor: 1 },
      { name: "Kilometers (km)", factor: 1000 },
      { name: "Centimeters (cm)", factor: 0.01 },
      { name: "Millimeters (mm)", factor: 0.001 },
      { name: "Miles (mi)", factor: 1609.344 },
      { name: "Feet (ft)", factor: 0.3048 },
      { name: "Inches (in)", factor: 0.0254 },
    ],
    weight: [
      { name: "Kilograms (kg)", factor: 1 },
      { name: "Grams (g)", factor: 0.001 },
      { name: "Milligrams (mg)", factor: 0.000001 },
      { name: "Pounds (lb)", factor: 0.45359237 },
      { name: "Ounces (oz)", factor: 0.028349523125 },
    ],
    temperature: [
      { name: "Celsius (°C)" },
      { name: "Fahrenheit (°F)" },
      { name: "Kelvin (K)" },
    ],
  };

  function fillUnits(): void {
    const selectedUnits = units[category.value];

    fromSelect.innerHTML = "";
    toSelect.innerHTML = "";

    selectedUnits.forEach((unit, index) => {
      const fromOption = new Option(unit.name, String(index));
      const toOption = new Option(unit.name, String(index));

      fromSelect.add(fromOption);
      toSelect.add(toOption);
    });

    if (selectedUnits.length > 1) {
      toSelect.selectedIndex = 1;
    }

    convert();
  }

  function convert(): void {
    const input = Number(valueInput.value);
    const selectedUnits = units[category.value];
    const fromUnit = selectedUnits[Number(fromSelect.value)];
    const toUnit = selectedUnits[Number(toSelect.value)];

    if (
      valueInput.value.trim() === "" ||
      !Number.isFinite(input) ||
      !fromUnit ||
      !toUnit
    ) {
      result.textContent = language === "en"
        ? "Enter a valid number."
        : "कृपया सही संख्या दर्ज करें।";
      return;
    }

    let converted: number;

    if (category.value === "temperature") {
      let celsius: number;

      if (fromUnit.name.includes("Fahrenheit")) {
        celsius = (input - 32) * 5 / 9;
      } else if (fromUnit.name.includes("Kelvin")) {
        celsius = input - 273.15;
      } else {
        celsius = input;
      }

      if (toUnit.name.includes("Fahrenheit")) {
        converted = celsius * 9 / 5 + 32;
      } else if (toUnit.name.includes("Kelvin")) {
        converted = celsius + 273.15;
      } else {
        converted = celsius;
      }
    } else {
      converted = input * fromUnit.factor! / toUnit.factor!;
    }

    result.textContent = Number(converted.toPrecision(12)).toString();
  }

  category.addEventListener("change", fillUnits);
  valueInput.addEventListener("input", convert);
  fromSelect.addEventListener("change", convert);
  toSelect.addEventListener("change", convert);

  screen.querySelector<HTMLButtonElement>(
    "#unit-converter-back"
  )!.addEventListener("click", () => {
    screen.remove();
    home.hidden = false;

    home.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  });

  home.hidden = true;
  home.after(screen);

  fillUnits();

  screen.scrollIntoView({
    behavior: "auto",
    block: "start",
  });
}

// M7.3 — Text Utilities

function openTextUtilities(): void {
  const home = element<HTMLElement>("home");

  document.getElementById("text-utilities-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "text-utilities-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">
        <h2>
          ${language === "en" ? "Text Utilities" : "टेक्स्ट टूल्स"}
        </h2>

        <p>
          ${
            language === "en"
              ? "Useful tools for everyday text."
              : "रोज़मर्रा के टेक्स्ट के उपयोगी टूल।"
          }
        </p>

        <button
          id="text-utilities-back"
          class="control-button"
          type="button"
        >
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:20px">
          <label for="text-utilities-input">
            ${language === "en" ? "Enter your text" : "अपना टेक्स्ट लिखें"}
          </label>

          <textarea
            id="text-utilities-input"
            rows="8"
            style="display:block;width:100%;margin-top:10px"
            placeholder="${
              language === "en"
                ? "Type or paste your text here..."
                : "यहाँ अपना टेक्स्ट लिखें..."
            }"
          ></textarea>
        </div>

        <div style="display:grid;gap:10px;margin-top:20px">
          <button id="text-uppercase" class="control-button" type="button">
            ${language === "en" ? "UPPERCASE" : "बड़े अक्षर"}
          </button>

          <button id="text-lowercase" class="control-button" type="button">
            ${language === "en" ? "lowercase" : "छोटे अक्षर"}
          </button>

          <button id="text-titlecase" class="control-button" type="button">
            ${language === "en" ? "Title Case" : "हर शब्द का पहला अक्षर बड़ा"}
          </button>

          <button id="text-remove-spaces" class="control-button" type="button">
            ${
              language === "en"
                ? "Remove Extra Spaces"
                : "अतिरिक्त स्पेस हटाएँ"
            }
          </button>
        </div>

        <div style="margin-top:20px">
          <strong>
            ${language === "en" ? "Character Count" : "अक्षरों की संख्या"}:
          </strong>
          <p id="text-character-count">0</p>

          <strong>
            ${
              language === "en"
                ? "Characters without spaces"
                : "स्पेस के बिना अक्षर"
            }:
          </strong>
          <p id="text-no-space-count">0</p>

          <strong>
            ${language === "en" ? "Word Count" : "शब्दों की संख्या"}:
          </strong>
          <p id="text-word-count">0</p>
        </div>

        <button
          id="text-copy"
          class="control-button"
          type="button"
          style="margin-top:20px"
        >
          ${language === "en" ? "Copy Text" : "टेक्स्ट कॉपी करें"}
        </button>

        <p id="text-utilities-status" role="status" aria-live="polite"></p>
      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const input = screen.querySelector<HTMLTextAreaElement>(
    "#text-utilities-input"
  )!;

  const status = screen.querySelector<HTMLElement>(
    "#text-utilities-status"
  )!;

  function updateCounts(): void {
    const text = input.value;

    const words = text.trim()
      ? text.trim().split(/\s+/).length
      : 0;

    screen.querySelector("#text-character-count")!.textContent =
      String(text.length);

    screen.querySelector("#text-no-space-count")!.textContent =
      String(text.replace(/\s/g, "").length);

    screen.querySelector("#text-word-count")!.textContent =
      String(words);
  }

  input.addEventListener("input", updateCounts);

  screen.querySelector("#text-uppercase")!.addEventListener("click", () => {
    input.value = input.value.toUpperCase();
    updateCounts();
  });

  screen.querySelector("#text-lowercase")!.addEventListener("click", () => {
    input.value = input.value.toLowerCase();
    updateCounts();
  });

  screen.querySelector("#text-titlecase")!.addEventListener("click", () => {
    input.value = input.value.toLowerCase().replace(
      /\b[a-z]/g,
      (letter) => letter.toUpperCase()
    );
    updateCounts();
  });

  screen.querySelector("#text-remove-spaces")!.addEventListener("click", () => {
    input.value = input.value
      .split("\n")
      .map((line) => line.trim().replace(/[ \t]+/g, " "))
      .join("\n");

    updateCounts();
  });

  screen.querySelector("#text-copy")!.addEventListener("click", async () => {
    if (!input.value) {
      status.textContent =
        language === "en"
          ? "Enter some text first."
          : "पहले कुछ टेक्स्ट लिखें।";
      return;
    }

    try {
      await navigator.clipboard.writeText(input.value);

      status.textContent =
        language === "en"
          ? "Text copied successfully."
          : "टेक्स्ट सफलतापूर्वक कॉपी हो गया।";
    } catch {
      input.focus();
      input.select();

      status.textContent =
        language === "en"
          ? "Copy was blocked. Select the text and copy it manually."
          : "कॉपी नहीं हो सका। टेक्स्ट चुनकर मैन्युअल कॉपी करें।";
    }
  });

  screen.querySelector("#text-utilities-back")!.addEventListener("click", () => {
    screen.remove();
    home.hidden = false;

    home.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  });

  updateCounts();

  screen.scrollIntoView({
    behavior: "auto",
    block: "start",
  });
}

// M8.1 — File Analysis UI Integration

function openFileAnalysis(): void {
  const home = element<HTMLElement>("home");

  // Prevent duplicate File Analysis screens.
  document.getElementById("file-analysis-screen")?.remove();

  const screen = document.createElement("section");
  screen.id = "file-analysis-screen";
  screen.className = "section";

  screen.innerHTML = `
    <div class="container">
      <div class="tool-card">

        <h2>
          ${
            language === "en"
              ? "File Analysis"
              : "फाइल विश्लेषण"
          }
        </h2>

        <p>
          ${
            language === "en"
              ? "Analyze file sizes locally in your browser. Files are not uploaded or deleted."
              : "अपने ब्राउज़र में फाइलों का आकार देखें। फाइलें अपलोड या डिलीट नहीं होतीं।"
          }
        </p>

        <button
          id="file-analysis-back"
          class="control-button"
          type="button"
        >
          ${language === "en" ? "← Back" : "← वापस जाएँ"}
        </button>

        <div style="margin-top:22px;">
          <label for="file-analysis-input">
            <strong>
              ${
                language === "en"
                  ? "Choose files"
                  : "फाइलें चुनें"
              }
            </strong>
          </label>

          <input
            id="file-analysis-input"
            type="file"
            multiple
            style="display:block;width:100%;margin-top:12px;"
          />

          <p
            id="file-analysis-selection"
            role="status"
            aria-live="polite"
          ></p>
        </div>

        <div style="margin-top:22px;">
          <label for="file-analysis-threshold">
            <strong>
              ${
                language === "en"
                  ? "Large file threshold (MB)"
                  : "बड़ी फाइल की सीमा (MB)"
              }
            </strong>
          </label>

          <input
            id="file-analysis-threshold"
            type="number"
            min="0"
            value="100"
            style="display:block;width:100%;margin-top:12px;"
          />

          <p style="color:var(--muted);">
            ${
              language === "en"
                ? "Files at or above this size will be marked as large."
                : "इस आकार या इससे बड़ी फाइलों को बड़ी फाइल के रूप में दिखाया जाएगा।"
            }
          </p>
        </div>

        <button
          id="file-analysis-run"
          class="control-button file-analysis-action"
          type="button"
          style="margin-top:18px;background:var(--accent);color:white;"
        >
          ${
            language === "en"
              ? "Analyze Files"
              : "फाइलों का विश्लेषण करें"
          }
        </button>

        <button
          id="file-duplicates-run"
          class="control-button file-analysis-action"
          type="button"
          style="margin-top:12px;"
        >
          ${
            language === "en"
              ? "Find Exact Duplicates"
              : "एक जैसी फाइलें खोजें"
          }
        </button>

        <p
          id="file-duplicates-status"
          role="status"
          aria-live="polite"
        ></p>

        <button
  id="file-similar-run"
  class="control-button file-analysis-action"
  type="button"
  style="margin-top:12px;"
>
  ${
    language === "en"
      ? "Find Similar Photos"
      : "मिलती-जुलती तस्वीरें खोजें"
  }
</button>

<p
  id="file-similar-status"
  role="status"
  aria-live="polite"
></p>

<div id="file-similar-results" hidden>
  <h3>
    ${
      language === "en"
        ? "Similar Photo Results"
        : "मिलती-जुलती तस्वीरों के परिणाम"
    }
  </h3>

  <p id="file-similar-summary"></p>

  <p style="color:var(--muted);">
    ${
      language === "en"
        ? "Similarity is an estimate, not proof that photos are identical. No files are changed or deleted."
        : "समानता केवल अनुमान है। कोई फाइल बदली या डिलीट नहीं होती।"
    }
  </p>

  <div id="file-similar-list"></div>

  <h4>
    ${
      language === "en"
        ? "Photos that could not be checked"
        : "जिन तस्वीरों की जाँच नहीं हो सकी"
    }
  </h4>

  <div id="file-similar-errors"></div>
</div>

        <div id="file-duplicates-results" hidden>
          <h3>
            ${
              language === "en"
                ? "Duplicate Detection Results"
                : "डुप्लिकेट जाँच के परिणाम"
            }
          </h3>

          <p id="file-duplicates-summary"></p>
          <div id="file-duplicates-list"></div>

          <h4>
            ${
              language === "en"
                ? "Files that could not be checked"
                : "जिन फाइलों की जाँच नहीं हो सकी"
            }
          </h4>

          <div id="file-duplicates-errors"></div>
        </div>

        <p
          id="file-analysis-status"
          role="status"
          aria-live="polite"
        ></p>

        <div id="file-analysis-results" hidden>
          <div id="storage-dashboard" aria-live="polite"></div>
          <div id="storage-assistant-panel" class="tool-card" style="margin-top:18px;">
            <h3>${language === "en" ? "Storage Assistant" : "स्टोरेज सहायक"}</h3>
            <p>${language === "en" ? "Explain my selected-file analysis and suggest safe next steps." : "मेरी चुनी फाइलों के विश्लेषण को समझाएँ और सुरक्षित अगले कदम सुझाएँ।"}</p>
            <button id="storage-assistant-ask" class="control-button" type="button" style="background:var(--accent);color:white;">
              ${language === "en" ? "Get safe suggestions" : "सुरक्षित सुझाव पाएँ"}
            </button>
            <p id="storage-assistant-status" role="status" aria-live="polite"></p>
            <div id="storage-assistant-results" aria-live="polite"></div>
            <p style="color:var(--muted);">${language === "en" ? "Suggestions use only the selected-file analysis. No files are changed or deleted." : "सुझाव केवल चुनी गई फाइलों के विश्लेषण पर आधारित हैं। कोई फाइल बदली या डिलीट नहीं होती।"}</p>
          </div>

          <h3>
            ${
              language === "en"
                ? "Analysis Results"
                : "विश्लेषण के परिणाम"
            }
          </h3>

          <p id="file-analysis-total"></p>

          <h4>
            ${
              language === "en"
                ? "Selected files"
                : "चुनी गई फाइलें"
            }
          </h4>

          <div id="file-analysis-list"></div>

          <h4 style="margin-top:22px;">
            ${
              language === "en"
                ? "Large files"
                : "बड़ी फाइलें"
            }
          </h4>

          <div id="file-analysis-large-list"></div>
        </div>

      </div>
    </div>
  `;

  home.hidden = true;
  home.after(screen);

  const backButton =
    screen.querySelector<HTMLButtonElement>(
      "#file-analysis-back"
    );

  const fileInput =
    screen.querySelector<HTMLInputElement>(
      "#file-analysis-input"
    );

  const thresholdInput =
    screen.querySelector<HTMLInputElement>(
      "#file-analysis-threshold"
    );

  const runButton =
    screen.querySelector<HTMLButtonElement>(
      "#file-analysis-run"
    );

    const duplicateButton =
    screen.querySelector<HTMLButtonElement>(
      "#file-duplicates-run"
    );

  const duplicateStatus =
    screen.querySelector<HTMLParagraphElement>(
      "#file-duplicates-status"
    );

  const duplicateResults =
    screen.querySelector<HTMLDivElement>(
      "#file-duplicates-results"
    );

  const duplicateSummary =
    screen.querySelector<HTMLParagraphElement>(
      "#file-duplicates-summary"
    );

  const duplicateList =
    screen.querySelector<HTMLDivElement>(
      "#file-duplicates-list"
    );

  const duplicateErrors =
    screen.querySelector<HTMLDivElement>(
      "#file-duplicates-errors"
    );

    const similarButton =
    screen.querySelector<HTMLButtonElement>(
      "#file-similar-run"
    );

  const similarStatus =
    screen.querySelector<HTMLParagraphElement>(
      "#file-similar-status"
    );

  const similarResults =
    screen.querySelector<HTMLDivElement>(
      "#file-similar-results"
    );

  const similarSummary =
    screen.querySelector<HTMLParagraphElement>(
      "#file-similar-summary"
    );

  const similarList =
    screen.querySelector<HTMLDivElement>(
      "#file-similar-list"
    );

  const similarErrors =
    screen.querySelector<HTMLDivElement>(
      "#file-similar-errors"
    );

  const selectionStatus =
    screen.querySelector<HTMLParagraphElement>(
      "#file-analysis-selection"
    );

  const status =
    screen.querySelector<HTMLParagraphElement>(
      "#file-analysis-status"
    );

  const results =
    screen.querySelector<HTMLDivElement>(
      "#file-analysis-results"
    );

  const total =
    screen.querySelector<HTMLParagraphElement>(
      "#file-analysis-total"
    );

  const fileList =
    screen.querySelector<HTMLDivElement>(
      "#file-analysis-list"
    );

  const largeFileList =
    screen.querySelector<HTMLDivElement>(
      "#file-analysis-large-list"
    );

  const storageDashboard =
    screen.querySelector<HTMLDivElement>("#storage-dashboard");
  const assistantButton = screen.querySelector<HTMLButtonElement>("#storage-assistant-ask");
  const assistantStatus = screen.querySelector<HTMLParagraphElement>("#storage-assistant-status");
  const assistantResults = screen.querySelector<HTMLDivElement>("#storage-assistant-results");

  // On touch devices, explicitly move the visible action focus ring to the
  // button being pressed instead of relying on browser-specific tap focus.
  screen.addEventListener("pointerdown", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const action = target.closest<HTMLButtonElement>(".file-analysis-action");
    if (!action) return;
    screen.querySelectorAll(".file-analysis-action.is-action-focused").forEach((button) => {
      button.classList.remove("is-action-focused");
    });
    action.classList.add("is-action-focused");
    action.focus({ preventScroll: true });
  });

  let dashboardExpanded = true;

  function bindStorageDashboardToggle(): void {
    const toggle = storageDashboard?.querySelector<HTMLButtonElement>("[data-storage-dashboard-toggle]");
    const content = storageDashboard?.querySelector<HTMLElement>("#storage-dashboard-content");
    if (!toggle || !content) return;

    // Bind directly to the newly rendered button so mobile taps cannot be lost
    // through a delegated handler after the dashboard HTML is refreshed.
    toggle.setAttribute("aria-expanded", String(dashboardExpanded));
    content.hidden = !dashboardExpanded;
    toggle.textContent = dashboardExpanded
      ? (language === "en" ? "−" : "−")
      : (language === "en" ? "+" : "+");
    toggle.setAttribute("aria-label", dashboardExpanded
      ? (language === "en" ? "Collapse dashboard details" : "डैशबोर्ड विवरण समेटें")
      : (language === "en" ? "Expand dashboard details" : "डैशबोर्ड विवरण खोलें"));
    toggle.setAttribute("title", toggle.getAttribute("aria-label") ?? "");

    toggle.addEventListener("click", () => {
      dashboardExpanded = !dashboardExpanded;
      content.hidden = !dashboardExpanded;
      toggle.setAttribute("aria-expanded", String(dashboardExpanded));
      toggle.textContent = dashboardExpanded ? "−" : "+";
      toggle.setAttribute("aria-label", dashboardExpanded
        ? (language === "en" ? "Collapse dashboard details" : "डैशबोर्ड विवरण समेटें")
        : (language === "en" ? "Expand dashboard details" : "डैशबोर्ड विवरण खोलें"));
      toggle.setAttribute("title", toggle.getAttribute("aria-label") ?? "");
      toggle.focus({ preventScroll: true });
    });
  }

  let latestAnalyzedFiles: ReturnType<typeof analyzeFiles> = [];
  let latestDuplicateGroups: Awaited<ReturnType<typeof findExactDuplicates>> = [];
  let duplicateScanCompleted = false;
  let similarPhotoScanCompleted = false;
  let latestSimilarPhotoPairCount: number | undefined;
  let fileSelectionVersion = 0;

  const storageHistoryStore = createBrowserStorageHistoryStore();
  function refreshStorageDashboard(): void {
    if (!storageDashboard || !thresholdInput) return;
    const thresholdMB = Number(thresholdInput.value);
    const summary = summarizeStorage(latestAnalyzedFiles, latestDuplicateGroups, {
      largeFileThreshold: thresholdMB * 1024 * 1024,
      largestFilesLimit: 10,
    });
    const history = storageHistoryStore.getHistory();
    const trend = analyzeStorageHistory(storageHistoryStore);
    const predictions = [7, 14, 30].map((days) => predictStorageHistory(storageHistoryStore, days));
    storageDashboard.innerHTML = renderStorageDashboard(summary, language, duplicateScanCompleted) +
      renderStorageHistoryPanel(history, trend, predictions, language);
    bindStorageDashboardToggle();
    const recordButton = storageDashboard.querySelector<HTMLButtonElement>("#m12-record-snapshot");
    const totalInput = storageDashboard.querySelector<HTMLInputElement>("#m12-total-mb");
    const usedInput = storageDashboard.querySelector<HTMLInputElement>("#m12-used-mb");
    const snapshotStatus = storageDashboard.querySelector<HTMLParagraphElement>("#m12-snapshot-status");
    recordButton?.addEventListener("click", () => {
      if (!totalInput || !usedInput || !snapshotStatus) return;
      const totalMB = Number(totalInput.value);
      const usedMB = Number(usedInput.value);
      const valid = Number.isFinite(totalMB) && Number.isFinite(usedMB) && totalMB > 0 && usedMB >= 0 && usedMB <= totalMB;
      if (!valid) {
        snapshotStatus.textContent = language === "en"
          ? "Enter a valid total capacity and used amount (used must not exceed total)."
          : "सही कुल क्षमता और इस्तेमाल दर्ज करें (इस्तेमाल कुल क्षमता से अधिक नहीं हो सकता)।";
        return;
      }
      const totalBytes = Math.round(totalMB * 1024 * 1024);
      const usedBytes = Math.round(usedMB * 1024 * 1024);
      const recordedAt = new Date().toISOString();
      const result = storageHistoryStore.addSnapshot({
        id: `snapshot-${Date.now()}-${history.history.length}`,
        recordedAt,
        totalBytes,
        usedBytes,
        freeBytes: totalBytes - usedBytes,
        source: "user-provided",
      });
      const statusMessage = result.success
        ? (language === "en" ? "Snapshot recorded locally." : "Snapshot स्थानीय रूप से दर्ज हुआ।")
        : (language === "en" ? "Could not save snapshot: " + (result.reason ?? "unknown error") : "Snapshot सेव नहीं हुआ: " + (result.reason ?? "अज्ञात त्रुटि"));
      snapshotStatus.textContent = statusMessage;
      if (result.success) {
        refreshStorageDashboard();
        const refreshedStatus = storageDashboard?.querySelector<HTMLParagraphElement>("#m12-snapshot-status");
        if (refreshedStatus) refreshedStatus.textContent = statusMessage;
      }
    });
  }

  if (
    !backButton ||
    !fileInput ||
    !thresholdInput ||
    !runButton ||
    !duplicateButton ||
    !duplicateStatus ||
    !duplicateResults ||
    !duplicateSummary ||
    !duplicateList ||
    !duplicateErrors ||
    !similarButton ||
    !similarStatus ||
    !similarResults ||
    !similarSummary ||
    !similarList ||
    !similarErrors ||
    !selectionStatus ||
    !status ||
    !results ||
    !total ||
    !fileList ||
    !largeFileList ||
    !assistantButton ||
    !assistantStatus ||
    !assistantResults
  ) {
    screen.remove();
    home.hidden = false;

    throw new Error(
      "File Analysis UI initialization failed."
    );
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }

    if (bytes < 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    return `${(
      bytes / (1024 * 1024 * 1024)
    ).toFixed(2)} GB`;
  }

  function createFileCard(
    fileName: string,
    detailsText: string
  ): HTMLDivElement {
    const card = document.createElement("div");
    card.className = "tool-card";
    card.style.marginTop = "14px";

    const heading = document.createElement("h4");
    heading.textContent = fileName;

    const details = document.createElement("p");
    details.textContent = detailsText;

    card.append(heading, details);

    return card;
  }

  fileInput.addEventListener("change", () => {
    fileSelectionVersion += 1;
    results.hidden = true;
    fileList.replaceChildren();
    largeFileList.replaceChildren();
    const resetEvidence = resetStorageAssistantEvidence({
      analyzedFiles: latestAnalyzedFiles,
      duplicateGroups: latestDuplicateGroups,
      duplicateScanCompleted,
      similarPhotoScanCompleted,
      similarPhotoPairCount: latestSimilarPhotoPairCount,
    });
    latestAnalyzedFiles = resetEvidence.analyzedFiles;
    latestDuplicateGroups = resetEvidence.duplicateGroups;
    duplicateScanCompleted = resetEvidence.duplicateScanCompleted;
    similarPhotoScanCompleted = resetEvidence.similarPhotoScanCompleted;
    latestSimilarPhotoPairCount = resetEvidence.similarPhotoPairCount;
    refreshStorageDashboard();
    assistantResults.replaceChildren();
    assistantStatus.textContent = "";
    status.textContent = "";
    duplicateResults.hidden = true;
    duplicateList.replaceChildren();
    duplicateErrors.replaceChildren();
    duplicateSummary.textContent = "";
    duplicateStatus.textContent = "";
    duplicateButton.disabled = false;
    similarResults.hidden = true;
    similarList.replaceChildren();
    similarErrors.replaceChildren();
    similarSummary.textContent = "";
    similarStatus.textContent = "";
    similarButton.disabled = false;

    const files = Array.from(fileInput.files ?? []);

    selectionStatus.textContent =
      language === "en"
        ? `${files.length} file(s) selected.`
        : `${files.length} फाइलें चुनी गईं।`;
  });

  runButton.addEventListener("click", () => {
    const files = Array.from(fileInput.files ?? []);

    if (files.length === 0) {
      status.textContent =
        language === "en"
          ? "Please choose at least one file."
          : "कृपया पहले कम से कम एक फाइल चुनें।";

      results.hidden = true;
      return;
    }

    const thresholdMB = Number(thresholdInput.value);

    if (
      !Number.isFinite(thresholdMB) ||
      thresholdMB < 0
    ) {
      status.textContent =
        language === "en"
          ? "Please enter a valid file size threshold."
          : "कृपया फाइल आकार की सही सीमा दर्ज करें।";

      results.hidden = true;
      return;
    }

    try {
      const analyzedFiles = analyzeFiles(files);
      latestAnalyzedFiles = analyzedFiles;
      latestDuplicateGroups = [];
      duplicateScanCompleted = false;

      const largeFiles = findLargeFiles(files, {
        largeFileThreshold:
          thresholdMB * 1024 * 1024,
      });

      const totalSize = calculateTotalSize(files);
      refreshStorageDashboard();

      fileList.replaceChildren();
      largeFileList.replaceChildren();

      total.textContent =
        language === "en"
          ? `Total files: ${files.length} | Total size: ${formatFileSize(totalSize)}`
          : `कुल फाइलें: ${files.length} | कुल आकार: ${formatFileSize(totalSize)}`;

      analyzedFiles.forEach((file) => {
        const details =
          language === "en"
            ? `Size: ${formatFileSize(file.size)} | Type: ${file.type} | Extension: ${file.extension || "none"}`
            : `आकार: ${formatFileSize(file.size)} | प्रकार: ${file.type} | एक्सटेंशन: ${file.extension || "नहीं"}`;

        fileList.append(
          createFileCard(file.name, details)
        );
      });

      if (largeFiles.length === 0) {
        const message = document.createElement("p");

        message.textContent =
          language === "en"
            ? "No large files found at this threshold."
            : "इस सीमा पर कोई बड़ी फाइल नहीं मिली।";

        largeFileList.append(message);
      } else {
        largeFiles.forEach((file) => {
          const details =
            language === "en"
              ? `Large file | Size: ${formatFileSize(file.size)}`
              : `बड़ी फाइल | आकार: ${formatFileSize(file.size)}`;

          largeFileList.append(
            createFileCard(file.name, details)
          );
        });
      }

      results.hidden = false;

      status.textContent =
        language === "en"
          ? "File analysis completed successfully."
          : "फाइल विश्लेषण सफलतापूर्वक पूरा हुआ।";
    } catch {
      results.hidden = true;

      status.textContent =
        language === "en"
          ? "Could not analyze the selected files."
          : "चुनी गई फाइलों का विश्लेषण नहीं हो सका।";
    }
  });

    duplicateButton.addEventListener("click", async () => {
    const files = Array.from(fileInput.files ?? []);
    const scanSelectionVersion = fileSelectionVersion;

    duplicateResults.hidden = true;
    duplicateList.replaceChildren();
    duplicateErrors.replaceChildren();
    duplicateSummary.textContent = "";
    duplicateStatus.textContent = "";

    if (files.length === 0) {
      duplicateStatus.textContent =
        language === "en"
          ? "Please choose at least one file first."
          : "कृपया पहले कम से कम एक फाइल चुनें।";

      return;
    }

      const mediaFiles = filterMediaFiles(files);

      const unsupportedFiles = files.filter(
      (file) => !mediaFiles.includes(file),
     );

    duplicateButton.disabled = true;

    duplicateStatus.textContent =
      language === "en"
        ? "Checking files for exact duplicates..."
        : "एक जैसी फाइलें खोजी जा रही हैं...";

    const failedFiles: Array<{
      file: File;
      error: unknown;
    }> = [];

    try {
      const groups = await findExactDuplicates(
      mediaFiles,
       (file, error) => {
        failedFiles.push({ file, error });
         },
       );

      if (!isCurrentStorageAssistantSelection(scanSelectionVersion, fileSelectionVersion)) return;
      latestDuplicateGroups = groups;
      duplicateScanCompleted = true;
      refreshStorageDashboard();

      if (groups.length === 0) {
        const message = document.createElement("p");

        message.textContent =
          language === "en"
            ? "No exact duplicates were found among the files that could be checked."
            : "जिन फाइलों की जाँच हो सकी, उनमें एक जैसी फाइलें नहीं मिलीं।";

        duplicateList.append(message);
      } else {
        groups.forEach((group, index) => {
          const card = document.createElement("div");
          card.className = "tool-card";
          card.style.marginTop = "14px";

          const heading = document.createElement("h4");

          heading.textContent =
            language === "en"
              ? `Duplicate group ${index + 1}`
              : `डुप्लिकेट समूह ${index + 1}`;

                    const size = document.createElement("p");

          size.textContent =
            language === "en"
              ? `Combined size: ${formatFileSize(group.totalSize)}`
              : `कुल आकार: ${formatFileSize(group.totalSize)}`;

          const savings = document.createElement("p");

          savings.textContent =
            language === "en"
              ? `Potential savings: ${formatFileSize(group.potentialSavings)}`
              : `संभावित बचत: ${formatFileSize(group.potentialSavings)}`;

          const list = document.createElement("ul");

          group.files.forEach((file) => {
            const item = document.createElement("li");
            item.textContent =
              `${file.name} (${formatFileSize(file.size)})`;

            list.append(item);
          });

          card.append(heading, size, savings, list);
          duplicateList.append(card);
        });
      }

            const totalPotentialSavings = groups.reduce(
        (total, group) => total + group.potentialSavings,
        0,
      );

      duplicateSummary.textContent =
        language === "en"
        ? `Selected: ${files.length} | Media files: ${mediaFiles.length} | Unsupported: ${unsupportedFiles.length} | Duplicate groups: ${groups.length} | Hashing failures: ${failedFiles.length} | Total potential savings: ${formatFileSize(totalPotentialSavings)}`
        : `चुनी गई फाइलें: ${files.length} | मीडिया फाइलें: ${mediaFiles.length} | असमर्थित: ${unsupportedFiles.length} | डुप्लिकेट समूह: ${groups.length} | हैशिंग विफलताएँ: ${failedFiles.length} | कुल संभावित बचत: ${formatFileSize(totalPotentialSavings)}`;
      
      if (unsupportedFiles.length > 0) {
  const heading = document.createElement("h4");

  heading.textContent =
    language === "en"
      ? "Unsupported files (not checked)"
      : "असमर्थित फाइलें (जाँच नहीं हुई)";

  const list = document.createElement("ul");

  unsupportedFiles.forEach((file) => {
    const item = document.createElement("li");

    item.textContent = file.name;

    list.append(item);
  });

  duplicateErrors.append(heading, list);
      }
      
      if (failedFiles.length > 0) {
        failedFiles.forEach(({ file, error }) => {
          const card = document.createElement("div");
          card.className = "tool-card";
          card.style.marginTop = "12px";

          const heading = document.createElement("h4");
          heading.textContent = file.name;

          const message = document.createElement("p");

          const reason =
            error instanceof Error
              ? error.message
              : language === "en"
                ? "Unknown hashing error."
                : "हैशिंग में अज्ञात त्रुटि।";

          message.textContent = reason;

          card.append(heading, message);
          duplicateErrors.append(card);
        });
      }

      duplicateResults.hidden = false;

      duplicateStatus.textContent =
        language === "en"
          ? failedFiles.length > 0
            ? "Duplicate check finished with some files skipped."
            : "Duplicate check completed successfully."
          : failedFiles.length > 0
            ? "डुप्लिकेट जाँच पूरी हुई, लेकिन कुछ फाइलें जाँची नहीं जा सकीं।"
            : "डुप्लिकेट जाँच सफलतापूर्वक पूरी हुई।";
    } catch {
      if (!isCurrentStorageAssistantSelection(scanSelectionVersion, fileSelectionVersion)) return;
      duplicateStatus.textContent =
        language === "en"
          ? "Duplicate detection could not be completed."
          : "डुप्लिकेट जाँच पूरी नहीं हो सकी।";
    } finally {
      if (isCurrentStorageAssistantSelection(scanSelectionVersion, fileSelectionVersion)) {
        duplicateButton.disabled = false;
      }
    }
  });

    similarButton.addEventListener("click", async () => {
    const files = Array.from(fileInput.files ?? []);
    const scanSelectionVersion = fileSelectionVersion;

    similarResults.hidden = true;
    similarList.replaceChildren();
    similarErrors.replaceChildren();
    similarSummary.textContent = "";
    similarStatus.textContent = "";

    if (files.length === 0) {
      similarStatus.textContent =
        language === "en"
          ? "Please choose at least one image first."
          : "कृपया पहले कम से कम एक तस्वीर चुनें।";

      return;
    }

    const imageFiles = files.filter((file) =>
      file.type.toLowerCase().startsWith("image/")
    );

    const nonImageCount = files.length - imageFiles.length;

    if (imageFiles.length === 0) {
      similarStatus.textContent =
        language === "en"
          ? "No image files were selected."
          : "कोई तस्वीर चयनित नहीं की गई।";

      return;
    }

    similarButton.disabled = true;

    similarStatus.textContent =
      language === "en"
        ? "Checking for visually similar photos..."
        : "मिलती-जुलती तस्वीरें खोजी जा रही हैं...";

    const failedFiles: Array<{
      file: File;
      error: unknown;
    }> = [];

    try {
      const pairs = await findSimilarPhotos(
        imageFiles,
        (file, error) => {
          failedFiles.push({ file, error });
        },
      );
      if (!isCurrentStorageAssistantSelection(scanSelectionVersion, fileSelectionVersion)) return;
      similarPhotoScanCompleted = true;
      latestSimilarPhotoPairCount = pairs.length;

      if (pairs.length === 0) {
        const message = document.createElement("p");

        message.textContent =
          language === "en"
            ? "No visually similar photo pairs were found."
            : "कोई मिलती-जुलती तस्वीरों की जोड़ी नहीं मिली।";

        similarList.append(message);
      } else {
        pairs.forEach((pair, index) => {
          const card = document.createElement("div");
          card.className = "tool-card";
          card.style.marginTop = "12px";

          const heading = document.createElement("h4");

          heading.textContent =
            language === "en"
              ? `Similar photo pair ${index + 1}`
              : `मिलती-जुलती तस्वीरों की जोड़ी ${index + 1}`;

          const details = document.createElement("p");

          details.textContent =
            language === "en"
              ? `Estimated similarity: ${pair.similarityPercent}% | Difference: ${pair.distance}`
              : `अनुमानित समानता: ${pair.similarityPercent}% | अंतर: ${pair.distance}`;

          const list = document.createElement("ul");

          [pair.first, pair.second].forEach((file) => {
            const item = document.createElement("li");

            item.textContent =
              `${file.name} (${formatFileSize(file.size)})`;

            list.append(item);
          });

          card.append(heading, details, list);
          similarList.append(card);
        });
      }

      similarSummary.textContent =
        language === "en"
          ? `Selected: ${files.length} | Images checked: ${imageFiles.length} | Non-image files skipped: ${nonImageCount} | Similar pairs: ${pairs.length} | Failed images: ${failedFiles.length}`
          : `चुनी गई फाइलें: ${files.length} | जाँची गई तस्वीरें: ${imageFiles.length} | गैर-तस्वीर फाइलें छोड़ी गईं: ${nonImageCount} | मिलती-जुलती जोड़ियाँ: ${pairs.length} | विफल तस्वीरें: ${failedFiles.length}`;

      if (failedFiles.length > 0) {
        const heading = document.createElement("h4");

        heading.textContent =
          language === "en"
            ? "Photos that could not be checked"
            : "जिन तस्वीरों की जाँच नहीं हो सकी";

        similarErrors.append(heading);

        failedFiles.forEach(({ file, error }) => {
          const card = document.createElement("div");
          card.className = "tool-card";

          const name = document.createElement("h4");
          name.textContent = file.name;

          const message = document.createElement("p");

          message.textContent =
            error instanceof Error
              ? error.message
              : language === "en"
                ? "Unknown image processing error."
                : "तस्वीर की जाँच में अज्ञात त्रुटि।";

          card.append(name, message);
          similarErrors.append(card);
        });
      }

      similarResults.hidden = false;

      similarStatus.textContent =
        language === "en"
          ? failedFiles.length > 0
            ? "Similar photo check completed with some images skipped."
            : "Similar photo check completed successfully."
          : failedFiles.length > 0
            ? "मिलती-जुलती तस्वीरों की जाँच पूरी हुई, लेकिन कुछ तस्वीरें छूट गईं।"
            : "मिलती-जुलती तस्वीरों की जाँच सफलतापूर्वक पूरी हुई।";

    } catch {
      if (!isCurrentStorageAssistantSelection(scanSelectionVersion, fileSelectionVersion)) return;
      similarStatus.textContent =
        language === "en"
          ? "Similar photo detection could not be completed."
          : "मिलती-जुलती तस्वीरों की जाँच पूरी नहीं हो सकी।";

    } finally {
      if (isCurrentStorageAssistantSelection(scanSelectionVersion, fileSelectionVersion)) {
        similarButton.disabled = false;
      }
    }
  });

  assistantButton.addEventListener("click", () => {
    assistantResults.replaceChildren();
    assistantStatus.textContent = language === "en" ? "Preparing grounded suggestions..." : "डेटा-आधारित सुझाव तैयार हो रहे हैं...";
    try {
      const thresholdMB = Number(thresholdInput.value);
      const summary = summarizeStorage(latestAnalyzedFiles, latestDuplicateGroups, {
        largeFileThreshold: Number.isFinite(thresholdMB) && thresholdMB >= 0 ? thresholdMB * 1024 * 1024 : undefined,
        largestFilesLimit: 10,
      });
      const response = generateStorageAssistantResponse({
        summary,
        exactDuplicateScanCompleted: duplicateScanCompleted,
        similarPhotoScanCompleted,
        ...(similarPhotoScanCompleted ? { similarPhotoPairCount: latestSimilarPhotoPairCount ?? 0 } : {}),
      }, language);
      response.insights.forEach((insight) => {
        const card = document.createElement("article");
        card.className = "tool-card";
        card.style.marginTop = "12px";
        const heading = document.createElement("h4");
        heading.textContent = insight.title;
        const message = document.createElement("p");
        message.textContent = insight.message;
        card.append(heading, message);
        assistantResults.append(card);
      });
      const disclaimer = document.createElement("p");
      disclaimer.textContent = response.disclaimer;
      disclaimer.style.color = "var(--muted)";
      assistantResults.append(disclaimer);
      assistantStatus.textContent = language === "en" ? "Suggestions ready." : "सुझाव तैयार हैं।";
    } catch {
      assistantResults.replaceChildren();
      assistantStatus.textContent = language === "en"
        ? "Suggestions could not be prepared. Please rerun analysis."
        : "सुझाव तैयार नहीं हो सके। कृपया विश्लेषण फिर चलाएँ।";
    }
  });

  backButton.addEventListener("click", () => {
    screen.remove();
    home.hidden = false;

    home.scrollIntoView({
      behavior: "auto",
      block: "start",
    });
  });

  screen.scrollIntoView({
    behavior: "auto",
    block: "start",
  });
}


// M5.8 — Image ↔ PDF Converter (browser-local)
let imagePdfUrls: string[] = [];

function releaseImagePdfUrls(): void {
  imagePdfUrls.forEach(url => URL.revokeObjectURL(url));
  imagePdfUrls = [];
}

function openImagePdfConverter(): void {
  const home = element<HTMLElement>("home");
  document.getElementById("image-pdf-converter-screen")?.remove();
  releaseImagePdfUrls();
  const screen = document.createElement("section");
  screen.id = "image-pdf-converter-screen";
  screen.className = "section";
  screen.innerHTML = `
    <div class="container"><div class="tool-card">
      <h2>${language === "en" ? "Image ↔ PDF Converter" : "इमेज ↔ PDF कन्वर्टर"}</h2>
      <p>${language === "en" ? "Convert images to one PDF, or export every PDF page as an image. Files stay on this device." : "कई इमेज को एक PDF में बदलें या PDF के हर पेज को अलग इमेज बनाएँ। फाइलें इसी डिवाइस पर रहेंगी।"}</p>
      <button class="control-button" id="image-pdf-back" type="button">${language === "en" ? "← Back" : "← वापस जाएँ"}</button>
      <div style="margin-top:20px">
        <h3>${language === "en" ? "Images → PDF" : "इमेज → PDF"}</h3>
        <label for="image-pdf-files">${language === "en" ? "Choose JPG, PNG, WebP or screenshots" : "JPG, PNG, WebP या स्क्रीनशॉट चुनें"}</label>
        <input id="image-pdf-files" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple style="display:block;width:100%;margin-top:10px" />
        <p id="image-pdf-selection" role="status"></p>
        <label for="image-pdf-page-size">${language === "en" ? "PDF page size" : "PDF पेज आकार"}</label>
        <select id="image-pdf-page-size"><option value="a4">A4</option><option value="image">${language === "en" ? "Fit image size" : "इमेज के अनुसार"}</option></select>
        <label for="image-pdf-orientation">${language === "en" ? "Orientation" : "दिशा"}</label>
        <select id="image-pdf-orientation"><option value="auto">${language === "en" ? "Auto" : "ऑटो"}</option><option value="portrait">${language === "en" ? "Portrait" : "पोर्ट्रेट"}</option><option value="landscape">${language === "en" ? "Landscape" : "लैंडस्केप"}</option></select>
        <button class="control-button" id="image-pdf-create" type="button" style="margin-top:12px;background:var(--accent);color:white">${language === "en" ? "Create PDF" : "PDF बनाएँ"}</button>
        <p id="image-pdf-status" role="status"></p><div id="image-pdf-download"></div>
      </div>
      <hr style="margin:24px 0;border-color:var(--border)" />
      <div>
        <h3>${language === "en" ? "PDF → Images" : "PDF → इमेज"}</h3>
        <label for="pdf-image-file">${language === "en" ? "Choose a PDF" : "PDF चुनें"}</label>
        <input id="pdf-image-file" type="file" accept="application/pdf,.pdf" style="display:block;width:100%;margin-top:10px" />
        <label for="pdf-image-format">${language === "en" ? "Image format" : "इमेज फॉर्मेट"}</label>
        <select id="pdf-image-format"><option value="png">PNG</option><option value="jpg">JPG</option></select>
        <label for="pdf-image-scale">${language === "en" ? "Resolution" : "रिज़ॉल्यूशन"}</label>
        <select id="pdf-image-scale"><option value="1">Standard</option><option value="1.5" selected>High</option><option value="2.5">Very high</option></select>
        <button class="control-button" id="pdf-image-create" type="button" style="margin-top:12px;background:var(--accent);color:white">${language === "en" ? "Convert PDF pages" : "PDF पेज बदलें"}</button>
        <p id="pdf-image-status" role="status"></p><div id="pdf-image-download"></div>
      </div>
    </div></div>`;
  home.hidden = true;
  home.after(screen);
  const imageInput = element<HTMLInputElement>("image-pdf-files");
  imageInput.addEventListener("change", () => {
    element("image-pdf-selection").textContent = language === "en" ? `${imageInput.files?.length ?? 0} image(s) selected` : `${imageInput.files?.length ?? 0} इमेज चुनी गईं`;
  });
  element<HTMLButtonElement>("image-pdf-create").addEventListener("click", async () => {
    const files = Array.from(imageInput.files ?? []);
    const status = element("image-pdf-status");
    const output = element("image-pdf-download");
    output.innerHTML = ""; releaseImagePdfUrls();
    try {
      status.textContent = language === "en" ? "Creating PDF locally…" : "डिवाइस पर PDF बन रही है…";
      const bytes = await convertImagesToPdf(files, {
        pageSize: element<HTMLSelectElement>("image-pdf-page-size").value as "a4" | "image",
        orientation: element<HTMLSelectElement>("image-pdf-orientation").value as "auto" | "portrait" | "landscape",
      });
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      imagePdfUrls.push(url);
      output.innerHTML = `<a class="control-button" href="${url}" download="images.pdf">${language === "en" ? "Download PDF" : "PDF डाउनलोड करें"}</a>`;
      status.textContent = language === "en" ? "PDF created successfully." : "PDF सफलतापूर्वक बन गई।";
    } catch (error) { status.textContent = error instanceof Error ? error.message : String(error); }
  });
  element<HTMLInputElement>("pdf-image-file").addEventListener("change", () => {
    element("pdf-image-status").textContent = "";
  });
  element<HTMLButtonElement>("pdf-image-create").addEventListener("click", async () => {
    const file = element<HTMLInputElement>("pdf-image-file").files?.[0];
    const status = element("pdf-image-status");
    const output = element("pdf-image-download");
    output.replaceChildren(); releaseImagePdfUrls();
    try {
      if (!file) throw new Error(language === "en" ? "Choose a PDF first." : "पहले PDF चुनें।");
      status.textContent = language === "en" ? "Rendering pages locally…" : "पेज डिवाइस पर तैयार हो रहे हैं…";
      const format = element<HTMLSelectElement>("pdf-image-format").value as "png" | "jpg";
      const results = await convertPdfToImages(file, { format, scale: Number(element<HTMLSelectElement>("pdf-image-scale").value) });
      results.forEach((item, index) => {
        const url = URL.createObjectURL(item.blob);
        imagePdfUrls.push(url);
        const paragraph = document.createElement("p");
        const link = document.createElement("a");
        link.href = url;
        link.download = item.fileName;
        link.textContent = `${language === "en" ? "Download page" : "पेज डाउनलोड करें"} ${index + 1} (${format.toUpperCase()})`;
        paragraph.append(link);
        output.append(paragraph);
      });
      status.textContent = language === "en" ? `${results.length} page(s) converted.` : `${results.length} पेज इमेज में बदल गए।`;
    } catch (error) { status.textContent = error instanceof Error ? error.message : String(error); }
  });
  element<HTMLButtonElement>("image-pdf-back").addEventListener("click", () => {
    releaseImagePdfUrls(); screen.remove(); home.hidden = false; home.scrollIntoView({ behavior: "auto", block: "start" });
  });
  screen.scrollIntoView({ behavior: "auto", block: "start" });
}

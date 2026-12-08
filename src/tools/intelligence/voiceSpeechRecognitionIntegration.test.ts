import { describe, expect, it, vi } from "vitest";
import { createVoiceInputController } from "./voiceBrowserAdapter";
import { createVoiceHomepageController } from "./voiceHomepageController";
import { createShortTermMemory } from "./shortTermMemory";
import { bindHomepageCommandSubmit, dispatchHomepageTool, type HomepageToolOpeners } from "./homepageCommandBoundary";

type ResultItem = ArrayLike<{ transcript: string }> & { isFinal?: boolean };
type RecognitionEvent = { results: ArrayLike<ResultItem>; resultIndex?: number };

class BrowserRecognitionMock {
  lang = "";
  continuous = false;
  interimResults = false;
  onresult?: (event: RecognitionEvent) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
}

describe("VF-01.7 actual SpeechRecognition → confirmation → homepage dispatcher", () => {
  it("routes a final Hindi Unit Converter transcript after explicit confirmation", () => {
    const input = { value: "" };
    const memory = createShortTermMemory(() => 100);
    const scope = "vf17-native-recognition";
    const opened: string[] = [];
    const clarified = vi.fn();
    let submitListener: EventListener | undefined;
    const form = {
      addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
        submitListener = listener as EventListener;
      },
      requestSubmit: () => submitListener?.({ preventDefault: vi.fn() } as unknown as Event),
    };
    const openers: HomepageToolOpeners = {
      "image-compress": () => opened.push("image-compress"),
      "image-convert": () => opened.push("image-convert"),
      "image-resize": () => opened.push("image-resize"),
      "pdf-merge": () => opened.push("pdf-merge"),
      "pdf-split": () => opened.push("pdf-split"),
      "qr-generate": () => opened.push("qr-generate"),
      "password-generate": () => opened.push("password-generate"),
      "unit-convert": () => opened.push("unit-convert"),
      "text-utilities": () => opened.push("text-utilities"),
      "file-analysis": () => opened.push("file-analysis"),
    };
    bindHomepageCommandSubmit(form, input, memory, scope, {
      clarify: clarified,
      openTool: (toolId) => dispatchHomepageTool(toolId, openers),
    });

    let recognition!: BrowserRecognitionMock;
    const homepage = createVoiceHomepageController({
      input,
      form,
      createInput: (callbacks) => {
        const adapter = createVoiceInputController({
          RecognitionCtor: BrowserRecognitionMock,
          onTranscript: callbacks.onTranscript,
          onError: callbacks.onError,
          onEnd: callbacks.onEnd,
        });
        recognition = adapter.recognition as BrowserRecognitionMock;
        return adapter;
      },
      onStatus: vi.fn(),
      getLocale: () => "hi-IN",
    });

    expect(homepage.start()).toBe(true);
    expect(recognition.lang).toBe("hi-IN");
    recognition.onresult?.({
      resultIndex: 0,
      results: [{ 0: { transcript: "मुझे यूनिट कन्वर्टर खोलना है।" }, length: 1, isFinal: true }],
    });

    expect(input.value).toBe("मुझे यूनिट कन्वर्टर खोलना है।");
    expect(opened).toEqual([]);
    expect(homepage.hasPendingTranscript).toBe(true);
    expect(homepage.confirmTranscript()).toBe(true);
    expect(opened).toEqual(["unit-convert"]);
    expect(clarified).not.toHaveBeenCalled();
    expect(memory.get(scope)?.selectedTool).toBe("unit-convert");
  });

  it("ignores interim Hindi hypotheses and waits for final SpeechRecognition text", () => {
    const input = { value: "" };
    const form = { requestSubmit: vi.fn() };
    let recognition!: BrowserRecognitionMock;
    const homepage = createVoiceHomepageController({
      input,
      form,
      createInput: (callbacks) => {
        const adapter = createVoiceInputController({
          RecognitionCtor: BrowserRecognitionMock,
          onTranscript: callbacks.onTranscript,
          onError: callbacks.onError,
          onEnd: callbacks.onEnd,
        });
        recognition = adapter.recognition as BrowserRecognitionMock;
        return adapter;
      },
      onStatus: vi.fn(),
      getLocale: () => "hi-IN",
    });

    homepage.start();
    recognition.onresult?.({
      resultIndex: 0,
      results: [{ 0: { transcript: "यूनिट कन्वर्टर" }, length: 1, isFinal: false }],
    });
    expect(input.value).toBe("");
    expect(homepage.hasPendingTranscript).toBe(false);
    expect(form.requestSubmit).not.toHaveBeenCalled();

    recognition.onresult?.({
      resultIndex: 0,
      results: [{ 0: { transcript: "यूनिट कन्वर्टर खोलो" }, length: 1, isFinal: true }],
    });
    expect(input.value).toBe("यूनिट कन्वर्टर खोलो");
    expect(homepage.confirmTranscript()).toBe(true);
    expect(form.requestSubmit).toHaveBeenCalledTimes(1);
  });

  it.each([
    "यूनिट कन्वर्टर खोलो",
    "माप बदलने वाला टूल खोलो",
    "unit converter kholo",
  ])("passes the exact final transcript '%s' through real adapter normalization", (spokenText) => {
    const onTranscript = vi.fn();
    const adapter = createVoiceInputController({
      RecognitionCtor: BrowserRecognitionMock,
      onTranscript,
    });
    expect(adapter.start("hi-IN")).toBe(true);
    const recognition = adapter.recognition as BrowserRecognitionMock;
    recognition.onresult?.({
      resultIndex: 0,
      results: [{ 0: { transcript: `  ${spokenText}   ` }, length: 1, isFinal: true }],
    });
    expect(onTranscript).toHaveBeenCalledWith(spokenText);
  });

  it.each([
    ["पीडीएफ के पेज अलग करो", "pdf-split"],
    ["मजबूत पासवर्ड बनाओ", "password-generate"],
    ["किलोमीटर को मील में बदलो", "unit-convert"],
    ["पीडीएफ जोड़ दो", "pdf-merge"],
  ] as const)(
    "dispatches Android-failed Hindi command '%s' through SpeechRecognition, confirmation, and homepage",
    (spokenText, expectedTool) => {
      const input = { value: "" };
      const memory = createShortTermMemory(() => 100);
      const scope = `vf17-native-${expectedTool}`;
      const opened: string[] = [];
      const clarified = vi.fn();
      let submitListener: EventListener | undefined;
      const form = {
        addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
          submitListener = listener as EventListener;
        },
        requestSubmit: () => submitListener?.({ preventDefault: vi.fn() } as unknown as Event),
      };
      const openers: HomepageToolOpeners = {
        "image-compress": () => opened.push("image-compress"),
        "image-convert": () => opened.push("image-convert"),
        "image-resize": () => opened.push("image-resize"),
        "pdf-merge": () => opened.push("pdf-merge"),
        "pdf-split": () => opened.push("pdf-split"),
        "qr-generate": () => opened.push("qr-generate"),
        "password-generate": () => opened.push("password-generate"),
        "unit-convert": () => opened.push("unit-convert"),
        "text-utilities": () => opened.push("text-utilities"),
        "file-analysis": () => opened.push("file-analysis"),
      };
      bindHomepageCommandSubmit(form, input, memory, scope, {
        clarify: clarified,
        openTool: (toolId) => dispatchHomepageTool(toolId, openers),
      });

      let recognition!: BrowserRecognitionMock;
      const homepage = createVoiceHomepageController({
        input,
        form,
        createInput: (callbacks) => {
          const adapter = createVoiceInputController({
            RecognitionCtor: BrowserRecognitionMock,
            onTranscript: callbacks.onTranscript,
            onError: callbacks.onError,
            onEnd: callbacks.onEnd,
          });
          recognition = adapter.recognition as BrowserRecognitionMock;
          return adapter;
        },
        onStatus: vi.fn(),
        getLocale: () => "hi-IN",
      });

      expect(homepage.start()).toBe(true);
      expect(recognition.lang).toBe("hi-IN");
      recognition.onresult?.({
        resultIndex: 0,
        results: [{ 0: { transcript: spokenText }, length: 1, isFinal: true }],
      });

      expect(input.value).toBe(spokenText);
      expect(opened).toEqual([]);
      expect(homepage.hasPendingTranscript).toBe(true);
      expect(homepage.confirmTranscript()).toBe(true);
      expect(opened).toEqual([expectedTool]);
      expect(clarified).not.toHaveBeenCalled();
      expect(memory.get(scope)?.selectedTool).toBe(expectedTool);
    },
  );

});

import { describe, expect, it, vi } from "vitest";
import { understandIntent } from "./intentEngine";
import { createVoiceInputController } from "./voiceBrowserAdapter";
import { createVoiceHomepageController } from "./voiceHomepageController";
import { createShortTermMemory } from "./shortTermMemory";
import { bindHomepageCommandSubmit, dispatchHomepageTool, type HomepageToolOpeners } from "./homepageCommandBoundary";

type RecognitionEvent = {
  resultIndex?: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
};

class AndroidSpeechRecognitionMock {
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

function runAndroidTranscript(transcript: string) {
  const input = { value: "" };
  const memory = createShortTermMemory(() => 100);
  const scope = "vf17-android-hindi-regression";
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

  let recognition!: AndroidSpeechRecognitionMock;
  const homepage = createVoiceHomepageController({
    input,
    form,
    createInput: (callbacks) => {
      const adapter = createVoiceInputController({
        RecognitionCtor: AndroidSpeechRecognitionMock,
        onTranscript: callbacks.onTranscript,
        onError: callbacks.onError,
        onEnd: callbacks.onEnd,
      });
      recognition = adapter.recognition as AndroidSpeechRecognitionMock;
      return adapter;
    },
    onStatus: vi.fn(),
    getLocale: () => "hi-IN",
  });

  expect(homepage.start()).toBe(true);
  expect(recognition.lang).toBe("hi-IN");
  recognition.onresult?.({
    resultIndex: 0,
    results: [{ 0: { transcript }, length: 1, isFinal: true }],
  });

  return {
    input,
    opened,
    clarified,
    memory,
    scope,
    homepage,
  };
}

const androidFailureCases = [
  {
    id: "H04",
    transcript: "पीएफ के पेज अलग करो",
    expectedTool: "pdf-split",
  },
  {
    id: "H06",
    transcript: "मजबूत पासवर्ड बनाओ",
    expectedTool: "password-generate",
  },
  {
    id: "H08",
    transcript: "किलोमीटर को मील में बदलो",
    expectedTool: "unit-convert",
  },
  {
    id: "H10",
    transcript: "पीडीएफ जोड़ दो",
    expectedTool: "pdf-merge",
  },
] as const;

describe("VF-01.7 Android Hindi voice regression matrix — RED before implementation", () => {
  it.each(androidFailureCases)(
    "$id: exact Android transcript '$transcript' reaches the correct homepage tool only after confirmation",
    ({ transcript, expectedTool }) => {
      const result = runAndroidTranscript(transcript);

      expect(result.input.value).toBe(transcript);
      expect(result.opened).toEqual([]);
      expect(result.homepage.hasPendingTranscript).toBe(true);

      expect(result.homepage.confirmTranscript()).toBe(true);

      expect(result.opened).toEqual([expectedTool]);
      expect(result.clarified).not.toHaveBeenCalled();
      expect(result.memory.get(result.scope)?.selectedTool).toBe(expectedTool);
    },
  );

  it.each([
    ["पीडीएफ के पेज अलग करो", "pdf-split"],
    ["पी डी एफ के पेज अलग करो", "pdf-split"],
    ["पीएफ के पेज अलग करो", "pdf-split"],
    ["पी एफ के पेज अलग करो", "pdf-split"],
    ["PDF के पेज अलग करो", "pdf-split"],
    ["पीडीएफ पेज अलग करो", "pdf-split"],
    ["मजबूत पासवर्ड बनाओ", "password-generate"],
    ["एक मजबूत पासवर्ड बनाओ", "password-generate"],
    ["मजबूत पासवर्ड तैयार करो", "password-generate"],
    ["पासवर्ड मजबूत बनाओ", "password-generate"],
    ["किलोमीटर को मील में बदलो", "unit-convert"],
    ["किलोमीटर से मील में बदलो", "unit-convert"],
    ["किलोमीटर को माइल में बदलो", "unit-convert"],
    ["किमी को मील में बदलो", "unit-convert"],
    ["पीडीएफ जोड़ दो", "pdf-merge"],
    ["पी डी एफ जोड़ दो", "pdf-merge"],
    ["पीएफ जोड़ दो", "pdf-merge"],
    ["पी एफ जोड़ दो", "pdf-merge"],
    ["PDF जोड़ दो", "pdf-merge"],
    ["पीडीएफ मिला दो", "pdf-merge"],
  ] as const)(
    "normalizes Hindi/Hinglish transcript variant '%s' to %s",
    (transcript, expectedIntent) => {
      const result = understandIntent(transcript);
      expect(result.intent, transcript).toBe(expectedIntent);
      expect(result.needsClarification, transcript).toBe(false);
    },
  );

  it.each([
    "पेज अलग करो",
    "मजबूत बनाओ",
    "मील में बदलो",
    "जोड़ दो",
    "पीडीएफ के पेज अलग करो और मजबूत पासवर्ड बनाओ",
  ])(
    "fails closed for incomplete or multi-intent phrase '%s'",
    (transcript) => {
      const result = understandIntent(transcript);
      expect(result.intent, transcript).toBe("unknown");
      expect(result.suggestedTool, transcript).toBe(null);
      expect(result.needsClarification, transcript).toBe(true);
    },
  );
});

describe("VF-01.7 Android voice → confirmation → real homepage dispatch for normalized variants", () => {
  it.each([
    ["पीडीएफ के पेज अलग करो", "pdf-split"],
    ["पी डी एफ के पेज अलग करो", "pdf-split"],
    ["पीएफ के पेज अलग करो", "pdf-split"],
    ["पी एफ के पेज अलग करो", "pdf-split"],
    ["PDF के पेज अलग करो", "pdf-split"],
    ["पीडीएफ जोड़ दो", "pdf-merge"],
    ["पी डी एफ जोड़ दो", "pdf-merge"],
    ["पीएफ जोड़ दो", "pdf-merge"],
    ["पी एफ जोड़ दो", "pdf-merge"],
    ["पीडीएफ मिला दो", "pdf-merge"],
    ["मजबूत पासवर्ड बनाओ", "password-generate"],
    ["पासवर्ड मजबूत बनाओ", "password-generate"],
    ["किलोमीटर को मील में बदलो", "unit-convert"],
    ["किलोमीटर को माइल में बदलो", "unit-convert"],
    ["किमी को मील में बदलो", "unit-convert"],
  ] as const)(
    "dispatches normalized Android transcript '%s' to %s only after confirmation",
    (transcript, expectedTool) => {
      const result = runAndroidTranscript(transcript);
      expect(result.opened, "no tool opens before confirmation").toEqual([]);
      expect(result.homepage.hasPendingTranscript).toBe(true);
      expect(result.homepage.confirmTranscript()).toBe(true);
      expect(result.opened).toEqual([expectedTool]);
      expect(result.clarified).not.toHaveBeenCalled();
      expect(result.memory.get(result.scope)?.selectedTool).toBe(expectedTool);
    },
  );

  it("keeps PDF split plus password generation ambiguous at the homepage boundary", () => {
    const result = runAndroidTranscript("पीडीएफ के पेज अलग करो और मजबूत पासवर्ड बनाओ");
    expect(result.opened).toEqual([]);
    expect(result.homepage.hasPendingTranscript).toBe(true);
    expect(result.homepage.confirmTranscript()).toBe(true);
    expect(result.opened).toEqual([]);
    expect(result.clarified).toHaveBeenCalled();
  });
});

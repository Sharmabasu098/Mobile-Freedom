import { describe, expect, it, vi } from "vitest";
import { createShortTermMemory } from "./shortTermMemory";
import { createVoiceInputController } from "./voiceBrowserAdapter";
import { createVoiceHomepageController } from "./voiceHomepageController";
import { bindHomepageCommandSubmit, dispatchHomepageTool, type HomepageToolOpeners } from "./homepageCommandBoundary";

type MockResult = ArrayLike<{ transcript: string }> & { isFinal?: boolean };

class MockSpeechRecognition {
  lang = "";
  continuous = false;
  interimResults = false;
  onresult?: (event: { results: ArrayLike<MockResult>; resultIndex?: number }) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
}

function runHindiVoiceToUnitConverter(transcript: string) {
  const input = { value: "" };
  const memory = createShortTermMemory(() => 100);
  const scope = "vf17-unit-converter-browser-flow";
  const opened: string[] = [];
  const clarified = vi.fn();
  let submitListener: EventListener | undefined;

  const form = {
    addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      submitListener = listener as EventListener;
    },
    requestSubmit: () => {
      submitListener?.({ preventDefault: vi.fn() } as unknown as Event);
    },
  };

  const openers: HomepageToolOpeners = {
    "image-compress": () => opened.push("openImageCompressor"),
    "image-convert": () => opened.push("openImageConverter"),
    "image-resize": () => opened.push("openImageResizer"),
    "pdf-merge": () => opened.push("openPdfMerger"),
    "pdf-split": () => opened.push("openPdfSplitter"),
    "qr-generate": () => opened.push("openQrGenerator"),
    "password-generate": () => opened.push("openPasswordGenerator"),
    "unit-convert": () => opened.push("openUnitConverter"),
    "text-utilities": () => opened.push("openTextUtilities"),
    "file-analysis": () => opened.push("openFileAnalysis"),
  };

  bindHomepageCommandSubmit(
    form as unknown as HTMLFormElement,
    input,
    memory,
    scope,
    {
      clarify: clarified,
      openTool: (toolId) => dispatchHomepageTool(toolId, openers),
    },
  );

  let recognition: ReturnType<typeof createVoiceInputController>["recognition"] | undefined;
  const voice = createVoiceHomepageController({
    input,
    form,
    createInput: (callbacks) => {
      const controller = createVoiceInputController({
        RecognitionCtor: MockSpeechRecognition,
        ...callbacks,
      });
      recognition = controller.recognition;
      return controller;
    },
    onStatus: vi.fn(),
    getLocale: () => "hi-IN",
  });

  voice.start();
  recognition?.onresult?.({
    resultIndex: 0,
    results: [{ 0: { transcript }, length: 1, isFinal: true }],
  });

  const transcriptAfterSpeech = input.value;
  const openedBeforeConfirm = [...opened];
  const confirmationResult = voice.confirmTranscript();

  return {
    transcriptAfterSpeech,
    openedBeforeConfirm,
    confirmationResult,
    opened,
    clarified,
    memory,
    scope,
  };
}

describe("VF-01.7 real SpeechRecognition-to-Unit-Converter browser boundary", () => {
  it.each([
    "यूनिट कन्वर्टर खोलो",
    "मुझे यूनिट कन्वर्टर चाहिए।",
    "माप बदलने वाला टूल खोलो",
    "किलोमीटर को मील में बदलो",
  ])("VF17-UC-BROWSER routes final Hindi transcript '%s' only after confirmation", (transcript) => {
    const result = runHindiVoiceToUnitConverter(transcript);

    expect(result.transcriptAfterSpeech).toBe(transcript.trim().replace(/\s+/g, " "));
    expect(result.openedBeforeConfirm).toEqual([]);
    expect(result.confirmationResult).toBe(true);
    expect(result.opened).toEqual(["openUnitConverter"]);
    expect(result.clarified).not.toHaveBeenCalled();
    expect(result.memory.get(result.scope)?.selectedTool).toBe("unit-convert");
  });

  it.each([
    "unit converter kholo",
    "unit converter khol do",
    "maap badlo",
  ])("VF17-UC-BROWSER routes final Hinglish transcript '%s' through the same submit boundary", (transcript) => {
    const result = runHindiVoiceToUnitConverter(transcript);

    expect(result.transcriptAfterSpeech).toBe(transcript);
    expect(result.openedBeforeConfirm).toEqual([]);
    expect(result.confirmationResult).toBe(true);
    expect(result.opened).toEqual(["openUnitConverter"]);
    expect(result.clarified).not.toHaveBeenCalled();
    expect(result.memory.get(result.scope)?.selectedTool).toBe("unit-convert");
  });
});

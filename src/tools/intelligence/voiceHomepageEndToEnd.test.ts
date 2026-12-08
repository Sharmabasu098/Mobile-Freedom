import { describe, expect, it, vi } from "vitest";
import { createShortTermMemory } from "./shortTermMemory";
import { createVoiceHomepageController } from "./voiceHomepageController";
import { bindHomepageCommandSubmit, dispatchHomepageTool, type HomepageToolOpeners } from "./homepageCommandBoundary";

function runVoiceCommand(transcript: string) {
  const input = { value: "" };
  const memory = createShortTermMemory(() => 100);
  const scope = "vf17-voice-e2e";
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

  let onTranscript: ((value: string) => void) | undefined;
  const voice = createVoiceHomepageController({
    input,
    form,
    createInput: (callbacks) => {
      onTranscript = callbacks.onTranscript;
      return { supported: true, start: () => true, stop: vi.fn(), cancel: vi.fn() };
    },
    onStatus: vi.fn(),
    getLocale: () => "hi-IN",
    onTranscriptState: vi.fn(),
  });
  onTranscript?.(transcript);
  const openedBeforeConfirm = [...opened];
  return { input, opened, openedBeforeConfirm, clarified, memory, scope, voice };
}

describe("VF-01.7 complete voice-to-tool homepage regression", () => {
  it("does not open any tool before the user confirms the recognized Hindi transcript", () => {
    const result = runVoiceCommand("इमेज कंप्रेसर खोलो");
    expect(result.openedBeforeConfirm).toEqual([]);
    expect(result.voice.confirmTranscript()).toBe(true);
    expect(result.opened).toEqual(["image-compress"]);
    expect(result.clarified).not.toHaveBeenCalled();
    expect(result.memory.get(result.scope)?.selectedTool).toBe("image-compress");
  });

  it("routes recognized Hinglish Image Resizer only after confirmation", () => {
    const result = runVoiceCommand("image resizer kholo");
    expect(result.openedBeforeConfirm).toEqual([]);
    expect(result.voice.confirmTranscript()).toBe(true);
    expect(result.opened).toEqual(["image-resize"]);
    expect(result.clarified).not.toHaveBeenCalled();
  });

  it("canceled voice transcript never opens a tool", () => {
    const result = runVoiceCommand("इमेज कंप्रेसर खोलो");
    result.voice.cancelTranscript();
    expect(result.voice.confirmTranscript()).toBe(false);
    expect(result.opened).toEqual([]);
    expect(result.clarified).not.toHaveBeenCalled();
  });

  it("routes a natural Hindi voice transcript with sentence punctuation only after confirmation", () => {
    const result = runVoiceCommand("मुझे इमेज कंप्रेसर खोलना है।");
    expect(result.openedBeforeConfirm).toEqual([]);
    expect(result.voice.confirmTranscript()).toBe(true);
    expect(result.opened).toEqual(["image-compress"]);
    expect(result.clarified).not.toHaveBeenCalled();
  });


  it("routes a natural Hindi Unit Converter transcript only after confirmation", () => {
    const result = runVoiceCommand("मुझे यूनिट कन्वर्टर चाहिए।");
    expect(result.openedBeforeConfirm).toEqual([]);
    expect(result.voice.confirmTranscript()).toBe(true);
    expect(result.opened).toEqual(["unit-convert"]);
    expect(result.clarified).not.toHaveBeenCalled();
  });


  it.each([
    "यूनिट कन्वर्टर खोलो",
    "यूनिट कनवर्टर खोलो",
    "माप बदलने वाला टूल खोलो",
    "यूनिट कन्वर्टर खोल दो",
    "यूनिट कनवर्टर खोलो",
    "unit converter kholo",
    "unit converter khol do",
    "maap badlo",
  ])("opens Unit Converter for Hindi voice phrase '%s' only after confirmation", (transcript) => {
    const result = runVoiceCommand(transcript);
    expect(result.openedBeforeConfirm).toEqual([]);
    expect(result.voice.confirmTranscript()).toBe(true);
    expect(result.opened).toEqual(["unit-convert"]);
    expect(result.clarified).not.toHaveBeenCalled();
  });


  it.each([
    ["पीडीएफ के पेज अलग करो", "pdf-split"],
    ["मजबूत पासवर्ड बनाओ", "password-generate"],
    ["किलोमीटर को मील में बदलो", "unit-convert"],
    ["पीडीएफ जोड़ दो", "pdf-merge"],
  ] as const)(
    "routes the exact Android-failed Hindi transcript '%s' through voice confirmation and homepage dispatch",
    (transcript, expectedTool) => {
      const result = runVoiceCommand(transcript);
      expect(result.input.value).toBe(transcript);
      expect(result.openedBeforeConfirm).toEqual([]);
      expect(result.voice.confirmTranscript()).toBe(true);
      expect(result.opened).toEqual([expectedTool]);
      expect(result.clarified).not.toHaveBeenCalled();
      expect(result.memory.get(result.scope)?.selectedTool).toBe(expectedTool);
    },
  );

});
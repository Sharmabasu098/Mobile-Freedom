import { describe, expect, it, vi } from "vitest";
import { resolveIntentRoute, handleHomepageCommandSubmission } from "./intentIntegration";
import { createShortTermMemory } from "./shortTermMemory";
import { createVoiceHomepageController } from "./voiceHomepageController";
import { bindHomepageCommandSubmit, dispatchHomepageTool, type HomepageToolOpeners } from "./homepageCommandBoundary";

const screenshotCommands: Array<[string, string]> = [
  ["इमेज कंप्रेशर खोलो", "image-compress"],
  ["इमेज कंप्रेसर खोलो", "image-compress"],
  ["इमेज कंप्रेशर खोल दो", "image-compress"],
  ["पीडीएफ स्प्लिटर खोलो", "pdf-split"],
  ["पीडीएफ स्प्लिटर खोल दो", "pdf-split"],
  ["पीडीएफ के पेज अलग करो", "pdf-split"],
  ["पासवर्ड जनरेटर खोलो", "password-generate"],
  ["पासवर्ड जेनरेटर खोलो", "password-generate"],
  ["मजबूत पासवर्ड बनाओ", "password-generate"],
  ["यूनिट कन्वर्टर खोलो", "unit-convert"],
  ["यूनिट कनवर्टर खोलो", "unit-convert"],
  ["किलोमीटर को मील में बदलो", "unit-convert"],
];

describe("VF-01.9 screenshot-derived Hindi voice transcript routing", () => {
  it.each(screenshotCommands)("resolves the recognized transcript %s to %s", (transcript, toolId) => {
    expect(resolveIntentRoute(transcript)).toEqual({ kind: "open-tool", toolId });
  });

  it.each(screenshotCommands)("dispatches %s through the actual homepage command boundary", (transcript, toolId) => {
    const memory = createShortTermMemory(() => 100);
    const opened: string[] = [];
    let clarified = 0;
    const route = handleHomepageCommandSubmission(transcript, memory, `vf19-${toolId}`, {
      clarify: () => { clarified += 1; },
      openTool: (id) => { opened.push(id); },
    });

    expect(route).toEqual({ kind: "open-tool", toolId });
    expect(opened).toEqual([toolId]);
    expect(clarified).toBe(0);
    expect(memory.get(`vf19-${toolId}`)?.selectedTool).toBe(toolId);
  });

  it("keeps unrelated Hindi conversation out of tool routing", () => {
    expect(resolveIntentRoute("आज मौसम बहुत अच्छा है")).toEqual({ kind: "clarify" });
  });

  it("keeps a request mentioning two tools ambiguous", () => {
    expect(resolveIntentRoute("इमेज कंप्रेशर और पीडीएफ स्प्लिटर खोलो")).toEqual({ kind: "clarify" });
  });

  it("routes a screenshot-derived Hindi transcript only after voice confirmation", () => {
    const input = { value: "" };
    const memory = createShortTermMemory(() => 100);
    const scope = "vf19-voice-confirm";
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

    onTranscript?.("पीडीएफ स्प्लिटर खोलो");
    expect(input.value).toBe("पीडीएफ स्प्लिटर खोलो");
    expect(opened).toEqual([]);
    expect(voice.confirmTranscript()).toBe(true);
    expect(opened).toEqual(["pdf-split"]);
    expect(clarified).not.toHaveBeenCalled();
  });

  it("never opens a tool when the voice transcript is cancelled", () => {
    const input = { value: "" };
    const form = { requestSubmit: vi.fn() };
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
    onTranscript?.("पासवर्ड जनरेटर खोलो");
    voice.cancelTranscript();
    expect(voice.confirmTranscript()).toBe(false);
    expect(form.requestSubmit).not.toHaveBeenCalled();
  });
});

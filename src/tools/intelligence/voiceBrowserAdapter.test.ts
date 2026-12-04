import { describe, expect, it, vi } from "vitest";
import { createVoiceInputController, createVoiceOutputController } from "./voiceBrowserAdapter";

class MockRecognition {
  lang = "";
  continuous = false;
  interimResults = false;
  onresult?: (event: { results: ArrayLike<(ArrayLike<{ transcript: string }> & { isFinal?: boolean })>; resultIndex?: number }) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
}
class MockUtterance {
  text: string;
  lang = "";
  constructor(text: string) { this.text = text; }
}
describe("VF-01.7 real browser voice adapter — test-first acceptance", () => {
  it("VF17-01 configures recognition for one-shot Hindi speech and starts only on user action", () => {
    const onTranscript = vi.fn();
    const controller = createVoiceInputController({ RecognitionCtor: MockRecognition, onTranscript });
    expect(controller.supported).toBe(true);
    controller.start("hi-IN");
    expect(controller.recognition.lang).toBe("hi-IN");
    expect(controller.recognition.continuous).toBe(false);
    expect(controller.recognition.interimResults).toBe(true);
    expect(controller.recognition.start).toHaveBeenCalledTimes(1);
  });
  it("VF17-02 returns normalized final transcript including Hindi/Hinglish", () => {
    const onTranscript = vi.fn();
    const controller = createVoiceInputController({ RecognitionCtor: MockRecognition, onTranscript });
    controller.start("hi-IN");
    controller.recognition.onresult?.({ results: [{ 0: { transcript: "  फोटो   compress कर दो " }, length: 1, isFinal: true }] });
    expect(onTranscript).toHaveBeenCalledWith("फोटो compress कर दो");
  });
  it("VF17-03 ignores blank recognition results and never submits a command", () => {
    const onTranscript = vi.fn();
    const controller = createVoiceInputController({ RecognitionCtor: MockRecognition, onTranscript });
    controller.start("en-IN");
    controller.recognition.onresult?.({ results: [{ 0: { transcript: "   " }, length: 1, isFinal: true }] });
    expect(onTranscript).not.toHaveBeenCalled();
  });
  it("VF17-04 reports recognition errors without dispatching text", () => {
    const onTranscript = vi.fn();
    const onError = vi.fn();
    const controller = createVoiceInputController({ RecognitionCtor: MockRecognition, onTranscript, onError });
    controller.start();
    controller.recognition.onerror?.({ error: "not-allowed" });
    expect(onError).toHaveBeenCalledWith("not-allowed");
    expect(onTranscript).not.toHaveBeenCalled();
  });
  it("VF17-05 stop and cancel safely control active recognition", () => {
    const controller = createVoiceInputController({ RecognitionCtor: MockRecognition, onTranscript: vi.fn() });
    controller.start();
    controller.stop();
    controller.start();
    controller.cancel();
    expect(controller.recognition.stop).toHaveBeenCalledTimes(1);
    expect(controller.recognition.abort).toHaveBeenCalledTimes(1);
  });
  it("VF17-06 safely reports unsupported browsers without throwing", () => {
    const controller = createVoiceInputController({ RecognitionCtor: undefined, onTranscript: vi.fn() });
    expect(controller.supported).toBe(false);
    expect(() => controller.start()).not.toThrow();
  });
  it("VF17-07 speaks non-empty normalized response with requested locale", () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    const controller = createVoiceOutputController({ synthesis: { speak, cancel }, UtteranceCtor: MockUtterance });
    expect(controller.supported).toBe(true);
    controller.speak("  आपका   काम हो गया  ", "hi-IN");
    expect(speak).toHaveBeenCalledTimes(1);
    const utterance = speak.mock.calls[0][0] as MockUtterance;
    expect(utterance.text).toBe("आपका काम हो गया");
    expect(utterance.lang).toBe("hi-IN");
  });
  it("VF17-08 never sends empty text to speech and exposes stop", () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    const controller = createVoiceOutputController({ synthesis: { speak, cancel }, UtteranceCtor: MockUtterance });
    controller.speak("   ");
    expect(speak).not.toHaveBeenCalled();
    controller.stop();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
  it("VF17-09 safely reports unavailable speech synthesis", () => {
    const controller = createVoiceOutputController({ synthesis: undefined, UtteranceCtor: MockUtterance });
    expect(controller.supported).toBe(false);
    expect(() => controller.speak("Hello")).not.toThrow();
  });

  it("VF17-10 ignores interim recognition hypotheses until a final result arrives", () => {
    const onTranscript = vi.fn();
    const controller = createVoiceInputController({ RecognitionCtor: MockRecognition, onTranscript });
    controller.start("hi-IN");
    controller.recognition.onresult?.({ results: [{ 0: { transcript: "इमेज रीसाइजर" }, length: 1, isFinal: false }] });
    expect(onTranscript).not.toHaveBeenCalled();
    controller.recognition.onresult?.({ results: [{ 0: { transcript: "इमेज रीसाइजर खोलो" }, length: 1, isFinal: true }] });
    expect(onTranscript).toHaveBeenCalledWith("इमेज रीसाइजर खोलो");
  });

  it("VF17-11 does not start the same recognition session twice", () => {
    const controller = createVoiceInputController({ RecognitionCtor: MockRecognition, onTranscript: vi.fn() });
    expect(controller.start("hi-IN")).toBe(true);
    expect(controller.start("hi-IN")).toBe(false);
    expect(controller.recognition.start).toHaveBeenCalledTimes(1);
  });

  it("VF17-12 clears listening state after recognition ends and permits a new session", () => {
    const controller = createVoiceInputController({ RecognitionCtor: MockRecognition, onTranscript: vi.fn() });
    expect(controller.start("hi-IN")).toBe(true);
    controller.recognition.onend?.();
    expect(controller.start("en-IN")).toBe(true);
    expect(controller.recognition.start).toHaveBeenCalledTimes(2);
  });

});
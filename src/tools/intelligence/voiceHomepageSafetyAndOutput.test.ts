import { describe, expect, it, vi } from "vitest";
import { createVoiceHomepageController } from "./voiceHomepageController";

function setup() {
  const input = { value: "" };
  const form = { requestSubmit: vi.fn() };
  const start = vi.fn(() => true);
  const stop = vi.fn();
  const cancel = vi.fn();
  const speak = vi.fn(() => true);
  const stopSpeaking = vi.fn();
  let transcriptCallback: ((text: string) => void) | undefined;
  const createInput = vi.fn((callbacks: { onTranscript: (text: string) => void; onError: (error: string) => void; onEnd: () => void }) => {
    transcriptCallback = callbacks.onTranscript;
    return { supported: true, start, stop, cancel };
  });
  const createOutput = vi.fn(() => ({
    supported: true,
    speak,
    stop: stopSpeaking,
  }));
  const controller = createVoiceHomepageController({
    input,
    form,
    createInput,
    createOutput,
    onStatus: vi.fn(),
    getLocale: () => "hi-IN",
  } as Parameters<typeof createVoiceHomepageController>[0] & { createOutput: typeof createOutput });
  return {
    input, form, controller, speak, stopSpeaking,
    transcript: (text: string) => transcriptCallback?.(text),
  };
}

describe("VF-01.7 safety and homepage voice output — TEST FIRST", () => {
  it("VF17-S01 shows the transcript in the command field without executing it", () => {
    const x = setup();
    x.transcript("  फोटो compress कर दो  ");
    expect(x.input.value).toBe("फोटो compress कर दो");
    expect(x.form.requestSubmit).not.toHaveBeenCalled();
  });

  it("VF17-S02 executes a transcript only after explicit user confirmation", () => {
    const x = setup();
    x.transcript("compress photo");
    const confirmTranscript = Reflect.get(x.controller, "confirmTranscript");
    expect(typeof confirmTranscript).toBe("function");
    if (typeof confirmTranscript === "function") confirmTranscript();
    expect(x.form.requestSubmit).toHaveBeenCalledTimes(1);
  });

  it("VF17-S03 canceling a transcript never submits the command", () => {
    const x = setup();
    x.transcript("resize photo");
    const cancelTranscript = Reflect.get(x.controller, "cancelTranscript");
    expect(typeof cancelTranscript).toBe("function");
    if (typeof cancelTranscript === "function") cancelTranscript();
    expect(x.form.requestSubmit).not.toHaveBeenCalled();
  });

  it("VF17-S04 exposes homepage Hindi voice response playback", () => {
    const x = setup();
    const speakResponse = Reflect.get(x.controller, "speakResponse");
    expect(typeof speakResponse).toBe("function");
    if (typeof speakResponse === "function") {
      expect(speakResponse("आपकी इमेज तैयार है।")).toBe(true);
    }
    expect(x.speak).toHaveBeenCalledWith("आपकी इमेज तैयार है।", "hi-IN");
  });

  it("VF17-S05 exposes a playback stop control", () => {
    const x = setup();
    const stopSpeaking = Reflect.get(x.controller, "stopSpeaking");
    expect(typeof stopSpeaking).toBe("function");
    if (typeof stopSpeaking === "function") stopSpeaking();
    expect(x.stopSpeaking).toHaveBeenCalledTimes(1);
  });


  it("VF17-S07 cancel clears the pending transcript from the command field", () => {
    const x = setup();
    x.transcript("resize photo");
    x.controller.cancelTranscript();
    expect(x.input.value).toBe("");
  });

  it("VF17-S08 a canceled transcript cannot be confirmed afterward", () => {
    const x = setup();
    x.transcript("resize photo");
    x.controller.cancelTranscript();
    expect(x.controller.confirmTranscript()).toBe(false);
    expect(x.form.requestSubmit).not.toHaveBeenCalled();
  });

  it("VF17-S09 confirmation fails closed if the command field changed after transcript review", () => {
    const x = setup();
    x.transcript("resize photo");
    x.input.value = "delete all files";
    expect(x.controller.confirmTranscript()).toBe(false);
    expect(x.form.requestSubmit).not.toHaveBeenCalled();
  });

  it("VF17-S10 one explicit confirmation can submit a transcript only once", () => {
    const x = setup();
    x.transcript("resize photo");
    expect(x.controller.confirmTranscript()).toBe(true);
    expect(x.controller.confirmTranscript()).toBe(false);
    expect(x.form.requestSubmit).toHaveBeenCalledTimes(1);
  });

  it("VF17-S11 empty command input cannot be submitted even when stale confirmation state exists", () => {
    const x = setup();
    x.transcript("resize photo");
    x.input.value = "   ";
    expect(x.controller.confirmTranscript()).toBe(false);
    expect(x.form.requestSubmit).not.toHaveBeenCalled();
  });

  it("VF17-S12 speech output exceptions fail closed without escaping the controller", () => {
    const x = setup();
    x.speak.mockImplementation(() => { throw new Error("speech output unavailable"); });
    expect(() => x.controller.speakResponse("नमस्ते")).not.toThrow();
    expect(x.speak).toHaveBeenCalledTimes(1);
  });

  it("VF17-S06 never starts speech for an empty or whitespace-only response", () => {
    const x = setup();
    const speakResponse = Reflect.get(x.controller, "speakResponse");
    expect(typeof speakResponse).toBe("function");
    if (typeof speakResponse === "function") {
      expect(speakResponse("   \n  ")).toBe(false);
    }
    expect(x.speak).not.toHaveBeenCalled();
  });

  it("VF17-S13 a newer transcript replaces the pending transcript that can be confirmed", () => {
    const x = setup();
    x.transcript("पहला command");
    x.transcript("दूसरा command");
    expect(x.input.value).toBe("दूसरा command");
    expect(x.controller.confirmTranscript()).toBe(true);
    expect(x.form.requestSubmit).toHaveBeenCalledTimes(1);
  });

  it("VF17-S14 consumes confirmation safely when form submission throws", () => {
    const x = setup();
    x.transcript("इमेज रीसाइजर खोलो");
    x.form.requestSubmit.mockImplementation(() => { throw new Error("form unavailable"); });
    expect(x.controller.confirmTranscript()).toBe(false);
    expect(x.controller.confirmTranscript()).toBe(false);
    expect(x.form.requestSubmit).toHaveBeenCalledTimes(1);
  });

});
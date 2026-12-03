import { describe, expect, it, vi } from "vitest";
import { createVoiceHomepageController } from "./voiceHomepageController";

function setup(supported = true) {
  const input = { value: "" };
  const form = { requestSubmit: vi.fn() };
  const start = vi.fn(() => true);
  const stop = vi.fn();
  const cancel = vi.fn();
  let transcriptCallback: ((text: string) => void) | undefined;
  let errorCallback: ((error: string) => void) | undefined;
  let endCallback: (() => void) | undefined;
  const createInput = vi.fn((callbacks: { onTranscript: (text: string) => void; onError: (error: string) => void; onEnd: () => void }) => {
    transcriptCallback = callbacks.onTranscript;
    errorCallback = callbacks.onError;
    endCallback = callbacks.onEnd;
    return { supported, start, stop, cancel };
  });
  const onStatus = vi.fn();
  const controller = createVoiceHomepageController({ input, form, createInput, onStatus, getLocale: () => "hi-IN" });
  return { input, form, controller, start, stop, cancel, createInput, onStatus, transcript: (text: string) => transcriptCallback?.(text), error: (e: string) => errorCallback?.(e), end: () => endCallback?.() };
}

describe("VF-01.7 homepage microphone integration", () => {
  it("VF17-H01 starts recognition only from explicit mic action and passes current locale", () => {
    const x = setup();
    expect(x.controller.start()).toBe(true);
    expect(x.start).toHaveBeenCalledWith("hi-IN");
  });
  it("VF17-H02 recognized transcript previews in command input without automatic submission", () => {
    const x = setup();
    x.transcript(" फोटो compress कर दो ");
    expect(x.input.value).toBe("फोटो compress कर दो");
    expect(x.form.requestSubmit).not.toHaveBeenCalled();
    expect(x.controller.confirmTranscript()).toBe(true);
    expect(x.form.requestSubmit).toHaveBeenCalledTimes(1);
  });
  it("VF17-H03 blank transcript never submits", () => {
    const x = setup();
    x.transcript("   ");
    expect(x.form.requestSubmit).not.toHaveBeenCalled();
  });
  it("VF17-H04 recognition errors are surfaced as safe UI status", () => {
    const x = setup();
    x.error("not-allowed");
    expect(x.onStatus).toHaveBeenCalledWith("voice-error");
  });
  it("VF17-H05 unsupported recognition reports unavailable and does not start", () => {
    const x = setup(false);
    expect(x.controller.supported).toBe(false);
    expect(x.controller.start()).toBe(false);
    expect(x.start).not.toHaveBeenCalled();
  });
  it("VF17-H06 recognition end is reflected in status callback", () => {
    const x = setup();
    x.end();
    expect(x.onStatus).toHaveBeenCalledWith("voice-ended");
  });
});

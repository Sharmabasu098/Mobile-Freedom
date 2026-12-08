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
  const onTranscriptState = vi.fn();
  const controller = createVoiceHomepageController({ input, form, createInput, onStatus, onTranscriptState, getLocale: () => "hi-IN" });
  return { input, form, controller, start, stop, cancel, createInput, onStatus, onTranscriptState, transcript: (text: string) => transcriptCallback?.(text), error: (e: string) => errorCallback?.(e), end: () => endCallback?.() };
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

  it("VF17-H07 keeps transcript review guidance visible after recognition ends", () => {
    const x = setup();
    x.transcript("इमेज रीसाइजर खोलो");
    x.end();
    expect(x.onStatus).not.toHaveBeenCalledWith("voice-ended");
    expect(x.controller.hasPendingTranscript).toBe(true);
  });

  it("VF17-H08 announces pending and cleared transcript state", () => {
    const x = setup();
    x.transcript("image resizer kholo");
    expect(x.onTranscriptState).toHaveBeenLastCalledWith(true);
    x.controller.cancelTranscript();
    expect(x.onTranscriptState).toHaveBeenLastCalledWith(false);
  });

  it("VF17-H09 converts thrown microphone start failures into a safe false result", () => {
    const x = setup();
    x.start.mockImplementation(() => { throw new Error("recognition start failed"); });
    expect(x.controller.start()).toBe(false);
    expect(x.onStatus).toHaveBeenCalledWith("voice-error");
  });

});
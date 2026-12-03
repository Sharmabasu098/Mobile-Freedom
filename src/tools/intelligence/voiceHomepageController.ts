import { createVoiceOutputController } from "./voiceBrowserAdapter";

type VoiceInputController = {
  supported: boolean;
  start: (locale?: string) => boolean;
  stop: () => void;
  cancel: () => void;
};
type VoiceOutputController = {
  supported: boolean;
  speak: (text: string, locale?: string) => boolean;
  stop: () => void;
};
type VoiceBridgeOptions = {
  input: { value: string };
  form: { requestSubmit: () => void };
  createInput: (callbacks: {
    onTranscript: (text: string) => void;
    onError: (error: string) => void;
    onEnd: () => void;
  }) => VoiceInputController;
  createOutput?: () => VoiceOutputController;
  onStatus: (status: "voice-error" | "voice-ended" | "voice-unavailable" | "voice-started") => void;
  getLocale: () => string;
  onTranscriptState?: (pending: boolean) => void;
};

/** Bridges voice input/output to the homepage while requiring explicit transcript confirmation. */
export function createVoiceHomepageController(options: VoiceBridgeOptions) {
  let pendingTranscript = false;
  let reviewedTranscript = "";
  const voice = options.createInput({
    onTranscript: (rawText) => {
      const text = rawText.trim();
      if (!text) return;
      options.input.value = text;
      pendingTranscript = true;
      reviewedTranscript = text;
      options.onTranscriptState?.(true);
    },
    onError: () => options.onStatus("voice-error"),
    onEnd: () => options.onStatus("voice-ended"),
  });
  const output = (options.createOutput ?? (() => createVoiceOutputController()))();

  return {
    supported: voice.supported,
    outputSupported: output.supported,
    start() {
      if (!voice.supported) {
        options.onStatus("voice-unavailable");
        return false;
      }
      const started = voice.start(options.getLocale());
      if (started) options.onStatus("voice-started");
      return started;
    },
    stop: () => voice.stop(),
    cancel: () => voice.cancel(),
    confirmTranscript() {
      if (!pendingTranscript || !options.input.value.trim() || options.input.value.trim() !== reviewedTranscript) return false;
      pendingTranscript = false;
      reviewedTranscript = "";
      options.onTranscriptState?.(false);
      options.form.requestSubmit();
      return true;
    },
    cancelTranscript() {
      pendingTranscript = false;
      reviewedTranscript = "";
      options.input.value = "";
      options.onTranscriptState?.(false);
      return true;
    },
    speakResponse(text: string) {
      const normalized = text.trim();
      if (!normalized) return false;
      try {
        return output.speak(normalized, options.getLocale());
      } catch {
        return false;
      }
    },
    stopSpeaking() {
      output.stop();
    },
  };
}

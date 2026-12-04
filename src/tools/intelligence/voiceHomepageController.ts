import { normalizeVoiceTranscript, isVoiceTranscriptUsable } from "./voiceEngine";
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

/**
 * Homepage bridge for voice controls.
 * Recognition only previews text; the homepage form is submitted only after
 * an explicit confirmation of the exact transcript the user reviewed.
 */
export function createVoiceHomepageController(options: VoiceBridgeOptions) {
  let pendingTranscript = false;
  let reviewedTranscript = "";

  const clearPendingTranscript = (clearInput: boolean) => {
    pendingTranscript = false;
    reviewedTranscript = "";
    if (clearInput) options.input.value = "";
    options.onTranscriptState?.(false);
  };

  const voice = options.createInput({
    onTranscript: (rawText) => {
      const transcript = normalizeVoiceTranscript(rawText);
      if (!isVoiceTranscriptUsable(transcript)) return;
      options.input.value = transcript;
      reviewedTranscript = transcript;
      pendingTranscript = true;
      options.onTranscriptState?.(true);
    },
    onError: () => options.onStatus("voice-error"),
    onEnd: () => { if (!pendingTranscript) options.onStatus("voice-ended"); },
  });
  const output = (options.createOutput ?? (() => createVoiceOutputController()))();

  return {
    supported: voice.supported,
    outputSupported: output.supported,
    get hasPendingTranscript() {
      return pendingTranscript;
    },
    start() {
      if (!voice.supported) {
        options.onStatus("voice-unavailable");
        return false;
      }
      try {
        const started = voice.start(options.getLocale());
        if (started) options.onStatus("voice-started");
        return started;
      } catch {
        options.onStatus("voice-error");
        return false;
      }
    },
    stop() {
      try { voice.stop(); } catch { /* browser may already have ended recognition */ }
    },
    cancel() {
      try { voice.cancel(); } catch { /* browser may already be inactive */ }
    },
    confirmTranscript() {
      const current = normalizeVoiceTranscript(options.input.value);
      if (!pendingTranscript || !isVoiceTranscriptUsable(current) || current !== reviewedTranscript) return false;

      // Consume confirmation before submission so re-entrant/double taps cannot submit twice.
      clearPendingTranscript(false);
      try {
        options.form.requestSubmit();
        return true;
      } catch {
        return false;
      }
    },
    cancelTranscript() {
      clearPendingTranscript(true);
      return true;
    },
    speakResponse(text: string) {
      const normalized = normalizeVoiceTranscript(text);
      if (!isVoiceTranscriptUsable(normalized)) return false;
      try {
        return output.speak(normalized, options.getLocale());
      } catch {
        return false;
      }
    },
    stopSpeaking() {
      try { output.stop(); } catch { /* synthesis may already be idle */ }
    },
  };
}

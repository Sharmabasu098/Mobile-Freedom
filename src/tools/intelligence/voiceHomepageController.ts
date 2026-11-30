type VoiceInputController = {
  supported: boolean;
  start: (locale?: string) => boolean;
  stop: () => void;
  cancel: () => void;
};
type VoiceBridgeOptions = {
  input: { value: string };
  form: { requestSubmit: () => void };
  createInput: (callbacks: {
    onTranscript: (text: string) => void;
    onError: (error: string) => void;
    onEnd: () => void;
  }) => VoiceInputController;
  onStatus: (status: "voice-error" | "voice-ended" | "voice-unavailable" | "voice-started") => void;
  getLocale: () => string;
};

/** Bridges browser recognition into the existing homepage command submission boundary. */
export function createVoiceHomepageController(options: VoiceBridgeOptions) {
  const voice = options.createInput({
    onTranscript: (rawText) => {
      const text = rawText.trim();
      if (!text) return;
      options.input.value = text;
      options.form.requestSubmit();
    },
    onError: () => options.onStatus("voice-error"),
    onEnd: () => options.onStatus("voice-ended"),
  });
  return {
    supported: voice.supported,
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
  };
}

import { normalizeVoiceTranscript, isVoiceTranscriptUsable } from "./voiceEngine";

type VoiceInputController = {
  supported: boolean;
  start: (locale?: string) => boolean;
  stop: () => void;
  cancel: () => void;
};

type HomepageInput = { value: string };
type HomepageForm = { requestSubmit: () => void };

type CreateInput = (callbacks: {
  onTranscript: (text: string) => void;
  onError: (error: string) => void;
  onEnd: () => void;
}) => VoiceInputController;

export function createVoiceHomepageController(options: {
  input: HomepageInput;
  form: HomepageForm;
  createInput: CreateInput;
  onStatus: (status: string) => void;
  getLocale: () => string;
}) {
  const voiceInput = options.createInput({
    onTranscript: (rawText) => {
      const transcript = normalizeVoiceTranscript(rawText);
      if (!isVoiceTranscriptUsable(transcript)) return;
      options.input.value = transcript;
      options.form.requestSubmit();
    },
    onError: () => options.onStatus("voice-error"),
    onEnd: () => options.onStatus("voice-ended"),
  });

  return {
    supported: voiceInput.supported,
    start() {
      if (!voiceInput.supported) {
        options.onStatus("voice-unavailable");
        return false;
      }
      return voiceInput.start(options.getLocale());
    },
    stop() {
      voiceInput.stop();
    },
    cancel() {
      voiceInput.cancel();
    },
  };
}

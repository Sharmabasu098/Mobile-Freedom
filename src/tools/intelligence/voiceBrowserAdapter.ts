import {
  isSpeechTextUsable,
  normalizeSpeechText,
  normalizeVoiceTranscript,
  isVoiceTranscriptUsable,
} from "./voiceEngine";

type RecognitionLike = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult?: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
  start: () => void; stop: () => void; abort: () => void;
};
type RecognitionCtor = new () => RecognitionLike;

function getBrowserRecognitionCtor(): RecognitionCtor | undefined {
  const browser = globalThis as typeof globalThis & {
    SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function createVoiceInputController(options: {
  RecognitionCtor?: RecognitionCtor;
  onTranscript: (text: string) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}) {
  const Ctor = Object.prototype.hasOwnProperty.call(options, "RecognitionCtor")
    ? options.RecognitionCtor
    : getBrowserRecognitionCtor();
  const recognition = Ctor ? new Ctor() : undefined;
  if (recognition) {
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const raw = event.results?.[0]?.[0]?.transcript ?? "";
      const transcript = normalizeVoiceTranscript(raw);
      if (isVoiceTranscriptUsable(transcript)) options.onTranscript(transcript);
    };
    recognition.onerror = (event) => options.onError?.(event.error ?? "unknown");
    recognition.onend = () => options.onEnd?.();
  }
  return {
    supported: Boolean(recognition),
    recognition: recognition as RecognitionLike,
    start(locale = "hi-IN") {
      if (!recognition) return false;
      recognition.lang = locale;
      try { recognition.start(); return true; }
      catch { options.onError?.("start-failed"); return false; }
    },
    stop() {
      if (!recognition) return;
      try { recognition.stop(); } catch { /* already stopped */ }
    },
    cancel() {
      if (!recognition) return;
      try { recognition.abort(); } catch { /* already inactive */ }
    },
  };
}

type SpeechSynthesisLike = { speak: (utterance: unknown) => void; cancel: () => void;
};
type UtteranceLike = { text: string; lang: string };
type UtteranceCtor = new (text: string) => UtteranceLike;

function getBrowserSynthesis(): SpeechSynthesisLike | undefined {
  return (globalThis as typeof globalThis & { speechSynthesis?: SpeechSynthesisLike }).speechSynthesis;
}
function getBrowserUtteranceCtor(): UtteranceCtor | undefined {
  return (globalThis as typeof globalThis & { SpeechSynthesisUtterance?: UtteranceCtor }).SpeechSynthesisUtterance;
}

export function createVoiceOutputController(options: {
  synthesis?: SpeechSynthesisLike;
  UtteranceCtor?: UtteranceCtor;
} = {}) {
  const synthesis = Object.prototype.hasOwnProperty.call(options, "synthesis")
    ? options.synthesis
    : getBrowserSynthesis();
  const UtteranceCtor = Object.prototype.hasOwnProperty.call(options, "UtteranceCtor")
    ? options.UtteranceCtor
    : getBrowserUtteranceCtor();
  const supported = Boolean(synthesis && UtteranceCtor);
  return {
    supported,
    speak(text: string, locale = "hi-IN") {
      if (!supported || !synthesis || !UtteranceCtor || !isSpeechTextUsable(text)) return false;
      const utterance = new UtteranceCtor(normalizeSpeechText(text));
      utterance.lang = locale;
      try { synthesis.speak(utterance); return true; } catch { return false; }
    },
    stop() {
      if (!synthesis) return;
      try { synthesis.cancel(); } catch { /* browser cancellation errors */ }
    },
  };
}

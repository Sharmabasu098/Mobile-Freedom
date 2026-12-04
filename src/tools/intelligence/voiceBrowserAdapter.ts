import {
  isSpeechTextUsable,
  normalizeSpeechText,
  normalizeVoiceTranscript,
  isVoiceTranscriptUsable,
} from "./voiceEngine";

type RecognitionResultLike = ArrayLike<{ transcript: string }> & { isFinal?: boolean };
type RecognitionEventLike = {
  results: ArrayLike<RecognitionResultLike>;
  resultIndex?: number;
};
type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult?: (event: RecognitionEventLike) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => RecognitionLike;

function getBrowserRecognitionCtor(): RecognitionCtor | undefined {
  const browser = globalThis as typeof globalThis & {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

/** Browser SpeechRecognition adapter. It reports text only; it never submits or routes commands. */
export function createVoiceInputController(options: {
  RecognitionCtor?: RecognitionCtor;
  onTranscript: (text: string) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}) {
  const Ctor = Object.prototype.hasOwnProperty.call(options, "RecognitionCtor")
    ? options.RecognitionCtor
    : getBrowserRecognitionCtor();
  let recognition: RecognitionLike | undefined;
  let listening = false;

  try {
    recognition = Ctor ? new Ctor() : undefined;
  } catch {
    recognition = undefined;
    options.onError?.("recognition-unavailable");
  }

  if (recognition) {
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const startIndex = Math.max(0, event.resultIndex ?? 0);
      const finalText: string[] = [];
      for (let index = startIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (!result || result.isFinal === false) continue;
        const transcript = result[0]?.transcript ?? "";
        if (isVoiceTranscriptUsable(transcript)) finalText.push(transcript);
      }
      const normalized = normalizeVoiceTranscript(finalText.join(" "));
      if (isVoiceTranscriptUsable(normalized)) options.onTranscript(normalized);
    };
    recognition.onerror = (event) => {
      listening = false;
      options.onError?.(event.error || "unknown");
    };
    recognition.onend = () => {
      listening = false;
      options.onEnd?.();
    };
  }

  return {
    supported: Boolean(recognition),
    // Retained for deterministic adapter tests and diagnostics.
    recognition: recognition as RecognitionLike,
    get listening() {
      return listening;
    },
    start(locale = "hi-IN") {
      if (!recognition || listening) return false;
      recognition.lang = locale;
      try {
        recognition.start();
        listening = true;
        return true;
      } catch {
        listening = false;
        options.onError?.("start-failed");
        return false;
      }
    },
    stop() {
      if (!recognition || !listening) return;
      listening = false;
      try { recognition.stop(); } catch { /* already stopped by the browser */ }
    },
    cancel() {
      if (!recognition || !listening) return;
      listening = false;
      try { recognition.abort(); } catch { /* already inactive */ }
    },
  };
}

type SpeechSynthesisLike = {
  speak: (utterance: unknown) => void;
  cancel: () => void;
};
type UtteranceLike = { text: string; lang: string };
type UtteranceCtor = new (text: string) => UtteranceLike;

function getBrowserSynthesis(): SpeechSynthesisLike | undefined {
  return (globalThis as typeof globalThis & { speechSynthesis?: SpeechSynthesisLike }).speechSynthesis;
}
function getBrowserUtteranceCtor(): UtteranceCtor | undefined {
  return (globalThis as typeof globalThis & { SpeechSynthesisUtterance?: UtteranceCtor }).SpeechSynthesisUtterance;
}

/** Browser speech synthesis adapter. Empty text and unsupported environments fail closed. */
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
      try {
        const utterance = new UtteranceCtor(normalizeSpeechText(text));
        utterance.lang = locale;
        synthesis.speak(utterance);
        return true;
      } catch {
        return false;
      }
    },
    stop() {
      if (!synthesis) return;
      try { synthesis.cancel(); } catch { /* browser cancellation errors */ }
    },
  };
}

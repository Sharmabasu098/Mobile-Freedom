/**
 * VF-01.7 RED scaffold.
 * Browser voice adapters are intentionally not implemented yet.
 */
export function createVoiceInputController(_options: any): any {
  return {
    supported: false,
    recognition: {},
    start: () => undefined,
    stop: () => undefined,
    cancel: () => undefined,
  };
}
export function createVoiceOutputController(_options: any): any {
  return {
    supported: false,
    speak: () => undefined,
    stop: () => undefined,
  };
}

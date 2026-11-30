/**
 * VF-01.7 homepage voice bridge — RED scaffold.
 * Tests define the expected behavior before implementation.
 */
export function createVoiceHomepageController(_options: any): any {
  return { supported: false, start: () => false, stop: () => undefined, cancel: () => undefined };
}

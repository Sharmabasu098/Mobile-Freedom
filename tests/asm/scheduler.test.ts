import { describe, it } from "vitest";

describe("ASM-13–ASM-20: daily monitoring scheduler", () => {
  it.todo("ASM-13: schedules unique periodic daily monitoring work");
  it.todo("ASM-14: repeated setup does not create duplicate scheduled work");
  it.todo("ASM-15: scheduler respects consent and does not run before opt-in");
  it.todo("ASM-16: pause prevents future scheduled collection");
  it.todo("ASM-17: resume restores one daily schedule after user action");
  it.todo("ASM-18: Android Doze and battery restrictions may delay work without false timing claims");
  it.todo("ASM-19: force-stop state is detected and is not reported as active monitoring");
  it.todo("ASM-20: after force-stop, monitoring resumes only after the user explicitly resumes it");
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const homepageSource = readFileSync(new URL("../../main.ts", import.meta.url), "utf8");

describe("VF-01.7 homepage microphone UI visibility — test first", () => {
  it("VF17-UI01 exposes an accessible microphone action in homepage markup", () => {
    expect(homepageSource).toMatch(/id=["']voice-button["']/);
    expect(homepageSource).toMatch(/aria-label=["'][^"']*(microphone|voice|mic)[^"']*["']/i);
  });

  it("VF17-UI02 connects the homepage microphone action to the voice controller", () => {
    expect(homepageSource).toMatch(/voiceHomepageController/);
    expect(homepageSource).toMatch(/createVoiceHomepageController/);
  });

  it("VF17-UI03 provides a visible status region for voice feedback", () => {
    expect(homepageSource).toMatch(/id=["']voice-status["']/);
    expect(homepageSource).toMatch(/aria-live=["']polite["']/);
  });
});

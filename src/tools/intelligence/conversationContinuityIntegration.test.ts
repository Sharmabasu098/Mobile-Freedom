import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolveIntentRoute, handleHomepageCommandSubmission, resolveHomepageCommand, type HomepageCommandMemory } from "./intentIntegration";
import { createShortTermMemory } from "./shortTermMemory";
import { createConversationMemoryIntegration } from "./conversationMemoryIntegration";
import type { PersistentMemoryRecord } from "./persistentMemoryStorage";
import { normalizeVoiceTranscript } from "./voiceEngine";

describe("VF-02.8 Conversation Continuity Integration — test-first suite", () => {
  it("VF28-01 explicit command overrides stale selected-tool context", () => {
    expect(resolveIntentRoute("merge pdf", { selectedTool: "image-resize", activeTask: "resize photo", isFollowUp: true }))
      .toEqual({ kind: "open-tool", toolId: "pdf-merge" });
  });

  it("VF28-02 valid resize follow-up remains on Image Resizer using selected-tool context alone", () => {
    // AC02: selected-tool context alone should support a valid follow-up.
    expect(resolveIntentRoute("aur chhota karo", { selectedTool: "image-resize" }))
      .toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("VF28-03 valid compression follow-up remains on Image Compressor", () => {
    expect(resolveIntentRoute("aur compress", { selectedTool: "image-compress", activeTask: "compress image", isFollowUp: true }))
      .toEqual({ kind: "open-tool", toolId: "image-compress" });
  });

  it("VF28-04 contextless follow-up clarifies without dispatch or STM mutation", () => {
    const stm = createShortTermMemory(() => 1);
    stm.update("scope-a", { activeTask: "compress image", selectedTool: "image-compress", currentComponent: "image-compress" });
    const before = stm.get("scope-a");
    const memory: HomepageCommandMemory = { get: (id) => stm.get(id), update: (id, patch) => stm.update(id, patch) };
    const openTool = vi.fn();
    const clarify = vi.fn();
    const route = handleHomepageCommandSubmission("aur chhota karo", memory, "scope-b", { openTool, clarify });
    expect(route).toEqual({ kind: "clarify" });
    expect(openTool).not.toHaveBeenCalled();
    expect(clarify).toHaveBeenCalledTimes(1);
    expect(stm.get("scope-a")).toEqual(before);
    expect(stm.get("scope-b")).toBeNull();
  });

  it("VF28-05 foreign scope context is not used by homepage continuity resolution", () => {
    const stm = createShortTermMemory(() => 1);
    stm.update("scope-b", { activeTask: "resize photo", selectedTool: "image-resize", currentComponent: "image-resize" });
    const memory: HomepageCommandMemory = { get: (id) => stm.get(id), update: (id, patch) => stm.update(id, patch) };
    const route = resolveHomepageCommand("aur chhota karo", memory, "scope-a");
    expect(route).toEqual({ kind: "clarify" });
    expect(stm.get("scope-b")).toMatchObject({ selectedTool: "image-resize" });
    expect(stm.get("scope-a")).toBeNull();
  });

  it("VF28-06 ambiguous multi-tool request clarifies without changing active context", () => {
    const stm = createShortTermMemory(() => 1);
    stm.update("scope-a", { activeTask: "resize photo", selectedTool: "image-resize", currentComponent: "image-resize" });
    const before = stm.get("scope-a");
    const memory: HomepageCommandMemory = { get: (id) => stm.get(id), update: (id, patch) => stm.update(id, patch) };
    const openTool = vi.fn();
    const clarify = vi.fn();
    const route = handleHomepageCommandSubmission("compress image and merge PDF", memory, "scope-a", { openTool, clarify });
    expect(route).toEqual({ kind: "clarify" });
    expect(openTool).not.toHaveBeenCalled();
    expect(clarify).toHaveBeenCalledTimes(1);
    expect(stm.get("scope-a")).toEqual(before);
  });

  it("VF28-07 explicit command dispatches openTool once and clarify zero times", () => {
    const stm = createShortTermMemory(() => 1);
    const memory: HomepageCommandMemory = { get: (id) => stm.get(id), update: (id, patch) => stm.update(id, patch) };
    const openTool = vi.fn();
    const clarify = vi.fn();
    const route = handleHomepageCommandSubmission("merge pdf", memory, "scope-a", { openTool, clarify });
    expect(route).toEqual({ kind: "open-tool", toolId: "pdf-merge" });
    expect(openTool).toHaveBeenCalledTimes(1);
    expect(openTool).toHaveBeenCalledWith("pdf-merge");
    expect(clarify).toHaveBeenCalledTimes(0);
  });

  it("VF28-08 STM writes only to active scope and leaves unrelated scope unchanged", () => {
    const stm = createShortTermMemory(() => 1);
    stm.update("scope-b", { activeTask: "compress image", selectedTool: "image-compress", currentComponent: "image-compress" });
    const beforeB = stm.get("scope-b");
    stm.update("scope-a", { activeTask: "resize photo", selectedTool: "image-resize", currentComponent: "image-resize" });
    expect(stm.get("scope-a")).toMatchObject({ activeTask: "resize photo", selectedTool: "image-resize" });
    expect(stm.get("scope-b")).toEqual(beforeB);
  });

  it("VF28-09 persistent retrieval is not called without explicit consent", () => {
    const list = vi.fn(() => [] as PersistentMemoryRecord[]);
    const integration = createConversationMemoryIntegration({
      store: { list },
      hasConsent: () => false,
      isPaused: () => false,
      shortTermMemory: { get: () => null },
    });
    expect(integration.retrieve("resize preference", "scope-a")).toEqual([]);
    expect(list).not.toHaveBeenCalled();
  });

  it("VF28-10 pause-state and storage read failures fail closed", () => {
    const list = vi.fn(() => [] as PersistentMemoryRecord[]);
    const pauseFailure = createConversationMemoryIntegration({
      store: { list },
      hasConsent: () => true,
      isPaused: () => { throw new Error("pause-state unavailable"); },
      shortTermMemory: { get: () => null },
    });
    expect(pauseFailure.retrieve("resize preference", "scope-a")).toEqual([]);
    expect(list).not.toHaveBeenCalled();

    const storageFailure = createConversationMemoryIntegration({
      store: { list: () => { throw new Error("storage unavailable"); } },
      hasConsent: () => true,
      isPaused: () => false,
      shortTermMemory: { get: () => null },
    });
    expect(storageFailure.retrieve("resize preference", "scope-a")).toEqual([]);
  });

  it("VF28-11 normalized voice transcript routes like equivalent typed text", () => {
    const transcript = normalizeVoiceTranscript("  resize   photo  ");
    const typedText = "resize photo";
    expect(transcript).toBe(typedText);
    expect(resolveIntentRoute(transcript)).toEqual(resolveIntentRoute(typedText));
  });

  it("VF28-12 empty voice transcript clarifies and dispatches no tool", () => {
    const stm = createShortTermMemory(() => 1);
    const memory: HomepageCommandMemory = { get: (id) => stm.get(id), update: (id, patch) => stm.update(id, patch) };
    const openTool = vi.fn();
    const clarify = vi.fn();
    const route = handleHomepageCommandSubmission("   ", memory, "scope-a", { openTool, clarify });
    expect(route).toEqual({ kind: "clarify" });
    expect(openTool).toHaveBeenCalledTimes(0);
    expect(clarify).toHaveBeenCalledTimes(1);
  });

  it("VF28-13 resolver remains pure; dispatch occurs only at submission boundary", () => {
    const resolverRoute = resolveIntentRoute("resize photo");
    expect(resolverRoute).toEqual({ kind: "open-tool", toolId: "image-resize" });

    const stm = createShortTermMemory(() => 1);
    const memory: HomepageCommandMemory = { get: (id) => stm.get(id), update: (id, patch) => stm.update(id, patch) };
    const openTool = vi.fn();
    const clarify = vi.fn();
    const submittedRoute = handleHomepageCommandSubmission("resize photo", memory, "scope-a", { openTool, clarify });
    expect(submittedRoute).toEqual(resolverRoute);
    expect(openTool).toHaveBeenCalledTimes(1);
    expect(openTool).toHaveBeenCalledWith("image-resize");
    expect(clarify).not.toHaveBeenCalled();
  });

  it("VF28-14 routing boundary regression: explicit routes, ambiguity and contextless follow-up", () => {
    expect(resolveIntentRoute("resize photo")).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(resolveIntentRoute("compress image and merge PDF")).toEqual({ kind: "clarify" });
    expect(resolveIntentRoute("aur kar do")).toEqual({ kind: "clarify" });
  });
  it("VF28-15 successful command submission records resolved tool/task in STM", () => {
    const stm = createShortTermMemory(() => 1);
    const memory: HomepageCommandMemory = { get: (id) => stm.get(id), update: (id, patch) => stm.update(id, patch) };
    const openTool = vi.fn();
    const clarify = vi.fn();

    const route = handleHomepageCommandSubmission("resize photo", memory, "scope-a", { openTool, clarify });

    expect(route).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(openTool).toHaveBeenCalledTimes(1);
    expect(stm.get("scope-a")).toMatchObject({
      activeTask: "resize photo",
      selectedTool: "image-resize",
      currentComponent: "image-resize",
      toolPurpose: "resize photo",
      pendingAction: "Open selected tool",
    });
  });

  it("VF28-16 submission handler updates active scope and leaves unrelated scope unchanged", () => {
    const stm = createShortTermMemory(() => 1);
    stm.update("scope-b", { activeTask: "compress image", selectedTool: "image-compress", currentComponent: "image-compress", progress: "scope-b existing" });
    const beforeB = stm.get("scope-b");
    const memory: HomepageCommandMemory = { get: (id) => stm.get(id), update: (id, patch) => stm.update(id, patch) };

    const openTool = vi.fn();
    const clarify = vi.fn();
    const route = handleHomepageCommandSubmission("resize photo", memory, "scope-a", { openTool, clarify });

    expect(route).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(openTool).toHaveBeenCalledTimes(1);
    expect(openTool).toHaveBeenCalledWith("image-resize");
    expect(clarify).not.toHaveBeenCalled();
    expect(stm.get("scope-a")).toMatchObject({ activeTask: "resize photo", selectedTool: "image-resize" });
    expect(stm.get("scope-b")).toEqual(beforeB);
  });

  it("VF28-17 normalization plus submission-handler boundary matches typed input (voice adapter not available in scope)", () => {
    const voice = normalizeVoiceTranscript("  resize   photo ");
    const stmVoice = createShortTermMemory(() => 1);
    const stmTyped = createShortTermMemory(() => 1);
    const voiceMemory: HomepageCommandMemory = { get: (id) => stmVoice.get(id), update: (id, patch) => stmVoice.update(id, patch) };
    const typedMemory: HomepageCommandMemory = { get: (id) => stmTyped.get(id), update: (id, patch) => stmTyped.update(id, patch) };
    const voiceOpenTool = vi.fn();
    const typedOpenTool = vi.fn();
    const voiceClarify = vi.fn();
    const typedClarify = vi.fn();

    const voiceRoute = handleHomepageCommandSubmission(voice, voiceMemory, "scope-a", { openTool: voiceOpenTool, clarify: voiceClarify });
    const typedRoute = handleHomepageCommandSubmission("resize photo", typedMemory, "scope-a", { openTool: typedOpenTool, clarify: typedClarify });

    expect(voiceRoute).toEqual(typedRoute);
    expect(voiceOpenTool).toHaveBeenCalledTimes(1);
    expect(voiceOpenTool).toHaveBeenCalledWith("image-resize");
    expect(voiceClarify).not.toHaveBeenCalled();
    expect(stmVoice.get("scope-a")).toEqual(stmTyped.get("scope-a"));
  });

  it("VF28-18 homepage DOM command dispatch is wired through the tested submission boundary", () => {
    const homepageSource = readFileSync(new URL("../../main.ts", import.meta.url), "utf8");
    expect(homepageSource).toContain("bindHomepageCommandSubmit(");
    expect(homepageSource).toContain("dispatchHomepageTool(toolId");
    expect(homepageSource).toContain('"unit-convert": openUnitConverter');
    expect(homepageSource).toContain("voiceHomepageController.confirmTranscript()");
    expect(homepageSource).not.toContain("resolveHomepageCommand(input.value, shortTermMemory, commandMemoryScope)");
  });

});

import { describe, expect, it, vi } from "vitest";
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

  it("VF28-02 valid resize follow-up remains on Image Resizer", () => {
    expect(resolveIntentRoute("aur chhota karo", { selectedTool: "image-resize", activeTask: "resize photo", isFollowUp: true }))
      .toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("VF28-03 valid compression follow-up remains on Image Compressor", () => {
    expect(resolveIntentRoute("aur compress", { selectedTool: "image-compress", activeTask: "compress image", isFollowUp: true }))
      .toEqual({ kind: "open-tool", toolId: "image-compress" });
  });

  it("VF28-04 contextless follow-up clarifies and does not open a tool", () => {
    const route = resolveIntentRoute("aur chhota karo");
    expect(route).toEqual({ kind: "clarify" });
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

  it("VF28-06 ambiguous multi-tool request clarifies", () => {
    expect(resolveIntentRoute("compress image and merge PDF", { selectedTool: "image-resize" }))
      .toEqual({ kind: "clarify" });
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

  it("VF28-13 pure resolver returns a route without invoking a dispatcher", () => {
    const route = resolveIntentRoute("resize photo");
    expect(route).toEqual({ kind: "open-tool", toolId: "image-resize" });
    // The pure resolver has no dispatcher parameter or tool-execution boundary.
    expect(route.kind).toBe("open-tool");
  });

  it("VF28-14 routing boundary regression: explicit routes, ambiguity and contextless follow-up", () => {
    expect(resolveIntentRoute("resize photo")).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(resolveIntentRoute("compress image and merge PDF")).toEqual({ kind: "clarify" });
    expect(resolveIntentRoute("aur kar do")).toEqual({ kind: "clarify" });
  });
});

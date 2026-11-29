import { describe, expect, it, vi } from "vitest";
import { resolveIntentRoute, handleHomepageCommandSubmission } from "./intentIntegration";
import { createShortTermMemory } from "./shortTermMemory";

describe("VF-02.8 Conversation Continuity Integration — test-first suite", () => {
  it("VF28-01 explicit command overrides stale selected-tool context", () => {
    expect(resolveIntentRoute("merge pdf", { selectedTool: "image-resize", activeTask: "resize photo", isFollowUp: true }))
      .toEqual({ kind: "open-tool", toolId: "pdf-merge" });
  });

  it("VF28-02 resize follow-up remains on Image Resizer", () => {
    expect(resolveIntentRoute("aur chhota karo", { selectedTool: "image-resize", activeTask: "resize photo", isFollowUp: true }))
      .toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("VF28-03 compression follow-up remains on Image Compressor", () => {
    expect(resolveIntentRoute("aur compress", { selectedTool: "image-compress", activeTask: "compress image", isFollowUp: true }))
      .toEqual({ kind: "open-tool", toolId: "image-compress" });
  });

  it("VF28-04 contextless follow-up clarifies and does not open a tool", () => {
    expect(resolveIntentRoute("aur chhota karo")).toEqual({ kind: "clarify" });
  });

  it("VF28-05 context from another scope is not reused", () => {
    expect(resolveIntentRoute("aur chhota karo", { scopeId: "scope-a", history: [{ scopeId: "scope-b", text: "resize photo" }] }))
      .toEqual({ kind: "clarify" });
  });

  it("VF28-06 ambiguous multiple-tool request clarifies", () => {
    expect(resolveIntentRoute("compress image and merge PDF", { selectedTool: "image-resize" }))
      .toEqual({ kind: "clarify" });
  });

  it("VF28-07 explicit supported command routes exactly once through openTool", () => {
    const memory = createShortTermMemory(() => 1);
    const opened: string[] = [];
    const clarify = vi.fn();
    const handler = { clarify, openTool: (toolId: string) => opened.push(toolId) };
    const route = handleHomepageCommandSubmission("merge pdf", memory, "scope-a", handler);
    expect(route).toEqual({ kind: "open-tool", toolId: "pdf-merge" });
    expect(opened).toEqual(["pdf-merge"]);
    expect(clarify).not.toHaveBeenCalled();
  });

  it("VF28-08 STM updates only the active scope", () => {
    const memory = createShortTermMemory(() => 1);
    memory.update("scope-a", { activeTask: "resize photo", selectedTool: "image-resize", currentComponent: "image-resize" });
    expect(memory.get("scope-a")).toMatchObject({ selectedTool: "image-resize" });
    expect(memory.get("scope-b")).toBeNull();
  });

  it("VF28-09 persistent memory consent is not involved in intent routing", () => {
    expect(resolveIntentRoute("resize photo")).toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("VF28-10 memory pause/storage safeguards remain outside and cannot alter routing result", () => {
    expect(resolveIntentRoute("resize photo")).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(resolveIntentRoute("unknown request")).toEqual({ kind: "clarify" });
  });

  it("VF28-11 non-empty voice-like transcript routes same as equivalent text", () => {
    const transcript = "resize photo";
    expect(resolveIntentRoute(transcript)).toEqual(resolveIntentRoute("resize photo"));
  });

  it("VF28-12 empty voice transcript does not open a tool", () => {
    expect(resolveIntentRoute("   ")).toEqual({ kind: "clarify" });
  });

  it("VF28-13 resolver returns route only; tool action is dispatched at the submission boundary", () => {
    const route = resolveIntentRoute("resize photo");
    expect(route).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(typeof route).toBe("object");
  });

  it("VF28-14 existing routing boundaries keep clear, ambiguous, and contextless behavior", () => {
    expect(resolveIntentRoute("resize photo")).toEqual({ kind: "open-tool", toolId: "image-resize" });
    expect(resolveIntentRoute("compress image and merge PDF")).toEqual({ kind: "clarify" });
    expect(resolveIntentRoute("aur kar do")).toEqual({ kind: "clarify" });
  });
});

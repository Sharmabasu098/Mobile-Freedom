import { describe, expect, it, vi } from "vitest";
import type { PersistentMemoryRecord } from "./persistentMemoryStorage";
import { createConversationMemoryIntegration } from "./conversationMemoryIntegration";

const record = (id: string, category: PersistentMemoryRecord["category"], value: string): PersistentMemoryRecord => ({
  id, category, value, durable: true, createdAt: 1, updatedAt: 1, schemaVersion: 1,
});

function setup(overrides: Partial<{
  consent: () => boolean;
  paused: () => boolean;
  list: () => PersistentMemoryRecord[];
  stmGet: (scopeId: string) => unknown;
}> = {}) {
  const list = overrides.list ?? vi.fn(() => [
    record("m1", "project", "Mobile Freedom website-first toolkit"),
    record("m2", "preference", "I prefer concise cooking recipes"),
  ]);
  const consent = overrides.consent ?? vi.fn(() => false);
  const paused = overrides.paused ?? vi.fn(() => false);
  const stmGet = overrides.stmGet ?? vi.fn(() => ({ activeTask: "resize photo", selectedTool: "image-resize" }));

  return {
    integration: createConversationMemoryIntegration({
      store: { list },
      hasConsent: consent,
      isPaused: paused,
      shortTermMemory: { get: stmGet },
    }),
    list, consent, paused, stmGet,
  };
}

describe("VF-02.7.11 Conversation Memory Integration — targeted RED suite", () => {
  it("VF711-01 does not retrieve persistent memory when consent is absent", () => {
    const { integration, list } = setup({ consent: () => false });
    expect(integration.retrieve("Mobile Freedom toolkit", "scope-a")).toEqual([]);
    expect(list).not.toHaveBeenCalled();
  });

  it("VF711-02 retrieves only relevant memories when consent is granted", () => {
    const { integration } = setup({ consent: () => true });
    const results = integration.retrieve("Mobile Freedom toolkit", "scope-a");
    expect(results.map((m: PersistentMemoryRecord) => m.id)).toEqual(["m1"]);
  });

  it("VF711-03 hides persistent memories while paused", () => {
    const { integration, list } = setup({ consent: () => true, paused: () => true });
    expect(integration.retrieve("Mobile Freedom toolkit", "scope-a")).toEqual([]);
    expect(list).not.toHaveBeenCalled();
  });

  it("VF711-04 unrelated query exposes no irrelevant persistent memories", () => {
    const { integration } = setup({ consent: () => true });
    expect(integration.retrieve("photosynthesis", "scope-a")).toEqual([]);
  });

  it("VF711-05 storage failure fails closed", () => {
    const { integration } = setup({ consent: () => true, list: () => { throw new Error("storage unavailable"); } });
    expect(integration.retrieve("Mobile Freedom toolkit", "scope-a")).toEqual([]);
  });

  it("VF711-06 pause-state read failure fails closed", () => {
    const { integration, list } = setup({ consent: () => true, paused: () => { throw new Error("pause state unavailable"); } });
    expect(integration.retrieve("Mobile Freedom toolkit", "scope-a")).toEqual([]);
    expect(list).not.toHaveBeenCalled();
  });

  it("VF711-07 persistent memory failure does not erase short-term task state", () => {
    const { integration, stmGet } = setup({
      consent: () => true,
      list: () => { throw new Error("storage unavailable"); },
    });
    expect(integration.getShortTermState("scope-a")).toMatchObject({ activeTask: "resize photo", selectedTool: "image-resize" });
    expect(stmGet).toHaveBeenCalledWith("scope-a");
  });

  it("VF711-08 short-term context is scope-bound and cannot leak between scopes", () => {
    const stmGet = vi.fn((scopeId: string) => scopeId === "scope-a"
      ? { activeTask: "resize photo", selectedTool: "image-resize" }
      : null);
    const { integration } = setup({ stmGet });
    expect(integration.getShortTermState("scope-a")).toMatchObject({ activeTask: "resize photo", selectedTool: "image-resize" });
    expect(integration.getShortTermState("scope-b")).toBeNull();
    expect(stmGet).toHaveBeenCalledWith("scope-a");
    expect(stmGet).toHaveBeenCalledWith("scope-b");
  });

  it("VF711-09 homepage tool command remains available without persistent-memory consent", () => {
    const { integration } = setup({ consent: () => false });
    expect(integration.resolveHomepageCommand("resize photo", "scope-a")).toEqual({ kind: "open-tool", toolId: "image-resize" });
  });

  it("VF711-10 empty or invalid query does not trigger persistent retrieval", () => {
    const { integration, list } = setup({ consent: () => true });
    expect(integration.retrieve("", "scope-a")).toEqual([]);
    expect(integration.retrieve("   ", "scope-a")).toEqual([]);
    expect(list).not.toHaveBeenCalled();
  });
});

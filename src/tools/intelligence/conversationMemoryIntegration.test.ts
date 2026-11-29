import { describe, expect, it, vi } from "vitest";
import { buildConversationMemoryContext } from "./conversationMemoryIntegration";
import { createShortTermMemory } from "./shortTermMemory";
import { PersistentMemoryStore, type MemoryStorageAdapter } from "./persistentMemoryStorage";
import { handleHomepageCommandSubmission } from "./intentIntegration";

class Adapter implements MemoryStorageAdapter {
  values = new Map<string, string>();
  failKey: string | null = null;
  getItem(key: string) {
    if (key === this.failKey) throw new Error("storage failure");
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) { this.values.set(key, value); }
}
function setup() {
  const adapter = new Adapter();
  const store = new PersistentMemoryStore(adapter, { idFactory: () => "p-1", clock: () => 10 });
  store.save({ category: "project", value: "Mobile Freedom uses a website-first development workflow", durable: true }, true);
  store.save({ category: "preference", value: "Prefers careful test-first software changes", durable: true }, true);
  const shortTerm = createShortTermMemory(() => 20);
  shortTerm.update("scope-a", { activeTask: "resize photo", selectedTool: "image-resize", currentComponent: "image-resize" });
  return { adapter, store, shortTerm };
}

describe("VF-02.7 conversation integration boundaries (targeted regressions)", () => {
  it("does not touch persistent retrieval without explicit consent, while preserving short-term context", () => {
    const { store, shortTerm } = setup();
    const pausedSpy = vi.spyOn(store, "getPaused");
    const listSpy = vi.spyOn(store, "list");
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", false);
    expect(result.persistentMemories).toEqual([]);
    expect(result.shortTerm?.activeTask).toBe("resize photo");
    expect(pausedSpy).not.toHaveBeenCalled();
    expect(listSpy).not.toHaveBeenCalled();
  });

  it("exposes only query-relevant persistent context with explicit consent", () => {
    const { store, shortTerm } = setup();
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.persistentMemories.map((m: { value: string }) => m.value)).toEqual(["Mobile Freedom uses a website-first development workflow"]);
  });

  it("hides persistent context when memory is paused", () => {
    const { store, shortTerm } = setup();
    store.setPaused(true);
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.persistentMemories).toEqual([]);
    expect(result.shortTerm?.activeTask).toBe("resize photo");
  });

  it("keeps persistent and short-term memory independent and unchanged", () => {
    const { store, shortTerm } = setup();
    const before = shortTerm.get("scope-a");
    const persistentBefore = store.list().map(m => ({ ...m }));
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.shortTerm).toEqual(before);
    expect(shortTerm.get("scope-a")).toEqual(before);
    expect(store.list()).toEqual(persistentBefore);
    expect(result.persistentMemories).toHaveLength(1);
  });

  it("fails closed on persistent-record storage failure and preserves short-term state", () => {
    const { store, adapter, shortTerm } = setup();
    const before = shortTerm.get("scope-a");
    adapter.failKey = "mobile-freedom:persistent-memory";
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.persistentMemories).toEqual([]);
    expect(result.shortTerm).toEqual(before);
    expect(shortTerm.get("scope-a")).toEqual(before);
  });

  it("fails closed independently when pause-state storage read fails", () => {
    const { store, adapter, shortTerm } = setup();
    const before = shortTerm.get("scope-a");
    adapter.failKey = "mobile-freedom:memory-paused";
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.persistentMemories).toEqual([]);
    expect(result.shortTerm).toEqual(before);
  });

  it("keeps homepage command routing usable without persistent-memory consent", () => {
    const { shortTerm } = setup();
    const calls: string[] = [];
    const route = handleHomepageCommandSubmission("resize photo", shortTerm, "scope-a", {
      clarify: () => calls.push("clarify"),
      openTool: toolId => calls.push(toolId),
    });
    expect(route.kind).toBe("open-tool");
    expect(calls).toContain("image-resize");
  });
});

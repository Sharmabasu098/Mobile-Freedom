import { describe, expect, it } from "vitest";
import { buildConversationMemoryContext } from "./conversationMemoryIntegration";
import { createShortTermMemory } from "./shortTermMemory";
import { PersistentMemoryStore, type MemoryStorageAdapter } from "./persistentMemoryStorage";
import { handleHomepageCommandSubmission } from "./intentIntegration";

class Adapter implements MemoryStorageAdapter {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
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

describe("VF-02.7 conversation integration boundaries (new targeted regressions)", () => {
  it("does not invoke or expose persistent retrieval without explicit consent", () => {
    const { store, shortTerm } = setup();
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", false);
    expect(result.persistentMemories).toEqual([]);
    expect(result.shortTerm?.activeTask).toBe("resize photo");
  });

  it("exposes only relevant persistent context when explicit consent is granted", () => {
    const { store, shortTerm } = setup();
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.persistentMemories.map(m => m.value)).toEqual(["Mobile Freedom uses a website-first development workflow"]);
  });

  it("does not pass persistent context to the workflow while memory is paused", () => {
    const { store, shortTerm } = setup();
    store.setPaused(true);
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.persistentMemories).toEqual([]);
  });

  it("keeps persistent and short-term memory independent without overwriting either", () => {
    const { store, shortTerm } = setup();
    const before = shortTerm.get("scope-a");
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.shortTerm).toEqual(before);
    expect(store.list().map(m => m.value)).toHaveLength(2);
    expect(result.persistentMemories).toHaveLength(1);
  });

  it("fails closed when persistent storage throws and preserves short-term state", () => {
    const { store, adapter, shortTerm } = setup();
    const before = shortTerm.get("scope-a");
    adapter.getItem = () => { throw new Error("storage failure"); };
    const result = buildConversationMemoryContext("Mobile Freedom workflow", store, shortTerm, "scope-a", true);
    expect(result.persistentMemories).toEqual([]);
    expect(result.shortTerm).toEqual(before);
  });

  it("keeps existing homepage command routing usable without persistent-memory consent", () => {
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

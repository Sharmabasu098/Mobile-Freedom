import { describe, expect, it } from "vitest";
import { retrieveConversationPersistentMemories } from "./memoryConversationRetrieval";
import { PersistentMemoryStore, type MemoryStorageAdapter } from "./persistentMemoryStorage";

class Adapter implements MemoryStorageAdapter {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}
function makeStore() {
  const adapter = new Adapter();
  const store = new PersistentMemoryStore(adapter, { idFactory: () => "memory-1", clock: () => 1 });
  store.save({ category: "project", value: "Mobile Freedom uses a website-first workflow", durable: true }, true);
  return { adapter, store };
}
describe("VF-02.7.8 FIX-02.3 consent-gated conversation retrieval", () => {
  it("does not retrieve persistent memories without explicit consent", () => {
    const { store } = makeStore();
    expect(retrieveConversationPersistentMemories("Mobile Freedom workflow", store, false)).toEqual([]);
  });
  it("retrieves relevant persistent memory only with explicit consent and while unpaused", () => {
    const { store } = makeStore();
    expect(retrieveConversationPersistentMemories("Mobile Freedom workflow", store, true).map(m => m.id)).toEqual(["memory-1"]);
    store.setPaused(true);
    expect(retrieveConversationPersistentMemories("Mobile Freedom workflow", store, true)).toEqual([]);
    store.setPaused(false);
    expect(retrieveConversationPersistentMemories("Mobile Freedom workflow", store, true).map(m => m.id)).toEqual(["memory-1"]);
  });
  it("fails closed if storage or pause-state reads fail", () => {
    const { store, adapter } = makeStore();
    adapter.getItem = () => { throw new Error("storage unavailable"); };
    expect(retrieveConversationPersistentMemories("Mobile Freedom workflow", store, true)).toEqual([]);
  });
  it("keeps persistent retrieval independent from short-term conversation state", () => {
    const { store } = makeStore();
    const shortTermState = { activeTask: "resize photo", currentStep: "adjust dimensions" };
    const before = structuredClone(shortTermState);
    retrieveConversationPersistentMemories("Mobile Freedom workflow", store, true);
    expect(shortTermState).toEqual(before);
  });
  // FIX-02.3 targeted boundary regressions added after review.
  it("fails closed when consent is absent at runtime", () => {
    const { store } = makeStore();
    expect(retrieveConversationPersistentMemories("Mobile Freedom workflow", store, undefined as unknown as boolean)).toEqual([]);
  });
  it("returns no records for an empty or non-relevant query even with consent", () => {
    const { store } = makeStore();
    expect(retrieveConversationPersistentMemories("", store, true)).toEqual([]);
    expect(retrieveConversationPersistentMemories("unrelated topic", store, true)).toEqual([]);
  });
  it("fails closed on malformed persistent-memory data independently of pause state", () => {
    const { store, adapter } = makeStore();
    adapter.values.set("mobile-freedom:persistent-memory", "{malformed");
    adapter.values.set("mobile-freedom:memory-paused", "false");
    expect(retrieveConversationPersistentMemories("Mobile Freedom workflow", store, true)).toEqual([]);
  });
  it("fails closed when pause-state read throws while persistent data remains readable", () => {
    const { store, adapter } = makeStore();
    const originalGetItem = adapter.getItem.bind(adapter);
    adapter.getItem = (key: string) => {
      if (key === "mobile-freedom:memory-paused") throw new Error("pause state unavailable");
      return originalGetItem(key);
    };
    expect(retrieveConversationPersistentMemories("Mobile Freedom workflow", store, true)).toEqual([]);
  });
});

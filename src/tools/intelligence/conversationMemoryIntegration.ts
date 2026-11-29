import { retrieveMemoriesWithPauseControl } from "./memoryRetrieval";
import type { PersistentMemoryRecord, PersistentMemoryStore } from "./persistentMemoryStorage";
import type { ShortTermMemoryState } from "./shortTermMemory";
import type { ReturnType } from "./shortTermMemory";

export type ConversationMemoryContext = {
  persistentMemories: PersistentMemoryRecord[];
  shortTerm: ShortTermMemoryState | null;
};

/**
 * Builds a context snapshot without merging or mutating either memory system.
 * Persistent retrieval is gated by explicit consent and the store's pause control.
 * Retrieval/storage failures fail closed for persistent memory while short-term
 * task context remains independently available.
 */
export function buildConversationMemoryContext(
  query: string,
  store: PersistentMemoryStore,
  shortTermMemory: { get(scopeId: string): ShortTermMemoryState | null },
  scopeId: string,
  explicitConsent: boolean,
): ConversationMemoryContext {
  const shortTerm = shortTermMemory.get(scopeId);
  if (explicitConsent !== true) {
    return { persistentMemories: [], shortTerm };
  }

  let persistentMemories: PersistentMemoryRecord[] = [];
  try {
    persistentMemories = retrieveMemoriesWithPauseControl(query, store);
  } catch {
    persistentMemories = [];
  }
  return { persistentMemories, shortTerm };
}

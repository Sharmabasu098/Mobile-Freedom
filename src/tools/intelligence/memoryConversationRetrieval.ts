import { retrieveMemoriesWithPauseControl } from "./memoryRetrieval";
import { PersistentMemoryStore, type PersistentMemoryRecord } from "./persistentMemoryStorage";

/**
 * Consent boundary for conversation-level persistent memory.
 * Short-term conversation context is intentionally not handled here.
 */
export function retrieveConversationPersistentMemories(
  query: string,
  store: PersistentMemoryStore,
  explicitConsent: boolean,
): PersistentMemoryRecord[] {
  if (explicitConsent !== true) return [];
  try {
    return retrieveMemoriesWithPauseControl(query, store);
  } catch {
    // Fail closed: storage/control errors must never expose memories.
    return [];
  }
}

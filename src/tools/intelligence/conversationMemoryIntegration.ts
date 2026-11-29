import type { PersistentMemoryRecord, PersistentMemoryStore } from "./persistentMemoryStorage";
import type { ShortTermMemoryState } from "./shortTermMemory";
import { handleHomepageCommandSubmission as routeHomepageCommandSubmission, type HomepageCommandMemory, type HomepageCommandHandler, type IntentRoute } from "./intentIntegration";

export type ConversationMemoryContext = {
  persistentMemories: PersistentMemoryRecord[];
  shortTerm: ShortTermMemoryState | null;
};

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Retrieval is deliberately consent-gated and fail-closed; short-term context is independent. */
export function buildConversationMemoryContext(
  query: string,
  store: PersistentMemoryStore,
  shortTermMemory: { get(scopeId: string): ShortTermMemoryState | null },
  scopeId: string,
  explicitConsent: boolean,
): ConversationMemoryContext {
  const shortTerm = shortTermMemory.get(scopeId);
  if (!explicitConsent || !query.trim() || !scopeId.trim()) {
    return { persistentMemories: [], shortTerm };
  }

  try {
    if (store.getPaused()) return { persistentMemories: [], shortTerm };
    const queryTerms = normalize(query).split(/\s+/).filter((term) => term.length > 1);
    if (queryTerms.length === 0) return { persistentMemories: [], shortTerm };
    const records = store.list();
    const relevant = records.filter((record) => {
      const text = normalize(record.value);
      return queryTerms.every((term) => text.includes(term));
    });
    return { persistentMemories: relevant, shortTerm };
  } catch {
    // Storage/retrieval errors must never leak partial persistent context.
    return { persistentMemories: [], shortTerm };
  }
}

/** Homepage command integration delegates to the existing routing boundary and STM. */
export function handleHomepageCommandSubmission(
  input: string,
  shortTermMemory: HomepageCommandMemory,
  scopeId: string,
  handler: HomepageCommandHandler,
): IntentRoute {
  return routeHomepageCommandSubmission(input, shortTermMemory, scopeId, handler);
}

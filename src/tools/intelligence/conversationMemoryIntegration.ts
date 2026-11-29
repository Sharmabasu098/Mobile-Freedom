import type { PersistentMemoryRecord } from "./persistentMemoryStorage";
import { resolveHomepageCommand as resolveHomepageCommandWithSTM, type IntentRoute, type HomepageCommandMemory } from "./intentIntegration";

export type ConversationMemoryIntegrationOptions = {
  store: { list(): PersistentMemoryRecord[] };
  hasConsent: () => boolean;
  isPaused: () => boolean;
  shortTermMemory: {
    get(scopeId: string): unknown;
    update?: HomepageCommandMemory["update"];
  };
};
function normalize(value: string): string {
  return value.toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu, " ").trim().replace(/\\s+/g, " ");
}
const stopWords = new Set([
  "a", "an", "the", "and", "or", "to", "for", "of", "in", "on", "with", "about",
  "is", "are", "was", "were", "my", "me", "this", "that", "it", "please", "toolkit",
]);
function tokens(value: string): string[] {
  return normalize(value).split(" ").filter((word) => word.length > 1 && !stopWords.has(word));
}
function isRelevant(query: string, value: string): boolean {
  const queryTokens = new Set(tokens(query));
  const memoryTokens = tokens(value);
  return memoryTokens.some((token) => queryTokens.has(token));
}
export function createConversationMemoryIntegration(options: ConversationMemoryIntegrationOptions) {
  return {
    retrieve(query: string, _scopeId: string): PersistentMemoryRecord[] {
      if (typeof query !== "string" || !query.trim()) return [];
      let consent = false;
      try { consent = options.hasConsent() === true; } catch { return []; }
      if (!consent) return [];
      let paused = true;
      try { paused = options.isPaused() === true; } catch { return []; }
      if (paused) return [];
      try {
        return options.store.list().filter((record) => isRelevant(query, record.value)).map((record) => ({ ...record }));
      } catch {
        return [];
      }
    },
    getShortTermState(scopeId: string): unknown | null {
      if (typeof scopeId !== "string" || !scopeId.trim()) return null;
      try { return options.shortTermMemory.get(scopeId) ?? null; } catch { return null; }
    },
    resolveHomepageCommand(input: string, scopeId: string): IntentRoute {
      // Provide the update boundary only when STM supports it; command routing itself must remain available.
      const memory: HomepageCommandMemory = {
        get: (id) => options.shortTermMemory.get(id) as ReturnType<HomepageCommandMemory["get"]>,
        update: (id, patch) => options.shortTermMemory.update?.(id, patch),
      };
      return resolveHomepageCommandWithSTM(input, memory, scopeId);
    },
  };
}

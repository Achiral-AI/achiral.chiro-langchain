import type { Chiro, MemoryRecord } from "@achiral/chiro";

export type MemoryScope = {
  agent?: string;
  userId?: string;
  namespace?: string;
  intent?: string;
};

export type AchiralDocument = {
  pageContent: string;
  metadata: Record<string, unknown>;
};

export type AchiralMemoryRetrieverOptions = MemoryScope & {
  limit?: number;
};

export type AchiralMemoryRetriever = {
  invoke(query: string): Promise<AchiralDocument[]>;
};

export function createAchiralMemoryRetriever(
  memory: Chiro,
  options: AchiralMemoryRetrieverOptions = {},
): AchiralMemoryRetriever {
  return {
    async invoke(query: string) {
      const response = await memory.recall({
        query,
        limit: options.limit ?? 8,
        agent: options.agent,
        userId: options.userId,
        namespace: options.namespace,
        intent: options.intent,
      });

      return (response.memories ?? response.data ?? []).map(memoryToDocument);
    },
  };
}

export function memoryToDocument(memory: MemoryRecord): AchiralDocument {
  return {
    pageContent: memory.content ?? memory.text ?? "",
    metadata: {
      id: memory.id,
      score: memory.score,
      activationScore: memory.activationScore,
      tier: memory.tier,
      confidence: memory.confidence,
      source: memory.source,
      createdAt: memory.createdAt,
      updatedAt: memory.updatedAt,
      lastAccessedAt: memory.lastAccessedAt,
      ...memory.metadata,
    },
  };
}

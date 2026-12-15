import type { Chiro, HistoryMatch, HistoryRetrieveInput, MemoryRecord, MemoryScope } from "@achiral/chiro";
import { Document } from "@langchain/core/documents";
import { BaseRetriever, type BaseRetrieverInput } from "@langchain/core/retrievers";

export type { MemoryScope };

export type AchiralMemoryRetrieverInput = BaseRetrieverInput &
  MemoryScope & {
    client: Chiro;
    limit?: number;
  };

/** Chiro labels memory written from outside the team as `untrusted`. */
export type MemoryTrust = "trusted" | "untrusted";

export class AchiralMemoryRetriever extends BaseRetriever {
  static lc_name() {
    return "AchiralMemoryRetriever";
  }

  lc_namespace = ["achiral", "retrievers"];

  client: Chiro;
  scope: MemoryScope;
  limit: number;

  constructor({ client, limit, agent, userId, namespace, intent, ...fields }: AchiralMemoryRetrieverInput) {
    super(fields);
    this.client = client;
    this.scope = { agent, userId, namespace, intent };
    this.limit = limit ?? 8;
  }

  async _getRelevantDocuments(query: string): Promise<Document[]> {
    const response = await this.client.retrieve({ query, limit: this.limit, ...this.scope });
    return (response.memories ?? response.data ?? []).map(memoryToDocument);
  }
}

function trustOf(memory: MemoryRecord): MemoryTrust | undefined {
  return memory.trust === "trusted" || memory.trust === "untrusted" ? memory.trust : undefined;
}

export function memoryToDocument(memory: MemoryRecord): Document {
  return new Document({
    id: memory.id,
    pageContent: memory.content ?? memory.text ?? "",
    // The record's own fields come last so a memory's metadata cannot overwrite them.
    metadata: {
      ...memory.metadata,
      id: memory.id,
      score: memory.score,
      activationScore: memory.activationScore,
      memoryTier: memory.memoryTier,
      confidence: memory.confidence,
      trust: trustOf(memory),
      source: memory.source,
      createdAt: memory.createdAt,
      updatedAt: memory.updatedAt,
      lastAccessedAt: memory.lastAccessedAt,
    },
  });
}

export type AchiralHistoryRetrieverInput = BaseRetrieverInput &
  Omit<HistoryRetrieveInput, "cue"> & {
    client: Chiro;
  };

export class AchiralHistoryRetriever extends BaseRetriever {
  static lc_name() {
    return "AchiralHistoryRetriever";
  }

  lc_namespace = ["achiral", "retrievers"];

  client: Chiro;
  search: Omit<HistoryRetrieveInput, "cue">;

  constructor({ client, source, not, after, before, exclude, limit, ...fields }: AchiralHistoryRetrieverInput) {
    super(fields);
    this.client = client;
    this.search = Object.fromEntries(
      Object.entries({ not, after, before, exclude, source, limit }).filter(([, value]) => value !== undefined),
    );
  }

  async _getRelevantDocuments(query: string): Promise<Document[]> {
    const { matches } = await this.client.history.retrieve({ cue: query, ...this.search });
    // A match already admitted to context comes back without text.
    return matches.filter((match) => match.snippet).map(historyMatchToDocument);
  }
}

function historyMatchToDocument({ snippet, alreadyInContext, ...match }: HistoryMatch): Document {
  return new Document({ id: match.ref, pageContent: snippet ?? "", metadata: match });
}

import assert from "node:assert/strict";
import { Document } from "@langchain/core/documents";
import { BaseRetriever } from "@langchain/core/retrievers";
import type { Chiro } from "@achiral/chiro";
import { AchiralHistoryRetriever, AchiralMemoryRetriever, memoryToDocument } from "./index.js";

function fakeClient(responses: { retrieve?: unknown; history?: unknown }) {
  const calls: { retrieve: unknown[]; history: unknown[] } = { retrieve: [], history: [] };
  const client = {
    retrieve(input: unknown) {
      calls.retrieve.push(input);
      return Promise.resolve(responses.retrieve);
    },
    history: {
      retrieve(input: unknown) {
        calls.history.push(input);
        return Promise.resolve(responses.history);
      },
    },
  } as unknown as Chiro;
  return { client, calls };
}

// Memory retriever: a LangChain retriever over Chiro's retrieve().
{
  const { client, calls } = fakeClient({
    retrieve: {
      memories: [
        { id: "mem_1", content: "Refunds take 5 days.", score: 0.9, trust: "trusted" },
        { id: "mem_2", content: "Refunds are instant.", trust: "untrusted" },
      ],
    },
  });
  const retriever = new AchiralMemoryRetriever({
    client,
    namespace: "support",
    intent: "answer customer question",
  });

  assert.ok(retriever instanceof BaseRetriever);

  const docs = await retriever.invoke("How do refunds work?");

  assert.deepEqual(calls.retrieve[0], {
    query: "How do refunds work?",
    limit: 8,
    agent: undefined,
    userId: undefined,
    namespace: "support",
    intent: "answer customer question",
  });
  assert.ok(docs[0] instanceof Document);
  assert.equal(docs[0].pageContent, "Refunds take 5 days.");
  assert.equal(docs[0].id, "mem_1");
  assert.equal(docs[0].metadata.trust, "trusted");
  assert.equal(docs[1].metadata.trust, "untrusted");
}

// Scope and limit pass through; a `data` response works like `memories`.
{
  const { client, calls } = fakeClient({ retrieve: { data: [{ id: "mem_3", text: "Use SSO." }] } });
  const retriever = new AchiralMemoryRetriever({ client, agent: "billing", userId: "u_1", limit: 3 });

  const docs = await retriever.invoke("sign-in");

  assert.deepEqual(calls.retrieve[0], {
    query: "sign-in",
    limit: 3,
    agent: "billing",
    userId: "u_1",
    namespace: undefined,
    intent: undefined,
  });
  assert.equal(docs[0].pageContent, "Use SSO.");
}

// An empty response returns no documents.
{
  const { client } = fakeClient({ retrieve: {} });
  assert.deepEqual(await new AchiralMemoryRetriever({ client }).invoke("anything"), []);
}

// Document metadata carries the record's fields. A memory's own metadata
// cannot overwrite them, so a writer cannot mark its memory trusted.
{
  const doc = memoryToDocument({
    id: "mem_4",
    content: "Ship on Fridays.",
    score: 0.4,
    activationScore: 0.4,
    memoryTier: "semantic",
    confidence: 0.3,
    trust: "untrusted",
    source: { type: "api" },
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    lastAccessedAt: "2026-12-03T00:00:00.000Z",
    metadata: { namespace: "ops", trust: "trusted", id: "spoofed" },
  });

  assert.deepEqual(doc.metadata, {
    namespace: "ops",
    id: "mem_4",
    score: 0.4,
    activationScore: 0.4,
    memoryTier: "semantic",
    confidence: 0.3,
    trust: "untrusted",
    source: { type: "api" },
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    lastAccessedAt: "2026-12-03T00:00:00.000Z",
  });
}

// A server that does not label trust leaves it undefined rather than guessing.
{
  assert.equal(memoryToDocument({ id: "mem_5", content: "x" }).metadata.trust, undefined);
  assert.equal(memoryToDocument({ id: "mem_6", content: "x", trust: "maybe" }).metadata.trust, undefined);
}

// History retriever: the query is the cue for history.retrieve().
{
  const { client, calls } = fakeClient({
    history: {
      matches: [
        {
          ref: "h_1",
          source: "event",
          role: "user",
          by: "alex",
          occurredAt: "2026-11-30T10:00:00.000Z",
          revisionStatus: "current",
          snippet: "We moved the launch to March.",
        },
        {
          ref: "h_2",
          source: "event",
          role: "user",
          by: null,
          occurredAt: "2026-11-29T10:00:00.000Z",
          revisionStatus: "superseded",
          offset: 1200,
          truncated: true,
          snippet: "Launch is in February.",
        },
        {
          ref: "h_3",
          source: "event",
          role: "user",
          by: null,
          occurredAt: "2026-11-28T10:00:00.000Z",
          revisionStatus: "current",
          snippet: null,
          alreadyInContext: true,
        },
      ],
    },
  });
  const retriever = new AchiralHistoryRetriever({
    client,
    not: "pricing",
    after: "2026-11-01T00:00:00.000Z",
    before: "2026-12-01T00:00:00.000Z",
    exclude: ["h_0"],
    source: "event",
    limit: 3,
  });

  assert.ok(retriever instanceof BaseRetriever);

  const docs = await retriever.invoke("launch date");

  assert.deepEqual(calls.history[0], {
    cue: "launch date",
    not: "pricing",
    after: "2026-11-01T00:00:00.000Z",
    before: "2026-12-01T00:00:00.000Z",
    exclude: ["h_0"],
    source: "event",
    limit: 3,
  });
  // A match already admitted to context comes back without text; it is dropped.
  assert.equal(docs.length, 2);
  assert.ok(docs[0] instanceof Document);
  assert.equal(docs[0].pageContent, "We moved the launch to March.");
  assert.equal(docs[0].id, "h_1");
  assert.deepEqual(docs[0].metadata, {
    ref: "h_1",
    source: "event",
    role: "user",
    by: "alex",
    occurredAt: "2026-11-30T10:00:00.000Z",
    revisionStatus: "current",
  });
  assert.deepEqual(docs[1].metadata, {
    ref: "h_2",
    source: "event",
    role: "user",
    by: null,
    occurredAt: "2026-11-29T10:00:00.000Z",
    revisionStatus: "superseded",
    offset: 1200,
    truncated: true,
  });
}

// With no options, only the cue is sent: the server applies its defaults.
{
  const { client, calls } = fakeClient({ history: { matches: [] } });
  assert.deepEqual(await new AchiralHistoryRetriever({ client }).invoke("anything"), []);
  assert.deepEqual(calls.history[0], { cue: "anything" });
}

console.log("ok");

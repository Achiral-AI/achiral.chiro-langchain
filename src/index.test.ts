import { createAchiralMemoryRetriever, memoryToDocument } from "./index.js";

const assert = {
  equal(actual: unknown, expected: unknown) {
    if (actual !== expected) {
      throw new Error(`Expected ${String(expected)}, received ${String(actual)}`);
    }
  },
  deepEqual(actual: unknown, expected: unknown) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
    }
  },
};

const calls: unknown[] = [];
const memory = {
  recall(input: unknown) {
    calls.push(input);
    return Promise.resolve({
      memories: [{ id: "mem_1", content: "Refunds take 5 days.", score: 0.9 }],
    });
  },
};

const retriever = createAchiralMemoryRetriever(memory as never, {
  namespace: "support",
  intent: "answer customer question",
});

const docs = await retriever.invoke("How do refunds work?");

assert.equal(docs[0].pageContent, "Refunds take 5 days.");
assert.deepEqual(calls[0], {
  query: "How do refunds work?",
  limit: 8,
  agent: undefined,
  userId: undefined,
  namespace: "support",
  intent: "answer customer question",
});

assert.deepEqual(memoryToDocument({ id: "mem_2", text: "Use SSO.", metadata: { namespace: "identity" } }), {
  pageContent: "Use SSO.",
  metadata: {
    id: "mem_2",
    score: undefined,
    activationScore: undefined,
    tier: undefined,
    confidence: undefined,
    source: undefined,
    createdAt: undefined,
    updatedAt: undefined,
    lastAccessedAt: undefined,
    namespace: "identity",
  },
});

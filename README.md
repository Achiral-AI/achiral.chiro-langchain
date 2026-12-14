# @achiral/chiro-langchain

LangChain retrievers for Chiro, the [Achiral Memory API](https://achiral.ai/memory-api). Each retriever calls the [`@achiral/chiro`](https://www.npmjs.com/package/@achiral/chiro) SDK and returns LangChain `Document` objects. This package stores nothing itself.

[Achiral](https://achiral.ai) is ACT-R-inspired, non-deterministic, multiplayer memory for teams of people and agents.

## Status

Prepared as a demand-gated adapter. Do not publish until users ask for LangChain support or a real integration proves that this package removes meaningful boilerplate.

## Install

```bash
npm install @achiral/chiro-langchain @achiral/chiro @langchain/core
```

Needs Node 20 or later and `@langchain/core` 1.x.

## Example

```ts
import { Chiro } from "@achiral/chiro";
import { AchiralMemoryRetriever } from "@achiral/chiro-langchain";

const client = new Chiro({ apiKey: process.env.ACHIRAL_API_KEY! });

const retriever = new AchiralMemoryRetriever({
  client,
  namespace: "support-agent",
  intent: "answer customer question",
});

const docs = await retriever.invoke("How do refunds work?");
const trusted = docs.filter((doc) => doc.metadata.trust === "trusted");
```

Keep API keys on the server. `namespace` separates apps, services or environments. `intent` says why the app is asking. `limit` caps the number of memories and defaults to 8. `agent` and `userId` scope the call the same way they do in `@achiral/chiro`.

## What each document carries

`AchiralMemoryRetriever` returns one document per memory. `pageContent` is the memory's text and `id` is its Chiro id. `metadata` holds the memory's own metadata plus `id`, `score`, `activationScore`, `memoryTier`, `confidence`, `trust`, `source`, `createdAt`, `updatedAt` and `lastAccessedAt`. A memory's own metadata cannot overwrite those fields.

`trust` is `"untrusted"` for memory written from outside the team, such as a website visitor or a public form, through an untrusted key or a write labelled untrusted. Everything else is `"trusted"`. Filter or label untrusted documents before they reach a prompt.

## History

`AchiralHistoryRetriever` searches the environment's history with `history.retrieve`. The query is the cue.

```ts
import { AchiralHistoryRetriever } from "@achiral/chiro-langchain";

const history = new AchiralHistoryRetriever({ client, limit: 3 });
const passages = await history.invoke("launch date");
```

It also takes `not`, `after`, `before`, `exclude` and `source`, passed through to `history.retrieve`. `limit` is 1 to 3, and the server returns 1 when you leave it out. Each document's `pageContent` is the matching passage and `id` is its history `ref`. Pass that `ref` to `client.history.window()` to read around it. A match the server has already placed in context comes back without text, so the retriever leaves it out.

History answers only when the environment's owner has left history retrieval on, which is the default.

## Related

- [`@achiral/chiro`](https://www.npmjs.com/package/@achiral/chiro): the TypeScript SDK for the Memory API
- [`@achiral/chiro-llamaindex`](https://www.npmjs.com/package/@achiral/chiro-llamaindex): LlamaIndex.TS retrievers
- [`@achiral/chiro-vercel-ai`](https://www.npmjs.com/package/@achiral/chiro-vercel-ai): Vercel AI SDK tools and helpers
- [Memory API](https://achiral.ai/memory-api) and [achiral.ai](https://achiral.ai)

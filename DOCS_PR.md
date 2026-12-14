# LangChain docs listing (draft, not submitted)

LangChain lists third-party integrations through an issue, not a hand-written PR. After a maintainer adds the `integration-run` label, automation opens the docs PR that adds a row to `scripts/data/integration_external_docs.yaml` under `typescript.retrievers`. Manual listing PRs are closed and sent to the form.

Form: https://github.com/langchain-ai/docs/issues/new?template=06-integration-submission.yml

The form has one display name per issue, so this is two issues. Both need the package on npm first (the form makes you confirm it).

## Before submitting

- Publish `@achiral/chiro-langchain` 0.1.0 to npm.
- Pick the docs URL. The form prefers partner docs, then GitHub, then npm. `Achiral-AI/achiral.chiro-langchain` is private, so until it is public or there is a page on achiral.ai, use the npm page.

## Issue 1

**Title:** `[integration]: AchiralMemoryRetriever`

| Field                      | Value                                                                                             |
| :------------------------- | :------------------------------------------------------------------------------------------------ |
| Display or class name      | `AchiralMemoryRetriever`                                                                          |
| Language                   | TypeScript                                                                                        |
| Component type             | retrievers                                                                                        |
| PyPI package name          | (blank)                                                                                           |
| npm package name           | `@achiral/chiro-langchain`                                                                        |
| Docs URL                   | https://www.npmjs.com/package/@achiral/chiro-langchain                                            |
| Source repository          | (blank while private; `Achiral-AI/achiral.chiro-langchain` once public)                           |
| Short provider description | Retrieves Chiro team memory as Documents, each marked trusted or untrusted by where it came from. |
| Capability flags           | (blank)                                                                                           |
| Confirmation               | The package is already published on npm.                                                          |

## Issue 2

**Title:** `[integration]: AchiralHistoryRetriever`

| Field                      | Value                                                                                       |
| :------------------------- | :------------------------------------------------------------------------------------------ |
| Display or class name      | `AchiralHistoryRetriever`                                                                   |
| Language                   | TypeScript                                                                                  |
| Component type             | retrievers                                                                                  |
| PyPI package name          | (blank)                                                                                     |
| npm package name           | `@achiral/chiro-langchain`                                                                  |
| Docs URL                   | https://www.npmjs.com/package/@achiral/chiro-langchain                                      |
| Source repository          | (blank while private; `Achiral-AI/achiral.chiro-langchain` once public)                     |
| Short provider description | Finds passages in a Chiro environment's event history by cue and returns them as Documents. |
| Capability flags           | (blank)                                                                                     |
| Confirmation               | The package is already published on npm.                                                    |

## Rows the automation should produce

```yaml
typescript:
  retrievers:
    - name: AchiralMemoryRetriever
      npm: "@achiral/chiro-langchain"
      docs_url: https://www.npmjs.com/package/@achiral/chiro-langchain
    - name: AchiralHistoryRetriever
      npm: "@achiral/chiro-langchain"
      docs_url: https://www.npmjs.com/package/@achiral/chiro-langchain
```

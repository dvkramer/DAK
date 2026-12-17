# Examples

Small runnable programs for every public API of `@dak/ai`, with the Promise version (`<name>.ts`) next to the
Effect version (`<name>.effect.ts`) wherever the API exists on both entry points. They import only public paths
(`@dak/ai`, `@dak/ai/effect`, `@dak/ai/providers`, `@dak/ai/apis`, `@dak/ai/testing`).

| Topic                    | Examples                                                                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [basics](basics)         | `text`, `generate`, `stream` and `collect`, conversations, finish reasons, raw events, the message model                                                                             |
| [tools](tools)           | `ai.loop`, tool calls you run yourself, Zod / Valibot / JSON Schema tools, freeform tools, async tools                                                                               |
| [media](media)           | images (and previews, and jobs), speech, transcription (and jobs), video (polled, streamed, jobs), embeddings, decisions, `Media` inputs and asset helpers, media `request` builders |
| [providers](providers)   | built-in providers and package paths, every provider and wire API, `Provider.make`, custom `Api.make`                                                                                |
| [errors](errors)         | the `reason` union, `isRetryable`, `retryAfterMs` and retries, incomplete answers                                                                                                    |
| [http](http)             | client and per-call middleware, timeouts in milliseconds and `Duration`s, `native` options, `http` overlays                                                                          |
| [websocket](websocket)   | a WebSocket pool with `closeIdleAfter` behind `AI.make({ webSocket })` / `WebSocket.Service`                                                                                         |
| [compaction](compaction) | `ai.compact` with the endpoint and the streamed checkpoint                                                                                                                           |
| [testing](testing)       | `TestLLM`, `TestAI` and `compileRequest`; a fake `fetch` for the Promise API                                                                                                         |

[`tutorial.ts`](tutorial.ts) is a longer walkthrough of the Effect API (`bun examples/tutorial.ts <example>`).

## Running

Each file runs on its own with the provider's key in the environment:

```sh
OPENAI_API_KEY=... bun examples/basics/text.ts
OPENAI_API_KEY=... bun examples/basics/text.effect.ts
```

## How they run in tests

[`test/examples.test.ts`](../test/examples.test.ts) runs every example offline against recorded HTTP and WebSocket
traffic in `test/fixtures/recordings/examples/<topic>/<name>.json`. The examples take their transport from one place:

- A Promise example exports `main(fetch?)` and builds its client with `const ai = AI.make({ fetch })`. With no
  argument that is the default `ai`; the test passes a `fetch` that answers from the cassette. The WebSocket example
  also takes a `connector`.
- An Effect example exports `program`, which needs `AI.Service`, and runs it with `AI.layerFetch` when started
  directly. The test provides `AI.layerWith(<recorded HttpClient>)` instead. An example that builds its own services
  exports `layer(base)` too.

The Promise and Effect versions of an example share one cassette, so they must send the same requests. Without a
cassette, and outside CI, the test records one live with the key from the environment. Media and transcription jobs
replay copies of `xai-video` and `assemblyai-transcription` recordings with the running polls dropped, so replay never
waits between polls; `errors/retry` starts with a hand-written 429.

## Snippets for docs

Mark the part of an example docs should show with `// #region <id>` and `// #endregion`; regions with the same id in
one file join, so a snippet can include the imports. Then:

- `bun script/examples.ts snippets` prints every region as JSON, keyed `<topic>/<file>#<id>` with its file and code,
  for the docs site to read.
- A block in `README.md` preceded by `<!-- example: <topic>/<file>#<id> -->` is that region;
  `bun script/examples.ts readme` refreshes them and the test fails when one is stale.

## Parity with `opencode-ai` (Rust)

Every Promise example here has a Rust twin in `packages/ai-rs/crates/opencode-ai/examples/<topic>_<name>.rs` with the
same `#region` ids and shared cassettes. Intentional differences:

- **TypeScript-only:** `testing/test-ai.effect.ts`, `testing/test-llm.effect.ts` (Effect-only test doubles), and
  `tutorial.ts` (interactive Effect walkthrough).
- **Rust-only:** 14 provider-focused examples (`providers_alibaba.rs`, `providers_amazon_bedrock.rs`,
  `providers_anthropic.rs`, `providers_anthropic_cache.rs`, `providers_anthropic_compatible.rs`,
  `providers_anthropic_pdf.rs`, `providers_azure.rs`, `providers_google.rs`, `providers_google_vertex.rs`,
  `providers_meta.rs`, `providers_minimax.rs`, `providers_moonshot.rs`, `providers_tier1_fleet.rs`, and
  `providers_zai.rs`) demonstrating typed Rust provider handles and per-provider option structs.

## Every export

Generated by `bun script/examples.ts audit` from the runtime exports of each public entry point and the methods of each
`ai`; type-only exports aren't listed. `bun script/examples.ts unused` prints the ones no example uses.

<!-- prettier-ignore-start -->
<!-- audit -->
| Export | Entry points | Promise examples | Effect examples | Coverage |
| --- | --- | --- | --- | --- |
| `AI` | `@dak/ai` `@dak/ai/effect` | [basics/conversation](basics/conversation.ts), [basics/generate](basics/generate.ts), [basics/outcomes](basics/outcomes.ts) and 36 more | [basics/conversation](basics/conversation.effect.ts), [basics/generate](basics/generate.effect.ts), [basics/messages](basics/messages.effect.ts) and 37 more | both |
| `AIError` | `@dak/ai` `@dak/ai/effect` | [errors/incomplete](errors/incomplete.ts), [errors/reasons](errors/reasons.ts), [errors/retry](errors/retry.ts) and 3 more | [providers/custom-api](providers/custom-api.effect.ts), [testing/test-llm](testing/test-llm.effect.ts) | both |
| `Api` | `@dak/ai` `@dak/ai/effect` | [providers/custom-api](providers/custom-api.ts) | [providers/custom-api](providers/custom-api.effect.ts) | both |
| `CompactionPart` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `EffortPart` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `Media` | `@dak/ai` `@dak/ai/effect` | [media/inputs](media/inputs.ts) | [media/inputs](media/inputs.effect.ts), [testing/test-ai](testing/test-ai.effect.ts) | both |
| `MediaPart` | `@dak/ai` `@dak/ai/effect` | — | — | not covered |
| `Message` | `@dak/ai` `@dak/ai/effect` | [basics/conversation](basics/conversation.ts), [basics/generate](basics/generate.ts), [basics/messages](basics/messages.ts) and 8 more | [basics/conversation](basics/conversation.effect.ts), [basics/generate](basics/generate.effect.ts), [basics/messages](basics/messages.effect.ts) and 9 more | both |
| `ModelID` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `Provider` | `@dak/ai` `@dak/ai/effect` | [providers/catalog](providers/catalog.ts), [providers/custom-api](providers/custom-api.ts), [providers/provider-make](providers/provider-make.ts) | [providers/catalog](providers/catalog.effect.ts), [providers/custom-api](providers/custom-api.effect.ts), [providers/provider-make](providers/provider-make.effect.ts) | both |
| `ProviderID` | `@dak/ai` `@dak/ai/effect` | — | [basics/messages](basics/messages.effect.ts) | Effect only |
| `ReasoningEfforts` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `ReasoningPart` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `Secret` | `@dak/ai` `@dak/ai/effect` | [providers/built-in](providers/built-in.ts) | [providers/built-in](providers/built-in.effect.ts) | both |
| `StreamEvent` | `@dak/ai` `@dak/ai/effect` | [providers/custom-api](providers/custom-api.ts) | [providers/custom-api](providers/custom-api.effect.ts), [testing/test-llm](testing/test-llm.effect.ts) | both |
| `SystemPart` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `TextPart` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `ToolCallPart` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `ToolDefinition` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `ToolEntry` | `@dak/ai` `@dak/ai/effect` | — | — | not covered |
| `ToolNamespace` | `@dak/ai` `@dak/ai/effect` | — | — | not covered |
| `ToolResultPart` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts) | [basics/messages](basics/messages.effect.ts) | both |
| `ToolResultValue` | `@dak/ai` `@dak/ai/effect` | — | — | not covered |
| `WebSocket` | `@dak/ai` `@dak/ai/effect` | [websocket/pool](websocket/pool.ts) | [websocket/pool](websocket/pool.effect.ts) | both |
| `ai` | `@dak/ai` `@dak/ai/effect` | [basics/messages](basics/messages.ts), [basics/stream](basics/stream.ts), [basics/text](basics/text.ts) and 7 more | [basics/conversation](basics/conversation.effect.ts), [basics/generate](basics/generate.effect.ts), [basics/messages](basics/messages.effect.ts) and 38 more | both |
| `isContextOverflow` | `@dak/ai` `@dak/ai/effect` | [errors/reasons](errors/reasons.ts) | [errors/reasons](errors/reasons.effect.ts) | both |
| `isRetryable` | `@dak/ai` `@dak/ai/effect` | [errors/reasons](errors/reasons.ts) | [errors/reasons](errors/reasons.effect.ts) | both |
| `tool` | `@dak/ai` `@dak/ai/effect` | [tools/async-tools](tools/async-tools.ts), [tools/bash-agent](tools/bash-agent.ts), [tools/freeform](tools/freeform.ts) and 3 more | [testing/test-llm](testing/test-llm.effect.ts), [tools/async-tools](tools/async-tools.effect.ts), [tools/bash-agent](tools/bash-agent.effect.ts) and 4 more | both |
| `ai.bytes` | `@dak/ai` `@dak/ai/effect` | [media/google-interactions-image](media/google-interactions-image.ts), [media/image](media/image.ts), [media/inputs](media/inputs.ts) and 1 more | [media/google-interactions-image](media/google-interactions-image.effect.ts), [media/image](media/image.effect.ts), [media/inputs](media/inputs.effect.ts) and 1 more | both |
| `ai.base64` | `@dak/ai` `@dak/ai/effect` | [media/inputs](media/inputs.ts) | [media/inputs](media/inputs.effect.ts) | both |
| `ai.dataUrl` | `@dak/ai` `@dak/ai/effect` | [media/inputs](media/inputs.ts) | [media/inputs](media/inputs.effect.ts) | both |
| `ai.chunks` | `@dak/ai` `@dak/ai/effect` | [media/inputs](media/inputs.ts) | [media/inputs](media/inputs.effect.ts) | both |
| `ai.materialize` | `@dak/ai` `@dak/ai/effect` | [media/inputs](media/inputs.ts), [media/video](media/video.ts) | [media/inputs](media/inputs.effect.ts), [media/video](media/video.effect.ts) | both |
| `ai.file` | `@dak/ai` `@dak/ai/effect` | [media/decisions](media/decisions.ts), [media/inputs](media/inputs.ts), [media/transcription-jobs](media/transcription-jobs.ts) and 1 more | [media/decisions](media/decisions.effect.ts), [media/inputs](media/inputs.effect.ts), [media/transcription-jobs](media/transcription-jobs.effect.ts) and 1 more | both |
| `ai.write` | `@dak/ai` `@dak/ai/effect` | [media/image](media/image.ts), [media/inputs](media/inputs.ts), [media/speech](media/speech.ts) and 1 more | [media/inputs](media/inputs.effect.ts) | both |
| `ai.request` | `@dak/ai` `@dak/ai/effect` | [basics/conversation](basics/conversation.ts), [basics/messages](basics/messages.ts), [basics/stream](basics/stream.ts) and 3 more | [basics/conversation](basics/conversation.effect.ts), [basics/messages](basics/messages.effect.ts), [basics/stream](basics/stream.effect.ts) and 4 more | both |
| `ai.generate` | `@dak/ai` `@dak/ai/effect` | [basics/conversation](basics/conversation.ts), [basics/generate](basics/generate.ts), [basics/outcomes](basics/outcomes.ts) and 6 more | [basics/conversation](basics/conversation.effect.ts), [basics/generate](basics/generate.effect.ts), [basics/outcomes](basics/outcomes.effect.ts) and 7 more | both |
| `ai.text` | `@dak/ai` `@dak/ai/effect` | [basics/text](basics/text.ts), [errors/incomplete](errors/incomplete.ts), [errors/reasons](errors/reasons.ts) and 9 more | [basics/text](basics/text.effect.ts), [errors/incomplete](errors/incomplete.effect.ts), [errors/reasons](errors/reasons.effect.ts) and 9 more | both |
| `ai.stream` | `@dak/ai` `@dak/ai/effect` | [basics/raw-events](basics/raw-events.ts), [basics/stream](basics/stream.ts) | [basics/raw-events](basics/raw-events.effect.ts), [basics/stream](basics/stream.effect.ts) | both |
| `ai.loop` | `@dak/ai` `@dak/ai/effect` | [tools/bash-agent](tools/bash-agent.ts), [tools/loop](tools/loop.ts), [tools/schemas](tools/schemas.ts) | [testing/test-llm](testing/test-llm.effect.ts), [tools/bash-agent](tools/bash-agent.effect.ts), [tools/loop](tools/loop.effect.ts) and 1 more | both |
| `ai.collect` | `@dak/ai` `@dak/ai/effect` | [basics/stream](basics/stream.ts), [tools/loop](tools/loop.ts), [tools/schemas](tools/schemas.ts) | [basics/stream](basics/stream.effect.ts), [testing/test-llm](testing/test-llm.effect.ts), [tools/bash-agent](tools/bash-agent.effect.ts) and 2 more | both |
| `ai.compact` | `@dak/ai` `@dak/ai/effect` | [compaction/checkpoint](compaction/checkpoint.ts), [compaction/endpoint](compaction/endpoint.ts) | [compaction/checkpoint](compaction/checkpoint.effect.ts), [compaction/endpoint](compaction/endpoint.effect.ts) | both |
| `ai.canCompact` | `@dak/ai` `@dak/ai/effect` | [compaction/endpoint](compaction/endpoint.ts) | [compaction/checkpoint](compaction/checkpoint.effect.ts) | both |
| `ai.image.request` | `@dak/ai` `@dak/ai/effect` | [media/requests](media/requests.ts) | [media/requests](media/requests.effect.ts) | both |
| `ai.image.generate` | `@dak/ai` `@dak/ai/effect` | [media/google-interactions-image](media/google-interactions-image.ts), [media/image](media/image.ts) | [media/google-interactions-image](media/google-interactions-image.effect.ts), [media/image](media/image.effect.ts), [testing/test-ai](testing/test-ai.effect.ts) | both |
| `ai.image.stream` | `@dak/ai` `@dak/ai/effect` | [media/image-stream](media/image-stream.ts) | [media/image-stream](media/image-stream.effect.ts) | both |
| `ai.image.start` | `@dak/ai` `@dak/ai/effect` | [media/image-jobs](media/image-jobs.ts) | [media/image-jobs](media/image-jobs.effect.ts) | both |
| `ai.image.status` | `@dak/ai` `@dak/ai/effect` | [media/image-jobs](media/image-jobs.ts) | [media/image-jobs](media/image-jobs.effect.ts) | both |
| `ai.image.result` | `@dak/ai` `@dak/ai/effect` | [media/image-jobs](media/image-jobs.ts) | [media/image-jobs](media/image-jobs.effect.ts) | both |
| `ai.image.cancel` | `@dak/ai` `@dak/ai/effect` | [media/image-jobs](media/image-jobs.ts) | [media/image-jobs](media/image-jobs.effect.ts) | both |
| `ai.decision.request` | `@dak/ai` `@dak/ai/effect` | [media/requests](media/requests.ts) | [media/requests](media/requests.effect.ts) | both |
| `ai.decision.generate` | `@dak/ai` `@dak/ai/effect` | [media/decisions](media/decisions.ts) | [media/decisions](media/decisions.effect.ts) | both |
| `ai.embedding.request` | `@dak/ai` `@dak/ai/effect` | [media/requests](media/requests.ts) | [media/requests](media/requests.effect.ts) | both |
| `ai.embedding.generate` | `@dak/ai` `@dak/ai/effect` | [media/embeddings](media/embeddings.ts) | [media/embeddings](media/embeddings.effect.ts) | both |
| `ai.video.request` | `@dak/ai` `@dak/ai/effect` | [media/requests](media/requests.ts) | [media/requests](media/requests.effect.ts) | both |
| `ai.video.generate` | `@dak/ai` `@dak/ai/effect` | [media/video](media/video.ts) | [media/video](media/video.effect.ts) | both |
| `ai.video.stream` | `@dak/ai` `@dak/ai/effect` | [media/video-stream](media/video-stream.ts) | [media/video-stream](media/video-stream.effect.ts) | both |
| `ai.video.start` | `@dak/ai` `@dak/ai/effect` | [media/video-jobs](media/video-jobs.ts) | [media/video-jobs](media/video-jobs.effect.ts) | both |
| `ai.video.status` | `@dak/ai` `@dak/ai/effect` | [media/video-jobs](media/video-jobs.ts) | [media/video-jobs](media/video-jobs.effect.ts) | both |
| `ai.video.result` | `@dak/ai` `@dak/ai/effect` | [media/video-jobs](media/video-jobs.ts) | [media/video-jobs](media/video-jobs.effect.ts) | both |
| `ai.video.cancel` | `@dak/ai` `@dak/ai/effect` | [media/video-jobs](media/video-jobs.ts) | [media/video-jobs](media/video-jobs.effect.ts) | both |
| `ai.speech.request` | `@dak/ai` `@dak/ai/effect` | [media/requests](media/requests.ts) | [media/requests](media/requests.effect.ts) | both |
| `ai.speech.generate` | `@dak/ai` `@dak/ai/effect` | [media/speech](media/speech.ts) | [media/speech](media/speech.effect.ts) | both |
| `ai.speech.stream` | `@dak/ai` `@dak/ai/effect` | [media/speech](media/speech.ts) | [media/speech](media/speech.effect.ts) | both |
| `ai.transcription.request` | `@dak/ai` `@dak/ai/effect` | [media/requests](media/requests.ts) | [media/requests](media/requests.effect.ts) | both |
| `ai.transcription.generate` | `@dak/ai` `@dak/ai/effect` | [media/transcription](media/transcription.ts) | [media/transcription](media/transcription.effect.ts) | both |
| `ai.transcription.stream` | `@dak/ai` `@dak/ai/effect` | [media/transcription](media/transcription.ts) | [media/transcription](media/transcription.effect.ts) | both |
| `ai.transcription.start` | `@dak/ai` `@dak/ai/effect` | [media/transcription-jobs](media/transcription-jobs.ts) | [media/transcription-jobs](media/transcription-jobs.effect.ts) | both |
| `ai.transcription.status` | `@dak/ai` `@dak/ai/effect` | [media/transcription-jobs](media/transcription-jobs.ts) | [media/transcription-jobs](media/transcription-jobs.effect.ts) | both |
| `ai.transcription.result` | `@dak/ai` `@dak/ai/effect` | [media/transcription-jobs](media/transcription-jobs.ts) | [media/transcription-jobs](media/transcription-jobs.effect.ts) | both |
| `ai.transcription.cancel` | `@dak/ai` `@dak/ai/effect` | [media/transcription-jobs](media/transcription-jobs.ts) | [media/transcription-jobs](media/transcription-jobs.effect.ts) | both |
| `AIErrorReason` | `@dak/ai/effect` | — | — | not covered |
| `AssistantMessage` | `@dak/ai/effect` | — | — | not covered |
| `CacheHint` | `@dak/ai/effect` | — | — | not covered |
| `CachePolicy` | `@dak/ai/effect` | — | — | not covered |
| `CachePolicyObject` | `@dak/ai/effect` | — | — | not covered |
| `CacheTTL` | `@dak/ai/effect` | — | — | not covered |
| `ChoiceAnswer` | `@dak/ai/effect` | — | — | not covered |
| `ChoiceQuestion` | `@dak/ai/effect` | — | — | not covered |
| `ChoiceValue` | `@dak/ai/effect` | — | — | not covered |
| `CompactionCheckpointResponse` | `@dak/ai/effect` | — | — | not covered |
| `CompactionResponse` | `@dak/ai/effect` | — | — | not covered |
| `ContentBlockID` | `@dak/ai/effect` | — | — | not covered |
| `ContentPart` | `@dak/ai/effect` | — | — | not covered |
| `DecisionAnswer` | `@dak/ai/effect` | — | — | not covered |
| `DecisionErrorAnswer` | `@dak/ai/effect` | — | — | not covered |
| `DecisionErrorReason` | `@dak/ai/effect` | — | — | not covered |
| `DecisionJsonPart` | `@dak/ai/effect` | — | — | not covered |
| `DecisionMediaPart` | `@dak/ai/effect` | — | — | not covered |
| `DecisionModelSchema` | `@dak/ai/effect` | — | — | not covered |
| `DecisionPart` | `@dak/ai/effect` | — | — | not covered |
| `DecisionQuestion` | `@dak/ai/effect` | — | — | not covered |
| `DecisionResponse` | `@dak/ai/effect` | — | — | not covered |
| `DecisionTextPart` | `@dak/ai/effect` | — | — | not covered |
| `EmbeddingModelSchema` | `@dak/ai/effect` | — | — | not covered |
| `EmbeddingResponse` | `@dak/ai/effect` | — | — | not covered |
| `EmbeddingValue` | `@dak/ai/effect` | — | — | not covered |
| `Finish` | `@dak/ai/effect` | — | — | not covered |
| `FinishDetails` | `@dak/ai/effect` | — | — | not covered |
| `FinishReason` | `@dak/ai/effect` | — | — | not covered |
| `Freeform` | `@dak/ai/effect` | — | — | not covered |
| `GenerationOptions` | `@dak/ai/effect` | — | — | not covered |
| `HttpContext` | `@dak/ai/effect` | — | — | not covered |
| `HttpRateLimitDetails` | `@dak/ai/effect` | — | — | not covered |
| `HttpTimeout` | `@dak/ai/effect` | — | — | not covered |
| `ImageAspectRatio` | `@dak/ai/effect` | — | — | not covered |
| `ImageEvent` | `@dak/ai/effect` | — | — | not covered |
| `ImageModelSchema` | `@dak/ai/effect` | — | — | not covered |
| `ImageResponse` | `@dak/ai/effect` | — | — | not covered |
| `JsonSchema` | `@dak/ai/effect` | — | — | not covered |
| `LanguageModelSchema` | `@dak/ai/effect` | — | — | not covered |
| `MediaEvent` | `@dak/ai/effect` | — | — | not covered |
| `MessageRole` | `@dak/ai/effect` | — | — | not covered |
| `NativeMetadata` | `@dak/ai/effect` | — | — | not covered |
| `NativeOptions` | `@dak/ai/effect` | — | — | not covered |
| `PartialResponse` | `@dak/ai/effect` | — | — | not covered |
| `PredicateAnswer` | `@dak/ai/effect` | — | — | not covered |
| `PredicateQuestion` | `@dak/ai/effect` | — | — | not covered |
| `RawEvent` | `@dak/ai/effect` | — | — | not covered |
| `ReasoningDelta` | `@dak/ai/effect` | — | — | not covered |
| `ReasoningEffort` | `@dak/ai/effect` | — | — | not covered |
| `ReasoningEnd` | `@dak/ai/effect` | — | — | not covered |
| `ReasoningStart` | `@dak/ai/effect` | — | — | not covered |
| `RequestEncoding` | `@dak/ai/effect` | — | — | not covered |
| `ResponseID` | `@dak/ai/effect` | — | — | not covered |
| `ScoreAnswer` | `@dak/ai/effect` | — | — | not covered |
| `ScoreQuestion` | `@dak/ai/effect` | — | — | not covered |
| `SpeechEvent` | `@dak/ai/effect` | — | — | not covered |
| `SpeechModelSchema` | `@dak/ai/effect` | — | — | not covered |
| `SpeechResponse` | `@dak/ai/effect` | — | — | not covered |
| `SpeechTimestamp` | `@dak/ai/effect` | — | — | not covered |
| `SpeechVoice` | `@dak/ai/effect` | — | — | not covered |
| `StepFinish` | `@dak/ai/effect` | — | — | not covered |
| `StepStart` | `@dak/ai/effect` | — | — | not covered |
| `SystemMessage` | `@dak/ai/effect` | — | — | not covered |
| `TextDelta` | `@dak/ai/effect` | — | — | not covered |
| `TextEnd` | `@dak/ai/effect` | — | — | not covered |
| `TextStart` | `@dak/ai/effect` | — | — | not covered |
| `TimeoutScope` | `@dak/ai/effect` | — | — | not covered |
| `ToolCall` | `@dak/ai/effect` | — | — | not covered |
| `ToolCallID` | `@dak/ai/effect` | — | — | not covered |
| `ToolChanges` | `@dak/ai/effect` | — | — | not covered |
| `ToolChoice` | `@dak/ai/effect` | — | — | not covered |
| `ToolFailure` | `@dak/ai/effect` | — | [tools/bash-agent](tools/bash-agent.effect.ts) | Effect only |
| `ToolInputDelta` | `@dak/ai/effect` | — | — | not covered |
| `ToolInputEnd` | `@dak/ai/effect` | — | — | not covered |
| `ToolInputError` | `@dak/ai/effect` | — | — | not covered |
| `ToolInputStart` | `@dak/ai/effect` | — | — | not covered |
| `ToolMessage` | `@dak/ai/effect` | — | — | not covered |
| `ToolResult` | `@dak/ai/effect` | — | — | not covered |
| `ToolRuntime` | `@dak/ai/effect` | — | — | not covered |
| `TranscriptionEvent` | `@dak/ai/effect` | — | — | not covered |
| `TranscriptionModelSchema` | `@dak/ai/effect` | — | — | not covered |
| `TranscriptionResponse` | `@dak/ai/effect` | — | — | not covered |
| `TranscriptionSegment` | `@dak/ai/effect` | — | — | not covered |
| `TranscriptionTimestamps` | `@dak/ai/effect` | — | — | not covered |
| `TranscriptionWord` | `@dak/ai/effect` | — | — | not covered |
| `TransportOperation` | `@dak/ai/effect` | — | — | not covered |
| `TransportType` | `@dak/ai/effect` | — | — | not covered |
| `Usage` | `@dak/ai/effect` | — | — | not covered |
| `UserMessage` | `@dak/ai/effect` | — | — | not covered |
| `VideoAspectRatio` | `@dak/ai/effect` | — | — | not covered |
| `VideoEvent` | `@dak/ai/effect` | — | — | not covered |
| `VideoModelSchema` | `@dak/ai/effect` | — | — | not covered |
| `VideoResponse` | `@dak/ai/effect` | — | — | not covered |
| `Test` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `TestAI` | `@dak/ai/testing` | — | [testing/test-ai](testing/test-ai.effect.ts) | Effect only |
| `TestLLM` | `@dak/ai/testing` | — | [testing/test-ai](testing/test-ai.effect.ts), [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `compileRequest` | `@dak/ai/testing` | — | [testing/test-ai](testing/test-ai.effect.ts) | Effect only |
| `complete` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `failAfter` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `hangAfter` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `layer` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `stop` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `text` | `@dak/ai/testing` | — | [testing/test-ai](testing/test-ai.effect.ts), [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `textWithUsage` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `toolCall` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `toolCalls` | `@dak/ai/testing` | — | [testing/test-llm](testing/test-llm.effect.ts) | Effect only |
| `ChatCompletions` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts), [providers/provider-make](providers/provider-make.ts) | [providers/catalog](providers/catalog.effect.ts), [providers/provider-make](providers/provider-make.effect.ts) | both |
| `CohereChat` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `Converse` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `Gemini` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `Interactions` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `Messages` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `MistralChat` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `OpenAIEmbeddings` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `OpenAIImages` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `Responses` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `SystemOne` | `@dak/ai/apis` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `Extraction` | `@dak/ai/experimental` | — | — | not covered |
| `ExtractionResponse` | `@dak/ai/experimental` | — | — | not covered |
| `Realtime` | `@dak/ai/experimental` | — | — | not covered |
| `cloudflareWorkersAIExtractionModel` | `@dak/ai/experimental` | — | — | not covered |
| `alibaba` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `amazonBedrock` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `anthropic` | `@dak/ai/providers` | [providers/built-in](providers/built-in.ts), [tools/bash-agent](tools/bash-agent.ts) | [providers/built-in](providers/built-in.effect.ts), [tools/bash-agent](tools/bash-agent.effect.ts) | both |
| `anthropicCompatible` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `assemblyai` | `@dak/ai/providers` | [media/requests](media/requests.ts), [media/transcription-jobs](media/transcription-jobs.ts) | [media/requests](media/requests.effect.ts), [media/transcription-jobs](media/transcription-jobs.effect.ts) | both |
| `azure` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `baseten` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `byteplus` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `cartesia` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `cerebras` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `cloudflareAIGateway` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `cloudflareWorkersAI` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `cohere` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `deepgram` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `deepinfra` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `deepseek` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `digitalocean` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `elevenlabs` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `fireworks` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `google` | `@dak/ai/providers` | [media/google-interactions-image](media/google-interactions-image.ts), [providers/built-in](providers/built-in.ts) | [media/google-interactions-image](media/google-interactions-image.effect.ts), [providers/built-in](providers/built-in.effect.ts) | both |
| `googleVertex` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `groq` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `meta` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `minimax` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `mistral` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `moonshot` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `openai` | `@dak/ai/providers` | [basics/conversation](basics/conversation.ts), [basics/generate](basics/generate.ts), [basics/messages](basics/messages.ts) and 29 more | [basics/conversation](basics/conversation.effect.ts), [basics/generate](basics/generate.effect.ts), [basics/messages](basics/messages.effect.ts) and 30 more | both |
| `openaiCompatible` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `opencode` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `openrouter` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `togetherai` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `typesafeAI` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `venice` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `vercelAIGateway` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `volcengine` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `xai` | `@dak/ai/providers` | [media/requests](media/requests.ts), [media/video-jobs](media/video-jobs.ts), [media/video-stream](media/video-stream.ts) and 1 more | [media/requests](media/requests.effect.ts), [media/video-jobs](media/video-jobs.effect.ts), [media/video-stream](media/video-stream.effect.ts) and 1 more | both |
| `zai` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
| `zaiCodingPlan` | `@dak/ai/providers` | [providers/catalog](providers/catalog.ts) | [providers/catalog](providers/catalog.effect.ts) | both |
<!-- /audit -->
<!-- prettier-ignore-end -->

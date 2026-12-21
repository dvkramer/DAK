# DAK Free gateway

DAK Free is a text and local function-tool gateway hosted in its own Vercel project. The DAK client only needs the stable OpenAI-compatible model name `dak-free`.

## Operate

1. Use an unbilled Gemini API project dedicated to DAK. Keep the key in the Vercel production secret `GEMINI_API_KEY`. Keep Cloud Billing disconnected.
2. Configure Vercel WAF to rate-limit POST requests to both `/v1/chat/completions` and `/api/chat/completions`. Set `DAK_FREE_ENABLED=true` after verifying the service.
3. Require users to confirm they are eligible adult US developers and accept the data notice before sending chat. Prompts and source code pass via Vercel to Google's unpaid API. Google may use requests and outputs to improve products, and human reviewers may process them. Avoid personal, confidential, and sensitive data. See [Gemini API terms](https://ai.google.dev/gemini-api/terms).
4. Check the project's [actual limits and usage in AI Studio](https://aistudio.google.com/rate-limit). RPM, input TPM, and RPD apply per project, can vary by model and tier, and are shared by all DAK Free users. Google resets RPD at midnight Pacific. See [Google's quota documentation](https://aistudio.google.com/docs/rate-limits).

## Model ranking

Catalog reviewed December 20, 2026. Each endpoint below has a documented Free Tier for text input and output. The ladder uses Artificial Analysis Intelligence Index **comparisons from the same evaluation snapshot**. Each table row is a separate comparison. The raw scores should not be compared across rows because the index methodology changed.

| Stronger → weaker | Published comparison |
| --- | --- |
| Gemini Helium → Gemini Hydrogen | 55 vs 50, both xhigh, on [Intelligence Index v5.1](https://artificialanalysis.ai/articles/gemini-helium) |
| Gemini Hydrogen → Gemini 3.8 Flash | 51 vs 31 in the [Hydrogen launch coverage reporting Artificial Analysis’s contemporary scores](https://venturebeat.com/ai/google-launches-gemini-4-hydrogen-a-faster-smarter-pricier-flash-successor) |
| Gemini 3.8 Flash → Gemini 3.6 Flash | 59 vs 52, both high, in [Artificial Analysis’s September benchmark](https://artificialanalysis.ai/articles/gemini-3-8-flash) |
| Gemini 3.6 Flash → Gemini 3.5 Flash-Lite → Gemini 3.1 Flash-Lite | 50, 36, and 25 in [Artificial Analysis’s Flash/Flash-Lite launch benchmark](https://artificialanalysis.ai/articles/gemini-3-6-flash-3-5-flash-lite-halving-time) |

Google’s free pricing: [Helium](https://aistudio.google.com/docs/pricing#gemini-helium), [Hydrogen](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen), [3.8 Flash](https://aistudio.google.com/docs/models/gemini-3.8-flash#pricing), [3.6 Flash](https://aistudio.google.com/docs/pricing#gemini-3.6-flash), [3.5 Flash-Lite](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite), [3.1 Flash-Lite](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite).

Google lists a [May 7, 2027 shutdown for 3.1 Flash-Lite](https://aistudio.google.com/docs/deprecations#gemini-3-models). Update `lib/routing.js` before then so the lowest tier still works. Check free access, supported thinking levels, replacement routing, and comparable AA benchmark results when adjusting the ladder. Aliases Google routes to the same model and legacy-only endpoints (such as 2.5 Flash-Lite for projects with prior 2.5 usage) do not add independent candidates.

## Client protocol

Set the OpenAI-compatible base URL to `https://dak-free.vercel.app/v1` and send `X-DAK-Free-Consent: 2026-12-20` only after affirmative consent. The user's API key is neither needed nor forwarded.

- `GET /v1/models` lists the stable `dak-free` alias.
- `GET /v1/routing` lists the current ladder, available effort settings, default preference, and each tier's model candidates.
- `X-DAK-Free-Tier` accepts `0` (lightest) to `4` (strongest, default). The requested tier is a ceiling. Fallback walks down the ladder on 429 or a model outage. Gemini 3.6 Flash provides an additional fallback at tier 2. Models in cooldown are retried after their provider's Retry-After interval where supplied.
- `X-DAK-Free-Effort` accepts `minimal`, `low`, `medium` (default), `high`, `xhigh`. It overrides the OpenAI `reasoning_effort` field and is clamped to the chosen model's [supported levels](https://aistudio.google.com/docs/thinking#thinking-levels).
- The actual model is in the OpenAI completion `model` field in JSON and SSE. The headers `X-DAK-Model-Used`, `X-DAK-Effort-Used`, and `X-DAK-Fallback` describe routing. The gateway preserves [opaque Gemini thought signatures as returned](https://aistudio.google.com/docs/thought-signatures?generate-content=true#openai). Switching model may discard internal reasoning state upstream, but visible conversation and tool results remain available. An interrupted SSE response is never replayed after streaming begins.
- When all acceptable models hit quota, the gateway returns `429` with `Retry-After`. DAK should offer retry or the user's own provider. DAK Free is the suggested default after consent when no user provider is configured.

## Verify

`npm test` covers eligibility checks, validation, routing, cooldowns, effort mapping, and streaming. The Vercel build also runs `node scripts/live-smoke.mjs`. It verifies the actual project key reaches each candidate that has quota and requires at least one live streamed tool call and follow-up. When quota permits, it also verifies a live cross-model follow-up after a simulated 429. The test uses only synthetic input and prints model names and status codes.

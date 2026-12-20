# DAK Free gateway

Standalone Vercel Node.js service. The DAK package pipeline is unaffected.

## Before enabling

1. Create a dedicated **unbilled Gemini API project for DAK** in Google AI Studio. Do not attach a paid billing account. Set `GEMINI_API_KEY` as a Vercel production Secret.
2. Set `DAK_GEMINI_MODEL` to an eligible free model (default `gemini-3.5-flash-lite`). Verify your project's actual quota; model availability varies.
3. Configure a Vercel WAF rate-limit rule for POST /v1/chat/completions and /api/chat/completions, per IP. Google's unbilled project quota limits global consumption. Do not expose a paid project through this anonymous endpoint.
4. Verify the restrictions and live tool-call and streaming requests in preview; set `DAK_FREE_ENABLED=true` only when ready.
5. Free service is initially US-only for adult developers. Before a user enables it, DAK must disclose that prompts and source code pass through Vercel to Gemini unpaid services, Google may use prompts and outputs to improve products and human reviewers may process them; do not send personal, confidential or sensitive data. Require affirmative acceptance of the applicable Google API terms and data notice. Provide separate BYOK providers unaffected by the gateway.

## Client endpoint

Use OpenAI-compatible base URL `https://<deployment>/v1`, model `dak-free`, and header `X-DAK-Free-Consent: 2026-12-20` **only after affirmative consent**. The client does not need a Gemini API key, and must never ship a provider secret. The alias is stable; selected Gemini model is a server-side configuration. This initial text-only service supports function tools and SSE streams. It deliberately excludes paid grounding and arbitrary upstream endpoints. A quota exhaustion response should offer BYOK or retry, not silently switch to a paid service.

Do not set this as a mandatory system-level model: it should be a suggested default once the user consents, and explicit user-selected providers must take precedence.

## Tests

`npm test` checks request validation, forwarding, server-side credentials, model selection, region/consent, quota errors, and unavailable configuration. Tests mock the upstream API; real Gemini streaming and function calls must be validated after credentials are configured.

See [Google Gemini API terms](https://ai.google.dev/gemini-api/terms).

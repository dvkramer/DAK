import {candidates, effortFor, preferences, routingMetadata} from "./routing.js";
import {labelCompletion, primeStream, untilAbort} from "./response.js";

const UPSTREAM = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
export const MODEL_ID = "dak-free";
const MAX_BODY = 1_500_000;
const MAX_OUTPUT = {minimal:8192, low:8192, medium:8192, high:16384, xhigh:32768};
const RETRYABLE = new Set([408, 404, 429, 500, 502, 503, 504]);
const CONSENT = "2026-12-20";
const HEADERS = { "cache-control": "no-store", "x-content-type-options": "nosniff" };
const STARTUP = {minimal:15_000, low:15_000, medium:22_000, high:32_000, xhigh:40_000};

function json(value, status = 200, headers = {}) {
  return Response.json(value, {status, headers: {...HEADERS, ...headers}});
}
function error(status, message, code, headers = {}) {
  // The router already attempts every eligible available model. A client's
  // automatic retries (especially long quota resets) must not restart that loop.
  return json({error: {message, type: "dak_free_error", code}}, status, {"x-should-retry":"false", ...headers});
}
function settings(env) {
  return {
    key: env.GEMINI_API_KEY,
    enabled: env.DAK_FREE_ENABLED === "true",
    configured: Boolean(env.GEMINI_API_KEY)
  };
}
async function readJson(req) {
  if (!req.body) throw new Error("invalid");
  const reader = req.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) { await reader.cancel(); throw new RangeError("large"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
const allowed = new Set(["messages","tools","tool_choice","temperature","top_p","stop","stream","stream_options","response_format","parallel_tool_calls"]);
function payload(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value.model !== MODEL_ID || !Array.isArray(value.messages) || !value.messages.length) throw new Error("model");
  if (value.n !== undefined && value.n !== 1) throw new Error("n");
  if (value.tools !== undefined && (!Array.isArray(value.tools) || value.tools.some(t => t?.type !== "function" || !t.function?.name))) throw new Error("tools");
  for (const m of value.messages) {
    if (!m || typeof m !== "object" || !["system","developer","user","assistant","tool"].includes(m.role)) throw new Error("messages");
    if (Array.isArray(m.content) && m.content.some(part => part?.type !== "text")) throw new Error("text_only");
    if (m.content != null && typeof m.content !== "string" && !Array.isArray(m.content)) throw new Error("messages");
  }
  const output = value.max_completion_tokens ?? value.max_tokens;
  if (output !== undefined && (!Number.isInteger(output) || output <= 0)) throw new Error("tokens");
  // Block extra_body and all server-side Google tools; only local function declarations are permitted.
  const out = Object.fromEntries(Object.entries(value).filter(([key]) => allowed.has(key)));
  return {output, body:out};
}

function retrySeconds(header, now, fallback) {
  if (!header) return fallback;
  const seconds = /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - now) / 1000;
  return Number.isFinite(seconds) ? Math.max(1, Math.ceil(seconds)) : fallback;
}
export function makeHandler({env=process.env, fetcher=fetch, now=Date.now,
  startup=STARTUP, startupBudgetMs=120_000, streamIdleMs=50_000, totalMs=240_000} = {}) {
  // Cooldown is local to a warm function. Google's project limits stay authoritative.
  const cooldowns = new Map();
  return async function handler(req) {
    const {pathname} = new URL(req.url);
    const cfg = settings(env);
    if (req.method === "GET" && ["/health", "/api/health"].includes(pathname)) {
      return json({service:"DAK Free", ready:cfg.enabled && cfg.configured, model:MODEL_ID, consentVersion:CONSENT});
    }
    if (req.method === "GET" && ["/v1/models", "/api/models"].includes(pathname)) {
      return json({object:"list", data:cfg.enabled && cfg.configured ? [{id:MODEL_ID, object:"model", owned_by:"dak"}] : []});
    }
    if (req.method === "GET" && ["/v1/routing", "/api/routing"].includes(pathname)) {
      return json(routingMetadata(cfg.enabled && cfg.configured));
    }
    if (!["/v1/chat/completions", "/api/chat/completions"].includes(pathname)) return error(404,"Unknown endpoint.","not_found");
    if (req.method !== "POST") return error(405,"Use POST.","method_not_allowed");
    if (!cfg.enabled || !cfg.configured) return error(503,"DAK Free is temporarily unavailable. Connect your own provider in DAK.","unavailable");
    // Initial service is limited to US adult developers who affirm the free-tier notice.
    // Vercel injects the country header at its edge; unknown locations fail closed.
    if (req.headers.get("x-vercel-ip-country") !== "US") return error(403,"DAK Free is currently available only to eligible US developers.","region");
    if (req.headers.get("x-dak-free-consent") !== CONSENT) return error(403,"Confirm you are an adult developer and accept the DAK Free data notice before sending requests.","consent_required");
    if (!(req.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) return error(415,"Use application/json.","content_type");
    let value;
    try { value = await readJson(req); }
    catch(e) {return e instanceof RangeError ? error(413,"The request is too large.","payload_too_large") : error(400,"Invalid JSON request.","invalid_json");}
    let request;
    let preference;
    try { request = payload(value); }
    catch { return error(400, "Use the dak-free model with text messages and optional function tools.", "invalid_request"); }
    try { preference = preferences(req.headers, value.reasoning_effort); }
    catch { return error(400, "Use a DAK Free tier from 0 to 4 and a supported reasoning effort.", "invalid_preference"); }

    const models = candidates(preference.tier);
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(totalMs)]);
    const started = performance.now();
    let quotaReset = Infinity;
    for (const [index, model] of models.entries()) {
      if (signal.aborted) break;
      const remaining = startupBudgetMs - (performance.now() - started);
      if (remaining <= 0) break;
      const time = now();
      const prior = cooldowns.get(model.id);
      if (prior?.until > time) {
        if (prior.status === 429) quotaReset = Math.min(quotaReset, prior.until);
        continue;
      }
      cooldowns.delete(model.id);

      const effort = effortFor(model, preference.effort);
      const cap = MAX_OUTPUT[effort];
      const body = {...request.body, model:model.id, n:1, reasoning_effort:effort, max_tokens:Math.min(request.output ?? cap, cap)};
      let response;
      // Reserve part of the budget for lower candidates; a single silent model
      // must not consume the whole routing deadline. Once selected, its stream
      // gets the separate request-wide and idle limits instead.
      const attempt = new AbortController();
      const attemptSignal = AbortSignal.any([signal, attempt.signal]);
      const deadline = Math.max(1, Math.min(startup[effort], remaining / (models.length - index)));
      const timer = setTimeout(() => attempt.abort(new Error("Model startup deadline")), deadline);
      try {
        response = await untilAbort(fetcher(UPSTREAM, {
          method:"POST",
          headers:{authorization:"Bearer "+cfg.key, "content-type":"application/json", accept:body.stream ? "text/event-stream" : "application/json"},
          body:JSON.stringify(body), redirect:"error", signal:attemptSignal,
        }), attemptSignal);
        if (response.ok) {
          const headers = {
            ...HEADERS, "x-dak-model-used":model.id, "x-dak-effort-used":effort,
            "x-dak-tier-requested":String(preference.tier), "x-dak-fallback":String(model.id !== models[0].id),
          };
          const completion = await untilAbort(labelCompletion(response, body.stream, model.id, headers), attemptSignal);
          if (completion) return body.stream ? await primeStream(completion, attemptSignal, streamIdleMs) : completion;
          attempt.abort();
          cooldowns.set(model.id, {status:503, until:now() + 5000});
          continue;
        }
      } catch {
        // Record only operational status; never log prompts, upstream messages,
        // conversation history, or credentials.
        if (!signal.aborted) console.info(`DAK route ${model.id}: ${attempt.signal.aborted ? "startup_timeout" : "transport_error"}`);
        attempt.abort();
        cooldowns.set(model.id, {status:503, until:now() + 5000});
        continue;
      } finally { clearTimeout(timer); }
      void response.body?.cancel().catch(() => {});
      if (!RETRYABLE.has(response.status)) {
        return response.status === 400
          ? error(400, "Gemini rejected this request. Try a shorter conversation or another provider.", "upstream_invalid_request")
          : error(503, "DAK Free is temporarily unavailable. Try a different provider.", "upstream_unavailable");
      }
      const delay = response.status === 429 ? 30 : response.status === 404 ? 300 : 5;
      const until = now() + retrySeconds(response.headers.get("retry-after"), time, delay) * 1000;
      cooldowns.set(model.id, {status:response.status, until});
      if (response.status === 429) quotaReset = Math.min(quotaReset, until);
    }
    if (Number.isFinite(quotaReset)) {
      return error(429, "DAK Free reached the shared Gemini quota for your selected tier. Try later or connect your own provider.",
        "quota_exhausted", {"retry-after":String(Math.max(1, Math.ceil((quotaReset - now()) / 1000)))});
    }
    return error(503, "DAK Free is temporarily unavailable. Try a different provider.", "upstream_unavailable");
  };
}

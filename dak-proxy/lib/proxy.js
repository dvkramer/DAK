const UPSTREAM = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
export const MODEL_ID = "dak-free";
const FREE_MODELS = new Set(["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-helium"]);
const MAX_BODY = 1_500_000;
const MAX_OUTPUT = 8192;
const CONSENT = "2026-12-20";
const HEADERS = { "cache-control": "no-store", "x-content-type-options": "nosniff" };

function json(value, status = 200, headers = {}) {
  return Response.json(value, {status, headers: {...HEADERS, ...headers}});
}
function error(status, message, code, headers = {}) {
  return json({error: {message, type: "dak_free_error", code}}, status, headers);
}
function settings(env) {
  const model = env.DAK_GEMINI_MODEL || "gemini-3.5-flash-lite";
  return {
    model,
    key: env.GEMINI_API_KEY,
    enabled: env.DAK_FREE_ENABLED === "true",
    configured: Boolean(env.GEMINI_API_KEY) && FREE_MODELS.has(model)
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
const allowed = new Set(["messages","tools","tool_choice","temperature","top_p","stop","stream","stream_options","response_format","parallel_tool_calls","reasoning_effort","max_tokens","max_completion_tokens","n"]);
function payload(value, model) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value.model !== MODEL_ID || !Array.isArray(value.messages) || !value.messages.length) throw new Error("model");
  if (value.n !== undefined && value.n !== 1) throw new Error("n");
  if (value.tools !== undefined && (!Array.isArray(value.tools) || value.tools.some(t => t?.type !== "function" || !t.function?.name))) throw new Error("tools");
  for (const m of value.messages) {
    if (!m || typeof m !== "object" || !["system","developer","user","assistant","tool"].includes(m.role)) throw new Error("messages");
    if (Array.isArray(m.content) && m.content.some(part => part?.type !== "text")) throw new Error("text_only");
    if (m.content != null && typeof m.content !== "string" && !Array.isArray(m.content)) throw new Error("messages");
  }
  const output = value.max_completion_tokens ?? value.max_tokens ?? MAX_OUTPUT;
  if (!Number.isInteger(output) || output <= 0) throw new Error("tokens");
  // Block extra_body and all server-side Google tools; only local function declarations are permitted.
  const out = Object.fromEntries(Object.entries(value).filter(([key]) => allowed.has(key)));
  delete out.max_completion_tokens;
  out.model = model; out.n = 1; out.max_tokens = Math.min(output, MAX_OUTPUT);
  if (out.reasoning_effort === "xhigh" || out.reasoning_effort === "high") out.reasoning_effort = "medium";
  return out;
}
export function makeHandler({env=process.env, fetcher=fetch} = {}) {
  return async function handler(req) {
    const {pathname} = new URL(req.url);
    const cfg = settings(env);
    if (req.method === "GET" && ["/health", "/api/health"].includes(pathname)) {
      return json({service:"DAK Free", ready:cfg.enabled && cfg.configured, model:MODEL_ID, consentVersion:CONSENT});
    }
    if (req.method === "GET" && ["/v1/models", "/api/models"].includes(pathname)) {
      return json({object:"list", data:cfg.enabled && cfg.configured ? [{id:MODEL_ID, object:"model", owned_by:"dak"}] : []});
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
    let body;
    try { body = payload(value, cfg.model); }
    catch { return error(400,"Use the dak-free model with text messages and optional function tools.","invalid_request"); }
    try {
      const response = await fetcher(UPSTREAM, {
        method:"POST", headers:{"authorization":"Bearer "+cfg.key,"content-type":"application/json","accept":body.stream ? "text/event-stream":"application/json"},
        body:JSON.stringify(body), redirect:"error", signal:AbortSignal.any([req.signal,AbortSignal.timeout(240_000)])
      });
      if (!response.ok) {
        await response.body?.cancel();
        if (response.status === 429) return error(429,"The shared free Gemini quota is exhausted. Try later or connect your own provider.","quota_exhausted",{"retry-after":"60"});
        if (response.status === 400) return error(400,"Gemini rejected this request. Try a shorter conversation or another provider.","upstream_invalid_request");
        return error(503,"DAK Free is temporarily unavailable. Try a different provider.","upstream_unavailable");
      }
      const type = response.headers.get("content-type") || "";
      if (!type.includes(body.stream ? "text/event-stream" : "application/json")) { await response.body?.cancel(); return error(502,"Invalid upstream response.","upstream_protocol"); }
      return new Response(response.body,{status:200,headers:{...HEADERS,"content-type":type}});
    } catch {
      // Never log request bodies, provider headers or credentials.
      console.error("DAK Free upstream request failed");
      return error(503,"DAK Free is temporarily unavailable.","upstream_unavailable");
    }
  };
}

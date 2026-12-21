import assert from "node:assert/strict";
import {makeHandler} from "../lib/proxy.js";
import {MODELS} from "../lib/routing.js";

if (!process.env.GEMINI_API_KEY) {
  if (process.env.DAK_FREE_ENABLED === "true") throw new Error("Configured DAK Free is missing its server key");
  console.log("DAK Free live verification skipped: no configured key");
  process.exit(0);
}

const env = {...process.env, DAK_FREE_ENABLED:"true"};
const tools = [{
  type:"function",
  function:{name:"get_test_value", description:"Returns the fixed test value.", parameters:{type:"object",properties:{},required:[]}},
}];
const prompt = {role:"user",content:"Call get_test_value. Then print its exact result with no other text."};
const base = {model:"dak-free",max_tokens:2048,tools};

function targetedHandler(target, skippedStatus = 404) {
  // The target uses the real API. Inject statuses before calling Google for
  // the other models so every candidate is verified separately with one call.
  let upstreamStatus;
  const handler = makeHandler({env, fetcher:async (url, options) => {
    if (JSON.parse(options.body).model !== target) return new Response(null, {status:skippedStatus});
    const signal = AbortSignal.any([options.signal, AbortSignal.timeout(45_000)]);
    try {
      const response = await fetch(url, {...options, signal});
      upstreamStatus = response.status;
      return response;
    } catch (error) {
      upstreamStatus = 0; // Transport or startup failure, never print the exception.
      throw error;
    }
  }});
  return {handler, status:() => upstreamStatus};
}

async function request(targeted, model, body) {
  const response = await targeted.handler(new Request("https://dak.invalid/v1/chat/completions", {
    method:"POST",
    headers:{
      "content-type":"application/json","x-vercel-ip-country":"US",
      "x-dak-free-consent":"2026-12-20","x-dak-free-effort":"low",
    },
    body:JSON.stringify({...base,...body}),
  }));
  if (!response.ok) {
    const failure = await response.json().catch(() => ({}));
    const upstream = targeted.status();
    const error = new Error("DAK Free live test " + model + " returned " + response.status +
      " (" + (failure.error?.code ?? "unknown") + "), Google HTTP " + (upstream ?? "unreachable"));
    error.upstreamStatus = upstream === 200 && failure.error?.code === "upstream_unavailable" ? 0 : upstream;
    throw error;
  }
  assert.equal(response.headers.get("x-dak-model-used"), model);
  return response;
}

async function probeStream(model) {
  const response = await request(targetedHandler(model), model, {
    messages:[prompt], tool_choice:{type:"function",function:{name:"get_test_value"}},
    stream:true, stream_options:{include_usage:true},
  });
  assert.match(response.headers.get("content-type") ?? "", /text\/event-stream/);
  const frames = (await response.text()).split(/\r?\n\r?\n/).filter(Boolean)
    .map(event => event.split(/\r?\n/).filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart()).join("\n"))
    .filter(Boolean);
  assert.equal(frames.at(-1), "[DONE]", "SSE stream did not complete");
  const tool = {type:"function",function:{name:"",arguments:""}};
  for (const event of frames.slice(0,-1).map(frame => JSON.parse(frame))) {
    if (!Array.isArray(event.choices)) continue;
    assert.ok(event.model?.startsWith(model), "SSE completion model mismatch for " + model);
    for (const item of event.choices[0]?.delta?.tool_calls ?? []) {
      if ((item.index ?? 0) !== 0) continue;
      if (item.id) tool.id = item.id;
      if (item.function?.name) tool.function.name += item.function.name;
      if (item.function?.arguments) tool.function.arguments += item.function.arguments;
      if (item.extra_content) tool.extra_content = item.extra_content;
    }
  }
  assert.equal(tool.function.name, "get_test_value", "Streamed function call missing for " + model);
  assert.ok(tool.id, "Missing tool call ID for " + model);
  assert.ok(tool.function.arguments, "Missing tool call args for " + model);
  console.log("DAK Free Gemini live candidate passed: " + model);
  return tool;
}

const unavailable = new Set([0, 408, 429, 500, 502, 503, 504]);
const toolsByModel = new Map();
for (const model of MODELS) {
  try { toolsByModel.set(model.id, await probeStream(model.id)); }
  catch (error) {
    if (!unavailable.has(error.upstreamStatus)) throw error;
    console.log("DAK Free candidate temporarily unavailable (Google HTTP " + error.upstreamStatus + "): " + model.id);
  }
}

async function follow(target, tool) {
  const response = await request(targetedHandler(target, 429), target, {
    messages:[
      prompt,
      {role:"assistant",content:null,tool_calls:[tool]},
      {role:"tool",tool_call_id:tool.id,content:"DAK_OK"},
    ],
    tool_choice:"none",
  });
  assert.equal(response.headers.get("x-dak-fallback"), String(target !== MODELS[0].id));
  const answer = await response.json();
  assert.ok(answer.model?.startsWith(target), "JSON completion model mismatch for " + target);
  assert.ok(/DAK_OK/i.test(answer.choices?.[0]?.message?.content ?? ""), "Function result not consumed on " + target);
}

let verifiedModel;
for (const [model, tool] of toolsByModel) {
  try { await follow(model, tool); verifiedModel = model; break; }
  catch (error) {
    if (!unavailable.has(error.upstreamStatus)) throw error;
    console.log("DAK Free tool follow-up temporarily unavailable (Google HTTP " + error.upstreamStatus + "): " + model);
  }
}
assert.ok(verifiedModel, "DAK Free needs one live streamed tool call and follow-up; all candidates exhausted");

let crossModel;
for (const model of toolsByModel.keys()) {
  if (model === verifiedModel) continue;
  try { await follow(model, toolsByModel.get(verifiedModel)); crossModel = model; break; }
  catch (error) {
    if (!unavailable.has(error.upstreamStatus)) throw error;
    console.log("DAK Free cross-model follow-up temporarily unavailable (Google HTTP " + error.upstreamStatus + "): " + model);
  }
}
console.log("DAK Free LIVE SMOKE PASSED: " + toolsByModel.size + "/" + MODELS.length +
  " Gemini streams, real tool round trip with " + verifiedModel +
  (crossModel ? ", cross-model fallback to " + crossModel : ", cross-model check temporarily unavailable"));

// Regression for a real desktop session: first answer works but the next
// message remains in Working. Use the real router, not targeted model mocks.
const conversationHandler = makeHandler({env});
async function conversationalTurn(messages) {
  const response = await conversationHandler(new Request("https://dak.invalid/v1/chat/completions", {
    method:"POST",
    headers:{"content-type":"application/json","x-vercel-ip-country":"US",
      "x-dak-free-consent":"2026-12-20","x-dak-free-effort":"low"},
    body:JSON.stringify({model:"dak-free",messages,stream:true,max_tokens:512}),
  }));
  assert.equal(response.status, 200, "Live conversation turn failed");
  const model = response.headers.get("x-dak-model-used");
  assert.ok(MODELS.some(m => m.id === model), "Unexpected routed model");
  const events = (await response.text()).split(/\r?\n\r?\n/)
    .map(event => event.split(/\r?\n/).filter(line => line.startsWith("data:"))
      .map(line => line.slice(5).trimStart()).join("\n")).filter(Boolean);
  assert.equal(events.at(-1), "[DONE]", "Conversation stream did not finish");
  let answer = "";
  for (const event of events.slice(0,-1).map(frame=>JSON.parse(frame))) {
    assert.ok(!event.error, "Conversation stream was interrupted");
    answer += event.choices?.[0]?.delta?.content ?? "";
  }
  assert.ok(answer.trim(), "Conversation turn returned no text");
  return {answer, model};
}
const history = [{role:"user",content:"Remember the word WILLOW. Reply exactly READY."}];
const first = await conversationalTurn(history);
history.push({role:"assistant",content:first.answer}, {role:"user",content:"What word did I ask you to remember? Reply with only the word."});
const second = await conversationalTurn(history);
assert.match(second.answer, /WILLOW/i, "Follow-up ignored previous context");
console.log(`DAK Free TWO-TURN LIVE STREAM PASSED: ${first.model} -> ${second.model}`);

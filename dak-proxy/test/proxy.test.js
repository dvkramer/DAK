import {test} from "node:test";
import assert from "node:assert/strict";
import {MODELS} from "../lib/routing.js";
import {makeHandler} from "../lib/proxy.js";
const env={DAK_FREE_ENABLED:"true",GEMINI_API_KEY:"server-only-test-key"};
const base={model:"dak-free",messages:[{role:"user",content:"hi"}]};
const req=(body=base,headers={})=>new Request("https://dak.example/v1/chat/completions",{method:"POST",headers:{"content-type":"application/json","x-vercel-ip-country":"US","x-dak-free-consent":"2026-12-20",...headers},body:JSON.stringify(body)});
const never=()=>{throw new Error("unexpected upstream call")};
test("disabled when key or enable flag absent",async()=>{assert.equal((await makeHandler({env:{},fetcher:never})(req())).status,503)});
test("requiring a supported region and affirmative notice",async()=>{const h=makeHandler({env,fetcher:never});assert.equal((await h(req(base,{"x-vercel-ip-country":"GB"}))).status,403);assert.equal((await h(req(base,{"x-dak-free-consent":""}))).status,403)});
test("blocks wrong models, nonfunction tools, multimedia and excessive choices",async()=>{const h=makeHandler({env,fetcher:never});for(const b of [{...base,model:"gemini-other"},{...base,tools:[{type:"google_search"}]},{...base,messages:[{role:"user",content:[{type:"image_url",image_url:{url:"https://example.com/x"}}]}]},{...base,n:2}])assert.equal((await h(req(b))).status,400)});
test("uses fixed endpoint and server key, forwards tool calls and unbuffered SSE",async()=>{const tools=[{type:"function",function:{name:"read",parameters:{type:"object"}}}];const h=makeHandler({env,fetcher:async(url,options)=>{assert.equal(url,"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");assert.equal(options.headers.authorization,"Bearer server-only-test-key");const b=JSON.parse(options.body);assert.equal(b.model,"gemini-helium");assert.deepEqual(b.tools,tools);assert.equal(b.max_tokens,8192);assert.equal(b.extra_body,undefined);return new Response("data: test\n\ndata: [DONE]\n\n",{headers:{"content-type":"text/event-stream"}})}});const r=await h(req({...base,tools,stream:true,max_tokens:100000,extra_body:{google:{grounding:true}}},{"authorization":"Bearer attacker"}));assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");assert.match(await r.text(),/DONE/)});
test("does not leak upstream error body or trigger repeated desktop retries",async()=>{const h=makeHandler({env,fetcher:async()=>new Response("provider-secret",{status:429,headers:{"retry-after":"3600"}})});const r=await h(req());assert.equal(r.status,429);assert.equal(r.headers.get("x-should-retry"),"false");assert.match(await r.text(),/quota_exhausted/);});
test("stable model inventory and health",async()=>{const h=makeHandler({env,fetcher:never});const r=await h(new Request("https://dak.example/v1/models"));assert.equal((await r.json()).data[0].id,"dak-free");assert.equal((await (await h(new Request("https://dak.example/health"))).json()).ready,true)});

const completion = (model = "dak-free") => Response.json({model, choices:[]});

test("ranks six reviewed models with five stable preferences", async () => {
  const h = makeHandler({env, fetcher:never});
  const routing = await (await h(new Request("https://dak.example/v1/routing"))).json();
  assert.deepEqual(routing.tiers.map(t => t.preferredModel), [
    "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash",
    "gemini-4-hydrogen", "gemini-helium",
  ]);
  assert.equal(routing.tiers[4].fallbackModels.length, 5);
  assert.equal(routing.ranking.publisher, "Artificial Analysis");
});

test("falls through quota limits and model outages, independently clamps reasoning effort", async () => {
  const requests = [];
  const blocked = [429, 404, 503];
  const h = makeHandler({env, fetcher:async (_url, options) => {
    requests.push(JSON.parse(options.body));
    return blocked.length ? new Response(null,{status:blocked.shift()}) : completion();
  }});
  const r = await h(req(base, {"x-dak-free-tier":"3","x-dak-free-effort":"xhigh"}));
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("x-dak-model-used"), "gemini-3.5-flash-lite");
  assert.equal(r.headers.get("x-dak-effort-used"), "high");
  assert.equal(r.headers.get("x-dak-fallback"), "true");
  assert.equal((await r.json()).model, "gemini-3.5-flash-lite");
  assert.deepEqual(requests.map(b => [b.model, b.reasoning_effort]), [
    ["gemini-4-hydrogen","xhigh"], ["gemini-3.8-flash","high"],
    ["gemini-3.6-flash","high"], ["gemini-3.5-flash-lite","high"],
  ]);
});

test("validates preferences before upstream and gives headers priority over body", async () => {
  const requests = [];
  const h = makeHandler({env, fetcher:async (_url, options) => {
    requests.push(JSON.parse(options.body)); return completion();
  }});
  assert.equal((await h(req(base, {"x-dak-free-tier":"9"}))).status, 400);
  assert.equal((await h(req(base, {"x-dak-free-effort":"max"}))).status, 400);
  assert.equal(requests.length, 0);
  const r = await h(req({...base, reasoning_effort:"xhigh"},
    {"x-dak-free-tier":"3","x-dak-free-effort":"minimal"}));
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("x-dak-effort-used"), "low");
  assert.equal(requests[0].reasoning_effort, "low");
});

test("respects quota retry timing without promoting a lower-tier request", async () => {
  const used = [];
  let now = 0;
  const h = makeHandler({env, now:() => now, fetcher:async (_url, options) => {
    used.push(JSON.parse(options.body).model);
    return new Response(null,{status:429,headers:{"retry-after":"12"}});
  }});
  const headers = {"x-dak-free-tier":"0"};
  assert.equal((await h(req(base, headers))).headers.get("retry-after"), "12");
  now += 5000;
  assert.equal((await h(req(base, headers))).headers.get("retry-after"), "7");
  assert.deepEqual(used, ["gemini-3.1-flash-lite"]);
  now += 8000;
  await h(req(base, headers));
  assert.deepEqual(used, ["gemini-3.1-flash-lite", "gemini-3.1-flash-lite"]);
});

test("tries all allowed models in order when exhausted, but not after invalid input or credential rejection", async () => {
  for (const status of [429, 400, 401, 403]) {
    const used = [];
    const h = makeHandler({env, fetcher:async (_url, options) => {
      used.push(JSON.parse(options.body).model);
      return new Response("provider-secret", {status});
    }});
    const r = await h(req());
    assert.equal(r.status, status === 429 || status === 400 ? status : 503);
    assert.doesNotMatch(await r.text(), /provider-secret/);
    assert.deepEqual(used, (status === 429 ? MODELS : MODELS.slice(0, 1)).map(m => m.id));
  }
});

test("labels a fragmented SSE stream and preserves tool metadata/actual reported versions", async () => {
  const sig = {google:{thought_signature:"opaque-test-signature"}};
  const signedDelta = {content:"é", tool_calls:[{index:0,extra_content:sig}]};
  const bytes = new TextEncoder().encode(
    'data: ' + JSON.stringify({choices:[{delta:signedDelta}]}) + '\r\n\r\n' +
    'data: {"model":"models/gemini-helium-actual","choices":[],"usage":{"total_tokens":10}}\n\n' +
    'data: [DONE]\n\n',
  );
  const split = bytes.indexOf(0xc3) + 1;
  const upstream = new ReadableStream({start(controller) {
    controller.enqueue(bytes.slice(0, split));
    controller.enqueue(bytes.slice(split, split + 8));
    controller.enqueue(bytes.slice(split + 8));
    controller.close();
  }});
  const h = makeHandler({env, fetcher:async () => new Response(upstream,{headers:{"content-type":"text/event-stream"}})});
  const r = await h(req({...base,stream:true}));
  const frames = (await r.text()).split(/\r?\n\r?\n/).filter(Boolean).map(x => x.slice(6));
  const delta = JSON.parse(frames[0]);
  assert.equal(delta.model, "gemini-helium");
  assert.deepEqual(delta.choices[0].delta, signedDelta);
  assert.deepEqual(JSON.parse(frames[1]), {model:"gemini-helium-actual", choices:[], usage:{total_tokens:10}});
  assert.equal(frames[2], "[DONE]");
});

test("an interrupted generation is never replayed after a partial stream", async () => {
  const requests = [];
  const upstream = new TransformStream();
  const writer = upstream.writable.getWriter();
  const h = makeHandler({env, fetcher:async (_url, options) => {
    requests.push(JSON.parse(options.body).model);
    return new Response(upstream.readable,{headers:{"content-type":"text/event-stream"}});
  }});
  const pending = h(req({...base,stream:true}));
  await writer.write(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n'));
  const r = await pending;
  const reader = r.body.getReader();
  assert.match(new TextDecoder().decode((await reader.read()).value), /partial/);
  await writer.abort(new Error("Generation interrupted"));
  const error = new TextDecoder().decode((await reader.read()).value);
  assert.match(error, /response interrupted/);
  assert.match(error, /"code":422/);
  assert.equal((await reader.read()).done, true);
  assert.deepEqual(requests, ["gemini-helium"]);
});

const fastStartup = Object.fromEntries(["minimal","low","medium","high","xhigh"].map(e => [e, 35]));
const goodStream = () => new Response('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n', {headers:{"content-type":"text/event-stream"}});

test("falls back when a model stalls before HTTP headers", async () => {
  const attempted = [];
  const h = makeHandler({env, startup:fastStartup, fetcher:async (_url, opts) => {
    attempted.push(JSON.parse(opts.body).model);
    return attempted.length === 1 ? new Promise(() => {}) : goodStream();
  }});
  const r = await h(req({...base,stream:true}));
  assert.equal(r.headers.get("x-dak-model-used"), MODELS[1].id);
  assert.match(await r.text(), /DONE/);
  assert.deepEqual(attempted, MODELS.slice(0, 2).map(m => m.id));
});

test("falls back when headers arrive but the first SSE data never arrives", async () => {
  const attempted = [];
  const h = makeHandler({env, startup:fastStartup, fetcher:async (_url, opts) => {
    attempted.push(JSON.parse(opts.body).model);
    if (attempted.length > 1) return goodStream();
    return new Response(new ReadableStream({start(c) { c.enqueue(new TextEncoder().encode(': keepalive\n\n')); }}), {headers:{"content-type":"text/event-stream"}});
  }});
  const r = await h(req({...base,stream:true}));
  assert.equal(r.headers.get("x-dak-model-used"), MODELS[1].id);
  assert.match(await r.text(), /DONE/);
  assert.equal(attempted.length, 2);
});

test("terminates an active idle stream instead of leaving the UI working forever", async () => {
  const h = makeHandler({env, streamIdleMs:25, fetcher:async () => new Response(new ReadableStream({start(c) {
    c.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n'));
  }}),{headers:{"content-type":"text/event-stream"}})});
  const r = await h(req({...base,stream:true}));
  const text = await r.text();
  assert.match(text, /partial/);
  assert.match(text, /response interrupted/);
  assert.match(text, /"code":422/);
});

test("exhausted candidates give a terminal response within the routing budget", async () => {
  const h = makeHandler({env, startup:fastStartup, startupBudgetMs:100, fetcher:async () => new Promise(() => {})});
  const r = await h(req({...base,stream:true}));
  assert.equal(r.status, 503);
  assert.equal(r.headers.get("x-should-retry"),"false");
});

test("a follow-up keeps the complete assistant conversation history across fallback", async () => {
  const messages = [{role:"user",content:"Remember ORANGE"},{role:"assistant",content:"I will remember ORANGE"},{role:"user",content:"What was it?"}];
  const h = makeHandler({env,fetcher:async (_url, opts) => {
    const b = JSON.parse(opts.body);
    assert.deepEqual(b.messages,messages);
    return b.model === MODELS[0].id ? new Response(null,{status:503}) : goodStream();
  }});
  const r = await h(req({...base,messages,stream:true}));
  assert.equal(r.headers.get("x-dak-model-used"), MODELS[1].id);
  assert.match(await r.text(), /DONE/);
});

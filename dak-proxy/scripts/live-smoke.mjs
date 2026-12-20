import assert from "node:assert/strict";
import {makeHandler} from "../lib/proxy.js";

// Production Vercel builds validate the real provider without enabling public traffic.
if (!process.env.GEMINI_API_KEY) {
  console.log("DAK Free live verification skipped: no configured key");
  process.exit(0);
}
const handler = makeHandler({env:{...process.env,DAK_FREE_ENABLED:"true"}});
const base = {model:"dak-free",max_tokens:256};
const tools = [{type:"function",function:{name:"get_test_value",description:"Returns the fixed test value.",parameters:{type:"object",properties:{},required:[]}}}];
async function request(body) {
  const res = await handler(new Request("https://dak.invalid/v1/chat/completions",{
    method:"POST",
    headers:{"content-type":"application/json","x-vercel-ip-country":"US","x-dak-free-consent":"2026-12-20"},
    body:JSON.stringify({...base,...body})
  }));
  if (!res.ok) {
    const err = await res.json().catch(()=>({}));
    throw new Error("DAK Free upstream smoke rejected: "+res.status+" ("+(err.error?.code??"unknown")+")");
  }
  return res;
}
const prompt = {role:"user",content:"Call get_test_value to obtain the test value."};
const result = await (await request({messages:[prompt],tools,tool_choice:{type:"function",function:{name:"get_test_value"}}})).json();
const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
assert.equal(toolCall?.function?.name,"get_test_value","Non-stream function call missing");
const follow = await (await request({messages:[prompt,result.choices[0].message,{role:"tool",tool_call_id:toolCall.id,content:"DAK_OK"}],tools,tool_choice:"none"})).json();
assert.match(follow.choices?.[0]?.message?.content??"",/DAK_OK/i,"Function result not consumed");
const streamed = await request({messages:[prompt],tools,tool_choice:{type:"function",function:{name:"get_test_value"}},stream:true,stream_options:{include_usage:true}});
assert.match(streamed.headers.get("content-type")??"",/text\/event-stream/);
const data = await streamed.text();
assert.match(data,/get_test_value/,"Streamed function call missing");
assert.match(data,/\[DONE\]/,"SSE completion missing");
console.log("DAK Free LIVE SMOKE PASSED: Gemini tool call, tool result, streaming tool call");

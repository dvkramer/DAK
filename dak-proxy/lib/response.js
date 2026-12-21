function resolveModel(body, fallback) {
  const model = typeof body.model === "string" ? body.model.replace(/^models\//, "") : "";
  return model.startsWith("gemini-") ? model : fallback;
}

function labelEvent(event, model) {
  const lines = event.split(/\r?\n/);
  const data = lines.filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart());
  if (!data.length) return event;
  let body;
  try { body = JSON.parse(data.join("\n")); }
  catch { return event; } // Includes [DONE].
  if (!Array.isArray(body?.choices)) return event;
  const actual = resolveModel(body, model);
  if (body.model === actual) return event;
  let wroteData = false;
  return lines.flatMap(line => {
    if (!line.startsWith("data:")) return [line];
    if (wroteData) return [];
    wroteData = true;
    return ["data: " + JSON.stringify({...body, model:actual})];
  }).join("\n");
}

// A real fetch observes AbortSignal, but a body read (or an intermediary) may
// still be waiting. Bound the read explicitly and detach its abort listener.
export async function untilAbort(promise, signal) {
  if (signal.aborted) {
    void Promise.resolve(promise).catch(() => {});
    throw signal.reason;
  }
  let onAbort;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      onAbort = () => reject(signal.reason);
      signal.addEventListener("abort", onAbort, {once:true});
    })]);
  } finally { signal.removeEventListener("abort", onAbort); }
}

// Do not commit the HTTP 200 until an actual SSE data frame arrives. This
// permits another model to be tried when Google sends headers then stalls.
// After committing a frame, never replay a partial generation on another model.
export async function primeStream(response, signal, idleMs) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let first;
  try {
    for (;;) {
      const {done, value} = await untilAbort(reader.read(), signal);
      if (done) throw new Error("Gemini stream ended before data");
      const text = decoder.decode(value);
      // The labeling transform emits complete SSE events. Discard keepalives
      // while choosing the route, rather than treating them as a model reply.
      if (!/^data:/m.test(text)) continue;
      first = value;
      break;
    }
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  }
  let doneMarker = false;
  const record = value => {
    if (/^data:\s*\[DONE\]\s*$/m.test(decoder.decode(value))) doneMarker = true;
    return value;
  };
  const stream = new ReadableStream({
    start(controller) { controller.enqueue(record(first)); },
    async pull(controller) {
      if (doneMarker) { controller.close(); void reader.cancel().catch(() => {}); return; }
      const idle = new AbortController();
      const timer = setTimeout(() => idle.abort(new Error("Gemini stream idle deadline")), idleMs);
      try {
        const {done, value} = await untilAbort(reader.read(), AbortSignal.any([signal, idle.signal]));
        if (done) throw new Error("Gemini stream ended before completion");
        controller.enqueue(record(value));
      } catch {
        void reader.cancel().catch(() => {});
        // A partial response must not be silently retried by the client.
        // The OpenAI-compatible client treats numeric 422 in an SSE error as
        // terminal; the message describes the interruption, not invalid input.
        controller.enqueue(new TextEncoder().encode('data: ' + JSON.stringify({error:{
          code:422, type:"dak_free_error",
          message:"DAK Free response interrupted. Send a new message to continue, or choose another provider.",
        }}) + '\n\ndata: [DONE]\n\n'));
        controller.close();
      } finally { clearTimeout(timer); }
    },
    cancel(reason) { return reader.cancel(reason); },
  });
  return new Response(stream, {headers:response.headers});
}

export async function labelCompletion(response, streaming, model, headers) {
  const type = response.headers.get("content-type") ?? "";
  if (!response.body || !type.includes(streaming ? "text/event-stream" : "application/json")) {
    await response.body?.cancel().catch(() => {});
    return undefined;
  }
  if (!streaming) {
    const body = await response.json().catch(() => undefined);
    if (!Array.isArray(body?.choices)) return undefined;
    return Response.json({...body, model:resolveModel(body, model)}, {headers});
  }

  // Stream one event at a time. Preserve usage, tool calls, and thought signatures.
  let buffer = "";
  const body = response.body.pipeThrough(new TextDecoderStream()).pipeThrough(new TransformStream({
    transform(chunk, controller) {
      buffer += chunk;
      for (;;) {
        const separator = /\r?\n\r?\n/.exec(buffer);
        if (!separator) break;
        controller.enqueue(labelEvent(buffer.slice(0, separator.index), model) + separator[0]);
        buffer = buffer.slice(separator.index + separator[0].length);
      }
      if (buffer.length > 1_500_000) throw new Error("Oversized Gemini event");
    },
    flush(controller) {
      if (buffer) controller.enqueue(labelEvent(buffer, model));
    },
  })).pipeThrough(new TextEncoderStream());
  return new Response(body, {headers:{...headers, "content-type":type}});
}

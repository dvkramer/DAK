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

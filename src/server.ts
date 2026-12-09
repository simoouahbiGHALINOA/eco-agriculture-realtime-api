import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { FieldObservation, validateObservation } from "./domain.js";

const maximumBodyBytes = 1_048_576;

export function createApp(): Server {
  const observations = new Map<string, FieldObservation>();
  const subscribers = new Set<ServerResponse>();

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      if (request.method === "GET" && url.pathname === "/health") {
        return sendJson(response, 200, { status: "ok", service: "eco-agriculture-realtime-api" });
      }
      if (request.method === "GET" && url.pathname === "/observations") {
        const fieldId = url.searchParams.get("fieldId");
        const results = [...observations.values()].filter((item) => !fieldId || item.fieldId === fieldId);
        return sendJson(response, 200, { observations: results });
      }
      if (request.method === "POST" && url.pathname === "/observations") {
        const observation = validateObservation(await readJson(request));
        if (observations.has(observation.id)) return sendJson(response, 409, { error: "observation id already exists" });
        observations.set(observation.id, observation);
        const message = `event: observation\ndata: ${JSON.stringify(observation)}\n\n`;
        for (const subscriber of subscribers) subscriber.write(message);
        return sendJson(response, 201, observation);
      }
      if (request.method === "GET" && url.pathname === "/observations/stream") {
        response.writeHead(200, {
          "content-type": "text/event-stream; charset=utf-8",
          "cache-control": "no-cache, no-transform",
          connection: "keep-alive",
        });
        response.write(": connected\n\n");
        subscribers.add(response);
        response.on("close", () => subscribers.delete(response));
        return;
      }
      return sendJson(response, 404, { error: "not found" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "invalid request";
      return sendJson(response, message === "request body too large" ? 413 : 400, { error: message });
    }
  });
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  let text = "";
  let bytes = 0;
  for await (const chunk of request) {
    const data = typeof chunk === "string" ? chunk : Buffer.from(chunk);
    bytes += Buffer.byteLength(data);
    if (bytes > maximumBodyBytes) throw new Error("request body too large");
    text += data;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("request body must be valid JSON");
  }
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4175);
  createApp().listen(port, "127.0.0.1", () => {
    console.log(`eco-agriculture-realtime-api listening on http://127.0.0.1:${port}`);
  });
}

import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../dist/server.js";
import { validateObservation } from "../dist/domain.js";

async function withServer(run) {
  const server = createApp();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

const observation = (overrides = {}) => ({
  id: "obs-1",
  fieldId: "field-7",
  observedAt: "2025-06-01T08:30:00Z",
  kind: "soil-moisture",
  severity: 2,
  notes: "North plot sensor reading",
  measurement: 31.4,
  unit: "%",
  ...overrides,
});

test("observation validation normalizes input and enforces severity and category", () => {
  assert.equal(validateObservation(observation({ fieldId: " field-7 " })).fieldId, "field-7");
  assert.throws(() => validateObservation(observation({ severity: 6 })), /severity must be an integer/);
  assert.throws(() => validateObservation(observation({ kind: "unknown" })), /kind must be one of/);
});

test("observation API filters by field and rejects duplicate IDs", async () => {
  await withServer(async (baseUrl) => {
    const post = (body) => fetch(`${baseUrl}/observations`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal((await post(observation())).status, 201);
    assert.equal((await post(observation())).status, 409);
    const query = await fetch(`${baseUrl}/observations?fieldId=field-7`);
    const result = await query.json();
    assert.equal(result.observations.length, 1);
    assert.equal(result.observations[0].measurement, 31.4);
  });
});

test("new observations are delivered to realtime SSE subscribers", async () => {
  await withServer(async (baseUrl) => {
    const controller = new AbortController();
    try {
      const stream = await fetch(`${baseUrl}/observations/stream`, { signal: controller.signal });
      assert.equal(stream.headers.get("content-type"), "text/event-stream; charset=utf-8");
      const reader = stream.body.getReader();
      await reader.read();
      const post = await fetch(`${baseUrl}/observations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(observation()),
      });
      assert.equal(post.status, 201);
      const event = await reader.read();
      assert.match(new TextDecoder().decode(event.value), /event: observation/);
      assert.match(new TextDecoder().decode(event.value), /"fieldId":"field-7"/);
      await reader.cancel();
    } finally {
      controller.abort();
    }
  });
});

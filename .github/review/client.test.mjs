import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

function setup(t, replies) {
  const dir = mkdtempSync(join(tmpdir(), "client-test-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const event = join(dir, "event.json");
  writeFileSync(event, JSON.stringify({ workflow_run: {} }));
  t.mock.property(process, "env", {
    GITHUB_EVENT_PATH: event,
    GITHUB_API_URL: "https://example.org",
    GITHUB_REPOSITORY: "org/app",
    GITHUB_RETRY_MS: "0",
  });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    calls.push(options.method);
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    return reply === 200 ? Response.json({ ok: true }) : new Response("", { status: reply });
  });
  return calls;
}

test("reads retry transient GitHub failures and network errors", async (t) => {
  const calls = setup(t, [503, new TypeError("fetch failed"), 429, 200]);
  const { api } = await import("./client.mjs?retry");
  assert.deepEqual(await api("pulls/5"), { ok: true });
  assert.equal(calls.length, 4);
});

test("a read gives up after five attempts and client errors are not retried", async (t) => {
  const calls = setup(t, [502, 502, 502, 502, 502, 404]);
  const { api } = await import("./client.mjs?limit");
  await assert.rejects(api("pulls/5"), /GitHub returned 502 for GET pulls/);
  assert.equal(calls.length, 5);
  await assert.rejects(api("pulls/5"), /GitHub returned 404/);
  assert.equal(calls.length, 6);
});

test("a create is sent once so a retry cannot duplicate it", async (t) => {
  const calls = setup(t, [503]);
  const { api } = await import("./client.mjs?create");
  await assert.rejects(api("check-runs", { name: "gate" }), /GitHub returned 503 for POST/);
  assert.deepEqual(calls, ["POST"]);
});

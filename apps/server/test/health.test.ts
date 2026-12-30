import assert from "node:assert/strict";
import test from "node:test";
import { start } from "./start.ts";

test("GET /health returns JSON and unknown routes return 404", async (t) => {
  const base = await start(t);

  const response = await fetch(`${base}/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/json");
  assert.deepEqual(await response.json(), { status: "ok" });
  assert.equal((await fetch(base)).status, 404);
});

import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@colyseus/sdk";
import { start } from "./start.ts";

test("production refuses smoke even with the development flag", async (t) => {
  process.env.NODE_ENV = "production";
  const endpoint = await start(t, true);
  await assert.rejects(new Client(endpoint).joinOrCreate("smoke"), /smoke/);
  assert.equal((await fetch(`${endpoint}/health`)).status, 200);
});

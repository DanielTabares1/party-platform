import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { Client } from "@colyseus/sdk";
import { connectSmoke } from "../src/smoke.ts";

const endpoint = "http://127.0.0.1:3000";

test("remount skips stale effects and waits for pending sockets to close", async (t) => {
  const joining = Promise.withResolvers<unknown>();
  const leaving = Promise.withResolvers<void>();
  const join = t.mock.method(
    Client.prototype,
    "joinOrCreate",
    () => joining.promise,
  );
  const leave = t.mock.fn(() => leaving.promise);
  const update = t.mock.fn();
  connectSmoke(endpoint, update)();
  const unmount = connectSmoke(endpoint, update);
  await setImmediate();
  assert.equal(join.mock.callCount(), 1);
  unmount();
  const cleanup = connectSmoke(endpoint, update);
  joining.resolve({
    leave,
    reconnection: {},
    onStateChange: t.mock.fn(),
    onError: t.mock.fn(),
    onLeave: t.mock.fn(),
  });
  await setImmediate();
  assert.equal(leave.mock.callCount(), 1);
  assert.equal(join.mock.callCount(), 1);
  leaving.resolve();
  await setImmediate();
  assert.equal(join.mock.callCount(), 2);
  assert.equal(update.mock.callCount(), 0);
  cleanup();
  await setImmediate();
  assert.equal(leave.mock.callCount(), 2);
});

test("connection failure produces a visible status", async (t) => {
  t.mock.method(Client.prototype, "joinOrCreate", async () => {
    throw new Error("offline");
  });
  const statuses: unknown[] = [];
  const cleanup = connectSmoke(endpoint, (status) => statuses.push(status));
  await setImmediate();
  assert.deepEqual(statuses, ["Could not connect to the development server"]);
  cleanup();
});

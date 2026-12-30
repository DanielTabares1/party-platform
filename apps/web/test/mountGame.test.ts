import assert from "node:assert/strict";
import test from "node:test";
import { mountGame } from "../src/mountGame.ts";

test("StrictMode setup, cleanup and setup create only one game", async (t) => {
  const destroy = t.mock.fn();
  const create = t.mock.fn(() => ({ destroy }));
  mountGame(create)();
  const unmount = mountGame(create);
  await Promise.resolve();

  assert.equal(create.mock.callCount(), 1);
  assert.equal(destroy.mock.callCount(), 0);
  unmount();
  assert.deepEqual(destroy.mock.calls[0]?.arguments, [true]);
});

test("remount owns a fresh game and removes each canvas on cleanup", async (t) => {
  const first = t.mock.fn();
  const second = t.mock.fn();
  const unmount = mountGame(() => ({ destroy: first }));
  await Promise.resolve();
  unmount();
  const cleanup = mountGame(() => ({ destroy: second }));
  await Promise.resolve();
  assert.equal(first.mock.callCount(), 1);
  assert.deepEqual(first.mock.calls[0]?.arguments, [true]);
  assert.equal(second.mock.callCount(), 0);
  cleanup();
  assert.deepEqual(second.mock.calls[0]?.arguments, [true]);
});

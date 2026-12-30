import assert from "node:assert/strict";
import test from "node:test";
import { Client, type Room } from "@colyseus/sdk";
import type { SmokeState } from "@party/contracts";
import { start } from "./start.ts";

function nextCount(room: Room<unknown, SmokeState>) {
  return new Promise<number>((resolve) =>
    room.onStateChange.once((state) => resolve(state.count)),
  );
}

test("independent clients share only valid increments", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t, true);
  const first = await new Client(endpoint).joinOrCreate<SmokeState>("smoke");
  assert.equal(await nextCount(first), 0);
  const second = await new Client(endpoint).joinOrCreate<SmokeState>("smoke");
  assert.equal(await nextCount(second), 0);
  assert.equal(first.roomId, second.roomId);
  assert.notEqual(first.sessionId, second.sessionId);

  for (const [type, value] of [
    ["increment", 100],
    ["unknown", 1],
  ] as const) {
    const rejected = new Promise<void>((resolve) =>
      first.onMessage("invalid", () => resolve()),
    );
    first.send(type, value);
    await rejected;
  }
  const counts = Promise.all([nextCount(first), nextCount(second)]);
  first.send("increment", 1);
  assert.deepEqual(await counts, [1, 1]);
  await first.leave();
  const count = nextCount(second);
  second.send("increment", 1);
  assert.equal(await count, 2);
  await second.leave();
});

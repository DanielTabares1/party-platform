import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@colyseus/sdk";
import type { PublicPartyRoomState } from "@party/contracts";
import { createHostRoom } from "../src/host-room.ts";

const initial: PublicPartyRoomState = {
  id: "server-room-id",
  code: "ABC234",
  status: "LOBBY" as const,
  playerCount: 0,
  maxPlayers: 16 as const,
  hostConnected: true,
  players: [],
};

function signal<T>() {
  const handlers = new Set<T>();
  const callable = ((handler: T) => {
    handlers.add(handler);
    return callable;
  }) as ((handler: T) => unknown) & { remove: (handler: T) => void };
  callable.remove = (handler) => handlers.delete(handler);
  return {
    signal: callable,
    emit: (...args: T extends (...args: infer A) => unknown ? A : never) => {
      for (const handler of handlers)
        (handler as (...values: typeof args) => unknown)(...args);
    },
    size: () => handlers.size,
  };
}

test("creates an authorized host room, follows public state and closes by host command", async (t) => {
  const stateChanges = signal<(state: typeof initial) => void>();
  const errors = signal<(code: number, reason?: string) => void>();
  const leaves = signal<(code: number, reason?: string) => void>();
  const send = t.mock.fn();
  const leave = t.mock.fn(async () => 0);
  t.mock.method(Client.prototype, "create", async () => ({
    state: initial,
    reconnection: { enabled: true },
    onStateChange: stateChanges.signal,
    onError: errors.signal,
    onLeave: leaves.signal,
    send,
    leave,
  }));
  const updates: unknown[] = [];
  const session = createHostRoom("http://server", (update) =>
    updates.push(update),
  );
  await session.ready;
  assert.deepEqual(updates, [{ kind: "connected", room: initial }]);
  const joined = {
    ...initial,
    playerCount: 1,
    players: [
      {
        id: "p1",
        nickname: "Ada",
        connected: true,
        avatar: {
          color: "purple",
          body: "round",
          eyes: "normal",
          mouth: "smile",
        } as const,
      },
    ],
  };
  stateChanges.emit(joined);
  assert.deepEqual(updates.at(-1), { kind: "connected", room: joined });
  session.close();
  assert.equal(send.mock.calls[0]?.arguments[0], "host:close");
  leaves.emit(1000);
  assert.deepEqual(updates.at(-1), { kind: "closed" });
  session.dispose();
  assert.equal(stateChanges.size(), 0);
  assert.equal(errors.size(), 0);
  assert.equal(leaves.size(), 0);
});

test("a late create result is left after disposal and never reports a connected room", async (t) => {
  const pending = Promise.withResolvers<unknown>();
  const leave = t.mock.fn(async () => 0);
  t.mock.method(Client.prototype, "create", () => pending.promise);
  const updates: unknown[] = [];
  const session = createHostRoom("http://server", (update) =>
    updates.push(update),
  );
  session.dispose();
  pending.resolve({
    state: initial,
    reconnection: { enabled: true },
    onStateChange: signal<() => void>().signal,
    onError: signal<() => void>().signal,
    onLeave: signal<() => void>().signal,
    send: t.mock.fn(),
    leave,
  });
  await session.ready;
  assert.equal(leave.mock.callCount(), 1);
  assert.deepEqual(updates, []);
});

test("creation failures report an actionable error", async (t) => {
  t.mock.method(Client.prototype, "create", async () => {
    throw new Error("offline");
  });
  const updates: unknown[] = [];
  const session = createHostRoom("http://server", (update) =>
    updates.push(update),
  );
  await assert.rejects(session.ready, /offline/);
  assert.deepEqual(updates, [
    {
      kind: "error",
      message:
        "No se pudo crear la sala. Revisa la conexión e inténtalo de nuevo.",
    },
  ]);
  session.dispose();
});

import assert from "node:assert/strict";
import test from "node:test";
import type { TestContext } from "node:test";
import { Client } from "@colyseus/sdk";
import { createPlayerRoom, type PlayerRoomStatus } from "../src/player-room.ts";
import {
  configureRoomReconnection,
  readRecovery,
  writeRecovery,
  RECOVERY_MAX_ATTEMPTS,
} from "../src/session-recovery.ts";

function setupStorage(t: TestContext) {
  const values = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      sessionStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    },
  });
  t.after(() =>
    previous
      ? Object.defineProperty(globalThis, "window", previous)
      : Reflect.deleteProperty(globalThis, "window"),
  );
}

test("reconnection starts immediately and stays within a finite retry budget", () => {
  const room = {
    reconnection: { enabled: false, minUptime: 5000, maxRetries: 15 },
  };
  configureRoomReconnection(room);
  assert.equal(room.reconnection.enabled, true);
  assert.equal(room.reconnection.minUptime, 0);
  assert.equal(room.reconnection.maxRetries, RECOVERY_MAX_ATTEMPTS);
});

test("failed reload recovery keeps the reconnecting view and retries only to the finite limit", async (t) => {
  setupStorage(t);
  const endpoint = "http://server";
  writeRecovery({
    role: "player",
    endpoint,
    token: "stale-token",
    code: "ABC234",
    nickname: "Ada",
    playerId: "player-1",
  });
  t.mock.method(globalThis, "setTimeout", ((callback: TimerHandler) => {
    if (typeof callback === "function") queueMicrotask(callback as () => void);
    return 0;
  }) as typeof setTimeout);
  const reconnect = t.mock.method(Client.prototype, "reconnect", async () => {
    throw new Error("expired");
  });
  const statuses: PlayerRoomStatus[] = [];
  const session = createPlayerRoom(endpoint, "", "", (status) =>
    statuses.push(status),
  );
  await assert.rejects(session.ready, /expired/);
  assert.equal(reconnect.mock.callCount(), RECOVERY_MAX_ATTEMPTS);
  assert.equal(statuses[0]?.kind, "reconnecting");
  assert.equal(statuses.at(-1)?.kind, "expired");
  assert.equal(readRecovery("player", endpoint), undefined);
});

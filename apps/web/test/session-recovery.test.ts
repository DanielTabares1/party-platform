import assert from "node:assert/strict";
import test from "node:test";
import {
  clearRecovery,
  readRecovery,
  writeRecovery,
} from "../src/session-recovery.ts";

function installStorage() {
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
  return {
    values,
    restore: () =>
      previous
        ? Object.defineProperty(globalThis, "window", previous)
        : Reflect.deleteProperty(globalThis, "window"),
  };
}

test("recovery credentials are scoped by server and role and can be invalidated", (t) => {
  const storage = installStorage();
  t.after(storage.restore);
  writeRecovery({
    role: "player",
    endpoint: "http://server",
    token: "secret",
    code: "ABC234",
    nickname: "Ada",
    playerId: "player-id",
  });
  assert.equal(readRecovery("player", "http://server")?.playerId, "player-id");
  assert.equal(readRecovery("host", "http://server"), undefined);
  assert.equal(readRecovery("player", "http://other"), undefined);
  clearRecovery("player", "http://server");
  assert.equal(readRecovery("player", "http://server"), undefined);
});

test("storage exceptions do not escape recovery operations", (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      get sessionStorage() {
        throw new Error("blocked");
      },
    },
  });
  t.after(() =>
    previous
      ? Object.defineProperty(globalThis, "window", previous)
      : Reflect.deleteProperty(globalThis, "window"),
  );
  assert.doesNotThrow(() =>
    writeRecovery({
      role: "host",
      endpoint: "http://server",
      token: "private",
    }),
  );
  assert.equal(readRecovery("host", "http://server"), undefined);
  assert.doesNotThrow(() => clearRecovery("host", "http://server"));
});

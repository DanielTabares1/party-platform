import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@colyseus/sdk";
import type { PublicPartyRoomState } from "@party/contracts";
import { start } from "../../server/test/start.ts";
import { createHostRoom, type HostRoomStatus } from "../src/host-room.ts";
import { writeRecovery } from "../src/session-recovery.ts";

test("host receives real admissions and confirms server-authorized closure", async (t) => {
  const endpoint = await start(t);
  const updates: HostRoomStatus[] = [];
  let resolveAdmission: (() => void) | undefined;
  let resolveRemoval: (() => void) | undefined;
  let resolveClosure: (() => void) | undefined;
  let hasAdmitted = false;
  const admitted = new Promise<void>((resolve) => (resolveAdmission = resolve));
  const removed = new Promise<void>((resolve) => (resolveRemoval = resolve));
  const closed = new Promise<void>((resolve) => (resolveClosure = resolve));
  const host = createHostRoom(endpoint, (status) => {
    updates.push(status);
    if (status.kind === "connected" && status.room.playerCount === 1) {
      hasAdmitted = true;
      resolveAdmission?.();
    }
    if (
      status.kind === "connected" &&
      status.room.playerCount === 0 &&
      hasAdmitted
    )
      resolveRemoval?.();
    if (status.kind === "closed") resolveClosure?.();
  });
  await host.ready;
  const initial = updates.at(-1);
  assert.equal(initial?.kind, "connected");
  if (initial?.kind !== "connected")
    throw new Error("Host room did not connect");
  assert.match(initial.room.code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(initial.room.playerCount, 0);
  assert.equal(initial.room.maxPlayers, 16);

  const reservationResponse = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: initial.room.code, nickname: "Ada" }),
  });
  assert.equal(reservationResponse.ok, true);
  const reservation = await reservationResponse.json();
  const player = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(reservation);
  await Promise.race([
    admitted,
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error("Host did not receive player admission")),
        2000,
      ),
    ),
  ]);
  const updated = [...updates]
    .reverse()
    .find((item) => item.kind === "connected");
  assert.equal(updated?.kind, "connected");
  if (updated?.kind !== "connected")
    throw new Error("Host did not expose updated state");
  assert.equal(updated.room.playerCount, 1);

  await player.leave();
  await Promise.race([
    removed,
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error("Host did not receive player removal")),
        2000,
      ),
    ),
  ]);
  const afterRemoval = [...updates]
    .reverse()
    .find((item) => item.kind === "connected");
  assert.equal(afterRemoval?.kind, "connected");
  if (afterRemoval?.kind !== "connected")
    throw new Error("Host did not expose the removal snapshot");
  assert.equal(afterRemoval.room.playerCount, 0);

  host.close();
  await Promise.race([
    closed,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Host did not confirm closure")), 2000),
    ),
  ]);
  host.dispose();
});

test("host recovery restores the same room and authorized host session", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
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
  const original = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  await new Promise<void>((resolve) =>
    original.onStateChange.once(() => resolve()),
  );
  const code = original.state.code;
  original.reconnection.enabled = false;
  writeRecovery({
    role: "host",
    endpoint,
    token: original.reconnectionToken,
    code,
  });
  await original.leave(false);
  const updates: HostRoomStatus[] = [];
  const recovered = createHostRoom(endpoint, (status) => updates.push(status));
  await recovered.ready;
  const lobby = updates.find((status) => status.kind === "connected");
  assert.equal(lobby?.kind, "connected");
  if (lobby?.kind !== "connected") throw new Error("Host did not recover");
  assert.equal(lobby.room.code, code);
  assert.equal(lobby.room.playerCount, 0);
  recovered.close();
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Recovered host could not close room")),
      2000,
    );
    const check = () => {
      if (updates.some((status) => status.kind === "closed")) {
        clearTimeout(timeout);
        resolve();
      } else setTimeout(check, 10);
    };
    check();
  });
  recovered.dispose();
});

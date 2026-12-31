import assert from "node:assert/strict";
import test from "node:test";
import { Client, type Room } from "@colyseus/sdk";
import type { PublicPartyRoomState } from "@party/contracts";
import { start } from "../../server/test/start.ts";
import { writeRecovery } from "../src/session-recovery.ts";
import {
  admissionErrorMessage,
  createPlayerRoom,
  normalizeJoinInput,
  type PlayerRoomStatus,
} from "../src/player-room.ts";

function waitForCount(
  room: Room<"party", PublicPartyRoomState>,
  count: number,
) {
  return new Promise<void>((resolve) => {
    const check = (state: PublicPartyRoomState) => {
      if (state.playerCount === count) resolve();
      else room.onStateChange.once(check);
    };
    check(room.state);
  });
}

test("join input normalizes the room code and validates the nickname", () => {
  assert.deepEqual(normalizeJoinInput(" abcd23 ", "  Ada  "), {
    code: "ABCD23",
    nickname: "Ada",
    codeError: undefined,
    nicknameError: undefined,
  });
  assert.match(normalizeJoinInput("bad", " ").codeError ?? "", /6 caracteres/);
  assert.match(
    normalizeJoinInput("ABC234", "a".repeat(21)).nicknameError ?? "",
    /20 caracteres/,
  );
});

test("admission errors explain common room failures in Spanish", () => {
  assert.match(admissionErrorMessage("ROOM_FULL"), /llena/);
  assert.match(admissionErrorMessage("ROOM_CLOSED"), /cerr/);
  assert.match(admissionErrorMessage("HOST_DISCONNECTED"), /anfitri/);
  assert.match(admissionErrorMessage("network"), /conexi/);
});

test("an abandoned admission does not consume a late seat reservation", async (t) => {
  const pending = Promise.withResolvers<Response>();
  t.mock.method(globalThis, "fetch", () => pending.promise);
  const consume = t.mock.method(
    Client.prototype,
    "consumeSeatReservation",
    async () => {
      throw new Error("should not consume an abandoned reservation");
    },
  );
  const session = createPlayerRoom(
    "http://server",
    "ABC234",
    "Ada",
    () => undefined,
  );
  session.dispose();
  pending.resolve(
    new Response(JSON.stringify({ sessionId: "reserved" }), { status: 200 }),
  );
  await session.ready;
  assert.equal(consume.mock.callCount(), 0);
});

test("frontend admission receives authoritative identities and leaves the host lobby", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const hostState = await new Promise<PublicPartyRoomState>((resolve) =>
    host.onStateChange.once(resolve),
  );
  const statuses: PlayerRoomStatus[] = [];
  const first = createPlayerRoom(
    endpoint,
    hostState.code.toLowerCase(),
    "Same",
    (status) => statuses.push(status),
  );
  const duplicate = createPlayerRoom(
    endpoint,
    hostState.code,
    "Same",
    () => undefined,
  );
  await Promise.all([first.ready, duplicate.ready]);
  await waitForCount(host, 2);
  const confirmed = statuses.find((status) => status.kind === "connected");
  assert.equal(confirmed?.kind, "connected");
  if (confirmed?.kind !== "connected")
    throw new Error("Player was not confirmed connected");
  assert.equal(confirmed.player.nickname, "Same");
  assert.ok(
    confirmed.room.players.some(({ id }) => id === confirmed.player.id),
  );
  assert.notEqual(
    confirmed.player.id,
    host.state.players.find(({ id }) => id !== confirmed.player.id)?.id,
  );

  const left = waitForCount(host, 1);
  first.leave();
  await left;
  first.dispose();
  duplicate.dispose();
  await host.leave();
});

test("host closure is reported to a connected player", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const hostState = await new Promise<PublicPartyRoomState>((resolve) =>
    host.onStateChange.once(resolve),
  );
  const statuses: PlayerRoomStatus[] = [];
  const player = createPlayerRoom(endpoint, hostState.code, "Ada", (status) =>
    statuses.push(status),
  );
  t.after(() => player.dispose());
  await player.ready;
  host.send("host:close");
  await new Promise<void>((resolve, reject) => {
    const deadline = setTimeout(
      () => reject(new Error("Player did not report room closure")),
      2000,
    );
    const check = () => {
      if (statuses.some((status) => status.kind === "closed")) {
        clearTimeout(deadline);
        resolve();
      } else setTimeout(check, 10);
    };
    check();
  });
  player.dispose();
  await host.leave();
});

test("reload recovery retains the same player identity, avatar and membership", {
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
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  await new Promise<void>((resolve) =>
    host.onStateChange.once(() => resolve()),
  );
  const response = await fetch(`${endpoint}/party/join`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code: host.state.code, nickname: "Recover me" }),
  });
  const room = await new Client(
    endpoint,
  ).consumeSeatReservation<PublicPartyRoomState>(await response.json());
  room.send("player:identify");
  const identity = await new Promise<{ id: string; nickname: string }>(
    (resolve) => room.onMessage("player:identity", resolve),
  );
  room.send("player:avatar:update", {
    color: "teal",
    body: "bean",
    eyes: "wide",
    mouth: "happy",
  });
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Avatar update did not synchronize")),
      2000,
    );
    const check = () => {
      const player = room.state.players.find(({ id }) => id === identity.id);
      if (player?.avatar.color === "teal") {
        clearTimeout(timeout);
        resolve();
      } else setTimeout(check, 10);
    };
    check();
  });
  writeRecovery({
    role: "player",
    endpoint,
    token: room.reconnectionToken,
    code: host.state.code,
    nickname: identity.nickname,
    playerId: identity.id,
  });
  room.reconnection.enabled = false;
  await room.leave(false);
  const statuses: PlayerRoomStatus[] = [];
  const recovered = createPlayerRoom(endpoint, "", "", (status) =>
    statuses.push(status),
  );
  await recovered.ready;
  const confirmed = statuses.find((status) => status.kind === "connected");
  assert.equal(confirmed?.kind, "connected");
  if (confirmed?.kind !== "connected")
    throw new Error("Player did not recover");
  assert.equal(confirmed.player.id, identity.id);
  assert.equal(confirmed.player.avatar.color, "teal");
  assert.equal(host.state.playerCount, 1);
  recovered.leave();
  await host.leave();
});

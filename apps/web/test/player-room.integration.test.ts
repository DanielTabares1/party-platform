import assert from "node:assert/strict";
import test from "node:test";
import { Client, type Room } from "@colyseus/sdk";
import type { PublicPartyRoomState } from "@party/contracts";
import { start } from "../../server/test/start.ts";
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
  assert.match(admissionErrorMessage("ROOM_CLOSED"), /cerró/);
  assert.match(admissionErrorMessage("HOST_DISCONNECTED"), /anfitrión/);
  assert.match(admissionErrorMessage("network"), /conexión/);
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

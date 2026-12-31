import assert from "node:assert/strict";
import test from "node:test";
import { Client, type Room } from "@colyseus/sdk";
import type { PublicPartyRoomState } from "@party/contracts";
import { start } from "./start.ts";

function nextState(room: Room<unknown, PublicPartyRoomState>) {
  return new Promise<PublicPartyRoomState>((resolve) =>
    room.onStateChange.once((state) => resolve(state)),
  );
}

test("host creation exposes isolated public state and rejects direct admission", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const client = new Client(endpoint);
  const first = await client.create<PublicPartyRoomState>("party");
  const second = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );

  const [firstState, secondState] = await Promise.all([
    nextState(first),
    nextState(second),
  ]);
  assert.equal(firstState.status, "LOBBY");
  assert.equal(firstState.playerCount, 0);
  assert.equal(firstState.maxPlayers, 16);
  assert.ok(firstState.id);
  assert.match(firstState.code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  assert.match(secondState.code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  assert.notEqual(firstState.code, secondState.code);
  assert.notEqual(firstState.id, secondState.id);
  assert.equal("hostId" in firstState, false);

  await assert.rejects(client.joinById<PublicPartyRoomState>(first.roomId));
  await first.leave();
  await second.leave();
});

test("the host can close its own room and the closed room cannot be reused", {
  timeout: 10000,
}, async (t) => {
  const endpoint = await start(t);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  const state = await nextState(host);
  assert.equal(state.status, "LOBBY");
  host.send("host:close");
  await new Promise<void>((resolve) => host.onLeave.once(() => resolve()));
  await assert.rejects(new Client(endpoint).joinById(host.roomId));

  const nextHost = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  const nextRoomState = await nextState(nextHost);
  assert.equal(nextRoomState.status, "LOBBY");
  assert.notEqual(nextRoomState.id, state.id);
  assert.notEqual(nextRoomState.code, state.code);
  await nextHost.leave();
});

test("host disconnection disposes its room", { timeout: 10000 }, async (t) => {
  const endpoint = await start(t);
  const host = await new Client(endpoint).create<PublicPartyRoomState>("party");
  await nextState(host);
  const closed = new Promise<void>((resolve) =>
    host.onLeave.once(() => resolve()),
  );
  await host.leave();
  await closed;

  await assert.rejects(new Client(endpoint).joinById(host.roomId));
  const replacement = await new Client(endpoint).create<PublicPartyRoomState>(
    "party",
  );
  const state = await nextState(replacement);
  assert.equal(state.status, "LOBBY");
  await replacement.leave();
});

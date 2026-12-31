import assert from "node:assert/strict";
import test from "node:test";
import { PartyRoom, RoomError } from "../src/party-room.ts";

test("empty lobbies have distinct, stable room and host IDs", () => {
  const room = new PartyRoom();
  const initial = room.snapshot();
  const other = new PartyRoom().snapshot();
  assert.equal(initial.status, "LOBBY");
  assert.deepEqual(initial.players, []);
  assert.ok(initial.id && initial.hostId);
  assert.notEqual(initial.id, other.id);
  assert.notEqual(initial.hostId, other.hostId);
  room.addPlayer("one", "Ada");
  room.removePlayer("one");
  assert.deepEqual(room.snapshot(), initial);
});

test("players sharing a nickname remain distinct by ID", () => {
  const room = new PartyRoom();
  room.addPlayer("one", " Ada ");
  room.addPlayer("two", "Ada");
  assert.throws(
    () => room.addPlayer("one", "Bea"),
    new RoomError("DUPLICATE_PLAYER_ID"),
  );
  assert.deepEqual(room.snapshot().players, [
    {
      id: "one",
      nickname: "Ada",
      connected: true,
      avatar: {
        color: "purple",
        body: "round",
        eyes: "normal",
        mouth: "smile",
      },
    },
    {
      id: "two",
      nickname: "Ada",
      connected: true,
      avatar: {
        color: "purple",
        body: "round",
        eyes: "normal",
        mouth: "smile",
      },
    },
  ]);
  room.removePlayer("one");
  assert.throws(
    () => room.removePlayer("one"),
    new RoomError("PLAYER_NOT_FOUND"),
  );
  assert.deepEqual(room.snapshot().players, [
    {
      id: "two",
      nickname: "Ada",
      connected: true,
      avatar: {
        color: "purple",
        body: "round",
        eyes: "normal",
        mouth: "smile",
      },
    },
  ]);
});

test("IDs must be nonblank and trimmed nicknames must have 1 to 20 Unicode code points", () => {
  const room = new PartyRoom();
  assert.throws(
    () => room.addPlayer(" ", "Ada"),
    new RoomError("INVALID_PLAYER_ID"),
  );
  for (const nickname of ["", " \t\n", "A".repeat(21)]) {
    assert.throws(
      () => room.addPlayer("one", nickname),
      new RoomError("INVALID_NICKNAME"),
    );
  }
  const longest = "🎉".repeat(20);
  room.addPlayer("one", " X ");
  room.addPlayer("two", ` ${longest} `);
  assert.deepEqual(room.snapshot().players, [
    {
      id: "one",
      nickname: "X",
      connected: true,
      avatar: {
        color: "purple",
        body: "round",
        eyes: "normal",
        mouth: "smile",
      },
    },
    {
      id: "two",
      nickname: longest,
      connected: true,
      avatar: {
        color: "purple",
        body: "round",
        eyes: "normal",
        mouth: "smile",
      },
    },
  ]);
});

test("16 players fit alongside the host and removal frees a slot", () => {
  const room = new PartyRoom();
  for (let i = 1; i <= 16; i++) room.addPlayer(String(i), "Player");
  const full = room.snapshot();
  assert.equal(full.players.length, 16);
  assert.throws(
    () => room.addPlayer("17", "Player"),
    new RoomError("ROOM_FULL"),
  );
  assert.deepEqual(room.snapshot(), full);
  room.removePlayer("5");
  room.addPlayer("17", "Player");
  const { players, hostId } = room.snapshot();
  assert.equal(hostId, full.hostId);
  assert.equal(players.length, 16);
  assert.ok(players.some(({ id }) => id === "17"));
  assert.ok(!players.some(({ id }) => id === "5"));
});

test("closing is terminal even after removing the last player", () => {
  const room = new PartyRoom();
  room.addPlayer("one", "Ada");
  room.close();
  assert.equal(room.snapshot().status, "CLOSED");
  room.removePlayer("one");
  room.close();
  assert.throws(
    () => room.addPlayer("two", "Bea"),
    new RoomError("ROOM_CLOSED"),
  );
  assert.equal(room.snapshot().status, "CLOSED");
  assert.deepEqual(room.snapshot().players, []);
});

test("snapshots cannot change membership, player data or room status", () => {
  const room = new PartyRoom();
  room.addPlayer("one", "Ada");
  const state = room.snapshot();
  assert.equal(Reflect.set(state.players[0], "nickname", "Bea"), false);
  Reflect.set(state.players, "length", 0);
  Reflect.set(state, "status", "CLOSED");
  assert.deepEqual(room.snapshot().players, [
    {
      id: "one",
      nickname: "Ada",
      connected: true,
      avatar: {
        color: "purple",
        body: "round",
        eyes: "normal",
        mouth: "smile",
      },
    },
  ]);
  assert.equal(room.snapshot().status, "LOBBY");
});

test("players receive a valid default avatar and invalid updates preserve it", () => {
  const room = new PartyRoom();
  room.addPlayer("one", "Ada");
  const before = room.snapshot().players[0]?.avatar;
  assert.deepEqual(before, {
    color: "purple",
    body: "round",
    eyes: "normal",
    mouth: "smile",
  });
  room.setPlayerAvatar("one", {
    color: "teal",
    body: "bean",
    eyes: "wide",
    mouth: "happy",
  });
  assert.deepEqual(room.snapshot().players[0]?.avatar, {
    color: "teal",
    body: "bean",
    eyes: "wide",
    mouth: "happy",
  });
  assert.throws(
    () =>
      room.setPlayerAvatar("one", {
        color: "#fff",
        body: "round",
        eyes: "normal",
        mouth: "smile",
      }),
    new RoomError("INVALID_AVATAR"),
  );
  assert.deepEqual(room.snapshot().players[0]?.avatar, {
    color: "teal",
    body: "bean",
    eyes: "wide",
    mouth: "happy",
  });
});

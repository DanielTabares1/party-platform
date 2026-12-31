import assert from "node:assert/strict";
import test from "node:test";
import {
  generateRoomCode,
  normalizeRoomCode,
  RoomCodeError,
  RoomCodeRegistry,
} from "../src/room-codes.ts";

test("generates six characters from the allowed alphabet", () => {
  const code = generateRoomCode(() => 0);
  assert.equal(code, "AAAAAA");
  assert.equal(code.length, 6);
  assert.equal(normalizeRoomCode(code), code);
});

test("normalizes whitespace and lowercase, rejecting malformed codes", () => {
  assert.equal(normalizeRoomCode("  abcd23\n"), "ABCD23");
  for (const code of ["ABCDE", "ABCDEFG", "ABC0EF", "ABCDEF-"]) {
    assert.throws(
      () => normalizeRoomCode(code),
      new RoomCodeError("INVALID_ROOM_CODE"),
    );
  }
});

test("handles collisions without overwriting and reuses codes after release", () => {
  const candidates = ["AAAAAA", "AAAAAA", "BBBBBB", "AAAAAA"];
  const registry = new RoomCodeRegistry(() => candidates.shift() ?? "CCCCCC");
  assert.equal(registry.register("room-one"), "AAAAAA");
  assert.equal(registry.register("room-two"), "BBBBBB");
  assert.equal(registry.resolve(" aaaaaa "), "room-one");
  registry.release("room-one");
  assert.equal(registry.resolve("AAAAAA"), undefined);
  assert.equal(registry.register("room-three"), "AAAAAA");
  assert.equal(registry.resolve("BBBBBB"), "room-two");
});

test("bounds collision retries and leaves registrations intact", () => {
  const registry = new RoomCodeRegistry(() => "AAAAAA");
  registry.register("room-one");
  assert.throws(
    () => registry.register("room-two"),
    new RoomCodeError("ROOM_CODE_EXHAUSTED"),
  );
  assert.equal(registry.resolve("AAAAAA"), "room-one");
  assert.equal(registry.resolve("BBBBBB"), undefined);
});

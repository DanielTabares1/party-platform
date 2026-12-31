import assert from "node:assert/strict";
import test from "node:test";
import { ControllerInputRegistry } from "../src/controller-input-registry.ts";
import type { ControllerInputMessage } from "@party/contracts";

const input = (sequence: number, a: "pressed" | "released" = "pressed") =>
  ({
    sequence,
    state: {
      buttons: { a, b: "released", x: "released", y: "released" },
      dpad: { x: 0, y: 0 },
      joystick: { x: 0, y: 0 },
    },
  }) satisfies ControllerInputMessage;

test("initializes neutral state and isolates cloned player snapshots", () => {
  const registry = new ControllerInputRegistry(() => 0);
  registry.addPlayer("one");
  registry.addPlayer("two");
  const initial = registry.snapshot("one");
  assert.equal(initial?.sequence, undefined);
  assert.equal(initial?.state.buttons.a, "released");
  assert.notEqual(
    initial?.state.buttons,
    registry.snapshot("one")?.state.buttons,
  );

  assert.equal(registry.accept("one", input(1)), true);
  const copied = registry.snapshot("one");
  assert.equal(copied?.state.buttons.a, "pressed");
  (copied?.state.buttons as { a: "pressed" | "released" }).a = "released";
  assert.equal(registry.snapshot("one")?.state.buttons.a, "pressed");
  assert.equal(registry.snapshot("two")?.sequence, undefined);
});

test("accepts first and gapped sequences, rejects duplicate, stale and malformed without advancing", () => {
  const registry = new ControllerInputRegistry(() => 0);
  registry.addPlayer("one");
  assert.equal(registry.accept("one", input(4)), true);
  for (const message of [
    input(4),
    input(3),
    { ...input(9), extra: true },
    null,
  ])
    assert.equal(registry.accept("one", message), false);
  assert.equal(registry.accept("one", input(8)), true);
  assert.equal(registry.snapshot("one")?.sequence, 8);
});

test("limits bursts, refills over time and keeps per-player buckets independent", () => {
  let now = 0;
  const registry = new ControllerInputRegistry(() => now);
  registry.addPlayer("one");
  registry.addPlayer("two");
  for (let sequence = 0; sequence < 15; sequence++)
    assert.equal(registry.accept("one", input(sequence)), true);
  assert.equal(registry.accept("one", input(15)), false);
  assert.equal(registry.accept("two", input(0)), true);
  now = 1000 / 60;
  assert.equal(registry.accept("one", input(15)), true);
  assert.equal(registry.snapshot("one")?.sequence, 15);
});

test("counts malformed attempts, neutralizes disconnects, resets reconnects and cleans up", () => {
  let now = 0;
  const registry = new ControllerInputRegistry(() => now);
  registry.addPlayer("one");
  assert.equal(registry.accept("one", input(1)), true);
  registry.disconnect("one");
  assert.equal(registry.snapshot("one")?.connected, false);
  assert.equal(registry.snapshot("one")?.state.buttons.a, "released");
  assert.equal(registry.accept("one", input(2)), false);
  registry.reconnect("one");
  assert.equal(registry.snapshot("one")?.sequence, undefined);
  assert.equal(registry.accept("one", input(0)), true);

  registry.addPlayer("limited");
  for (let index = 0; index < 15; index++)
    assert.equal(registry.accept("limited", null), false);
  assert.equal(registry.accept("limited", input(0)), false);
  registry.removePlayer("one");
  assert.equal(registry.snapshot("one"), undefined);
  registry.clear();
  assert.equal(registry.snapshot("limited"), undefined);
  now += 1000;
});

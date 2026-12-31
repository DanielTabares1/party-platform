import assert from "node:assert/strict";
import test from "node:test";
import { DigitalInputState } from "../src/digital-input.ts";

test("digital input preserves independent transitions and safe snapshots", () => {
  const input = new DigitalInputState();
  const changes: boolean[] = [];
  input.subscribe((state) => changes.push(state.a));
  const initial = input.getSnapshot();
  assert.equal(initial.a, false);
  input.setPressed("a", true);
  input.setPressed("a", true);
  input.setPressed("b", true);
  input.setPressed("a", false);
  assert.deepEqual(changes, [true, true, false]);
  assert.equal(input.getSnapshot().b, true);
  assert.equal(initial.b, false);
  input.reset();
  input.reset();
  assert.equal(input.getSnapshot().b, false);
  assert.equal(changes.length, 4);
});

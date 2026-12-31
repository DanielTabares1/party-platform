import assert from "node:assert/strict";
import test from "node:test";
import {
  createNeutralControllerInputState,
  isControllerInputMessage,
  type ControllerInputMessage,
} from "../../../packages/contracts/src/index.ts";

test("accepts simultaneous digital and diagonal analog and dpad input", () => {
  const message: ControllerInputMessage = {
    sequence: 0,
    state: {
      buttons: { a: "pressed", b: "pressed", x: "released", y: "pressed" },
      dpad: { x: -1, y: 1 },
      joystick: { x: Math.SQRT1_2, y: Math.SQRT1_2 },
    },
  };
  assert.equal(isControllerInputMessage(message), true);
});

test("creates independent complete neutral states", () => {
  const first = createNeutralControllerInputState();
  const second = createNeutralControllerInputState();
  assert.deepEqual(first, {
    buttons: { a: "released", b: "released", x: "released", y: "released" },
    dpad: { x: 0, y: 0 },
    joystick: { x: 0, y: 0 },
  });
  assert.notEqual(first.buttons, second.buttons);
  assert.notEqual(first.dpad, second.dpad);
  assert.notEqual(first.joystick, second.joystick);
});

test("rejects malformed payloads, button states, identifiers and axes", () => {
  const valid: ControllerInputMessage = {
    sequence: 1,
    state: {
      buttons: { a: "released", b: "released", x: "released", y: "released" },
      dpad: { x: 0, y: 0 },
      joystick: { x: 0, y: 0 },
    },
  };
  const invalid = [
    null,
    {},
    { ...valid, extra: true },
    { ...valid, state: { ...valid.state, extra: true } },
    {
      ...valid,
      state: { ...valid.state, buttons: { ...valid.state.buttons, a: "down" } },
    },
    {
      ...valid,
      state: {
        ...valid.state,
        buttons: { ...valid.state.buttons, z: "pressed" },
      },
    },
    { ...valid, state: { ...valid.state, dpad: { x: 2, y: 0 } } },
    { ...valid, state: { ...valid.state, joystick: { x: 0, y: 0, z: 0 } } },
  ];
  for (const value of invalid)
    assert.equal(isControllerInputMessage(value), false);
});

test("rejects analog values outside the unit circle and non-finite values", () => {
  const message = (x: number, y: number) => ({
    sequence: 1,
    state: {
      buttons: { a: "released", b: "released", x: "released", y: "released" },
      dpad: { x: 0, y: 0 },
      joystick: { x, y },
    },
  });
  assert.equal(isControllerInputMessage(message(1, 0)), true);
  assert.equal(isControllerInputMessage(message(0.6, 0.8)), true);
  for (const input of [
    message(1.01, 0),
    message(0.8, 0.8),
    message(Number.NaN, 0),
    message(0, Number.POSITIVE_INFINITY),
  ]) {
    assert.equal(isControllerInputMessage(input), false);
  }
});

test("rejects invalid sequence numbers and leaves payloads unchanged", () => {
  const valid = {
    sequence: 2,
    state: {
      buttons: { a: "pressed", b: "released", x: "released", y: "released" },
      dpad: { x: 1, y: -1 },
      joystick: { x: 0.3, y: 0.4 },
    },
  };
  const before = structuredClone(valid);
  assert.equal(isControllerInputMessage(valid), true);
  assert.deepEqual(valid, before);
  for (const sequence of [
    -1,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ]) {
    assert.equal(isControllerInputMessage({ ...valid, sequence }), false);
  }
});

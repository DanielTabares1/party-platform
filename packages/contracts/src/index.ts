export type HealthResponse = { status: "ok" };

export const CONTROLLER_BUTTONS = ["a", "b", "x", "y"] as const;
export type ControllerButton = (typeof CONTROLLER_BUTTONS)[number];
export type DigitalButtonState = "pressed" | "released";
export type DirectionalAxis = -1 | 0 | 1;

export type DigitalControls = Readonly<
  Record<ControllerButton, DigitalButtonState>
>;
export type DirectionalPadState = {
  readonly x: DirectionalAxis;
  readonly y: DirectionalAxis;
};
export type AnalogInput = {
  readonly x: number;
  readonly y: number;
};
export type ControllerInputState = {
  readonly buttons: DigitalControls;
  readonly dpad: DirectionalPadState;
  readonly joystick: AnalogInput;
};
export type ControllerInputMessage = {
  readonly sequence: number;
  readonly state: ControllerInputState;
};

export function createNeutralControllerInputState(): ControllerInputState {
  return {
    buttons: { a: "released", b: "released", x: "released", y: "released" },
    dpad: { x: 0, y: 0 },
    joystick: { x: 0, y: 0 },
  };
}

function hasExactKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
): boolean {
  const actual = Object.keys(value);
  return (
    actual.length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAxis(value: unknown): value is DirectionalAxis {
  return value === -1 || value === 0 || value === 1;
}

function isAnalogInput(value: unknown): value is AnalogInput {
  if (!isRecord(value) || !hasExactKeys(value, ["x", "y"])) return false;
  const { x, y } = value;
  return (
    typeof x === "number" &&
    Number.isFinite(x) &&
    typeof y === "number" &&
    Number.isFinite(y) &&
    Math.hypot(x, y) <= 1 + Number.EPSILON
  );
}

export function isControllerInputMessage(
  value: unknown,
): value is ControllerInputMessage {
  if (!isRecord(value) || !hasExactKeys(value, ["sequence", "state"]))
    return false;
  if (!Number.isSafeInteger(value.sequence) || (value.sequence as number) < 0)
    return false;
  const state = value.state;
  if (!isRecord(state) || !hasExactKeys(state, ["buttons", "dpad", "joystick"]))
    return false;
  const buttons = state.buttons;
  if (!isRecord(buttons) || !hasExactKeys(buttons, CONTROLLER_BUTTONS))
    return false;
  if (
    !CONTROLLER_BUTTONS.every(
      (button) =>
        buttons[button] === "pressed" || buttons[button] === "released",
    )
  )
    return false;
  const dpad = state.dpad;
  if (
    !isRecord(dpad) ||
    !hasExactKeys(dpad, ["x", "y"]) ||
    !isAxis(dpad.x) ||
    !isAxis(dpad.y)
  )
    return false;
  return isAnalogInput(state.joystick);
}

export type SmokeState = { readonly count: number };
export type SmokeCommand = { type: "increment"; value: 1 };

export type RoomId = string;
export type RoomCode = string;
export type HostId = string;
export type PlayerId = string;
export type RoomStatus = "LOBBY" | "CLOSED";

export type AvatarConfig = {
  readonly color:
    | "purple"
    | "yellow"
    | "teal"
    | "coral"
    | "blue"
    | "green"
    | "orange"
    | "lavender";
  readonly body: "round" | "square" | "bean";
  readonly eyes: "normal" | "wide" | "closed";
  readonly mouth: "happy" | "smile" | "surprised";
};

export type Player = {
  readonly id: PlayerId;
  readonly nickname: string;
  readonly connected: boolean;
  readonly avatar: AvatarConfig;
};

export type PartyRoomState = {
  readonly id: RoomId;
  readonly hostId: HostId;
  readonly status: RoomStatus;
  readonly players: readonly Player[];
};

export type PublicPartyRoomState = {
  readonly id: RoomId;
  readonly code: RoomCode;
  readonly status: RoomStatus;
  readonly playerCount: number;
  readonly maxPlayers: 16;
  readonly hostConnected: boolean;
  readonly players: readonly Player[];
};

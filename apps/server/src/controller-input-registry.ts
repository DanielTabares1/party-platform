import {
  createNeutralControllerInputState,
  isControllerInputMessage,
  type ControllerInputMessage,
  type ControllerInputState,
} from "@party/contracts";

const INPUT_RATE_PER_SECOND = 60;
const INPUT_BURST_CAPACITY = 15;

type PlayerInput = {
  connected: boolean;
  sequence: number | undefined;
  state: ControllerInputState;
  tokens: number;
  lastRefill: number;
};

export type ControllerInputSnapshot = Readonly<{
  connected: boolean;
  sequence: number | undefined;
  state: ControllerInputState;
}>;

export class ControllerInputRegistry {
  readonly #players = new Map<string, PlayerInput>();
  readonly #now: () => number;

  constructor(now: () => number = () => performance.now()) {
    this.#now = now;
  }

  addPlayer(playerId: string): void {
    this.#players.set(playerId, this.#newPlayer());
  }

  accept(playerId: string, payload: unknown): boolean {
    const player = this.#players.get(playerId);
    if (!player || !this.#takeToken(player) || !player.connected) return false;
    if (!isControllerInputMessage(payload)) return false;
    if (player.sequence !== undefined && payload.sequence <= player.sequence)
      return false;
    player.sequence = payload.sequence;
    player.state = cloneState(payload.state);
    return true;
  }

  disconnect(playerId: string): void {
    const player = this.#players.get(playerId);
    if (!player) return;
    player.connected = false;
    player.state = createNeutralControllerInputState();
  }

  reconnect(playerId: string): void {
    if (this.#players.has(playerId))
      this.#players.set(playerId, this.#newPlayer());
  }

  removePlayer(playerId: string): void {
    this.#players.delete(playerId);
  }

  snapshot(playerId: string): ControllerInputSnapshot | undefined {
    const player = this.#players.get(playerId);
    if (!player) return undefined;
    return {
      connected: player.connected,
      sequence: player.sequence,
      state: cloneState(player.state),
    };
  }

  clear(): void {
    this.#players.clear();
  }

  #newPlayer(): PlayerInput {
    return {
      connected: true,
      sequence: undefined,
      state: createNeutralControllerInputState(),
      tokens: INPUT_BURST_CAPACITY,
      lastRefill: this.#now(),
    };
  }

  #takeToken(player: PlayerInput): boolean {
    const now = this.#now();
    const elapsed = Math.max(0, now - player.lastRefill);
    player.tokens = Math.min(
      INPUT_BURST_CAPACITY,
      player.tokens + elapsed * (INPUT_RATE_PER_SECOND / 1000),
    );
    player.lastRefill = now;
    if (player.tokens < 1) return false;
    player.tokens -= 1;
    return true;
  }
}

function cloneState(state: ControllerInputState): ControllerInputState {
  return {
    buttons: { ...state.buttons },
    dpad: { ...state.dpad },
    joystick: { ...state.joystick },
  };
}

export type { ControllerInputMessage };

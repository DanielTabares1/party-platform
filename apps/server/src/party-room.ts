import { randomUUID } from "node:crypto";
import type {
  HostId,
  PartyRoomState,
  Player,
  PlayerId,
  RoomId,
  RoomStatus,
} from "@party/contracts";

const MAX_PLAYERS = 16;
const MAX_NICKNAME_LENGTH = 20;

export function normalizeNickname(nickname: string): string | undefined {
  const trimmed = nickname.trim();
  return trimmed && [...trimmed].length <= MAX_NICKNAME_LENGTH
    ? trimmed
    : undefined;
}

type RoomErrorCode =
  | "ROOM_CLOSED"
  | "ROOM_FULL"
  | "INVALID_PLAYER_ID"
  | "DUPLICATE_PLAYER_ID"
  | "INVALID_NICKNAME"
  | "PLAYER_NOT_FOUND";

export class RoomError extends Error {
  readonly code: RoomErrorCode;

  constructor(code: RoomErrorCode) {
    super(code);
    this.name = "RoomError";
    this.code = code;
  }
}

export class PartyRoom {
  readonly #id: RoomId = randomUUID();
  readonly #hostId: HostId = randomUUID();
  readonly #players = new Map<PlayerId, Player>();
  #status: RoomStatus = "LOBBY";

  snapshot(): PartyRoomState {
    return {
      id: this.#id,
      hostId: this.#hostId,
      status: this.#status,
      players: [...this.#players.values()],
    };
  }

  addPlayer(id: PlayerId, nickname: string): void {
    if (this.#status !== "LOBBY") throw new RoomError("ROOM_CLOSED");
    if (!id.trim()) throw new RoomError("INVALID_PLAYER_ID");
    if (this.#players.has(id)) throw new RoomError("DUPLICATE_PLAYER_ID");
    if (this.#players.size >= MAX_PLAYERS) throw new RoomError("ROOM_FULL");

    const trimmed = normalizeNickname(nickname);
    if (!trimmed) {
      throw new RoomError("INVALID_NICKNAME");
    }
    this.#players.set(
      id,
      Object.freeze({ id, nickname: trimmed, connected: true }),
    );
  }

  setPlayerConnected(id: PlayerId, connected: boolean): void {
    const player = this.#players.get(id);
    if (!player) throw new RoomError("PLAYER_NOT_FOUND");
    this.#players.set(id, Object.freeze({ ...player, connected }));
  }

  removePlayer(id: PlayerId): void {
    if (!this.#players.delete(id)) throw new RoomError("PLAYER_NOT_FOUND");
  }

  close(): void {
    this.#status = "CLOSED";
  }
}

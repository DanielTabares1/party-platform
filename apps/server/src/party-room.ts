import { randomUUID } from "node:crypto";
import type {
  AvatarConfig,
  HostId,
  PartyRoomState,
  Player,
  PlayerId,
  RoomId,
  RoomStatus,
} from "@party/contracts";

const AVATAR_COLORS = [
  "purple",
  "yellow",
  "teal",
  "coral",
  "blue",
  "green",
  "orange",
  "lavender",
] as const;
const AVATAR_BODIES = ["round", "square", "bean"] as const;
const AVATAR_EYES = ["normal", "wide", "closed"] as const;
const AVATAR_MOUTHS = ["happy", "smile", "surprised"] as const;

const MAX_PLAYERS = 16;
const MAX_NICKNAME_LENGTH = 20;
export const DEFAULT_AVATAR: AvatarConfig = Object.freeze({
  color: "purple",
  body: "round",
  eyes: "normal",
  mouth: "smile",
});

export function isAvatarConfig(value: unknown): value is AvatarConfig {
  if (typeof value !== "object" || value === null) return false;
  const avatar = value as Record<string, unknown>;
  return (
    Object.keys(avatar).length === 4 &&
    AVATAR_COLORS.includes(avatar.color as (typeof AVATAR_COLORS)[number]) &&
    AVATAR_BODIES.includes(avatar.body as (typeof AVATAR_BODIES)[number]) &&
    AVATAR_EYES.includes(avatar.eyes as (typeof AVATAR_EYES)[number]) &&
    AVATAR_MOUTHS.includes(avatar.mouth as (typeof AVATAR_MOUTHS)[number])
  );
}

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
  | "INVALID_AVATAR"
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
      Object.freeze({
        id,
        nickname: trimmed,
        connected: true,
        avatar: DEFAULT_AVATAR,
      }),
    );
  }

  setPlayerAvatar(id: PlayerId, avatar: unknown): void {
    const player = this.#players.get(id);
    if (!player) throw new RoomError("PLAYER_NOT_FOUND");
    if (!isAvatarConfig(avatar)) throw new RoomError("INVALID_AVATAR");
    this.#players.set(
      id,
      Object.freeze({ ...player, avatar: Object.freeze({ ...avatar }) }),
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

export type HealthResponse = { status: "ok" };

export type SmokeState = { readonly count: number };
export type SmokeCommand = { type: "increment"; value: 1 };

export type RoomId = string;
export type RoomCode = string;
export type HostId = string;
export type PlayerId = string;
export type RoomStatus = "LOBBY" | "CLOSED";

export type Player = {
  readonly id: PlayerId;
  readonly nickname: string;
  readonly connected: boolean;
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

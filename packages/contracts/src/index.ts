export type HealthResponse = { status: "ok" };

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

import { schema, t } from "@colyseus/schema";

export const PartyRoomNetworkState = schema({
  id: t.string(),
  code: t.string(),
  status: t.string().default("LOBBY"),
  playerCount: t.number().default(0),
  maxPlayers: t.number().default(16),
});

export type PartyRoomNetworkStateInstance = InstanceType<
  typeof PartyRoomNetworkState
>;

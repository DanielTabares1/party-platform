# Networking contracts

## Party room lifecycle (M1-002)

The server registers the `party` room type in every environment. Create a room
with the Colyseus `create("party")` flow. Each creation constructs a new
`PartyRoom` domain instance and receives server-generated room and host IDs.
The first connection reserved by Colyseus for that newly created room is
authorized as its host. The room is private and accepts no subsequent
connections; player admission is not available in this milestone.

The synchronized `PublicPartyRoomState` contains only `id`, `status`,
`code`, `playerCount` and `maxPlayers`. Initial values are `LOBBY`, a generated
six-character room code, `0` and `16`. Codes use
`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, are generated with Node.js cryptographic
randomness, and are unique among active party rooms. The server-local in-memory
registry can resolve a trimmed, case-insensitive code to its Colyseus room ID;
malformed codes are rejected and unknown valid codes return no room. It does
not expose a public lookup or enumeration endpoint. Reservations are released
when room creation fails or the room closes or disposes, so codes can be reused
afterward. A code does not grant host privileges.
Host identity and any connection credentials are kept server-side and are not
included in state or logs. Matchmaking metadata mirrors the public status,
player count and capacity.

The host may send the `host:close` message with any payload (ignored) to close
the room. Other senders are ignored. A host disconnect closes the domain and
disposes the Colyseus room immediately. Closing is terminal; the room is locked
and disconnected, and future admission is rejected. Colyseus generates a new
room for each later `create("party")` request.

## Development smoke room

The `smoke` room remains development-only and is not part of the party room
contract.

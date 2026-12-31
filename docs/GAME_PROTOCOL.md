# Game and room protocol

## Public party room state

`PublicPartyRoomState` is the network-safe room projection: server-generated
room `id`, `status` (`LOBBY` or `CLOSED`), `playerCount`, and fixed
`maxPlayers` capacity of 16. It deliberately omits the domain's host ID and
all connection credentials. It includes a stable six-character `code` from
`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Codes are unique among active party rooms.
The host is a room owner, not a player slot, so a new room has zero players.
Room codes identify rooms and are not authentication credentials.

## Host command

`host:close` requests irreversible room closure. The server accepts it only
from the session authorized as host when the room was created. No player
commands or player admission are available yet.

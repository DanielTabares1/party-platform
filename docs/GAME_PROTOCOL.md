# Game and room protocol

## Public party room state

`PublicPartyRoomState` is the network-safe room projection: server-generated
room `id`, `status` (`LOBBY` or `CLOSED`), `playerCount`, fixed `maxPlayers`
capacity of 16, and each player's public `id` and `nickname`. It deliberately
omits the domain's host ID and all connection credentials. It includes a
stable six-character `code` from
`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Codes are unique among active party rooms.
The host is a room owner, not a player slot, so a new room has zero players.
Room codes identify rooms and authorize player admission, but never grant host
privileges.

## Host command

`host:close` requests irreversible room closure. The server accepts it only
from the session authorized as host when the room was created.

## Player admission and public player state (M1-004)

Players request admission with `POST /party/join` and JSON `{ "code": string,
"nickname": string }`. The server normalizes and resolves the room code, then
uses Colyseus `matchMaker.joinById` to reserve a seat. The room independently
validates the code and nickname during `onAuth`; a room ID by itself never
authorizes admission. The client consumes the returned Colyseus seat
reservation. Admission errors are JSON `{ "error": code }` with one of
`INVALID_ROOM_CODE`, `ROOM_NOT_FOUND`, `ROOM_CLOSED`, `ROOM_FULL`,
`INVALID_NICKNAME`, or `UNAUTHORIZED_ADMISSION`.

The server creates each player's UUID and binds it to the authorized session.
The synchronized `players` array contains only each player's public `id` and
trimmed `nickname`; `playerCount` equals authoritative domain membership. The
host is excluded from this list and the 16 player slots. Disconnect removes
the player immediately. Closing a room disconnects its host and all players.

# Game and room protocol

## Public party room state

`PublicPartyRoomState` is the network-safe room projection: server-generated
room `id`, `status` (`LOBBY` or `CLOSED`), `playerCount`, fixed `maxPlayers`
capacity of 16, `hostConnected`, and each player's public `id`, `nickname` and
`connected` status. It deliberately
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
`INVALID_NICKNAME`, `UNAUTHORIZED_ADMISSION`, or `HOST_DISCONNECTED`.

The server creates each player's UUID and binds it to the authorized session.
After joining, a player client can send `player:identify`. The server resolves
the sender's session to its player membership and replies privately with
`player:identity` containing that player's server-generated ID and confirmed
nickname. This request/reply is available only to an admitted session; the
identity message is not part of synchronized public state.
The synchronized `players` array contains only each player's public identity,
nickname and connection status; `playerCount` equals authoritative domain
membership. The host is excluded from this list and the 16 player slots.
Unexpected disconnection reserves membership and the slot for the reconnection
grace period. Voluntary departure removes it immediately. Closing a room
disconnects its host and all players.

## Session recovery (M1-005)

Colyseus `onDrop` and `allowReconnection(client, seconds)` reserve the original
session for a configurable grace period (30 seconds by default, configured by
`PARTY_RECONNECTION_GRACE_SECONDS`). Clients recover with the SDK's
`Client.reconnect(room.reconnectionToken)` API. The token is private client
state and is never included in synchronized room state or server logs. A
successful recovery keeps the original player ID or host authority. Player
expiration releases its slot; host expiration closes the room and releases its
code. New player admissions are rejected while the host is disconnected.

The browser keeps the current Colyseus reconnection token and minimum role
context in `sessionStorage`, scoped to normalized server endpoint and host or
player role. Tokens never appear in URLs, public room state, rendered text or
logs. Reload recovery calls `Client.reconnect` with the stored token; it never
rejoins by room code or creates a replacement session. The server remains
authoritative about token validity and grace-period expiration. Failed reload
recovery clears the stale record. Browser storage is best effort, so blocked
storage disables reload recovery without breaking admission or departure.

## Avatar customization (M2-006)

Each public player includes `avatar: { color, body, eyes, mouth }`. Supported
colors are `purple`, `yellow`, `teal`, `coral`, `blue`, `green`, `orange` and
`lavender`; bodies are `round`, `square` and `bean`; eyes are `normal`, `wide`
and `closed`; mouths are `happy`, `smile` and `surprised`. New players receive
`{ color: "purple", body: "round", eyes: "normal", mouth: "smile" }`.

An admitted player may send `player:avatar:update` with an `AvatarConfig`
object while the room is in `LOBBY`. The server resolves ownership from the
authorized sender session, validates each identifier and replies privately
with `player:avatar:result` (`{ ok: true }` or
`{ ok: false, error: "INVALID_AVATAR" }`). Invalid values leave the current
configuration intact. Accepted configurations synchronize through public
player state and remain on the same membership during temporary recovery.
Host sessions and unadmitted clients cannot update a player.

## Controller input (M3-001)

An admitted controller sends `controller:input` with the complete snapshot
`{ sequence, state }`. The sequence is a non-negative safe integer that
increases monotonically within the current input session. It is session-local;
future server integration must define how a new input session starts after a
reset or reconnection. The payload contains no player or room identity, scores,
positions, credentials or client timestamp. The server derives player identity
from the authenticated room connection.

`state.buttons` has the fixed `a`, `b`, `x` and `y` identifiers, each set to
`pressed` or `released`. All button values are present in each snapshot, so
multiple buttons can be pressed at once. `state.dpad` has integer `x` and `y`
axes in `-1`, `0` or `1`. Negative X is left, positive X is right, negative Y
is up and positive Y is down; both axes may be nonzero for diagonal input.
`state.joystick` has finite numeric `x` and `y` values whose vector magnitude
is at most 1. Its neutral position is `(0, 0)` and it uses the same axis
directions as the dpad. Digital and analog controls are independent inputs.

A neutral snapshot releases every button and sets both axes of both controls
to zero. Clients send a complete snapshot when controls change and must send
neutral state when no controls are active. The server accepts this message
only from an admitted, connected player session, and derives the player ID
from that session. Host messages and client-supplied identity fields are
rejected. A room-local registry retains only the latest accepted snapshot and
sequence; snapshots are private and are not synchronized through Colyseus
schemas. Sequences must strictly increase within the current connection
session; gaps are allowed. Invalid, duplicate and stale messages leave
accepted state unchanged. Each player has a token bucket with a 60
message/second refill rate and burst capacity of 15; attempts consume tokens
even when malformed. Excess messages are discarded without acknowledgements.
Disconnect neutralizes input, reconnection starts a neutral input session
with a reset sequence and limit, and departure or room disposal removes
retained state. Input inactivity expiry, dynamic layouts and explicit short
press/release transition handling remain future requirements.

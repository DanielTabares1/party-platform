# Networking contracts

## Party room lifecycle (M1-002)

The server registers the `party` room type in every environment. Create a room
with the Colyseus `create("party")` flow. Each creation constructs a new
`PartyRoom` domain instance and receives server-generated room and host IDs.
The first connection reserved by Colyseus for that newly created room is
authorized as its host. The room is private; later connections must use the
player admission flow below.

The synchronized `PublicPartyRoomState` contains `id`, `status`, `code`,
`playerCount`, `maxPlayers`, `hostConnected`, and public player `id`,
`nickname` and `connected` fields.
Initial values are `LOBBY`, a generated six-character room code, `0`, `16`,
and an empty player list. Codes use
`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, are generated with Node.js cryptographic
randomness, and are unique among active party rooms. The server-local in-memory
registry can resolve a trimmed, case-insensitive code to its Colyseus room ID;
malformed codes are rejected and unknown valid codes return no room. There is
no public room enumeration; only the code-based admission route resolves a
submitted code. Reservations are released
when room creation fails or the room closes or disposes, so codes can be reused
afterward. A code does not grant host privileges.
Host identity and recovery credentials are private and are not included in
state or logs. Matchmaking metadata mirrors the public status,
player count and capacity.

The host may send the `host:close` message with any payload (ignored) to close
the room. Other senders are ignored. A temporary host disconnect preserves the
room and code for the reconnection grace period and rejects new admissions.
The admission endpoint returns `HOST_DISCONNECTED` during that period. An
expired host session closes the domain and disposes the Colyseus room.
Closing is terminal; the room is locked
and disconnected, and future admission is rejected. Colyseus generates a new
room for each later `create("party")` request.

## Player admission (M1-004)

Clients submit `{ code, nickname }` to `POST /party/join`. The server resolves
the code through the in-memory registry and reserves a seat using Colyseus
matchmaking. The room's `onAuth` validates the same code against its room ID,
checks the nickname, and returns server-generated player identity data for the
session. Direct room-ID joins without admission options are rejected. The
private party room allows 17 connections total: one host and 16 players; seat
reservations and the Colyseus client limit enforce the boundary during
concurrent requests. Failed reservations expire under Colyseus seat
reservation handling. Unexpected player drops retain membership and their slot
until recovery or grace expiration. Voluntary leave removes membership
immediately. Colyseus reconnection tokens authorize recovery for the same
session; tokens are not part of public state or logs. Host closure locks and
disconnects the entire room and releases its code.

The `/join` browser route validates and normalizes the code and nickname before
posting to the admission endpoint. It consumes the returned Colyseus seat
reservation and waits for the room connection plus a private `player:identify`
request/reply to confirm its server-generated player ID. The player ID is
matched against synchronized public membership; nickname equality and array
ordering are not used to identify the local player. Leaving the route aborts
pending HTTP work and leaves any late room connection. Automatic reconnect and
reload recovery use the stored Colyseus session token as documented below.

### Controller input (M3-002)

Admitted player sessions may send `controller:input` with the M3-001 complete
snapshot contract while the room is open. The room resolves the player from
the authorized session map; host, unknown and unavailable sessions cannot
change controller state. Client identity fields are not used. Input is
collected privately in a registry owned by each party room and is not added to
the public Colyseus schema. The registry stores only the latest accepted
snapshot and sequence for each member.

Sequences strictly increase within an input session, may skip values, and
reset after successful reconnection. Invalid, duplicate and stale messages do
not update input. A per-player token bucket refills at 60 messages per second
and holds 15 messages. Every received attempt consumes a token, including
malformed attempts; excess messages are discarded without per-message replies
or logs. Temporary disconnection neutralizes input while preserving the
membership and seat. Reconnection keeps the player ID and resets input state,
sequence and rate limit. Voluntary leave or expiration removes the entry, and
room closure or disposal clears the registry. See the controller contract in
`GAME_PROTOCOL.md` for the payload shape.

For local development, start the server and web app with `pnpm dev`. Open
`/host`, create a room, then scan its QR or visit `/join?code=ROOMCODE` on a
second browser/device. Enter an apodo and confirm it appears in the host lobby;
use **Salir de la sala** to confirm removal. The automated web integration test
also exercises real admission, duplicate nicknames and voluntary leave against
the local Colyseus server.

## Development smoke room

### Browser session recovery (M2-007)

The host and player routes store the current Colyseus reconnection token in
`sessionStorage`, scoped to the configured server endpoint and role. Reloads
call `Client.reconnect` and restore the same authoritative session; they do not
create another room or player. Unexpected drops use the SDK's bounded retry
policy. Explicit player departure, host closure and terminal recovery failure
clear the stored record. Browser storage is best effort and does not extend the
server's grace period. Recovery is limited to the same tab/browser and server
instance. Automated real-client recovery coverage exercises host authority,
player identity, avatar retention and single membership. Responsive real
browser review remains pending.

The installed SDK defaults `reconnection.minUptime` to 5 seconds. Both browser
roles set it to zero so an early Wi-Fi drop is eligible for recovery. The SDK
uses at most eight in-page reconnect attempts; reload recovery also retries at
most eight times with capped exponential delays. A terminal `onLeave` clears
the token; `onDrop` and transient `onError` retain it and leave the current
view in its reconnecting state.

The `smoke` room remains development-only and is not part of the party room
contract.

## Web host lifecycle (M2-003)

The production `/host` route creates a `party` room only after the host
activates **Crear sala**, using the same `VITE_SERVER_URL` endpoint as the
development smoke client (default `http://127.0.0.1:3000`). The host consumes
the public synchronized snapshot for its server-generated access code, player
count, capacity and host connection status. It never creates room codes or
supplies host identity.

The host's **Cerrar sala** action sends the existing authorized `host:close`
message. The interface reports closure after the room leaves in response to
that request; an unexpected leave is shown as a connection loss and is not
reported as confirmed closure. Leaving `/host` intentionally leaves the owned
Colyseus session, which closes the room through the server's existing host
leave behavior. A room creation that resolves after navigation is immediately
left, allowing that same server behavior to dispose the late room. The client
removes its state, error and leave listeners when the host route unmounts.
Automatic frontend reconnection uses the bounded SDK retry policy; reload
recovery uses the same stored host token and never creates a replacement room.

## Shared-screen lobby and player QR (M2-004)

After host creation, `/host` renders the lobby from the same Colyseus host
session and its synchronized `PublicPartyRoomState`. The lobby displays the
server code, server occupancy and public player membership; it does not keep a
second player list. A disconnected member remains in its slot until the server
removes that member.

The lobby generates its QR locally in the browser with `qrcode@1.5.4` (MIT),
which is compatible with the current Vite browser build. It contains only
`{frontend-origin}/join?code={public-room-code}` and does not use an external QR
service. By default the frontend origin is `window.location.origin`. Set
`VITE_PUBLIC_WEB_URL` at frontend build time to an HTTP or HTTPS origin that
player devices can reach, for example `https://play.example`. The value must
contain only the origin (no path, query, fragment or credentials); invalid
values show a configuration error and suppress the QR. Loopback origins such
as `localhost` and `127.0.0.1` are marked as potentially unreachable from
other devices. The `/join` route retains the `code` query parameter for the
player admission work in M2-005.

## working Local network commands for dev runtime

for backend: 
```pwsh
$env:HOST = "192.168.101.6"
$env:PORT = "3000"
pnpm.cmd --filter @party/server dev`
```

for frontend:
```pwsh
$env:VITE_SERVER_URL = "http://192.168.101.6:3000"
$env:VITE_PUBLIC_WEB_URL = "http://192.168.101.6:5173"
pnpm.cmd --filter @party/web exec vite --host 192.168.101.6 --port 5173 --strictPort
```

# Architecture

## Applications

- apps/web: Host and controller interfaces.
- apps/server: Authoritative multiplayer server.

## Packages

- contracts: Shared messages and domain types.
- game-core: Game lifecycle and runtime contracts.
- controller-kit: Reusable mobile controls.
- minigames: Independent game implementations.

## Dependency rules

- Contracts must not depend on applications.
- Game core must not depend on React or Phaser.
- Server must not import browser rendering code.
- Controllers must not calculate authoritative results.
- Host must not determine winners.
- Minigames must not import other minigames.

## Runtime

- Single server process for MVP.
- In-memory room state.
- WebSocket communication.
- Server-authoritative simulation.
- Same game logic for cloud and LAN.

## Room domain

`PartyRoom` in `apps/server/src/party-room.ts` owns membership and the
one-way transition from `LOBBY` to `CLOSED` independently of Colyseus.
Each room generates its own room and host IDs. The host is separate from
the 16 player slots. Callers supply stable player IDs independent of network
sessions. Only public snapshot types are shared through `@party/contracts`.

## Persistence

No database required for MVP.
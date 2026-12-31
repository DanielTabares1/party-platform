# Current Project State

## Active milestone

M1

## Completed

- Product scope defined and technology stack selected.
- M0-001 - Initialized the TypeScript monorepo, web app and HTTP server.
- M0-002 - Integrated Colyseus with a development-only shared counter,
  configurable endpoints and automated multiplayer tests.
- M0-003 - Integrated Phaser 3 with a reusable React host, lifecycle tests
  and a development-only [rendering demo](RENDERING.md).
- M0-004 - Added [continuous integration](../.github/workflows/ci.yml)
  for pull requests and pushes to `main`, and defined LF line endings.
- M1-001 - Implemented the room and player domain, public snapshots,
  membership rules and terminal room closure with six unit tests.
- M1-002 - Integrated authoritative Colyseus party room creation, host-only
  closure, public synchronized state, lifecycle cleanup and multiplayer tests.
- M1-003 - Added cryptographically generated room codes, server-local room
  resolution, synchronized code state, lifecycle cleanup and unit and
  multiplayer integration coverage.
- M1-004 - Added code-based Colyseus player admission, server-generated player
  identities, synchronized public player state, capacity enforcement, leave
  cleanup and admission protocol documentation.
- M1-005 - Added Colyseus player and host reconnection, configurable grace
  periods, public connection status, expiration cleanup, integration coverage
  and session recovery documentation.

## Next task

No further M1 task is specified yet.

## Blockers

None.

## Known limitations

- The smoke room is for development only and keeps state in memory.
- Multiplayer performance and mobile browser compatibility remain unvalidated.
- Keep TypeScript 7.1.2 with `patches/colyseus-sdk-0.18.11.patch`.
  Without the patch, TypeScript 7.1.2, 7.0.2 and 6.0.3 all report TS2344
  in both DELETE overloads in `@colyseus/sdk/build/HTTP.d.ts` (lines 93–94).
  The pnpm patch aligns the generic defaults with their constraints and
  changes only declarations. Retest without it when upgrading the SDK.

## Last verification

On Node.js 26.15.1 and pnpm 12.31.0, `pnpm check` and `pnpm build` pass after
M1-005. The server suite includes 23 passing tests, including player and host
recovery, grace expiration and concurrent recovery.

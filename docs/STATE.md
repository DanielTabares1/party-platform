# Current Project State

## Active milestone

M2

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
- M1-006 - Expanded real-client multiplayer integration coverage for concurrent
  16-player admission, synchronized state convergence, expired recovery,
  capacity recovery, room isolation, closure and repeated room cleanup.
- M2-001 - Added centralized visual tokens, reusable UI primitives, host and
  controller layout samples, a development-only preview, component tests and
  usage documentation. Responsive browser review covered all four requested
  viewports.
- M2-002 - Added the production main menu, React Router navigation at `/`,
  `/host` and `/join`, a not-found route, responsive CSS artwork and entry
  screens that identify unfinished functionality. Moved existing previews and
  smoke tools to the development-only `/__dev` route, and documented route and
  SPA fallback expectations. Brave DevTools review covered all four requested
  viewports, direct route refresh and client-side navigation.
- M2-004 implementation - Added the synchronized sixteen-slot host lobby,
  local room-code QR, public-origin validation, loopback notice, player
  connection states and join/leave motion. Added frontend lobby and QR tests,
  and documented `VITE_PUBLIC_WEB_URL`. `pnpm check` passes; real-browser
  review remains pending because the Computer Use browser host was unavailable.
- M2-005 - Added the mobile `/join` admission form, QR code prefill, normalized
  client validation, private server-authoritative player identity confirmation,
  Colyseus waiting and departure lifecycle, error and disconnection states,
  frontend integration coverage, and admission/development documentation.
  Responsive browser review at 360x800 and 800x360 remains pending.

- M2-006 - Added renderer-independent avatar contracts and server validation,
  authorized player-scoped avatar updates, synchronized public avatar state,
  reconnect-preserved domain configuration, a local CSS avatar renderer, mobile
  preview/customization and host lobby rendering. Added domain and real-client
  synchronization tests and documented contracts and rendering conventions.
  `pnpm check` passes. Responsive real-browser review remains pending because
  the Computer Use browser access host was unavailable on 2026-12-31.

## M2-007 - Frontend session recovery

- Added server/role-scoped `sessionStorage` recovery tokens, bounded SDK
  reconnection, host and player reload recovery, terminal cleanup and visible
  reconnect/expired states.
- Added integration coverage for recovered host authority and preservation of
  player identity, avatar and membership.
- Real-browser responsive verification remains pending.

## Next task

Complete real-browser review for M2-004, M2-005, M2-006 and M2-007 when the browser access host is available.

## Blockers

- The browser verification host was unavailable during M2-004 review. The
  lobby layouts and interactive QR rendering still need visual verification
  at the required resolutions. The M2-005 join layout also needs responsive
  verification at its required mobile resolutions.

## Known limitations

- The smoke room is for development only and keeps state in memory.
- Browser smoke widgets require the web and server dev processes together;
  browser review of the M2-001 preview ran with only the web process, so the
  Colyseus widget displayed its expected connection failure. Automated
  multiplayer smoke tests passed.
- Local integration tests do not establish production scalability, internet
  performance or physical mobile browser compatibility. Colyseus Core 0.18.31
  registers process shutdown handlers for every `Server` instance during
  `bootRuntime()` and does not remove them from `gracefullyShutdown(false)`.
  Repeated test-server instances caused Node listener count warnings. The
  integration test harness now disables those handlers through Colyseus'
  `gracefullyShutdown: false` option; production keeps the default handlers.
  Reconnection rejection diagnostics in expiration tests are expected.
- Keep TypeScript 7.1.2 with `patches/colyseus-sdk-0.18.11.patch`.
  Without the patch, TypeScript 7.1.2, 7.0.2 and 6.0.3 all report TS2344
  in both DELETE overloads in `@colyseus/sdk/build/HTTP.d.ts` (lines 93–94).
  The pnpm patch aligns the generic defaults with their constraints and
  changes only declarations. Retest without it when upgrading the SDK.

## Last verification

For M2-007, `pnpm check` passed on Node.js 26.15.1 and pnpm 12.31.0 after
adding host/player recovery. This included lint, format, typecheck, server and
web tests (33 web tests), and all workspace builds. Colyseus reconnection
rejection logs are expected in expiration coverage; Vite reported its existing
WebSocket port 24678 warning during tests. Browser access was unavailable, so
responsive visual review for host 1280x720 and 1920x1080 and controller 360x800
and 800x360 remains pending.

Physical-device Wi-Fi follow-up found the installed SDK's default
`reconnection.minUptime` of five seconds could terminate recovery after an
early drop. Host and player now set it to zero and keep a finite eight-attempt
retry budget. `onDrop` and transport `onError` preserve the UI and credentials;
successful `onReconnect` restores connected UI, while terminal leave, room
closure and explicit departure retain distinct cleanup behavior. Regression
tests cover temporary drops, recovery, bounded failure and token cleanup.
Physical-device Wi-Fi validation remains to be repeated.

On Node.js 26.15.1 and pnpm 12.31.0, `pnpm check` passes after M2-006. It ran Biome lint and format checks, typecheck, 27 server tests, all web tests and builds for all workspace packages. Expected Colyseus reconnection rejection diagnostics appeared during passing server tests. The M2-002 responsive review covered 1280x720, 1920x1080, 360x800 and 800x360. Real-browser review for M2-004, M2-005 and M2-006 remains pending because the Computer Use browser access host was unavailable on 2026-12-31.

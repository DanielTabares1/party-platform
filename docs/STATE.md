# Current Project State

## Active milestone

M3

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
  and documented `VITE_PUBLIC_WEB_URL`. `pnpm check` passes; real-browser review completed in Chromium under M2-008.
- M2-005 - Added the mobile `/join` admission form, QR code prefill, normalized
  client validation, private server-authoritative player identity confirmation,
  Colyseus waiting and departure lifecycle, error and disconnection states,
  frontend integration coverage, and admission/development documentation.
  Responsive browser verification at 360x800 and 800x360 completed in M2-008.

- M2-006 - Added renderer-independent avatar contracts and server validation,
  authorized player-scoped avatar updates, synchronized public avatar state,
  reconnect-preserved domain configuration, a local CSS avatar renderer, mobile
  preview/customization and host lobby rendering. Added domain and real-client
  synchronization tests and documented contracts and rendering conventions.
  `pnpm check` passes. Responsive real-browser review at the requested sizes completed in M2-008.

## M2-007 - Frontend session recovery

- Added server/role-scoped `sessionStorage` recovery tokens, bounded SDK
  reconnection, host and player reload recovery, terminal cleanup and visible
  reconnect/expired states.
- Added integration coverage for recovered host authority and preservation of
  player identity, avatar and membership.
- Real-browser session recovery was verified through Playwright E2E in M2-008.

## M2-008 - E2E testing and UI refinement

- Added Playwright as a root development dependency, pinned through
  `pnpm-lock.yaml`, plus the root `pnpm test:e2e` command and a dedicated
  Chromium configuration. A global setup and teardown starts the real server
  and Vite processes on ports 4310 and 4173 and closes them after each run.
- Added real browser coverage for host creation, QR destination admission,
  multi-player lobby state, avatar synchronization, player and host reload,
  temporary network interruption and recovery, voluntary departure, room
  closure notification, invalid codes and expired-session rejection. Player
  contexts are isolated, retry count is zero, and there are no mocked services.
- Added responsive overflow, sixteen-slot, touch target and reduced-motion
  assertions. Captured and visually reviewed empty, partial and full host
  lobbies plus portrait and landscape avatar editor screens. Lobby avatars,
  nicknames and connection labels are larger and aligned within their slots.
- On 2026-12-31, two consecutive local runs passed on Node.js 26.15.1,
  pnpm 12.31.0 and Chromium (3 tests per run). The requested host and player
  viewports were exercised. `pnpm check`, the frozen lockfile install and
  `git diff --check` passed. A separate `pnpm build` also passed.
- GitHub Actions now has a separate frozen-install Chromium job. Linux CI has
  not run yet. Browser offline emulation verifies application recovery but
  does not establish physical mobile Wi-Fi compatibility or QR scanning from
  a separate device.

## Next task

Review the GitHub Actions Linux E2E job and repeat QR and network recovery
checks with physical mobile devices when available.

## Manual verification pending

- Confirm the new workflow passes on GitHub Actions Linux.
- Scan the lobby QR and repeat a temporary Wi-Fi interruption on a physical
  mobile browser. These checks are outside browser-emulated E2E coverage.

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

On 2026-12-31, the M2-008 checks passed on Windows with Node.js 26.15.1,
pnpm 12.31.0 and Playwright Chromium. `pnpm.cmd install --frozen-lockfile`,
two consecutive `pnpm.cmd test:e2e` runs (three tests each), `pnpm.cmd check`,
`pnpm.cmd build` and `git diff --check` all passed. The Playwright captures were
visually inspected for the empty, partial and full host lobby and portrait and
landscape avatar editor. Automated responsive checks covered 1280x720,
1920x1080, 360x800 and 800x360; host and mobile pages had no horizontal
overflow, and avatar/editor controls met the 48-pixel target check.

## M3-001 - Controller input contracts

- Added renderer-independent digital button, dpad and normalized analog input
  contracts, an independent neutral state factory, and dependency-free runtime
  validation for complete controller messages.
- Added coverage for valid, malformed and boundary inputs. Documented the input
  protocol, authority boundaries and future handling requirements.

## M3-002 - Authoritative input processing

- Added a room-scoped, framework-independent registry for neutral and latest
  accepted player state, monotonic sequence validation, defensive snapshots
  and per-player token buckets (60 messages/second, burst 15).
- Integrated `controller:input` with authorized player session lookup and
  lifecycle reset/cleanup across drop, recovery, departure, closure and
  disposal. Input remains private and is not synchronized in public schemas.
- Added deterministic registry unit coverage and real Colyseus input/recovery
  integration coverage. Updated `GAME_PROTOCOL.md` and `NETWORKING.md`.
- On 2026-12-31, `pnpm.cmd check` passed (lint, formatting, typecheck, unit
  tests and build); `pnpm.cmd test:e2e` passed (3 tests); `git diff --check`
  passed. Server tests passed 37/37.

The E2E expiry case emits Colyseus' expected expired-token diagnostics. Existing
unit tests also report their expected Colyseus reconnection diagnostics and the
Vite test WebSocket port warning. The production build prints the existing
React Router `use client` directive warning. GitHub Actions Linux has not run;
physical mobile QR scanning and Wi-Fi interruption remain manual checks.

- M3-003 - Completed reusable pointer and keyboard controller buttons,
  renderer-independent digital state, and a development-only four-button
  preview. Unit and Playwright coverage verifies sustained keyboard and touch
  input, concurrent independent contacts, cancellation, focus loss, responsive
  layouts and lifecycle cleanup. Portrait (360x800) and landscape (800x360)
  screenshots were captured and visually inspected. Production output contains
  no controller preview module or development route. Physical mobile
  verification passed: sustained presses and simultaneous button interactions
  work correctly. `pnpm.cmd test:e2e` passed (4 tests); `pnpm.cmd check`,
  `pnpm.cmd build` and `git diff --check` passed.

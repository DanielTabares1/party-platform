# Current Project State

## Active milestone

M0 - Project Foundation

## Completed

- Product scope defined and technology stack selected.
- M0-001 - Initialized the TypeScript monorepo, web app and HTTP server.
- M0-002 - Integrated Colyseus with a development-only shared counter,
  configurable endpoints and automated multiplayer tests.

## Next task

No further M0 task is specified yet.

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

On Node.js 26.15.1 and pnpm 12.31.0, a clean workspace passed
`pnpm install --frozen-lockfile`, `pnpm check` (including all six tests)
and a separate uncached `pnpm build`. The lockfile remained unchanged.
In isolated runs without the patch, all three compiler versions passed
`pnpm test` and `pnpm build` separately but failed `pnpm check` during
type checking.

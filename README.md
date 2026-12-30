# Party Platform

## Local development

Use Node.js 26.15.1 (run `nvm use` if you use nvm) and pnpm 12.31.0.
To install the pinned pnpm version, run `npm install --global pnpm@12.31.0`.

From the repository root, run the following commands.

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173/ for the React application. The Node.js server
returns `{"status":"ok"}` at http://127.0.0.1:3000/health.
Stop both processes with Ctrl+C.

The server imports the shared `HealthResponse` type from
`@party/contracts` in `packages/contracts`. This package exports types only.

## Workspace commands

| Command | Purpose |
| --- | --- |
| `pnpm lint` | Run Biome lint rules. |
| `pnpm format` | Format workspace source and JSON configuration. |
| `pnpm format:check` | Check formatting without writing files. |
| `pnpm typecheck` | Check all three packages with strict TypeScript. |
| `pnpm test` | Run React rendering and HTTP smoke tests. Local ports must be available. |
| `pnpm build` | Build the web app and server into their respective `dist/` directories. |
| `pnpm check` | Run lint, format checks, type checks, tests and builds. |

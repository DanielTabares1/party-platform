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

On Windows, use pnpm.cmd if the PowerShell execution
policy prevents pnpm.ps1 from running.

## Multiplayer smoke test

Run `pnpm dev` and open the web app in two tabs. Click the increment button
in either tab. Both counters should advance by one after the server accepts
the command. Closing a tab leaves the room. Reload after a connection failure.

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Server bind address |
| `PORT` | `3000` | Shared HTTP and WebSocket port |
| `VITE_SERVER_URL` | `http://127.0.0.1:3000` | Public server URL used by the development client |

Set these variables in the shell before starting both apps. For example,

```sh
PORT=3100 VITE_SERVER_URL=http://127.0.0.1:3100 pnpm dev
```

The server dev script passes `--dev` to register the in-memory `smoke` room.
The room is disabled without this flag or when `NODE_ENV=production`.
The production web build excludes the test UI.

The pnpm patch for `@colyseus/sdk` 0.18.11 keeps the two HTTP DELETE overloads'
generic defaults consistent with their constraints under TypeScript 7.
It changes declarations only. Recheck the patch when upgrading the SDK.

## Continuous integration

GitHub Actions runs [CI](.github/workflows/ci.yml) on pull requests targeting
`main` and pushes to `main`. A newer run cancels the previous run for the
same pull request or branch. The job has a 15-minute timeout.

To reproduce CI locally, use the Node.js version in `.nvmrc` and the pnpm
version in `package.json` (`packageManager`). Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm check
```

CI caches the pnpm store by lockfile hash. Every run installs dependencies
and applies the Colyseus patch declared in `pnpm-workspace.yaml`.
`pnpm check` includes the production build. A failure in any step fails CI.

## Workspace commands

| Command | Purpose |
| --- | --- |
| `pnpm lint` | Run Biome lint rules. |
| `pnpm format` | Format workspace source and JSON configuration. |
| `pnpm format:check` | Check formatting without writing files. |
| `pnpm typecheck` | Check all three packages with strict TypeScript. |
| `pnpm test` | Run React, HTTP and multiplayer tests. Local ports must be available. |
| `pnpm build` | Build the web app and server into their respective `dist/` directories. |
| `pnpm check` | Run lint, format checks, type checks, tests and builds. |

## End-to-end browser tests

The Playwright suite launches the real web app and Colyseus server on the
dedicated local ports 4173 and 4310, then closes both processes after the run.
It uses isolated Chromium contexts for player sessions, writes a local HTML
report to `playwright-report/`, and keeps browser execution separate from the
faster `pnpm check` command.

Install Chromium once, then run the E2E suite from the repository root:

```sh
pnpm exec playwright install chromium
pnpm test:e2e
```

On Windows PowerShell, use `pnpm.cmd` if the script execution policy blocks
`pnpm.ps1`. CI uses a frozen lockfile install and installs Chromium with its
Linux system dependencies. Failure screenshots, traces, videos and the HTML
report are written under `test-results/` and `playwright-report/`; Git ignores
these generated artifacts. CI uploads failure screenshots and videos but
excludes traces because they include browser network records. The tests use
real HTTP admission and WebSocket connections and never print recovery
credentials.

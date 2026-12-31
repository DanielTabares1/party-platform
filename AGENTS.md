
# AGENTS.md

## Project

A web-first 2D multiplayer party game platform.
One shared screen and up to 16 smartphone controllers.
Supports cloud and offline LAN sessions.

## Source of truth

Read only the documents relevant to the current task.

- Product scope: docs/PRODUCT.md
- Architecture: docs/ARCHITECTURE.md
- Milestones: docs/ROADMAP.md
- Current progress: docs/STATE.md
- Networking: docs/NETWORKING.md
- Game contracts: docs/GAME_PROTOCOL.md
- Architecture decisions: docs/decisions/
- Task specifications: docs/tasks/

Do not read every document by default.

## Architecture constraints

- TypeScript across the entire codebase.
- pnpm workspace and Turborepo.
- React and Vite for web applications.
- Phaser for 2D rendering.
- Node.js and Colyseus for multiplayer.
- Server-authoritative game logic.
- Shared contracts between server and clients.
- Cloud and LAN use the same game logic.
- No mandatory accounts or database in the MVP.
- No microservices, Redis or Kubernetes in the MVP.

## Implementation rules

- Implement only the requested task.
- Inspect relevant files and tests before editing.
- Prefer the smallest complete implementation.
- Reuse existing patterns and contracts.
- Avoid speculative abstractions.
- Do not introduce dependencies without justification.
- Preserve unrelated user changes.
- Do not change public contracts silently.
- Do not modify architecture decisions without approval.
- Never expose secrets or credentials.
- Prefer stable compatible dependency versions over patches.
- Never modify installed dependencies directly.
- Use reproducible package manager patches only when justified.
- Stop and report filesystem permission issues.
- Never bypass permission issues by recreating or relocating source directories.
- Never store source backups in build or cache directories.
- Preserve existing file line endings unless normalization is explicitly requested.
- Maintain compatibility with Windows and Linux.
- Avoid platform-specific shell commands in package scripts.
- Never require administrator privileges for routine development.
- When waiting for asynchronous state changes, check
  the current state before subscribing to future events.
  - Resolve dependencies from their owning workspace package
  using pnpm exec. Missing root-level node_modules entries
  do not imply missing dependencies.
- Verify resolved package paths before declaring
  dependency-related blockers.
- Report exact commands and errors when dependency
  resolution or filesystem access fails.

## Context efficiency

- Prefer targeted searches over full repository scans.
- Use rg to locate symbols and references.
- Read relevant file sections when possible.
- Avoid scanning dependencies, generated files and build
  outputs unless required for the current task.
- When dependency API verification is required, inspect
  only the relevant installed package declarations or
  official documentation matching its installed version.- Summarize large command outputs.
- Do not repeat documentation in responses.
- Ask only questions that block implementation.

## Verification

- Use $verify-changes after modifying code.
- Run relevant lint, typecheck, tests and build commands.
- Add tests for new behavior and regression fixes.
- Never claim that unexecuted tests passed.
- Do not disable checks to make a task pass.

## Delivery

Report concisely:

1. Changes implemented.
2. Relevant files modified.
3. Checks executed and results.
4. Known limitations or blockers.
5. Next task, if applicable.

Update docs/STATE.md after completing a milestone.
Do not commit or push unless explicitly requested.

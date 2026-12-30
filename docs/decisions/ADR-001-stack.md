# ADR-001: Web-first technology stack

Status: Accepted

## Context

The platform requires a shared 2D display and
browser-based smartphone controllers.

## Decision

Use TypeScript, React, Vite, Phaser,
Node.js and Colyseus.

## Rationale

- Shared language and contracts.
- No native application installation.
- Support for cloud and LAN deployment.
- Existing multiplayer abstractions.
- Low initial infrastructure complexity.

## Consequences

- Browser compatibility must be tested.
- Network latency must be measured.
- Game simulation runs independently of rendering.
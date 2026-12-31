---
name: build-game-ui
description: Implement or update Party Platform interfaces using the existing design system. Use for menus, host screens, lobbies, mobile controllers and reusable visual components. Do not use for backend-only tasks.
---

# Build Game UI

## Context

Read only the relevant sections of:

- docs/DESIGN_SYSTEM.md
- docs/UI_COMPONENTS.md
- The current task specification.

Inspect existing components before implementing new ones.

## Workflow

1. Identify the target experience: host or controller.
2. Identify reusable components and design tokens.
3. Establish the screen's visual hierarchy.
4. Implement the smallest complete interface.
5. Verify responsive behavior and interaction states.
6. Add relevant component tests.
7. Verify rendering in an available real browser.

## Visual requirements

- Follow the established artistic direction.
- Make interfaces feel like a video game.
- Reuse semantic design tokens.
- Prefer existing UI primitives.
- Avoid generic dashboard layouts.
- Avoid unnecessary cards, text and decorative elements.
- Make important actions visually prominent.
- Use only original or appropriately licensed assets.

## Responsive behavior

- Host: validate 1280x720 and 1920x1080.
- Controller: validate 360x800 and 800x360.
- Preserve appropriate mobile touch targets.
- Prevent unintended horizontal overflow.
- Respect keyboard navigation and reduced motion.

## Constraints

- Do not duplicate reusable components.
- Do not hardcode repeated design values.
- Do not add unnecessary styling or UI dependencies.
- Keep rendering separate from business logic.
- Do not implement unrequested screens or features.
- Do not depend on external assets at runtime.
- Do not claim browser verification if it was not performed.

## Completion

- Update UI_COMPONENTS.md when reusable primitives change.
- Report visual verification results.
- Report unavailable resolutions or browser limitations.
- Execute the project's existing verification workflow.

## Continuous input lifecycle

- Preserve active input state across ordinary React
  rerenders.
- Keep input managers and lifecycle subscriptions stable.
- Do not let changing callback identities trigger
  input cleanup.
- Test sustained input across rerenders.
- Release inputs on intentional lifecycle boundaries,
  cancellation, focus loss or disconnection.
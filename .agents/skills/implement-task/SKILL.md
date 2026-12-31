---
name: implement-task
description: Implement a specific approved backlog task. Use when a task ID or task specification is provided. Do not use for open-ended brainstorming or architecture redesign.
---

# Implement Task

## Workflow

1. Read the requested task specification.
2. Inspect git status and relevant existing code.
3. Read only the referenced project documents.
4. Identify affected modules and contracts.
5. Implement the smallest complete solution.
6. Add or update relevant tests.
7. Execute the verify-changes skill.
8. Compare results against acceptance criteria.

## Constraints

- Do not implement future backlog items.
- Do not refactor unrelated modules.
- Do not introduce speculative abstractions.
- Do not change approved architecture.
- Do not overwrite unrelated user changes.
- Stop and report blocking decisions.

## Completion

Report:

- Task ID and completion status.
- Implemented behavior.
- Verification results.
- Unmet acceptance criteria.
- Blockers and limitations.

## Execution and completion

- Investigation is a prerequisite, not a deliverable,
  unless the task explicitly requests investigation only.
- Once the required APIs and dependencies are verified,
  proceed with implementation.
- Break complex tasks into internal implementation steps.
- Task complexity alone is not a blocker.
- Complete all feasible acceptance criteria before stopping.
- An unavailable browser must not prevent implementation
  and automated verification of unrelated criteria.
- Report unresolved criteria honestly.
- Stop only when a genuine blocker requires user intervention
  or the requested task has been completed.
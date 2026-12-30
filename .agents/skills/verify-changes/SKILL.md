---
name: verify-changes
description: Validate code changes before delivery. Use after modifying source code, tests, dependencies or build configuration. Do not use for documentation-only changes unless documentation validation exists.
---

# Verify Changes

## Workflow

1. Inspect git status and git diff.
2. Identify affected workspace packages.
3. Inspect available package scripts.
4. Run relevant type checking.
5. Run relevant lint checks.
6. Run affected tests.
7. Run build checks when required.
8. Inspect the final diff.

## Failure handling

- Capture the failing command and useful diagnostics.
- Fix failures introduced by the current task.
- Do not hide or suppress failures.
- Do not modify unrelated modules to pass checks.
- Report pre-existing failures separately.

## Output

- Commands executed.
- Passed and failed checks.
- Checks not executed and reasons.
- Remaining risks.

# Intent: the harness

The review of this change asked for this file, so it is newer than the work. It records what the project owner asked for.

## Problem

A coding agent writes most of Accountable. Before this change, `npm test` was the only check, and it ran only when somebody started it. It did not check the formatting, the lint rules, the backend types or the repo for secrets. The docs described the MVP as a plan, and had no place for the next change.

## Proposed outcome

- **Docs:** `docs/spec.md` describes the whole product as it is today. Each change has a folder in `docs/changes/`. `docs/STANDARDS.md` holds the coding guidelines, and `docs/REVIEW.md` checks each change against the spec and the guidelines. `docs/IMPROVE.md` improves the harness before each merge.
- **Checks:** `npm run check` runs every check and every test, and it fails if one of them fails. `npm run check:quick` leaves out the end-to-end tests. `npm run format` fixes the formatting.
- **Hooks:** one hook formats and checks each commit. A second hook runs the quick checks when the agent finishes a turn. A third hook stops the agent when it wants to change `.env`.
- **CI:** GitHub Actions runs the secret scan and then `npm run check` on every push.

## Constraints

- Nobody weakens a rule to make a check pass. If a rule does not suit the project, the agent asks the project owner first.
- A function has a cyclomatic complexity of at most 15. The unit tests cover at least 80% of the frontend and of the backend.
- The commit hook leaves out the tests, so that it stays quick.
- The hook at the end of a turn blocks the agent once, so that it cannot loop.
- The CI workflow holds no secrets.

## Not in this change

- A new feature, or another change to what the salesperson sees.

## Success criteria

1. `npm run check` passes on the Mac of the project owner and on GitHub's Linux runner.
2. The commit hook, the hook at the end of a turn and CI each find a fake key.
3. The hook at the end of a turn sends a failure back to the agent once. Then the agent can stop.
4. The agent cannot edit `.env`.

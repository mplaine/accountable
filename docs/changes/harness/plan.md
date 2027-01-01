# Plan: the harness

This file is newer than the work, as `intent.md` says. It records how we built the harness. `docs/TECH_STACK.md` describes the checks, the hooks and CI as they are today.

## Files that change

| File | Purpose |
|---|---|
| `docs/spec.md`, `docs/changes/`, `AGENTS.md` | The spec describes the product as it is today, and each change has its own folder. |
| `docs/STANDARDS.md`, `docs/REVIEW.md`, `docs/IMPROVE.md` | The coding guidelines, the review policy and the step before each merge. |
| `package.json`, `eslint.config.js`, `.prettierrc.json`, `pyproject.toml`, `.gitleaks-files.toml` | The commands, and the rules of each check. |
| `frontend/src/**/*.test.ts(x)`, `frontend/src/test/` | The unit tests of the frontend, and the backend that they pretend to have. |
| `backend/tests/__main__.py` | Runs the backend tests with a coverage file for each run. |
| `lefthook.yml` | The commit hook. |
| `.claude/settings.json`, `.claude/hooks/` | The two hooks of Claude Code. |
| `.github/workflows/ci.yml`, `e2e/playwright.config.ts` | The CI job, and the report that it keeps after a failure. |

The checks also found code to correct in `backend/` and `frontend/`. Most of that is formatting. `backend/sample.py` is now a set of short functions, and it makes the same records as before.

## Order of work

1. Reorganize the docs, and add the coding guidelines.
2. Add `npm run check`, and correct what it finds.
3. Add the three hooks.
4. Add the CI job, and push the branch.
5. Push a branch with a fake key, to prove that CI stops it. Delete that branch.
6. Add `docs/IMPROVE.md`.
7. Review the change, and correct what the review finds.

## Risks

| Risk | Answer |
|---|---|
| **A large change to the format hides a change to the behavior.** | The review formats the old code with the new rules, and compares it with the new code. |
| **Two runs of the checks overlap**, because a hook starts one while the project owner runs another. | Each run keeps its coverage in its own folder. Two runs of the end-to-end tests still cannot overlap, because they use the same ports. |
| **The commit hook can be skipped** with `--no-verify`. | CI runs the same checks on every push. |
| **A secret on one branch fails the checks of every branch**, because gitleaks reads the whole history. | This is right for a real secret. Revoke the secret first, and then remove the commit. |
| **Somebody replaces the gitleaks download.** | CI compares it with the checksum in `ci.yml`. |

## Proof

- **Checks:** `npm run check` passes on the Mac and on GitHub.
- **Commit hook:** we made real commits in a copy of the repo. The hook corrects a wrong format, and it leaves the unstaged part of a file alone. A lint error, a type error or a fake key stops the commit.
- **Hook at the end of a turn:** a lint error and a fake key each make it fail. It blocks the agent once, and then the agent stops.
- **Hook for `.env`:** it blocks the sample inputs that name `.env`. It allows similar names, such as `.env.example`.
- **CI:** the run with the fake key fails at the secret scan, before the checks start.
- **Overlap:** the quick checks pass while `npm run check` runs.
- **Same behavior:** the old and the new code make identical sample data for 800 dates. They also give the same description of the API.

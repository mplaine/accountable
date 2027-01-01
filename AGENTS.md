# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Tests

Run `npm test` before you finish a piece of work, and finish only when a full run passes. The command runs the type check, the unit tests, the backend tests and the end-to-end tests. It stops at the first suite that fails. If a test fails, fix the cause, then run `npm test` again.

The tests start their own copy of Accountable, with their own ports and databases. If the user has Accountable open, leave it open.

## Git

After you merge a branch into `main` and push `main`, delete the local branch with `git branch -d`. Do not ask first.

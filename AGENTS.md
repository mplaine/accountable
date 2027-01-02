# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the whole product as it stands today, both what it does and how it's designed. Read this first
- `docs/changes/<branch name>/`: one folder for each change, with its `intent.md` (what and why) and its `plan.md` (how to build it). Read only the folder named after the current branch. The other folders record past changes, and the spec already describes their result
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding guidelines. Read them before you write or change code or tests
- `docs/STATUS.md`: what's done so far

When you finish a piece of work, update `docs/STATUS.md`. Then search this file and the files directly in `docs/` for each fact that the work changed, and correct every place that states it. Make sure that `docs/spec.md` describes everything that you added, such as a new color.

## Checks

Run `npm run check` before you finish a piece of work, and finish only when a full run passes. It checks the formatting, the lint rules, the types and the repo for secrets, and it runs the unit tests with their coverage. If all of these pass, it runs the end-to-end tests. If a check fails, fix the cause, then run `npm run check` again. Ask the user before you change a rule or switch it off.

Use these while you work:

- `npm run check:quick`: the same checks without the end-to-end tests
- `npm run format`: fixes the formatting

If you change a screen, look at it in light mode and in dark mode. If a surface can lie over another surface of the same color, make sure that its edge is visible. `docs/spec.md` lists the thin outlines under Surfaces.

The tests start their own copy of Accountable, with their own ports and databases. If the user has Accountable open, leave it open.

## Git

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

After you merge a branch into `main` and push `main`, delete the local branch with `git branch -d`. Do not ask first.

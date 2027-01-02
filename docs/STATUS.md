# Status

The MVP works, and it covers all ten phases of `docs/changes/mvp/plan.md`.

- `docs/spec.md` describes the whole product as it is today.
- `docs/changes/` has a folder for each change, with its intent and its plan. The folder has the name of the branch.
- `docs/STANDARDS.md` holds the coding guidelines. Each review checks the change against them.
- `docs/IMPROVE.md` says how to improve the harness before each merge.
- `npm run check` passes. It checks the code and runs every test, and no rule is switched off. ESLint leaves out `e2e/`, because Playwright needs a pattern that one of its rules refuses.
- Three hooks run on their own: one before each commit, and two in Claude Code. GitHub Actions runs the checks on each push. `docs/TECH_STACK.md` describes them.
- `docs/mockups/` holds four mockups. The app follows `d-combined.html`.
- In light mode, the dashboard and the pipeline match that mockup, except in two places where `docs/spec.md` decides. Links in the dashboard lists are blue with an underline, and the revenue chart shows `$14.2K` and not `$14K`.

## Set up Accountable

You need Node.js 24 or later, [uv](https://docs.astral.sh/uv/) and Google Chrome. To commit or to run the checks, you also need [gitleaks](https://github.com/gitleaks/gitleaks). Only this step needs the internet.

1. Run `npm install`. This also installs the commit hook.
2. Run `uv sync`.

## Run Accountable

1. Run `npm run dev`.
2. Open `http://localhost:5173` in Chrome.
3. To stop Accountable, press Control and C in the terminal.

The first start makes the file `data/accountable.db` and fills it with sample data. Every later start keeps your records. Git ignores this file, so make your own copy of it if the records matter to you.

If port 5173 or port 8000 is in use, the command stops and names the port.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the backend and the frontend together |
| `npm run check` | Runs every check and every test |
| `npm run check:quick` | Runs the same checks without the end-to-end tests |
| `npm run format` | Fixes the formatting |
| `npm test` | Runs the type checks and the three test suites, and stops at the first failure |
| `npm run seed` | Replaces all data with the sample data |
| `npm run empty` | Removes every record |

`seed` and `empty` count the records first, and they continue only if you type `yes`. They keep no copy of the records. Both commands work while Accountable runs. Refresh the page to see the result.

`npm run check` and `npm test` each take about one minute. They also fail if someone leaves a `test.only` in a test file, because that would hide the other tests. The tests use their own databases in the temporary folder of the computer, so they never change your data. They also work while Accountable runs, because they use ports 5183 to 5185 and 8010 to 8012. Two runs of `npm run check` cannot overlap, because they need the same ports. `npm run check:quick` can overlap with any run.

Set `ACCOUNTABLE_DB` to the path of a file if you want another database.

## Dark mode

The toggle at the bottom of the sidebar changes the mode. Light mode is the default. The browser remembers the mode, so a different browser starts in light mode.

- `frontend/src/index.css` holds every color as a token. A token with one job, such as `panel`, has a value for each mode.
- `frontend/src/lib/mode.ts` reads, shows and stores the mode. No other file of the app uses the local storage.
- `mode.test.ts` and `Sidebar.test.tsx` test the stored mode and the toggle.
- `e2e/mode.spec.ts` tests the toggle, the memory, the first frame and the dark colors. `e2e/quality.spec.ts` measures the contrast in both modes.
- `docs/changes/dark-mode/` has screenshots of the dashboard and the pipeline in both modes.

On January 2, 2027, we compared 27 screenshots of light mode with the same screenshots of `main`. Only the toggle was different.

## Limits

- Accountable serves one person on one computer. It has no sign-in, and other devices cannot open it.
- We tested it on a Mac with Google Chrome. On Linux, only the automated tests have run, also with Google Chrome. Nobody has tested Windows yet.
- The smallest window is 1280 by 720 px.
- A name or another short text has at most 200 characters. Notes and descriptions have at most 5,000. The limit of a website includes its `https://`.
- The value of a deal is a whole number of dollars, and at most $999,999,999.
- A date is in the years 2000 to 2100.
- A date field shows the date in the format of the computer. Every other date looks like `Jan 5, 2027`.
- Accountable has no tool that changes the tables of a saved database. Before you change a table in `backend/db.py`, add such a tool, or start with a new file.

## Review findings

We reviewed the `mvp` branch against `docs/REVIEW.md` two times on January 1, 2027. We found seven problems and fixed them all. Each fix has a test. The codes are requirements in `docs/spec.md`.

| Problem | Level | State |
|---|---|---|
| The search of a picker and the options of a list showed no outline when they had the focus (Q2). | Important | Fixed |
| A website of 193 to 200 characters without `https://` was saved, but the form then refused every later change (O1). | Nit | Fixed |
| After an error in the backend, the message did not say what to do next (G3). | Nit | Fixed |
| After a save of a deleted record, the message did not say what to do next (G3). | Nit | Fixed |
| On the pipeline, Tab stopped at the card list of each column, and the list showed no outline (Q2). | Important | Fixed |
| After a delete on the page of a record, the page read the record again and caused an error in the console (Q6). | Important | Fixed |
| The form refused a website that starts with `HTTPS://`, but the backend accepts it (O1). | Nit | Fixed |

We reviewed the `harness` branch on the same day. We found no problem in the app. We found six problems in the docs, the checks and the tests, and fixed them all.

| Problem | Level | State |
|---|---|---|
| The change had no folder in `docs/changes/`. | Important | Fixed |
| `docs/spec.md` still said that we tested only on a Mac (Q7). | Nit | Fixed |
| When two runs of the unit tests overlapped, one of them could fail. | Nit | Fixed |
| CI did not compare the gitleaks download with its checksum. | Nit | Fixed |
| The name of a test promised a check of the date, but the test did not make it. | Nit | Fixed |
| Two tests waited for a text of the drag library, so an upgrade could break them. | Nit | Fixed |

We reviewed the `dark-mode` branch on January 2, 2027. We found no problem in the app. We found two problems in the docs, and fixed them both.

| Problem | Level | State |
|---|---|---|
| `docs/spec.md` did not give the colors of the contact filter, the marked option of a list, the secondary button under the mouse, the outline of a field and the dotted lines of the funnel. | Nit | Fixed |
| This file said that we had not reviewed the branch yet. | Nit | Fixed |

The work on dark mode also showed an older problem. In light mode, white on a Delete button under the mouse measured only 4.28:1 (Q3). It now measures 5.95:1 in both modes, and the contrast tests check it.

## Speed

We measured the app with 1,000 organizations, 1,000 contacts and 1,000 deals, on the Mac of the project owner. The slowest screen opened in 0.35 seconds, and the slowest search took 0.06 seconds. `e2e/speed.spec.ts` measures both again in each test run.

## Later

Supabase will provide sign-in and the database, and the app will run on Render. The MVP contains none of this.

## Ideas for later

- Pipeline: add a light red background color to the cards of late deals.

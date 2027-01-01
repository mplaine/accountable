This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm run check` runs every check below and all the tests, and fails if any of them fails
- `npm run check:quick` does the same without the end-to-end tests
- `npm run format` fixes the formatting
- `npm test` runs the type checks and all the tests, and fails if any test fails
- `npm run seed` resets the database to the sample data
- `npm run empty` removes every record from the database

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

The checks are:

1. Formatting: Prettier for the frontend, the end-to-end tests and the agent hooks, and ruff for the backend
2. Lint: ESLint for the frontend, with the recommended TypeScript, React Hooks and accessibility rules, and ruff for the backend
3. Complexity: at most 15 per function, with ESLint's `complexity` and ruff's `C901`
4. Types: tsc for the frontend and the end-to-end tests, and ty for the backend
5. Secrets: gitleaks for the git history and for the files on disk, where only the git-ignored `.env` may hold secrets
6. Unit test coverage: at least 80% for the frontend and for the backend

Three hooks run on their own:

- **Before each commit:** lefthook formats the staged files. Then it runs the lint and type checks, and gitleaks reads the staged changes. It leaves out the tests, so that a commit stays quick. `lefthook.yml` holds the setup, and `npm install` installs the hook.
- **When Claude Code finishes a turn:** `.claude/hooks/check-on-stop.js` runs `npm run check:quick` and sends a failure back to the agent. It blocks the agent once, and then the agent can stop.
- **When Claude Code wants to change `.env`:** `.claude/hooks/protect-env.js` blocks the edit. It also blocks every shell command that names `.env`, because a command can change a file in many ways. Only you edit that file.

`.claude/settings.json` turns on the two hooks of Claude Code. Other coding agents do not run them, but the commit hook works with every agent.

On every push to any branch, GitHub Actions runs the job `check` in `.github/workflows/ci.yml`. The job scans the repo for secrets first, and then it runs `npm run check`. So it also finds a problem in a commit that skipped the commit hook. If an end-to-end test fails, the run keeps the Playwright report as a file to download. The job needs no secrets.

`tsc` comes from TypeScript 7, in the package `@typescript/native`. That version has no API for other tools, so the package `typescript` holds TypeScript 6 for ESLint. When `typescript-eslint` supports TypeScript 7, one package is enough.

ESLint 10 needs `eslint-plugin-jsx-a11y-x` for the accessibility rules, because the older `eslint-plugin-jsx-a11y` stops at ESLint 9.

Testing will cover:

1. Unit tests for the frontend, using Vitest and Testing Library in jsdom
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.

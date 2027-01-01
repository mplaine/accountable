# Plan: the Accountable MVP

This plan says how to build what `docs/spec.md` describes. Read `docs/changes/mvp/intent.md`, `docs/spec.md`, `docs/TECH_STACK.md` and the brand skill first. Codes such as D6 are requirements in the spec. If this plan and the spec differ, the spec is right.

## Files that change

Almost every file is new. `README.md` is the course's guide, so nobody changes it. `.gitignore` already covers the database, the packages and the test output.

### Root

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | The npm workspace `frontend`, and the scripts `dev`, `test`, `seed` and `empty`. It holds `concurrently`, `@playwright/test` and `@axe-core/playwright`. |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12 with FastAPI, SQLAlchemy and uvicorn. The tests add pytest and `httpx2`. There is no build system, so `uv sync` installs only the packages. |
| `docs/STATUS.md` | The setup, the commands, the address and the progress. It changes at the end of each phase. |

### Backend, in `backend/`

| File | Purpose |
|---|---|
| `app.py` | Joins the routes, checks the host name, and turns errors into messages. At the start it prepares the database. |
| `db.py` | The five tables, the connection, the path of the database file, and `today()`. Every other file asks `today()` for the date, so a test can set it. |
| `rules.py` | The stages, their usual probabilities, `change_stage` and `expected_revenue`. No other file changes a stage. |
| `schemas.py` | The fields that each request accepts, their limits, and the message for each wrong value. |
| `organizations.py`, `contacts.py`, `deals.py`, `activities.py` | The routes and the queries for each kind of record. `activities.py` also builds both timelines. |
| `dashboard.py` | The one request that returns every figure and list on the dashboard. |
| `sample.py` | `build(today)` returns the sample records as plain data. It does not touch the database. |
| `commands.py` | The `seed` and `empty` commands, with their question. |
| `tests/` | The pytest files in "Proof". |

### Frontend, in `frontend/`

| File | Purpose |
|---|---|
| `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `components.json` | The setup of Vite, TypeScript, Tailwind and shadcn/ui. |
| `src/main.tsx`, `src/App.tsx`, `src/index.css` | The start, the addresses and the sidebar. The CSS file holds the brand colors and fonts as Tailwind tokens. |
| `src/api.ts` | The types of the records, and one function for each request. |
| `src/lib/format.ts` | Money, short money, dates and times. |
| `src/lib/deals.ts` | The stages with their colors, `isLate`, `figures` (count, value, expected revenue) and `moveCard`. |
| `src/lib/table.ts` | The search, the order of stages and statuses, and the rule that empty values come last. |
| `src/lib/messages.ts` | The delete messages and the sentence on the dashboard. |
| `src/lib/funnel.ts` | The points of each funnel step, and the place of its name. |
| `src/components/ui/` | The shadcn/ui parts: button, dialog, input, select, popover, command and toast. |
| `src/components/` | `Sidebar`, `RecordTable`, `RecordPicker`, `DeleteDialog`, `Timeline`, `ActivityForm`, `Badges`, and `States` (loading, no answer, not found, empty). |
| `src/pages/` | `Dashboard`, `Organizations`, `Organization`, `Contacts`, `Contact`, `Deals`, `Deal` and `Pipeline`. |
| `src/pages/forms/` | `OrganizationForm`, `ContactForm` and `DealForm`. Each one serves Add and Edit. |
| `src/pages/pipeline/Board.tsx` | The board. It takes the deals and a function to call after a move, and it makes no request itself. |
| `src/pages/dashboard/` | `Funnel`, `RevenueLine` and `WonBars`. |

The Vitest files stand beside the files in `src/lib/` that they test.

### End-to-end tests, in `e2e/`

| File | Purpose |
|---|---|
| `playwright.config.ts` | Starts both programs on ports of their own, with a new database in the temporary folder of the computer. |
| `helpers.ts` | Resets the data with the real `seed` and `empty` commands. It also makes every test fail on a console error, or on a request to another computer. |
| `fill.py` | Fills the test database with 1,000 organizations, 1,000 contacts and 1,000 deals. |
| `*.spec.ts` | The tests in "Proof". |

## Order of work

Each phase ends with an app that runs and with `npm test` green. Write each test in "Proof" before the code that it tests. The project owner makes the commits, and the end of each phase is a good point for one.

### Choices that the spec leaves open

The project owner can change any of these before the build starts:

1. **Limits.** A name or another short text has at most 200 characters. Notes and descriptions have at most 5,000. A deal's value is at most $999,999,999, because the database fails on a number that is too large.
2. **Long names.** In a table, a list or a card, a long name ends with an ellipsis after two lines. Its own page shows all of it.
3. **Record numbers.** Accountable never uses the number of a deleted record again. Otherwise the old address of a deleted contact could open a different person.
4. **Time of an activity.** If the salesperson does not change the time, the backend uses the moment of the save. The timeline then keeps the true order.
5. **Dashboard sentence.** The sentence writes the numbers from one to nine as words, and larger ones as digits. It names only the groups that have follow-ups.
6. **Test ports.** The tests use ports 5183 and 8010, so `npm test` also works while Accountable runs. `ACCOUNTABLE_API` tells the frontend which backend to use.

### Phase 1: one command and three test suites

1. Create the root files and install the packages.
2. Make `npm run dev` start uvicorn and Vite through `concurrently`. If one of them stops, `concurrently` stops the other.
3. Bind both to `127.0.0.1`. Set Vite to fail when its port is in use. Uvicorn already stops and names the port.
4. Make Vite pass `/api` to the backend, and turn off its permission for other websites.
5. Turn off FastAPI's own documentation pages, because they load files from the internet.
6. Put the brand colors and fonts in `index.css`. Build the sidebar and five empty pages with their addresses.
7. Make `npm test` run the type check, Vitest, pytest and Playwright, in that order. It stops at the first failure.

**Covers:** G1, Q5, Q7.
**Done when:** one command opens the five empty pages, and each suite runs one real test.

### Phase 2: try the board with 1,000 cards

This is the riskiest step, so it comes before anything depends on it. It needs no database.

1. Build `Board.tsx` with `@hello-pangea/dnd` and `react-virtuoso`. Use the library's virtual mode, and show a copy of the card during the drag. Draw a few extra cards outside the visible area, because the library needs them.
2. Add a temporary page that gives the board 1,000 invented cards. Spread them over six columns first, and then put them all in one column.
3. Try every move with the mouse, and then with the keyboard. Move a card to the top, the middle and the end of a column, and into an empty column. Move one inside its own column, and one past the visible area.

**Covers:** the base for P1, P3, P8 and Q1.
**Done when:** the board opens within one second, each card lands where the board shows it, and the console has no errors.
**If it fails:** use `react-window` in place of `react-virtuoso`, because the library has its own example of a board with it. If that fails too, stop and ask the project owner, because the spec names the drag library.

### Phase 3: data and rules

1. Write the five tables in `db.py`, with the rules that the spec gives to the database. Turn on the links between tables for every connection.
2. Open the database with `autocommit` off. The first start then creates the tables and the sample data in one transaction, or it changes nothing.
3. Write `change_stage` with all of D6. A new deal and a form that changes the stage use it too.
4. Work out money and percentages in whole numbers, and round a half up. Python's own `round` turns 2.5 into 2, but the browser turns it into 3.
5. Write `sample.build(today)`. Give every sample deal a history that fits its stage, and use the same records each time.
6. Write the `seed` and `empty` commands. They delete the rows and keep the file, because Windows locks a file that is in use.

**Covers:** D6, D7, D8, S1 to S8.
**Done when:** the rules, the sample and both commands pass their tests.

### Phase 4: the API

1. Write the routes in the spec's table, with one transaction for each request.
2. Return these extra fields, so the screens need no second request:

| Answer | Extra fields |
|---|---|
| Organization | `contact_count`, `deal_count` |
| Contact | `organization_name`. One contact also has `deal_count`, `activity_count` and `open_follow_up_count`. |
| Deal | `organization_name`, `contact_name`. One deal also has `activity_count` and `open_follow_up_count`. |
| Save or move of a deal | `deal`, and `new_customer`: the name of the contact who has just become a customer, or nothing |
| Timeline entry | `kind` (`activity` or `stage_change`), `at`, `deal_id`, `deal_name`, and the fields of its kind |
| Dashboard | `today`, `has_records`, `won_months`, `open_value`, `open_count`, `expected_revenue`, `funnel`, `follow_ups`, `recent` |

3. Return a wrong value as status 422, with `fields`: the name of each field and its message. Return any other error with one `message`.
4. If the deal no longer exists, answer a move with status 404. Do the same if the card below the new place has left that column. Nothing changes.
5. Refuse a change that is not JSON, and a host name other than `localhost` or `127.0.0.1`.

**Covers:** the backend part of G2, G4, G5, O1 to O3, C1, C4, C5, D1, D2 and D5. Also P3, P4, A1 to A4, H1 to H7, and Q4.
**Done when:** every backend test in "Proof" passes.

### Phase 5: tables, forms and record pages

Finish organizations first, from the table to the delete dialog. Contacts and deals then use the same parts.

1. Build `RecordTable` with TanStack Table: search, sort, 50 rows on a page, Add, Edit and Delete.
2. Build the three forms. A form keeps its text after a failed save, and its Save button works only once for each click.
3. Build `RecordPicker`, the list with a search for organizations and contacts.
4. Build `DeleteDialog`. It reads the record again before it asks, so its counts are correct.
5. Build the three record pages, and the four screens of `States`.
6. Add the status filter with its counts to the contacts table.
7. Make the deal form fill in the probability and the date when the stage changes. Show "Late" in the table and on the page.

**Covers:** G2 to G6, T1 to T5, O1 to O3, C1 to C3, C5, D1 to D8.
**Done when:** the salesperson can add, find, sort, change and delete all three kinds of record.

### Phase 6: activities and timelines

1. Build `Timeline` and `ActivityForm`, and put them on the contact and deal pages.
2. Let the salesperson edit and delete an activity, mark its follow-up done and undo that. A stage entry has no buttons.
3. On a contact's page, name and link the deal in each entry that comes from a deal.

**Covers:** A1 to A4, C3 to C5, D4, D5.
**Done when:** a logged call appears at the top of the timeline of the deal and of its main contact.

### Phase 7: the pipeline

1. Connect `Board` to the saved deals, and delete the temporary page from phase 2.
2. Style the columns and cards as in `docs/mockups/d-combined.html`.
3. Move the card on the screen first with `moveCard`, and then save it. Save the moves one after the other, in the order the salesperson made them.
4. If a save fails, put the card and the figures back, show the message and read the deals again.
5. Open the deal form from the Add deal button of a column, with that stage chosen.
6. Show "Deal won. Priya Shah is now a customer." when `new_customer` has a name.

**Covers:** P1 to P8, D3, D6.
**Done when:** every move in P3 and P8 is still there after a refresh, and the figures match.

### Phase 8: the dashboard

1. Build the sentence and the four figures.
2. Build the funnel as our own SVG drawing, from the shape in the mockup.
3. Build the line chart and the bar chart with Recharts, with each value as text.
4. Build recent activity and the follow-up list, with a control that marks a follow-up done.
5. Show the empty screen when `has_records` is false.

**Covers:** H1 to H9.
**Done when:** the figures match the test records, and the screen matches the mockup at 1440 by 900 px.

### Phase 9: speed, keyboard, contrast and access

1. Fill a test database with `e2e/fill.py`, and measure every screen and search.
2. Use every screen with the keyboard only. Correct each place that hides the focus or loses it.
3. Run the contrast check on every screen and dialog, and check the charts by eye.
4. Turn off movement for a computer that asks for less motion.
5. Look at every screen at 1280 by 720 px with long names and large values.

**Covers:** Q1 to Q7, H8, P1.
**Done when:** every test in "Proof" passes on the project owner's computer.

### Phase 10: use it as a salesperson

1. Start with a new database and the one documented command.
2. Do the checks by hand in "Proof", in a real browser, and correct what they show.
3. Write the setup, the commands and the limits in `docs/STATUS.md`.
4. Give the app to the project owner, who decides whether it is ready.

**Covers:** success criteria 1, 8 and 10 in the intent.

## Risks

The first risk is the largest. The others are in order of the harm they can do.

| Risk | What we do |
|---|---|
| **The drag library and the long columns do not fit together.** The library promises no fit with every list library. Its examples with `react-virtuoso` show one column, and its board example uses `react-window`. | Phase 2 tries the worst case first, and it names the replacement. Only `Board.tsx` depends on the choice. |
| **A test or a command deletes real data.** | Every test sets `ACCOUNTABLE_DB`. The helpers refuse to run without it, or with `data/accountable.db`. Both commands ask first and change everything in one transaction. |
| **A change to the tables breaks a saved database.** The MVP has no tool for such changes. | The tables are final at the end of phase 4. A later change before the first real use needs a new database file. After that, it needs the tool first. |
| **Another website changes the data.** | The backend accepts only JSON and two host names. Tests send a form and a foreign host name, and both fail. |
| **The board and the backend disagree about a move.** The board shows the result of D6 before the backend answers, so the rule is in two places. | `moveCard` holds the only copy in the frontend. A test moves a card through all six stages, and compares the card and the figures before and after a refresh. |
| **Figures differ by a dollar between screens.** Python and the browser round a half in different ways. | Both use whole numbers and round a half up. The same examples are in both test suites. |
| **Dates go wrong near midnight, or in another time zone.** A date that passes through UTC can move by one day. | A date stays a plain date from the database to the screen. Only times use UTC. The tests run in a time zone behind UTC. |
| **Sample data fails on some days.** On the first day of a month, a deal won "this month" can only be from today. | A test builds the sample for every day of two years, with a leap day. |
| **A screen takes longer than a second.** `npm run dev` uses Vite's development server, and React is slower in that mode. | We measure in the same mode that the salesperson uses. If a screen is too slow, `npm run dev` builds the frontend first and serves the result. |
| **Examples on the web are out of date.** TanStack Table 9, React Router 8, Vite 8, Vitest 5 and TypeScript 7 are recent major versions. | Read the documentation of the installed version before you use a library. |
| **Two browser tabs show different data.** | Each tab reads its data again when it comes to the front. A move that no longer fits gets status 404, and the board reads the deals again. |
| **The app drifts from the mockup.** | Phases 7 and 8 end with a comparison of screenshots at both window sizes. |
| **Windows and Linux stay untested.** We have only a Mac. | The scripts use only npm, Node and uv, with no shell commands. `docs/STATUS.md` says which systems we tested. |

**What we decided against**

- **One shared file for the stages and probabilities.** It adds a build step for six numbers. The test through all six stages finds a difference.
- **Tests of the screens in a simulated browser.** Vitest tests the functions, and Playwright tests the screens in real Chrome. A third kind of test adds packages and proves little more.
- **A request that resets the data for the tests.** The real commands do this already, and a request that deletes everything must not exist.
- **The funnel from Recharts.** The chosen shape needs our own drawing code for each step anyway, and the mockup already has it.
- **A backend that restarts after each change to its code.** The salesperson does not need it, and it adds a third program. A developer restarts `npm run dev`.

## Proof

`npm test` runs everything in the first three parts below. It needs nothing else to run, and it never touches `data/accountable.db`. The checks by hand come after it.

### Backend unit tests (pytest)

| File | What the tests prove | For |
|---|---|---|
| `test_rules.py` | Each stage gives its usual probability: 5, 20, 40, 70, 100 and 0. | D6 |
| | A move to Won or Lost sets the closed date to today and keeps the expected date. A move back clears the closed date. | D2, D6 |
| | A move to Won makes the main contact a customer, and a later move changes nothing back. A deal with no main contact also works. | D6 |
| | Each change of stage adds one entry. A move inside a column and a new deal add none. | D6, D8, P4 |
| | A probability set by hand survives an edit of the name, and changes with the stage. | D7 |
| | Two deals of $10 at 5% give $1. One deal of $50 at 5% gives $3. | P5, H1 |
| `test_db.py` | The database refuses an activity with no owner or two owners, an unknown stage, and a probability of 101. | A1, D1 |
| | A new file gets the sample data. A second start keeps every change and adds nothing. An emptied database stays empty. | G2, S1 |
| | A first start that fails halfway leaves no tables, so the next start begins again. | S1 |
| | The number of a deleted record never returns. | G5 |
| `test_records.py` | Each kind of record can be added, read, changed and deleted. A record that does not exist gives 404. | G2, G5, O1, C1, D1 |
| | These values give 422 with a message for the field, and save nothing: a name of spaces, 201 characters, a value of -1, 12.5 or 1,000,000,000, a probability of 101, the email `priya`, an organization that does not exist, and a closed date of tomorrow. | G4 |
| | A value of $0 is valid. A new contact is a lead. | C1, D1 |
| | `northside.example.com` becomes `https://northside.example.com`, and `javascript:alert(1)` is refused. | O1 |
| | A deleted organization leaves its contacts and deals. A deleted contact takes only their own activities, and a deleted deal takes its activities and stage entries. | O3, C5, D5 |
| | The counts for the delete message match the records. | T5 |
| | A deal can start at Won or Lost, with today as its closed date. An edit can change the stage and keep a date chosen by hand. | D6, D8 |
| `test_move.py` | A card lands above a given card, at the end, in an empty column, and higher or lower in its own column. The order is the same after a restart. | P3, P4 |
| | A new deal goes to the top, and so does a deal whose stage changes in the form. | P3 |
| | A move above a card that has left the column gives 404 and changes nothing. A move that fails halfway also changes nothing. | P6, G2 |
| `test_activities.py` | An activity with no time gets the present time. A time in the future gives 422. | A2 |
| | A contact's timeline holds their own activities and those of their deals, newest first, and names each deal. It leaves out the deals of other people. | A3, C4 |
| | An activity can be edited, deleted, marked done and opened again. | A4 |
| `test_dashboard.py` | With today as January 14, 2027: 12 months from February 2026, $0 for a month with no wins, and the right figures for this month and last month. | H1 to H3 |
| | The funnel counts an open, a won and a lost deal as the spec says. It also handles a deal that went from Won to Lost, and one that started at Lost. | H4, H5 |
| | The funnel gives no share when the stage before has no value. | H5 |
| | Follow-ups come in three groups, the earliest first, and leave out those done. Recent activity has 10 entries. | H6, H7 |
| | A deal that is won a moment before counts at once. An empty database gives zeros and no error. | H9 |
| `test_sample.py` | For every day from January 1, 2027 to December 31, 2028: the amounts, statuses, stages, months, late deals and follow-ups in S2 to S4. Every address uses a reserved name. | S2 to S5 |
| `test_commands.py` | Both commands name the number of records. Only `yes` continues. `y`, `YES`, an empty line and the end of the input change nothing. | S6, S7 |
| | Both commands work while another program has the database open. | S8 |
| `test_access.py` | A foreign host name, a form from another website and a request as plain text all fail. No answer gives another website permission. The documentation pages do not exist. | Q4, Q5 |

### Frontend unit tests (Vitest)

| File | What the tests prove | For |
|---|---|---|
| `format.test.ts` | `$12,500`, `$0`, `$12.5K`, `$1.2M` and `Jan 5, 2027`. A date stays the same in Los Angeles and in Tokyo. | G6 |
| `deals.test.ts` | A deal is late from the day after its date. A closed deal and a deal with no date are never late. | D3 |
| | `figures` gives the same results as the backend for the same deals. | P5 |
| | `moveCard` gives the right stage, probability, date and order for each kind of move. | P4, P6 |
| `table.test.ts` | The search ignores upper and lower case, covers every text column, and works with the status filter. | T1, C2 |
| | Stages and statuses sort in their own order. Empty values come last in both directions. | T2 |
| `messages.test.ts` | The four delete messages, with one record, several records and none. | T5 |
| | The dashboard sentence with both groups, one group, no group, one follow-up and 12 follow-ups. | H6 |
| `funnel.test.ts` | The width of each step is in proportion to its value. A narrow step gets its name on the right. A funnel with no value draws nothing wrong. | H4, H8 |

### End-to-end tests (Playwright, in Chrome)

Each test starts from fresh sample data. Every test also fails on a console error or a request to another computer (Q5, Q6). A test that makes a request fail on purpose allows only that one error.

| File | What the tests do | For |
|---|---|---|
| `start.spec.ts` | Open the app and land on the dashboard. Go to all five sections, and find sample data on each. | G1, S1 |
| | Empty the data while the app runs, refresh, and see the message and the button on every empty screen. | S6, S8 |
| | Try to open both ports through the network address of the computer, and fail. | Q4 |
| `organizations.spec.ts` | Add, search, sort in both directions, edit, refresh and delete. The delete message names the counts, and the contacts and deals stay. | T1 to T5, O1 to O3 |
| | Leave the name empty and see the message beside the field. Make the save fail and see that the form keeps its text. | G3, G4 |
| | Open the address of a deleted record. Stop the answers of the backend, and use Try again. | G5 |
| `contacts.spec.ts` | Add a lead. Filter by status together with a search. Open a contact and see the organization, the deals and the timeline. Delete the contact, and find the deals with no main contact. | C1 to C5 |
| | With more than 50 contacts, go to the second page and see the total. | T3 |
| `deals.spec.ts` | Add a deal. Change its stage in the form, and see the new probability and date. Set both by hand, and see them stay. | D1, D2, D6 to D8 |
| | See "Late" in the table, on the page and on the card of the same deal. | D3, D4, P2 |
| | Win a deal, see the message, and find the contact as a customer. Open the deal again, and see its earlier date. | D6 |
| | Delete a deal, and see that its entries leave the timeline of the contact. | D5 |
| `pipeline.spec.ts` | Drag a card with the mouse to another column, higher in its own column, and into an empty column. Refresh, and find each card in its place. | P3, P4 |
| | Move a card through all six stages with the keyboard. Compare the card and every figure before and after a refresh. | P5, P6, P8, D6 |
| | Pick up a card, press Escape, and see it back in its place. | P8 |
| | Make a save fail, and see the card and the figures go back. | P6 |
| | Add a deal in the Proposal column, and find it at the top of that column. | P7 |
| | See six columns and no sideways scroll at 1280 by 720 px. | P1 |
| `activities.spec.ts` | Log a note, a call and an email with a follow-up, on a contact and on a deal. See the newest first. Edit, delete, mark done and undo. | A1 to A4, C4 |
| | See a stage entry after a move, in both timelines and in recent activity. | D6, H7 |
| `dashboard.spec.ts` | Compare the open pipeline and the expected revenue with the pipeline screen. | H1, P5 |
| | Win a deal, return, and see the figures, the line, the bar and the funnel change. | H2 to H5, H9 |
| | Log an overdue follow-up, find it under Overdue, and mark it done there. | H6 |
| | Read every chart value as text. | H8 |
| `quality.spec.ts` | Add, edit and delete a record with the keyboard only. The focus stays in the dialog and then returns to the button. | Q2 |
| | Run the contrast check on every screen and dialog. | Q3 |
| | Show a name of 200 characters and a value of $999,999,999 on every screen, with no text on top of other text and no sideways scroll. | P1, G6 |
| `speed.spec.ts` | With 1,000 records of each kind, open every screen and run every search three times. The slowest time is under one second. Do the same with all 1,000 cards in one column. | Q1 |

### Checks by hand

The agent does these in a real browser before it calls the MVP done. The project owner then uses the app and decides.

1. Start with no database, run `npm run dev`, and open `http://localhost:5173`.
2. Work through a day as a salesperson. Find out who needs a call, call them and log it. Add a new lead and a deal, move the deal to Won, and check the dashboard.
3. From the dashboard, answer each question in the intent's Problem section within one minute.
4. Stop Accountable, start it again, and find every change.
5. Run `npm run seed` and `npm run empty`. Answer `no` first, and then `yes`.
6. Start a second copy, and see that the command stops and names the port.
7. Turn off the network, and use every section.
8. Try to open the app from a phone on the same network.
9. Compare the dashboard and the pipeline with `docs/mockups/d-combined.html` at 1440 by 900 px and at 1280 by 720 px.
10. Look at every other screen, dialog and empty screen by eye, with the console open.
11. Set the computer to less motion, and see that nothing slides on the pipeline.

We do all of this in Google Chrome on a Mac. Nobody has tested Windows or Linux yet, so Q7 stays partly open, and `docs/STATUS.md` says so.

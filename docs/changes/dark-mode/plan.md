# Plan: dark mode

This plan says how to build the dark mode that `docs/spec.md` describes. Read `intent.md`, `docs/spec.md`, `docs/STANDARDS.md` and the brand skill first. Codes such as G12 are requirements in the spec. If this plan and the spec differ, the spec is right.

## Files that change

The backend does not change, and the change needs no new package.

### New files

| File | Purpose |
|---|---|
| `frontend/src/lib/mode.ts` | Reads, shows and stores the mode. No other file touches the local storage. |
| `frontend/src/lib/mode.test.ts` | The unit tests of `mode.ts`. |
| `frontend/src/components/Sidebar.test.tsx` | The unit tests of the toggle. |
| `e2e/mode.spec.ts` | The end-to-end tests of the toggle, the memory and the colors. |
| `docs/changes/dark-mode/*.png` | Four screenshots: `dashboard-light`, `dashboard-dark`, `pipeline-light` and `pipeline-dark`. |

### Changed files

| File | Change |
|---|---|
| `frontend/src/index.css` | Gets the tokens in "Tokens", and one rule that turns on the dark values. |
| `frontend/index.html` | The script moves to the head, and the browser waits for it before the first frame. |
| `frontend/src/main.tsx` | Shows the stored mode before React starts. |
| `frontend/src/components/Sidebar.tsx` | Gets the toggle, and uses the new tokens. |
| `frontend/src/lib/deals.ts` | Each stage names two tokens in place of two color values. |
| `frontend/src/components/Badges.tsx` | The text of a status badge becomes Midnight by name. Today it takes the color of the page text. |
| `Funnel.tsx`, `RevenueLine.tsx`, `WonBars.tsx` in `frontend/src/pages/dashboard/` | The shapes, the labels, the points and the dotted lines use tokens. |
| `button.tsx`, `dialog.tsx`, `input.tsx`, `popover.tsx`, `select.tsx`, `sonner.tsx` in `frontend/src/components/ui/` | The surfaces, the text and the outlines use the new tokens. |
| `DeleteDialog.tsx`, `Form.tsx`, `Page.tsx`, `RecordTable.tsx`, `Timeline.tsx` in `frontend/src/components/` | The same. |
| `Contacts.tsx`, `Deal.tsx`, `Deals.tsx`, `dashboard/Lists.tsx`, `pipeline/Board.tsx` in `frontend/src/pages/` | The same. |
| `frontend/src/test/setup.ts` | Clears the stored mode and the shown mode after each test. |
| `e2e/helpers.ts` | Gets `useMode(page, mode)`, which stores a mode each time a page opens. The tests of the memory use the toggle instead, because `useMode` also runs at a reload. |
| `e2e/quality.spec.ts` | The three contrast tests run in both modes. |
| `docs/STATUS.md` | Describes dark mode, and names the tests. |

## Order of work

Each phase ends with an app that runs and with `npm run check` green. Write each test in "Proof" before the code that it tests, and see it fail first. The project owner makes the commits, and the end of each phase is a good point for one.

### Choices that the spec leaves open

We tried the first three choices in a copy of the frontend, with Chrome 159.

1. **Two values in one token.** A token holds both values with the CSS function `light-dark()`. The rule `[data-mode="dark"] { color-scheme: dark; }` then changes every token at once. It also changes the date fields and the scroll bars of Chrome. No component needs a rule of its own for dark mode.
2. **The mode on the page.** `mode.ts` sets `data-mode` on the `html` element. Only the toggle keeps the mode in React, because CSS does the rest.
3. **The first frame has the right mode.** Today, the browser shows one blank frame before the styles arrive. In dark mode, this frame is a white flash. The script therefore moves to the head, with the attribute `blocking="render"`. In our test, the first frame then had the right color in both modes.
4. **The stored value.** The key is `accountable-mode`, and the value is `light` or `dark`. Any other value means light mode.
5. **The screen behind a dialog.** Its cover stays Midnight at 50% in both modes.

`mode.ts` exports these names:

| Name | Purpose |
|---|---|
| `type Mode = "light" \| "dark"` | The two modes. |
| `storedMode(): Mode` | Returns the stored mode. Returns light mode if the browser has none, or if it refuses to read. |
| `showMode(mode: Mode): void` | Sets `data-mode`. |
| `changeMode(mode: Mode): void` | Shows the mode and stores it. If the browser refuses to store it, the screen still changes. |

### Tokens

Today, one token can have two jobs. Midnight is the text of the page, and also the text on a Sea Green button. Only the first one changes in dark mode, so each job gets a token of its own.

These tokens keep one value: `sea-green`, `marigold`, `coral`, `cerulean`, `raspberry`, `midnight`, `sea-mist` and `field`. A new token `gray` holds `#456672`. The tokens below name these where they can, so each value stands in one place.

| Token | Light mode | Dark mode | Use |
|---|---|---|---|
| `ink` | Midnight | Sea Mist | Text, the outline of the focus, and the labels in the charts |
| `quiet` | Gray | `#92A9B0` | Secondary text |
| `link` | Cerulean | `#58ADC9` | Links |
| `alert` | Raspberry | `#EF476F` | Late, overdue and error words, and the border of a wrong field |
| `page` | `#F0F4F5` | `#04232E` | The page background, and quiet buttons on a panel |
| `panel` | White | Black | Panels, cards, dialogs, fields, open lists, messages, and the points of the line chart |
| `lane` | `#E1E9EB` | Midnight | Pipeline columns, the contact filter, and the marked option of a list |
| `hover` | Sea Mist | Midnight | A secondary button under the mouse |
| `edge` | Sea Mist | Gray | The outline of an open list or a message |
| `dark-edge` | Transparent | Gray | The outline of a dialog or a dragged card |
| `dots` | `#A9BABF` | Gray | The dotted lines of the funnel |
| `won`, `won-ink` | Midnight, White | Sea Mist, Midnight | The fill of Won and the text on it, and the charts of won deals |
| `lost`, `lost-ink` | Sea Mist, Midnight | Gray, White | The fill of Lost and the text on it |

In this table and in `index.css`, `cerulean` and `raspberry` are the dark forms of the brand colors, as they are today.

### Phase 1: a token for each job, with no visible change

1. Start Accountable on free ports, with sample data in a temporary database. Use `ACCOUNTABLE_DB`, `ACCOUNTABLE_PORT` and `ACCOUNTABLE_API`. Leave the Accountable of the project owner open.
2. Write a temporary Playwright script outside the repo. It takes light mode screenshots at 1280 by 720 px:
   - the five sections, one record of each kind, and a record that does not exist
   - a form with errors, an open picker, the open list of stages, a delete dialog and a message
   - a table row, a secondary button and an Add deal button under the mouse
3. Run the script before you change any code.
4. Add the tokens to `index.css` with only their light values.
5. Replace the two color values of each stage in `deals.ts`. Write each token name in full, such as `var(--color-won)`.
6. Replace the colors in the components:
   - Text, outlines and labels in Midnight become `ink`. Text on Sea Green, Marigold or Coral stays `midnight`.
   - White surfaces become `panel`. White text on a fill stays white.
   - Raspberry words and borders become `alert`. Raspberry fills stay `raspberry`.
   - The Sea Mist outlines become `edge`, and the Sea Mist of a secondary button under the mouse becomes `hover`.
   - The line, the area and the bars of the two charts become `won`. Their labels become `ink`.
7. Name Midnight as the text color of the status badges in `Badges.tsx`.
8. Remove `theme="light"` from `sonner.tsx`. It has no effect, because our own classes set the colors of a message.
9. Run the script again on the same day, because the sample dates count from today. No pixel may differ.
10. Run `npm run check`.

### Phase 2: the dark colors

1. Write `mode.test.ts`. Make `setup.ts` clear the local storage and `data-mode` after each test.
2. Add `useMode` to `e2e/helpers.ts`, and run the three contrast tests in both modes.
3. Write the tests of the first frame and of the dark colors in `e2e/mode.spec.ts`.
4. Write `mode.ts`. Call `showMode(storedMode())` in `main.tsx`, before `createRoot`.
5. Move the script in `index.html` to the head, and add `blocking="render"`. The attribute works only in the head.
6. Give the tokens their dark values, and add the rule for `data-mode`.
7. Give the dialog and the dragged card an outline of 1 px in `dark-edge`. It is a ring, so it does not change their size.
8. Run `npm run check`.

### Phase 3: the toggle

1. Write `Sidebar.test.tsx`, and the other tests in `e2e/mode.spec.ts`.
2. Add the toggle to `Sidebar.tsx`, below the navigation and at the bottom of the sidebar. It is a button that shares the style of the section links.
3. Show the Lucide icon `Moon` with "Dark mode" in light mode. Show `Sun` with "Light mode" in dark mode.
4. Run the script of Phase 1 again on `main` and on the new code, on the same day. Use a temporary worktree for `main`. Cover the toggle. No other pixel may differ.
5. Run `npm run check`.

### Phase 4: the last checks and the docs

1. Use dark mode in Chrome on every screen. Look at these parts:
   - the charts, and a drag on the board
   - a date field with its calendar
   - every dialog, and the outline of the focus
2. Close Chrome and Accountable, and start both again. Dark mode must still be on.
3. Save the four screenshots at a width of 1440 px, with sample data in the temporary database. Show the whole dashboard.
4. Compare the result with `docs/spec.md`. If they differ, correct the code, or ask the project owner.
5. Update `docs/STATUS.md`.
6. Run `npm run check`.

The review against `docs/REVIEW.md` comes next. `docs/IMPROVE.md` follows before the merge.

## Risks

| Risk | Answer |
|---|---|
| **A color keeps the wrong job.** Midnight text on a black panel measures only 1.74:1. | The contrast tests open every screen, dialog and message in dark mode. |
| **Text on a bright fill changes with the mode.** Sea Mist on Sea Green measures only 1.30:1, and the status badges take the page text today. | Phase 1 names Midnight for this text. The contrast tests cover the badges. |
| **Light mode changes by accident**, because Phase 1 touches 23 files. | Phase 1 changes only names, and the screenshots before and after it must be identical. |
| **The contrast tool does not judge the text in the charts.** It reports SVG text as incomplete, and our test reads only its violations. | One end-to-end test reads the colors of the charts. Phase 4 checks the charts by eye. |
| **Tailwind leaves out a token.** It writes a token only when it finds the full name in the code. | `deals.ts` and the charts write each name in full. The test of the dark colors fails if a token is missing. |
| **A white flash comes back**, for example after an upgrade of Vite. | One end-to-end test reads the color of the first frame. |
| **An old browser does not know `light-dark()`.** It then shows no colors. | Chrome knows it from version 123, and Chrome is the only supported browser (Q7). |
| **The browser blocks the local storage.** | The toggle still works until the next refresh, and then light mode comes back. |
| **Late and overdue words measure 4.51:1 on the page background**, and only 3.34:1 on a pipeline column. | They stand only on panels and cards, where they measure 5.15:1 or more. |
| **The brand skill does not hold the new dark shades**, such as `#58ADC9` and `#92A9B0`. | `docs/spec.md` holds them. The project owner decides if the brand skill gets them too. |
| **One color of light mode already misses the limit.** White on a Delete button under the mouse measures 4.30:1. | Light mode must not change, so this plan leaves it. The project owner decides about a separate fix. |
| **The checks take longer**, because three contrast tests run twice. | They take about 13 seconds in total, and three tests run at a time. We expect about 5 seconds more. |

## Proof

### Unit tests

| File | Test | Covers |
|---|---|---|
| `mode.test.ts` | The mode is light when the browser has stored nothing. | G12 |
| | The mode is light when the stored value is not a mode. | G13 |
| | A change to dark mode shows it and stores it, and a change back does the same. | G12, G13 |
| | The screen still changes when the browser refuses to store the mode. | G12 |
| | The mode is light when the browser refuses to read it. | G13 |
| `Sidebar.test.tsx` | The toggle shows "Dark mode" first. Each click changes the mode and the label, and the focus stays on the toggle. | G12, Q2 |
| | The toggle shows "Light mode" when the browser has stored dark mode. | G13 |
| | The toggle works with Enter and with Space. | Q2 |

The existing unit tests stay as they are.

### End-to-end tests

| File | Test | Covers |
|---|---|---|
| `mode.spec.ts` | The app starts in light mode. The toggle turns on dark mode, and a reload keeps it. A second click turns on light mode, and a reload keeps that too. | G12, G13 |
| | Dark mode stays after the `seed` and `empty` commands. | S6 |
| | Every screen has the toggle: the five sections, the three records and a record that does not exist. | G12 |
| | A different browser starts in light mode. A tab that is already open changes after a refresh. | G13 |
| | The first frame already has the dark page background. | G13 |
| | In dark mode, these parts have the colors of the spec: Won in the funnel, both charts, the Won and Lost columns, a card, a dialog with its outline, a dragged card with its outline, an open list and a message. | G12, Look |
| `quality.spec.ts` | The contrast is enough on every screen, in light mode and in dark mode. | Q3 |
| | The contrast is enough on every empty screen, and on a screen with no answer, in both modes. | Q3 |
| | The contrast is enough in every dialog and message, in both modes. | Q3 |

The existing tests of the keyboard and of long names also cover the toggle, because it is on every screen.

### Other proof

- **Light mode is the same:** the screenshots of Phase 1 and Phase 3 show no different pixel, apart from the toggle. They are not a permanent test, because the sample dates change every day.
- **Colors in one place:** this search finds nothing:

  ```bash
  git grep -niE '#([0-9a-f]{3}|[0-9a-f]{6})"|bg-white|dark:[a-z]' -- frontend/src frontend/index.html
  ```

- **Restart and look:** the checks by hand in Phase 4.

### Success criteria of the intent

| Criterion | Proof |
|---|---|
| 1. `npm run check` passes. | The last step of each phase |
| 2. A test proves that the toggle works and that the browser remembers the mode. | The first test in `mode.spec.ts` |
| 3. The four screenshots are in `docs/changes/dark-mode/`. | Phase 4, step 3 |

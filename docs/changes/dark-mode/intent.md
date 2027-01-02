# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section. The toggle is at the bottom of the sidebar. It has an icon and a label, in the style of the section links.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- The browser stores the choice, and the database file does not. The choice survives a reload and a restart. A different browser starts in light mode. The `seed` and `empty` commands do not change the choice. This is an exception to G2 in `docs/spec.md`.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- In dark mode, Won is Sea Mist `#CDD8DB` with Midnight text, in the charts too. Midnight is almost invisible on the black panels of the brand. Lost is gray `#456672` with white text, because Sea Mist is its color in light mode. The other stages keep their colors.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.

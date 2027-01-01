# Spec: the Accountable MVP

This document holds the requirements and the design for the MVP. `docs/intent.md` says why we build it, and `docs/TECH_STACK.md` lists the technology.

## Concerns

No concern is open. The project owner accepted the recommended answer to all seven on January 1, 2027.

1. **Close date of a reopened deal.** The intent leaves this question open. A deal that moves out of Won or Lost still holds the day it closed, so it soon looks late.
   - Decision: Accountable keeps the expected close date and the closed date separately, and shows one of them. A reopened deal shows its earlier expected close date again. A card dropped on Won by mistake therefore keeps that date. If the date has passed, the deal shows as late until the salesperson sets a new one.
   - Not chosen: the close date becomes empty, and the salesperson enters a new one.
2. **Name of the command that removes every record.** The intent asks for this command but does not name it.
   - Decision: `npm run empty` removes every record, and `npm run dev` then starts Accountable as usual.
   - Not chosen: one command removes the records and also starts Accountable.
3. **White text on two brand colors is hard to read.** The usual minimum contrast for text is 4.5:1 (WCAG AA). White on Cerulean measures 3.96:1, and white on Raspberry measures 3.62:1.
   - Decision: a darker Cerulean, `#0F789B`, and a darker Raspberry, `#C63B5C`, wherever they carry white text or are text themselves. White on each one measures 5.02:1. The brand skill has both.
   - Not chosen: the exact brand colors, with white text only at 24 px or larger.
4. **Six stages, but five brand colors.** Raspberry is the fifth color, and it is also the alert color. A stage in Raspberry looks like a late deal.
   - Decision: the four open stages take Sea Green, Marigold, Coral and Cerulean, in the order the brand gives. Won is Midnight and Lost is Sea Mist. Raspberry marks only late, overdue and delete.
   - Not chosen: Won is Sea Green, and the open stages take the other colors. This breaks the brand's order.
5. **What the sales funnel counts.** The intent asks for the value that "reaches each stage", and that has more than one meaning.
   - Decision: a deal counts in its stage and in every stage before it. A lost deal counts up to its last stage before Lost, so the funnel shows where value drops out. The funnel covers all deals.
   - Not chosen: only the deals of the last 12 months, or only the deals that are open or won.
6. **"Within a second" depends on the computer.** The intent does not name one.
   - Decision: we measure on the project owner's computer, in Chrome, from the click to the finished screen.
   - The pipeline is the hardest screen, because it can hold 1,000 cards. Each column therefore draws only the cards near the visible area. Chrome's own Find command misses the other cards, but the search on the Deals table finds every deal.
7. **The drag-and-drop library is quiet.** `@hello-pangea/dnd` fits this board best: it moves cards between columns, it works from the keyboard and it supports long columns. Its last release was in February 2025.
   - Decision: use it. It supports React 19, and only the pipeline screen depends on it. The build tries it with 1,000 cards before it makes the rest of the screen.
   - Not chosen: `@dnd-kit/react`, which had a release in December 2026 but has not reached version 1.0.

The intent is silent on these smaller points, so the spec makes a choice. The project owner can still change any of them:

- A deal's value is in whole dollars.
- The main contact of a deal can come from any organization.
- The probability of a won deal is always 100%, and that of a lost deal is always 0%.
- A new deal goes to the top of its column. So does a deal whose stage changes in the form.
- The salesperson cannot edit or delete a stage entry in a timeline.
- The monthly charts cover 12 months, and the current month is the last one.
- A closed date and the time of an activity cannot be in the future.

## Terms

- **Open deal**: a deal in New, Qualified, Proposal or Negotiation.
- **Closed deal**: a deal in Won or Lost.
- **Late deal**: an open deal whose expected close date is before today. A deal with no expected close date is never late.
- **Expected revenue**: the value of a deal times its probability of close. For a group of deals, Accountable adds the exact amounts first and rounds the total once.
- **Follow-up**: an activity with a follow-up date. It is open until the salesperson marks it done.
- **Overdue follow-up**: an open follow-up whose date is before today.
- **Stage entry**: the automatic timeline entry for a change of stage.
- **Today**: the local date of the computer that runs Accountable.

## Requirements

### General

- **G1.** Accountable has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline. Every screen links to all five. The dashboard opens first.
- **G2.** Accountable saves every change in the database file. The change is still there after a refresh and after a restart.
- **G3.** If a save fails, the form stays open and keeps its text. A message says what to do next.
- **G4.** If a value is not valid, a message beside the field says how to correct it. Accountable saves nothing until every field is valid.
- **G5.** Each record has its own address, so a refresh stays on the same record. The address of a deleted record shows "This record no longer exists" and a link to its table.
- **G6.** Money always shows with a dollar sign, such as `$12,500`. Charts can shorten it, such as `$12.5K`. Dates look like `Jan 5, 2027`.

### Tables

The Organizations, Contacts and Deals sections each open on a table.

- **T1.** A search box filters the rows as the salesperson types. It ignores upper and lower case, and it covers every text column in all the rows.
- **T2.** A click on a column heading sorts by that column, and a second click reverses the order. An arrow shows the direction. Stages and statuses sort in their own order, not by alphabet. Empty values come last.
- **T3.** The table shows 50 rows on a page, with the total number of rows that match.
- **T4.** An Add button opens an empty form. Each row has Edit and Delete buttons. The name in each row opens the record.
- **T5.** Delete always asks first, and the message says what happens to the linked records (see "Messages").

| Table | Columns | First order |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Deals (count) | Name, A to Z |
| Contacts | Name, Status, Organization, Job title, Email, Phone | Name, A to Z |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Close date, latest first |

### Organizations

- **O1.** An organization has a name, a website, an industry and notes. Only the name must have a value.
- **O2.** The organization's page shows its details, its contacts and its deals. Each contact and each deal links to its own page.
- **O3.** When the salesperson deletes an organization, its contacts and deals stay, with no organization.

### Contacts

- **C1.** A contact has a name, an email, a phone, a job title, an organization and a status. The name and the status must have a value. A new contact starts as a lead.
- **C2.** A filter above the table shows all contacts, leads, qualified contacts or customers, each with its count. The filter and the search work together.
- **C3.** The contact's page shows their details, their organization, the deals where they are the main contact, and their timeline.
- **C4.** The timeline holds the contact's own activities. It also holds the activities and stage entries of every deal where they are the main contact. Each entry from a deal names the deal and links to it.
- **C5.** When the salesperson deletes a contact, Accountable also deletes the contact's own activities and follow-ups. Their deals stay, with no main contact, and keep their activities.

### Deals

- **D1.** A deal has a name, an organization, a main contact, a stage, a value, a probability and a close date. The name, the stage and the value must be there. A value of $0 is valid.
- **D2.** The close date of an open deal is its expected close date, and the label says "Expected close". The close date of a closed deal is the day it closed, and the label says "Closed".
- **D3.** A late deal shows the word "Late" in the alert color. The table, the deal's page and the pipeline card all show it.
- **D4.** The deal's page shows its details, its organization, its main contact and its timeline.
- **D5.** When the salesperson deletes a deal, Accountable also deletes its activities, follow-ups and stage entries.

**D6.** Every change of stage follows the same rules, on the board and in the edit form:

- The deal takes the usual probability of its new stage.
- When the deal moves to Won or Lost, its closed date becomes today.
- When the deal moves back to an open stage, it shows its expected close date again.
- When the deal moves to Won, its main contact becomes a customer. Nothing changes that status back later.
- The timeline gains a stage entry, such as "Moved from Proposal to Negotiation".

The edit form fills in the new probability and the new date when the salesperson chooses a stage. The salesperson can change the date, then or later. They can also change the probability of an open deal.

**D7.** A probability that the salesperson sets by hand stays until the stage changes.

**D8.** A new deal can start at any stage. A deal that starts at Won or Lost gets today as its closed date. A deal that starts at Won makes its main contact a customer. A new deal has no stage entry, because it has not moved.

| Stage | Usual probability |
|---|---|
| New | 5% |
| Qualified | 20% |
| Proposal | 40% |
| Negotiation | 70% |
| Won | 100% |
| Lost | 0% |

### Pipeline

- **P1.** The board has one column for each stage, in the order of the table above. All six columns fit in a window that is 1280 px wide.
- **P2.** A card shows the deal's name, organization, value and close date, with "Late" when it applies. A click on the name opens the deal.
- **P3.** The salesperson can drag a card to any place in any column. The card stays there after a refresh.
- **P4.** A move to another column follows D6. A move inside a column changes only the order.
- **P5.** The board shows the total value and the expected revenue of the open deals. Each column shows its count, its total value and its expected revenue.
- **P6.** The figures change as soon as the card lands. If the save fails, the card and the figures go back, and a message says so.
- **P7.** Each column has an Add button. It opens the deal form with that stage already chosen.
- **P8.** The keyboard does the same as the mouse. Tab reaches a card and Space picks it up. The arrow keys move it, Space drops it and Escape puts it back.

### Activities and follow-ups

- **A1.** The salesperson can log a note, a call or an email from any contact or deal page. An activity belongs to one contact or to one deal.
- **A2.** An activity has a type, a description, the time it happened and, if wanted, a follow-up date. The time starts as now, and the salesperson can change it.
- **A3.** Every timeline shows the newest entry first.
- **A4.** The salesperson can edit and delete an activity, mark its follow-up done and undo that mark. All of this works from the timeline.

### Dashboard

- **H1.** Four figures sit at the top: revenue won this month, deals won this month, open pipeline and expected revenue. The first two also show last month's figure.
- **H2.** A line chart shows the revenue won in each of the last 12 months. A month with no wins shows $0.
- **H3.** A bar chart shows the number of deals won in each of the same months.
- **H4.** A funnel shows the value that reaches each stage, from New to Won. An open or won deal counts in its stage and in every stage before it.
- **H5.** In the funnel, a lost deal counts up to its last stage before Lost, but never in Won. A deal that started at Lost counts only in New. Beside each value, the funnel shows its share of the stage before, in whole percent. If the stage before has no value, the funnel shows no share.
- **H6.** A follow-up list shows every open follow-up under Overdue, Today or Upcoming, with the earliest date first. Each one links to its contact or deal, and the salesperson can mark it done there.
- **H7.** A recent activity list shows the latest 10 activities and stage entries. Each one links to its contact or deal.
- **H8.** Every chart shows its values as text, so nobody needs the mouse or the color to read it.
- **H9.** The dashboard reads the saved records each time it opens. A deal that the salesperson has just won counts at once.

### Sample data and own data

- **S1.** When the database file is new, Accountable fills it with sample data. An empty database stays empty at the next start.
- **S2.** The sample data has about 24 organizations in at least eight industries, 60 contacts, 50 deals and 150 activities.
- **S3.** The sample covers every status and every stage. It has a won deal in every month that the charts show. It also has deals lost over those months, and open deals that close in the months ahead.
- **S4.** The sample has at least three late deals, three overdue follow-ups and three follow-ups due in the next seven days.
- **S5.** All sample dates count from the day that Accountable creates the data. The people and companies do not exist. Their email and website addresses use reserved names such as `example.com`, so no message reaches a real person.
- **S6.** `npm run seed` replaces all data with the sample data. `npm run empty` removes every record.
- **S7.** Both commands first say how many records they delete, and that they keep no copy. They continue only when the person types `yes`. Any other answer changes nothing.
- **S8.** Both commands also work while Accountable runs. After a refresh, the browser shows the new data.

### Speed, access and safety

- **Q1.** With 1,000 organizations, 1,000 contacts and 1,000 deals, every screen opens and every search finishes within one second.
- **Q2.** Every action works from the keyboard. The focused control always has a visible outline. A dialog keeps the focus inside, and it returns the focus when it closes.
- **Q3.** All text has a contrast of at least 4.5:1. Color never carries a meaning alone.
- **Q4.** Only the computer that runs Accountable can open it. Other devices and other websites cannot reach the data.
- **Q5.** After the first-time setup, Accountable works with no internet connection. It sends no request to any other computer.
- **Q6.** No screen causes an error in the browser console.
- **Q7.** Accountable runs on Mac, Linux and Windows. Google Chrome is the supported browser.

## Design

### Parts

`npm run dev` starts two programs, and both listen only on `127.0.0.1`:

- **Frontend**, port 5173: the React app. The salesperson opens `http://localhost:5173`. It passes every `/api` request to the backend.
- **Backend**, port 8000: the FastAPI app. It owns every rule in this document and the database file, `data/accountable.db`.

If a port is in use, the command stops and names the port. The setting `ACCOUNTABLE_DB` names a different database file, and the tests use it.

The technical helper runs `npm install` and `uv sync` once. `docs/STATUS.md` lists the setup, the commands and the address.

### Libraries

| Need | Library |
|---|---|
| Pages and addresses | React Router |
| Data from the backend | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | `@hello-pangea/dnd`, with `react-virtuoso` for long columns |
| Dialogs, menus, pickers and messages | shadcn/ui with Tailwind CSS |
| Dates | The date fields that Chrome already has |
| Icons | Lucide |
| Fonts | Fontsource packages of the three brand fonts |
| Two programs from one command | `concurrently` |

The brand loads its fonts from Google Fonts, but Accountable must work with no internet connection. The Fontsource packages hold the same fonts, and Accountable serves them itself.

### Data

Each table has an `id`. Accountable stores a date as a date, and a time in UTC.

| Table | Fields |
|---|---|
| `organizations` | `name`, `website`, `industry`, `notes` |
| `contacts` | `name`, `email`, `phone`, `job_title`, `organization_id`, `status` |
| `deals` | `name`, `organization_id`, `contact_id`, `stage`, `value`, `probability`, `expected_close_date`, `closed_date`, `position` |
| `activities` | `type`, `contact_id` or `deal_id`, `description`, `happened_at`, `follow_up_date`, `done` |
| `stage_changes` | `deal_id`, `from_stage`, `to_stage`, `changed_at` |

The database itself protects these rules:

- An activity has a contact or a deal, and never both.
- `status`, `stage` and `type` accept only the values in this document. `probability` is from 0 to 100, and `value` is a whole number from 0.
- A deleted organization clears `organization_id` in its contacts and deals. A deleted contact clears `contact_id` in its deals.
- A deleted contact or deal takes its activities with it. A deleted deal also takes its stage changes.

SQLite ignores links between tables until each connection turns them on. Python 3.12 has a setting for this, `Connection.setconfig`, so the code needs no raw SQL.

The backend creates the tables when the database file is new. A tool for changes to the tables comes with the first change that needs one.

### Backend

All addresses start with `/api`, and all data is JSON.

| Request | Purpose |
|---|---|
| `GET`, `POST` `/organizations`, `/contacts`, `/deals` | List all the records, or add one |
| `GET`, `PATCH`, `DELETE` `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | Read, change or delete one record |
| `POST` `/deals/{id}/move` | Move a card: the new stage, and the card that it lands above |
| `GET` `/contacts/{id}/timeline`, `/deals/{id}/timeline` | The timeline, with the newest entry first |
| `POST` `/activities`, `PATCH`, `DELETE` `/activities/{id}` | Add, change or delete an activity |
| `GET` `/dashboard` | Every figure and list on the dashboard |

- One function makes every change of stage (D6). The board, the form and a new deal all use it, so the rules cannot differ.
- Each request makes all its changes in one transaction. If one part fails, nothing changes.
- The record that `GET` returns includes the counts that the delete message needs.
- A move names the card below the new place, or none for the end of the column. The backend then numbers the cards of that column again.
- A request with a wrong value gets status 422, with a message for each field. A record that does not exist gets status 404.
- The backend answers only requests to `localhost` or `127.0.0.1`. It gives no other website permission to read its data, and it accepts a change only as JSON. A form on another website therefore cannot change the data.

### Frontend

| Address | Screen |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/{id}` | Table, record |
| `/contacts`, `/contacts/{id}` | Table, record |
| `/deals`, `/deals/{id}` | Table, record |
| `/pipeline` | Board |

- Each table loads all its rows once. Search, filter and sort then run in the browser, so they need no request.
- One form serves both Add and Edit for each kind of record. It opens in a dialog. A click outside the dialog does not close it.
- The organization and contact pickers have a search, because a list can hold 1,000 names.
- The board moves the card first and saves it after. All figures on the board come from the cards in the browser.
- A website becomes a link only when it starts with `http://` or `https://`. Accountable adds `https://` when the salesperson leaves it out.
- While data loads, the screen keeps its layout. If the backend does not answer, the screen says so and has a Try again button.

### Look

The brand skill, `.claude/skills/brand/`, sets the look. This section says how the MVP uses it.

**Type**

- Instrument Sans: headings, labels and text.
- JetBrains Mono: money, percentages, counts and dates.
- Instrument Serif: one accent on the dashboard, and the first line of an empty screen. Nowhere else.
- No text is smaller than 12 px. Body text is 14 px or larger.

**Color**

| Use | Fill | Text | Contrast |
|---|---|---|---|
| Main button, New | Sea Green `#06D6A0` | Midnight | 6.40:1 |
| Qualified | Marigold `#FFC145` | Midnight | 7.46:1 |
| Proposal | Coral `#F78C6B` | Midnight | 5.13:1 |
| Negotiation | Dark Cerulean `#0F789B` | White | 5.02:1 |
| Won, and the charts of won deals | Midnight `#073B4C` | White | 12.08:1 |
| Lost | Sea Mist `#CDD8DB` | Midnight | 8.30:1 |
| Late, overdue and delete | Dark Raspberry `#C63B5C` | White | 5.02:1 |

- Text is Midnight. Secondary text is `#456672`, which measures 5.58:1 on the page background.
- A link is Dark Cerulean. Late and overdue words without a fill are Dark Raspberry. Both measure 4.54:1 on the page background.
- The contact statuses take the first three colors in order: lead, qualified, customer.
- A badge, a bar and a column heading always show the name beside the color.

**Surfaces**

- The page background is `#F0F4F5`. Panels, cards and dialogs are white and rounded, with no outline.
- Space separates panels. A panel has no border on one edge, and the page has no line at the top.
- Fills are flat, in the charts too.

**Motion**

- A card moves smoothly to its place, and a figure changes at once. If the computer asks for less motion, nothing slides.

**Screen size**

- The smallest window is 1280 by 720 px.

### Chosen mockup

The project owner looked at mockups A, B and C, and then asked for a mix of A and B. `docs/mockups/d-combined.html` is the result, and the app follows it. The screenshots `d-combined-dashboard.png` and `d-combined-pipeline.png` are beside it. If the mockup and this document differ, this document is right.

| Mockup | What the project owner said | What we took |
|---|---|---|
| A, Flow | The funnel is too fancy, and the rest is good. The pipeline looks good, but its columns are not clearly separate. | The dashboard layout, the colored column headings and the cards |
| B, Desk | The navigation is great. The columns in the pipeline are clearer. | The sidebar and the separate columns |
| C, Rings | Nothing great about it. | Nothing |

The first funnel in the mix had bars that started at the same line. The project owner said that it must be simple and clear, and must show how the funnel shrinks at each step. We drew it again, and the last version follows a picture that the project owner sent.

**Navigation**

- A sidebar on the left, 196 px wide, holds the name Accountable and the five sections. Each section has an icon and a label.
- The current section has a white background and bold text. The sidebar stays in place when the page scrolls.

**Dashboard**, from top to bottom:

1. One sentence in Instrument Serif, with the four figures beside it. The sentence says how many follow-ups are overdue and how many are due today. If there are none, it says "No follow-ups are overdue or due today."
2. The funnel, across the full width. Its title is "Sales funnel", and a short note on the right says what the figures show.
   - The shape has five steps, from New at the top to Won at the bottom. The top edge of a step is in proportion to its value.
   - The sides of a step slope toward the next one, and only a thin white line separates them. Won becomes narrower too, but only for the shape.
   - Each step has one flat color and slightly rounded corners. Its name is in the middle of it.
   - A dotted line leads from each step to its value and its share on the right.
   - If a step is too narrow for its name, the name stands to the right of the step.
3. The line chart of revenue won, and the narrower bar chart of deals won.
4. Recent activity, and the follow-up list under the bar chart.

- The line chart shows the value of each month under the name of the month. A dashed line leads to the current month, because the month is not over.

**Pipeline**

- Each column is a rounded area in `#E1E9EB`, with 8 px of space between the columns. Its cards stay inside it.
- The heading fills the top of the column with the stage color. It shows the name, the count, the total value and the expected revenue.
- An Add deal button stands under the heading. The heading and the button stay in place when the cards scroll.
- A card shows the name, the organization, and then the value and the close date on one line. "Late" stands beside the organization, or under it in a narrow column.

### Messages

The words are plain and short, with no exclamation marks. An empty screen says what to add first:

| Screen | Message | Button |
|---|---|---|
| Dashboard | No records yet. Add an organization first, then a contact and a deal. | Add organization |
| Organizations | No organizations yet. Add the first company you do business with. | Add organization |
| Contacts | No contacts yet. Add the first person you deal with. | Add contact |
| Deals | No deals yet. Add your first potential sale. | Add deal |
| Pipeline | No deals yet. Add a deal in any column. | Add deal |
| Timeline | Nothing logged yet. Add a note, a call or an email. | Log activity |
| A search with no match | No contacts match "priya". | Clear search |

A delete message names the record and the result. It leaves out a count of zero:

- **Organization**: Delete Northside Bakery? Its 3 contacts and 2 deals stay, with no organization.
- **Contact**: Delete Priya Shah? This also deletes 6 activities, 2 of them with an open follow-up. Their 2 deals stay, with no main contact.
- **Deal**: Delete Website rebuild? This also deletes 4 activities, 1 of them with an open follow-up, and its stage history.
- **Activity**: Delete this call?

When a won deal changes its contact, a message says so: "Deal won. Priya Shah is now a customer."

## Not in the MVP

The last constraint in `docs/intent.md` lists what is out of scope, such as sign-in, dark mode, and import or export.

## Trace to the success criteria

| Criterion in `docs/intent.md` | Requirements |
|---|---|
| 1. Start with one command | G1, Q7, S1 to S5, Parts |
| 2. Add, search, sort, edit, delete, keep, reset | G2 to G5, T1 to T5, O1, O3, C1, C5, D1, D2, D5, S6 to S8 |
| 3. Filter contacts, show linked records | C2, C3, O2, D4 |
| 4. Pipeline | P1 to P8, D3, D6 to D8 |
| 5. Timelines and follow-ups | A1 to A4, C4, D6, H6, H7 |
| 6. Dashboard figures match the data | H1 to H7, H9 |
| 7. Sharp, modern, on brand | Look, Chosen mockup, G6, H2 to H4 |
| 8. Each question answered within a minute | G1, C4, H1 to H7 |
| 9. Speed, keyboard, contrast, access | Q1 to Q5, P8, H8 |
| 10. Checked in a real browser | Q6, and the Proof section of `docs/plan.md` |

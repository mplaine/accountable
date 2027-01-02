# Spec: Accountable

This document describes the whole product as it is today: the problem, the behavior and the design. `docs/TECH_STACK.md` lists the technology, and `docs/STATUS.md` says how to run Accountable.

Codes such as D6 name the requirements, so a plan, a test or a review can point to them. A code keeps its meaning. A new requirement takes the next free number in its group.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see these things at a glance:

- which companies we deal with
- who our contacts are
- what is in the sales pipeline
- what happened last with a customer
- what we must do next

Accountable solves this with a sales CRM for one person, on their own computer. The goal is that a salesperson who starts at the dashboard can answer each of these questions within a minute. Later, Accountable will grow into a full Business OS, including ERP.

Two people use it:

- **The salesperson** works in Accountable every day.
- **The technical helper** installs the tools once. Only this step needs the internet.

### Not in Accountable

Accountable has none of these today:

- sign-in, user accounts or several users
- a layout for phones
- a mode that follows the light or dark setting of the device
- AI features
- email, calendar or phone integrations
- currencies other than US dollars
- reports beyond the dashboard
- tags or custom fields
- a way to change the pipeline stages
- import or export

## Terms

- **Open deal**: a deal in New, Qualified, Proposal or Negotiation.
- **Closed deal**: a deal in Won or Lost.
- **Late deal**: an open deal whose expected close date is before today. A deal with no expected close date is never late.
- **Expected revenue**: the value of a deal times its probability of close. For a group of deals, Accountable adds the exact amounts first and rounds the total once. A half rounds up.
- **Follow-up**: an activity with a follow-up date. It is open until the salesperson marks it done.
- **Overdue follow-up**: an open follow-up whose date is before today.
- **Stage entry**: the automatic timeline entry for a change of stage.
- **Mode**: the look of Accountable, light or dark.
- **Today**: the local date of the computer that runs Accountable.

## Requirements

### General

- **G1.** Accountable has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline. Every screen links to all five. The dashboard opens first.
- **G2.** Accountable saves every change in the database file, except a change of the mode (G13). The change is still there after a refresh and after a restart.
- **G3.** If a save fails, the form stays open and keeps its text. A message says what to do next. Two quick clicks on Save make only one save.
- **G4.** If a value is not valid, a message beside the field says how to correct it. The first wrong field gets the focus. Accountable saves nothing until every field is valid.
- **G5.** Each record has its own address, so a refresh stays on the same record. The address of a deleted record shows "This record no longer exists" and a link to its table.
- **G6.** Money always shows with a dollar sign, such as `$12,500`. Charts can shorten it, such as `$12.5K`. Dates look like `Jan 5, 2027`. A date field shows the date in the format of the computer.
- **G7.** Every value has a limit:

| Value | Limit |
|---|---|
| A name or another short text | 200 characters. The limit of a website includes its `https://`. |
| Notes, and the description of an activity | 5,000 characters |
| The value of a deal | Whole dollars, from $0 to $999,999,999 |
| The probability of an open deal | A whole number, from 0% to 100% |
| A date | In the years 2000 to 2100 |
| The closed date of a deal, and the time of an activity | Not in the future |

- **G8.** In a table, a list or a card, a long name ends with an ellipsis after two lines. The page of the record shows all of it.
- **G9.** Accountable never uses the number of a deleted record again, so an old address cannot open a different record. An address that belongs to no screen opens the dashboard.
- **G10.** If the backend does not answer, the screen says so and has a Try again button. Records that are already on the screen stay there.
- **G11.** A browser tab reads its records again when it comes to the front, so two tabs show the same data.
- **G12.** Accountable has a light mode and a dark mode, and light mode is the default. A toggle on every screen changes the mode at once. The charts, the dialogs and the messages follow the mode too.
- **G13.** The browser remembers the mode. The mode is still there after a refresh and after a restart. The screen never shows the other mode first. A different browser starts in light mode, and so does a browser after someone clears its data. Another tab that is already open shows the new mode after a refresh.

### Tables

The Organizations, Contacts and Deals sections each open on a table.

- **T1.** A search box filters the rows as the salesperson types. It ignores upper and lower case, and it covers every text column in all the rows.
- **T2.** A click on a column heading sorts by that column, and a second click reverses the order. An arrow shows the direction. Stages and statuses sort in their own order, not by alphabet. Empty values come last in both directions.
- **T3.** The table shows 50 rows on a page, with the total number of rows that match. A new search, filter or order starts on the first page.
- **T4.** An Add button opens an empty form. Each row has Edit and Delete buttons. The name in each row opens the record.
- **T5.** Delete always asks first, and the message says what happens to the linked records (see "Messages").

| Table | Columns | Text columns for the search | First order |
|---|---|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Deals (count) | Name, Industry, Website | Name, A to Z |
| Contacts | Name, Status, Organization, Job title, Email, Phone | All | Name, A to Z |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Name, Organization, Main contact, Stage | Close date, latest first |

### Organizations

- **O1.** An organization has a name, a website, an industry and notes. Only the name must have a value. A website starts with `http://` or `https://`, and Accountable adds `https://` when the salesperson leaves it out.
- **O2.** The organization's page shows its details, its contacts and its deals. Each contact and each deal links to its own page.
- **O3.** When the salesperson deletes an organization, its contacts and deals stay, with no organization.

### Contacts

- **C1.** A contact has a name, an email, a phone, a job title, an organization and a status. The name and the status must have a value. The status is Lead, Qualified or Customer. A new contact starts as a lead, so there is no separate list of leads.
- **C2.** A filter above the table shows all contacts, leads, qualified contacts or customers, each with its count. The filter and the search work together.
- **C3.** The contact's page shows their details, their organization, the deals where they are the main contact, and their timeline.
- **C4.** The timeline holds the contact's own activities. It also holds the activities and stage entries of every deal where they are the main contact. Each entry from a deal names the deal and links to it.
- **C5.** When the salesperson deletes a contact, Accountable also deletes the contact's own activities and follow-ups. Their deals stay, with no main contact, and keep their activities.

### Deals

- **D1.** A deal has a name, an organization, a main contact, a stage, a value, a probability and a close date. The name, the stage and the value must be there. A value of $0 is valid. The main contact can come from any organization.
- **D2.** The close date of an open deal is its expected close date, and the label says "Expected close". The close date of a closed deal is the day it closed, and the label says "Closed". Accountable keeps both dates and shows one of them.
- **D3.** A late deal shows the word "Late" in the alert color. The table, the deal's page, the pipeline card and the deal lists on the other pages all show it.
- **D4.** The deal's page shows its details, its expected revenue, its organization, its main contact and its timeline.
- **D5.** When the salesperson deletes a deal, Accountable also deletes its activities, follow-ups and stage entries.

**D6.** Every change of stage follows the same rules, on the board and in the edit form:

- The deal takes the usual probability of its new stage.
- When the deal moves to Won or Lost, its closed date becomes today.
- When the deal moves back to an open stage, it shows its expected close date again. If that date has passed, the deal is late until the salesperson sets a new one.
- When the deal moves to Won, its main contact becomes a customer, and a message says so. Nothing changes that status back later.
- The timeline gains a stage entry, such as "Moved from Proposal to Negotiation". The salesperson cannot edit or delete it.

The edit form fills in the new probability and the new date when the salesperson chooses a stage. The salesperson can change the date, then or later. They can also change the probability of an open deal.

**D7.** A probability that the salesperson sets by hand stays until the stage changes. A won deal is always 100%, and a lost deal is always 0%.

**D8.** A new deal can start at any stage. A deal that starts at Won or Lost gets today as its closed date. A deal that starts at Won makes its main contact a customer. A new deal has no stage entry, because it has not moved.

**D9.** A contact becomes a customer only at the moment of the win. If a won deal gets another main contact later, the status of that contact stays the same.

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
- **P7.** Each column has an Add deal button. It opens the deal form with that stage already chosen.
- **P8.** The keyboard does the same as the mouse. Tab reaches a card and Space picks it up. The arrow keys move it, Space drops it and Escape puts it back.
- **P9.** A new deal goes to the top of its column. So does a deal whose stage changes in the form.
- **P10.** Accountable saves quick moves one after the other, in the order that the salesperson made them.

### Activities and follow-ups

- **A1.** The salesperson can log a note, a call or an email from any contact or deal page. An activity belongs to one contact or to one deal.
- **A2.** An activity has a type, a description, the time it happened and, if wanted, a follow-up date. The time starts as now, and the salesperson can change it.
- **A3.** Every timeline shows the newest entry first.
- **A4.** The salesperson can edit and delete an activity, mark its follow-up done and undo that mark. All of this works from the timeline.
- **A5.** A follow-up in the timeline shows its date, and the word "Overdue" or "Done" when it applies. If the salesperson changes the date of a follow-up, it is open again.

### Dashboard

- **H1.** Four figures sit at the top: revenue won this month, deals won this month, open pipeline and expected revenue. The first two also show last month's figure. The third also shows the number of open deals.
- **H2.** A line chart shows the revenue won in each of the last 12 months. The current month is the last one. A month with no wins shows $0.
- **H3.** A bar chart shows the number of deals won in each of the same months.
- **H4.** A funnel shows the value that reaches each stage, from New to Won. It covers all deals. An open or won deal counts in its stage and in every stage before it.
- **H5.** In the funnel, a lost deal counts up to its last stage before Lost, but never in Won. A deal that started at Lost counts only in New. Beside each value, the funnel shows its share of the stage before, in whole percent. If the stage before has no value, the funnel shows no share.
- **H6.** A follow-up list shows every open follow-up under Overdue, Today or Upcoming, with the earliest date first. Each one links to its contact or deal, and the salesperson can mark it done there.
- **H7.** A recent activity list shows the latest 10 activities and stage entries. Each one links to its contact or deal.
- **H8.** Every chart shows its values as text, so nobody needs the mouse or the color to read it.
- **H9.** The dashboard reads the saved records each time it opens. A deal that the salesperson has just won counts at once.

### Sample data and own data

- **S1.** When the database file is new, Accountable fills it with sample data. An empty database stays empty at the next start.
- **S2.** The sample data has 25 organizations in 15 industries, 60 contacts, 50 deals and 150 activities.
- **S3.** The sample covers every status and every stage. It has a won deal in every month that the charts show. It also has deals lost over those months, and open deals that close in the months ahead.
- **S4.** The sample has three late deals, four overdue follow-ups, two follow-ups due today and five due later.
- **S5.** All sample dates count from the day that Accountable creates the data. The people and companies do not exist. Their email and website addresses use names under `example.com`, so no message reaches a real person.
- **S6.** `npm run seed` replaces all data with the sample data. `npm run empty` removes every record, and `npm run dev` then starts Accountable with no records. Neither command changes the mode.
- **S7.** Both commands first say how many records they delete, and that they keep no copy. They continue only when the person types `yes`. Any other answer changes nothing.
- **S8.** Both commands also work while Accountable runs. After a refresh, the browser shows the new data.

### Speed, access and safety

- **Q1.** With 1,000 organizations, 1,000 contacts and 1,000 deals, every screen opens and every search finishes within one second. We measure this on the computer of the project owner, in Chrome, from the click to the finished screen.
- **Q2.** Every action works from the keyboard. The focused control always has a visible outline. A dialog keeps the focus inside. When it closes, the focus returns to the control that opened it. If that control no longer exists, the focus goes to the screen.
- **Q3.** In both modes, all text has a contrast of at least 4.5:1. Color never carries a meaning alone.
- **Q4.** Only the computer that runs Accountable can open it. Other devices and other websites cannot reach the data.
- **Q5.** After the first-time setup, Accountable works with no internet connection. It sends no request to any other computer.
- **Q6.** No screen causes an error in the browser console.
- **Q7.** The commands and the code suit Mac, Linux and Windows. `docs/STATUS.md` says which of them we have tested. Google Chrome is the supported browser.

## Design

### Parts

`npm run dev` starts two programs, and both listen only on `127.0.0.1`:

- **Frontend**, port 5173: the React app. The salesperson opens `http://localhost:5173`. It passes every `/api` request to the backend.
- **Backend**, port 8000: the FastAPI app. It owns every rule in this document and the database file, `data/accountable.db`.

If a port is in use, the command stops and names the port. If one program stops, the other stops too. The setting `ACCOUNTABLE_DB` names a different database file, and the tests use it.

### Libraries

| Need | Library |
|---|---|
| Pages and addresses | React Router |
| Data from the backend | TanStack Query |
| Tables | TanStack Table |
| Line chart and bar chart | Recharts |
| Funnel | Our own SVG drawing, because no chart library draws this shape |
| Drag and drop | `@hello-pangea/dnd`, with `react-virtuoso` for long columns |
| Dialogs, menus, pickers and messages | shadcn/ui with Tailwind CSS |
| Dates | The date fields that Chrome already has |
| Icons | Lucide |
| Fonts | Fontsource packages of the three brand fonts |
| Two programs from one command | `concurrently` |

- The brand loads its fonts from Google Fonts, but Accountable must work with no internet connection (Q5). The Fontsource packages hold the same fonts, and Accountable serves them itself.
- `@hello-pangea/dnd` moves cards between columns, works from the keyboard and supports long columns. Its last release was in February 2025, so only `frontend/src/pages/pipeline/Board.tsx` depends on it.
- A column of the board draws only the cards near the visible area, because it can hold 1,000 cards. Chrome's own Find command misses the other cards, but the search on the Deals table finds every deal.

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

The backend creates the tables and the sample data in one transaction when the database file is new. Accountable has no tool that changes the tables of a saved database. The first change to a table must add one.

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
- Each request makes all its changes in one transaction. If one part fails, nothing changes. The backend handles one transaction at a time, because SQLite can refuse one that reads first and then writes.
- A `GET` of one record includes the counts that the delete message needs.
- A save or a move of a deal returns the deal and `new_customer`. This is the name of the contact who has just become a customer.
- A move names the card below the new place, or none for the end of the column. The backend then numbers the cards of that column again.
- A request with a wrong value gets status 422, with a message for each field. A record that does not exist gets status 404. So does a move above a card that has left the column.
- The backend answers only requests to `localhost` or `127.0.0.1`. It gives no other website permission to read its data, and it accepts a change only as JSON. A form on another website therefore cannot change the data.
- FastAPI's own documentation pages are off, because they load files from the internet.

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
- The organization and contact pickers have a search, because a list can hold 1,000 names. A picker shows the first 50 matches in alphabetical order, and says how many more there are. The contact picker also shows and searches the organization of each contact.
- The value field accepts a dollar sign and commas, and the probability field accepts a percent sign.
- The board moves the card first and saves it after. All figures on the board come from the cards in the browser. `moveCard` in `frontend/src/lib/deals.ts` holds the only copy of the D6 rules in the frontend.
- A website is a link that opens in a new tab. An email address and a phone number are plain text.
- While data loads, the screen shows an empty panel in place of the records.
- `frontend/src/index.css` holds every color as a token, and a token can have a value for each mode. No other file of the frontend holds a color value, except the icon of the browser tab.
- The browser keeps the mode in its local storage. The backend does not know the mode.

### Look

Accountable looks sharp, modern and professional, and the dashboard is its showpiece. The brand skill, `.claude/skills/brand/`, sets the look. This section says how Accountable uses it.

**Type**

- Instrument Sans: headings, labels and text.
- JetBrains Mono: money, percentages, counts, dates and phone numbers.
- Instrument Serif: the sentence on the dashboard, and the first line of a message that fills a screen or a timeline. Nowhere else.
- No text is smaller than 12 px. Body text is 14 px or larger.

**Color**

| Use | Fill | Text | Contrast |
|---|---|---|---|
| Main button, New | Sea Green `#06D6A0` | Midnight | 6.40:1 |
| Qualified | Marigold `#FFC145` | Midnight | 7.46:1 |
| Proposal | Coral `#F78C6B` | Midnight | 5.13:1 |
| Negotiation | Dark Cerulean `#0F789B` | White | 5.02:1 |
| Won, and the charts of won deals, in light mode | Midnight `#073B4C` | White | 12.08:1 |
| Won, and the charts of won deals, in dark mode | Sea Mist `#CDD8DB` | Midnight | 8.30:1 |
| Lost, in light mode | Sea Mist `#CDD8DB` | Midnight | 8.30:1 |
| Lost, in dark mode | Gray `#456672` | White | 6.18:1 |
| Late, overdue and delete | Dark Raspberry `#C63B5C` | White | 5.02:1 |
| Delete button under the mouse | A darker Raspberry, `#B23553` | White | 5.95:1 |

- Only the fills of Won and Lost change with the mode. Won has the color of the text in both modes, because Midnight measures only 1.74:1 on a black panel. Every other fill stays the same.
- The open stages take the first four brand colors in the brand's order. Raspberry is the alert color, so no stage has it. It marks only late, overdue, delete and errors.
- White on the brand's Cerulean measures 3.96:1, and white on its Raspberry measures 3.62:1. Under white text, and as words in light mode, Accountable uses the dark form of both, because text needs 4.5:1 (Q3).
- A link in a dashboard list or in a timeline also has an underline. In a table row, on a card and in a list of contacts or deals, the name of the record is bold. It has the color of the text.
- The contact statuses take the first three colors in order: lead, qualified, customer.
- A badge, a bar and a column heading always show the name beside the color.

Words without a fill have these colors. The table gives the contrast on the page background, and a panel gives more in both modes.

| Words | Light mode | Contrast | Dark mode | Contrast |
|---|---|---|---|---|
| Text | Midnight `#073B4C` | 10.91:1 | Sea Mist `#CDD8DB` | 11.24:1 |
| Secondary text | `#456672` | 5.58:1 | `#92A9B0` | 6.63:1 |
| Link | Dark Cerulean `#0F789B` | 4.54:1 | `#58ADC9` | 6.41:1 |
| Late, overdue and error | Dark Raspberry `#C63B5C` | 4.54:1 | Raspberry `#EF476F` | 4.51:1 |

- In dark mode, a link is a lighter shade of the brand's Cerulean, which measures only 4.13:1 on the page background. Secondary text is a mix of Sea Mist and Midnight.
- The outline of the focused control has the color of the text.

**Surfaces**

| Surface | Light mode | Dark mode |
|---|---|---|
| Page background | `#F0F4F5` | `#04232E` |
| Panels, cards, dialogs, open lists and messages | White | Black |
| Columns of the pipeline, the contact filter, and the marked option of an open list | `#E1E9EB` | Midnight `#073B4C` |
| Secondary button under the mouse | Sea Mist `#CDD8DB` | Midnight `#073B4C` |
| Outline of a field | `#7A929B` | `#7A929B` |
| Dotted lines of the funnel | `#A9BABF` | Gray `#456672` |
| Thin outline of an open list or a message | Sea Mist `#CDD8DB` | Gray `#456672` |
| Thin outline of a dialog or a dragged card | None | Gray `#456672` |

- Panels, cards and dialogs have rounded corners. Panels and cards have no outline, except a dragged card in dark mode.
- An open list or a message can lie over a panel of the same color. A thin outline therefore marks its edge.
- In dark mode, a dialog and a dragged card also have a thin outline. A black dialog can lie over a black panel, and a black card can pass over other black cards. In light mode, they have none.
- The outline of a field with a wrong value has the alert color of the mode.
- Space separates panels. A panel has no border on one edge, and the page has no line at the top.
- Fills are flat, in the charts too.
- The date fields and the scroll bars of Chrome follow the mode.

**Motion**

- A card moves smoothly to its place, and a figure changes at once. If the computer asks for less motion, nothing slides.

**Screen size**

- The smallest window is 1280 by 720 px.

### Screens

The dashboard and the pipeline follow the mockup `docs/mockups/d-combined.html`. The screenshots `d-combined-dashboard.png` and `d-combined-pipeline.png` are beside it. The mockup shows only light mode. If the mockup and this document differ, this document is right.

**Navigation**

- A sidebar on the left, 196 px wide, holds the name Accountable, the five sections and the mode toggle. Each section has an icon and a label.
- The current section has the background of a panel, and bold text. The sidebar stays in place when the page scrolls.
- The mode toggle is at the bottom of the sidebar. It has an icon and a label, in the style of a section. The label names the mode that a click turns on. Light mode shows a moon and "Dark mode". Dark mode shows a sun and "Light mode".

**Dashboard**, from top to bottom:

1. One sentence in Instrument Serif, with the four figures beside it. The sentence says how many follow-ups are overdue and how many are due today. It writes the numbers from one to nine as words. If there are none, it says "No follow-ups are overdue or due today."
2. The funnel, across the full width. Its title is "Sales funnel", and a short note on the right says what the figures show.
   - The shape has five steps, from New at the top to Won at the bottom. The top edge of a step is in proportion to its value.
   - The sides of a step slope toward the next one. Only a thin line in the color of the panel separates the steps. Won becomes narrower too, but only for the shape.
   - Each step has one flat color and slightly rounded corners. Its name is in the middle of it.
   - A dotted line leads from each step to its value and its share on the right.
   - If a step is too narrow for its name, the name stands to the right of the step.
3. The line chart of revenue won, and the narrower bar chart of deals won.
4. Recent activity, and the follow-up list under the bar chart. The list leaves out a group that has no follow-ups.

- The line chart shows the value of each month under the name of the month. A dashed line leads to the current month, because the month is not over.

**Record pages**

- A link to the table, the name, and the Edit and Delete buttons stand at the top. A contact also shows a status badge, and a deal shows a stage badge.
- The details are in a narrow panel on the left, and the deals of a contact stand under them. A detail with no value says "Not set".
- The wide side holds the timeline of a contact or a deal. On the page of an organization, it holds the contacts and the deals.

**Pipeline**

- Each column is a rounded area in the color for columns (see "Surfaces"), with 8 px of space between the columns. Its cards stay inside it.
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
| Pipeline, above the empty columns | No deals yet. Add a deal in any column. | Add deal |
| Timeline | Nothing logged yet. Add a note, a call or an email. | Log activity |
| A search with no match | No contacts match "priya". | Clear search |

A delete message names the record and the result. It leaves out a count of zero:

- **Organization**: Delete Northside Bakery? Its 3 contacts and 2 deals stay, with no organization.
- **Contact**: Delete Priya Shah? This also deletes 6 activities, 2 of them with an open follow-up. Their 2 deals stay, with no main contact.
- **Deal**: Delete Website rebuild? This also deletes 4 activities, 1 of them with an open follow-up, and its stage history.
- **Activity**: Delete this call?

When a won deal changes its contact, a message says so: "Deal won. Priya Shah is now a customer."

A failure says what to do next:

| Failure | Message |
|---|---|
| The backend does not answer | Accountable does not answer. Check that it is running, then try again. |
| The backend has an error | Accountable could not do this. Nothing changed. Try again. If it fails again, restart Accountable. |
| The backend refuses a value | Nothing was saved. Correct the marked fields. |
| The record is gone | This record no longer exists. Refresh the page to see the current records. |
| A card lands above a card that has left the column | The cards have changed. Nothing moved. |

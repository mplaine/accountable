import { choose, day, expect, fieldDay, test, type Page } from "./helpers";

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });
const entry = (page: Page, text: string) =>
  timeline(page).getByRole("listitem").filter({ hasText: text });

async function log(page: Page, type: string, description: string, followUp?: string) {
  await timeline(page).getByRole("button", { name: "Log activity" }).first().click();
  const form = page.getByRole("dialog", { name: "Log activity" });
  await choose(form, "Type", type);
  await form.getByLabel("Description").fill(description);
  if (followUp) await form.getByLabel("Follow-up date").fill(followUp);
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
}

test("log a note, a call and an email on a deal, and find them on the page of its contact", async ({
  page,
  add,
}) => {
  const contact = await add("contacts", { name: "Zoe Hart" });
  const { deal } = await add("deals", {
    name: "Kite tablets",
    stage: "New",
    value: 900,
    contact_id: contact.id,
  });
  await page.goto(`/deals/${deal.id}`);
  await expect(timeline(page).getByText("Nothing logged yet.")).toBeVisible();
  await expect(timeline(page).getByText("Add a note, a call or an email.")).toBeVisible();
  await log(page, "Note", "Wants twenty tablets");
  await log(page, "Call", "Agreed the price");
  await log(page, "Email", "Sent the quote", fieldDay(3));
  const texts = (await timeline(page).getByRole("listitem").allInnerTexts()).join("\n");
  expect(texts.indexOf("Sent the quote")).toBeLessThan(texts.indexOf("Agreed the price"));
  expect(texts.indexOf("Agreed the price")).toBeLessThan(texts.indexOf("Wants twenty tablets"));
  await expect(entry(page, "Sent the quote")).toContainText(`Follow up ${day(3)}`);

  // The page of the contact names the deal, and adds an entry of its own on top.
  await page.getByRole("link", { name: "Zoe Hart" }).click();
  await expect(
    entry(page, "Sent the quote").getByRole("link", { name: "Kite tablets" }),
  ).toBeVisible();
  await log(page, "Call", "Said hello");
  await expect(timeline(page).getByRole("listitem").first()).toContainText("Said hello");
  await expect(entry(page, "Said hello").getByRole("link")).toBeHidden();
  await page.reload();
  await expect(timeline(page).getByRole("listitem")).toHaveCount(4);
  await page.goto(`/deals/${deal.id}`);
  await expect(timeline(page).getByRole("listitem")).toHaveCount(3);
});

test("change, finish, reopen and delete an activity", async ({ page, add }) => {
  const contact = await add("contacts", { name: "Zoe Hart" });
  await add("activities", {
    type: "Call",
    description: "Agreed the price",
    contact_id: contact.id,
    follow_up_date: fieldDay(-2),
  });
  await add("activities", { type: "Note", description: "Newest entry", contact_id: contact.id });
  await page.goto(`/contacts/${contact.id}`);
  const call = entry(page, "Agreed the price");
  await expect(call.getByText("Overdue", { exact: true })).toBeVisible();

  const done = call.getByRole("checkbox", { name: "Done: Agreed the price" });
  await done.click();
  await expect(done).toBeChecked();
  await expect(call.getByText("Overdue", { exact: true })).toBeHidden();
  await page.reload();
  await expect(done).toBeChecked();
  await done.click();
  await expect(done).not.toBeChecked();
  await expect(call.getByText("Overdue", { exact: true })).toBeVisible();

  await call.getByRole("button", { name: "Edit" }).click();
  const form = page.getByRole("dialog", { name: "Edit activity" });
  await expect(form.getByLabel("Description")).toHaveValue("Agreed the price");
  await form.getByLabel("Description").fill("Agreed the lower price");
  await form.getByLabel("When").fill(`${fieldDay(-1)}T09:30`);
  await form.getByLabel("Follow-up date").fill("");
  await form.getByRole("button", { name: "Save" }).click();
  const changed = entry(page, "Agreed the lower price");
  await expect(changed).toContainText(`${day(-1)}, 9:30 AM`);
  await expect(changed.getByRole("checkbox")).toBeHidden();
  await expect(timeline(page).getByRole("listitem").first()).toContainText("Newest entry");

  await changed.getByRole("button", { name: "Delete" }).click();
  await page
    .getByRole("alertdialog", { name: "Delete this call?" })
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(changed).toBeHidden();
  await expect(entry(page, "Newest entry")).toBeVisible();
});

test("a description is needed, and a time cannot be in the future", async ({ page, add }) => {
  const contact = await add("contacts", { name: "Zoe Hart" });
  await page.goto(`/contacts/${contact.id}`);
  await timeline(page).getByRole("button", { name: "Log activity" }).first().click();
  const form = page.getByRole("dialog", { name: "Log activity" });
  await form.getByLabel("When").fill(`${fieldDay(2)}T09:30`);
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByLabel("Description")).toHaveAccessibleDescription(
    "Enter a description with at most 5,000 characters.",
  );
  await expect(form.getByLabel("When")).toHaveAccessibleDescription(
    "Enter a full date and time that is not in the future.",
  );
});

test("a move adds a stage entry to both timelines and to recent activity", async ({
  page,
  add,
  request,
}) => {
  const contact = await add("contacts", { name: "Zoe Hart" });
  const { deal } = await add("deals", {
    name: "Kite tablets",
    stage: "Proposal",
    value: 900,
    contact_id: contact.id,
  });
  await request.post(`/api/deals/${deal.id}/move`, { data: { stage: "Negotiation", above: null } });
  for (const address of [`/deals/${deal.id}`, `/contacts/${contact.id}`]) {
    await page.goto(address);
    const moved = entry(page, "Moved from Proposal to Negotiation");
    await expect(moved).toBeVisible();
    await expect(moved.getByRole("button")).toHaveCount(0);
  }
  await page.goto("/");
  const recent = page
    .getByRole("region", { name: "Recent activity" })
    .getByRole("listitem")
    .first();
  await expect(recent).toContainText("Moved from Proposal to Negotiation");
  await recent.getByRole("link", { name: "Kite tablets" }).click();
  await expect(page).toHaveURL(`/deals/${deal.id}`);
});

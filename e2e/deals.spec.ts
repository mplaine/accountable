import { choose, day, expect, fieldDay, names, pick, row, test } from "./helpers";

test("add a deal, and change its stage, probability and date in the form", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  const form = page.getByRole("dialog", { name: "Add deal" });
  await expect(form.getByLabel("Probability")).toHaveValue("5");
  await form.getByLabel("Name").fill("Kite tablets");
  await pick(form, "Organization", "Redwood");
  await pick(form, "Main contact", "Wren");
  await form.getByLabel("Value").fill("$12,500");
  await form.getByLabel("Expected close").fill(fieldDay(30));
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  const deal = row(page, "Kite tablets");
  await expect(deal).toContainText("$12,500");
  await expect(deal).toContainText("5%");
  await expect(deal).toContainText(day(30));

  // The form fills in the usual probability and today's date.
  await page.getByRole("button", { name: "Edit Kite tablets" }).click();
  const edit = page.getByRole("dialog", { name: "Edit deal" });
  await choose(edit, "Stage", "Proposal");
  await expect(edit.getByLabel("Probability")).toHaveValue("40");
  await choose(edit, "Stage", "Lost");
  await expect(edit.getByLabel("Probability")).toHaveValue("0");
  await expect(edit.getByLabel("Probability")).toBeDisabled();
  await expect(edit.getByLabel("Closed")).toHaveValue(fieldDay());
  await edit.getByLabel("Closed").fill(fieldDay(-3));
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(deal).toContainText(day(-3));
  await expect(deal).toContainText("Lost");

  // A reopened deal shows its expected date again, and a probability set by hand stays.
  await page.getByRole("button", { name: "Edit Kite tablets" }).click();
  await choose(edit, "Stage", "Qualified");
  await expect(edit.getByLabel("Expected close")).toHaveValue(fieldDay(30));
  await edit.getByLabel("Probability").fill("35");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(deal).toContainText("35%");
  await page.getByRole("button", { name: "Edit Kite tablets" }).click();
  await edit.getByLabel("Name").fill("Kite tablets and cases");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(row(page, "Kite tablets and cases")).toContainText("35%");
  await page.reload();
  await expect(row(page, "Kite tablets and cases")).toContainText(day(30));
});

test("the deals start with the latest close date, and stages sort in their own order", async ({
  page,
}) => {
  await page.goto("/deals");
  await expect(page.getByRole("columnheader", { name: "Close date" })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
  await expect(page.getByText("50 deals")).toBeVisible();
  expect((await names(page))[0]).toBe("Laptop rollout");
  await page.getByRole("columnheader", { name: "Stage" }).getByRole("button").click();
  const stages = await page.locator("tbody tr td:nth-child(4)").allInnerTexts();
  expect([...new Set(stages)]).toEqual([
    "New",
    "Qualified",
    "Proposal",
    "Negotiation",
    "Won",
    "Lost",
  ]);
});

test("a late deal says so in the table, on its page and on its card", async ({ page }) => {
  await page.goto("/deals");
  await expect(row(page, "Clinic move").getByText("Late", { exact: true })).toBeVisible();
  await expect(row(page, "Fleet tablets").getByText("Late", { exact: true })).toBeHidden();
  await page.getByRole("link", { name: "Clinic move" }).click();
  // The table also shows "Late", so the test waits for the page of the deal.
  await expect(page.getByRole("heading", { level: 1, name: "Clinic move" })).toBeVisible();
  await expect(page.getByText("Late", { exact: true })).toBeVisible();
  await expect(page.getByText("Expected close")).toBeVisible();
  await page.goto("/pipeline");
  await expect(
    page.getByRole("group", { name: "Clinic move" }).getByText("Late", { exact: true }),
  ).toBeVisible();
});

test("a won deal makes its main contact a customer, and a reopened deal shows its earlier date", async ({
  page,
  add,
}) => {
  const contact = await add("contacts", { name: "Zoe Hart" });
  const { deal } = await add("deals", {
    name: "Kite tablets",
    stage: "Negotiation",
    value: 900,
    contact_id: contact.id,
    expected_close_date: fieldDay(20),
  });
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit" }).click();
  const form = page.getByRole("dialog", { name: "Edit deal" });
  await choose(form, "Stage", "Won");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Deal won. Zoe Hart is now a customer.")).toBeVisible();
  await expect(page.getByText(day(), { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Zoe Hart" }).click();
  await expect(page.getByText("Customer", { exact: true })).toBeVisible();

  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit" }).click();
  await choose(form, "Stage", "Negotiation");
  await expect(form.getByLabel("Expected close")).toHaveValue(fieldDay(20));
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(day(20), { exact: true })).toBeVisible();
  await page.goto(`/contacts/${contact.id}`);
  await expect(page.getByText("Customer", { exact: true })).toBeVisible();
});

test("a deleted deal takes its entries out of the timeline of its contact", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("searchbox").fill("priya");
  await page.getByRole("link", { name: "Priya Shah" }).click();
  const entries = page
    .getByRole("region", { name: "Timeline" })
    .getByRole("link", { name: "Document system" });
  await expect(entries.first()).toBeVisible();
  await page.goto("/deals");
  await page.getByRole("button", { name: "Delete Document system" }).click();
  const ask = page.getByRole("alertdialog", { name: "Delete Document system?" });
  await expect(ask).toContainText(/This also deletes \d activities.* and its stage history\./);
  await ask.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("49 deals")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Priya Shah" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Timeline" })).toBeVisible();
  await expect(entries).toHaveCount(0);
});

import { choose, expect, names, pick, row, test } from "./helpers";

test("add a lead, find it with the filter and the search, and open it", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  const form = page.getByRole("dialog", { name: "Add contact" });
  await expect(form.getByRole("combobox", { name: "Status" })).toHaveText("Lead");
  await form.getByLabel("Name").fill("Zoe Hart");
  await form.getByLabel("Email").fill("zoe@example.com");
  await form.getByLabel("Phone").fill("(303) 555-0199");
  await form.getByLabel("Job title").fill("Buyer");
  await pick(form, "Organization", "Fenwick");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();

  const filter = page.getByRole("group", { name: "Status" });
  const all = await filter.getByRole("button").allInnerTexts();
  expect(all.map((text) => text.replace(/\s*\d+$/, ""))).toEqual([
    "All",
    "Lead",
    "Qualified",
    "Customer",
  ]);
  const counts = all.map((text) => Number(text.match(/\d+$/)![0]));
  expect(counts[0]).toBe(61);
  expect(counts[1] + counts[2] + counts[3]).toBe(61);

  await filter.getByRole("button", { name: "Lead" }).click();
  await expect(page.getByText(`${counts[1]} contacts`)).toBeVisible();
  await page.getByRole("searchbox", { name: "Search contacts" }).fill("fenwick");
  await expect(row(page, "Zoe Hart")).toBeVisible();
  await filter.getByRole("button", { name: "Customer" }).click();
  await expect(row(page, "Desmond Clarke")).toBeVisible();
  await expect(row(page, "Zoe Hart")).toBeHidden();

  await filter.getByRole("button", { name: "All" }).click();
  await page.getByRole("button", { name: "Edit Zoe Hart" }).click();
  await choose(page.getByRole("dialog"), "Status", "Qualified");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(row(page, "Zoe Hart")).toContainText("Qualified");
});

test("the page of a contact shows the organization, the deals and the timeline", async ({
  page,
}) => {
  await page.goto("/contacts");
  await page.getByRole("searchbox").fill("priya");
  await page.getByRole("link", { name: "Priya Shah" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Priya Shah" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Marlow & Finch Law" }).first()).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Deals" }).getByRole("link", { name: "Document system" }),
  ).toBeVisible();
  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByText("Moved from Negotiation to Won")).toBeVisible();
  await timeline.getByRole("link", { name: "Document system" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Document system" })).toBeVisible();
});

test("delete a contact, and find the deals with no main contact", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("searchbox").fill("priya");
  await page.getByRole("button", { name: "Delete Priya Shah" }).click();
  const ask = page.getByRole("alertdialog", { name: "Delete Priya Shah?" });
  await expect(ask).toContainText(/Their \d deals? stays?, with no main contact\./);
  await ask.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText('No contacts match "priya".')).toBeVisible();
  await page.goto("/deals");
  await expect(row(page, "Document system").getByRole("link", { name: "Priya Shah" })).toBeHidden();
  await page.getByRole("link", { name: "Document system" }).click();
  await expect(page.getByText("No main contact")).toBeVisible();
});

test("the table shows 50 contacts on a page", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page.getByText("60 contacts")).toBeVisible();
  expect(await names(page)).toHaveLength(50);
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  const second = await names(page);
  expect(second).toHaveLength(10);
  expect(second.at(-1)).toBe("Zara Quinn");

  // A change on the second page does not leave it, and a search starts again on the first.
  await page.getByRole("button", { name: "Edit Zara Quinn" }).click();
  await page.getByLabel("Job title").fill("Events director");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(row(page, "Zara Quinn")).toContainText("Events director");
  await page.getByRole("searchbox").fill("amara");
  await expect(row(page, "Amara Cole")).toBeVisible();
});

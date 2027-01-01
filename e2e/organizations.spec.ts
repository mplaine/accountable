import { expect, names, row, test } from "./helpers";

test("add, find, sort, change and delete an organization", async ({ page, add }) => {
  await page.goto("/organizations");
  await expect(page.getByText("25 organizations")).toBeVisible();
  expect((await names(page))[0]).toBe("Amber Valley Farm");

  await page.getByRole("button", { name: "Add organization" }).click();
  const form = page.getByRole("dialog", { name: "Add organization" });
  await form.getByLabel("Name").fill("Zephyr Kites");
  await form.getByLabel("Website").fill("zephyr.example.com");
  await form.getByLabel("Industry").fill("Toys");
  await form.getByLabel("Notes").fill("Opens in May");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  await expect(page.getByText("26 organizations")).toBeVisible();

  // A click sorts, and a second click reverses the order.
  const heading = page.getByRole("columnheader", { name: "Name" });
  await expect(heading).toHaveAttribute("aria-sort", "ascending");
  await heading.getByRole("button").click();
  await expect(heading).toHaveAttribute("aria-sort", "descending");
  expect((await names(page))[0]).toBe("Zephyr Kites");
  const deals = page.getByRole("columnheader", { name: "Deals" });
  await deals.getByRole("button").click();
  await expect(deals).toHaveAttribute("aria-sort", "ascending");
  expect((await names(page))[0]).toBe("Zephyr Kites");

  const search = page.getByRole("searchbox", { name: "Search organizations" });
  await search.fill("TOYS");
  await expect(page.getByText("1 organization", { exact: true })).toBeVisible();
  expect(await names(page)).toEqual(["Zephyr Kites"]);

  await page.getByRole("button", { name: "Edit Zephyr Kites" }).click();
  const edit = page.getByRole("dialog", { name: "Edit organization" });
  await expect(edit.getByLabel("Website")).toHaveValue("https://zephyr.example.com");
  await edit.getByLabel("Name").fill("Zephyr Kite Works");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(row(page, "Zephyr Kite Works")).toBeVisible();

  await page.reload();
  await page.getByRole("link", { name: "Zephyr Kite Works" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Zephyr Kite Works" })).toBeVisible();
  await expect(page.getByText("Opens in May")).toBeVisible();
  await expect(page.getByRole("link", { name: "zephyr.example.com" })).toHaveAttribute(
    "href",
    "https://zephyr.example.com",
  );

  const id = Number(page.url().split("/").pop());
  const contact = await add("contacts", { name: "Zoe Hart", organization_id: id });
  await add("deals", { name: "Kite tablets", stage: "New", value: 500, organization_id: id });
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Delete Zephyr Kite Works" }).click();
  const ask = page.getByRole("alertdialog", { name: "Delete Zephyr Kite Works?" });
  await expect(ask).toContainText("Its 1 contact and 1 deal stay, with no organization.");
  await ask.getByRole("button", { name: "Cancel" }).click();
  await expect(row(page, "Zephyr Kite Works")).toBeVisible();
  await page.getByRole("button", { name: "Delete Zephyr Kite Works" }).click();
  await ask.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("25 organizations")).toBeVisible();

  await page.goto(`/contacts/${contact.id}`);
  await expect(page.getByText("No organization")).toBeVisible();
  await page.goto("/deals");
  await page.getByRole("searchbox").fill("kite");
  await expect(row(page, "Kite tablets")).toBeVisible();
});

test("the page of an organization links to its contacts and deals", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Fenwick Textiles" }).click();
  await page
    .getByRole("region", { name: "Deals" })
    .getByRole("link", { name: "Order system link" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Order system link" })).toBeVisible();
  await page.goBack();
  await page
    .getByRole("region", { name: "Contacts" })
    .getByRole("link", { name: "Desmond Clarke" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Desmond Clarke" })).toBeVisible();
});

test("a wrong value has a message beside its field, and nothing is saved", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Website").fill("no address");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByLabel("Name")).toHaveAccessibleDescription(
    "Enter a name with at most 200 characters.",
  );
  await expect(form.getByLabel("Name")).toBeFocused();
  await expect(form.getByLabel("Website")).toHaveAccessibleDescription(
    "Enter a web address such as example.com, with at most 200 characters.",
  );
  await expect(form.getByLabel("Website")).toHaveValue("no address");
  await form.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("25 organizations")).toBeVisible();
});

test("a website can start with capital letters", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Name").fill("Zephyr Kites");
  await form.getByLabel("Website").fill("HTTPS://zephyr.example.com");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(
    row(page, "Zephyr Kites").getByRole("link", { name: "zephyr.example.com" }),
  ).toHaveAttribute("href", "https://zephyr.example.com");
});

test("a failed save keeps the text of the form", async ({ page, allow }) => {
  allow(/500/);
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Name").fill("Zephyr Kites");
  await page.route(
    "**/api/organizations",
    (route) => route.fulfill({ status: 500, body: "The backend is away." }),
    { times: 1 },
  );
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByRole("alert")).toContainText("Check that it is running, then try again.");
  await expect(form.getByLabel("Name")).toHaveValue("Zephyr Kites");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  await expect(page.getByText("26 organizations")).toBeVisible();
});

test("a save of a deleted record keeps the text of the form, and says what to do next", async ({
  page,
  allow,
  request,
}) => {
  allow(/404/);
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Edit Amber Valley Farm" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Name").fill("Zephyr Kites");
  const all = await (await request.get("/api/organizations")).json();
  await request.delete(
    `/api/organizations/${all.find((one: { name: string }) => one.name === "Amber Valley Farm").id}`,
  );
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByRole("alert")).toHaveText(
    "This record no longer exists. Refresh the page to see the current records.",
  );
  await expect(form.getByLabel("Name")).toHaveValue("Zephyr Kites");
  await page.reload();
  await expect(page.getByText("24 organizations")).toBeVisible();
});

test("two quick clicks on Save add one record", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByLabel("Name").fill("Zephyr Kites");
  await page.getByRole("button", { name: "Save" }).dblclick();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText("26 organizations")).toBeVisible();
});

test("a click outside the form does not close it", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByLabel("Name").fill("Zephyr Kites");
  await page.mouse.click(5, 5);
  await expect(page.getByLabel("Name")).toHaveValue("Zephyr Kites");
});

test("the address of a deleted record says so", async ({ page, allow, request }) => {
  allow(/404/);
  const [first] = await (await request.get("/api/organizations")).json();
  await page.goto(`/organizations/${first.id}`);
  await expect(page.getByRole("heading", { level: 1, name: first.name })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: first.name })).toBeVisible();
  await request.delete(`/api/organizations/${first.id}`);
  await page.reload();
  await expect(page.getByText("This record no longer exists")).toBeVisible();
  await page.getByRole("link", { name: "All organizations" }).click();
  await expect(page).toHaveURL("/organizations");
});

test("a record of each kind can be deleted from its own page, and the page does not read it again", async ({
  page,
  read,
}) => {
  const sent: string[] = [];
  page.on(
    "request",
    (request) => void sent.push(`${request.method()} ${new URL(request.url()).pathname}`),
  );
  for (const [kind, name] of [
    ["organizations", "Bluebird Travel"],
    ["contacts", "Priya Shah"],
    ["deals", "Document system"],
  ]) {
    const { id } = (await read(`/${kind}`)).find((one: { name: string }) => one.name === name);
    await page.goto(`/${kind}/${id}`);
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page
      .getByRole("alertdialog", { name: `Delete ${name}?` })
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page).toHaveURL(`/${kind}`);
    await expect(page.getByRole("searchbox")).toBeVisible();
    await expect(row(page, name)).toBeHidden();
    const after = sent.slice(sent.indexOf(`DELETE /api/${kind}/${id}`) + 1);
    expect.soft(after.filter((one) => one.startsWith(`GET /api/${kind}/${id}`))).toEqual([]);
  }
});

test("a screen with no answer can try again", async ({ page, allow }) => {
  allow(/ERR_FAILED/);
  await page.route("**/api/organizations", (route) => route.abort(), { times: 1 });
  await page.goto("/organizations");
  await expect(page.getByText("Accountable does not answer.")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("25 organizations")).toBeVisible();
});

test("a screen that cannot read its records again says so, and keeps them", async ({
  page,
  allow,
}) => {
  await page.goto("/organizations");
  await expect(page.getByText("25 organizations")).toBeVisible();
  await page.getByRole("link", { name: "Contacts" }).click();
  allow(/Failed to load resource.*\/api\/organizations/);
  await page.route("**/api/organizations", (route) => route.abort());
  await page.getByRole("link", { name: "Organizations" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Accountable does not answer. Check that it is running, then try again.",
  );
  await expect(page.getByText("25 organizations")).toBeVisible();
  await page.unroute("**/api/organizations");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toBeHidden();
  await expect(page.getByText("25 organizations")).toBeVisible();
});

test("a search with no match can be cleared", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("searchbox").fill("priya");
  await expect(page.getByText('No organizations match "priya".')).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByText("25 organizations")).toBeVisible();
});

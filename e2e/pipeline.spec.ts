import { card, column, drag, expect, pickUp, test, type Page } from "./helpers";

const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];

/** The names of the cards in a column, from top to bottom. */
const cards = (page: Page, stage: string) =>
  column(page, stage)
    .getByRole("group")
    .evaluateAll((list) => list.map((one) => one.getAttribute("aria-label")));

/** The figures in the heading of the page and of every column. */
async function allFigures(page: Page) {
  const columns = await Promise.all(
    STAGES.map((stage) => column(page, stage).locator("header").innerText()),
  );
  return [await page.locator("dl").innerText(), ...columns];
}

test("drag a card to another column, higher in its own column, and into an empty column", async ({
  page,
  data,
  add,
}) => {
  data.empty();
  for (const name of ["Third", "Second", "First"])
    await add("deals", { name, stage: "New", value: 100 });
  await add("deals", { name: "Other", stage: "Proposal", value: 50 });
  await page.goto("/pipeline");
  await expect.poll(() => cards(page, "New")).toEqual(["First", "Second", "Third"]);

  await drag(page, "First", "Proposal", "Other");
  await expect.poll(() => cards(page, "Proposal")).toEqual(["First", "Other"]);
  await drag(page, "Third", "New", "Second");
  await expect.poll(() => cards(page, "New")).toEqual(["Third", "Second"]);
  const saved = page.waitForResponse((answer) => answer.url().endsWith("/move"));
  await drag(page, "Second", "Won");
  await expect.poll(() => cards(page, "Won")).toEqual(["Second"]);

  const figures = await allFigures(page);
  expect(figures[0]).toMatch(/\$250\b[\s\S]*\$65\b/);
  await expect(card(page, "Second")).toBeVisible();
  await saved;
  await page.reload();
  await expect.poll(() => cards(page, "New")).toEqual(["Third"]);
  expect(await cards(page, "Proposal")).toEqual(["First", "Other"]);
  expect(await cards(page, "Won")).toEqual(["Second"]);
  expect(await allFigures(page)).toEqual(figures);
});

test("move a card through all six stages with the keyboard", async ({ page, add, read }) => {
  const contact = await add("contacts", { name: "Zoe Hart" });
  const { deal } = await add("deals", {
    name: "Kite tablets",
    stage: "New",
    value: 12_350,
    contact_id: contact.id,
  });
  await page.goto("/pipeline");
  const one = card(page, "Kite tablets");
  await expect(one).toBeVisible();
  for (const [index, stage] of STAGES.slice(1).entries()) {
    await pickUp(page, one);
    await page.keyboard.press("ArrowRight");
    await expect(page.getByText(/You have moved the item/)).toBeAttached();
    const saved = page.waitForResponse((answer) =>
      answer.url().endsWith(`/api/deals/${deal.id}/move`),
    );
    await page.keyboard.press("Space");
    await expect(card(column(page, stage), "Kite tablets")).toBeVisible();
    await expect(one).toBeFocused();
    if (stage === "Won")
      await expect(page.getByText("Deal won. Zoe Hart is now a customer.")).toBeVisible();
    await saved;

    // The board shows the result of its own rules first. After a refresh, it shows the saved records.
    const before = [await one.innerText(), ...(await allFigures(page))];
    await page.reload();
    await expect(card(column(page, stage), "Kite tablets")).toBeVisible();
    expect([await one.innerText(), ...(await allFigures(page))]).toEqual(before);
    expect((await read(`/deals/${deal.id}`)).probability).toBe([20, 40, 70, 100, 0][index]);
  }
});

test("Escape puts a card back in its place", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(column(page, "New").getByRole("group").first()).toBeVisible();
  const before = await cards(page, "New");
  const figures = await allFigures(page);
  let moves = 0;
  page.on("request", (request) => void (request.method() === "POST" && moves++));
  await pickUp(page, card(column(page, "New"), before[0]!));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Movement cancelled")).toBeAttached();
  await expect.poll(() => cards(page, "New")).toEqual(before);
  expect(await allFigures(page)).toEqual(figures);
  expect(moves).toBe(0);
});

test("a save that fails puts the card and the figures back", async ({ page, allow }) => {
  allow(/Failed to load resource.*\/move/);
  await page.goto("/pipeline");
  await expect(card(page, "Clinic move")).toBeVisible();
  const before = [
    await cards(page, "Proposal"),
    await cards(page, "Negotiation"),
    await allFigures(page),
  ];
  let fail = () => {};
  const asked = new Promise<void>((done) => (fail = done));
  await page.route("**/api/deals/*/move", async (route) => {
    await asked;
    await route.abort();
  });
  await drag(page, "Clinic move", "Negotiation");
  // The figures change before the backend answers.
  await expect(card(column(page, "Negotiation"), "Clinic move")).toBeVisible();
  expect(await allFigures(page)).not.toEqual(before[2]);
  fail();
  await expect(
    page.getByText("Accountable does not answer. Check that it is running, then try again."),
  ).toBeVisible();
  await expect(card(column(page, "Proposal"), "Clinic move")).toBeVisible();
  expect([
    await cards(page, "Proposal"),
    await cards(page, "Negotiation"),
    await allFigures(page),
  ]).toEqual(before);
});

test("quick moves are saved one after the other, in their order", async ({ page, data, add }) => {
  data.empty();
  for (const name of ["Third", "Second", "First"])
    await add("deals", { name, stage: "New", value: 100 });
  await page.goto("/pipeline");
  await expect(card(page, "Third")).toBeVisible();
  const order: string[] = [];
  await page.route("**/api/deals/*/move", async (route) => {
    order.push("sent");
    await new Promise((done) => setTimeout(done, 400));
    await route.continue();
  });
  page.on("response", (answer) => void (answer.url().endsWith("/move") && order.push("saved")));
  await drag(page, "First", "Qualified");
  await expect(card(column(page, "Qualified"), "First")).toBeVisible();
  await drag(page, "Second", "Qualified", "First");
  await expect.poll(() => cards(page, "Qualified")).toEqual(["Second", "First"]);
  await expect.poll(() => order).toEqual(["sent", "saved", "sent", "saved"]);
  await page.reload();
  await expect.poll(() => cards(page, "Qualified")).toEqual(["Second", "First"]);
});

test("add a deal in the Proposal column, and find it at the top", async ({ page }) => {
  await page.goto("/pipeline");
  await page.getByRole("button", { name: "Add deal in Proposal" }).click();
  const form = page.getByRole("dialog", { name: "Add deal" });
  await expect(form.getByRole("combobox", { name: "Stage" })).toHaveText("Proposal");
  await expect(form.getByLabel("Probability")).toHaveValue("40");
  await form.getByLabel("Name").fill("Kite tablets");
  await form.getByLabel("Value").fill("900");
  await form.getByRole("button", { name: "Save" }).click();
  await expect.poll(async () => (await cards(page, "Proposal"))[0]).toBe("Kite tablets");
  await page.getByRole("link", { name: "Kite tablets" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Kite tablets" })).toBeVisible();
});

test("six columns fit in a window of 1280 by 720", async ({ page }) => {
  await page.goto("/pipeline");
  await expect(card(page, "Clinic move")).toBeVisible();
  for (const stage of STAGES) {
    const box = (await column(page, stage).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(1280);
    expect(box.y + box.height).toBeLessThanOrEqual(720);
    await expect(column(page, stage).getByRole("group").first()).toBeVisible();
  }
  expect(
    await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ]),
  ).toEqual([1280, 720]);
});

test("the cards stand close together, with the value and the date on one line", async ({
  page,
}) => {
  await page.goto("/pipeline");
  await expect(card(page, "Clinic move")).toBeVisible();
  for (const stage of STAGES) {
    const boxes = await column(page, stage)
      .getByRole("group")
      .evaluateAll((list) => list.map((one) => one.getBoundingClientRect().toJSON()));
    for (const [index, box] of boxes.slice(1).entries())
      expect(Math.abs(box.top - boxes[index].bottom), stage).toBeLessThan(1);
  }
  const middle = async (text: string) => {
    const box = (await card(page, "Order system link").getByText(text).boundingBox())!;
    return box.y + box.height / 2;
  };
  expect(Math.abs((await middle("$23,400")) - (await middle(", 20")))).toBeLessThan(3);
});

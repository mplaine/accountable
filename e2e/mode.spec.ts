import {
  addressOf,
  card,
  carry,
  choose,
  column,
  expect,
  fieldDay,
  test,
  useMode,
  type Locator,
  type Page,
} from "./helpers";

// The colors of dark mode, from the Look section of docs/spec.md.
const SEA_MIST = "rgb(205, 216, 219)";
const MIDNIGHT = "rgb(7, 59, 76)";
const GRAY = "rgb(69, 102, 114)";
const QUIET = "rgb(146, 169, 176)";
const WHITE = "rgb(255, 255, 255)";
const BLACK = "rgb(0, 0, 0)";
const DARK_PAGE = "rgb(4, 35, 46)";
const LIGHT_PAGE = "rgb(240, 244, 245)";

/** A thin outline is a shadow with no blur, so it does not change the size of its surface. */
const GRAY_OUTLINE = new RegExp(`${GRAY.replace(/[()]/g, "\\$&")} 0px 0px 0px 1px`);

/** The different colors that these parts of a chart have. */
const colors = (parts: Locator, property: "fill" | "stroke") =>
  parts.evaluateAll(
    (all, property) =>
      [...new Set(all.map((part) => getComputedStyle(part)[property]))]
        .filter((color) => color !== "none")
        .sort(),
    property,
  );

/** The toggle names the mode that a click turns on. */
const toggle = (page: Page, mode: "Dark" | "Light") =>
  page.getByRole("button", { name: `${mode} mode`, exact: true });

async function expectLight(page: Page) {
  await expect(toggle(page, "Dark")).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("background-color", LIGHT_PAGE);
}

async function expectDark(page: Page) {
  await expect(toggle(page, "Light")).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("background-color", DARK_PAGE);
}

test("the toggle changes the mode, and a reload keeps it", async ({ page }) => {
  await page.goto("/");
  await expectLight(page);

  await toggle(page, "Dark").click();
  await expectDark(page);
  await page.reload();
  await expectDark(page);

  await toggle(page, "Light").click();
  await expectLight(page);
  await page.reload();
  await expectLight(page);
});

test("dark mode stays after the seed and empty commands", async ({ page, data }) => {
  await page.goto("/organizations");
  await toggle(page, "Dark").click();

  data.seed();
  await page.reload();
  await expect(page.getByText("25 organizations")).toBeVisible();
  await expectDark(page);

  data.empty();
  await page.reload();
  await expect(page.getByText("No organizations yet.")).toBeVisible();
  await expectDark(page);
});

test("every screen has the toggle", async ({ page, read, allow }) => {
  allow(/404/);
  const screens: [string, string][] = [
    ["/", "Sales funnel"],
    ["/organizations", "25 organizations"],
    ["/contacts", "60 contacts"],
    ["/deals", "50 deals"],
    ["/pipeline", "Clinic move"],
    [await addressOf(read, "organizations", "Harbor Dental"), "Clinic move"],
    [await addressOf(read, "contacts", "Theo Marchetti"), "Timeline"],
    [await addressOf(read, "deals", "Clinic move"), "Timeline"],
    ["/deals/99999", "This record no longer exists"],
  ];
  for (const [address, ready] of screens) {
    await page.goto(address);
    await expect(page.getByText(ready).first()).toBeVisible();
    await expect(toggle(page, "Dark"), address).toBeInViewport({ ratio: 1 });
  }
});

test("a different browser starts in light mode, and an open tab changes after a refresh", async ({
  page,
  context,
  browser,
}) => {
  const tab = await context.newPage();
  await tab.goto("/");
  await expectLight(tab);

  await page.goto("/");
  await toggle(page, "Dark").click();
  await tab.reload();
  await expectDark(tab);

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto("/");
  await expectLight(otherPage);
  await other.close();
});

test("the first frame already has the dark page background", async ({ page }) => {
  await useMode(page, "dark");
  await page.addInitScript(() =>
    requestAnimationFrame(() => {
      const { backgroundColor } = getComputedStyle(document.documentElement);
      Object.assign(window, { firstFrame: backgroundColor });
    }),
  );
  await page.goto("/");
  await expect(page.getByText("24 open deals")).toBeVisible();
  expect(await page.evaluate(() => "firstFrame" in window && window.firstFrame)).toBe(DARK_PAGE);
});

test("the charts follow dark mode", async ({ page }) => {
  await useMode(page, "dark");
  await page.goto("/");
  const won = page.getByRole("img", { name: /^New/ }).locator("g").last();
  await expect(won.locator("path")).toHaveCSS("fill", SEA_MIST);
  await expect(won.getByText("Won", { exact: true })).toHaveCSS("fill", MIDNIGHT);
  await expect(won.locator("line")).toHaveCSS("stroke", GRAY);
  await expect(won.getByText(/^\$/)).toHaveCSS("fill", SEA_MIST);

  const revenue = page.getByRole("img", { name: /^Revenue won/ });
  expect(await colors(revenue.locator("path"), "stroke")).toEqual([SEA_MIST]);
  expect(await colors(revenue.locator("path"), "fill")).toEqual([SEA_MIST]);
  // A past month is a full point. The current month is an open point.
  expect(await colors(revenue.locator("circle"), "fill")).toEqual([BLACK, SEA_MIST]);
  expect(await colors(revenue.locator("circle"), "stroke")).toEqual([BLACK, SEA_MIST]);
  expect(await colors(revenue.locator("text"), "fill")).toEqual([QUIET, SEA_MIST]);

  const deals = page.getByRole("img", { name: /^Deals won/ });
  expect(await colors(deals.locator("path"), "fill")).toEqual([SEA_MIST]);
  expect(await colors(deals.locator("text"), "fill")).toEqual([QUIET, SEA_MIST]);
});

test("the pipeline follows dark mode", async ({ page }) => {
  await useMode(page, "dark");
  await page.goto("/pipeline");
  const won = column(page, "Won");
  await expect(won).toHaveCSS("background-color", MIDNIGHT);
  await expect(won.locator("header")).toHaveCSS("background-color", SEA_MIST);
  await expect(won.getByRole("heading")).toHaveCSS("color", MIDNIGHT);
  const lost = column(page, "Lost");
  await expect(lost.locator("header")).toHaveCSS("background-color", GRAY);
  await expect(lost.getByRole("heading")).toHaveCSS("color", WHITE);
  const surface = card(page, "Clinic move").locator("div").first();
  await expect(surface).toHaveCSS("background-color", BLACK);
  await expect(surface.getByRole("link")).toHaveCSS("color", SEA_MIST);
});

test("a dragged card has an outline in dark mode", async ({ page }) => {
  await useMode(page, "dark");
  await page.goto("/pipeline");
  const surface = card(page, "Clinic move").locator("div").first();
  await expect(surface).toHaveCSS("box-shadow", "none");
  await carry(page, "Clinic move", "Negotiation", "Server replacement");
  await expect(surface).toHaveCSS("box-shadow", GRAY_OUTLINE);
});

test("a dialog, an open list and a message follow dark mode", async ({ page, add }) => {
  const contact = await add("contacts", { name: "Zoe Hart" });
  await add("deals", {
    name: "Kite tablets",
    stage: "New",
    value: 900,
    contact_id: contact.id,
    expected_close_date: fieldDay(90),
  });
  await useMode(page, "dark");
  await page.goto("/deals");
  await page.getByRole("button", { name: "Edit Kite tablets" }).click();
  const dialog = page.getByRole("dialog");
  await page.getByRole("combobox", { name: "Stage" }).click();
  const list = page.getByRole("listbox");
  await expect(list.getByRole("option", { name: "New" })).toHaveCSS("background-color", MIDNIGHT);
  for (const surface of [page.locator("[role=dialog]").first(), list]) {
    await expect(surface).toHaveCSS("background-color", BLACK);
    await expect(surface).toHaveCSS("color", SEA_MIST);
    await expect(surface).toHaveCSS("box-shadow", GRAY_OUTLINE);
  }
  await page.keyboard.press("Escape");
  await choose(dialog, "Stage", "Won");
  await dialog.getByRole("button", { name: "Save" }).click();
  const message = page.getByRole("listitem").filter({ hasText: "Deal won." });
  await expect(message).toHaveCSS("background-color", BLACK);
  await expect(message).toHaveCSS("color", SEA_MIST);
  await expect(message).toHaveCSS("box-shadow", GRAY_OUTLINE);
});

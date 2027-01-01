import { choose, day, expect, fieldDay, test, type Page } from "./helpers";

const money = (value: number) => `$${value.toLocaleString("en-US")}`;
const short = (value: number) => `$${(value / 1000).toFixed(1).replace(".0", "")}K`;
const panel = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const texts = (page: Page, name: string) => panel(page, name).locator("svg text");

/** One figure at the top of a screen. */
const figure = (page: Page, label: string) =>
  page
    .locator("dl > div")
    .filter({ has: page.getByText(label, { exact: true }) })
    .locator("dd")
    .first();

test("the open pipeline and the expected revenue are the same as on the pipeline screen", async ({
  page,
}) => {
  await page.goto("/");
  await expect(figure(page, "Open pipeline")).toHaveText(/^\$\d/);
  const values = [
    await figure(page, "Open pipeline").innerText(),
    await figure(page, "Expected revenue").innerText(),
  ];
  await page.getByRole("link", { name: "Pipeline", exact: true }).click();
  // The dashboard has the same figures, so the test waits for the pipeline.
  await expect(page.getByRole("heading", { level: 1, name: "Pipeline" })).toBeVisible();
  await expect(figure(page, "Open pipeline")).toHaveText(values[0]);
  await expect(figure(page, "Expected revenue")).toHaveText(values[1]);
});

test("a deal that is won counts at once in the figures and in every chart", async ({
  page,
  read,
}) => {
  const before = await read("/dashboard");
  const month = before.won_months[11];
  await page.goto("/");
  await expect(figure(page, "Revenue won this month")).toHaveText(money(month.value));
  await expect(figure(page, "Deals won this month")).toHaveText(String(month.count));

  await page.goto("/deals");
  await page.getByRole("button", { name: "Edit Three-site network" }).click();
  const form = page.getByRole("dialog", { name: "Edit deal" });
  await choose(form, "Stage", "Won");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  await page.getByRole("link", { name: "Dashboard" }).click();

  await expect(figure(page, "Revenue won this month")).toHaveText(money(month.value + 52_000));
  await expect(figure(page, "Deals won this month")).toHaveText(String(month.count + 1));
  await expect(figure(page, "Open pipeline")).toHaveText(money(before.open_value - 52_000));
  await expect(
    texts(page, "Revenue won each month").filter({ hasText: short(month.value + 52_000) }),
  ).toHaveCount(1);
  await expect(panel(page, "Deals won each month").getByRole("img")).toHaveAccessibleName(
    new RegExp(` ${month.count + 1}$`),
  );
  await expect(panel(page, "Sales funnel")).toContainText(money(before.funnel[4].value + 52_000));
});

test("find an overdue follow-up under Overdue, open its deal, and mark it done", async ({
  page,
  data,
  add,
}) => {
  data.empty();
  const contact = await add("contacts", { name: "Zoe Hart" });
  const { deal } = await add("deals", { name: "Kite tablets", stage: "New", value: 900 });
  await add("activities", {
    type: "Call",
    description: "Call about the price",
    deal_id: deal.id,
    follow_up_date: fieldDay(-2),
  });
  await add("activities", {
    type: "Email",
    description: "Send the quote",
    contact_id: contact.id,
    follow_up_date: fieldDay(),
  });
  await add("activities", {
    type: "Email",
    description: "Ask for a date",
    contact_id: contact.id,
    follow_up_date: fieldDay(5),
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "One follow-up is overdue, and one is due today.",
    }),
  ).toBeVisible();
  const list = panel(page, "Follow-ups");
  await expect(list.getByRole("heading", { level: 3 })).toHaveText([
    "Overdue",
    "Today",
    "Upcoming",
  ]);
  await expect(list.getByRole("list", { name: "Overdue" })).toContainText(day(-2));
  await expect(list.getByRole("list", { name: "Today" })).toContainText("Send the quote");
  await expect(list.getByRole("list", { name: "Upcoming" })).toContainText("Ask for a date");

  await list.getByRole("link", { name: "Kite tablets" }).click();
  await expect(page).toHaveURL(`/deals/${deal.id}`);
  await page.goBack();
  const done = list.getByRole("checkbox", { name: "Done: Call about the price" });
  await done.focus();
  await page.keyboard.press("Space");
  await expect(done).toBeHidden();
  // The keyboard goes on with the next follow-up.
  await expect(list.getByRole("checkbox", { name: "Done: Send the quote" })).toBeFocused();
  await expect(
    page.getByRole("heading", { level: 1, name: "One follow-up is due today." }),
  ).toBeVisible();
  await page.reload();
  await expect(list.getByRole("heading", { level: 3 })).toHaveText(["Today", "Upcoming"]);
});

test("every chart shows its values as text", async ({ page, read }) => {
  const { won_months, funnel } = await read("/dashboard");
  await page.goto("/");
  const steps = panel(page, "Sales funnel").locator("svg");
  for (const [index, { stage, value, share }] of funnel.entries()) {
    await expect(steps).toContainText(stage);
    await expect(steps).toContainText(money(value));
    await expect(steps).toContainText(
      index ? `${share}% of ${funnel[index - 1].stage}` : "All deals",
    );
  }
  const names = won_months.map(({ month }: { month: string }) =>
    new Date(`${month}-15T12:00`).toLocaleDateString("en-US", { month: "short" }),
  );
  const line = await texts(page, "Revenue won each month").allTextContents();
  expect(line.filter((text) => text.startsWith("$"))).toEqual(
    won_months.map(({ value }: { value: number }) => short(value)),
  );
  expect(line.filter((text) => !text.startsWith("$"))).toEqual(names);
  const bars = await texts(page, "Deals won each month").allTextContents();
  expect(bars.filter((text) => /^\d+$/.test(text))).toEqual(
    won_months.map(({ count }: { count: number }) => String(count)),
  );
  expect(bars.filter((text) => !/^\d+$/.test(text))).toEqual(names);
});

test("a month with no wins shows zero, and an empty funnel shows no share", async ({
  page,
  data,
  add,
}) => {
  data.empty();
  await add("deals", { name: "Free trial", stage: "New", value: 0 });
  await page.goto("/");
  await expect(figure(page, "Revenue won this month")).toHaveText("$0");
  await expect(texts(page, "Deals won each month").filter({ hasText: /^0$/ })).toHaveCount(12);
  await expect(texts(page, "Revenue won each month").filter({ hasText: /^\$0$/ })).toHaveCount(12);
  await expect(panel(page, "Sales funnel")).not.toContainText("%");
  await expect(panel(page, "Follow-ups")).toContainText("No open follow-ups.");
  await expect(panel(page, "Recent activity")).toContainText("Nothing logged yet.");
  await expect(page.getByText("1 open deal", { exact: true })).toBeVisible();
});

test("a follow-up that cannot be marked done stays in the list and keeps the focus", async ({
  page,
  allow,
}) => {
  allow(/ERR_FAILED/);
  await page.route("**/api/activities/*", (route) => route.abort());
  await page.goto("/");
  const first = panel(page, "Follow-ups").getByRole("checkbox").first();
  await first.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("Accountable does not answer.")).toBeVisible();
  await expect(first).toBeFocused();
  await expect(first).not.toBeChecked();
});

import AxeBuilder from "@axe-core/playwright";
import {
  addressOf,
  card,
  choose,
  column,
  expect,
  fieldDay,
  pickUp,
  row,
  test,
  useMode,
  type Page,
} from "./helpers";

/** Check the contrast of all text, and the names and roles of all controls. */
async function check(page: Page, name: string, part = "body") {
  const { violations, passes } = await new AxeBuilder({ page })
    .include(part)
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  const found = violations.map(
    ({ id, nodes }) =>
      `${id}: ${nodes.map((node) => `${node.target} ${node.any[0]?.message ?? ""}`).join(" | ")}`,
  );
  expect.soft(found, name).toEqual([]);
  expect
    .soft(
      passes.map(({ id }) => id),
      name,
    )
    .toContain("color-contrast");
}

/** True if the focused control has a visible outline, or if no control has the focus. A card of the board has its outline on its child. */
const hasOutline = (page: Page) =>
  page.evaluate(() => {
    const control = document.activeElement!;
    return (
      control === document.body ||
      [control, ...control.children].some((part) => {
        const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(part);
        return boxShadow !== "none" || (outlineStyle !== "none" && parseFloat(outlineWidth) >= 2);
      })
    );
  });

test("add, change and delete a record with the keyboard only", async ({ page }) => {
  await page.goto("/organizations");
  await expect(page.getByText("25 organizations")).toBeVisible();
  const press = (key: string) => page.keyboard.press(key);
  /** Press Tab until the focus is on a control. Each control on the way has a visible outline. */
  async function reach(name: string | RegExp, role: "button" | "link" | "searchbox" = "button") {
    const control = page.getByRole(role, { name }).first();
    for (let turn = 0; turn < 200; turn++) {
      if (await control.evaluate((one) => one === document.activeElement)) return;
      await press("Tab");
      expect(
        await hasOutline(page),
        await page.evaluate(() => document.activeElement!.outerHTML.slice(0, 200)),
      ).toBe(true);
    }
    throw new Error(`Tab never reaches ${name}`);
  }
  const inDialog = () =>
    page.evaluate(() =>
      Boolean(document.activeElement!.closest("[role=dialog], [role=alertdialog]")),
    );

  await reach("Add organization");
  await press("Enter");
  await expect(page.getByLabel("Name")).toBeFocused();
  // Tab goes around in the dialog, and never leaves it.
  for (let turn = 0; turn < 12; turn++) {
    await press("Tab");
    expect(await inDialog()).toBe(true);
  }
  await press("Escape");
  await expect(page.getByRole("button", { name: "Add organization" })).toBeFocused();
  await press("Enter");
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.keyboard.type("Aardvark Kites");
  await press("Enter");
  await expect(page.getByText("26 organizations")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add organization" })).toBeFocused();

  await reach("Edit Aardvark Kites");
  await press("Space");
  await expect(page.getByLabel("Name")).toBeFocused();
  await press("End");
  await page.keyboard.type(" and Sails");
  await press("Enter");
  await expect(page.getByRole("link", { name: "Aardvark Kites and Sails" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit Aardvark Kites and Sails" })).toBeFocused();

  await reach("Delete Aardvark Kites and Sails");
  await press("Enter");
  await expect(
    page.getByRole("alertdialog", { name: "Delete Aardvark Kites and Sails?" }),
  ).toBeVisible();
  for (let turn = 0; turn < 5; turn++) {
    await press("Tab");
    expect(await inDialog()).toBe(true);
  }
  await press("Escape");
  await expect(page.getByRole("button", { name: "Delete Aardvark Kites and Sails" })).toBeFocused();
  await press("Enter");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await reach("Delete");
  await press("Enter");
  await expect(page.getByText("25 organizations")).toBeVisible();
  // The button leaves with its row, so the focus goes to the screen.
  await expect(page.getByRole("main")).toBeFocused();
});

test("choose a stage and a contact with the keyboard only", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Kite tablets");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: /^Main contact/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByPlaceholder("Search", { exact: true })).toBeFocused();
  expect.soft(await hasOutline(page), "the search of the picker").toBe(true);
  // The names are in alphabetical order, after the choice of no contact.
  await expect(page.getByRole("option").nth(1)).toContainText("Adrian Stone");
  await expect(page.getByRole("option").nth(2)).toContainText("Aisha Karim");
  await page.keyboard.type("priya");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Main contact: Priya Shah" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "New" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Qualified" })).toBeFocused();
  expect.soft(await hasOutline(page), "a stage in the list").toBe(true);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("combobox", { name: "Stage" })).toHaveText("Qualified");
  await expect(page.getByRole("combobox", { name: "Stage" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.type("900");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("searchbox").fill("kite");
  await expect(row(page, "Kite tablets")).toContainText("Priya Shah");
});

test("every control on the pipeline has a visible outline", async ({ page }) => {
  await page.goto("/pipeline");
  const last = column(page, "Lost").getByRole("group").first();
  await expect(last).toBeVisible();
  while (!(await last.evaluate((one) => one === document.activeElement))) {
    await page.keyboard.press("Tab");
    expect(
      await hasOutline(page),
      await page.evaluate(() => document.activeElement!.outerHTML.slice(0, 200)),
    ).toBe(true);
  }
});

test("the focus stays near when its control leaves the screen", async ({ page, allow }) => {
  const main = page.getByRole("main");
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Bluebird Travel" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Bluebird Travel" })).toBeVisible();
  await expect(main).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(main.getByRole("link", { name: "Organizations" })).toBeFocused();

  await page.goto("/contacts");
  await page.getByRole("searchbox").fill("nobody at all");
  await page.getByRole("button", { name: "Clear search" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("searchbox")).toBeFocused();

  allow(/ERR_FAILED/);
  await page.route("**/api/deals", (route) => route.abort(), { times: 1 });
  await page.goto("/deals");
  await page.getByRole("button", { name: "Try again" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("50 deals")).toBeVisible();
  await expect(main).toBeFocused();
});

/** Without this check, a contrast test passes when the screen stays in the other mode. */
const expectMode = (page: Page, mode: string) =>
  expect(page.locator("html")).toHaveAttribute("data-mode", mode);

for (const mode of ["light", "dark"] as const) {
  test(`the contrast is enough on every screen, in ${mode} mode`, async ({ page, read, allow }) => {
    await useMode(page, mode);
    allow(/404/);
    const screens: [string, string][] = [
      ["/", "open deals"],
      ["/organizations", "25 organizations"],
      ["/contacts", "60 contacts"],
      ["/deals", "50 deals"],
      ["/pipeline", "Clinic move"],
      [await addressOf(read, "organizations", "Harbor Dental"), "Clinic move"],
      [await addressOf(read, "contacts", "Theo Marchetti"), "Overdue"],
      [await addressOf(read, "deals", "Clinic move"), "Overdue"],
      ["/deals/99999", "This record no longer exists"],
    ];
    for (const [address, ready] of screens) {
      await page.goto(address);
      await expect(page.getByText(ready).first()).toBeVisible();
      expect
        .soft(
          (await page.locator(".panel, h1").first().boundingBox())!.y,
          `the space above ${address}`,
        )
        .toBeGreaterThan(10);
      await check(page, address);
    }
    await expectMode(page, mode);
  });

  test(`the contrast is enough on every empty screen, and on a screen with no answer, in ${mode} mode`, async ({
    page,
    data,
    allow,
  }) => {
    await useMode(page, mode);
    data.empty();
    for (const address of ["/", "/organizations", "/contacts", "/deals", "/pipeline"]) {
      await page.goto(address);
      await expect(page.getByText(/^No .* yet\.$/)).toBeVisible();
      await check(page, `empty ${address}`);
    }
    allow(/ERR_FAILED/);
    await page.route("**/api/deals", (route) => route.abort());
    await page.goto("/deals");
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await check(page, "no answer");
    await expectMode(page, mode);
  });

  test(`the contrast is enough in every dialog and message, in ${mode} mode`, async ({
    page,
    read,
    add,
  }) => {
    await useMode(page, mode);
    const contact = await add("contacts", { name: "Zoe Hart" });
    await add("deals", {
      name: "Kite tablets",
      stage: "Negotiation",
      value: 900,
      contact_id: contact.id,
      expected_close_date: fieldDay(90),
    });
    const dialog = "[role=dialog], [role=alertdialog]";
    for (const [address, button] of [
      ["/organizations", "Add organization"],
      ["/contacts", "Add contact"],
      ["/deals", "Add deal"],
      [await addressOf(read, "deals", "Clinic move"), "Log activity"],
    ]) {
      await page.goto(address);
      await page.getByRole("button", { name: button }).click();
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.locator("[aria-invalid=true]").first()).toBeVisible();
      await check(page, button, dialog);
    }
    await page.goto("/deals");
    await page.getByRole("button", { name: "Edit Kite tablets" }).click();
    await page.getByRole("button", { name: /^Main contact/ }).click();
    await expect(page.getByRole("option").first()).toBeVisible();
    await check(page, "the list of contacts", "[cmdk-root]");
    await page.keyboard.press("Escape");
    await page.getByRole("combobox", { name: "Stage" }).click();
    await check(page, "the list of stages", "[role=listbox]");
    await page.keyboard.press("Escape");
    await choose(page, "Stage", "Won");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(/^Deal won\./)).toBeVisible();
    await expect(page.locator("[data-sonner-toast]")).toHaveCSS("opacity", "1");
    await check(page, "the message about a new customer", "[data-sonner-toast]");
    await page.getByRole("button", { name: "Delete Clinic move" }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await check(page, "Delete", "[role=alertdialog]");
    await page.getByRole("button", { name: "Delete", exact: true }).hover();
    await check(page, "Delete under the mouse", "[role=alertdialog]");
    await expectMode(page, mode);
  });
}

/** The pairs of texts that touch each other, and the texts that leave the window at the side. */
const faults = (page: Page) =>
  page.evaluate(() => {
    type Box = {
      node: Node;
      text: string;
      left: number;
      right: number;
      top: number;
      bottom: number;
    };
    const boxes: Box[] = [];
    const walker = document.createTreeWalker(
      document.querySelector("[role=dialog], [role=alertdialog]") ?? document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent!.trim();
      const parent = walker.currentNode.parentElement!;
      if (
        !text ||
        !parent.checkVisibility() ||
        parent.closest("script, style, .sr-only, [aria-live]")
      )
        continue;
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      for (const rect of range.getClientRects()) {
        // A text inside a smaller box shows only the part in that box.
        const box: Box = {
          node: walker.currentNode,
          text: text.slice(0, 30),
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
        };
        for (let element: Element | null = parent; element; element = element.parentElement) {
          if (
            getComputedStyle(element).overflow === "visible" ||
            element === document.documentElement ||
            element === document.body
          )
            continue;
          const edge = element.getBoundingClientRect();
          box.left = Math.max(box.left, edge.left);
          box.right = Math.min(box.right, edge.right);
          box.top = Math.max(box.top, edge.top);
          box.bottom = Math.min(box.bottom, edge.bottom);
        }
        if (box.right - box.left > 1 && box.bottom - box.top > 1) boxes.push(box);
      }
    }
    const found = boxes
      .filter((box) => box.right > innerWidth + 1 || box.left < -1)
      .map((box) => `outside: ${box.text}`);
    for (const [index, a] of boxes.entries())
      for (const b of boxes.slice(index + 1)) {
        // The sign for a shortened text lies on that same text.
        if (a.node === b.node) continue;
        const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (wide > 2 && high > 5) found.push(`${a.text} / ${b.text}`);
      }
    if (document.documentElement.scrollWidth > innerWidth)
      found.push(`sideways scroll: ${document.documentElement.scrollWidth}`);
    return found;
  });

test("long names and large values fit on every screen", async ({ page, data, add }) => {
  data.empty();
  // One name has no space in it, so it can break only inside the word.
  const word = "W".repeat(200);
  const words = "Wonderfully long name ".repeat(10).slice(0, 199) + "!";
  const industry = "Manufacturing and ".repeat(11).slice(0, 199) + "!";
  const organization = await add("organizations", {
    name: word,
    website: `${"w".repeat(60)}.example.com`,
    industry,
    notes: word,
  });
  const contact = await add("contacts", {
    name: words,
    email: `${"w".repeat(60)}@example.com`,
    phone: "1".repeat(200),
    job_title: word,
    organization_id: organization.id,
  });
  const long = { value: 999_999_999, organization_id: organization.id, contact_id: contact.id };
  const { deal } = await add("deals", {
    ...long,
    name: word,
    stage: "Negotiation",
    expected_close_date: fieldDay(-2),
  });
  for (const stage of ["New", "Qualified", "Proposal", "Won", "Lost"])
    await add("deals", { ...long, name: words, stage });
  await add("activities", {
    type: "Call",
    description: word,
    deal_id: deal.id,
    follow_up_date: fieldDay(-2),
  });
  await add("activities", {
    type: "Note",
    description: words.repeat(5),
    contact_id: contact.id,
    follow_up_date: fieldDay(),
  });

  for (const address of [
    "/",
    "/organizations",
    "/contacts",
    "/deals",
    "/pipeline",
    `/organizations/${organization.id}`,
    `/contacts/${contact.id}`,
    `/deals/${deal.id}`,
  ]) {
    await page.goto(address);
    await expect(page.getByText(/^W/).first()).toBeVisible();
    expect.soft(await faults(page), address).toEqual([]);
  }
  await expect(page.getByText("$999,999,999")).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect.soft(await faults(page), "Edit deal").toEqual([]);
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  expect.soft(await faults(page), "Delete deal").toEqual([]);
});

test("with less motion, no card slides and a move still works", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/pipeline");
  const one = card(page, "Order system link");
  await pickUp(page, one);
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByText("You have moved the item from position 1 to position 2"),
  ).toBeAttached();
  const seconds = await page.evaluate(() =>
    [...document.querySelectorAll("[data-rfd-draggable-id]")].map((item) =>
      Math.max(...getComputedStyle(item).transitionDuration.split(",").map(parseFloat)),
    ),
  );
  expect(Math.max(...seconds)).toBeLessThanOrEqual(0.001);
  await page.keyboard.press("Space");
  const cards = column(page, "Proposal").getByRole("group");
  await expect(cards.nth(1)).toHaveAccessibleName("Order system link");
  await expect(cards.first()).toHaveAccessibleName("Fleet tablets");
});

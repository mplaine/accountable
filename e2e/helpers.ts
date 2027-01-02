import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { databaseFile, TZ, WEB_PORT } from "./places";

export { expect, type Locator, type Page };

/** Run a real command of Accountable on the database of this test. */
function run(script: string[], worker: number, answer = "") {
  execFileSync("uv", ["run", "python", ...script], {
    cwd: join(import.meta.dirname, ".."),
    env: { ...process.env, TZ, ACCOUNTABLE_DB: databaseFile(worker) },
    input: answer,
    stdio: ["pipe", "ignore", "inherit"],
  });
}

type Data = { seed: () => void; empty: () => void; fill: (...options: string[]) => void };

type Fixtures = {
  data: Data;
  allowed: RegExp[];
  /** A test that makes a request fail on purpose names each error that it allows. */
  allow: (error: RegExp) => void;
  /** Add a record through the API, and return the answer. */
  add: (kind: string, fields: object) => Promise<any>;
  /** Read from the API. */
  read: (path: string) => Promise<any>;
};

/** Every test starts from fresh sample data. It fails on a console error, and on a request to another computer. */
export const test = base.extend<Fixtures>({
  baseURL: async ({}, use, info) => use(`http://localhost:${WEB_PORT + info.parallelIndex}`),
  data: [
    async ({}, use, info) => {
      const worker = info.parallelIndex;
      const data: Data = {
        seed: () => run(["-m", "backend.commands", "seed"], worker, "yes\n"),
        empty: () => run(["-m", "backend.commands", "empty"], worker, "yes\n"),
        fill: (...options) => run(["-m", "e2e.fill", ...options], worker),
      };
      data.seed();
      await use(data);
    },
    { auto: true },
  ],
  allowed: async ({}, use) => use([]),
  allow: async ({ allowed }, use) => use((error) => void allowed.push(error)),
  add: async ({ request }, use) =>
    use(async (kind, fields) => {
      const answer = await request.post(`/api/${kind}`, { data: fields });
      expect(answer.status(), await answer.text()).toBe(201);
      return answer.json();
    }),
  read: async ({ request }, use) => use(async (path) => (await request.get(`/api${path}`)).json()),
  page: async ({ page, allowed }, use) => {
    const problems: string[] = [];
    page.on(
      "console",
      (message) =>
        message.type() === "error" && problems.push(`${message.text()} ${message.location().url}`),
    );
    page.on("pageerror", (error) => problems.push(String(error)));
    page.on("request", (request) => {
      const { protocol, hostname } = new URL(request.url());
      if (/^(http|ws)/.test(protocol) && hostname !== "localhost")
        problems.push(`A request to another computer: ${request.url()}`);
    });
    await use(page);
    for (const error of allowed) {
      const index = problems.findIndex((problem) => error.test(problem));
      if (index >= 0) problems.splice(index, 1);
    }
    expect(problems).toEqual([]);
  },
});

/** Store a mode each time the page opens. A reload stores it again, so a test of the memory uses the toggle. */
export const useMode = (page: Page, mode: "light" | "dark") =>
  page.addInitScript((mode) => localStorage.setItem("accountable-mode", mode), mode);

/** The address of a record with this name. */
export async function addressOf(read: (path: string) => Promise<any>, kind: string, name: string) {
  return `/${kind}/${(await read(`/${kind}`)).find((one: { name: string }) => one.name === name).id}`;
}

/** The row of a table that holds a name. */
export const row = (page: Page, name: string) =>
  page.getByRole("row").filter({ has: page.getByRole("link", { name, exact: true }) });

/** The first cell of every row, from top to bottom. */
export const names = (page: Page) => page.locator("tbody tr td:first-child").allInnerTexts();

/** Choose an option of a list, such as the stage of a deal. */
export async function choose(scope: Page | Locator, label: string, option: string) {
  const page = "page" in scope ? scope.page() : scope;
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

/** Search for a record in a picker, and choose it. */
export async function pick(scope: Page | Locator, label: string, name: string) {
  const page = "page" in scope ? scope.page() : scope;
  await scope.getByRole("button", { name: label }).click();
  await page.getByPlaceholder("Search", { exact: true }).fill(name);
  await page.getByRole("option", { name }).first().click();
}

/** A date as the screens show it, some days from today. */
export function day(days = 0) {
  const date = new Date(Date.now() + days * 86_400_000);
  return date.toLocaleDateString("en-US", {
    timeZone: TZ,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** The same date for a date field. */
export function fieldDay(days = 0) {
  return new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-CA", { timeZone: TZ });
}

/** A column and a card of the board. */
export const column = (page: Page, stage: string) =>
  page.getByRole("region", { name: stage, exact: true });
export const card = (page: Page | Locator, name: string) =>
  page.getByRole("group", { name, exact: true });

/** Pick a card up with the mouse and hold it over a place. `above` is the card below the new place. */
export async function carry(page: Page, name: string, stage: string, above?: string) {
  const from = (await card(page, name).boundingBox())!;
  const to = (await (
    above ? card(column(page, stage), above) : column(page, stage)
  ).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2, { steps: 3 });
  await page.mouse.move(to.x + to.width / 2, above ? to.y + 12 : to.y + 200, { steps: 15 });
}

/** Drag a card with the mouse, and drop it. */
export async function drag(page: Page, name: string, stage: string, above?: string) {
  await carry(page, name, stage, above);
  await page.mouse.up();
}

/** Pick a card up with the keyboard. */
export async function pickUp(page: Page, one: Locator) {
  await one.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("You have lifted an item")).toBeAttached();
}

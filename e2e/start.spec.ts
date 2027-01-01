import { connect } from "node:net";
import { networkInterfaces } from "node:os";
import { expect, test } from "./helpers";
import { API_PORT, WEB_PORT } from "./places";

const sections = ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"];

test("the app opens on the dashboard and links to all five sections, with sample data", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Sections" });
  await expect(nav.getByRole("link")).toHaveText(sections);
  await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByText("follow-ups are overdue")).toBeVisible();
  await expect(page.getByText("24 open deals")).toBeVisible();
  const samples = ["Amber Valley Farm", "Adrian Stone", "Website rebuild", "Three-site network"];
  for (const [index, section] of sections.slice(1).entries()) {
    await nav.getByRole("link", { name: section }).click();
    await expect(page).toHaveURL(`/${section.toLowerCase()}`);
    await expect(page.getByRole("heading", { level: 1, name: section })).toBeVisible();
    await expect(nav.getByRole("link", { name: section })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: samples[index] }).first()).toBeVisible();
  }
});

test("every empty screen says what to add first", async ({ page, data }) => {
  await page.goto("/");
  await expect(page.getByText("24 open deals")).toBeVisible();
  // The command runs while Accountable runs, and a refresh shows the result.
  data.empty();
  await page.reload();
  const screens = [
    [
      "/",
      "No records yet.",
      "Add an organization first, then a contact and a deal.",
      "Add organization",
    ],
    [
      "/organizations",
      "No organizations yet.",
      "Add the first company you do business with.",
      "Add organization",
    ],
    ["/contacts", "No contacts yet.", "Add the first person you deal with.", "Add contact"],
    ["/deals", "No deals yet.", "Add your first potential sale.", "Add deal"],
    ["/pipeline", "No deals yet.", "Add a deal in any column.", "Add deal"],
  ];
  for (const [address, first, second, button] of screens) {
    await page.goto(address);
    await expect(page.getByText(first)).toBeVisible();
    await expect(page.getByText(second)).toBeVisible();
    await page.getByRole("main").getByRole("button", { name: button, exact: true }).last().click();
    await expect(page.getByRole("dialog", { name: button })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  }
});

test("another device cannot open either port", async () => {
  const addresses = Object.values(networkInterfaces())
    .flatMap((list) => list ?? [])
    .filter((entry) => !entry.internal && entry.family === "IPv4")
    .map((entry) => entry.address);
  test.skip(addresses.length === 0, "This computer has no network address.");
  const opens = (host: string, port: number) =>
    new Promise<boolean>((done) => {
      const socket = connect({ host, port, timeout: 1000 });
      const end = (open: boolean) => () => (socket.destroy(), done(open));
      socket.on("connect", end(true)).on("error", end(false)).on("timeout", end(false));
    });
  for (const port of [WEB_PORT, API_PORT]) expect(await opens("127.0.0.1", port)).toBe(true);
  for (const address of addresses)
    for (const port of [WEB_PORT, API_PORT])
      expect(await opens(address, port), `${address}:${port}`).toBe(false);
});

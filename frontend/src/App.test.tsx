import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { openApp } from "@/test/app";
import { contact, dashboard, organization } from "@/test/records";

const answers = {
  "GET /dashboard": dashboard(),
  "GET /organizations": [organization()],
  "GET /contacts": [contact({ id: 4, organization_id: 1, organization_name: "Northside Bakery" })],
  "GET /deals": [],
  "GET /organizations/1": organization(),
};

const section = (name: string) =>
  within(screen.getByRole("navigation", { name: "Sections" })).getByRole("link", { name });

it("opens the dashboard first, and every section from the sidebar", async () => {
  const { user } = openApp("/", answers);
  expect(section("Dashboard")).toHaveAttribute("aria-current", "page");
  expect(
    await screen.findByRole("heading", { name: "No follow-ups are overdue or due today." }),
  ).toBeVisible();

  for (const name of ["Organizations", "Contacts", "Deals", "Pipeline"]) {
    await user.click(section(name));
    expect(await screen.findByRole("heading", { level: 1, name })).toBeVisible();
    expect(section(name)).toHaveAttribute("aria-current", "page");
  }

  await user.click(section("Dashboard"));
  expect(section("Dashboard")).toHaveAttribute("aria-current", "page");
});

it("opens the dashboard for an address that belongs to no screen", async () => {
  openApp("/invoices", answers);

  expect(
    await screen.findByRole("heading", { name: "No follow-ups are overdue or due today." }),
  ).toBeVisible();
  expect(section("Dashboard")).toHaveAttribute("aria-current", "page");
});

it.each(["/deals/abc", "/deals/0", "/deals/1.5"])(
  "says that no record exists at the address %s",
  async (address) => {
    openApp(address, answers);

    expect(await screen.findByText("This record no longer exists")).toBeVisible();
    expect(screen.getByRole("link", { name: "All deals" })).toBeVisible();
  },
);

it("moves the focus to the new screen when the link that opened it is gone", async () => {
  const { user } = openApp("/contacts", answers);

  await user.click(await screen.findByRole("link", { name: "Northside Bakery" }));

  expect(await screen.findByRole("heading", { level: 1, name: "Northside Bakery" })).toBeVisible();
  expect(screen.getByRole("main")).toHaveFocus();
});

it("leaves the focus on a section of the sidebar", async () => {
  const { user } = openApp("/contacts", answers);

  await user.click(section("Organizations"));

  expect(await screen.findByRole("heading", { level: 1, name: "Organizations" })).toBeVisible();
  expect(section("Organizations")).toHaveFocus();
});

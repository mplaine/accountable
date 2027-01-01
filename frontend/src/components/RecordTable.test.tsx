import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { openApp } from "@/test/app";
import { organization } from "@/test/records";

const organizations = [
  organization({ id: 1, name: "Harbor Dental", industry: "Health", website: null }),
  organization({ id: 2, name: "northside Bakery", industry: null, contact_count: 10 }),
  organization({ id: 3, name: "Aspen Law", industry: "Legal", website: null, contact_count: 9 }),
];

const openTable = (rows = organizations) =>
  openApp("/organizations", { "GET /organizations": rows });

const heading = (name: string) => screen.getByRole("columnheader", { name });
const sortBy = (name: string) => within(heading(name)).getByRole("button");

/** The names of the records in the table, from top to bottom. */
const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("link")[0].textContent);

/** Organizations with the names "Company 001", "Company 002" and so on. */
const many = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    organization({ id: index + 1, name: `Company ${String(index + 1).padStart(3, "0")}` }),
  );

it("starts in the order of the names, and ignores upper and lower case", async () => {
  openTable();

  expect(await screen.findByRole("table")).toBeVisible();
  expect(names()).toEqual(["Aspen Law", "Harbor Dental", "northside Bakery"]);
  expect(heading("Name")).toHaveAttribute("aria-sort", "ascending");
});

it("sorts by a heading, and a second click reverses the order", async () => {
  const { user } = openTable();
  await screen.findByRole("table");

  await user.click(sortBy("Contacts"));
  expect(names()).toEqual(["Harbor Dental", "Aspen Law", "northside Bakery"]);
  expect(heading("Contacts")).toHaveAttribute("aria-sort", "ascending");
  expect(heading("Name")).not.toHaveAttribute("aria-sort");

  await user.click(sortBy("Contacts"));
  expect(names()).toEqual(["northside Bakery", "Aspen Law", "Harbor Dental"]);
  expect(heading("Contacts")).toHaveAttribute("aria-sort", "descending");
});

it("keeps an empty value last in both directions", async () => {
  const { user } = openTable();
  await screen.findByRole("table");

  await user.click(sortBy("Industry"));
  expect(names()).toEqual(["Harbor Dental", "Aspen Law", "northside Bakery"]);

  await user.click(sortBy("Industry"));
  expect(names()).toEqual(["Aspen Law", "Harbor Dental", "northside Bakery"]);
});

it("searches every text column as the salesperson types, in upper or lower case", async () => {
  const { user } = openTable();
  const search = await screen.findByRole("searchbox", { name: "Search organizations" });

  await user.type(search, "HARBOR");
  expect(names()).toEqual(["Harbor Dental"]);
  expect(screen.getByRole("status")).toHaveTextContent("1 organization");

  await user.clear(search);
  await user.type(search, "legal");
  expect(names()).toEqual(["Aspen Law"]);

  await user.clear(search);
  await user.type(search, "northside.example");
  expect(names()).toEqual(["northside Bakery"]);
});

it("says that nothing matches, and Clear search shows all the rows again", async () => {
  const { user } = openTable();
  const search = await screen.findByRole("searchbox");

  await user.type(search, "priya");
  expect(screen.getByText('No organizations match "priya".')).toBeVisible();

  await user.click(screen.getByRole("button", { name: "Clear search" }));
  expect(names()).toHaveLength(3);
  expect(search).toHaveValue("");
  expect(search).toHaveFocus();
});

it("shows 50 rows on a page, with the total number of rows", async () => {
  const { user } = openTable(many(101));
  const next = await screen.findByRole("button", { name: "Next page" });
  const previous = screen.getByRole("button", { name: "Previous page" });

  expect(names()).toHaveLength(50);
  expect(screen.getByRole("status")).toHaveTextContent("101 organizations");
  expect(screen.getByText(/^Page/)).toHaveTextContent("Page 1 of 3");
  expect(previous).toHaveAttribute("aria-disabled", "true");

  await user.click(next);
  await user.click(next);
  expect(names()).toEqual(["Company 101"]);
  expect(next).toHaveAttribute("aria-disabled", "true");

  await user.click(next);
  expect(screen.getByText(/^Page/)).toHaveTextContent("Page 3 of 3");

  await user.click(previous);
  expect(names()[0]).toBe("Company 051");
});

it("starts on the first page after a new order or a new search", async () => {
  const { user } = openTable(many(101));
  const next = await screen.findByRole("button", { name: "Next page" });

  await user.click(next);
  await user.click(sortBy("Name"));
  expect(names()[0]).toBe("Company 101");
  expect(screen.getByText(/^Page/)).toHaveTextContent("Page 1 of 3");

  await user.click(next);
  await user.type(screen.getByRole("searchbox"), "c");
  expect(screen.getByText(/^Page/)).toHaveTextContent("Page 1 of 3");
});

it("goes to the page before when the last row of a page is deleted", async () => {
  const saved = many(51);
  const { user } = openApp("/organizations", {
    "GET /organizations": () => [...saved],
    "GET /organizations/51": saved[50],
    "DELETE /organizations/51": () => {
      saved.pop();
      return undefined;
    },
  });

  await user.click(await screen.findByRole("button", { name: "Next page" }));
  await user.click(screen.getByRole("button", { name: "Delete Company 051" }));
  const question = within(await screen.findByRole("alertdialog"));
  await user.click(question.getByRole("button", { name: "Delete" }));

  expect(await screen.findByRole("link", { name: "Company 050" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("50 organizations");
});

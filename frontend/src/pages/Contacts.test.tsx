import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { expectSent, openApp } from "@/test/app";
import { contact, organization } from "@/test/records";

const contacts = [
  contact({ id: 1, name: "Priya Shah", status: "Customer", job_title: "Owner" }),
  contact({ id: 2, name: "Wren Cole", status: "Lead", job_title: "Owner" }),
  contact({ id: 3, name: "Zoe Hart", status: "Qualified", job_title: null }),
  contact({ id: 4, name: "Abe Lund", status: "Lead", job_title: "Buyer" }),
];

/** The names of the contacts in the table, from top to bottom. */
const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("link")[0].textContent);

it("filters by status, and shows the count of each status", async () => {
  const { user } = openApp("/contacts", { "GET /contacts": contacts });
  const filter = within(await screen.findByRole("group", { name: "Status" }));

  expect(filter.getAllByRole("button").map((button) => button.textContent)).toEqual([
    "All 4",
    "Lead 2",
    "Qualified 1",
    "Customer 1",
  ]);
  expect(filter.getByRole("button", { name: "All 4" })).toHaveAttribute("aria-pressed", "true");

  await user.click(filter.getByRole("button", { name: "Lead 2" }));
  expect(names()).toEqual(["Abe Lund", "Wren Cole"]);
  expect(filter.getByRole("button", { name: "Lead 2" })).toHaveAttribute("aria-pressed", "true");

  await user.click(filter.getByRole("button", { name: "All 4" }));
  expect(names()).toHaveLength(4);
});

it("uses the status filter and the search together", async () => {
  const { user } = openApp("/contacts", { "GET /contacts": contacts });

  await user.type(await screen.findByRole("searchbox", { name: "Search contacts" }), "owner");
  expect(names()).toEqual(["Priya Shah", "Wren Cole"]);

  await user.click(screen.getByRole("button", { name: "Lead 2" }));
  expect(names()).toEqual(["Wren Cole"]);

  await user.click(screen.getByRole("button", { name: "Qualified 1" }));
  expect(screen.getByText('No contacts match "owner".')).toBeVisible();
});

it("says that no contact has the chosen status, with no search to clear", async () => {
  const { user } = openApp("/contacts", { "GET /contacts": [contact({ status: "Lead" })] });

  await user.click(await screen.findByRole("button", { name: "Customer 0" }));

  expect(screen.getByText("No contacts match.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
});

it("sorts the statuses in their own order, not by alphabet", async () => {
  const { user } = openApp("/contacts", { "GET /contacts": contacts.slice(0, 3) });
  const heading = within(await screen.findByRole("columnheader", { name: "Status" }));

  await user.click(heading.getByRole("button"));
  expect(names()).toEqual(["Wren Cole", "Zoe Hart", "Priya Shah"]);

  await user.click(heading.getByRole("button"));
  expect(names()).toEqual(["Priya Shah", "Zoe Hart", "Wren Cole"]);
});

it("links each contact to their page and to their organization", async () => {
  openApp("/contacts", {
    "GET /contacts": [contact({ id: 4, organization_id: 7, organization_name: "Harbor Dental" })],
  });

  expect(await screen.findByRole("link", { name: "Priya Shah" })).toHaveAttribute(
    "href",
    "/contacts/4",
  );
  expect(screen.getByRole("link", { name: "Harbor Dental" })).toHaveAttribute(
    "href",
    "/organizations/7",
  );
});

it("adds a contact, who starts as a lead at the chosen organization", async () => {
  const { user, sent } = openApp("/contacts", {
    "GET /contacts": [],
    "GET /organizations": [organization({ id: 7, name: "Harbor Dental" })],
    "POST /contacts": contact(),
  });
  expect(await screen.findByText("No contacts yet.")).toBeVisible();
  expect(screen.getByText("Add the first person you deal with.")).toBeVisible();

  await user.click(screen.getByRole("button", { name: "Add contact" }));
  const form = within(screen.getByRole("dialog", { name: "Add contact" }));
  await user.type(form.getByLabelText("Name"), "Wren Cole");
  await user.type(form.getByLabelText("Job title"), "Buyer");
  await user.type(form.getByLabelText("Email"), "wren@example.com");
  await user.type(form.getByLabelText("Phone"), "555-0101");
  await user.click(form.getByRole("button", { name: "Organization: No organization" }));
  await user.click(await screen.findByRole("option", { name: "Harbor Dental" }));
  await user.click(form.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expectSent(sent("POST", "/contacts"), {
    name: "Wren Cole",
    job_title: "Buyer",
    email: "wren@example.com",
    phone: "555-0101",
    organization_id: 7,
    status: "Lead",
  });
});

it("changes the status of a contact in the form", async () => {
  let saved = contact({ status: "Lead" });
  const { user, sent } = openApp("/contacts", {
    "GET /contacts": () => [saved],
    "GET /organizations": [],
    "PATCH /contacts/1": (fields) => (saved = { ...saved, ...(fields as object) }),
  });

  await user.click(await screen.findByRole("button", { name: "Edit Priya Shah" }));
  const form = within(screen.getByRole("dialog", { name: "Edit contact" }));
  await user.click(form.getByRole("combobox", { name: "Status" }));
  await user.click(await screen.findByRole("option", { name: "Customer" }));
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(await screen.findByRole("cell", { name: "Customer" })).toBeVisible();
  expectSent(sent("PATCH", "/contacts/1"), { name: "Priya Shah", status: "Customer" });
});

it("shows a message beside an email address that is not valid, and sends nothing", async () => {
  const { user, sent } = openApp("/contacts", {
    "GET /contacts": [contact()],
    "GET /organizations": [],
  });

  await user.click(await screen.findByRole("button", { name: "Edit Priya Shah" }));
  const form = within(screen.getByRole("dialog", { name: "Edit contact" }));
  const email = form.getByLabelText("Email");
  await user.clear(email);
  await user.type(email, "priya at example");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(email).toHaveAccessibleDescription("Enter an email address such as name@example.com.");
  await waitFor(() => expect(email).toHaveFocus());
  expect(sent("PATCH", "/contacts/1")).toEqual([]);
});

it("says what a delete takes away, and what stays", async () => {
  const { user } = openApp("/contacts", {
    "GET /contacts": [contact()],
    "GET /contacts/1": {
      ...contact(),
      deal_count: 2,
      activity_count: 6,
      open_follow_up_count: 2,
    },
  });

  await user.click(await screen.findByRole("button", { name: "Delete Priya Shah" }));

  const question = await screen.findByRole("alertdialog", { name: "Delete Priya Shah?" });
  expect(question).toHaveAccessibleDescription(
    "This also deletes 6 activities, 2 of them with an open follow-up. Their 2 deals stay, with no main contact.",
  );
});

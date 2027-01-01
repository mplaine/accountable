import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { expectSent, Failure, openApp } from "@/test/app";
import { contact, deal } from "@/test/records";

const counts = { deal_count: 0, activity_count: 0, open_follow_up_count: 0 };

const panel = async (name: string) => within(await screen.findByRole("region", { name }));

it("shows the details of the contact, and the deals where they are the main contact", async () => {
  openApp("/contacts/1", {
    "GET /contacts/1": {
      ...contact({ organization_id: 7, organization_name: "Harbor Dental", status: "Qualified" }),
      ...counts,
    },
    "GET /contacts/1/timeline": [],
    "GET /deals": [
      deal({ id: 3, contact_id: 1 }),
      deal({ id: 4, name: "Document system", contact_id: 2 }),
    ],
  });

  expect(await screen.findByRole("heading", { name: "Priya Shah" })).toBeVisible();
  expect(screen.getByText("Qualified")).toBeVisible();
  const details = await panel("Details");
  expect(details.getByRole("link", { name: "Harbor Dental" })).toHaveAttribute(
    "href",
    "/organizations/7",
  );
  for (const value of ["Office manager", "priya@example.com", "(303) 555-0100"])
    expect(details.getByText(value)).toBeVisible();

  const deals = await panel("Deals");
  expect(await deals.findByRole("link", { name: "Website rebuild" })).toHaveAttribute(
    "href",
    "/deals/3",
  );
  expect(deals.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.getByRole("region", { name: "Timeline" })).toBeVisible();
});

it("says which details are not set", async () => {
  openApp("/contacts/1", {
    "GET /contacts/1": { ...contact({ job_title: null, email: null, phone: null }), ...counts },
    "GET /contacts/1/timeline": [],
    "GET /deals": [deal()],
  });

  const details = await panel("Details");
  expect(details.getByText("No organization")).toBeVisible();
  expect(details.getAllByText("Not set")).toHaveLength(3);
  expect(await screen.findByText("Not the main contact of any deal.")).toBeVisible();
});

it("edits the contact on their page", async () => {
  let saved = { ...contact(), ...counts };
  const { user, sent } = openApp("/contacts/1", {
    "GET /contacts/1": () => saved,
    "GET /contacts/1/timeline": [],
    "GET /deals": [],
    "GET /organizations": [],
    "PATCH /contacts/1": (fields) => (saved = { ...saved, ...(fields as object) }),
  });

  await user.click(await screen.findByRole("button", { name: "Edit" }));
  const form = within(screen.getByRole("dialog", { name: "Edit contact" }));
  await user.clear(form.getByLabelText("Job title"));
  await user.type(form.getByLabelText("Job title"), "Director");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(await screen.findByText("Director")).toBeVisible();
  expectSent(sent("PATCH", "/contacts/1"), { name: "Priya Shah", job_title: "Director" });
});

it("goes back to the table after the delete", async () => {
  const { user, sent } = openApp("/contacts/1", {
    "GET /contacts/1": { ...contact(), ...counts, activity_count: 1 },
    "GET /contacts/1/timeline": [],
    "GET /contacts": [contact({ id: 2, name: "Wren Cole" })],
    "GET /deals": [],
    "DELETE /contacts/1": () => undefined,
  });

  await user.click(await screen.findByRole("button", { name: "Delete" }));
  const question = await screen.findByRole("alertdialog", { name: "Delete Priya Shah?" });
  expect(question).toHaveAccessibleDescription("This also deletes 1 activity.");
  await user.click(within(question).getByRole("button", { name: "Delete" }));

  expect(await screen.findByRole("link", { name: "Wren Cole" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Contacts" })).toBeVisible();
  expect(sent("DELETE", "/contacts/1")).toHaveLength(1);
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
});

it("says that the contact no longer exists, and links to the table", async () => {
  const gone = new Failure(404, { message: "This record no longer exists." });
  openApp("/contacts/9", {
    "GET /contacts/9": gone,
    "GET /contacts/9/timeline": gone,
    "GET /deals": [],
  });

  expect(await screen.findByText("This record no longer exists")).toBeVisible();
  expect(screen.getByRole("link", { name: "All contacts" })).toHaveAttribute("href", "/contacts");
});

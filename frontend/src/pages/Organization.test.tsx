import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { expectSent, Failure, openApp } from "@/test/app";
import { contact, deal, organization } from "@/test/records";

const panel = async (name: string) => within(await screen.findByRole("region", { name }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-14T12:00") });
  return () => vi.useRealTimers();
});

it("shows the details of the organization, and only its own contacts and deals", async () => {
  openApp("/organizations/1", {
    "GET /organizations/1": organization({ notes: "Closed on Mondays" }),
    "GET /contacts": [
      contact({ id: 4, organization_id: 1, status: "Customer" }),
      contact({ id: 5, name: "Wren Cole", organization_id: 2 }),
    ],
    "GET /deals": [
      deal({ id: 7, organization_id: 1, stage: "Proposal" }),
      deal({ id: 8, name: "Document system", organization_id: 2 }),
    ],
  });

  expect(await screen.findByRole("heading", { name: "Northside Bakery" })).toBeVisible();
  const details = await panel("Details");
  expect(details.getByRole("link", { name: "northside.example.com" })).toBeVisible();
  expect(details.getByText("Food and drink")).toBeVisible();
  expect(details.getByText("Closed on Mondays")).toBeVisible();

  const contacts = await panel("Contacts");
  expect(await contacts.findByRole("link", { name: "Priya Shah" })).toHaveAttribute(
    "href",
    "/contacts/4",
  );
  expect(contacts.getByText("Customer")).toBeVisible();
  expect(contacts.getAllByRole("listitem")).toHaveLength(1);

  const deals = await panel("Deals");
  expect(await deals.findByRole("link", { name: "Website rebuild" })).toHaveAttribute(
    "href",
    "/deals/7",
  );
  expect(deals.getByText("Proposal")).toBeVisible();
  expect(deals.getByText("$12,500")).toBeVisible();
  expect(deals.getAllByRole("listitem")).toHaveLength(1);
});

it("marks a late deal in the list of deals", async () => {
  openApp("/organizations/1", {
    "GET /organizations/1": organization(),
    "GET /contacts": [],
    "GET /deals": [
      deal({ id: 1, name: "Clinic move", organization_id: 1, expected_close_date: "2027-01-13" }),
      deal({ id: 2, name: "Fleet tablets", organization_id: 1, expected_close_date: "2027-01-14" }),
    ],
  });

  const deals = await panel("Deals");
  const [late, onTime] = await deals.findAllByRole("listitem");
  expect(within(late).getByText("Late")).toBeVisible();
  expect(onTime).toHaveTextContent("Fleet tablets");
  expect(within(onTime).queryByText("Late")).not.toBeInTheDocument();
});

it("says which details, contacts and deals are missing", async () => {
  openApp("/organizations/1", {
    "GET /organizations/1": organization({ website: null, industry: null }),
    "GET /contacts": [contact()],
    "GET /deals": [deal()],
  });

  expect((await panel("Details")).getAllByText("Not set")).toHaveLength(3);
  expect(await screen.findByText("No contacts at this organization.")).toBeVisible();
  expect(await screen.findByText("No deals with this organization.")).toBeVisible();
});

it("edits the organization on its page", async () => {
  let saved = organization();
  const { user, sent } = openApp("/organizations/1", {
    "GET /organizations/1": () => saved,
    "GET /contacts": [],
    "GET /deals": [],
    "PATCH /organizations/1": (fields) => (saved = { ...saved, ...(fields as object) }),
  });

  await user.click(await screen.findByRole("button", { name: "Edit" }));
  const form = within(screen.getByRole("dialog", { name: "Edit organization" }));
  await user.type(form.getByLabelText("Name"), " and Cafe");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(await screen.findByRole("heading", { name: "Northside Bakery and Cafe" })).toBeVisible();
  expectSent(sent("PATCH", "/organizations/1"), { name: "Northside Bakery and Cafe" });
});

it("goes back to the table after the delete", async () => {
  const { user, sent } = openApp("/organizations/1", {
    "GET /organizations/1": organization(),
    "GET /organizations": [organization({ id: 2, name: "Harbor Dental" })],
    "GET /contacts": [],
    "GET /deals": [],
    "DELETE /organizations/1": () => undefined,
  });

  await user.click(await screen.findByRole("button", { name: "Delete" }));
  const question = await screen.findByRole("alertdialog", { name: "Delete Northside Bakery?" });
  await user.click(within(question).getByRole("button", { name: "Delete" }));

  expect(await screen.findByRole("heading", { name: "Organizations" })).toBeVisible();
  expect(await screen.findByRole("link", { name: "Harbor Dental" })).toBeVisible();
  expect(sent("DELETE", "/organizations/1")).toHaveLength(1);
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
});

it("says that the organization no longer exists, and links to the table", async () => {
  openApp("/organizations/9", {
    "GET /organizations/9": new Failure(404, { message: "This record no longer exists." }),
    "GET /contacts": [],
    "GET /deals": [],
  });

  expect(await screen.findByText("This record no longer exists")).toBeVisible();
  expect(screen.getByRole("link", { name: "All organizations" })).toHaveAttribute(
    "href",
    "/organizations",
  );
});

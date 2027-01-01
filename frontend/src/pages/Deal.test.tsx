import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { Deal } from "@/api";
import { expectSent, Failure, openApp } from "@/test/app";
import { deal } from "@/test/records";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-14T12:00") });
  return () => vi.useRealTimers();
});

const counts = { activity_count: 0, open_follow_up_count: 0 };

const openDeal = (saved: Deal) =>
  openApp("/deals/1", {
    "GET /deals/1": { ...saved, ...counts },
    "GET /deals/1/timeline": [],
  });

/** The value beside a label in the details. */
async function detail(label: string) {
  const details = within(await screen.findByRole("region", { name: "Details" }));
  return details.getByText(label).nextElementSibling;
}

it("shows the details of an open deal, with its expected revenue", async () => {
  openDeal(
    deal({
      stage: "Proposal",
      value: 12501,
      probability: 50,
      expected_close_date: "2027-02-15",
      organization_id: 7,
      organization_name: "Harbor Dental",
      contact_id: 4,
      contact_name: "Priya Shah",
    }),
  );

  expect(await screen.findByRole("heading", { name: "Website rebuild" })).toBeVisible();
  expect(screen.getByText("Proposal")).toBeVisible();
  expect(await detail("Value")).toHaveTextContent("$12,501");
  expect(await detail("Probability of close")).toHaveTextContent("50%");
  expect(await detail("Expected revenue")).toHaveTextContent("$6,251");
  expect(await detail("Expected close")).toHaveTextContent("Feb 15, 2027");
  expect(screen.getByRole("link", { name: "Harbor Dental" })).toHaveAttribute(
    "href",
    "/organizations/7",
  );
  expect(screen.getByRole("link", { name: "Priya Shah" })).toHaveAttribute("href", "/contacts/4");
  expect(screen.queryByText("Late")).not.toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Timeline" })).toBeVisible();
});

it("says that an open deal is late when its expected close date has passed", async () => {
  openDeal(deal({ expected_close_date: "2027-01-13" }));

  expect(await screen.findByText("Late")).toBeVisible();
  expect(await detail("Expected close")).toHaveTextContent("Jan 13, 2027");
});

it("shows the closed date of a closed deal, which is never late", async () => {
  openDeal(
    deal({
      stage: "Won",
      probability: 100,
      expected_close_date: "2026-11-01",
      closed_date: "2026-12-10",
    }),
  );

  expect(await detail("Closed")).toHaveTextContent("Dec 10, 2026");
  expect(screen.queryByText("Expected close")).not.toBeInTheDocument();
  expect(screen.queryByText("Late")).not.toBeInTheDocument();
});

it("says which details are not set", async () => {
  openDeal(deal());

  expect(await detail("Expected close")).toHaveTextContent("Not set");
  expect(await detail("Organization")).toHaveTextContent("No organization");
  expect(await detail("Main contact")).toHaveTextContent("No main contact");
});

it("edits the deal on its page", async () => {
  let saved = { ...deal(), ...counts };
  const { user, sent } = openApp("/deals/1", {
    "GET /deals/1": () => saved,
    "GET /deals/1/timeline": [],
    "GET /organizations": [],
    "GET /contacts": [],
    "PATCH /deals/1": (fields) => {
      saved = { ...saved, name: (fields as Deal).name };
      return { deal: saved, new_customer: null };
    },
  });

  await user.click(await screen.findByRole("button", { name: "Edit" }));
  const form = within(screen.getByRole("dialog", { name: "Edit deal" }));
  expect(form.getByLabelText("Value ($)")).toHaveValue("12,500");
  await user.type(form.getByLabelText("Name"), " and shop");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(await screen.findByRole("heading", { name: "Website rebuild and shop" })).toBeVisible();
  expectSent(sent("PATCH", "/deals/1"), { name: "Website rebuild and shop", value: "12500" });
});

it("goes back to the table after the delete", async () => {
  const { user, sent } = openApp("/deals/1", {
    "GET /deals/1": { ...deal(), ...counts },
    "GET /deals/1/timeline": [],
    "GET /deals": [deal({ id: 2, name: "Document system" })],
    "DELETE /deals/1": () => undefined,
  });

  await user.click(await screen.findByRole("button", { name: "Delete" }));
  const question = await screen.findByRole("alertdialog", { name: "Delete Website rebuild?" });
  expect(question).toHaveAccessibleDescription("This also deletes its stage history.");
  const reads = sent("GET", "/deals/1").length;
  await user.click(within(question).getByRole("button", { name: "Delete" }));

  expect(await screen.findByRole("link", { name: "Document system" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Deals" })).toBeVisible();
  expect(sent("DELETE", "/deals/1")).toHaveLength(1);
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  // Another read of the deleted deal causes an error in the browser console.
  expect(sent("GET", "/deals/1")).toHaveLength(reads);
});

it("says that the deal no longer exists, and links to the table", async () => {
  const gone = new Failure(404, { message: "This record no longer exists." });
  openApp("/deals/9", { "GET /deals/9": gone, "GET /deals/9/timeline": gone });

  expect(await screen.findByText("This record no longer exists")).toBeVisible();
  expect(screen.getByRole("link", { name: "All deals" })).toHaveAttribute("href", "/deals");
});

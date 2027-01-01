import { screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Deal, SavedDeal, Stage } from "@/api";
import { expectSent, Failure, openApp } from "@/test/app";
import { contact, deal, organization } from "@/test/records";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-14T12:00") });
  return () => vi.useRealTimers();
});

/** The names of the deals in the table, from top to bottom. */
const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("link")[0].textContent);

const row = (name: string) => within(screen.getByRole("row", { name: new RegExp(name) }));

const sortBy = (name: string) =>
  within(screen.getByRole("columnheader", { name })).getByRole("button");

async function chooseStage(user: UserEvent, stage: Stage) {
  await user.click(screen.getByRole("combobox", { name: "Stage" }));
  await user.click(await screen.findByRole("option", { name: stage }));
}

/** Open the edit form of a deal, in front of a backend that gives this answer to the save. */
async function openEditForm(saved: Deal, answer: SavedDeal | Failure | undefined = undefined) {
  const { user, sent } = openApp("/deals", {
    "GET /deals": [saved],
    "GET /organizations": [organization()],
    "GET /contacts": [contact()],
    "PATCH /deals/1": answer ?? { deal: saved, new_customer: null },
  });
  await user.click(await screen.findByRole("button", { name: `Edit ${saved.name}` }));
  const form = within(screen.getByRole("dialog", { name: "Edit deal" }));
  const save = () => user.click(form.getByRole("button", { name: "Save" }));
  return { user, form, save, saves: () => sent("PATCH", "/deals/1") };
}

describe("the table of deals", () => {
  it("starts with the latest close date, and a deal with no date comes last", async () => {
    openApp("/deals", {
      "GET /deals": [
        deal({ id: 1, name: "No date" }),
        deal({ id: 2, name: "Expected in March", expected_close_date: "2027-03-01" }),
        deal({
          id: 3,
          name: "Won in December",
          stage: "Won",
          expected_close_date: "2027-06-01",
          closed_date: "2026-12-10",
        }),
        deal({ id: 4, name: "Expected in May", expected_close_date: "2027-05-01" }),
      ],
    });

    await screen.findByRole("table");
    expect(names()).toEqual(["Expected in May", "Expected in March", "Won in December", "No date"]);
    expect(row("Won in December").getByText("Dec 10, 2026")).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Close date" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("shows the value, the probability, the organization and the main contact", async () => {
    openApp("/deals", {
      "GET /deals": [
        deal({
          organization_id: 7,
          organization_name: "Harbor Dental",
          contact_id: 4,
          contact_name: "Priya Shah",
        }),
      ],
    });

    await screen.findByRole("table");
    expect(screen.getByRole("cell", { name: "$12,500" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "5%" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Website rebuild" })).toHaveAttribute(
      "href",
      "/deals/1",
    );
    expect(screen.getByRole("link", { name: "Harbor Dental" })).toHaveAttribute(
      "href",
      "/organizations/7",
    );
    expect(screen.getByRole("link", { name: "Priya Shah" })).toHaveAttribute("href", "/contacts/4");
  });

  it("sorts the stages in the order of the pipeline, and the values and probabilities as numbers", async () => {
    const stages: Stage[] = ["Lost", "Won", "Negotiation", "Proposal", "Qualified", "New"];
    const { user } = openApp("/deals", {
      "GET /deals": stages.map((stage, index) =>
        deal({
          id: index + 1,
          name: `${stage} deal`,
          stage,
          value: 10 ** index,
          probability: 100 - 19 * index,
        }),
      ),
    });
    await screen.findByRole("table");

    await user.click(sortBy("Stage"));
    expect(names()).toEqual(stages.toReversed().map((stage) => `${stage} deal`));

    await user.click(sortBy("Value"));
    expect(names()).toEqual(stages.map((stage) => `${stage} deal`));

    await user.click(sortBy("Probability"));
    expect(names()).toEqual(stages.toReversed().map((stage) => `${stage} deal`));
  });

  it("searches the name, the organization, the main contact and the stage", async () => {
    const { user } = openApp("/deals", {
      "GET /deals": [
        deal({
          id: 1,
          name: "Clinic move",
          organization_id: 7,
          organization_name: "Harbor Dental",
        }),
        deal({ id: 2, name: "Fleet tablets", contact_id: 4, contact_name: "Priya Shah" }),
        deal({ id: 3, name: "Laptop rollout", stage: "Negotiation" }),
      ],
    });
    const search = await screen.findByRole("searchbox", { name: "Search deals" });

    for (const [words, found] of [
      ["rollout", "Laptop rollout"],
      ["harbor", "Clinic move"],
      ["priya", "Fleet tablets"],
      ["negotiation", "Laptop rollout"],
    ]) {
      await user.clear(search);
      await user.type(search, words);
      expect(names()).toEqual([found]);
    }

    await user.clear(search);
    await user.type(search, "12500");
    expect(screen.getByText('No deals match "12500".')).toBeVisible();
  });

  it("marks only an open deal whose expected close date has passed as late", async () => {
    const yesterday = "2027-01-13";
    openApp("/deals", {
      "GET /deals": [
        deal({ id: 1, name: "Clinic move", expected_close_date: yesterday }),
        deal({ id: 2, name: "Fleet tablets", expected_close_date: "2027-01-14" }),
        deal({
          id: 3,
          name: "Laptop rollout",
          stage: "Lost",
          expected_close_date: yesterday,
          closed_date: yesterday,
        }),
        deal({ id: 4, name: "Document system" }),
      ],
    });

    await screen.findByRole("table");
    expect(row("Clinic move").getByText("Late")).toBeVisible();
    expect(screen.getAllByText("Late")).toHaveLength(1);
  });

  it("says what a delete takes away", async () => {
    const { user } = openApp("/deals", {
      "GET /deals": [deal()],
      "GET /deals/1": { ...deal(), activity_count: 4, open_follow_up_count: 1 },
    });

    await user.click(await screen.findByRole("button", { name: "Delete Website rebuild" }));

    const question = await screen.findByRole("alertdialog", { name: "Delete Website rebuild?" });
    expect(question).toHaveAccessibleDescription(
      "This also deletes 4 activities, 1 of them with an open follow-up, and its stage history.",
    );
  });
});

describe("the form of a deal", () => {
  it("adds a deal, and accepts a value with a dollar sign and a comma", async () => {
    const { user, sent } = openApp("/deals", {
      "GET /deals": [],
      "GET /organizations": [organization({ id: 7, name: "Harbor Dental" })],
      "GET /contacts": [contact({ id: 4 })],
      "POST /deals": { deal: deal(), new_customer: null },
    });
    expect(await screen.findByText("No deals yet.")).toBeVisible();
    expect(screen.getByText("Add your first potential sale.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Add deal" }));
    const form = within(screen.getByRole("dialog", { name: "Add deal" }));
    expect(form.getByLabelText("Probability (%)")).toHaveValue("5");
    await user.type(form.getByLabelText("Name"), "Kite tablets");
    await user.click(form.getByRole("button", { name: "Organization: No organization" }));
    await user.click(await screen.findByRole("option", { name: "Harbor Dental" }));
    await user.click(form.getByRole("button", { name: "Main contact: No main contact" }));
    await user.click(await screen.findByRole("option", { name: "Priya Shah" }));
    await user.type(form.getByLabelText("Value ($)"), "$12,500");
    await user.clear(form.getByLabelText("Probability (%)"));
    await user.type(form.getByLabelText("Probability (%)"), "50%");
    await user.type(form.getByLabelText("Expected close"), "2027-02-15");
    await user.click(form.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expectSent(sent("POST", "/deals"), {
      name: "Kite tablets",
      organization_id: 7,
      contact_id: 4,
      stage: "New",
      value: "12500",
      probability: "50",
      expected_close_date: "2027-02-15",
    });
  });

  it("fills in the usual probability and today's date when the stage changes", async () => {
    const { user, form, save, saves } = await openEditForm(
      deal({ expected_close_date: "2027-02-15" }),
    );

    await chooseStage(user, "Proposal");
    expect(form.getByLabelText("Probability (%)")).toHaveValue("40");
    expect(form.getByLabelText("Expected close")).toHaveValue("2027-02-15");

    await chooseStage(user, "Lost");
    expect(form.getByLabelText("Probability (%)")).toHaveValue("0");
    expect(form.getByLabelText("Probability (%)")).toBeDisabled();
    expect(form.getByLabelText("Closed")).toHaveValue("2027-01-14");
    expect(form.queryByLabelText("Expected close")).not.toBeInTheDocument();

    await save();
    expectSent(saves(), { stage: "Lost", probability: "0", closed_date: "2027-01-14" });
  });

  it("restores the saved probability and date when the saved stage comes back", async () => {
    const { user, form } = await openEditForm(
      deal({ stage: "Won", probability: 100, closed_date: "2026-12-10" }),
    );

    await chooseStage(user, "Negotiation");
    expect(form.getByLabelText("Probability (%)")).toHaveValue("70");
    expect(form.getByLabelText("Probability (%)")).toBeEnabled();
    expect(form.getByLabelText("Expected close")).toHaveValue("");

    await chooseStage(user, "Won");
    expect(form.getByLabelText("Probability (%)")).toHaveValue("100");
    expect(form.getByLabelText("Closed")).toHaveValue("2026-12-10");
  });

  it("keeps a probability that the salesperson set by hand until the stage changes", async () => {
    const { user, form } = await openEditForm(deal({ stage: "Qualified", probability: 35 }));
    expect(form.getByLabelText("Probability (%)")).toHaveValue("35");

    await chooseStage(user, "Proposal");
    expect(form.getByLabelText("Probability (%)")).toHaveValue("40");

    await chooseStage(user, "Qualified");
    expect(form.getByLabelText("Probability (%)")).toHaveValue("35");
  });

  it.each(["", "12.50", "-5", "1,00", "1,000,000,000"])(
    'shows a message beside the value "%s", and sends nothing',
    async (wrong) => {
      const { user, form, save, saves } = await openEditForm(deal());
      const value = form.getByLabelText("Value ($)");

      await user.clear(value);
      if (wrong) await user.type(value, wrong);
      await save();

      expect(value).toHaveAccessibleDescription("Enter whole dollars from 0 to 999,999,999.");
      await waitFor(() => expect(value).toHaveFocus());
      expect(saves()).toEqual([]);
    },
  );

  it("accepts a value of $0", async () => {
    const { user, form, save, saves } = await openEditForm(deal());

    await user.clear(form.getByLabelText("Value ($)"));
    await user.type(form.getByLabelText("Value ($)"), "$0");
    await save();

    expectSent(saves(), { value: "0" });
  });

  it("shows a message beside a probability above 100, and sends nothing", async () => {
    const { user, form, save, saves } = await openEditForm(deal());
    const probability = form.getByLabelText("Probability (%)");

    await user.clear(probability);
    await user.type(probability, "101");
    await save();

    expect(probability).toHaveAccessibleDescription("Enter a whole number from 0 to 100.");
    expect(saves()).toEqual([]);
  });

  it("refuses a closed date in the future", async () => {
    const { user, form, save, saves } = await openEditForm(
      deal({ stage: "Won", probability: 100, closed_date: "2026-12-10" }),
    );
    const closed = form.getByLabelText("Closed");

    await user.clear(closed);
    await user.type(closed, "2027-01-15");
    await save();

    expect(closed).toHaveAccessibleDescription("Enter a full date that is not in the future.");
    expect(saves()).toEqual([]);
  });

  it("refuses an expected close date after the year 2100", async () => {
    const { user, form, save, saves } = await openEditForm(deal());

    await user.type(form.getByLabelText("Expected close"), "2101-01-01");
    await save();

    expect(form.getByLabelText("Expected close")).toHaveAccessibleDescription(
      "Enter a full date, such as 1/15/2027.",
    );
    expect(saves()).toEqual([]);
  });

  it("says that a won deal has made its main contact a customer", async () => {
    const saved = deal({ stage: "Negotiation", contact_id: 1, contact_name: "Priya Shah" });
    const { user, save } = await openEditForm(saved, { deal: saved, new_customer: "Priya Shah" });

    await chooseStage(user, "Won");
    await save();

    expect(await screen.findByText("Deal won. Priya Shah is now a customer.")).toBeVisible();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("puts the message of the backend beside the picker, the stage and the date", async () => {
    const { form, save } = await openEditForm(
      deal(),
      new Failure(422, {
        message: "Nothing was saved. Correct the marked fields.",
        fields: {
          contact_id: "Choose a contact from the list.",
          stage: "Choose a stage.",
          expected_close_date: "Enter a date from 2000 to 2100.",
        },
      }),
    );

    await save();

    expect(await form.findByText("Nothing was saved. Correct the marked fields.")).toBeVisible();
    expect(form.getByRole("button", { name: /^Main contact:/ })).toHaveAccessibleDescription(
      "Choose a contact from the list.",
    );
    expect(form.getByRole("combobox", { name: "Stage" })).toHaveAccessibleDescription(
      "Choose a stage.",
    );
    expect(form.getByLabelText("Expected close")).toHaveAccessibleDescription(
      "Enter a date from 2000 to 2100.",
    );
  });
});

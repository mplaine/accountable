import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Activity, DashboardData } from "@/api";
import { expectSent, Failure, openApp } from "@/test/app";
import { activity, dashboard, organization, stageChange } from "@/test/records";

const panel = (name: string) => within(screen.getByRole("region", { name }));
const followUps = (name: string) => within(panel("Follow-ups").getByRole("list", { name }));
const doneBox = (description: string) =>
  screen.getByRole("checkbox", { name: `Done: ${description}` });

/** The value of one figure, and the note under it. */
const figure = (label: string) =>
  within(screen.getByText(label).parentElement!)
    .getAllByRole("definition")
    .map((one) => one.textContent);

/** Open the dashboard, and wait for its records. The backend gives `saved.data`, which a test can change. */
async function openDashboard(data: DashboardData, answers: Parameters<typeof openApp>[1] = {}) {
  const saved = { data };
  const app = openApp("/", { "GET /dashboard": () => saved.data, ...answers });
  await screen.findByRole("region", { name: "Follow-ups" });
  return { ...app, saved };
}

/** Twelve months, where only the last ones have won deals. */
function wonMonths(...last: { value: number; count: number }[]) {
  const months = dashboard().won_months;
  return months.map((one, index) => ({ ...one, ...last[index - months.length + last.length] }));
}

describe("the top of the dashboard", () => {
  it("says how many follow-ups are overdue and due today", async () => {
    await openDashboard(
      dashboard({
        follow_ups: {
          overdue: [activity({ id: 1 }), activity({ id: 2 })],
          today: [activity({ id: 3 })],
          upcoming: [],
        },
      }),
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Two follow-ups are overdue, and one is due today.",
      }),
    ).toBeVisible();
  });

  it("shows the four figures, with last month beside the first two", async () => {
    await openDashboard(
      dashboard({
        won_months: wonMonths({ value: 8000, count: 2 }, { value: 12_500, count: 3 }),
        open_value: 64_000,
        open_count: 7,
        expected_revenue: 21_300,
      }),
    );
    expect(figure("Revenue won this month")).toEqual(["$12,500", "Last month $8,000"]);
    expect(figure("Deals won this month")).toEqual(["3", "Last month 2"]);
    expect(figure("Open pipeline")).toEqual(["$64,000", "7 open deals"]);
    expect(figure("Expected revenue")).toEqual(["$21,300", "Value times probability"]);
  });

  it("counts one open deal as one deal", async () => {
    await openDashboard(dashboard({ open_value: 900, open_count: 1 }));
    expect(figure("Open pipeline")).toEqual(["$900", "1 open deal"]);
  });
});

describe("the charts", () => {
  const months = ["Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  it("give the revenue and the number of deals won in each of the 12 months as text", async () => {
    await openDashboard(
      dashboard({ won_months: wonMonths({ value: 8000, count: 2 }, { value: 12_500, count: 3 }) }),
    );
    const zeros = (value: string) => months.slice(0, -1).map((month) => `${month} ${value}`);

    const revenue = panel("Revenue won each month");
    expect(revenue.getByRole("img")).toHaveAccessibleName(
      `Revenue won: ${[...zeros("$0"), "Dec $8K", "Jan $12.5K"].join(", ")}`,
    );
    expect(revenue.getAllByText("$0")).toHaveLength(10);
    for (const text of [...months, "Jan", "$8K", "$12.5K"])
      expect(revenue.getByText(text)).toBeVisible();

    const deals = panel("Deals won each month");
    expect(deals.getByRole("img")).toHaveAccessibleName(
      `Deals won: ${[...zeros("0"), "Dec 2", "Jan 3"].join(", ")}`,
    );
    expect(deals.getAllByText("0")).toHaveLength(10);
    for (const text of [...months, "Jan", "2", "3"]) expect(deals.getByText(text)).toBeVisible();
  });

  it("keep the revenue of neighbor months apart when the window becomes narrow", async () => {
    const changes: (() => void)[] = [];
    const Observer = ResizeObserver;
    vi.spyOn(globalThis, "ResizeObserver").mockImplementation(function (tell) {
      const observer = new Observer(tell);
      changes.push(() => tell([], observer));
      return observer;
    });
    const won = { value: 123_500, count: 1 };
    await openDashboard(dashboard({ won_months: wonMonths(won, won) }));
    const heights = () =>
      panel("Revenue won each month")
        .getAllByText("$123.5K")
        .map((text) => Number(text.getAttribute("y")));
    const [december, january] = heights();
    expect(january).toBe(december);

    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(500);
    act(() => changes.forEach((tell) => tell()));

    const [before, after] = heights();
    expect(after).toBeGreaterThan(before);
  });

  it("show the value that reaches each stage, and its share of the stage before", async () => {
    await openDashboard(
      dashboard({
        funnel: [
          { stage: "New", value: 80_000, share: null },
          { stage: "Qualified", value: 40_000, share: 50 },
          { stage: "Proposal", value: 30_000, share: 75 },
          { stage: "Negotiation", value: 0, share: 0 },
          { stage: "Won", value: 0, share: null },
        ],
      }),
    );
    const funnel = panel("Sales funnel");
    expect(funnel.getByRole("img")).toHaveAccessibleName(
      "New $80,000, All deals; Qualified $40,000, 50% of New; Proposal $30,000, 75% of Qualified; Negotiation $0, 0% of Proposal; Won $0",
    );
    for (const text of ["New", "$80,000", "All deals", "Won", "50% of New", "0% of Proposal"])
      expect(funnel.getByText(text)).toBeVisible();
    expect(funnel.queryByText(/of Negotiation/)).not.toBeInTheDocument();
  });
});

describe("the dashboard with no records", () => {
  it("says what to add first, and shows the figures after the first organization", async () => {
    const answers = { data: dashboard({ has_records: false }) };
    const { user, sent } = openApp("/", {
      "GET /dashboard": () => answers.data,
      "POST /organizations": () => {
        answers.data = dashboard();
        return organization();
      },
    });
    expect(await screen.findByText("No records yet.")).toBeVisible();
    expect(screen.getByText("Add an organization first, then a contact and a deal.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Add organization" }));
    const form = within(screen.getByRole("dialog", { name: "Add organization" }));
    await user.type(form.getByLabelText("Name"), "Northside Bakery");
    await user.click(form.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("heading", { name: "No follow-ups are overdue or due today." }),
    ).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expectSent(sent("POST", "/organizations"), { name: "Northside Bakery" });
  });
});

describe("the follow-ups", () => {
  const overdue = activity({
    id: 1,
    description: "Call about the price",
    follow_up_date: "2027-01-12",
    deal_id: 7,
    deal_name: "Website rebuild",
    organization_name: "Northside Bakery",
  });
  const later = activity({
    id: 2,
    description: "Ask for a date",
    follow_up_date: "2027-01-20",
    contact_id: 4,
    contact_name: "Priya Shah",
  });

  it("stand in their groups with their date and a link, without the empty groups", async () => {
    await openDashboard(
      dashboard({ follow_ups: { overdue: [overdue], today: [], upcoming: [later] } }),
    );
    const names = panel("Follow-ups").getAllByRole("heading", { level: 3 });
    expect(names.map((name) => name.textContent)).toEqual(["Overdue", "Upcoming"]);

    const late = followUps("Overdue").getByRole("listitem");
    expect(late).toHaveTextContent("Call about the price");
    expect(late).toHaveTextContent("Website rebuild, Northside Bakery");
    expect(late).toHaveTextContent("Jan 12, 2027");
    expect(within(late).getByRole("link", { name: "Website rebuild" })).toHaveAttribute(
      "href",
      "/deals/7",
    );
    const upcoming = followUps("Upcoming").getByRole("listitem");
    expect(upcoming).toHaveTextContent("Jan 20, 2027");
    expect(within(upcoming).getByRole("link", { name: "Priya Shah" })).toHaveAttribute(
      "href",
      "/contacts/4",
    );
  });

  it("show a group for those of today", async () => {
    const today = { ...later, follow_up_date: "2027-01-14" };
    await openDashboard(dashboard({ follow_ups: { overdue: [], today: [today], upcoming: [] } }));
    expect(followUps("Today").getByRole("listitem")).toHaveTextContent("Ask for a date");
  });

  it("say so when there are none", async () => {
    await openDashboard(dashboard());
    expect(panel("Follow-ups").getByText("No open follow-ups.")).toBeVisible();
  });

  it("leave the list when they are done, and the keyboard goes on with the nearest one", async () => {
    const last = { ...later, id: 3, description: "Send the contract" };
    const keep =
      (...upcoming: Activity[]) =>
      () => {
        saved.data = dashboard({ follow_ups: { overdue: [], today: [], upcoming } });
      };
    const { user, sent, saved } = await openDashboard(
      dashboard({ follow_ups: { overdue: [overdue], today: [], upcoming: [later, last] } }),
      {
        "PATCH /activities/1": keep(later, last),
        "PATCH /activities/3": keep(later),
        "PATCH /activities/2": keep(),
      },
    );

    await user.click(doneBox("Call about the price"));
    await waitFor(() => expect(doneBox("Ask for a date")).toHaveFocus());
    expect(screen.queryByText("Call about the price")).not.toBeInTheDocument();
    expect(sent("PATCH", "/activities/1")).toEqual([{ done: true }]);

    await user.click(doneBox("Send the contract"));
    await waitFor(() => expect(doneBox("Ask for a date")).toHaveFocus());

    await user.keyboard(" ");
    const none = await screen.findByText("No open follow-ups.");
    await waitFor(() => expect(none.parentElement).toHaveFocus());
  });

  it("stay in the list when the backend refuses the change, and a message says so", async () => {
    const message =
      "Accountable could not do this. Nothing changed. Try again. If it fails again, restart Accountable.";
    const { user } = await openDashboard(
      dashboard({ follow_ups: { overdue: [overdue], today: [], upcoming: [] } }),
      { "PATCH /activities/1": new Failure(500, { message }) },
    );
    await user.click(doneBox("Call about the price"));
    expect(await screen.findByText(message)).toBeVisible();
    expect(doneBox("Call about the price")).not.toBeChecked();
    expect(doneBox("Call about the price")).toHaveFocus();
  });
});

describe("the recent activity", () => {
  it("shows each entry with its time, and links to its deal or its contact", async () => {
    await openDashboard(
      dashboard({
        recent: [
          stageChange({ deal_id: 7, deal_name: "Website rebuild", at: "2027-01-06T18:30:00Z" }),
          activity({
            type: "Email",
            description: "Sent the quote",
            contact_id: 4,
            contact_name: "Priya Shah",
            organization_name: "Northside Bakery",
          }),
        ],
      }),
    );
    const [moved, email] = panel("Recent activity").getAllByRole("listitem");
    expect(moved).toHaveTextContent("Moved from Proposal to Negotiation");
    expect(moved).toHaveTextContent("Jan 6, 2027, 10:30 AM");
    expect(within(moved).getByRole("link", { name: "Website rebuild" })).toHaveAttribute(
      "href",
      "/deals/7",
    );
    expect(email).toHaveTextContent("Email");
    expect(email).toHaveTextContent("Sent the quote");
    expect(email).toHaveTextContent("Priya Shah, Northside Bakery");
    expect(within(email).getByRole("link", { name: "Priya Shah" })).toHaveAttribute(
      "href",
      "/contacts/4",
    );
  });

  it("says so when nothing is logged", async () => {
    await openDashboard(dashboard());
    expect(panel("Recent activity").getByText("Nothing logged yet.")).toBeVisible();
  });
});

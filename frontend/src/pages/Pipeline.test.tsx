import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Deal, Stage } from "@/api";
import { STAGES } from "@/lib/deals";
import { expectSent, Failure, openApp } from "@/test/app";
import { deal } from "@/test/records";

const size = vi.hoisted(() => ({ viewportHeight: 600, itemHeight: 80 }));
const COLUMN_WIDTH = 120;

// The list of cards draws nothing in jsdom. Its library has a context that gives it a height in a test.
vi.mock("react-virtuoso", async (load) => {
  const library = await load<typeof import("react-virtuoso")>();
  const { Virtuoso, VirtuosoMockContext } = library;
  return {
    ...library,
    Virtuoso: (props: Parameters<typeof Virtuoso>[0]) => (
      <VirtuosoMockContext value={size}>
        <Virtuoso {...props} />
      </VirtuosoMockContext>
    ),
  };
});

/** The drag library reads the place of each column and each card, and jsdom has none. */
function giveTheBoardALayout() {
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(size.viewportHeight);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(size.viewportHeight);
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(COLUMN_WIDTH);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const section = this.closest("section");
    const name = section?.getAttribute("aria-label");
    const left = STAGES.findIndex((stage) => stage.name === name) * COLUMN_WIDTH;
    const place = [...(section?.querySelectorAll("[role=group]") ?? [])].indexOf(this);
    return place < 0
      ? new DOMRect(left, 0, COLUMN_WIDTH, size.viewportHeight)
      : new DOMRect(left, place * size.itemHeight, COLUMN_WIDTH, size.itemHeight);
  });
}

beforeEach(() => {
  giveTheBoardALayout();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2027-01-14T12:00");
});

afterEach(() => {
  vi.useRealTimers();
});

const column = (stage: Stage) => screen.getByRole("region", { name: stage });
const card = (name: string) => screen.getByRole("group", { name });
const cards = (stage: Stage) =>
  within(column(stage))
    .queryAllByRole("group")
    .map((one) => one.getAttribute("aria-label"));
const figure = (label: string) =>
  within(screen.getByText(label).parentElement!).getByRole("definition");

// The drag library reads `keyCode`, and user-event does not send it.
const KEYS = { " ": 32, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };

function press(...keys: (keyof typeof KEYS)[]) {
  for (const key of keys) fireEvent.keyDown(document.activeElement!, { key, keyCode: KEYS[key] });
}

function pickUp(name: string) {
  card(name).focus();
  press(" ");
}

/** Open the pipeline, and wait for its cards. The backend gives `saved.deals`, which a test can change. */
async function openPipeline(deals: Deal[], answers: Parameters<typeof openApp>[1] = {}) {
  const saved = { deals };
  const app = openApp("/pipeline", { "GET /deals": () => saved.deals, ...answers });
  await screen.findByRole("group", { name: deals[0].name });
  return { ...app, saved };
}

/** The backend gets the move of this deal only after the test calls the function that this returns. */
function holdMove(id: number) {
  const send = vi.mocked(fetch).getMockImplementation()!;
  const { promise, resolve } = Promise.withResolvers<void>();
  vi.mocked(fetch).mockImplementation(async (url, options) => {
    if (url === `/api/deals/${id}/move`) await promise;
    return send(url, options);
  });
  return resolve;
}

/** Make a real move, and check that it is the only one that the app saves. An earlier move would come first. */
async function expectNoEarlierSave(sent: ReturnType<typeof openApp>["sent"]) {
  pickUp("Website rebuild");
  press("ArrowRight", " ");
  await readAgain(sent);
  expectSent(sent("POST", "/deals/1/move"), { stage: "Qualified", above: null });
}

/** After a save, the board reads the deals for the second time. */
const readAgain = (sent: ReturnType<typeof openApp>["sent"]) =>
  waitFor(() => expect(sent("GET", "/deals")).toHaveLength(2));

const first = deal({ id: 1, name: "Website rebuild", value: 1000, probability: 5, position: 0 });
const second = deal({ id: 2, name: "Clinic move", value: 2000, probability: 5, position: 1 });
const third = deal({ id: 3, name: "Kite tablets", value: 3000, probability: 5, position: 2 });

describe("the board", () => {
  it("shows the totals of the open deals only, and the count and the figures of each column", async () => {
    await openPipeline([
      first,
      second,
      deal({ id: 4, name: "Order system", stage: "Negotiation", value: 10_000, probability: 50 }),
      deal({ id: 5, name: "Three-site network", stage: "Won", value: 50_000, probability: 100 }),
      deal({ id: 6, name: "Big one", stage: "Lost", value: 999_999_999, probability: 0 }),
      deal({ id: 7, name: "Big two", stage: "Lost", value: 999_999_999, probability: 0 }),
    ]);

    expect(figure("Open pipeline")).toHaveTextContent("$13,000");
    expect(figure("Expected revenue")).toHaveTextContent("$5,150");
    expect(column("New")).toHaveTextContent("New 2$3,000Expected $150");
    expect(column("Qualified")).toHaveTextContent("Qualified 0$0Expected $0");
    expect(column("Negotiation")).toHaveTextContent("Negotiation 1$10,000Expected $5,000");
    expect(column("Won")).toHaveTextContent("Won 1$50,000Expected $50,000");
    expect(column("Lost")).toHaveTextContent("Lost 2$1,999,999,998Expected $0");
  });

  it("shows the organization, the value and the one close date of each deal, and which deals are late", async () => {
    await openPipeline([
      deal({
        id: 1,
        name: "Website rebuild",
        organization_name: "Northside Bakery",
        expected_close_date: "2027-01-13",
      }),
      deal({ id: 2, name: "Clinic move", expected_close_date: "2027-01-14" }),
      deal({ id: 3, name: "Kite tablets" }),
      deal({
        id: 4,
        name: "Order system",
        stage: "Won",
        expected_close_date: "2026-12-01",
        closed_date: "2027-01-05",
      }),
    ]);

    const late = card("Website rebuild");
    expect(late).toHaveTextContent("Northside Bakery");
    expect(late).toHaveTextContent("$12,500Jan 13, 2027");
    expect(within(late).getByText("Late")).toBeVisible();
    expect(within(late).getByRole("link")).toHaveAttribute("href", "/deals/1");
    expect(card("Clinic move")).toHaveTextContent("Jan 14, 2027");
    expect(card("Order system")).toHaveTextContent("Jan 5, 2027");
    for (const name of ["Clinic move", "Kite tablets", "Order system"])
      expect(within(card(name)).queryByText("Late")).not.toBeInTheDocument();
  });

  it("puts two cards with the same position in the order of their numbers, as the backend does", async () => {
    await openPipeline([
      { ...second, position: 0 },
      { ...first, position: 0 },
    ]);
    expect(cards("New")).toEqual(["Website rebuild", "Clinic move"]);
  });

  it("adds a deal from a column, with the stage of that column", async () => {
    const { user, sent, saved } = await openPipeline([first], {
      "GET /organizations": [],
      "GET /contacts": [],
      "POST /deals": (fields) => {
        const added = { ...second, ...(fields as object), value: 900 };
        saved.deals = [first, added];
        return { deal: added, new_customer: null };
      },
    });

    await user.click(screen.getByRole("button", { name: "Add deal in Proposal" }));
    const form = within(screen.getByRole("dialog", { name: "Add deal" }));
    expect(form.getByRole("combobox", { name: "Stage" })).toHaveTextContent("Proposal");
    expect(form.getByLabelText("Probability (%)")).toHaveValue("40");
    await user.type(form.getByLabelText("Name"), "Clinic move");
    await user.type(form.getByLabelText("Value ($)"), "900");
    await user.click(form.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(cards("Proposal")).toEqual(["Clinic move"]));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expectSent(sent("POST", "/deals"), { name: "Clinic move", stage: "Proposal" });
  });

  it("says what to do when there are no deals, and adds the first deal in New", async () => {
    const { user } = openApp("/pipeline", {
      "GET /deals": [],
      "GET /organizations": [],
      "GET /contacts": [],
    });

    expect(await screen.findByText("No deals yet.")).toBeVisible();
    expect(screen.getByText("Add a deal in any column.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Add deal" }));
    const form = within(screen.getByRole("dialog", { name: "Add deal" }));
    expect(form.getByRole("combobox", { name: "Stage" })).toHaveTextContent("New");
    await user.click(form.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("a move with the keyboard", () => {
  it("inside a column changes only the order, and names the card below the new place", async () => {
    const { sent, saved } = await openPipeline([first, second, third], {
      "POST /deals/1/move": () => {
        saved.deals = [{ ...second, position: 0 }, { ...first, position: 1 }, third];
        return { deal: saved.deals[1], new_customer: null };
      },
    });

    pickUp("Website rebuild");
    press("ArrowDown", " ");

    expect(cards("New")).toEqual(["Clinic move", "Website rebuild", "Kite tablets"]);
    expect(column("New")).toHaveTextContent("New 3$6,000Expected $300");
    await readAgain(sent);
    expect(cards("New")).toEqual(["Clinic move", "Website rebuild", "Kite tablets"]);
    expectSent(sent("POST", "/deals/1/move"), { stage: "New", above: 3 });
  });

  it("to the end of a column names no card below the new place", async () => {
    const { sent, saved } = await openPipeline([first, second, third], {
      "POST /deals/2/move": () => {
        saved.deals = [first, { ...third, position: 1 }, { ...second, position: 2 }];
        return { deal: saved.deals[2], new_customer: null };
      },
    });

    pickUp("Clinic move");
    press("ArrowDown", " ");

    expect(cards("New")).toEqual(["Website rebuild", "Kite tablets", "Clinic move"]);
    await readAgain(sent);
    expect(cards("New")).toEqual(["Website rebuild", "Kite tablets", "Clinic move"]);
    expectSent(sent("POST", "/deals/2/move"), { stage: "New", above: null });
  });

  it("to Won changes the figures at once, closes the deal today and names the new customer", async () => {
    const offer = deal({
      id: 4,
      name: "Order system",
      stage: "Negotiation",
      value: 10_000,
      probability: 50,
      expected_close_date: "2027-03-01",
    });
    const won = { ...offer, stage: "Won", probability: 100, closed_date: "2027-01-14" } as const;
    const { sent, saved } = await openPipeline([first, offer], {
      "POST /deals/4/move": () => {
        saved.deals = [first, won];
        return { deal: won, new_customer: "Priya Shah" };
      },
    });
    const letGo = holdMove(4);

    pickUp("Order system");
    press("ArrowRight", " ");

    expect(cards("Won")).toEqual(["Order system"]);
    expect(card("Order system")).toHaveTextContent("Jan 14, 2027");
    expect(column("Won")).toHaveTextContent("Won 1$10,000Expected $10,000");
    expect(column("Negotiation")).toHaveTextContent("Negotiation 0$0Expected $0");
    expect(figure("Open pipeline")).toHaveTextContent("$1,000");
    expect(figure("Expected revenue")).toHaveTextContent("$50");
    expect(screen.queryByText(/is now a customer/)).not.toBeInTheDocument();

    letGo();
    expect(await screen.findByText("Deal won. Priya Shah is now a customer.")).toBeVisible();
    expect(cards("Won")).toEqual(["Order system"]);
    expectSent(sent("POST", "/deals/4/move"), { stage: "Won", above: null });
  });

  it("to Won names no customer when the deal has no main contact", async () => {
    const offer = { ...first, stage: "Negotiation" } as const;
    const { sent, saved } = await openPipeline([offer], {
      "POST /deals/1/move": () => {
        saved.deals = [{ ...offer, stage: "Won" }];
        return { deal: saved.deals[0], new_customer: null };
      },
    });

    pickUp("Website rebuild");
    press("ArrowRight", " ");

    await readAgain(sent);
    expect(cards("Won")).toEqual(["Website rebuild"]);
    expect(screen.queryByText(/is now a customer/)).not.toBeInTheDocument();
  });

  it("goes back with its figures when the backend refuses it, and shows the message", async () => {
    await openPipeline([first, second], {
      "POST /deals/1/move": new Failure(404, { message: "The cards have changed. Nothing moved." }),
    });

    pickUp("Website rebuild");
    press("ArrowRight", " ");
    expect(cards("Qualified")).toEqual(["Website rebuild"]);
    expect(figure("Expected revenue")).toHaveTextContent("$300");

    expect(await screen.findByText("The cards have changed. Nothing moved.")).toBeVisible();
    expect(cards("New")).toEqual(["Website rebuild", "Clinic move"]);
    expect(cards("Qualified")).toEqual([]);
    expect(figure("Expected revenue")).toHaveTextContent("$150");
  });

  it("ends with Escape, which puts the card back and saves nothing", async () => {
    const { sent } = await openPipeline([first, second], {
      "POST /deals/1/move": { deal: first, new_customer: null },
    });

    pickUp("Website rebuild");
    press("ArrowDown", "Escape");
    // The card slides back. jsdom never ends a slide, so the test does.
    fireEvent.transitionEnd(card("Website rebuild"), { propertyName: "transform" });

    expect(cards("New")).toEqual(["Website rebuild", "Clinic move"]);
    await expectNoEarlierSave(sent);
  });

  it("back to the same place saves nothing", async () => {
    const { sent } = await openPipeline([first, second], {
      "POST /deals/1/move": { deal: first, new_customer: null },
    });

    pickUp("Website rebuild");
    press("ArrowDown", "ArrowUp", " ");

    expect(cards("New")).toEqual(["Website rebuild", "Clinic move"]);
    await expectNoEarlierSave(sent);
  });
});

describe("quick moves", () => {
  const alone = { ...first, stage: "Qualified", probability: 20, position: 0 } as const;
  const moveBoth = async () => {
    pickUp("Website rebuild");
    press("ArrowRight", " ");
    pickUp("Clinic move");
    press("ArrowRight", " ");
    await waitFor(() => expect(card("Clinic move")).toHaveFocus());
  };

  it("are saved one after the other, in the order that the salesperson made them", async () => {
    const { sent, saved } = await openPipeline([first, second], {
      "POST /deals/1/move": () => {
        saved.deals = [alone, second];
        return { deal: alone, new_customer: null };
      },
      "POST /deals/2/move": () => {
        const above = { ...alone, id: 2, name: "Clinic move", value: 2000 };
        saved.deals = [above, { ...alone, position: 1 }];
        return { deal: above, new_customer: null };
      },
    });
    const letGo = holdMove(1);

    await moveBoth();
    expect(cards("Qualified")).toEqual(["Clinic move", "Website rebuild"]);
    expect(fetch).toHaveBeenLastCalledWith("/api/deals/1/move", expect.anything());

    letGo();
    await waitFor(() =>
      expectSent(sent("POST", "/deals/2/move"), { stage: "Qualified", above: 1 }),
    );
    expectSent(sent("POST", "/deals/1/move"), { stage: "Qualified", above: null });
    expect(cards("Qualified")).toEqual(["Clinic move", "Website rebuild"]);
  });

  it("show the saved deals when one of the deals was deleted in another tab", async () => {
    const gone = "This record no longer exists. Refresh the page to see the current records.";
    const { saved } = await openPipeline([first, second], {
      "POST /deals/1/move": () => {
        saved.deals = [alone];
        return { deal: alone, new_customer: null };
      },
      "POST /deals/2/move": new Failure(404, { message: gone }),
    });
    const letGoOfFirst = holdMove(1);
    const letGoOfSecond = holdMove(2);

    await moveBoth();
    letGoOfFirst();
    await waitFor(() => expect(cards("Qualified")).toEqual(["Website rebuild"]));
    expect(cards("New")).toEqual([]);

    letGoOfSecond();
    expect(await screen.findByText(gone)).toBeVisible();
    expect(cards("Qualified")).toEqual(["Website rebuild"]);
  });
});

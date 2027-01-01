import { describe, expect, it } from "vitest";
import type { Deal, Stage } from "@/api";
import { cardsIn, closeDate, figures, isLate, moveCard } from "./deals";

const TODAY = "2027-01-14";

const deal = (id: number, stage: Stage, position: number, more: Partial<Deal> = {}): Deal => ({
  id,
  name: `Deal ${id}`,
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage,
  value: 1000,
  probability: 5,
  expected_close_date: "2027-02-01",
  closed_date: null,
  position,
  ...more,
});

describe("isLate", () => {
  it("is true from the day after the expected close date", () => {
    expect(isLate(deal(1, "New", 0, { expected_close_date: "2027-01-13" }), TODAY)).toBe(true);
    expect(isLate(deal(1, "New", 0, { expected_close_date: "2027-01-14" }), TODAY)).toBe(false);
  });

  it("is false for a deal with no date", () => {
    expect(isLate(deal(1, "Proposal", 0, { expected_close_date: null }), TODAY)).toBe(false);
  });

  it.each(["Won", "Lost"] as const)("is false for a deal in %s", (stage) => {
    expect(
      isLate(
        deal(1, stage, 0, { expected_close_date: "2026-12-01", closed_date: "2027-01-02" }),
        TODAY,
      ),
    ).toBe(false);
  });
});

describe("closeDate", () => {
  it("is the expected date of an open deal and the closed date of a closed deal", () => {
    expect(closeDate(deal(1, "New", 0))).toBe("2027-02-01");
    expect(closeDate(deal(1, "Won", 0, { closed_date: "2027-01-02" }))).toBe("2027-01-02");
  });
});

// backend/tests/test_rules.py holds the same examples.
describe("figures", () => {
  it("add the exact amounts first and round the total once", () => {
    const ten = { value: 10, probability: 5 };
    expect(figures([deal(1, "New", 0, ten), deal(2, "New", 1, ten)])).toEqual({
      count: 2,
      value: 20,
      expected: 1,
    });
  });

  it("round a half up", () => {
    expect(figures([deal(1, "New", 0, { value: 50, probability: 5 })])).toEqual({
      count: 1,
      value: 50,
      expected: 3,
    });
  });

  it("are zero with no deals", () => {
    expect(figures([])).toEqual({ count: 0, value: 0, expected: 0 });
  });
});

describe("moveCard", () => {
  const board = [
    deal(1, "New", 0),
    deal(2, "New", 1),
    deal(3, "New", 2),
    deal(4, "Won", 0, { probability: 100, closed_date: "2027-01-02" }),
    deal(5, "Won", 1, { probability: 100, closed_date: "2027-01-02" }),
  ];
  const order = (deals: Deal[], stage: Stage) => cardsIn(deals, stage).map((card) => card.id);
  const card = (deals: Deal[], id: number) => deals.find((one) => one.id === id)!;

  it("puts a card above another card in a different column", () => {
    const after = moveCard(board, 2, "Won", 5, TODAY);
    expect(order(after, "Won")).toEqual([4, 2, 5]);
    expect(order(after, "New")).toEqual([1, 3]);
  });

  it("puts a card at the end of a column and in an empty column", () => {
    expect(order(moveCard(board, 2, "Won", null, TODAY), "Won")).toEqual([4, 5, 2]);
    expect(order(moveCard(board, 2, "Proposal", null, TODAY), "Proposal")).toEqual([2]);
  });

  it("changes only the order inside a column", () => {
    const up = moveCard(board, 3, "New", 1, TODAY);
    expect(order(up, "New")).toEqual([3, 1, 2]);
    expect({ ...card(up, 3), position: 2 }).toEqual(board[2]);
    expect(order(moveCard(board, 1, "New", null, TODAY), "New")).toEqual([2, 3, 1]);
  });

  it.each([
    ["Qualified", 20],
    ["Proposal", 40],
    ["Negotiation", 70],
  ] as const)(
    "gives the usual probability of %s and keeps the expected date",
    (stage, probability) => {
      expect(card(moveCard(board, 1, stage, null, TODAY), 1)).toMatchObject({
        stage,
        probability,
        expected_close_date: "2027-02-01",
        closed_date: null,
      });
    },
  );

  it.each([
    ["Won", 100],
    ["Lost", 0],
  ] as const)("closes a deal today in %s and keeps the expected date", (stage, probability) => {
    expect(card(moveCard(board, 1, stage, null, TODAY), 1)).toMatchObject({
      stage,
      probability,
      expected_close_date: "2027-02-01",
      closed_date: TODAY,
    });
  });

  it("clears the closed date of a reopened deal", () => {
    expect(card(moveCard(board, 4, "New", null, TODAY), 4)).toMatchObject({
      probability: 5,
      closed_date: null,
    });
  });

  it("does not change the deals that it was given", () => {
    const before = structuredClone(board);
    moveCard(board, 1, "Won", 4, TODAY);
    expect(board).toEqual(before);
  });
});

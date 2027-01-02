import type { Deal, Stage } from "@/api";

/** The stages in their order, with the probability that a deal takes when it enters each one. */
export const STAGES: { name: Stage; usual: number; color: string; ink: string }[] = [
  { name: "New", usual: 5, color: "var(--color-sea-green)", ink: "var(--color-midnight)" },
  { name: "Qualified", usual: 20, color: "var(--color-marigold)", ink: "var(--color-midnight)" },
  { name: "Proposal", usual: 40, color: "var(--color-coral)", ink: "var(--color-midnight)" },
  { name: "Negotiation", usual: 70, color: "var(--color-cerulean)", ink: "var(--color-white)" },
  { name: "Won", usual: 100, color: "var(--color-won)", ink: "var(--color-won-ink)" },
  { name: "Lost", usual: 0, color: "var(--color-lost)", ink: "var(--color-lost-ink)" },
];

export const stageOf = (name: Stage) => STAGES.find((stage) => stage.name === name)!;
export const isClosed = (stage: Stage) => stage === "Won" || stage === "Lost";

/** The one close date that a screen shows: the closed date of a closed deal, or the expected date. */
export const closeDate = (deal: Deal) =>
  isClosed(deal.stage) ? deal.closed_date : deal.expected_close_date;

export const isLate = (deal: Deal, today: string) =>
  !isClosed(deal.stage) && deal.expected_close_date !== null && deal.expected_close_date < today;

/** The expected revenue is a whole number, and a half rounds up, as in backend/rules.py. */
export function figures(deals: Deal[]) {
  let value = 0;
  let hundredths = 0;
  for (const deal of deals) {
    value += deal.value;
    hundredths += deal.value * deal.probability;
  }
  return { count: deals.length, value, expected: Math.floor((hundredths + 50) / 100) };
}

export const cardsIn = (deals: Deal[], stage: Stage) =>
  deals
    .filter((deal) => deal.stage === stage)
    .sort((a, b) => a.position - b.position || a.id - b.id);

/**
 * The deals after a card lands above another card, or at the end of the column.
 * This is the only copy in the frontend of the rules in `change_stage`.
 */
export function moveCard(
  deals: Deal[],
  id: number,
  stage: Stage,
  above: number | null,
  today: string,
): Deal[] {
  const deal = deals.find((one) => one.id === id);
  if (!deal) return deals;
  const moved =
    deal.stage === stage
      ? deal
      : {
          ...deal,
          stage,
          probability: stageOf(stage).usual,
          closed_date: isClosed(stage) ? today : null,
        };
  const column = cardsIn(deals, stage).filter((card) => card.id !== id);
  const place = column.findIndex((card) => card.id === above);
  column.splice(place < 0 ? column.length : place, 0, moved);
  const placed = new Map(column.map((card, position) => [card.id, { ...card, position }]));
  return deals.map((card) => placed.get(card.id) ?? card);
}

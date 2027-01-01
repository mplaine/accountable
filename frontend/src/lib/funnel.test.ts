import { expect, test } from "vitest";
import { funnelSteps } from "./funnel";

const steps = (...values: number[]) =>
  ["New", "Qualified", "Proposal", "Negotiation", "Won"].map((stage, index) => ({
    stage,
    value: values[index],
  }));

test("the width of each step is in proportion to its value", () => {
  const drawn = funnelSteps(steps(1000, 800, 500, 400, 250), 1000);
  const first = drawn[0].top;
  expect(drawn.map((step) => step.top / first)).toEqual([1, 0.8, 0.5, 0.4, 0.25]);
  // The sides slope toward the next step, and no step is narrower at its end than the one below it.
  for (const [index, step] of drawn.entries()) {
    expect(step.low).toBeLessThan(step.top);
    if (index < 4) expect(step.low).toBeGreaterThan(drawn[index + 1].top);
  }
  expect(drawn.every((step) => step.inside)).toBe(true);
});

test("a step keeps its name inside only when the name fits", () => {
  const drawn = funnelSteps(steps(1000, 800, 500, 60, 50), 1000);
  expect(drawn.map((step) => step.inside)).toEqual([true, true, true, false, false]);
  const middle = drawn[0].nameX;
  // The name stands to the right of the step, and the dotted line starts after the name.
  expect(drawn[3].nameX).toBeGreaterThan(middle + drawn[3].top);
  expect(drawn[3].lineX).toBeGreaterThan(drawn[3].nameX + 70);
});

test("a step with no value has no shape, and a small one still shows", () => {
  const drawn = funnelSteps(steps(1000, 1, 0, 0, 0), 1000);
  expect(drawn.map((step) => step.path !== null)).toEqual([true, true, false, false, false]);
});

test("a funnel with no value draws nothing wrong", () => {
  const drawn = funnelSteps(steps(0, 0, 0, 0, 0), 1000);
  expect(drawn.map((step) => step.path)).toEqual([null, null, null, null, null]);
  for (const { top, low, nameX, lineX } of drawn)
    expect([top, low, nameX, lineX].every(Number.isFinite)).toBe(true);
});

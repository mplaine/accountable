import { describe, expect, it } from "vitest";
import {
  deleteActivity,
  deleteContact,
  deleteDeal,
  deleteOrganization,
  sentence,
} from "./messages";

const text = ({ title, detail }: { title: string; detail: string }) => `${title} ${detail}`.trim();

describe("the delete message of an organization", () => {
  const message = (contact_count: number, deal_count: number) =>
    text(deleteOrganization({ name: "Northside Bakery", contact_count, deal_count }));

  it("names the records that stay", () => {
    expect(message(3, 2)).toBe(
      "Delete Northside Bakery? Its 3 contacts and 2 deals stay, with no organization.",
    );
    expect(message(1, 1)).toBe(
      "Delete Northside Bakery? Its 1 contact and 1 deal stay, with no organization.",
    );
  });

  it("leaves out a count of zero", () => {
    expect(message(1, 0)).toBe(
      "Delete Northside Bakery? Its 1 contact stays, with no organization.",
    );
    expect(message(0, 2)).toBe("Delete Northside Bakery? Its 2 deals stay, with no organization.");
    expect(message(0, 0)).toBe("Delete Northside Bakery?");
  });
});

describe("the delete message of a contact", () => {
  const message = (activity_count: number, open_follow_up_count: number, deal_count: number) =>
    text(deleteContact({ name: "Priya Shah", activity_count, open_follow_up_count, deal_count }));

  it("names the activities that go and the deals that stay", () => {
    expect(message(6, 2, 2)).toBe(
      "Delete Priya Shah? This also deletes 6 activities, 2 of them with an open follow-up. Their 2 deals stay, with no main contact.",
    );
    expect(message(1, 1, 1)).toBe(
      "Delete Priya Shah? This also deletes 1 activity, with an open follow-up. Their 1 deal stays, with no main contact.",
    );
  });

  it("leaves out a count of zero", () => {
    expect(message(6, 0, 0)).toBe("Delete Priya Shah? This also deletes 6 activities.");
    expect(message(0, 0, 2)).toBe("Delete Priya Shah? Their 2 deals stay, with no main contact.");
    expect(message(0, 0, 0)).toBe("Delete Priya Shah?");
  });
});

describe("the delete message of a deal", () => {
  const message = (activity_count: number, open_follow_up_count: number) =>
    text(deleteDeal({ name: "Website rebuild", activity_count, open_follow_up_count }));

  it("names the activities and the stage history", () => {
    expect(message(4, 1)).toBe(
      "Delete Website rebuild? This also deletes 4 activities, 1 of them with an open follow-up, and its stage history.",
    );
    expect(message(1, 1)).toBe(
      "Delete Website rebuild? This also deletes 1 activity, with an open follow-up, and its stage history.",
    );
    expect(message(4, 0)).toBe(
      "Delete Website rebuild? This also deletes 4 activities and its stage history.",
    );
    expect(message(0, 0)).toBe("Delete Website rebuild? This also deletes its stage history.");
  });
});

it("the delete message of an activity names its type", () => {
  expect(text(deleteActivity("Call"))).toBe("Delete this call?");
  expect(text(deleteActivity("Email"))).toBe("Delete this email?");
});

describe("the sentence on the dashboard", () => {
  it.each([
    [4, 2, "Four follow-ups are overdue, and two are due today."],
    [1, 1, "One follow-up is overdue, and one is due today."],
    [3, 0, "Three follow-ups are overdue."],
    [0, 2, "Two follow-ups are due today."],
    [0, 1, "One follow-up is due today."],
    [0, 0, "No follow-ups are overdue or due today."],
    [12, 10, "12 follow-ups are overdue, and 10 are due today."],
  ])("with %i overdue and %i due today", (overdue, today, expected) => {
    expect(sentence(overdue, today)).toBe(expected);
  });
});

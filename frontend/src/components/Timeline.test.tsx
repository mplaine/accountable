import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Entry } from "@/api";
import { expectSent, Failure, openApp } from "@/test/app";
import { activity, contact, deal, stageChange } from "@/test/records";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime("2027-01-14T12:00");
});

afterEach(() => {
  vi.useRealTimers();
});

const timeline = () => within(screen.getByRole("region", { name: "Timeline" }));
const entry = (text: string) => {
  const found = timeline()
    .getAllByRole("listitem")
    .find((one) => one.textContent.includes(text));
  return within(found!);
};
const dialog = (name: string) => within(screen.getByRole("dialog", { name }));
const counts = { deal_count: 0, activity_count: 0, open_follow_up_count: 0 };

/** Open the page of a record, and wait for its timeline. The backend gives `saved.entries`, which a test can change. */
async function openRecord(
  kind: "deals" | "contacts",
  entries: Entry[],
  answers: Parameters<typeof openApp>[1] = {},
) {
  const saved = { entries };
  const app = openApp(`/${kind}/1`, {
    "GET /deals/1": { ...deal(), ...counts },
    "GET /contacts/1": { ...contact(), ...counts },
    "GET /deals": [],
    [`GET /${kind}/1/timeline`]: () => saved.entries,
    ...answers,
  });
  await screen.findAllByRole("button", { name: "Log activity" });
  return { ...app, saved };
}

describe("the entries of a timeline", () => {
  it("stand in the order of the backend, with their kind, text and time", async () => {
    await openRecord("deals", [
      stageChange({ at: "2027-01-06T18:30:00Z" }),
      activity({ id: 2, type: "Email", description: "Sent the quote" }),
      activity({ id: 1, type: "Note", description: "Wants tablets", at: "2027-01-04T18:00:00Z" }),
    ]);
    const texts = timeline()
      .getAllByRole("listitem")
      .map((one) => one.textContent);
    expect(texts).toEqual([
      "StageMoved from Proposal to NegotiationJan 6, 2027, 10:30 AM",
      "EmailSent the quoteJan 5, 2027, 10:00 AM",
      "NoteWants tabletsJan 4, 2027, 10:00 AM",
    ]);
  });

  it("have buttons to edit and delete an activity, and none for a change of stage", async () => {
    await openRecord("deals", [stageChange(), activity({ description: "Agreed the price" })]);
    expect(entry("Moved from").queryByRole("button")).not.toBeInTheDocument();
    expect(
      entry("Agreed the price").getByRole("button", { name: "Edit call: Agreed the price" }),
    ).toBeVisible();
    expect(
      entry("Agreed the price").getByRole("button", { name: "Delete call: Agreed the price" }),
    ).toBeVisible();
  });

  it("name their deal on the page of a contact, if they come from a deal", async () => {
    await openRecord("contacts", [
      stageChange({ deal_id: 7, deal_name: "Website rebuild" }),
      activity({ description: "Said hello", contact_id: 1, contact_name: "Priya Shah" }),
    ]);
    expect(entry("Moved from").getByRole("link", { name: "Website rebuild" })).toHaveAttribute(
      "href",
      "/deals/7",
    );
    expect(entry("Said hello").queryByRole("link")).not.toBeInTheDocument();
  });

  it("do not name the deal on its own page", async () => {
    await openRecord("deals", [stageChange({ deal_id: 1, deal_name: "Website rebuild" })]);
    expect(entry("Moved from").queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("a follow-up in a timeline", () => {
  const late = activity({ description: "Agreed the price", follow_up_date: "2027-01-13" });

  it("is overdue from the day after its date, until it is done", async () => {
    await openRecord("deals", [
      late,
      activity({ id: 2, description: "Due today", follow_up_date: "2027-01-14" }),
      activity({ id: 3, description: "Long ago", follow_up_date: "2026-12-01", done: true }),
      activity({ id: 4, description: "No date" }),
    ]);
    expect(entry("Agreed the price").getByText("Jan 13, 2027")).toBeVisible();
    expect(entry("Agreed the price").getByText("Overdue")).toBeVisible();
    expect(entry("Due today").queryByText("Overdue")).not.toBeInTheDocument();
    expect(entry("Long ago").getByText("Done")).toBeVisible();
    expect(entry("Long ago").queryByText("Overdue")).not.toBeInTheDocument();
    expect(entry("No date").queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("can be marked done, and that mark can be undone", async () => {
    const { user, sent, saved } = await openRecord("deals", [late], {
      "PATCH /activities/1": (fields) => {
        saved.entries = [{ ...late, ...(fields as object) }];
      },
    });
    const box = () => screen.getByRole("checkbox", { name: "Done: Agreed the price" });
    expect(box()).not.toBeChecked();

    await user.click(box());
    await waitFor(() => expect(box()).toBeChecked());
    expect(timeline().queryByText("Overdue")).not.toBeInTheDocument();

    await user.click(box());
    await waitFor(() => expect(box()).not.toBeChecked());
    expect(timeline().getByText("Overdue")).toBeVisible();
    expect(sent("PATCH", "/activities/1")).toEqual([{ done: true }, { done: false }]);
  });
});

describe("the activity form", () => {
  it("logs the first activity of a deal, with the time as now", async () => {
    const { user, sent, saved } = await openRecord("deals", [], {
      "POST /activities": () => {
        saved.entries = [activity({ description: "Agreed the price" })];
      },
    });
    expect(timeline().getByText("Nothing logged yet.")).toBeVisible();
    expect(timeline().getByText("Add a note, a call or an email.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Log activity" }));
    const form = dialog("Log activity");
    expect(form.getByRole("combobox", { name: "Type" })).toHaveTextContent("Note");
    expect(form.getByLabelText("When")).toHaveValue("2027-01-14T12:00");
    await user.click(form.getByRole("combobox", { name: "Type" }));
    await user.click(screen.getByRole("option", { name: "Call" }));
    await user.type(form.getByLabelText("Description"), "Agreed the price");
    await user.type(form.getByLabelText("Follow-up date"), "2027-01-20");
    await user.click(form.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(entry("Agreed the price").getByText("Call")).toBeInTheDocument());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // The backend sets the exact time, so the form sends none.
    expect(sent("POST", "/activities")).toEqual([
      {
        deal_id: 1,
        type: "Call",
        description: "Agreed the price",
        follow_up_date: "2027-01-20",
      },
    ]);
  });

  it("logs an activity of a contact, at the time that the salesperson chooses", async () => {
    const { user, sent } = await openRecord("contacts", [activity()], {
      "POST /activities": () => {},
    });
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    const form = dialog("Log activity");
    await user.type(form.getByLabelText("Description"), "Said hello");
    fireEvent.change(form.getByLabelText("When"), { target: { value: "2027-01-13T09:30" } });
    await user.click(form.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expectSent(sent("POST", "/activities"), {
      contact_id: 1,
      type: "Note",
      description: "Said hello",
      happened_at: "2027-01-13T17:30:00.000Z",
    });
  });

  it("changes an activity, and does not send a time that stays the same", async () => {
    const call = activity({ description: "Agreed the price", follow_up_date: "2027-01-20" });
    const { user, sent, saved } = await openRecord("deals", [call], {
      "PATCH /activities/1": (fields) => {
        saved.entries = [{ ...call, ...(fields as object) }];
      },
    });
    await user.click(screen.getByRole("button", { name: "Edit call: Agreed the price" }));
    const form = dialog("Edit activity");
    expect(form.getByRole("combobox", { name: "Type" })).toHaveTextContent("Call");
    expect(form.getByLabelText("When")).toHaveValue("2027-01-05T10:00");
    expect(form.getByLabelText("Follow-up date")).toHaveValue("2027-01-20");
    const description = form.getByLabelText("Description");
    expect(description).toHaveValue("Agreed the price");
    await user.clear(description);
    await user.type(description, "Agreed a lower price");
    await user.click(form.getByRole("button", { name: "Save" }));

    expect(await timeline().findByText("Agreed a lower price")).toBeVisible();
    expect(sent("PATCH", "/activities/1")).toEqual([
      { type: "Call", description: "Agreed a lower price", follow_up_date: "2027-01-20" },
    ]);
  });

  it("saves nothing without a description or with a time in the future, and says why", async () => {
    const { user, sent } = await openRecord("deals", []);
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    const form = dialog("Log activity");
    fireEvent.change(form.getByLabelText("When"), { target: { value: "2027-01-15T09:30" } });
    await user.click(form.getByRole("button", { name: "Save" }));

    expect(form.getByLabelText("Description")).toHaveAccessibleDescription(
      "Enter a description with at most 5,000 characters.",
    );
    expect(form.getByLabelText("When")).toHaveAccessibleDescription(
      "Enter a full date and time that is not in the future.",
    );
    await waitFor(() => expect(form.getByLabelText("Description")).toHaveFocus());
    expect(sent("POST", "/activities")).toEqual([]);

    await user.click(form.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stays open with its text when the backend refuses a time later today", async () => {
    const problem = "Enter a full date and time that is not in the future.";
    const { user } = await openRecord("deals", [], {
      "POST /activities": new Failure(422, {
        message: "Nothing was saved. Correct the marked fields.",
        fields: { happened_at: problem },
      }),
    });
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    const form = dialog("Log activity");
    await user.type(form.getByLabelText("Description"), "Said hello");
    fireEvent.change(form.getByLabelText("When"), { target: { value: "2027-01-14T18:00" } });
    await user.click(form.getByRole("button", { name: "Save" }));

    expect(await form.findByText("Nothing was saved. Correct the marked fields.")).toBeVisible();
    expect(form.getByLabelText("When")).toHaveAccessibleDescription(problem);
    expect(form.getByLabelText("Description")).toHaveValue("Said hello");
  });
});

describe("the delete button of an activity", () => {
  it("asks first, and then the activity leaves the timeline", async () => {
    const { user, sent, saved } = await openRecord(
      "deals",
      [activity({ description: "Agreed the price" }), activity({ id: 2, description: "Older" })],
      {
        "DELETE /activities/1": () => {
          saved.entries = saved.entries.slice(1);
        },
      },
    );
    await user.click(screen.getByRole("button", { name: "Delete call: Agreed the price" }));
    const question = within(await screen.findByRole("alertdialog", { name: "Delete this call?" }));
    expect(sent("DELETE", "/activities/1")).toHaveLength(0);
    await user.click(question.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(screen.queryByText("Agreed the price")).not.toBeInTheDocument();
    expect(timeline().getByText("Older")).toBeVisible();
    expect(sent("DELETE", "/activities/1")).toHaveLength(1);
  });
});

import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { expectSent, Failure, openApp } from "@/test/app";
import { organization } from "@/test/records";

const noAnswer = () => {
  throw new TypeError("Failed to fetch");
};

/** Open the form of a new organization, in front of a backend that gives this answer to the save. */
async function openNewForm(answer: () => object) {
  const { user, sent } = openApp("/organizations", {
    "GET /organizations": [organization()],
    "POST /organizations": answer,
  });
  await user.click(await screen.findByRole("button", { name: "Add organization" }));
  const form = within(screen.getByRole("dialog", { name: "Add organization" }));
  return { user, form, saves: () => sent("POST", "/organizations") };
}

/** Open the delete question of Northside Bakery, in front of a backend that gives this answer to the delete. */
async function openDeleteQuestion(answer: () => object | undefined) {
  const saved = [
    organization({ contact_count: 3, deal_count: 2 }),
    organization({ id: 2, name: "Harbor Dental" }),
  ];
  const { user, sent } = openApp("/organizations", {
    "GET /organizations": () => [...saved],
    "GET /organizations/1": saved[0],
    "DELETE /organizations/1": () => {
      const result = answer();
      if (!(result instanceof Failure) || result.status === 404) saved.shift();
      return result;
    },
  });
  await user.click(await screen.findByRole("button", { name: "Delete Northside Bakery" }));
  const question = await screen.findByRole("alertdialog", { name: "Delete Northside Bakery?" });
  return { user, question, deletes: () => sent("DELETE", "/organizations/1") };
}

it("adds an organization, and shows it in the table", async () => {
  const saved = [organization()];
  const { user, sent } = openApp("/organizations", {
    "GET /organizations": saved,
    "POST /organizations": (fields) => {
      const added = organization({ id: 2, ...(fields as object) });
      saved.push(added);
      return added;
    },
  });

  await user.click(await screen.findByRole("button", { name: "Add organization" }));
  const form = within(screen.getByRole("dialog", { name: "Add organization" }));
  await user.type(form.getByLabelText("Name"), "Harbor Dental");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(await screen.findByRole("link", { name: "Harbor Dental" })).toBeVisible();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expectSent(sent("POST", "/organizations"), { name: "Harbor Dental" });
});

it("edits an organization from its row", async () => {
  let saved = organization({ notes: "Closed on Mondays" });
  const { user, sent } = openApp("/organizations", {
    "GET /organizations": () => [saved],
    "PATCH /organizations/1": (fields) => (saved = { ...saved, ...(fields as object) }),
  });

  await user.click(await screen.findByRole("button", { name: "Edit Northside Bakery" }));
  const form = within(screen.getByRole("dialog", { name: "Edit organization" }));
  expect(form.getByLabelText("Website")).toHaveValue("https://northside.example.com");
  expect(form.getByLabelText("Notes")).toHaveValue("Closed on Mondays");
  await user.clear(form.getByLabelText("Industry"));
  await user.type(form.getByLabelText("Industry"), "Catering");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(await screen.findByRole("cell", { name: "Catering" })).toBeVisible();
  expectSent(sent("PATCH", "/organizations/1"), {
    name: "Northside Bakery",
    industry: "Catering",
    notes: "Closed on Mondays",
  });
});

it("opens a website in a new tab, and shows an address of another kind as plain text", async () => {
  openApp("/organizations", {
    "GET /organizations": [
      organization(),
      organization({ id: 2, name: "Harbor Dental", website: "ftp://harbor.example.com" }),
    ],
  });

  const website = await screen.findByRole("link", { name: "northside.example.com" });
  expect(website).toHaveAttribute("href", "https://northside.example.com");
  expect(website).toHaveAttribute("target", "_blank");
  expect(screen.getByText("ftp://harbor.example.com")).toBeVisible();
  expect(screen.queryByRole("link", { name: /harbor\.example\.com/ })).not.toBeInTheDocument();
});

it("shows a message beside each wrong field, and saves nothing until they are valid", async () => {
  const { user, form, saves } = await openNewForm(() => organization({ id: 2 }));
  const name = form.getByLabelText("Name");
  const website = form.getByLabelText("Website");

  await user.type(name, "   ");
  await user.type(website, "harbor");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(name).toHaveAccessibleDescription("Enter a name with at most 200 characters.");
  expect(website).toHaveAccessibleDescription(
    "Enter a web address such as example.com, with at most 200 characters.",
  );
  await waitFor(() => expect(name).toHaveFocus());
  expect(saves()).toEqual([]);

  await user.type(name, "Harbor Dental");
  await user.type(website, ".example.com");
  await user.click(form.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(saves()).toHaveLength(1);
});

it("refuses a text that is longer than its limit", async () => {
  const { user, form, saves } = await openNewForm(() => organization({ id: 2 }));
  const notes = form.getByLabelText("Notes");

  await user.type(form.getByLabelText("Name"), "Harbor Dental");
  await user.click(form.getByLabelText("Industry"));
  await user.paste("x".repeat(201));
  await user.click(notes);
  await user.paste("x".repeat(5001));
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(form.getByLabelText("Industry")).toHaveAccessibleDescription(
    "Use at most 200 characters.",
  );
  expect(notes).toHaveAccessibleDescription("Use at most 5,000 characters.");
  expect(saves()).toEqual([]);
});

it("keeps the form and its text after a failed save, and says what to do", async () => {
  const message = "Accountable could not do this. Nothing changed. Try again.";
  const { user, form } = await openNewForm(() => new Failure(500, { message }));

  await user.type(form.getByLabelText("Name"), "Harbor Dental");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(await form.findByText(message)).toBeVisible();
  expect(form.getByLabelText("Name")).toHaveValue("Harbor Dental");
});

it("puts the message of the backend beside the field that it refuses", async () => {
  const { user, form } = await openNewForm(
    () =>
      new Failure(422, {
        message: "Nothing was saved. Correct the marked fields.",
        fields: { website: "Enter a shorter address." },
      }),
  );

  await user.type(form.getByLabelText("Name"), "Harbor Dental");
  await user.click(form.getByRole("button", { name: "Save" }));

  expect(await form.findByText("Nothing was saved. Correct the marked fields.")).toBeVisible();
  expect(form.getByLabelText("Website")).toHaveAccessibleDescription("Enter a shorter address.");
  await waitFor(() => expect(form.getByLabelText("Website")).toHaveFocus());
});

it("saves once after two quick clicks on Save", async () => {
  const { user, form, saves } = await openNewForm(() => organization({ id: 2 }));
  await user.type(form.getByLabelText("Name"), "Harbor Dental");

  const save = form.getByRole("button", { name: "Save" });
  fireEvent.click(save);
  fireEvent.click(save);

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(saves()).toHaveLength(1);
});

it("keeps the form open after a click outside it, and Escape returns the focus to the button", async () => {
  const { user, form } = await openNewForm(() => organization({ id: 2 }));
  await user.type(form.getByLabelText("Name"), "Harbor Dental");

  fireEvent.pointerDown(document.body);
  fireEvent.click(document.body);
  await user.type(form.getByLabelText("Name"), " and Co");
  expect(screen.getByRole("dialog")).toBeVisible();
  expect(form.getByLabelText("Name")).toHaveValue("Harbor Dental and Co");

  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add organization" })).toHaveFocus();
});

it("says which records stay, and deletes the organization", async () => {
  const { user, question, deletes } = await openDeleteQuestion(() => undefined);
  expect(question).toHaveAccessibleDescription(
    "Its 3 contacts and 2 deals stay, with no organization.",
  );

  await user.click(within(question).getByRole("button", { name: "Delete" }));

  await waitFor(() => expect(question).not.toBeInTheDocument());
  expect(screen.queryByRole("link", { name: "Northside Bakery" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Harbor Dental" })).toBeVisible();
  expect(deletes()).toHaveLength(1);
  // The button that opened the question no longer exists.
  expect(screen.getByRole("main")).toHaveFocus();
});

it("deletes nothing after Cancel or Escape", async () => {
  const { user, question, deletes } = await openDeleteQuestion(() => undefined);

  await user.click(within(question).getByRole("button", { name: "Cancel" }));
  expect(question).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Delete Northside Bakery" }));
  await screen.findByRole("alertdialog");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Northside Bakery" })).toBeVisible();
  expect(deletes()).toEqual([]);
});

it("counts an organization that is already deleted in another tab as deleted", async () => {
  const gone = new Failure(404, { message: "This record no longer exists." });
  const { user, question } = await openDeleteQuestion(() => gone);

  await user.click(within(question).getByRole("button", { name: "Delete" }));

  await waitFor(() => expect(question).not.toBeInTheDocument());
  expect(screen.queryByRole("link", { name: "Northside Bakery" })).not.toBeInTheDocument();
});

it("keeps the question open after a failed delete, and the salesperson can try again", async () => {
  const message = "Accountable could not do this. Nothing changed. Try again.";
  const answers = [new Failure(500, { message }), undefined];
  const { user, question, deletes } = await openDeleteQuestion(() => answers.shift());

  await user.click(within(question).getByRole("button", { name: "Delete" }));
  expect(await within(question).findByText(message)).toBeVisible();

  await user.click(within(question).getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(question).not.toBeInTheDocument());
  expect(deletes()).toHaveLength(2);
});

it("offers no Delete button when it cannot read the counts", async () => {
  const { user } = openApp("/organizations", {
    "GET /organizations": [organization()],
    "GET /organizations/1": noAnswer,
  });

  await user.click(await screen.findByRole("button", { name: "Delete Northside Bakery" }));

  const dialog = await screen.findByRole("alertdialog");
  expect(dialog).toHaveAccessibleDescription(
    "Accountable does not answer. Check that it is running, then try again.",
  );
  expect(within(dialog).queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
});

it("says what to add first when there are no organizations", async () => {
  const { user } = openApp("/organizations", { "GET /organizations": [] });

  expect(await screen.findByText("No organizations yet.")).toBeVisible();
  expect(screen.getByText("Add the first company you do business with.")).toBeVisible();

  await user.click(screen.getByRole("button", { name: "Add organization" }));
  expect(screen.getByRole("dialog", { name: "Add organization" })).toBeVisible();
});

it("says that the backend does not answer, and Try again shows the records", async () => {
  let running = false;
  const { user } = openApp("/organizations", {
    "GET /organizations": () => (running ? [organization()] : noAnswer()),
  });

  expect(
    await screen.findByText(
      "Accountable does not answer. Check that it is running, then try again.",
    ),
  ).toBeVisible();

  running = true;
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("link", { name: "Northside Bakery" })).toBeVisible();
});

it("keeps the records on the screen when the backend stops", async () => {
  let running = true;
  const { user } = openApp("/organizations", {
    "GET /organizations": () => (running ? [organization()] : noAnswer()),
  });
  await screen.findByRole("link", { name: "Northside Bakery" });

  // The tab comes to the front, so it reads its records again.
  running = false;
  fireEvent(window, new Event("visibilitychange"));
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("Accountable does not answer.");
  expect(screen.getByRole("link", { name: "Northside Bakery" })).toBeVisible();

  running = true;
  await user.click(within(alert).getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
});

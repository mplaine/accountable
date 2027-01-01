import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { expectSent, openApp } from "@/test/app";
import { contact, deal, organization } from "@/test/records";

/** Open the form of a deal, and then its picker for the main contact. */
async function openContactPicker(contacts = [contact()], saved = deal()) {
  const { user, sent } = openApp("/deals", {
    "GET /deals": [saved],
    "GET /organizations": [organization()],
    "GET /contacts": contacts,
    "PATCH /deals/1": { deal: saved, new_customer: null },
  });
  await user.click(await screen.findByRole("button", { name: "Edit Website rebuild" }));
  await user.click(await screen.findByRole("button", { name: /^Main contact:/ }));
  return { user, sent, search: await screen.findByPlaceholderText("Search") };
}

const options = () => screen.getAllByRole("option").map((option) => option.textContent);

it("shows the first 50 names in alphabetical order, and says how many more there are", async () => {
  const contacts = Array.from({ length: 1060 }, (_, index) =>
    contact({ id: index + 1, name: `Person ${String(1060 - index).padStart(4, "0")}` }),
  );
  const { user, search } = await openContactPicker(contacts);

  const [none, first, ...others] = options();
  expect(none).toBe("No main contact");
  expect(first).toBe("Person 0001");
  expect(others).toHaveLength(49);
  expect(screen.getByRole("status")).toHaveTextContent("1,010 more. Type to find one.");

  await user.type(search, "1060");
  expect(options()).toEqual(["Person 1060"]);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("finds a contact by the name of their organization", async () => {
  const { user, search, sent } = await openContactPicker([
    contact({ id: 1, name: "Priya Shah", organization_name: "Northside Bakery" }),
    contact({ id: 2, name: "Wren Cole", organization_name: "Harbor Dental" }),
  ]);

  await user.type(search, "HARBOR");
  await user.click(screen.getByRole("option", { name: /Wren Cole/ }));
  const form = within(await screen.findByRole("dialog", { name: "Edit deal" }));
  expect(form.getByRole("button", { name: "Main contact: Wren Cole" })).toBeVisible();

  await user.click(form.getByRole("button", { name: "Save" }));
  expectSent(sent("PATCH", "/deals/1"), { contact_id: 2 });
});

it("says that no name matches", async () => {
  const { user, search } = await openContactPicker();

  await user.type(search, "zzz");

  expect(screen.queryByRole("option")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("No match.");
});

it("takes the chosen record away again", async () => {
  const { user, sent } = await openContactPicker(
    [contact()],
    deal({ contact_id: 1, contact_name: "Priya Shah" }),
  );

  await user.click(screen.getByRole("option", { name: "No main contact" }));
  const form = within(await screen.findByRole("dialog", { name: "Edit deal" }));
  await user.click(form.getByRole("button", { name: "Save" }));

  expectSent(sent("PATCH", "/deals/1"), { contact_id: null });
});

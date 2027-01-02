import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { Sidebar } from "./Sidebar";

function openSidebar() {
  render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

const toggle = (name: "Dark mode" | "Light mode") => screen.getByRole("button", { name });
const shownMode = () => document.documentElement.dataset.mode;

it("changes the mode and the label with each click, and keeps the focus", async () => {
  const user = openSidebar();

  await user.click(toggle("Dark mode"));
  expect(shownMode()).toBe("dark");
  expect(toggle("Light mode")).toHaveFocus();

  await user.click(toggle("Light mode"));
  expect(shownMode()).toBe("light");
  expect(toggle("Dark mode")).toHaveFocus();
});

it("offers light mode when the browser has stored dark mode", () => {
  localStorage.setItem("accountable-mode", "dark");
  openSidebar();

  expect(toggle("Light mode")).toBeVisible();
});

it("works with Enter and with Space", async () => {
  const user = openSidebar();
  toggle("Dark mode").focus();

  await user.keyboard("{Enter}");
  expect(shownMode()).toBe("dark");

  await user.keyboard(" ");
  expect(shownMode()).toBe("light");
});

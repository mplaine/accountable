import { expect, it, vi } from "vitest";
import { changeMode, storedMode } from "./mode";

const shownMode = () => document.documentElement.dataset.mode;

/** Chrome does this when a person blocks the data of all websites. */
function refuseStorage() {
  vi.spyOn(globalThis, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Access is denied for this document.", "SecurityError");
  });
}

it("is light when the browser has stored nothing", () => {
  expect(storedMode()).toBe("light");
});

it("is light when the stored value is not a mode", () => {
  localStorage.setItem("accountable-mode", "blue");

  expect(storedMode()).toBe("light");
});

it("shows and stores a change to dark mode, and a change back", () => {
  changeMode("dark");
  expect(shownMode()).toBe("dark");
  expect(storedMode()).toBe("dark");

  changeMode("light");
  expect(shownMode()).toBe("light");
  expect(storedMode()).toBe("light");
});

it("still changes the screen when the browser refuses to store the mode", () => {
  refuseStorage();

  changeMode("dark");

  expect(shownMode()).toBe("dark");
});

it("is light when the browser refuses to read the mode", () => {
  changeMode("dark");
  refuseStorage();

  expect(storedMode()).toBe("light");
});

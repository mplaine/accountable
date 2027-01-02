/** Only the browser remembers the mode. The backend does not know it. */
export type Mode = "light" | "dark";

const KEY = "accountable-mode";

/** The mode that the browser remembers. Without a valid one, the mode is light. */
export function storedMode(): Mode {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** Each token in `index.css` then takes its value for this mode. */
export function showMode(mode: Mode) {
  document.documentElement.dataset.mode = mode;
}

/** Show a mode, and remember it. */
export function changeMode(mode: Mode) {
  showMode(mode);
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // The browser refuses to store the mode, so the change lasts until the next refresh.
  }
}

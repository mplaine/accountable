import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, vi } from "vitest";

// jsdom does no layout, so these parts of the browser are missing. The end-to-end tests use the real ones.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);
Element.prototype.scrollIntoView = () => {};
Element.prototype.hasPointerCapture = () => false;
// A chart draws nothing in an element with no width.
Object.defineProperty(HTMLElement.prototype, "clientWidth", { value: 800, configurable: true });

afterEach(() => {
  cleanup();
  // The messages live outside React, so the next test would show them again.
  toast.dismiss();
  vi.restoreAllMocks();
  localStorage.clear();
  delete document.documentElement.dataset.mode;
});

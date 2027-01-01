import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";
import { API_PORT, databaseFile, TZ, WEB_PORT } from "./places";

// Each run gets a new folder. The worker processes get its name from the first process.
process.env.ACCOUNTABLE_E2E_FOLDER ??= mkdtempSync(join(tmpdir(), "accountable-e2e-"));

const root = join(import.meta.dirname, "..");
// Each worker has an Accountable of its own, so the tests can run at the same time.
const WORKERS = 3;

export default defineConfig({
  outputDir: "../test-results",
  workers: WORKERS,
  fullyParallel: true,
  // A forgotten `test.only` fails the run, because it would hide the other tests.
  forbidOnly: true,
  // CI uploads the HTML report when a test fails.
  reporter: process.env.CI
    ? [["list"], ["html", { outputFolder: "../playwright-report" }]]
    : "list",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    channel: "chrome",
    viewport: { width: 1280, height: 720 },
    timezoneId: TZ,
    // A step that cannot happen fails soon.
    actionTimeout: 5_000,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "screens", testIgnore: "speed.spec.ts" },
    // The speed tests start last, so no other test slows them down.
    { name: "speed", testMatch: "speed.spec.ts", dependencies: ["screens"], fullyParallel: false },
  ],
  webServer: Array.from({ length: WORKERS }, (_, worker) => [
    {
      command: `uv run uvicorn backend.app:app --host 127.0.0.1 --port ${API_PORT + worker} --log-level warning`,
      cwd: root,
      port: API_PORT + worker,
      reuseExistingServer: false,
      env: { TZ, ACCOUNTABLE_DB: databaseFile(worker) } as Record<string, string>,
    },
    {
      command: "npm run dev --workspace frontend",
      cwd: root,
      port: WEB_PORT + worker,
      reuseExistingServer: false,
      env: {
        ACCOUNTABLE_PORT: String(WEB_PORT + worker),
        ACCOUNTABLE_API: `http://127.0.0.1:${API_PORT + worker}`,
      } as Record<string, string>,
    },
  ]).flat(),
});

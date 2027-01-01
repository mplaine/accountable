import { join } from "node:path";

export const TZ = "America/Los_Angeles";

// The first worker uses these ports, and each other worker uses the next ones.
export const WEB_PORT = 5183;
export const API_PORT = 8010;

/** The database of one worker. It is always in the temporary folder of this run, and never in `data/`. */
export function databaseFile(worker: number): string {
  const folder = process.env.ACCOUNTABLE_E2E_FOLDER;
  if (!folder?.includes("accountable-e2e-"))
    throw new Error("The tests need a database of their own.");
  return join(folder, `${worker}.db`);
}

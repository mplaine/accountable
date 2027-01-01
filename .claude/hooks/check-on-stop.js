// Claude Code runs this hook when it finishes a turn. Exit code 2 sends stderr back to the agent.
import { spawnSync } from "node:child_process";
import { json } from "node:stream/consumers";

const { stop_hook_active } = await json(process.stdin);
// The hook has already sent a failure back, so the agent can stop now. This prevents a loop.
if (stop_hook_active) process.exit(0);

const { status, stdout, stderr } = spawnSync("npm run check:quick", {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  env: { ...process.env, NO_COLOR: "1" },
  encoding: "utf8",
  shell: true,
});
if (status === 0) process.exit(0);

const failed = [...stdout.matchAll(/^\[(.+?)\] npm run .+ exited with code [^0]/gm)];
const report = stdout
  .split("\n")
  .filter((line) => failed.some(([, name]) => line.startsWith(`[${name}]`)))
  .join("\n");
console.error(
  "`npm run check:quick` failed. Fix the cause, then run it again yourself, because this hook checks only once.\n",
);
console.error(report || stdout + stderr);
process.exitCode = 2;

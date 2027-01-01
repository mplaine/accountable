// Claude Code runs this hook before each tool that can change a file. Exit code 2 blocks the tool.
import { json } from "node:stream/consumers";

const { tool_input: input } = await json(process.stdin);
const target = input.file_path ?? input.notebook_path ?? input.command ?? "";

// A command can change a file in many ways, so the hook blocks every command that names .env.
// Names such as .env.example and process.env are fine. A Mac ignores the case of a file name.
if (/(^|[^\w.-])\.env(?![\w-]|\.\w)/i.test(target)) {
  console.error(
    "Only the user edits .env, because it holds secrets. Ask the user to make the change. This hook also blocks every command that names .env.",
  );
  process.exitCode = 2;
}

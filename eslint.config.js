import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import a11y from "eslint-plugin-jsx-a11y-x";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// The rules leave out e2e/, because Playwright needs the empty pattern `{}` that they refuse.
export default defineConfig({
  files: ["frontend/**/*.{ts,tsx}"],
  extends: [
    js.configs.recommended,
    tseslint.configs.recommended,
    reactHooks.configs.flat.recommended,
    a11y.configs.recommended,
  ],
  rules: { complexity: ["error", 15] },
});

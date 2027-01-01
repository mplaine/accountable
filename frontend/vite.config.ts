import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The unit tests run behind UTC, because a date that passes through UTC moves by one day there.
if (process.env.VITEST) process.env.TZ = "America/Los_Angeles";

const port = Number(process.env.ACCOUNTABLE_PORT ?? 5173);

export default defineConfig({
  // Each server has a cache of its own, so the tests can run beside Accountable.
  cacheDir: `node_modules/.vite/${port}`,
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  server: {
    host: "127.0.0.1",
    port,
    strictPort: true,
    // No other website can read the data.
    cors: false,
    proxy: {
      // The host name stays as the browser sent it, because the backend checks it.
      "/api": {
        target: process.env.ACCOUNTABLE_API ?? "http://127.0.0.1:8000",
        changeOrigin: false,
      },
    },
  },
  test: {
    // A forgotten `test.only` fails the run, because it would hide the other tests.
    allowOnly: false,
    environment: "jsdom",
    setupFiles: "src/test/setup.ts",
    coverage: {
      // Count every source file, also one that no test opens.
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/test/**"],
      reporter: "text",
      // Each run has a folder of its own, so two runs can overlap.
      reportsDirectory: `coverage/${process.pid}`,
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});

import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const BASE_PATH = "/free-api-list-with-react/";
const isCI = Boolean(process.env.CI);

// e2e runs against the production build served by `vite preview` under the
// same base path as GitHub Pages, so it exercises what actually gets deployed.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [["html", { open: "never" }], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}${BASE_PATH}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}${BASE_PATH}`,
    reuseExistingServer: !isCI,
    timeout: 180_000,
    env: { VITE_BASE_PATH: BASE_PATH },
  },
});

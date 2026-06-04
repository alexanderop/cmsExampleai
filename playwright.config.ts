import { defineConfig, devices } from "@playwright/test";

// Dedicated port so the e2e server never collides with a dev server you may
// already have running on Astro's default 4321.
const PORT = 4329;
const baseURL = `http://localhost:${PORT}`;

/**
 * E2E layer (layer 7). Drives a real browser against the live app.
 *
 * Server: `astro dev`. The Vercel adapter has no preview server for on-demand
 * routes, and `/api/generate-post` is `prerender = false`, so dev is the server
 * that actually serves it locally. We launch it with ANTHROPIC_API_KEY forced
 * empty, which makes the endpoint stream its deterministic hardcoded example —
 * no external API calls, fully reproducible runs, while still exercising the
 * real streaming → partial-parse → block-render wiring.
 */
export default defineConfig({
  testDir: "./test/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? "github" : "list",
  timeout: 60_000,
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  webServer: {
    command: `pnpm exec astro dev --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { ANTHROPIC_API_KEY: "" },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});

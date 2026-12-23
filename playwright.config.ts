import { defineConfig } from "@playwright/test";

const port = Number(process.env.PREVIEW_PORT || 4173);
const url = `http://127.0.0.1:${port}/GTFM_Party/`;
export default defineConfig({
  testDir: "tests/browser",
  // Playwright clears its output before each run. Keep other match evidence intact.
  outputDir: "test-results/playwright",
  use: { baseURL: process.env.LIVE_URL || url, trace: "retain-on-failure" },
  webServer: process.env.LIVE_URL
    ? undefined
    : { command: `npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`, url },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    {
      name: "phone",
      use: { viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "reduce" },
    },
  ],
});

import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";

const server = process.env.SITE
  ? null
  : await createServer({
      server: { host: "127.0.0.1", port: 5192, strictPort: true, hmr: false },
      preview: { port: 4192 },
    });
await server?.listen();
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(site.href);
  await page.locator("#homeSettings").tap();
  const settings = page.locator("#displaySettings");
  await expect(settings.getByRole("slider", { name: "Master", exact: true })).toHaveValue("100");
  for (const name of ["Music", "Effects"]) {
    await expect(settings.getByRole("slider", { name, exact: true })).toHaveValue("100");
  }
  await expect(settings.getByLabel("Mute")).not.toBeChecked();
  await expect(settings.getByLabel("Captions")).toBeChecked();
  await settings.getByLabel("Mute").check();
  await settings.getByRole("button", { name: "Apply" }).click();
  await page.reload();
  await page.locator("#soloRace").tap();
  await expect(page.locator("#soundCaption")).toContainText("Race started");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}

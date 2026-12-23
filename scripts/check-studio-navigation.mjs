import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4193),
        strictPort: true,
      },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const before = new URL("build.json", site);
const { sha } = await (await fetch(before, { cache: "no-store" })).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  const peers = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.routeWebSocket(/.*/, (socket) => peers.push(socket.url()));
  const code = page.getByLabel("Room code");
  const dev = page.locator("#devPanel summary");
  const settings = page.locator("#homeSettings");
  const size = page.getByLabel("Menu text size");
  const defaults = page.getByRole("button", { name: "Restore defaults", exact: true });
  const reset = page.getByRole("dialog", { name: "Restore defaults?" });

  await page.goto(before.href);
  await page.goto(site.href);
  await code.fill("aBc");
  await dev.tap();
  await settings.tap();
  await size.selectOption("150");
  await defaults.tap();
  await expect(reset).toBeVisible();
  await page.goBack();
  await expect(defaults).toBeFocused();
  await expect(size).toHaveValue("150");
  await page.goBack();
  await expect(settings).toBeFocused();
  await expect(code).toHaveValue("aBc");
  await expect(page.locator("#devPanel[open]")).toBeVisible();
  await page.goBack();
  await expect(dev).toBeFocused();
  await expect(page.locator("#devPanel[open]")).toHaveCount(0);
  await expect(code).toHaveValue("aBc");
  await page.goBack();
  await expect(page).toHaveURL(before.href);
  assert.deepEqual(peers, []);
  assert.deepEqual(errors, []);
  console.log("H04a", sha, "Back preserved focus, settings preview and lobby draft");
} finally {
  await browser.close();
  await server?.close();
}

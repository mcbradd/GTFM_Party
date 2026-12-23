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

  // Forward can only reconstruct the menus. It must never repeat Join or reset.
  await page.goForward();
  await expect(page.locator("#devPanel[open]")).toBeVisible();
  await page.goForward();
  await expect(size).toHaveValue("100");
  await size.selectOption("125");
  await page.goForward();
  await expect(reset).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(defaults).toBeFocused();
  await expect(size).toHaveValue("125");
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dev).toBeFocused();
  await expect(page.locator("#devPanel[open]")).toHaveCount(0);
  await expect(code).toHaveValue("aBc");

  await settings.tap();
  await size.selectOption("125");
  await defaults.tap();
  await reset.getByRole("button", { name: "Back" }).tap();
  await expect(defaults).toBeFocused();
  await expect(size).toHaveValue("125");
  await page.getByRole("button", { name: "Apply" }).tap();
  await expect(settings).toBeFocused();
  await settings.tap();
  await expect(size).toHaveValue("125");
  await size.selectOption("150");
  await page.goBack();
  await expect(settings).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("--menu-scale", "1.25");
  await expect(code).toHaveValue("aBc");
  await expect(page.locator("#raceRoom")).toHaveCount(1);
  await expect(page).toHaveURL(site.href);
  // Browser history menus also permit jumping directly to a previous layer.
  await settings.tap();
  await defaults.tap();
  await page.evaluate(() => history.go(-2));
  await expect(settings).toBeFocused();
  await page.evaluate(() => history.go(2));
  await expect(reset).toBeVisible();
  await page.goBack();
  await expect(defaults).toBeFocused();
  await page.getByRole("button", { name: "Cancel" }).tap();
  await expect(settings).toBeFocused();
  await dev.tap();
  await dev.tap();
  await expect(page.locator("#devPanel[open]")).toHaveCount(0);
  await settings.tap();
  const soundReset = page.getByRole("button", { name: "Restore sound defaults" });
  await soundReset.tap();
  await page.goBack();
  await expect(soundReset).toBeFocused();
  await page.goBack();
  await expect(settings).toBeFocused();
  await page.goForward();
  await expect(size).toHaveValue("125");
  await page.goForward();
  await expect(reset).toBeVisible();
  await expect(reset).toContainText("full volume");
  await page.goBack();
  await expect(soundReset).toBeFocused();
  await page.goBack();
  await expect(settings).toBeFocused();
  // No phantom entries from user dismissals or stale handlers.
  await page.goBack();
  await expect(page).toHaveURL(before.href);

  for (const query of ["?online&dev", "?online&action=join&code=abc"]) {
    const url = new URL(query, site);
    await page.goto(url.href);
    await expect(code).toBeVisible();
    await expect(page).toHaveURL(url.href);
    await page.goBack();
    await expect(page).toHaveURL(before.href);
  }
  // H04b owns history as soon as admission hides the form. Simulate that
  // synchronous boundary without connecting a peer or relying on its protocol.
  await page.goto(site.href);
  await dev.tap();
  await expect(page.locator("#devPanel[open]")).toBeVisible();
  await page.evaluate(() => {
    document.querySelector("#devPanel").open = false;
    document.querySelector("#raceRoom form").hidden = true;
    history.replaceState({ session: true }, "", "#admitted");
  });
  await settings.tap();
  await expect(size).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).tap();
  await expect(settings).toBeFocused();
  await expect(page).toHaveURL(new URL("#admitted", site).href);
  assert.deepEqual(await page.evaluate(() => history.state), { session: true });
  assert.deepEqual(peers, []);
  assert.deepEqual(errors, []);
  console.log("H04a", sha, "Back, Forward, Escape, drafts, saved settings and direct links passed");
} finally {
  await browser.close();
  await server?.close();
}

// Inspect the public Demo at the game-area size in Photo 1. No simulated inputs
// or test-only state in the game. Use SITE for a published build.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = process.env.SITE ? undefined : await preview({
  preview: { host: "127.0.0.1", port: 4269, strictPort: true },
});
const site = process.env.SITE ?? server.resolvedUrls.local[0];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 804, height: 368 }, isMobile: true, hasTouch: true });
  // Record the labels painted in the clipped overview, independently of the
  // world badges. Six markers near the start must still be distinguishable.
  await page.addInitScript(() => {
    const ctx = CanvasRenderingContext2D.prototype;
    const { fillRect, fillText, restore } = ctx;
    let marks;
    ctx.fillRect = function (...args) {
      if (this.canvas.id === "worldView" && args.join() === "763,5,118,100") marks = [];
      return fillRect.apply(this, args);
    };
    ctx.fillText = function (text, x, y, ...rest) {
      if (marks && this.canvas.id === "worldView") marks.push({ text, x, y });
      return fillText.call(this, text, x, y, ...rest);
    };
    ctx.restore = function () {
      if (marks && this.canvas.id === "worldView") {
        window.mapLabels = marks;
        marks = undefined;
      }
      return restore.call(this);
    };
  });
  await page.goto(site);
  await page.locator("#devPanel summary").click();
  await page.locator("#devPanel .map-seed-settings input[type=number]").fill("294336");
  await page.locator("#demo").click();
  await page.locator("time").filter({ hasText: "Ready" }).waitFor();
  await page.screenshot({ path: "test-results/demo-ready.png" });
  const marks = await page.evaluate(() => window.mapLabels);
  const cards = page.locator("section article");
  const seed = page.locator("#inspectTerrain");
  assert.match(await seed.innerText(), /294336/);
  assert.equal(await cards.count(), 6);
  for (const label of await cards.allInnerTexts()) assert.match(label, /Used 0\/3/);
  assert.deepEqual(marks.map(({ text }) => text).sort(), ["1", "2", "3", "4", "5", "6"]);
  for (const { text, x, y } of marks) {
    assert.ok(x >= 771 && x <= 873 && y >= 13 && y <= 97);
    for (const other of marks) {
      if (text !== other.text) assert.ok(Math.hypot(other.x - x, other.y - y) >= 11);
    }
  }
  await page.waitForFunction(() => {
    const labels = [...document.querySelectorAll("section article")].map((card) => card.innerText);
    return labels.some((text) => text.includes("Parcel")) &&
      labels.some((text) => !text.includes("Parcel")) &&
      labels.some((text) => /Used [123]\/3/.test(text));
  }, undefined, { timeout: 45000 });
  await page.screenshot({ path: "test-results/demo-mixed.png" });
  assert.match(await page.innerText("#raceGoal"), /parcel/i);
  assert.doesNotMatch(await page.innerText("[role=status]"), /No room/);
  assert.equal(await page.evaluate(() => window.mapLabels.length), 6);
  console.log("Checked six map labels at spawn, distinct uses and mixed parcel progress on", site);
} finally {
  await browser.close();
  await server?.close();
}

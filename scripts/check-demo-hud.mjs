// Inspect the public Demo at the game-area size in Photo 1. No simulated inputs
// or test-only state in the game. Use SITE for a published build.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = process.env.SITE ? undefined : await preview({
  preview: { host: "127.0.0.1", port: 4269, strictPort: true },
});
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 804, height: 368 }, isMobile: true, hasTouch: true });
  const build = await page.request.get(new URL("build.json?probe=" + Date.now(), site).href);
  assert.ok(build.ok());
  const { sha } = await build.json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  site.searchParams.set("rev", sha);
  const party = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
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
  await page.goto(site.href);
  assert.ok((await (await party).text()).includes(sha), "The loaded game differs from build.json");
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
  const mixed = await page.waitForFunction(() => {
    const labels = [...document.querySelectorAll("section article")].map((card) => card.innerText);
    const claimed = labels.filter((text) => !text.includes("Parcel")).length;
    if (!claimed || claimed === 6 || !labels.some((text) => /Used [123]\/3/.test(text))) return;
    return { labels, claimed, goal: document.querySelector("#raceGoal").innerText, marks: window.mapLabels };
  }, undefined, { timeout: 45000 });
  await page.screenshot({ path: "test-results/demo-mixed.png" });
  const frame = await mixed.jsonValue();
  assert.ok(frame.goal.includes("Touch the parcel (" + frame.claimed + "/6 racers)"), frame.goal);
  for (const label of frame.labels) {
    if (/Used [012]\/3|Parcel/.test(label)) assert.doesNotMatch(label, /Flag/);
  }
  assert.equal(frame.marks.length, 6);
  assert.notDeepEqual(frame.marks, marks, "The map must track the moving racers");
  assert.doesNotMatch(await page.innerText("[role=status]"), /No room/);
  console.log("Checked six map labels at spawn, distinct uses and mixed parcel progress on", site.href);
} finally {
  await browser.close();
  await server?.close();
}

// Inspect the public Demo at the game-area size in Photo 1. No simulated inputs
// or test-only state in the game. Use SITE for a published build.
import assert from "node:assert/strict";
import { bank, gap, generateTerrain } from "../src/games/edition/terrain.ts";
import { ceiling } from "../src/games/edition/collapse.ts";
import { chromium } from "playwright";
import { preview } from "vite";

function checkMap({ marks, left, top, width, height }) {
  assert.deepEqual(marks.map(({ text }) => text).sort(), ["1", "2", "3", "4", "5", "6"]);
  for (const { text, x, y } of marks) {
    assert.ok(x >= left + 5 && x <= left + width - 5 && y >= top + 5 && y <= top + height - 5);
    for (const other of marks) {
      if (text !== other.text) assert.ok(Math.hypot(other.x - x, other.y - y) >= 11);
    }
  }
}

const server = process.env.SITE ? undefined : await preview({
  preview: { host: "127.0.0.1", port: 4269, strictPort: true },
});
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 804, height: 368 }, isMobile: true, hasTouch: true });
  const build = await page.request.get(new URL("build.json?probe=" + Date.now(), site).href);
  assert.ok(build.ok());
  const { sha, courseGeneration } = await build.json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  site.searchParams.set("rev", sha);
  const party = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  // Identify the inset by its clipped viewport outline. Normalize the
  // camera to that clipping rectangle so resizing the map preserves the test.
  await page.addInitScript(() => {
    const ctx = CanvasRenderingContext2D.prototype;
    const { rect, clip, strokeRect, fillText, restore } = ctx;
    let area, inset;
    ctx.rect = function (left, top, width, height) {
      if (this.canvas.id === "worldView") area = { left, top, width, height };
      return rect.call(this, left, top, width, height);
    };
    ctx.clip = function (...args) {
      if (area && this.canvas.id === "worldView") inset = { ...area, marks: [] };
      return clip.apply(this, args);
    };
    ctx.strokeRect = function (x, y, w, h) {
      if (inset && this.canvas.id === "worldView") {
        inset.x = (x + w / 2 - inset.left) / inset.width;
        inset.y = (y + h / 2 - inset.top) / inset.height;
      }
      return strokeRect.call(this, x, y, w, h);
    };
    ctx.fillText = function (text, x, y, ...rest) {
      if (inset && this.canvas.id === "worldView") inset.marks.push({ text, x, y });
      return fillText.call(this, text, x, y, ...rest);
    };
    ctx.restore = function () {
      if (this.canvas.id === "worldView" && area) {
        if (inset?.x !== undefined) window.demoMap = inset;
        area = inset = undefined;
      }
      return restore.call(this);
    };
  });
  await page.goto(site.href);
  assert.ok((await (await party).text()).includes(sha), "The loaded game differs from build.json");
  await page.locator("#devPanel summary").click();
  await page.locator("#devPanel .map-seed-settings input[type=number]").fill("294336");
  // Observe all public HUD changes, including a one-frame refusal or
  // simultaneous chalk use between screenshots.
  await page.evaluate(() => {
    const status = document.querySelector("[role=status]");
    const section = document.querySelector("section");
    const audit = window.demoAudit = { changes: [0, 0], maxChalk: [0, 0] };
    const observer = new MutationObserver(() => {
      const title = document.querySelector("header strong").textContent;
      const round = Number(title.match(/^Round ([12])\/6/)?.[1]);
      if (!round || audit.error) return;
      const users = [...section.querySelectorAll("article small")]
        .filter((el) => /Using climbing chalk/i.test(el.textContent)).length;
      audit.changes[round - 1]++;
      audit.maxChalk[round - 1] = Math.max(audit.maxChalk[round - 1], users);
      const refusal = /No room|already (?:used|created)|can only be used once|Stand on solid ground|Find a clear patch|already claimed|kits have been claimed/i;
      if (users > 1 || refusal.test(status.textContent))
        audit.error = [title, status.textContent, section.innerText].join("\n");
    });
    for (const node of [status, section])
      observer.observe(node, { childList: true, subtree: true, characterData: true });
  });
  await page.locator("#demo").click();
  await page.locator("time").filter({ hasText: "Ready" }).waitFor();
  await page.screenshot({ path: "test-results/demo-ready.png" });
  const readyMap = await page.evaluate(() => window.demoMap);
  const cards = page.locator("section article");
  const seed = page.locator("#inspectTerrain");
  assert.match(await seed.innerText(), /294336/);
  assert.equal(await cards.count(), 6);
  for (const label of await cards.allInnerTexts()) assert.match(label, /Used 0\/3/);
  checkMap(readyMap);
  const mixed = await page.waitForFunction(() => {
    const labels = [...document.querySelectorAll("section article")].map((card) => card.innerText);
    const claimed = labels.filter((text) => !text.includes("Parcel")).length;
    if (!claimed || claimed === 6 || !labels.some((text) => /Used [123]\/3/.test(text))) return;
    return { labels, claimed, goal: document.querySelector("#raceGoal").innerText, map: window.demoMap };
  }, undefined, { timeout: 45000 });
  await page.screenshot({ path: "test-results/demo-mixed.png" });
  const frame = await mixed.jsonValue();
  assert.ok(frame.goal.includes("Touch the parcel (" + frame.claimed + "/6 racers)"), frame.goal);
  for (const label of frame.labels) {
    if (/Used [012]\/3|Parcel/.test(label)) assert.doesNotMatch(label, /Flag/);
  }
  checkMap(frame.map);
  assert.notDeepEqual(frame.map.marks, readyMap.marks, "The map must track the moving racers");
  // The fixed first draw exercises the old convergence. The normal second
  // draw must reach the generated tower with P2 as maker before scoring.
  await page.waitForFunction(() => window.demoAudit.error ||
    document.querySelector("header strong").textContent.startsWith("Round 2/6"),
    undefined, { timeout: 150000 });
  assert.equal(await page.evaluate(() => window.demoAudit.error), undefined);
  const nextMap = generateTerrain(Number((await seed.innerText()).match(/\d+/)[0]), bank, gap);
  // Check arrival at this mill. A shorter mill never reaches the old
  // fixed upper-right corner, even while the camera is on the summit.
  await page.waitForFunction(({ x, y }) => window.demoAudit.error ||
    (window.demoMap.x > x && window.demoMap.y < y),
    { x: (nextMap.mill + 500) / 4100, y: (nextMap.base + 450 - ceiling) / (480 - ceiling) },
    { timeout: 120000 });
  assert.equal(await page.evaluate(() => window.demoAudit.error), undefined);
  checkMap(await page.evaluate(() => window.demoMap));
  assert.match(await cards.nth(1).innerText(), /P2 ★/);
  assert.equal(await page.innerText("time"), "Untimed");
  const secondSeed = await seed.innerText();
  assert.doesNotMatch(secondSeed, /294336/, "Unlocked Demo repeated the first draw");
  await page.screenshot({ path: "test-results/demo-round-2-tower.png" });
  await page.waitForFunction(() => window.demoAudit.error ||
    document.querySelector("header strong").textContent.includes("CPU P3 builds next"),
    undefined, { timeout: 120000 });
  const audit = await page.evaluate(() => window.demoAudit);
  assert.equal(audit.error, undefined);
  assert.ok(audit.changes.every((n) => n > 0));
  assert.equal(await page.innerText("time"), "6/6 finished");
  // A shared maker layout that predates one-use chalk must still have
  // usable landings and its original objective when admitted to a race.
  for (const generation of [6, 7, 8, 9]) {
    const saved = new URL(site);
    saved.searchParams.set("studio", "");
    saved.hash = "race=" + generation + "." + encodeURIComponent(JSON.stringify([
      294336, null, [["fixed tiny triggered bell", 228, 84]], true, 0,
    ]));
    await page.goto(saved.href);
    await page.locator("[role=status]").filter({ hasText: "Each runner must use a switch" }).waitFor();
    await seed.click();
    assert.ok((await page.innerText("#terrainInspector")).includes("v" + courseGeneration + "-294336-"));
  }
  console.log("Two Demo rounds, six map labels and independent parcel progress", site.href, secondSeed, audit);
} finally {
  await browser.close();
  await server?.close();
}

// Inspect the public Demo at the game-area size in Photo 1. No simulated inputs
// or test-only state in the game. Use SITE for a published build.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { terrainReceipt } from "../src/games/edition/courseInspector.ts";
import { bank, gap, generateTerrain } from "../src/games/edition/terrain.ts";
import { observeMap } from "./observe-race-map.mjs";

function checkMap({ marks, dots, bounds: { left, top, width, height } }) {
  assert.equal(dots.length, 6);
  assert.deepEqual(marks.map(({ text }) => text).sort(), ["1", "2", "3", "4", "5", "6"]);
  for (const { text, x, y } of marks) {
    assert.ok(x >= left + 5 && x <= left + width - 5 && y >= top + 5 && y <= top + height - 5);
    for (const other of marks) {
      if (text !== other.text) assert.ok(Math.hypot(other.x - x, other.y - y) >= 11);
    }
  }
}

async function checkResults(page, round) {
  await page.waitForFunction(
    (round) =>
      window.demoAudit.error ||
      document.querySelector("header strong").textContent === "Round " + round + " complete",
    round,
    { timeout: 180000 },
  );
  assert.equal(await page.evaluate(() => window.demoAudit.error), undefined);
  const cards = await page.locator("#standings article:visible").allInnerTexts();
  assert.equal(cards.length, 6);
  for (const label of cards) {
    assert.match(label, /#[1-6] \d+\.\d{3}s|Missed/);
    assert.doesNotMatch(label, /★|\bpts?\b|points|maker/i);
  }
  const count = cards.filter((label) => /#[1-6] /.test(label)).length;
  assert.ok(count > 0 && cards.some((label) => label.includes("#1 ")));
  assert.equal(await page.innerText("time"), count + "/6 finished");
  return page.innerText("#nextMapSeed");
}

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: { host: "127.0.0.1", port: 4269, strictPort: true },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 804, height: 368 },
    isMobile: true,
    hasTouch: true,
  });
  const build = await page.request.get(new URL("build.json?probe=" + Date.now(), site).href);
  assert.ok(build.ok());
  const { sha, courseGeneration } = await build.json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  assert.equal(courseGeneration, 11);
  site.searchParams.set("rev", sha);
  const party = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.addInitScript(observeMap);
  await page.goto(site.href);
  assert.ok((await (await party).text()).includes(sha), "The loaded game differs from build.json");
  await page.locator("#devPanel summary").click();
  await page.locator("#devPanel .map-seed-settings input[type=number]").fill("294336");
  // Observe all public HUD changes, including a one-frame refusal or
  // simultaneous chalk use between screenshots.
  await page.evaluate(() => {
    const status = document.querySelector("[role=status]");
    const section = document.querySelector("section");
    const audit = { changes: [0, 0], maxChalk: [0, 0] };
    window.demoAudit = audit;
    const observer = new MutationObserver(() => {
      const title = document.querySelector("header strong").textContent;
      const round = Number(title.match(/^Round ([12])\/6/)?.[1]);
      if (!round || audit.error) return;
      const users = [...section.querySelectorAll("article small")].filter((el) =>
        /Using climbing chalk/i.test(el.textContent),
      ).length;
      audit.changes[round - 1]++;
      audit.maxChalk[round - 1] = Math.max(audit.maxChalk[round - 1], users);
      const refusal =
        /No room|already (?:used|created)|can only be used once|Stand on solid ground|Find a clear patch|already claimed|kits have been claimed/i;
      if (users > 1 || refusal.test(status.textContent))
        audit.error = [title, status.textContent, section.innerText].join("\n");
    });
    for (const node of [status, section])
      observer.observe(node, { childList: true, subtree: true, characterData: true });
  });
  await page.locator("#demo").click();
  await page.locator("time").filter({ hasText: "Ready" }).waitFor();
  await page.screenshot({ path: "test-results/demo-ready.png" });
  const readyMap = await page.evaluate(() => window.raceMap);
  const cards = page.locator("section article");
  const seed = page.locator("#inspectTerrain");
  assert.match(await seed.innerText(), /294336/);
  assert.equal(await cards.count(), 6);
  for (const label of await cards.allInnerTexts()) assert.match(label, /Used 0\/3/);
  checkMap(readyMap);
  const opening = generateTerrain(294336, bank, gap).landscape;
  assert.equal(
    new Set(readyMap.dots.map((p) => p.u)).size,
    6,
    "Each staged racer should have room",
  );
  for (const p of readyMap.dots) {
    const x = opening.left + p.u * (opening.right - opening.left);
    const feet = opening.top + p.v * (opening.bottom - opening.top) + 24;
    assert.ok(x > opening.start.x && x < opening.start.x + opening.start.width);
    assert.ok(Math.abs(feet - opening.start.y) < 4, "Stage on the actual platform");
  }
  const mixed = await page.waitForFunction(
    () => {
      const labels = [...document.querySelectorAll("section article")].map(
        (card) => card.innerText,
      );
      const claimed = labels.filter((text) => !text.includes("Switch")).length;
      if (!claimed || claimed === 6) return;
      return {
        labels,
        claimed,
        goal: document.querySelector("#raceGoal").innerText,
        map: window.raceMap,
      };
    },
    undefined,
    { timeout: 45000 },
  );
  await page.screenshot({ path: "test-results/demo-mixed.png" });
  const frame = await mixed.jsonValue();
  assert.ok(frame.goal.includes("Use a switch (" + frame.claimed + "/6 racers)"), frame.goal);
  for (const label of frame.labels) {
    if (/Used [012]\/3|Switch/.test(label)) assert.doesNotMatch(label, /Flag/);
  }
  checkMap(frame.map);
  assert.notDeepEqual(
    frame.map.dots.map((p) => p.u),
    readyMap.dots.map((p) => p.u),
    "The map must track the moving racers",
  );
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll("section article")).some((card) =>
      /Used [12]\/3/.test(card.innerText),
    ),
  );
  assert.match(await page.innerText("time"), /^↑ \d+s$/);
  const announced = await checkResults(page, 1);
  // Let Demo advance itself to the map announced at the previous result.
  await page.waitForFunction(
    () =>
      window.demoAudit.error ||
      document.querySelector("header strong").textContent.startsWith("Round 2/6"),
    undefined,
    { timeout: 150000 },
  );
  assert.equal(await page.evaluate(() => window.demoAudit.error), undefined);
  const secondSeed = Number((await seed.innerText()).match(/\d+/)[0]);
  assert.notEqual(secondSeed, 294336, "Unlocked Demo repeated the first draw");
  assert.equal(announced, "Next seed " + secondSeed);
  const nextMap = generateTerrain(secondSeed, bank, gap);
  const land = nextMap.landscape;
  // Compare the painted exact position with the generated final platform.
  // It must actually be inside the camera, even near the lowest finish.
  await page.waitForFunction(
    ({ left, top, width, height, finish }) =>
      window.demoAudit.error ||
      window.raceMap.dots.some(
        (p) =>
          p.x >= 0 &&
          p.x <= 1 &&
          p.y >= 0 &&
          p.y <= 1 &&
          p.u * width + left >= finish.x &&
          Math.abs(p.v * height + top - finish.y) < 120,
      ),
    {
      left: land.left,
      top: land.top,
      width: land.right - land.left,
      height: land.bottom - land.top,
      finish: land.finish,
    },
    { timeout: 120000 },
  );
  assert.equal(await page.evaluate(() => window.demoAudit.error), undefined);
  checkMap(await page.evaluate(() => window.raceMap));
  assert.match(await page.innerText("time"), /^[↑↓] \d+s$/);
  await page.screenshot({ path: "test-results/demo-round-2-finish.png" });
  await checkResults(page, 2);
  const audit = await page.evaluate(() => window.demoAudit);
  assert.equal(audit.error, undefined);
  assert.ok(audit.changes.every((n) => n > 0));
  // A shared layout that predates one-use chalk must still have
  // usable landings and its original objective when admitted to a race.
  for (const generation of [6, 7, 8, 9, 10]) {
    const saved = new URL(site);
    saved.searchParams.set("studio", "");
    saved.hash =
      "race=" +
      generation +
      "." +
      encodeURIComponent(
        JSON.stringify([294336, null, [["fixed tiny triggered bell", 228, 84]], true, 0]),
      );
    await page.goto(saved.href);
    await page
      .locator("[role=status]")
      .filter({ hasText: "Each runner must use a switch" })
      .waitFor();
    await seed.click();
    assert.equal(
      await page.innerText("#terrainId"),
      terrainReceipt(generateTerrain(294336, bank, gap, undefined, true, generation)).id,
      "Replay changed geometry",
    );
  }
  console.log(
    "Two Demo rounds, six map labels and independent switch and obstacle progress",
    site.href,
    secondSeed,
    audit,
  );
} finally {
  await browser.close();
  await server?.close();
}

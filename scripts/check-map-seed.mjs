// Focused authority diagnostic. Exercise real round transitions with controlled
// Web Crypto output. The six-client match separately uses live entropy.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { mapSeedCount } from "../src/games/edition/terrain.ts";

const server = process.env.SITE ? undefined : await preview({
  preview: { host: "127.0.0.1", port: 4518, strictPort: true },
});
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  const build = await page.request.get(new URL("build.json?verify=" + Date.now(), site).href);
  assert.ok(build.ok());
  const { sha, courseGeneration } = await build.json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  site.searchParams.set("rev", sha);
  await page.addInitScript(() => {
    const random = crypto.getRandomValues.bind(crypto);
    window.draws = 0;
    window.numbers = [0xffffffff, 10741];
    crypto.getRandomValues = (values) => {
      if (!(values instanceof Uint32Array)) return random(values);
      window.draws++;
      for (let i = 0; i < values.length; i++) values[i] = window.numbers.shift() ?? 0;
      return values;
    };
  });
  const party = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.goto(site.href);
  assert.ok((await (await party).text()).includes(sha), "Loaded game differs from build.json");
  const panel = page.locator("#devPanel .map-seed-settings");
  const editor = page.locator("#terrainSeedControls");
  const field = "input[type=number]";
  const lock = "input[type=checkbox]";
  const inspect = async () => {
    await page.click("#inspectTerrain");
    return Number(await page.innerText("#terrainMapSeed"));
  };
  const close = () => page.click("#terrainInspector button:text-is('Close')");
  const draws = () => page.evaluate(() => window.draws);
  await page.click("#devPanel summary");
  await panel.locator(lock).check();
  await page.click("#demo");
  assert.equal(await inspect(), 10741, "Locked Automatic must capture a new draw");
  assert.equal(await editor.locator(field).inputValue(), "10741");
  assert.equal(await draws(), 1);
  await close();
  await page.goto(site.href);
  await page.click("#devPanel summary");
  assert.equal(await panel.locator(field).inputValue(), "10741");
  assert.ok(await panel.locator(lock).isChecked());
  await panel.locator(field).fill("0");
  await panel.locator(field).blur();

  // A replay wins over the stored lock once. Its hash must never win a rematch.
  const replay = new URL(site);
  replay.searchParams.set("online", "");
  replay.searchParams.set("action", "solo");
  replay.hash = "race=" + courseGeneration + "." + encodeURIComponent(JSON.stringify([
    77881, null, [], false, 0,
  ]));
  await page.goto(replay.href);
  assert.equal(await inspect(), 77881);
  await close();
  await page.click("#go");
  const maximum = mapSeedCount - 1;
  const seen = [77881];
  for (let round = 1; round <= 6; round++) {
    await page.click("#endRace");
    await page.click("#scoreNow button:first-child");
    await page.click("#go");
    const seed = await inspect();
    if (round === 1) {
      assert.equal(seed, 0, "Locked zero must survive replay");
      await editor.locator(lock).uncheck();
      assert.equal(await editor.locator(field).inputValue(), "");
      await editor.locator(field).fill(String(maximum));
    } else if (round === 2) {
      assert.equal(seed, maximum, "Typed seed must apply to the next fresh map");
      assert.equal(await editor.locator(field).inputValue(), "");
      assert.equal(await draws(), 0, "Replays and explicit values must not draw");
      await page.evaluate((n) => { window.numbers = [77881, 0, n, 10741, 25134]; }, maximum);
    } else {
      if (round === 3) assert.equal(seed, 25134, "Reject recent selections after unlocking");
      assert.ok(!seen.includes(seed), "Stuck entropy reused " + seed + " in turn " + (round + 1));
      assert.ok(seed >= 0 && seed <= maximum);
    }
    seen.push(seed);
    await close();
  }
  assert.doesNotMatch(await page.innerText("[role=status]"), /layout does not fit|Shared course/);
  assert.equal(await draws(), 4, "One draw per automatic map including rematch");
  await inspect();
  await editor.getByText("Lock current seed").click();
  await close();
  await page.goto(site.href);
  await page.click("#soloRace");
  assert.equal(await inspect(), seen.at(-1), "Lock current must survive a fresh match");
  assert.equal(await draws(), 0);
  const demo = new URL(replay);
  demo.searchParams.set("action", "demo");
  demo.hash = "race=8." + encodeURIComponent(JSON.stringify([
    294336, null, [["fixed tiny triggered bell", 228, 84]], true, 0,
  ]));
  await page.goto(demo.href);
  await page.locator("time").filter({ hasText: "Ready" }).waitFor();
  assert.equal(await inspect(), 294336);
  await close();
  assert.match(await page.innerText("#raceGoal"), /switch/i, "Demo must honor explicit objectives");
  assert.equal(await draws(), 0);
  console.log(sha, "six rounds and rematch with replay, lock, manual and repeated draws", seen);
} finally {
  await browser.close();
  await server?.close();
}

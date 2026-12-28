import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { generateLandscape } from "../src/games/edition/landform.ts";
import { observeMap } from "./observe-race-map.mjs";

// Read the published inset, including every rendered frame, with no game hooks.
// The physics gate checks each tick. Here we exercise the complete input path.
const site = new URL(process.env.SITE);
const { sha, product, upstream } = await (
  await fetch(new URL("build.json?jump=" + Date.now(), site))
).json();
assert.equal(sha, process.env.RELEASE_SHA);
if (process.env.RELEASE_UPSTREAM) assert.equal(upstream, process.env.RELEASE_UPSTREAM);
const dir = "test-results/jump-wall/" + product + "-" + sha;
mkdirSync(dir, { recursive: true });
const b = await chromium.launch();
try {
  const page = await b.newPage({ viewport: { width: 1200, height: 720 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(observeMap);
  await page.addInitScript(({ left, right, top, bottom }) => {
    window.samples = [];
    Object.defineProperty(window, "raceMap", {
      set(area) {
        if (area.dots.length !== 6) return;
        const { u, v } = area.dots[0];
        window.samples.push({
          x: left + u * (right - left),
          y: top + v * (bottom - top),
          t: performance.now(),
        });
      },
    });
  }, generateLandscape(10));
  const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.goto(new URL("?online&jump=" + sha, site).href);
  assert((await (await bundle).text()).includes(sha));
  await page.click("#devPanel summary");
  await page.locator("#devPanel .map-seed-settings input[type=number]").fill("10");
  await page.locator("#devPanel .map-seed-settings input[type=checkbox]").check();
  await page.click("#devPanel summary");
  await page.click("#soloRace");
  await page.locator("time").filter({ hasText: /^↑/ }).waitFor({ timeout: 12000 });
  assert.equal(Number((await page.innerText("#inspectTerrain")).match(/\d+/)[0]), 10);
  await page.keyboard.down("ArrowRight");
  // Clear the starting bell before measuring an unaided wall approach.
  await page.waitForFunction(() => window.samples.at(-1)?.x > -188);
  await page.keyboard.press("Space", { delay: 85 });
  const land = generateLandscape(10);
  const cliff = land.challenges.find((c) => c.kind === "cliff");
  const face = land.ground.find(
    (v, i) => v.x > cliff.left && v.x < cliff.right && land.ground[i - 1].x === v.x,
  );
  await page.waitForFunction((x) => window.samples.at(-1)?.x > x - 14.25, face.x, {
    timeout: 5000,
  });
  const origin = await page.evaluate(() => window.samples.at(-1));
  assert(Math.abs(origin.y - (cliff.y - 24)) < 0.5, JSON.stringify(origin));
  for (const held of [true, false]) {
    await page.evaluate(() => (window.samples.length = 0));
    if (held) {
      await page.keyboard.down("Space");
      await page.waitForTimeout(1850);
      await page.keyboard.up("Space");
    } else {
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press("ArrowUp", { delay: 25 });
        await page.waitForTimeout(30);
      }
    }
    await page.waitForTimeout(850);
    const samples = await page.evaluate(() => window.samples);
    assert(samples.length > 40, "Not enough rendered frames");
    const tag = held ? "hold" : "repeat";
    writeFileSync(dir + "/" + tag + ".json", JSON.stringify({ sha, product, origin, samples }));
    let peak = 0,
      flights = 0,
      ground = true;
    for (const { x, y } of samples) {
      const rise = origin.y - y;
      assert(Math.abs(origin.x - x) < 1, "left wall");
      if (rise < 5) ground = true;
      if (ground && rise > 15) {
        ground = false;
        flights++;
      }
      peak = Math.max(rise, peak);
    }
    console.log(sha, product, tag, { flights, peak, frames: samples.length });
    assert(peak > 74 && peak < 80.63 && ground);
    assert(held ? flights === 1 : flights >= 2, "Unexpected number of launches");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}

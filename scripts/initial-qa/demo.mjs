// After npm run build, call with an output directory. No page input after Demo through final scorecard.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const observe = process.argv[3] === "--observe";
const srv = await preview({
  preview: { port: observe ? 4548 : 4547, strictPort: true, host: "127.0.0.1" },
  logLevel: "error",
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const url = srv.resolvedUrls.local[0];
  const revision = await (await fetch(new URL("build.json", url))).json();
  assert.equal(
    revision.sha,
    execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  );
  const rec = {
    revision,
    rounds: [],
    errors: [],
    started: new Date().toISOString(),
  };
  const save = () =>
    writeFileSync(join(out, "demo.json"), JSON.stringify(rec, null, 2));
  page.on("pageerror", (e) => {
    rec.errors.push(e.message);
    save();
  });
  await page.goto(url);
  assert.match(await page.innerText("#devPanel summary"), /Timers off/);
  assert.equal(await page.locator("#itemSharing").inputValue(), "all");
  assert.equal(await page.locator("#devPanel input:checked").count(), 0);
  if (observe) {
    // Read the one game-generated room draw, return it unchanged, then restore the native generator.
    rec.room = await page.evaluate(() => {
      const original = Math.random;
      let value;
      Math.random = () => {
        Math.random = original;
        value = original();
        return value;
      };
      document.querySelector("#demo").click();
      if (Math.random !== original || !Number.isFinite(value))
        throw Error("Expected native room draw");
      return Math.floor(value * 65536);
    });
    console.log("Observed random room draw", rec.room);
    save();
  } else await page.click("#demo");
  const started = Date.now();
  const totals = Array(6).fill(0);
  for (let maker = 0; maker < 6; maker++) {
    const now = () => Date.now() - started;
    await page
      .locator("time")
      .filter({ hasText: "Ready" })
      .waitFor({ timeout: 15000 });
    const ready = now();
    assert.match(await page.innerText("h1"), /Demo/);
    await page
      .locator("time")
      .filter({ hasText: "Untimed" })
      .waitFor({ timeout: 20000 });
    const untimed = now();
    assert.ok(
      (await page.locator("#endRace").isVisible()) &&
        !(await page.locator("#crossing").isVisible()) &&
        !(await page.locator("nav").isVisible()),
    );
    const ended = await page
      .locator("#courseName")
      .filter({ hasText: "Course " + (maker + 1) + " of " + (maker + 1) })
      .waitFor({ state: "visible", timeout: 240000 })
      .then(
        () => true,
        (e) => {
          if (e.name !== "TimeoutError") throw e;
          return false;
        },
      );
    const cards = await page.locator("section article").allInnerTexts();
    if (!ended) {
      rec.censored = { maker, ready, untimed, at: now(), cards };
      save();
      break;
    }
    const result = now();
    assert.equal(cards.length, 6);
    assert.equal(await page.innerText("time"), "6/6 finished");
    const finishes = cards.map((c) => {
      const seconds = c.match(/#\d+ ([\d.]+)s/)?.[1];
      const n = Math.round(+seconds * 120);
      assert(n > 0);
      assert.equal((n * Math.fround(1 / 120)).toFixed(3), seconds);
      return n;
    });
    const points = finishes.map((t, i) => {
      const d = finishes.filter((x) => x > t).length + Number(maker === i);
      totals[i] += d;
      assert.equal(+cards[i].match(/\/ ([+-]?\d+)$/)?.[1], d);
      assert.equal(+cards[i].match(/(-?\d+) total/)?.[1], totals[i]);
      return d;
    });
    rec.rounds.push({
      maker,
      ready,
      untimed,
      result,
      finishes,
      points,
      totals: totals.slice(),
      cards,
    });
    save();
    console.log("Demo", maker, finishes, points, ready, untimed, result);
  }
  if (!rec.censored) {
    for (let i = 5; i >= 0; i--) {
      if (i < 5) await page.click("#prior");
      assert.match(
        await page.innerText("#courseName"),
        new RegExp("Course " + (i + 1) + " of 6"),
      );
      await page.click("#copyCourse");
      await page
        .locator("#copyCourse")
        .filter({ hasText: "Copied!" })
        .waitFor();
      const hash = new URL(
        await page.evaluate(() => navigator.clipboard.readText()),
      ).hash;
      const layout = JSON.parse(
        decodeURIComponent(hash.split(".").slice(1).join(".")),
      );
      const room = (layout[0] - i) / 6;
      assert(Number.isInteger(room) && room >= 0 && room <= 65535);
      rec.room ??= room;
      assert.equal(room, rec.room);
      Object.assign(rec.rounds[i], { hash, layout });
      save();
    }
    console.log("Observed room", rec.room);
  }
  assert.deepEqual(rec.errors, []);
} finally {
  await browser.close();
  await srv.close();
}

// Focused authority diagnostic. Exercise real round transitions with controlled
// Web Crypto output. The six-client match separately uses live entropy.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { terrainReceipt } from "../src/games/edition/courseInspector.ts";
import { bank, gap, generateTerrain, mapSeedCount } from "../src/games/edition/terrain.ts";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: { host: "127.0.0.1", port: 4518, strictPort: true },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();

// Drive the normal physics and CPU inputs in 100 ms frames (the game's
// maximum step per paint). P1 stays idle in Solo, so timeout must end it.
async function playRound(page, solo) {
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 1000));
  let elapsed = -1;
  let remaining;
  let first;
  for (let second = 0; second < 240; second++) {
    const time = await page.innerText("time");
    if (/^[1-6]\/6 finished$/.test(time)) {
      if (solo) {
        assert.ok(first, "Round ended without counting down");
        assert.ok(remaining <= 1, "Round ended early with a racer still on the course");
        const cards = await page.locator("#standings article").allInnerTexts();
        assert.match(cards[0], /Missed/);
        const finish = Number(cards.join(" ").match(/#1 (\d+\.\d{3})s/)?.[1]);
        assert.ok(Math.abs(first - finish) <= 1, "Countdown must match the first finish");
      }
      console.log(await page.innerText("#inspectTerrain"), { elapsed, first, remaining, time });
      await page.clock.resume();
      return;
    }
    if (time.startsWith("↑")) {
      assert.equal(first, undefined, "Clock resumed counting up after the first finish");
      const value = Number(time.match(/^↑ (\d+)s$/)?.[1]);
      assert.ok(value > elapsed, time);
      elapsed = value;
    } else if (time.startsWith("↓")) {
      const value = Number(time.match(/^↓ (\d+)s$/)?.[1]);
      if (!first) {
        assert.ok(elapsed > 0, "Clock did not count up before the first finish");
        first = value;
        assert.ok(Math.abs(first - elapsed) <= 2, "Clock changed at the wrong time");
      }
      assert.ok(value < (remaining ?? Infinity), time);
      remaining = value;
    } else assert.match(time, /^Ready [12]$/);
    for (let frame = 0; frame < 10; frame++) await page.clock.fastForward(100);
  }
  assert.fail("Round never ended\n" + (await page.innerText("main")));
}

// Reproduce an edit followed by refresh before change/blur. A lobby already
// open in another tab must not overwrite the inspector with an older value.
async function demoControls() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const phone = await context.newPage();
  const lobby = await context.newPage();
  const url = new URL(site);
  url.searchParams.set("portrait", "");
  url.searchParams.set("online", "");
  await lobby.goto(url.href);
  await lobby.click("#devPanel summary");
  url.searchParams.set("action", "demo");
  await phone.goto(url.href);
  function controls(phone) {
    const field = phone.locator("#terrainSeedControls input[type=number]");
    const lock = phone.locator("#terrainSeedControls input[type=checkbox]");
    const restart = phone.getByRole("button", { name: "Restart demo" });
    const inspect = async () => {
      await phone.tap("#inspectTerrain");
      const seed = Number(await phone.innerText("#terrainMapSeed"));
      const field = generateTerrain(seed, bank, gap);
      assert.equal(
        await phone.innerText("#terrainId"),
        terrainReceipt(field).id,
        "Demo rebuilt the wrong field",
      );
      const land = field.landscape;
      assert.ok(land, "A fresh Demo must use the current landscape");
      const inspector = phone.locator("#terrainInspector");
      assert.match(await inspector.innerText(), /Lake width/i);
      assert.doesNotMatch(await inspector.innerText(), /upper pier|creek/i);
      assert.equal(
        await phone.innerText("#terrainRiver"),
        `${land.lake.right - land.lake.left} units`,
      );
      assert.equal(await phone.innerText("#terrainCreek"), `${land.start.y - land.finish.y} units`);
      assert.equal(
        await phone.innerText("#terrainOffset"),
        land.challenges.map((c) => c.kind).join(" → "),
      );
      return seed;
    };
    return { field, lock, restart, inspect };
  }
  const { field, lock, restart, inspect } = controls(phone);
  await inspect();
  await field.fill("1000");
  await lock.check();
  await field.fill("1001");
  await phone.reload();
  assert.equal(await inspect(), 1001, "Refresh must retain the focused seed edit");
  await lock.uncheck();
  await lobby.bringToFront();
  const stale = lobby.locator("#devPanel .map-seed-settings input[type=number]");
  await stale.fill("1");
  await phone.bringToFront();
  await field.fill("123456");
  await lock.check();
  await restart.tap();
  assert.equal(await inspect(), 123456);
  assert.ok(await stale.evaluate((el) => el === document.activeElement));
  await lobby.bringToFront();
  await lobby.click("#demo");
  await lobby.click("#inspectTerrain");
  assert.equal(await lobby.innerText("#terrainMapSeed"), "123456");
  assert.ok(await lobby.locator("#terrainSeedControls input[type=checkbox]").isChecked());
  await lobby.close();
  await lock.uncheck();
  await field.fill(String(mapSeedCount));
  await restart.tap();
  assert.ok(await field.isVisible(), "Invalid seed cannot restart Demo");
  await field.fill("0");
  await restart.tap();
  assert.equal(await inspect(), 0);
  assert.equal(await field.inputValue(), "", "A restart consumes the one-shot seed");
  await restart.tap();
  assert.notEqual(await inspect(), 0, "Blank unlocked restart must draw a fresh seed");
  // Photo 1. Repeat the actual landscape restart and verify geometry,
  // including the same seed after intervening maps.
  // Chromium refuses to resize a fullscreen window. Keep the same profile
  // and open the landscape viewport before the game requests fullscreen.
  await phone.close();
  const wide = await context.newPage();
  await wide.setViewportSize({ width: 804, height: 368 });
  url.searchParams.delete("portrait");
  await wide.goto(url.href);
  const landscape = controls(wide);
  await landscape.inspect();
  for (const seed of [1, 2, 8, 1]) {
    await landscape.field.fill(String(seed));
    await landscape.restart.tap();
    assert.equal(await landscape.inspect(), seed);
    assert.equal(await landscape.field.inputValue(), "");
  }
  await context.close();
}

try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  const build = await page.request.get(new URL("build.json?verify=" + Date.now(), site).href);
  assert.ok(build.ok());
  const { sha, courseGeneration } = await build.json();
  assert.equal(courseGeneration, 11);
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  site.searchParams.set("rev", sha);
  await demoControls();
  await page.clock.install();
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
  replay.hash =
    "race=" +
    courseGeneration +
    "." +
    encodeURIComponent(JSON.stringify([77881, null, [], false, 0]));
  await page.goto(replay.href);
  assert.equal(await inspect(), 77881);
  assert.equal(await page.getByRole("button", { name: "Restart demo" }).count(), 0);
  await close();
  const maximum = mapSeedCount - 1;
  const seen = [77881];
  const preview = page.locator("#nextMapSeed");
  const planned = async () => {
    await preview.waitFor({ state: "visible", timeout: 3000 });
    const label = await preview.innerText();
    assert.match(label, /^Next seed [0-9]+$/);
    return Number(label.split(" ").at(-1));
  };
  for (let round = 1; round <= 6; round++) {
    const before = await draws();
    await playRound(page, true);
    await page.locator("#courseName").waitFor();
    assert.equal(await page.innerText("#go"), round === 6 ? "Rematch" : "Next round");
    const locked = [1, 4, 5].includes(round);
    assert.equal(
      await draws(),
      before + Number(!locked),
      "Choose the next map when the race ends, including the rematch",
    );
    const next = await planned();
    assert.equal(await inspect(), seen.at(-1), "Results still describe the completed map");
    if (round === 1) assert.equal(next, 0, "Locked zero must survive replay");
    if (round === 2) assert.equal(next, 25134, "An unlocked draft cannot override a fresh draw");
    if (round === 3) {
      await editor.locator(field).fill(String(maximum));
      await editor.locator(lock).check();
    }
    if (round === 4 || round === 5) assert.equal(next, maximum, "Keep the locked map at results");
    if (round === 5) {
      await editor.locator(lock).uncheck();
    }
    await close();
    const chosen = await planned();
    if (round === 3) assert.equal(chosen, maximum, "Lock changes at results must apply");
    else if (round === 5) assert.notEqual(chosen, maximum, "Unlocking must draw a fresh map");
    else assert.equal(chosen, next);
    if (round !== 4) assert.ok(!seen.includes(chosen), "Repeated an unlocked round seed");
    const after = await draws();
    await page.click("#go");
    const seed = await inspect();
    assert.equal(seed, chosen);
    assert.equal(await draws(), after, "Advancing must not reroll the announced map");
    if (round === 1) {
      await editor.locator(lock).uncheck();
      assert.equal(await editor.locator(field).inputValue(), "");
      await editor.locator(field).fill("0");
      await page.evaluate(() => {
        window.numbers = [77881, 0, 10741, 25134];
      });
    } else if (round === 2) {
      assert.equal(await editor.locator(field).inputValue(), "");
    }
    seen.push(seed);
    await close();
  }
  assert.doesNotMatch(await page.innerText("[role=status]"), /layout does not fit|Shared course/);
  assert.equal(await draws(), 4, "Draw once per unlocked result including the unlock and rematch");
  await inspect();
  await editor.getByText("Lock current seed").click();
  await close();
  await page.goto(site.href);
  await page.click("#soloRace");
  assert.equal(await inspect(), seen.at(-1), "Lock current must survive a fresh match");
  assert.equal(await draws(), 0);
  const demo = new URL(replay);
  demo.searchParams.set("action", "demo");
  demo.hash =
    "race=8." +
    encodeURIComponent(
      JSON.stringify([294336, null, [["fixed tiny triggered bell", 228, 84]], true, 0]),
    );
  await page.goto(demo.href);
  await page.locator("time").filter({ hasText: "Ready" }).waitFor();
  assert.equal(await inspect(), 294336);
  assert.equal(
    await page.innerText("#terrainId"),
    terrainReceipt(generateTerrain(294336, bank, gap, undefined, true, 8)).id,
    "Replay must retain the explicit switch course, even if a fallback also uses a switch",
  );
  await close();
  assert.match(await page.innerText("#raceGoal"), /switch/i, "Demo must honor explicit objectives");
  assert.equal(await draws(), 0);
  // Exercise automatic results on a current generated course. The legacy
  // replay checks above concern its saved layout and objectives.
  await inspect();
  await editor.locator(field).fill("1001");
  await page.getByRole("button", { name: "Restart demo" }).click();
  assert.equal(await inspect(), 1001, "Explicit restart must supersede the launch link");
  await close();
  await playRound(page, false);
  await inspect();
  await editor.locator(field).fill("1002");
  // Let Demo's four-second auto-advance expire while the viewer is editing.
  await page.clock.fastForward(4200);
  assert.ok(await editor.isVisible());
  await page.getByRole("button", { name: "Restart demo" }).click();
  await page.locator("header strong").filter({ hasText: "Round 1/6" }).waitFor();
  assert.equal(await inspect(), 1002, "Restart must supersede the automatic next round");
  assert.equal(
    await page.innerText("#terrainId"),
    terrainReceipt(generateTerrain(1002, bank, gap)).id,
  );
  assert.ok(await editor.locator(lock).isChecked());
  for (const card of await page.locator("#standings article").allInnerTexts()) {
    assert.match(card, /Used 0\/3/);
    assert.doesNotMatch(card, /★|\bpts?\b|points|maker|Missed|#1 /i);
  }
  await close();
  await page.getByText("Exit demo", { exact: true }).click();
  await page.click("#demo");
  assert.equal(await inspect(), 1002, "The new lock must survive exit and re-entry");
  console.log(sha, "six rounds and rematch with replay, lock, manual and repeated draws", seen);
} finally {
  await browser.close();
  await server?.close();
}

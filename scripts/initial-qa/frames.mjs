import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { preview } from "vite";

// Start Vite before Playwright as in the original capture.

import { chromium } from "playwright";

// Only the room selection is pinned. Native browser frames and UI stay live throughout.
const [out, study, roomArg = "8942", urlArg] = process.argv.slice(2);
const room = Number(roomArg);
const expected = JSON.parse(gunzipSync(readFileSync(join(study, room + ".json.gz"))));
assert.equal(expected.room, room);
assert.equal(expected.rows.length, 6);
const srv = urlArg
  ? null
  : await preview({
      preview: { host: "127.0.0.1", port: 4547, strictPort: true },
      logLevel: "error",
    });
const url = urlArg ?? srv.resolvedUrls.local[0];
const build = await (await fetch(new URL("build.json", url))).json();
assert.equal(build.sha, execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim());
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const devices = [
  ["desktop", 1600, 900],
  ["phone", 740, 360],
];
async function take([device, width, height]) {
  const dir = join(out, device);
  mkdirSync(dir, { recursive: true });
  const phone = device === "phone";
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: phone,
    isMobile: phone,
    deviceScaleFactor: 1,
  });
  const rec = {
    build,
    device,
    width,
    height,
    room,
    rounds: [],
    errors: [],
    shots: [],
  };
  const save = () => writeFileSync(join(dir, "frames.json"), JSON.stringify(rec, null, 2));
  page.on("pageerror", (e) => {
    rec.errors.push(e.message);
    save();
  });
  await page.goto(url);
  await page.waitForSelector("#demo");
  assert.match(await page.innerText("#devPanel summary"), /Timers off/);
  assert.equal(await page.locator("#itemSharing").inputValue(), "all");
  await page.evaluate((room) => {
    const random = Math.random;
    Math.random = () => {
      Math.random = random;
      return room / 65536;
    };
    document.querySelector("#demo").click();
    if (Math.random !== random) throw Error("Room draw absent");
    // Estimate screenshot windows from public GO text and elapsed browser frames.
    // Never step, throttle, replace or pause the game clock.
    const timer = document.querySelector("time");
    const readout = { round: -1, t: 0 };
    globalThis.observer = readout;
    let prev,
      nowGO = false;
    function listen(now) {
      if (timer.textContent === "GO!" && !nowGO) {
        readout.t = 0;
        readout.round++;
      } else if (prev) readout.t += Math.min(100, now - prev) * 0.12;
      nowGO = timer.textContent === "GO!";
      prev = now;
      requestAnimationFrame(listen);
    }
    requestAnimationFrame(listen);
  }, room);
  assert.equal(await page.locator("#rotateDevice[open]").count(), 0);
  for (const [i, row] of expected.rows.entries()) {
    const alignment = [0, 92, 116][(room + i) % 3];
    await page.waitForFunction((i) => observer.round >= i, i, {
      timeout: 160000,
    });
    const launch = Math.min(...row.racers.map((p) => p.route[0][0]));
    const arrivals = Math.min(...row.racers.map((p) => p.climbs[0].tick));
    const roof = Math.min(...row.racers.map((p) => p.roof.tick));
    const stages =
      i > 2
        ? []
        : [
            ["approach", launch - 165],
            ["bank", launch - 25],
            ["rise", launch + 55],
            ["arrival", arrivals - 59],
            ["arrival", arrivals - 38],
            ["crowd", arrivals - 16],
            ["crowd", arrivals],
            ["crowd", arrivals + 18],
            ["transfer", arrivals + 39],
            ["transfer", arrivals + 65],
            ["transfer", arrivals + 112],
            ["next", arrivals + 205],
            ["arch", arrivals + 438],
            ["arch", arrivals + 560],
            ["arch", arrivals + 690],
            ["roof", roof - 155],
            ["roof", roof - 60],
            ["roof", roof + 12],
            ["flag", roof + 95],
            ["flag", roof + 144],
          ];
    for (const [stage, target] of stages) {
      await page.waitForFunction((t) => observer.t >= t, target, {
        timeout: 90000,
      });
      const a = await page.evaluate(() => ({
        ...observer,
        clock: document.querySelector("time").textContent,
      }));
      assert.equal(a.round, i);
      assert.equal(a.clock, "Untimed");
      const file = "r" + (i + 1) + "-d" + alignment + "-" + target + "-" + stage + ".png";
      const bytes = await page.screenshot({
        path: join(dir, file),
        type: "png",
      });
      const b = await page.evaluate(() => observer.t);
      assert.equal(bytes.readUInt32BE(16), width);
      assert.equal(bytes.readUInt32BE(20), height);
      rec.shots.push({
        file,
        approximateTicks: [Math.floor(a.t), Math.ceil(b)],
        sha256: createHash("sha256").update(bytes).digest("hex"),
      });
      save();
    }
    await page
      .locator("#courseName")
      .filter({ hasText: "Course " + (i + 1) + " of " + (i + 1) })
      .waitFor({ timeout: 160000 });
    const cards = await page.locator("section article").allInnerTexts();
    const finishes = cards.map((c) => Math.round(120 * Number(c.match(/#\d+ ([\d.]+)s/)?.[1])));
    const points = cards.map((c) => Number(c.match(/\/ ([+-]?\d+)$/)?.[1]));
    const totals = cards.map((c) => Number(c.match(/(-?\d+) total/)?.[1]));
    rec.rounds.push({ i, alignment, finishes, points, totals });
    save();
    assert.deepEqual(
      finishes,
      row.racers.map((r) => r.finish),
    );
    assert.deepEqual(points, row.scores);
    assert.deepEqual(totals, row.totals);
    console.log(device, i, alignment, "verified", rec.shots.length);
  }
  assert.deepEqual(rec.errors, []);
  await page.close();
}
try {
  await Promise.all(devices.map(take));
} finally {
  await browser.close();
  await srv?.close();
}

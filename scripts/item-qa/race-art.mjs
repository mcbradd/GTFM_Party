// Run node scripts/race-sample.mjs art 100 first. Count first effects per
// racer (used), not offers or builds. Include all ties in the top decile.
import { readFileSync } from "node:fs";

// Keep the original file reader first in the archived observer.

import assert from "node:assert/strict";
import { chromium } from "playwright";
import { runtime } from "./catalog.mjs";

const races = readFileSync("test-results/races/art/races.jsonl", "utf8")
  .trim()
  .split("\n")
  .map(JSON.parse);
assert.equal(races.length, 100);
const used = races.flatMap((r) => r.racers.flatMap((p) => p.used));
const counts = Object.entries(Object.groupBy(used, (x) => x))
  .map(([name, uses]) => [name, uses.length])
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
const cutoff = counts[Math.ceil(counts.length / 10) - 1][1];
const top = counts.filter(([, n]) => n >= cutoff);
console.log({ phrases: counts.length, top });
const g = await runtime();
const browser = await chromium.launch();
try {
  await g.server.listen();
  const page = await browser.newPage();
  const origin = g.server.resolvedUrls.local[0];
  await page.route(origin, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: "<style>body{background:#a1d4e0;margin:0}canvas{display:block}</style>",
    }),
  );
  await page.goto(origin);
  const checks = await page.evaluate(
    async (models) => {
      const { painter } = await import("/src/games/edition/draw.ts");
      const { equipment } = await import("/src/games/edition/illustrations/equipment.ts");
      const sheet = document.createElement("canvas"),
        canvas = document.createElement("canvas");
      document.body.append(sheet);
      sheet.width = 960;
      sheet.height = Math.ceil(models.length / 4) * 125;
      canvas.width = canvas.height = 88;
      const out = sheet.getContext("2d"),
        c = canvas.getContext("2d"),
        draw = painter(c);
      draw.racePixels();
      const checks = [];
      for (const [i, p] of models.entries()) {
        const x = 240 * (i % 4),
          y = Math.floor(i / 4) * 125;
        const frames = [];
        for (const [j, time] of [0, 213, 0, 213].entries()) {
          c.clearRect(0, 0, 88, 88);
          c.save();
          c.translate(44, 44);
          if (j < 2) draw.object(p, { x: 0, y: 0 }, 0, time);
          else if (!equipment(c, p.word, time, "#ed5037", true))
            throw Error("Missing active art for " + p.word);
          c.restore();
          frames.push(canvas.toDataURL());
          out.drawImage(canvas, x + 55 * j - 5, y);
        }
        out.font = "14px system-ui";
        out.fillStyle = "#162d3a";
        out.fillText(p.name, x + 62, y + 107);
        checks.push(frames);
      }
      return [0, 1, 2, 3].map((i) => [
        new Set(checks.map((row) => row[i])).size,
        checks.filter((row) => row[i] === row[i ^ 1]).length,
      ]);
    },
    top.map(([name]) => g.crossingPiece(name)),
  );
  await page.locator("canvas").screenshot({ path: "test-results/races/art/tools.png" });
  console.log(checks);
  for (const [unique, still] of checks) {
    assert.equal(unique, top.length);
    assert.equal(still, 0);
  }
} finally {
  await browser.close();
  await g.server.close();
}

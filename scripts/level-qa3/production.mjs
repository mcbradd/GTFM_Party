// After npm run build, run node scripts/level-qa3/production.mjs UI_RECEIPT_DIR ROOM
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { preview } from "vite";

// Leave production JS, timer and play clock unchanged. Pin one room draw. The score
// export rounds to 1 ms, well below the 8.33 ms step, so round-trip it.
const seed = Number(process.argv[3]);
assert([46812, 22377].includes(seed));
const dir = `${process.argv[2]}/${seed}`;
mkdirSync(dir, { recursive: true });
const srv = await preview({
  preview: { port: seed === 46812 ? 4547 : 4548, strictPort: true },
  logLevel: "error",
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ permissions: ["clipboard-read", "clipboard-write"] });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const url = srv.resolvedUrls.local[0];
  const revision = await (await fetch(new URL("build.json", url))).json();
  const results = { revision, seconds: 45, rounds: [], errors };
  await page.goto(url);
  await page.locator("#devPanel summary").click();
  await page.getByRole("switch", { name: "Race timer" }).check();
  assert.match(await page.innerText("#devPanel summary"), /Race 45s/);
  await page.evaluate((seed) => {
    const old = Math.random;
    Math.random = () => {
      Math.random = old;
      return seed / 65536;
    };
    document.querySelector("#demo").click();
    if (Math.random !== old) throw Error("No room seed request");
  }, seed);
  async function copy(name) {
    await page.getByRole("button", { name, exact: true }).click();
    await page
      .getByRole("button", {
        name: name === "Copy course" ? "Copied!" : "Match copied",
        exact: true,
      })
      .waitFor();
    return page.evaluate(() => navigator.clipboard.readText());
  }
  const totals = Array(6).fill(0);
  for (let maker = 0; maker < 6; maker++) {
    await page
      .locator("#courseName")
      .filter({ hasText: `Course ${maker + 1} of ${maker + 1}` })
      .waitFor({ state: "visible", timeout: 125000 });
    const cards = await page.locator("section article").allInnerTexts();
    assert.equal(cards.length, 6);
    const hash = new URL(await copy("Copy course")).hash;
    const layout = JSON.parse(decodeURIComponent(hash.split(".").slice(1).join(".")));
    if (!maker) results.roomSeed = layout[0] / 6;
    assert.equal(layout[0], seed * 6 + maker);
    const finishes = cards.map((card) => {
      const seconds = card.match(/#\d+ ([\d.]+)s/)?.[1];
      if (!seconds) {
        assert.match(card, /Missed/);
        return null;
      }
      const n = Math.round(Number(seconds) * 120);
      assert(n > 0 && n <= 5400);
      assert.equal((n * Math.fround(1 / 120)).toFixed(3), seconds);
      return n;
    });
    const points = finishes.map((t, i) => {
      const d =
        (t === null ? 0 : finishes.filter((other) => other === null || t < other).length) +
        (i === maker ? (t === null ? -5 : 1) : 0);
      totals[i] += d;
      assert.equal(+cards[i].match(/\/ ([+-]?\d+)$/)?.[1], d);
      assert.equal(+cards[i].match(/(-?\d+) total/)?.[1], totals[i]);
      return d;
    });
    results.rounds.push({ maker, layout, hash, finishes, points, totals: totals.slice(), cards });
    if (maker === 5) results.match = await copy("Copy match");
    writeFileSync(`${dir}/production.json`, JSON.stringify(results, null, 2));
    console.log(revision.sha, results.roomSeed, maker, finishes, points);
    if (maker < 5) await page.click("#go");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await srv.close();
}

import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { chromium } from "playwright";

const site = new URL(process.env.LIVE_URL || "https://mcbradd.github.io/GTFM_Party/");
const response = await fetch(new URL("build.json?run=" + Date.now(), site), {
  signal: AbortSignal.timeout(15000),
});
assert.ok(response.ok, "Unable to read published build");
const { sha } = await response.json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA, "Unexpected live build");
site.searchParams.set("rev", sha);
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const totals = Array(6).fill(0);
const courses = [
  ["red apple", 135, 230],
  ["fixed tiny triggered bell", 191, 246],
  ["light-blue juice box", 440, 263],
  ["fixed tiny triggered drum", 191, 246],
  ["yellow apple", 510, 263],
  ["water bottle", 455, 193],
];

async function client() {
  const page = await browser.newPage({ viewport: { width: 1120, height: 680 } });
  page.setDefaultTimeout(30000);
  page.on("pageerror", (e) => errors.push(e.message));
  // Isolate clipboard writes so concurrent players cannot read each other's exports.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.lastCopy = text;
        },
      },
    });
  });
  await page.goto(site.href);
  return page;
}
async function copy(page, name) {
  await page.evaluate(() => {
    window.lastCopy = undefined;
  });
  await page.getByRole("button", { name, exact: true }).click();
  await page.waitForFunction(() => !!window.lastCopy);
  return page.evaluate(() => window.lastCopy);
}
function agree(values, message) {
  for (const v of values) assert.deepEqual(v, values[0], message);
  return values[0];
}

try {
  console.log("Six automated online clients on", sha);
  const pages = await Promise.all(courses.map(client));
  const host = pages[0];
  await host.getByRole("button", { name: "Host a match" }).click();
  await host.waitForFunction(() =>
    document.querySelector("#raceRoom output").textContent.includes("Share code"),
  );
  const code = (await host.innerText("#raceRoom output")).split(" ")[2];
  await Promise.all(
    pages.slice(1).map(async (p) => {
      await p.getByLabel("Room code").fill(code);
      await p.getByRole("button", { name: "Join", exact: true }).click();
    }),
  );
  const seats = [];
  for (const p of pages) {
    await p.locator("#raceRoom").waitFor({ state: "hidden" });
    const id = Number((await p.innerText("h1")).match(/P([1-6])$/)?.[1]);
    assert.ok(id && !seats[id - 1], "Missing or duplicate online seat");
    seats[id - 1] = p;
  }
  const all = (fn) => Promise.all(seats.map(fn));
  const records = [];
  for (const [i, [phrase, x, y]] of courses.entries()) {
    console.log("Maker", i + 1, phrase);
    const maker = seats[i];
    const device = phrase.includes("triggered");
    await maker.getByLabel("Course piece", { exact: true }).fill(phrase);
    const canvas = maker.locator("#worldView");
    const box = await maker.locator(".arena").boundingBox();
    await canvas.click({
      position: { x: box.x + (box.width * x) / 1000, y: box.y + (box.height * y) / 480 },
    });
    await maker.click(device ? "#switchRule" : "#snackRule", { timeout: 4000 });
    await all((p) =>
      p.waitForFunction(
        (task) => document.querySelector("#raceGoal").textContent.includes(task),
        device ? "Use a switch" : "Collect",
      ),
    );
    await maker.click("#go");
    await all(async (p, j) => {
      await p.waitForFunction(() => document.querySelector("time").innerText.includes("Ready"));
      if (i === 0) {
        await p.waitForFunction(() => document.querySelector("time").innerText.includes("GO"));
        await p.waitForFunction(() => document.querySelector("#raceGoal").textContent.includes("0/1"));
        if (j % 2 === 0) await p.keyboard.press("e", { delay: 80 });
        return;
      }
      if (device) {
        await p.waitForFunction(() => document.querySelector("time").innerText.includes("GO"));
        await p.keyboard.press("e", { delay: 80 });
      }
      await p.keyboard.down("d");
    });
    if (i === 0) {
      // Verify independent credit while half the field still has no input.
      await all((p) =>
        p.waitForFunction(
          () => {
            const cards = [...document.querySelectorAll("section article")];
            return cards.length === 6 && cards.every((card, j) =>
              card.innerText.includes(j % 2 === 0 ? "Flag" : "0/1"),
            );
          },
          undefined,
          { timeout: 4000 },
        ),
      );
      await all(async (p, j) => {
        if (j % 2) await p.keyboard.down("w");
        try {
          await p.waitForFunction(
            () => document.querySelector("#raceGoal").textContent.includes("Reach the red flag"),
            undefined,
            { timeout: 4000 },
          );
        } catch (error) {
          console.error("P" + (j + 1), await p.innerText("#raceGoal"), await p.innerText("section"));
          throw error;
        } finally {
          if (j % 2) await p.keyboard.up("w");
        }
      });
      await all((p) => p.keyboard.down("d"));
    }
    // P6's raised bottle defeats a straight run. Rivals jump while the maker
    // uses the same grounded strategy that succeeded in earlier rounds.
    if (i === 5) {
      await host.waitForFunction(() => document.querySelector("time").innerText.includes("GO"));
      await host.waitForTimeout(750);
      await all((p, j) => (j === i ? undefined : p.keyboard.press("w", { delay: 80 })));
    }
    await all(async (p, j) => {
      await p.locator("#courseName").waitFor({ state: "visible", timeout: 45000 });
      await p.keyboard.up("d");

      const title = await p.innerText("header strong");
      assert.ok(
        title.includes(
          i === 5
            ? "Final scores"
            : j === i + 1
              ? "You build next"
              : "P" + (i + 2) + " builds next",
        ),
        title,
      );
    });
    const link = agree(await all((p) => copy(p, "Copy course")), "Course disagreement");
    const layout = JSON.parse(decodeURIComponent(new URL(link).hash.split(".").slice(1).join(".")));
    assert.ok(
      layout[3].some(([name]) => name === phrase),
      "Missing maker object: " + phrase + JSON.stringify(layout[3]),
    );
    const cards = agree(
      await all((p) => p.locator("section article").allInnerTexts()),
      "Scoreboard disagreement",
    );
    assert.equal(cards.length, 6);
    const times = cards.map((card) => Number(card.match(/#\d+ ([\d.]+)s/)?.[1] ?? Infinity));
    assert.equal(times.filter(Number.isFinite).length, i === 5 ? 5 : 6, cards.join(" "));
    if (i === 5) assert.match(cards[i], /Missed drink 0\/1/);
    const points = times.map((t, j) => {
      const won = times.filter((other) => other > t).length;
      const delta = won + (i === j ? (Number.isFinite(t) ? 1 : -5) : 0);
      totals[j] += delta;
      assert.equal(Number(cards[j].match(/\/ ([+-]?\d+)$/)?.[1]), delta, cards[j]);
      assert.equal(Number(cards[j].match(/(-?\d+) total/)?.[1]), totals[j], cards[j]);
      return delta;
    });
    records.push(points);
    console.log("Points", points);
    if (i < 5) await host.click("#go");
  }
  const report = agree(await all((p) => copy(p, "Copy match")), "Export disagreement");
  assert.ok(report.startsWith("GTFM_Party " + sha.slice(0, 7)));
  assert.ok(report.endsWith("| Total | " + totals.join(" | ") + " |"));
  const rows = report.split("\n").filter((line) => line.startsWith("| P"));
  assert.deepEqual(
    rows.map((row) => Array.from(row.matchAll(/\(([+-]?\d+)\)/g), (m) => Number(m[1]))),
    records,
  );
  await host.getByRole("button", { name: "Rematch" }).click();
  await all((p) =>
    p.waitForFunction(() =>
      document.querySelector("header strong").innerText.includes("P1 builds"),
    ),
  );
  assert.deepEqual(errors, []);
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      "### Six automated clients · " +
        sha +
        "\n\n" +
        report +
        "\n\nP1, P3 and P5 activated the raised apple from the ground. P2, P4 and P6 still needed it, then jumped to collect it. All six finished." +
        "\n\nAll six courses, scores, maker handoffs and rematch agreed.\n",
    );
} finally {
  await browser.close();
}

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
site.searchParams.set("portrait", "");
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

async function buildCrossing(p, phrase) {
  await p.waitForFunction(
    () => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
      const field = rect("#worldView");
      const bar = rect("#crossing");
      const keyboard = rect(".item-keys");
      return (
        field.top === 0 &&
        field.width === innerWidth &&
        field.bottom === bar.top &&
        bar.bottom === keyboard.top &&
        keyboard.height > 0 &&
        [".touch-move", ".touch-act"].every((selector) => {
          const gap = bar.top - rect(selector).bottom;
          return gap >= 0 && gap <= 12;
        })
      );
    },
    undefined,
    { timeout: 3000 },
  );
  for (const key of [...phrase, "Enter"]) await p.tap('[data-letter="' + key + '"]');
  await p.waitForFunction(() =>
    document.querySelector("[role=status]").textContent.includes("builds left"),
  );
}

// Use distinct fingers so a jump never releases the running direction.
async function controls(page) {
  const session = await page.context().newCDPSession(page);
  const fingers = new Map();
  async function down(key) {
    const pad = { a: [0.16, 0.5], d: [0.84, 0.5], s: [0.5, 0.84] }[key];
    const target = pad ? ".touch-move" : key === "w" ? '[data-key="KeyW"]' : '[data-key="KeyE"]';
    // GO appears before the first physics step assigns a nearby action.
    const box = await page
      .locator(pad ? target : target + ":enabled")
      .boundingBox({ timeout: 4000 });
    assert.ok(box, "Missing control " + key);
    const [x, y] = pad || [0.5, 0.5];
    fingers.set(key, { id: pad ? 1 : 2, x: box.x + x * box.width, y: box.y + y * box.height });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [...fingers.values()],
    });
  }
  async function up(key) {
    if (!fingers.has(key)) return;
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [fingers.get(key)],
    });
    fingers.delete(key);
  }
  async function press(key, { delay }) {
    await down(key);
    await page.waitForTimeout(delay);
    await up(key);
  }
  return { down, up, press };
}

async function client() {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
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
  page.controls = await controls(page);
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
    assert.equal(await maker.locator("#route").count(), 0);
    const device = phrase.includes("triggered");
    const field = maker.getByLabel("Course piece", { exact: true });
    for (const [index, key] of [...phrase, "Enter"].entries()) {
      if (index === 3) {
        // A missed key must not dismiss the preview or overwrite the draft.
        const board = await maker.locator(".item-keys").boundingBox();
        await maker.mouse.click(board.x + 1, board.y + 20);
        assert.ok(
          await field.evaluate((input) => document.activeElement === input),
          "Keyboard gap lost focus",
        );
        await field.blur();
      }
      await maker.tap('[data-letter="' + (key === " " ? "Space" : key) + '"]');
      assert.equal(await field.inputValue(), phrase.slice(0, index + 1));
    }
    const canvas = maker.locator("#worldView");
    const box = await maker.locator(".arena").boundingBox();
    await canvas.tap({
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
      if (i !== 1 || j !== 5) await buildCrossing(p, j % 2 ? "bridge" : "plank");
      if (i === 0) {
        await p.waitForFunction(() => document.querySelector("time").innerText.includes("GO"));
        await p.waitForFunction(() =>
          document.querySelector("#raceGoal").textContent.includes("0/1"),
        );
        if (j % 2 === 0) await p.controls.press("e", { delay: 80 });
        return;
      }
      if (device) {
        await p.waitForFunction(() => document.querySelector("time").innerText.includes("GO"));
        await p.controls.press("e", { delay: 80 });
      }
      await p.controls.down("d");
    });
    if (i === 0) {
      // Verify independent credit while half the field still has no input.
      await all((p) =>
        p.waitForFunction(
          () => {
            const cards = [...document.querySelectorAll("section article")];
            return (
              cards.length === 6 &&
              cards.every((card, j) => card.innerText.includes(j % 2 === 0 ? "Flag" : "0/1"))
            );
          },
          undefined,
          { timeout: 4000 },
        ),
      );
      await all(async (p, j) => {
        const collected = () =>
          document.querySelector("#raceGoal").textContent.includes("Reach the red flag");
        try {
          if (j % 2) {
            // Jump is edge-triggered. Allow a full flight and confirmation,
            // then release and retry once if the HUD still asks for a snack.
            await p.controls.down("w");
            try {
              await p.waitForFunction(collected, undefined, { timeout: 1500 });
              return;
            } catch (error) {
              if (error.name !== "TimeoutError") throw error;
              const goal = await p.innerText("#raceGoal");
              if (goal.includes("Reach the red flag")) return;
              if (!goal.includes("0/1")) throw error;
              console.log("P" + (j + 1), "retrying jump for pickup", goal);
              await p.controls.up("w");
              await p.waitForTimeout(150);
              await p.controls.down("w");
            }
          }
          await p.waitForFunction(collected, undefined, { timeout: j % 2 ? 2200 : 4000 });
        } catch (error) {
          console.error(
            "P" + (j + 1),
            await p.innerText("#raceGoal"),
            await p.innerText("section"),
          );
          throw error;
        } finally {
          if (j % 2) await p.controls.up("w");
        }
      });
      await all((p) => p.controls.down("d"));
    }
    // P6's raised bottle defeats a straight run. Rivals jump while the maker
    // uses the same grounded strategy that succeeded in earlier rounds.
    if (i === 5) {
      await host.waitForFunction(() => document.querySelector("time").innerText.includes("GO"));
      await host.waitForTimeout(750);
      await all((p, j) => (j === i ? undefined : p.controls.press("w", { delay: 80 })));
    }
    // Follow the same direction and distance cue that a player sees.
    await all(async (p, j) => {
      if (i === 5 && i === j) return;
      const hud = p.locator("#raceGoal");
      const waitForLayer = async (name) => {
        await p.waitForFunction(
          (label) => document.querySelector("#raceGoal").textContent.includes(label),
          name,
          { timeout: 3500 },
        );
      };
      try {
        if (i === 1 && j === 5) {
          // The other five bridges cannot carry P6. Jump at the near lip,
          // wade back to the step and build without a reset or lost credit.
          await p.waitForTimeout(575);
          await p.controls.press("w", { delay: 90 });
          await waitForLayer("Jump left to the quay");
          assert.match(await hud.innerText(), /Build your crossing/);
          await p.controls.up("d");
          await p.controls.down("a");
          await p.waitForTimeout(1000);
          await p.controls.press("w", { delay: 90 });
          await p.waitForTimeout(780);
          await p.controls.up("a");
          await buildCrossing(p, "plank");
          await waitForLayer("Reach the red flag");
          assert.doesNotMatch(await hud.innerText(), /Jump left/);
          await p.controls.down("d");
          console.log("P6 recovered from water, kept switch credit and built a crossing");
        }
        let key = "d";
        const until = Date.now() + 23000;
        const sections = new Set();
        let lastJump = 0;
        while (Date.now() < until) {
          const goal = await hud.innerText();
          const distance = Number(goal.match(/[→←] (\d+)/)?.[1]);
          const section = goal.match(/Fallen tree|Rock bluff|Creek/)?.[0];
          if (section) sections.add(section);
          if (goal.includes("↑ Leap") && Date.now() - lastJump > 300) {
            lastJump = Date.now();
            await p.controls.press("w", { delay: 80 });
          }
          // Brake early while moving. If we stop short of the jump cue,
          // take another step toward the flag instead of waiting in place.
          if (goal.includes("↑ Jump") || (key && distance <= 42)) {
            if (key) await p.controls.up(key);
            await p.waitForTimeout(260);
            if ((await hud.innerText()).includes("↑ Jump")) break;
            key = "";
          } else {
            const next = goal.includes("←") ? "a" : "d";
            if (next !== key) {
              if (key) await p.controls.up(key);
              await p.controls.down(next);
              key = next;
            }
          }
          await p.waitForTimeout(25);
        }
        assert.match(await hud.innerText(), /↑ Jump/);
        assert.equal(sections.size, 3);
        if (j === 0) console.log("Route", ...sections);
        for (const layer of ["Sluice", "Wheel deck"]) {
          await p.controls.press("w", { delay: 90 });
          await waitForLayer(layer);
        }
        if (!i) {
          await p.controls.press("s", { delay: 90 });
          await waitForLayer("Sluice");
          await p.controls.press("w", { delay: 90 });
          await waitForLayer("Wheel deck");
        }
        await p.controls.press("w", { delay: 90 });
      } catch (error) {
        console.error("P" + (j + 1), await hud.innerText(), await p.innerText("section"));
        throw error;
      }
    });
    await all(async (p, j) => {
      await p.locator("#courseName").waitFor({ state: "visible", timeout: 45000 });
      await p.controls.up("d");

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
      layout[0] === i && layout[2].length === 1 && layout[2].some(([name]) => name === phrase),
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
        "\n\nP1, P3 and P5 activated the raised apple from the ground. P2, P4 and P6 still needed it, then jumped to collect it. All six created crossings, climbed two layers, dropped one, climbed again and finished." +
        "\n\nP6 missed the unaided jump, climbed out of the water, kept switch credit, built a crossing and finished. Finishers crossed the fallen tree, rock bluff and creek in all six orders. All six courses, scores, maker handoffs and rematch agreed.\n",
    );
} finally {
  await browser.close();
}

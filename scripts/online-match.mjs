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

async function buildCrossing(p, phrase, selection) {
  const input = p.getByLabel("Your crossing");
  if (selection) {
    await input.fill(phrase.slice(0, -1));
    const option = p.getByRole("option", { name: phrase, exact: true });
    const build = p.getByRole("button", { name: "Build", exact: true });
    if (selection === "tap") {
      await option.tap();
      assert.equal(await input.inputValue(), phrase, "Suggestion must stay editable until Build");
      await p.locator(".touch-move").tap();
      assert.equal(await input.inputValue(), phrase, "A field tap must not spend a build");
      await build.tap();
    } else {
      await input.press("ArrowDown");
      assert.equal(await option.getAttribute("aria-selected"), "true");
      await build.click();
    }
  } else {
    await input.fill(phrase);
    await input.press("Enter");
  }
  // In the standard room only a confirmed build clears the field. Other
  // race events can replace the status message before the next frame.
  try {
    await p.waitForFunction(
      () =>
        !document.querySelector("#crossing input").value ||
        document.querySelector("[role=status]").textContent.startsWith("No room"),
      undefined,
      { timeout: 3500 },
    );
    assert.equal(await input.inputValue(), "", "Host rejected " + phrase);
  } catch (error) {
    console.error(phrase, await p.innerText("#raceGoal"), await p.innerText("[role=status]"));
    throw error;
  }
}

async function confirmLift(p) {
  // Contact consumes the balloon automatically. A balloon beside a wall
  // can instead be within reach, with E Lift on this player's card.
  const rising = p.locator("#raceGoal").filter({ hasText: /\bLift [1-9]\d*s\b/ });
  const prompt = p.locator("article.mine small").filter({ hasText: /\bLift\b/ });
  const deadline = Date.now() + 3500;
  await rising.or(prompt).first().waitFor({ timeout: 3500 });
  if (!(await rising.isVisible()) && (await prompt.isVisible())) {
    console.log("Activating nearby balloon", await p.innerText("#raceGoal"));
    await p.keyboard.press("e", { delay: 80 });
  }
  await rising.waitFor({ timeout: Math.max(1, deadline - Date.now()) });
}

async function client(_, index) {
  const page = await browser.newPage({
    viewport: { width: 1120, height: 680 },
    hasTouch: index === 0,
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
    await all(async (p) => assert.equal(await p.innerText("time"), "Untimed"));
    await maker.click("#go");
    await all(async (p, j) => {
      await p.waitForFunction(() => document.querySelector("time").innerText.includes("Ready"));
      if (i === 0 && j < 2) await buildCrossing(p, j ? "bridge" : "plank", j ? "highlight" : "tap");
      else if (i !== 1 || j !== 5) await buildCrossing(p, j % 2 ? "bridge" : "plank");
      if (i === 0) {
        await p.waitForFunction(() => document.querySelector("time").innerText.includes("GO"));
        await p.waitForFunction(() =>
          document.querySelector("#raceGoal").textContent.includes("0/1"),
        );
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
            await p.keyboard.down("w");
            try {
              await p.waitForFunction(collected, undefined, { timeout: 1500 });
              return;
            } catch (error) {
              if (error.name !== "TimeoutError") throw error;
              const goal = await p.innerText("#raceGoal");
              if (goal.includes("Reach the red flag")) return;
              if (!goal.includes("0/1")) throw error;
              console.log("P" + (j + 1), "retrying jump for pickup", goal);
              await p.keyboard.up("w");
              await p.waitForTimeout(150);
              await p.keyboard.down("w");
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
          await p.keyboard.press("w", { delay: 90 });
          await waitForLayer("Jump left to the quay");
          assert.match(await hud.innerText(), /Build your crossing/);
          await p.keyboard.up("d");
          await p.keyboard.down("a");
          await p.waitForTimeout(1000);
          await p.keyboard.press("w", { delay: 90 });
          await p.waitForTimeout(780);
          await p.keyboard.up("a");
          await buildCrossing(p, "plank");
          await waitForLayer("Reach the red flag");
          assert.doesNotMatch(await hud.innerText(), /Jump left/);
          await p.keyboard.down("d");
          console.log("P6 recovered from water, kept switch credit and built a crossing");
        }
        let key = "d";
        const until = Date.now() + 36500;
        let launches = 0;
        let lastBuild = 0;
        let lastJump = 0;
        while (Date.now() < until) {
          const goal = await hud.innerText();
          const distance = Number(goal.match(/[→←] (\d+)/)?.[1]);
          const height = Number(goal.match(/↑ (\d+)/)?.[1] ?? 0);
          // Use visible range and actual lift state. Half the seats take
          // off early, the others stay on the ground until the next bank.
          if (
            height > 20 &&
            distance < (j % 2 ? 2050 : 2480) &&
            !/\bLift [1-9]\d*s\b/.test(goal) &&
            Date.now() - lastBuild > 800 &&
            launches < 6
          ) {
            if (launches === (j % 2 ? 0 : 1)) {
              if (key) await p.keyboard.up(key);
              await buildCrossing(p, "balloon");
              await confirmLift(p);
              if (key) await p.keyboard.down(key);
            } else {
              await p.locator('[data-piece="hot air balloon"]').click({ timeout: 2500 });
              await confirmLift(p);
            }
            lastBuild = Date.now();
            launches++;
          }
          if (goal.includes("↑ Leap") && Date.now() - lastJump > 300) {
            lastJump = Date.now();
            await p.keyboard.press("w", { delay: 80 });
          }
          // Brake early while moving. If we stop short of the jump cue,
          // take another step toward the flag instead of waiting in place.
          if (goal.includes("↑ Jump") || (key && distance <= 42)) {
            if (key) await p.keyboard.up(key);
            await p.waitForTimeout(260);
            if ((await hud.innerText()).includes("↑ Jump")) break;
            key = "";
          } else {
            const next = distance <= 24 ? "" : goal.includes("←") ? "a" : "d";
            if (next !== key) {
              if (key) await p.keyboard.up(key);
              if (next) await p.keyboard.down(next);
              key = next;
            }
          }
          await p.waitForTimeout(25);
        }
        assert.match(await hud.innerText(), /↑ Jump/);
        assert.doesNotMatch(await hud.innerText(), /Use different items/);
        if (j < 2)
          console.log("P" + (j + 1), "reached the upper mill with", launches, "lift requests");
        for (const layer of ["Sluice", "Wheel deck"]) {
          await p.keyboard.press("w", { delay: 90 });
          await waitForLayer(layer);
        }
        if (!i) {
          await p.keyboard.press("s", { delay: 90 });
          await waitForLayer("Sluice");
          await p.keyboard.press("w", { delay: 90 });
          await waitForLayer("Wheel deck");
        }
        await p.keyboard.press("w", { delay: 90 });
      } catch (error) {
        console.error("P" + (j + 1), await hud.innerText(), await p.innerText("section"));
        throw error;
      }
    });
    if (i === 5) {
      await host
        .locator("header strong")
        .filter({ hasText: "5/6 finished" })
        .waitFor({ timeout: 65000 });
      await host.click("#endRace");
      await host.click("#scoreNow button:first-of-type");
    }
    await all(async (p, j) => {
      await p.locator("#courseName").waitFor({ state: "visible", timeout: 65000 });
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
      layout[0] === (parseInt(code, 36) % 65536) * 6 + i &&
        layout[2].length === 1 &&
        layout[2].some(([name]) => name === phrase),
      "Missing maker object: " + phrase + JSON.stringify(layout[3]),
    );
    const cards = agree(
      await all((p) => p.locator("section article").allInnerTexts()),
      "Scoreboard disagreement",
    );
    assert.equal(cards.length, 6);
    const times = cards.map((card) => Number(card.match(/#\d+ ([\d.]+)s/)?.[1] ?? Infinity));
    assert.equal(times.filter(Number.isFinite).length, i === 5 ? 5 : 6, cards.join(" "));
    if (i === 5) assert.match(cards[i], /Missed .*drink 0\/1/);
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
        "\n\nP6 missed the unaided jump, climbed out of the water, kept switch credit, built a crossing and finished. Finishers used at least three different creations on each generated field. All six courses, scores, maker handoffs and rematch agreed.\n",
    );
} finally {
  await browser.close();
}

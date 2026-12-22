import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { chromium } from "playwright";
import { terrainReceipt } from "../src/games/edition/courseInspector.ts";
import {
  currentCourseGeneration, bank,
  gap,
  generateTerrain,
  isCourseProfile,
} from "../src/games/edition/terrain.ts";

const site = new URL(process.env.LIVE_URL || "https://mcbradd.github.io/GTFM_Party/");
async function releaseAt(site) {
  const response = await fetch(new URL("build.json?run=" + Date.now(), site), {
    signal: AbortSignal.timeout(15000),
  });
  assert.ok(response.ok, "Unable to read build at " + site);
  return response.json();
}

const build = await releaseAt(site);
const { product, sha, upstream } = build;
assert.ok(["GTFM_Party", "Chibinauts"].includes(product), "Unknown game product");
assert.equal(build.courseGeneration, currentCourseGeneration, "Unexpected course generator");
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA, "Unexpected live build");
if (process.env.RELEASE_UPSTREAM)
  assert.equal(upstream, process.env.RELEASE_UPSTREAM, "Unexpected upstream build");
site.searchParams.set("rev", sha);
const peerSite = process.env.COURSE_PEER_URL ? new URL(process.env.COURSE_PEER_URL) : undefined;
if (peerSite) {
  const peer = await releaseAt(peerSite);
  assert.notEqual(peer.product, product, "Replay peer must be the other product");
  assert.equal(peer.upstream ?? peer.sha, upstream ?? sha, "Products must share an upstream build");
  assert.equal(peer.courseGeneration, currentCourseGeneration, "Unexpected peer generator");
  peerSite.searchParams.set("rev", peer.sha);
}
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const totals = Array(6).fill(0);
// Maker targets are measured from the actual start deck, in world units.
const courses = [
  ["red apple", 0, 90],
  ["fixed tiny triggered bell", 56, 74],
  ["light-blue juice box", 0, 94],
  ["fixed tiny triggered drum", 56, 74],
  ["yellow apple", 0, 90],
  ["water bottle", 0, 106],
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
      for (let k = 0; k < 10 && await option.getAttribute("aria-selected") !== "true"; k++)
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

const starts = ["equip wheel", "equip sail", "equip bike", "equip skis", "equip shoe", "equip car"];
const gear = ["equip paddle", "equip swimsuit", "equip boat", "equip board", "equip mask", "equip tube"];
const kits = ["equip spring", "equip wing", "equip fan", "equip steps", "equip pole", "equip balloon"];

async function blocked(p, phrase, messages) {
  const input = p.getByLabel("Your crossing");
  await input.fill(phrase);
  await input.press("Enter");
  const status = p.locator("[role=status]");
  for (const message of messages) await status.filter({ hasText: message }).waitFor({ timeout: 3000 });
  assert.equal(await input.inputValue(), phrase);
  await input.fill("");
  await input.blur();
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
  const bundle = page.waitForResponse(r => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.goto(site.href);
  assert((await (await bundle).text()).includes(sha), "Stale game code on device " + (index + 1));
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
async function readTerrain(page) {
  await page.getByRole("button", { name: "Inspect terrain", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Starting terrain" });
  const terrain = await dialog.locator("#terrainId").innerText();
  const seed = await dialog.locator("#terrainMapSeed").innerText();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  assert.equal(terrain.split("-")[1], seed, "Inspector seed disagrees with terrain ID");
  assert.equal(await page.innerText("#inspectTerrain"), "Map seed " + seed);
  return terrain;
}
function agree(values, message) {
  for (const v of values) assert.deepEqual(v, values[0], message);
  return values[0];
}

// A host can see the new maker before a guest receives Next. Wait for
// each client's build frame before opening its starting terrain inspector.
async function inspectBuild(all, round, draws) {
  const ids = await all(async (p) => {
    await p.waitForFunction((n) =>
      document.querySelector("header strong").textContent === "Round " + n + "/6 · P" + n + " builds" &&
      document.querySelector("time").textContent === "Untimed",
      round);
    return readTerrain(p);
  });
  const id = agree(ids, "Starting terrain disagreement");
  const seed = Number(id.split("-")[1]);
  assert.ok(isCourseProfile(seed), id);
  const terrain = generateTerrain(seed, bank, gap);
  assert.equal(id, terrainReceipt(terrain).id, "Published geometry differs from the saved seed");
  assert.ok(!draws.includes(seed), "Repeated unlocked seed " + seed);
  draws.push(seed);
  console.log("All six clients generated", id, "before P" + round + " built");
  return terrain;
}

async function checkReady(page, terrain) {
  await page.waitForFunction(() => document.querySelector("time").innerText.includes("Ready"));
  assert.equal(await page.innerText("#inspectTerrain"), "Seed " + terrain.seed, "Seed changed at Ready");
}

async function connectRoom(creatorOnly) {
  const pages = await Promise.all(courses.map(client));
  const host = pages[0];
  const sharing = host.getByLabel("Items built by racers");
  assert.equal(await sharing.inputValue(), "all");
  if (creatorOnly) {
    await host.click("#devPanel summary");
    await sharing.selectOption({ label: "Creator only" });
    await host.click("#devPanel summary");
  }
  await host.getByRole("button", { name: "Host a match" }).click();
  await host.waitForFunction(() =>
    document.querySelector("#raceRoom output").textContent.includes("Share code"),
  );
  const code = (await host.innerText("#raceRoom output")).split(" ")[2];
  await Promise.all(
    pages.slice(1).map(async (p, index) => {
      // Give every guest a different local lock, including zero. Joining
      // the room must follow P1's draw even on a guest's maker turn.
      const panel = p.locator("#devPanel");
      await panel.locator("summary").click();
      await panel.locator(".map-seed-settings input[type=number]").fill(String(index));
      await panel.locator(".map-seed-settings input[type=checkbox]").check();
      await panel.locator("summary").click();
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
  return { host, seats, all };
}

try {
  console.log("Six automated online clients on", sha);
  const shared = await connectRoom(false);
  const ground = await inspectBuild(shared.all, 1, []);
  // Only the final draft spends words for all six racers.
  const draft = shared.host.getByLabel("Course piece", { exact: true });
  const arena = await shared.host.locator(".arena").boundingBox();
  const clickCourse = (x) => shared.host.locator("#worldView").click({
    position: { x: arena.x + arena.width * x, y: arena.y + arena.height * 0.45 },
  });
  const quay = (ground.start.x + 620) / 1000;
  const place = async (phrase, x = quay) => {
    await draft.fill(phrase);
    await draft.blur();
    await clickCourse(x);
  };
  await place("a chest with a red apple and an apple");
  await shared.host.locator("[role=status]").filter({ hasText: "once in this request" }).waitFor({ timeout: 3000 });
  await place("ladder");
  await shared.host.click("#undo");
  await place("blue ladders");
  await clickCourse(quay);
  await shared.host.click("#removePiece", { timeout: 3000 });
  // The rear 170 units are reserved. Both ladder footprints fit on
  // the forward half of even the narrowest 440-unit starting platform.
  await place("ladder", (ground.start.x + 550) / 1000);
  await place("blue ladders");
  const ladderClaim = "Pip has already created the Ladder";
  await shared.host.locator("[role=status]").filter({ hasText: ladderClaim }).waitFor({ timeout: 3000 });
  await shared.host.click("#undo");
  await shared.host.click("#go");
  await shared.all((p) => checkReady(p, ground));
  await shared.all((p) => p.waitForFunction(() => document.querySelector("time").innerText.includes("GO")));
  await buildCrossing(shared.host, "equip steps");
  await shared.all((p) => blocked(p, "ladder", ["Pip has already created the Steps"]));
  console.log("Undo and Remove freed the ladder. The race build blocked its maker and five rivals");
  await buildCrossing(shared.seats[1], "rocket boots");
  for (const phrase of ["jet belt", "jump jets", "jet shoes", "rocket skates", "shoes"])
    await blocked(shared.seats[3], phrase, ["Tack has already created the Rocket boots"]);
  console.log("Rocket boots blocked both propulsion and footwear across clients");
  await buildCrossing(shared.seats[2], "speedboat");
  await buildCrossing(shared.seats[4], "climbing rope");
  await blocked(shared.seats[3], "kayak", ["Pearl has already created the Speedboat"]);
  await buildCrossing(shared.seats[0], "equip fan");
  await buildCrossing(shared.seats[0], "equip pump");
  await shared.all(async (p) => {
    await blocked(p, "equip fan", ["Pip has already created the Fan"]);
    await blocked(p, "equip pump", ["Pip has already created the Pump"]);
    await blocked(p, "ceiling fan", ["Pip has already created the Fan"]);
    await blocked(p, "fire hose", ["Pip has already created the Pump"]);
    await blocked(p, "amphibious crate", ["Pearl has already created the Speedboat"]);
  });
  for (const alias of ["rope gun", "grappling gun", "grapnel", "harpoon gun", "equip gloves", "climbing rope", "fixed rope ladder"])
    await blocked(shared.seats[3], alias, ["Snip has already created the Climbing rope"]);
  // Exercise both the host and a guest beyond the CPU planning budget.
  await shared.host.keyboard.down("a");
  await shared.host.waitForTimeout(450);
  await shared.host.keyboard.up("a");
  await buildCrossing(shared.host, "tiny brick");
  await buildCrossing(shared.seats[0], "equip bike");
  for (const alias of ["cargo bicycle", "motorized scooter", "equip cycle"])
    await blocked(shared.seats[3], alias, ["Pip has already created the Bike"]);
  for (const phrase of ["bucket", "nail", "screw", "hinge", "latch"])
    await buildCrossing(shared.host, phrase, phrase === "bucket" ? "tap" : undefined);
  await blocked(shared.seats[5], "latch", ["Pip has already created the Latch"]);
  for (const phrase of ["ingot", "bolt", "staple", "washer", "rivet", "tape", "doubloon", "opal", "medal", "trophy"])
    await buildCrossing(shared.seats[5], phrase, phrase === "trophy" ? "highlight" : undefined);
  await blocked(shared.host, "trophy", ["Mallow has already created the Trophy"]);
  for (const seat of [0, 5]) assert.match(await shared.seats[seat].innerText("#raceGoal"), /Made 10\b/);
  console.log("Host and guest each built ten items. Their last claims agreed across devices.");
  console.log("All six seats blocked repeated builds, sprayers, fan variants and amphibious craft");
  console.log("Verified tether, climbing glove and bike exclusions");
  await shared.all((p) => p.close());
  // Exercise creator-only equipment after shared builds. The landscape,
  // goals, claim ledger and clock remain shared by all six clients.
  const { host, seats, all } = await connectRoom(true);
  const draws = [];
  const records = [];

  let firstCourse;
  let firstTerrain;
  let announced;
  for (const [i, [phrase, position, y]] of courses.entries()) {
    console.log("Maker", i + 1, phrase);
    const field = await inspectBuild(all, i + 1, draws);
    if (i > 0) assert.equal(field.seed, announced, "Host rerolled after scoring");
    const land = field.landscape;
    assert.ok(land && land.challenges.length === 3);
    const x = field.start.x + position + 500;
    const altitude = 356 - y;
    const maker = seats[i];
    assert.equal(await maker.locator("#route").count(), 0);
    const device = phrase.includes("triggered");
    await maker.getByLabel("Course piece", { exact: true }).fill(phrase);
    await maker.getByLabel("Course piece", { exact: true }).blur();
    const canvas = maker.locator("#worldView");
    const box = await maker.locator(".arena").boundingBox();
    await canvas.click({
      position: { x: box.x + (box.width * x) / 1000, y: box.y + (box.height * altitude) / 480 },
    });
    // Retry the identical item on clear ground. All six exports below
    // must still agree on exactly one piece.
    await canvas.click({
      position: { x: box.x + box.width * (field.start.x + 615) / 1000, y: box.y + box.height * 0.43 },
    });
    await maker.locator("[role=status]").filter({ hasText: "has already created the" }).waitFor({ timeout: 3000 });
    // The maker supplies a bag on the approach, even with private builds.
    await maker.getByLabel("Course piece", { exact: true }).fill("climbing chalk");
    await maker.getByLabel("Course piece", { exact: true }).blur();
    await canvas.click({
      position: { x: box.x + box.width * (field.start.x + 638) / 1000, y: box.y + box.height * 0.65 },
    });
    await maker.locator("[role=status]").filter({ hasText: "Hold Up at a cliff" }).waitFor({ timeout: 3500 });
    await maker.click(device ? "#switchRule" : "#snackRule", { timeout: 4000 });
    await all((p) =>
      p.waitForFunction(
        (task) => document.querySelector("#raceGoal").textContent.includes(task),
        device ? "Use a switch" : "Collect",
      ),
    );
    await all(async (p) => assert.equal(await p.innerText("time"), "Untimed"));
    await maker.click("#go");
    await all((p) => checkReady(p, field));
    await all(p => p.waitForFunction(() => document.querySelector("time").innerText.includes("GO")));
    await all(async (p, j) => {
      const hud = p.locator("#raceGoal");
      const objective = device ? "Use a switch" : "0/1";
      if (i === 5 && i === j) {
        await buildCrossing(p, "blue flying car");
        await blocked(p, "large cars", ["Mallow has already created the Car"]);
        await blocked(p, "blue flying truck", ["Mallow has already used Blue", "Mallow has already used Flying"]);
        return;
      }
      try {
        if (i === 0 && j % 2 === 0) await p.keyboard.press("e", { delay: 90 });
        if (i === 0) {
          await p.waitForTimeout(510);
          assert.equal((await hud.innerText()).includes(objective), j % 2 === 1,
            "Individual maker-object credit on P" + (j+1));
        }
        // Each distinct bell stroke takes 650 ms on the host clock.
        // Six clients may land on six different ticks. Honor the visible
        // cooldown and keep competing until this client earns credit.
        const until = Date.now() + 16000;
        while (Date.now() < until) {
          const line = await hud.innerText();
          if (!line.includes(objective)) break;
          if (device && line.includes("Wait")) {
            await p.waitForTimeout(80);
            continue;
          }
          await p.keyboard.press(device ? "e" : "w", { delay: 95 });
          await p.waitForTimeout(device ? 220 : 810);
        }
        assert.ok(!(await hud.innerText()).includes(objective), await hud.innerText());
        await buildCrossing(p, starts[j]);
        await buildCrossing(p, gear[j]);
        await buildCrossing(p, kits[j]);
        await hud.filter({ hasText: "Made 3" }).waitFor();
        assert.match(await hud.innerText(), /Used 0\/3/);
      } catch (e) {
        console.error(j + 1, await hud.innerText(), await p.innerText("[role=status]"));
        throw e;
      }
    });
    // Drive exclusively from public controls and hints. No injection of
    // velocity, positions, hidden state, scores or seed into any client.
    await all(async (p, j) => {
      if (i === 5 && i === j) return;
      const hud = p.locator("#raceGoal");
      let up = false;
      let sideways = "";
      let solved = 0;
      let goal = "";
      const deadline = Date.now() + 100000;
      try {
        while (Date.now() < deadline) {
          if (!(await hud.isVisible()) || await p.locator("#courseName").isVisible()) break;
          goal = await hud.innerText();
          if (goal.includes("You finished")) break;
          const count = Number(goal.match(/Used (\d)\/3/)?.[1]);
          if (Number.isFinite(count)) {
            assert.ok(count === solved || count === solved + 1, goal);
            solved = count;
            if (solved < 3) assert.ok(goal.includes("Next " + land.challenges[solved].kind), goal);
          }
          const side = goal.includes("←") ? "a" : "d";
          if (side !== sideways) {
            if (sideways) await p.keyboard.up(sideways);
            await p.keyboard.down(side);
            sideways = side;
          }
          const rise = /↑ (Swim|Climb|Jump|Push)/.test(goal);
          if (rise !== up) {
            if (rise) await p.keyboard.down("w");
            else await p.keyboard.up("w");
            up = rise;
          }
          await p.waitForTimeout(65);
        }
        assert.equal(solved, 3, "Missing terrain solution");
        assert.ok(Date.now() < deadline, "Did not reach the final platform");
        console.log("P" + (j + 1), "cleared", land.challenges.map(c => c.kind).join("/"), starts[j], gear[j], kits[j]);
      } catch (e) {
        console.error("seed", field.seed, "P" + (j+1), goal, await p.innerText("section"));
        throw e;
      } finally {
        if (sideways) await p.keyboard.up(sideways);
        if (up) await p.keyboard.up("w");
      }
    });
    if (i === 5) {
      await host.getByRole("button", { name: "Scores · 5 of 6 finished" })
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
    const hash = new URL(link).hash;
    const prefix = "#race=" + currentCourseGeneration + ".";
    assert.ok(hash.startsWith(prefix), "All six clients must export the live terrain");
    if (!firstCourse) firstCourse = hash;
    const layout = JSON.parse(decodeURIComponent(hash.slice(prefix.length)));
    assert.ok(
      layout.length === 5 &&
        layout[0] === field.seed &&
        layout[2].length === 2 &&
        layout[2].some(([name]) => name === "climbing chalk") &&
        layout[2].some(([name]) => name === phrase),
      "Expected chalk and " + phrase + JSON.stringify(layout[2]),
    );
    const terrain = agree(await all(readTerrain), "Starting terrain disagreement");
    assert.equal(terrain, terrainReceipt(field).id, "Starting terrain changed before export");
    if (!firstTerrain) firstTerrain = terrain;
    console.log("All six clients exported " + prefix + " and inspected " + terrain);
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

    const label = await host.innerText("#nextMapSeed");
    assert.match(label, /^Next seed [0-9]+$/);
    announced = Number(label.split(" ").at(-1));
    assert.ok(!draws.includes(announced), "Unlocked results announced a repeated seed");
    records.push(points);
    console.log("Points", points);
    if (i < 5) await host.click("#go");
  }
  assert.ok(draws.some((seed, i) => seed !== draws[0] + i), "Old sequential maker seeds: " + draws);
  const report = agree(await all((p) => copy(p, "Copy match")), "Export disagreement");
  assert.ok(report.startsWith(product + " " + sha.slice(0, 7)));
  assert.ok(report.endsWith("| Total | " + totals.join(" | ") + " |"));
  const rows = report.split("\n").filter((line) => line.startsWith("| P"));
  assert.deepEqual(
    rows.map((row) => Array.from(row.matchAll(/\(([+-]?\d+)\)/g), (m) => Number(m[1]))),
    records,
  );
  await host.getByRole("button", { name: "Rematch" }).click();
  const rematch = await inspectBuild(all, 1, draws);
  assert.equal(rematch.seed, announced, "Rematch must use the seed from the final scores");
  await host.click("#go");
  await all((p) => checkReady(p, rematch));
  await all((p) => p.waitForFunction(() => document.querySelector("time").innerText.includes("GO")));
  await buildCrossing(seats[1], starts[1]);
  await blocked(seats[0], starts[1], ["Tack has already created the Sail"]);
  console.log("Rematch reset claims and admitted only one sailor.");
  if (peerSite) {
    const replay = await client(undefined, 1);
    peerSite.hash = firstCourse;
    await replay.goto(peerSite.href);
    await replay.locator("[role=status]").filter({ hasText: "Shared course." }).waitFor();
    const saved = await copy(replay, "Copy course");
    assert.equal(new URL(saved).hash, firstCourse, "Cross-product replay changed the course");
    assert.equal(await readTerrain(replay), firstTerrain, "Cross-product replay changed the terrain");
    console.log("Reopened and re-exported the same course at " + peerSite.origin + peerSite.pathname);
    await replay.close();
  }
  assert.deepEqual(errors, []);
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      "### Six automated clients · " +
        sha +
        "\n\n" +
        report +
        "\n\nAll six devices agreed on the generated fields, including five guests with different seed locks. The six maker turns and first rematch drew " + draws.join(", ") + "." +
        "\n\nThe six racers used separate creations for the hill, lake and cliff in generated order. Five finished the last race while the maker missed the drink. Every client agreed on scores, courses and the rematch.",
    );
} finally {
  await browser.close();
}

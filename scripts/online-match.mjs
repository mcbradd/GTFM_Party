import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { createServer } from "vite";

// Preserve module initialization order.

import { chromium } from "playwright";
import { terrainReceipt } from "../src/games/edition/courseInspector.ts";
import { suitNames } from "../src/games/edition/raceSuits.ts";
import {
  bank,
  currentCourseGeneration,
  gap,
  generateTerrain,
  isCourseProfile,
} from "../src/games/edition/terrain.ts";
import { flightKits, raceDrive, withinWindow } from "./studio/raceDrive.ts";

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
// Load the matching source generator to verify each exported course.
const server = await createServer({
  configFile: false,
  appType: "custom",
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
});
const { cpuCourse } = await server
  .ssrLoadModule("/src/games/edition/cpuCourses.ts")
  .finally(() => server.close());
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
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
      for (let k = 0; k < 10 && (await option.getAttribute("aria-selected")) !== "true"; k++)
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
const gear = [
  "equip paddle",
  "equip swimsuit",
  "equip boat",
  "equip board",
  "equip mask",
  "equip tube",
];
const kits = flightKits.map((word) => `equip ${word}`);

async function blocked(p, phrase, messages) {
  const input = p.getByLabel("Your crossing");
  await input.fill(phrase);
  await input.press("Enter");
  const status = p.locator("[role=status]");
  for (const message of messages)
    await status.filter({ hasText: message }).waitFor({ timeout: 3000 });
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
  const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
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
async function readTerrain(page, active = false) {
  await page.getByRole("button", { name: "Inspect terrain", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Starting terrain" });
  const terrain = await dialog.locator("#terrainId").innerText();
  const seed = await dialog.locator("#terrainMapSeed").innerText();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  assert.equal(terrain.split("-")[1], seed, "Inspector seed disagrees with terrain ID");
  assert.equal(await page.innerText("#inspectTerrain"), (active ? "Seed " : "Map seed ") + seed);
  return terrain;
}
function agree(values, message) {
  for (const v of values) assert.deepEqual(v, values[0], message);
  return values[0];
}

// Each browser observes the brief Ready phase before the lobby helper
// returns. All six must advance into the race without any host input.
async function inspectStart(all, round, draws) {
  const ids = await all(async (p) => {
    await p.waitForFunction(
      (n) =>
        document.querySelector("header strong").textContent === "Round " + n + "/6" &&
        /^↑ \d+s$/.test(document.querySelector("time").textContent),
      round,
      { timeout: 12000 },
    );
    assert.equal(await p.locator("#go").isVisible(), false);
    assert.equal(await p.getByLabel("Course piece", { exact: true }).isVisible(), false);
    assert.equal(await p.locator("#endRace").isVisible(), false);
    return readTerrain(p, true);
  });
  const id = agree(ids, "Starting terrain disagreement");
  const seed = Number(id.split("-")[1]);
  assert.ok(isCourseProfile(seed), id);
  const terrain = generateTerrain(seed, bank, gap);
  assert.equal(id, terrainReceipt(terrain).id, "Published geometry differs from the saved seed");
  assert.ok(!draws.includes(seed), "Repeated unlocked seed " + seed);
  draws.push(seed);
  console.log("Round", round, "started on all six clients", id, cpuCourse(terrain).briefing);
  return terrain;
}

function verifyClock(labels, first, expired) {
  const up = labels.filter((label) => label.startsWith("↑"));
  const down = labels.filter((label) => label.startsWith("↓"));
  const times = (parts) => parts.map((label) => parseInt(label.slice(2), 10));
  const rising = times(up);
  const falling = times(down);
  const trace = labels.join(", ");
  assert.ok(
    labels.some((label) => label.startsWith("Ready ")),
    trace,
  );
  assert.deepEqual(
    labels.filter((label) => /^[↑↓]/.test(label)),
    [...up, ...down],
    trace,
  );
  assert.ok(rising.length > 1 && rising[0] <= 1, trace);
  assert.ok(
    rising.every((t, i) => !i || t > rising[i - 1]),
    trace,
  );
  assert.ok(Math.abs(rising.at(-1) - first) <= 1.5, trace);
  if (expired || down.length) {
    assert.ok(Math.abs(falling[0] - first) <= 1, trace);
    assert.ok(
      falling.every((t, i) => !i || t < falling[i - 1]),
      trace,
    );
  }
  if (expired) assert.ok(falling.at(-1) <= 1, trace);
}

// Optional fault scenario on a test-owned guest. Hold the real receipt until
// every seat can see the provisional table. Send a mismatched checksum and
// the prior round's receipt first, neither of which may advance the host.
const checkSettlement = process.env.CHECK_SETTLEMENT === "1";
function holdResults() {
  const send = RTCDataChannel.prototype.send;
  let prior;
  RTCDataChannel.prototype.send = function (bytes) {
    const packet = JSON.parse(new TextDecoder().decode(bytes));
    if (packet[0] !== "finishAck") return send.call(this, bytes);
    if (prior) send.call(this, prior);
    packet[1].digest ^= 1;
    send.call(this, new TextEncoder().encode(JSON.stringify(packet)));
    window.releaseResult = () => {
      send.call(this, bytes);
      send.call(this, bytes);
      prior = bytes;
      delete window.releaseResult;
    };
  };
}

async function connectRoom(creatorOnly) {
  const pages = await Promise.all(kits.map(client));
  await Promise.all(
    pages.map((p) =>
      p.evaluate(() => {
        window.clockLabels = [];
        new MutationObserver(() => {
          const label = document.querySelector("time")?.textContent;
          if (label && window.clockLabels.at(-1) !== label) window.clockLabels.push(label);
        }).observe(document.body, { childList: true, characterData: true, subtree: true });
      }),
    ),
  );
  // Alternate guest presentation without changing the room protocol or clock.
  if (product === "GTFM_Party") {
    await Promise.all(
      pages
        .filter((_, i) => i % 2)
        .map(async (p) => {
          await p.click("#homeSettings");
          await p.locator("#displaySettings [name=presentation]").selectOption("Chibinauts");
          await p.getByRole("button", { name: "Apply", exact: true }).click();
          assert.equal(await p.locator("html").getAttribute("data-presentation"), "Chibinauts");
        }),
    );
  }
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
      // the room must follow P1's draw across every round.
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
    const facts = await p.locator("#invitationRules").textContent();
    assert.match(facts, /Race · [1-6]\/6/);
    // A room admits the shared source, while the bundle and report identify this deployment.
    assert.ok(facts.includes("Build " + (upstream ?? sha).slice(0, 8)), "Missing room build");
    assert.ok(facts.includes(creatorOnly ? "Creator only" : "All players"), "Sharing differed");
    assert.ok(facts.includes("Draw"), "Guest seed overrode P1");
    const id = Number((await p.innerText("h1")).match(/P([1-6])$/)?.[1]);
    assert.ok(id && !seats[id - 1], "Missing or duplicate online seat");
    seats[id - 1] = p;
  }
  const all = (fn) => Promise.all(seats.map(fn));
  return { host, seats, all, code };
}

try {
  console.log("Six automated online clients on", sha);
  const shared = await connectRoom(false);
  await inspectStart(shared.all, 1, []);
  await buildCrossing(shared.host, "equip steps");
  await shared.all((p) => blocked(p, "ladder", ["Pip has already created the Steps"]));
  console.log("The race build blocked its creator and five rivals");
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
  for (const alias of [
    "rope gun",
    "grappling gun",
    "grapnel",
    "harpoon gun",
    "equip gloves",
    "climbing rope",
    "fixed rope ladder",
  ])
    await blocked(shared.seats[3], alias, ["Snip has already created the Climbing rope"]);
  // Exercise both the host and a guest beyond the CPU planning budget.
  await shared.host.keyboard.down("a");
  await shared.host.waitForTimeout(450);
  await shared.host.keyboard.up("a");
  await buildCrossing(shared.host, "brick");
  await buildCrossing(shared.seats[0], "equip bike");
  for (const alias of ["cargo bicycle", "motorized scooter", "equip cycle"])
    await blocked(shared.seats[3], alias, ["Pip has already created the Bike"]);
  for (const phrase of ["bucket", "nail", "screw", "hinge", "latch"])
    await buildCrossing(shared.host, phrase, phrase === "bucket" ? "tap" : undefined);
  await blocked(shared.seats[5], "latch", ["Pip has already created the Latch"]);
  for (const phrase of [
    "ingot",
    "bolt",
    "staple",
    "washer",
    "rivet",
    "tape",
    "doubloon",
    "opal",
    "medal",
    "trophy",
  ])
    await buildCrossing(shared.seats[5], phrase, phrase === "trophy" ? "highlight" : undefined);
  await blocked(shared.host, "trophy", ["Mallow has already created the Trophy"]);
  for (const seat of [0, 5])
    assert.match(await shared.seats[seat].innerText("#raceGoal"), /Made 10\b/);
  console.log("Host and guest each built ten items. Their last claims agreed across devices.");
  console.log("All six seats blocked repeated builds, sprayers, fan variants and amphibious craft");
  console.log("Verified tether, climbing glove and bike exclusions");
  await shared.all((p) => p.close());
  // Exercise creator-only equipment after shared builds. The landscape,
  // goals, claim ledger and clock remain shared by all six clients.
  const { host, seats, all, code } = await connectRoom(true);
  if (checkSettlement) await seats[5].evaluate(holdResults);
  const draws = [];
  const records = [];

  const powered = new Set();
  let firstCourse;
  let firstTerrain;
  let announced;
  for (let round = 1; round <= 6; round++) {
    const field = await inspectStart(all, round, draws);
    if (round > 1) assert.equal(field.seed, announced, "Host rerolled after results");
    const land = field.landscape;
    assert.ok(land && land.challenges.length === 3);
    const { hash: expected } = cpuCourse(field);
    const prefix = "#race=" + currentCourseGeneration + ".";
    const layout = JSON.parse(decodeURIComponent(expected.slice(prefix.length)));
    const sitOut = round === 6 ? 5 : -1;
    const loadouts = starts.map((first, j) => {
      if (round === 1) return [first, gear[j], kits[j]];
      const pick = (round - 2) * 6 + j;
      return [suitNames.hill, suitNames.lake, suitNames.cliff].map((list) => "equip " + list[pick]);
    });
    await all(async (p, j) => {
      const hud = p.locator("#raceGoal");
      const goal = await hud.innerText();
      assert.equal(goal.includes("Use a switch"), layout[3], goal);
      assert.equal(goal.includes("Touch the parcel"), !!layout[1], goal);
      if (round > 1)
        await blocked(p, j % 2 ? "equip tire" : "equip wheel", [
          "Pip has already created the Wheel",
        ]);
      if (round === 3) await blocked(p, "equip eagle", ["Pip has already created the Eagle"]);
      if (j === sitOut) {
        // Leave one unfinished seat for a real expiry, with no manual stop.
        await buildCrossing(p, "blue flying plane");
        await blocked(p, "large planes", ["Mallow has already created the Plane"]);
        await blocked(p, "blue flying truck", [
          "Mallow has already used Blue",
          "Mallow has already used Flying",
        ]);
        return;
      }
      for (const phrase of loadouts[j]) await buildCrossing(p, phrase);
      await hud.filter({ hasText: "Made 3" }).waitFor();
      assert.match(await hud.innerText(), /Used 0\/3/);
    });

    // Drive exclusively from visible controls and hints. A contested bell
    // may require several attempts. Park beside it until this seat earns
    // credit, then follow its own directions for the parcel and the flag.
    const progress = await all(async (p, j) => {
      if (j === sitOut) return 0;
      const drive = raceDrive(p.keyboard, loadouts[j][2].slice(6), layout[3]);
      let solved = 0;
      let goal = "";
      const deadline = Date.now() + 95000;
      try {
        while (Date.now() < deadline) {
          const label = await p.evaluate(() =>
            document.querySelector("#courseName").getClientRects().length
              ? null
              : document.querySelector("#raceGoal").innerText,
          );
          if (label === null) break;
          goal = label;
          const count = Number(goal.match(/Used (\d)\/3/)?.[1]);
          if (Number.isFinite(count)) {
            assert.ok(count === solved || count === solved + 1, goal);
            solved = count;
            if (solved < 3) assert.ok(goal.includes("Next " + land.challenges[solved].kind), goal);
          }
          if (goal.includes("You finished")) break;
          await drive.steer(goal);
          await p.waitForTimeout(65);
        }
        assert.ok(Date.now() < deadline, "Round did not end");
        console.log("P" + (j + 1), goal);
        if (drive.flew) powered.add(j);
        return { solved, flew: drive.flew };
      } catch (e) {
        console.error("seed", field.seed, "P" + (j + 1), goal, await p.innerText("section"));
        throw e;
      } finally {
        await drive.release();
      }
    });
    await all(async (p) => {
      await p.locator("#courseName").waitFor({ state: "visible", timeout: 65000 });
      assert.equal(await p.innerText("header strong"), "Round " + round + " complete");
    });
    if (checkSettlement) {
      await seats[5].waitForFunction(() => typeof window.releaseResult === "function");
      await all(async (p) => {
        const status = p.locator("p[role=status]");
        assert(await status.isVisible());
        assert.match(await status.innerText(), /Provisional/);
        assert(!(await p.getByRole("button", { name: "Copy match" }).isVisible()));
      });
      assert(await host.locator("#go").isDisabled());
      await seats[5].evaluate(() => window.releaseResult());
      await all((p) => p.locator("p[role=status]").filter({ hasText: "Settled" }).waitFor());
      assert(await host.locator("#go").isEnabled());
      console.log("G04c", round, "six clients settled after P6 confirmed");
    }
    const link = agree(await all((p) => copy(p, "Copy course")), "Course disagreement");
    const hash = new URL(link).hash;
    assert.ok(hash.startsWith(prefix), "All six clients must export the live terrain");
    if (!firstCourse) firstCourse = hash;
    // The physics engine stores the generated bell coordinates as floats.
    for (const piece of layout[2]) {
      piece[1] = Math.fround(piece[1]);
      piece[2] = Math.fround(piece[2]);
    }
    assert.deepEqual(JSON.parse(decodeURIComponent(hash.slice(prefix.length))), layout);
    const terrain = agree(await all((p) => readTerrain(p)), "Starting terrain disagreement");
    assert.equal(terrain, terrainReceipt(field).id, "Starting terrain changed before export");
    if (!firstTerrain) firstTerrain = terrain;
    console.log("All six clients exported " + prefix + " and inspected " + terrain);
    const cards = agree(
      await all((p) => p.locator("section article").allInnerTexts()),
      "Results disagreement",
    );
    assert.equal(cards.length, 6);
    if (checkSettlement && round === 1) {
      const watcher = await client(undefined, 1);
      await watcher.getByLabel("Room code").fill(code);
      await watcher.getByRole("button", { name: "Watch", exact: true }).click();
      await watcher.locator("p[role=status]").filter({ hasText: "Settled" }).waitFor();
      await watcher.locator("#raceRoom").waitFor({ state: "hidden" });
      assert.deepEqual(await watcher.locator("section article").allInnerTexts(), cards);
      assert.equal(await watcher.locator("#go").isVisible(), false);
      await watcher.close();
    }
    const outcomes = cards.map((card, j) => {
      assert.match(card, new RegExp("^P" + (j + 1) + "\\s*(?:#\\d \\d+\\.\\d{3}s|Missed .+)$"));
      assert.doesNotMatch(card, /★|total|points/i);
      return card.replace(/^P\d\s*(?:#\d )?/, "");
    });
    const times = outcomes.map((outcome) =>
      outcome.startsWith("Missed") ? Infinity : parseFloat(outcome),
    );
    const first = Math.min(...times);
    assert.ok(first > 0 && Number.isFinite(first), cards.join(" "));
    if (sitOut !== -1) assert.equal(times[sitOut], Infinity);
    times.forEach((t, j) => {
      if (!Number.isFinite(t)) return;
      assert.ok(withinWindow(first, t), "Outside the first finisher's window");
      assert.ok(progress[j].flew, `P${j + 1} finished without personal flight`);
      assert.equal(progress[j].solved, 3, "Missing personal uses for P" + (j + 1));
      const rank = 1 + times.filter((other) => other < t).length;
      assert.ok(cards[j].includes("#" + rank + " "), cards[j]);
    });
    await all(async (p) => {
      const labels = await p.evaluate(() => window.clockLabels.splice(0));
      verifyClock(labels, first, times.includes(Infinity));
    });
    const label = await host.innerText("#nextMapSeed");
    assert.match(label, /^Next seed [0-9]+$/);
    announced = Number(label.split(" ").at(-1));
    assert.ok(!draws.includes(announced), "Unlocked results announced a repeated seed");
    records.push("| " + round + " | " + outcomes.join(" | ") + " |");
    console.log(records.at(-1));
    if (round < 6) await host.click("#go");
  }
  assert.equal(powered.size, 6, "Every seat must operate its own powered flight kit");
  assert.ok(
    draws.some((seed, i) => seed !== draws[0] + i),
    "Sequential seeds: " + draws,
  );
  const report = agree(await all((p) => copy(p, "Copy match")), "Export disagreement");
  assert.ok(report.startsWith(product + " " + sha.slice(0, 7) + " · Online · Finish times"));
  assert.doesNotMatch(report, /Total|Maker|★|points/i);
  assert.deepEqual(
    report.split("\n").filter((line) => /^\| \d /.test(line)),
    records,
  );
  await host.getByRole("button", { name: "Rematch" }).click();
  const rematch = await inspectStart(all, 1, draws);
  assert.equal(rematch.seed, announced, "Rematch must use the seed from the final results");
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
    assert.equal(
      await readTerrain(replay),
      firstTerrain,
      "Cross-product replay changed the terrain",
    );
    console.log(
      "Reopened and re-exported the same course at " + peerSite.origin + peerSite.pathname,
    );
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
        "\n\nAll six devices agreed on the generated fields, including five guests with different seed locks. The six races and first rematch drew " +
        draws.join(", ") +
        "." +
        "\n\nEvery finisher used three personal creations. The clock counted up until the first finish and counted down to expiry with P6 deliberately unfinished in round six. All clients agreed on results, courses and the rematch.",
    );
} finally {
  await browser.close();
}

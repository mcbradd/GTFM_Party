import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { chromium } from "playwright";
import { terrainReceipt } from "../src/games/edition/courseInspector.ts";
import {
  bank,
  currentCourseGeneration,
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
const courses = [
  ["red apple", (t) => t.start.x, 230],
  ["fixed tiny triggered bell", (t) => t.start.x + 56, 246],
  ["light-blue juice box", (t) => t.near + 100, 263],
  ["fixed tiny triggered drum", (t) => t.start.x + 56, 246],
  ["yellow apple", (t) => t.near + 170, 263],
  ["water bottle", (t) => t.near + 115, 193],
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

const starts = ["plank", "wings", "key", "jetpack", "equip shoe", "equip bike"];
const gear = ["equip paddle", "equip swimsuit", "equip boat", "equip pump", "equip mask", "equip tube"];
const kits = ["grappling gun", "equip ball", "equip fan", "equip steps", "equip pole", "equip balloon"];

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
  const quay = (ground.start.x + 58) / 1000;
  const place = async (phrase, x = quay) => {
    await draft.fill(phrase);
    await clickCourse(x);
  };
  await place("a chest with a red apple and an apple");
  await shared.host.locator("[role=status]").filter({ hasText: "once in this request" }).waitFor({ timeout: 3000 });
  await place("ladder");
  await shared.host.click("#undo");
  await place("blue ladders");
  await clickCourse(quay);
  await shared.host.click("#removePiece", { timeout: 3000 });
  await place("ladder", 0.53);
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
  await buildCrossing(shared.seats[2], "plank");
  await buildCrossing(shared.seats[4], "long zip line");
  const span = ground.far - ground.near;
  await shared.all(async (p, seat) => {
    // Neither creator takes their own route. P4–6 hold right with no jump,
    // ride or item use. The plank is the only above-water support midriver.
    const action = p.locator("#raceGoal small");
    try {
      await action.filter({ hasText: "Zip" }).waitFor({ timeout: 5000 });
      if (seat < 3) {
        await p.keyboard.press("e", { delay: 90 });
        await action.filter({ hasText: "Exit" }).waitFor({ timeout: 5000 });
      } else {
        await p.keyboard.down("d");
        await p.waitForFunction(({ flag, near, far, feet }) => {
          const hud = document.querySelector("#raceGoal").innerText;
          const position = hud.match(/→ (\d+) · ↑ (\d+)/);
          const x = flag - Number(position?.[1]);
          return x >= near && x <= far && Number(position?.[2]) <= feet;
        }, {
          flag: ground.flag.x,
          near: ground.near + span / 4,
          far: ground.far - span / 4,
          feet: bank + 2 - ground.base,
        }, { timeout: 8000 });
      }
      // Convert the rounded HUD distance back to the shared course coordinate.
      // Account for rounding by requiring a whole unit beyond the real bank.
      await p.waitForFunction(({ flag, edge }) => {
        const distance = document.querySelector("#raceGoal").innerText.match(/→ (\d+)/);
        return flag - Number(distance?.[1]) >= edge + 1;
      }, { flag: ground.flag.x, edge: ground.far }, { timeout: 8000 });
      // Stop each walker as soon as they cross. Leaving right held through
      // the claim tests can park a rival in the host's building space.
      if (seat >= 3) await p.keyboard.up("d");
    } catch (error) {
      const detail = await p.locator("#raceGoal").innerText();
      throw Error("P" + (seat + 1) + " failed the shared crossing on profile " + ground.seed + " · " + detail, { cause: error });
    }
  });
  console.log("P1–3 rode P5's zip line and P4–6 crossed P3's plank in the default room");
  await buildCrossing(shared.seats[1], "rocket boots");
  for (const phrase of ["jet belt", "jump jets", "jet shoes", "rocket skates", "shoes"])
    await blocked(shared.seats[3], phrase, ["Tack has already created the Rocket boots"]);
  console.log("Rocket boots blocked both propulsion and footwear across clients");
  await buildCrossing(shared.seats[2], "speedboat");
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
    await blocked(shared.seats[3], alias, ["Snip has already created the Zip line"]);
  // Exercise both the host and a guest beyond the CPU planning budget.
  // A short river can put the zip stop above the plank, still aboard.
  // Dismount and use the reserved clear landing for anchored builds.
  if ((await shared.host.innerText("#raceGoal small")).includes("Exit"))
    await shared.host.keyboard.press("e", { delay: 90 });
  await shared.host.keyboard.down("d");
  await shared.host.waitForFunction((limit) =>
    Number(document.querySelector("#raceGoal").innerText.match(/→ (\d+)/)?.[1]) <= limit,
    ground.flag.x - ground.far - 82, { timeout: 3500 });
  await shared.host.keyboard.up("d");
  // The first log can start only 195 units from the bank. Place the
  // smaller fixed brick on foot before equipping the faster bike.
  await buildCrossing(shared.host, "tiny brick");
  await buildCrossing(shared.seats[0], "equip bike");
  for (const alias of ["cargo bicycle", "motorized scooter", "equip cycle"])
    await blocked(shared.seats[3], alias, ["Pip has already created the Bike"]);
  for (const phrase of ["bucket", "nail", "screw", "hinge", "latch"])
    await buildCrossing(shared.host, phrase);
  await blocked(shared.seats[5], "latch", ["Pip has already created the Latch"]);
  for (const phrase of ["ingot", "bolt", "staple", "washer", "rivet", "tape", "doubloon", "opal", "medal", "trophy"])
    await buildCrossing(shared.seats[5], phrase);
  await blocked(shared.host, "trophy", ["Mallow has already created the Trophy"]);
  for (const seat of [0, 5]) assert.match(await shared.seats[seat].innerText("#raceGoal"), /Made 10\b/);
  console.log("Host and guest each built ten items. Their last claims agreed across devices.");
  console.log("All six seats blocked repeated builds, sprayers, fan variants and amphibious craft");
  console.log("Verified tether, climbing glove and bike exclusions");
  await shared.all((p) => p.close());
  // The recovery course below deliberately requires a player to fall
  // through other players' crossings. Select that rule explicitly.
  const { host, seats, all } = await connectRoom(true);
  const draws = [];
  const records = [];
  let chalkRounds = 0;
  let firstCourse;
  let firstTerrain;
  for (const [i, [phrase, position, y]] of courses.entries()) {
    console.log("Maker", i + 1, phrase);
    const field = await inspectBuild(all, i + 1, draws);
    const x = position(field);
    const approach = field.near - field.start.x;
    const maker = seats[i];
    assert.equal(await maker.locator("#route").count(), 0);
    const device = phrase.includes("triggered");
    await maker.getByLabel("Course piece", { exact: true }).fill(phrase);
    const canvas = maker.locator("#worldView");
    const box = await maker.locator(".arena").boundingBox();
    await canvas.click({
      position: { x: box.x + (box.width * x) / 1000, y: box.y + (box.height * y) / 480 },
    });
    // Retry the identical item on clear ground. All six exports below
    // must still agree on exactly one piece.
    await canvas.click({
      position: { x: box.x + box.width * 0.7, y: box.y + box.height * 0.45 },
    });
    await maker.locator("[role=status]").filter({ hasText: "has already created the" }).waitFor({ timeout: 3000 });
    // The maker supplies a bag on the approach, even with private builds.
    await maker.getByLabel("Course piece", { exact: true }).fill("climbing chalk");
    await canvas.click({
      position: { x: box.x + box.width * (field.start.x + 124) / 1000, y: box.y + box.height * 0.6 },
    });
    await maker.locator("[role=status]").filter({ hasText: "One pickup, one climb" }).waitFor({ timeout: 3500 });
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
      await checkReady(p, field);
      if (i === 0 && j < 2) await buildCrossing(p, j ? "wings" : "plank", j ? "highlight" : "tap");
      else if (i !== 1 || j !== 5) await buildCrossing(p, i === 0 && j === 2 ? "blue key" : starts[j]);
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
        // Different network ticks can land during the same switch stroke.
        // Wait for the displayed objective before leaving the device.
        for (let attempt = 0; attempt < 10; attempt++) {
          await p.keyboard.press("e", { delay: 80 });
          await p.waitForTimeout(300);
          if (!(await p.innerText("#raceGoal")).includes("Use a switch")) break;
        }
        assert.doesNotMatch(await p.innerText("#raceGoal"), /Use a switch/);
      }
      if (!device) await p.waitForFunction(() => document.querySelector("time").innerText.includes("GO"));
      // Keep P6 at the quay until the recovery observer is listening.
      // Other clients may still be waiting for a switch acknowledgement.
      if (i === 1 && j === 5) return;
      const distance = Number((await p.innerText("#raceGoal")).match(/→ (\d+)/)?.[1]);
      await p.keyboard.down("d");
      // Without the shared plank, jump before the bank to intercept
      // midstream pickups on the arc. Measure displacement rather than
      // assuming all six seats have the same speed or network latency.
      if ((i === 2 || i === 4 || i === 5) && (j !== 0 || i === 5) && !(i === 5 && j === 5)) {
        await p.waitForFunction(([initial, threshold]) => {
          const now = Number(document.querySelector("#raceGoal").textContent.match(/→ (\d+)/)?.[1]);
          return initial - now > threshold;
        }, [distance, approach - (j === 0 ? 15 : 62)], {timeout:4000});
        await p.keyboard.press("w", {delay:85});
      }
    });
    if (i === 0) {
      // Verify independent credit while half the field still has no input.
      await all((p) => p.click("#raceScores"));
      await all((p) =>
        p.waitForFunction(
          () => {
            const cards = [...document.querySelectorAll("section article")];
            return (
              cards.length === 6 &&
              cards.every((card, j) => card.checkVisibility() && (j % 2 ? card.innerText.includes("0/1") :
                !card.innerText.includes("0/1") && card.innerText.includes("Used")))
            );
          },
          undefined,
          { timeout: 4000 },
        ),
      );
      await all(async (p, j) => {
        await p.click("#raceScores");
        const collected = () => {
          const goal = document.querySelector("#raceGoal").innerText;
          return goal.includes("Made 1") && !goal.includes("0/1") && !goal.includes("Reach the red flag");
        };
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
              if (await p.evaluate(collected)) return;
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
      // Confirm all owners on a different device. The rejected jetpack
      // remains available, and Blue is free again in a subsequent round.
      await blocked(seats[1], "blue plank", ["Pip has already created the Plank", "Pearl has already used Blue"]);
      await blocked(seats[0], "blue jetpack", ["Pearl has already used Blue", "Quill has already created the Jetpack"]);
      await blocked(seats[3], "red cars", ["Pip has already used Red"]);
      await all((p) => p.keyboard.down("d"));
    }
    // P6 stays grounded on the raised bottle course.
    // Follow the same direction and distance cue that a player sees.
    let chalkUses = 0;
    await all(async (p, j) => {
      if (i === 5 && i === j) {
        await p.keyboard.up("d");
        await buildCrossing(p, "blue flying car");
        await blocked(p, "large cars", ["Mallow has already created the Car"]);
        await blocked(p, "blue flying truck", ["Mallow has already used Blue", "Mallow has already used Flying"]);
        await blocked(p, "blue-painted truck", ["Mallow has already used Blue"]);
        await blocked(p, "flying crate", ["Mallow has already used Flying"]);
        await blocked(p, "red plank", ["Pip has already created the Plank"]);
        console.log("Verified noun and adjective conflicts");
        return;
      }
      const hud = p.locator("#raceGoal");
      const waitForLayer = async (name) => {
        const cue = await p.waitForFunction(
          (label) => {
            const text = document.querySelector("#raceGoal").innerText;
            return text.includes(label) && text;
          },
          name,
          { timeout: 3500 },
        );
        return cue.jsonValue();
      };
      try {
        if (i === 1 && j === 5) {
          // P1's private bridge cannot carry P6. Jump at the near lip,
          // wade back to the bank and build without a reset or lost credit.
          const start = Number((await hud.innerText()).match(/→ (\d+)/)?.[1]);
          await p.keyboard.down("d");
          await p.waitForFunction(([initial, threshold]) =>
            initial - Number(document.querySelector("#raceGoal").textContent.match(/→ (\d+)/)?.[1]) > threshold,
            [start, approach - 60], { timeout: 4000 });
          await p.keyboard.press("w", { delay: 90 });
          // A late landing can put the racer inside the far bank prompt.
          // Turn back from either cue, then verify the near-side recovery.
          await p.waitForFunction(
            () => /Jump left to the quay|↑ Bank/.test(document.querySelector("#raceGoal").textContent),
            null,
            { timeout: 5000 },
          );
          await p.keyboard.up("d");
          await p.keyboard.down("a");
          await waitForLayer("Jump left to the quay");
          assert.match(await hud.innerText(), /Build your crossing/);
          await p.waitForTimeout(1000);
          await p.keyboard.press("w", { delay: 90 });
          await p.waitForTimeout(780);
          await p.keyboard.up("a");
          await buildCrossing(p, starts[j]);
          await waitForLayer("Made 1");
          assert.doesNotMatch(await hud.innerText(), /Jump left|Use a switch|Reach the red flag/);
          await p.keyboard.down("d");
          console.log("P6 recovered from water, kept switch credit and built a crossing");
        }
        // Get clear of the first channel, then follow the same obstacle
        // and foothold prompts as a player. No air corridor over the map.
        if (j !== 0) {
          // Wings can clear a short channel without entering the water
          // (seed 41274). Only jump out if the bank prompt actually appears.
          const crossing = await p.waitForFunction((limit) => {
            const goal = document.querySelector("#raceGoal").innerText;
            if (goal.includes("↑ Bank")) return "jump";
            if (Number(goal.match(/→ (\d+)/)?.[1]) < limit) return "across";
          }, field.flag.x - field.far, { timeout: 3500 });
          if (await crossing.jsonValue() === "jump") await p.keyboard.press("w", { delay: 90 });
        }
        // Use the actual distance from the generated flag to the dry
        // approach. Stop before the first obstacle on either ground order.
        await p.waitForFunction(
          (distance) => Number(document.querySelector("#raceGoal").innerText.match(/→ (\d+)/)?.[1]) < distance,
          field.flag.x - field.far - 80,
        );
        await p.keyboard.up("d");
        await p.waitForTimeout(200);
        assert.doesNotMatch(await hud.innerText(), /Chalk ×[2-9]/);
        await buildCrossing(p, gear[j]);
        await buildCrossing(p, kits[j]);
        let key = "";
        const until = Date.now() + 75000;
        let lastJump = 0, launches = 0, hops = 0, rodeLine = false, usedChalk = false;
        while (Date.now() < until) {
          const goal = await hud.innerText();
          const bearing = goal.match(/([→←]) (\d+)/);
          const distance = Number(bearing?.[2]);
          const climbing = goal.includes("Climbing");
          const pier = goal.includes("Hold ↑ Chalk");
          const mill = goal.includes("Mill") || goal.includes("pier");
          const balcony = goal.includes("Balcony");
          const tolerance = balcony ? 0 : mill ? 9 : 14;
          if ((mill || balcony || goal.includes("Heights")) && !climbing && !pier &&
              distance > tolerance && distance < 80) {
            if (key) {
              await p.keyboard.up(key);
              key = "";
            } else {
              await p.keyboard.press(bearing[1] === "←" ? "a" : "d", {
                delay: Math.max(45, Math.min(145, distance * 2)),
              });
            }
            await p.waitForTimeout(210);
            continue;
          }
          // Landings, stop and release prompts replace the horizontal bearing.
          // Keep moving through the bank jump. At a true midpoint either mark works.
          const next =
            climbing || pier || goal.includes("↑ Rope") || goal.includes("↑ Jump") || distance <= tolerance
              ? ""
              : bearing ? (bearing[1] === "←" ? "a" : "d")
                : goal.includes("↑ Bank") || goal.includes("Both piers · Stop at mark") ? "d" : "";
          if (next !== key) {
            if (key) await p.keyboard.up(key);
            if (next) await p.keyboard.down(next);
            key = next;
            if (!key && (mill || goal.includes("↑ Rope"))) {
              await p.waitForTimeout(210);
              continue;
            }
          }
          if (goal.includes("↑ Hop")) {
            await p.keyboard.press("w", { delay: 65 });
            await p.waitForFunction(() => !document.querySelector("#raceGoal").innerText.includes("↑ Hop"),
              undefined, {timeout: 1800});
            hops++;
            continue;
          }
          if (goal.includes("↑ Jump")) {
            // Fast footwear can coast past the target before the host
            // receives key-up. Confirm the prompt after coming to rest.
            await p.waitForTimeout(250);
            if ((await hud.innerText()).includes("↑ Jump")) break;
            continue;
          }
          // Wait at the first ledge for P1's shot. P2 keeps the ball
          // for a later landing and climbs the existing line without a gun.
          const follow = i === 0 && j === 1 && !rodeLine;
          if (follow && !key && goal.includes("↑ Launch")) {
            await p.waitForFunction(() => document.querySelector("#raceGoal").innerText.includes("↑ Rope"),
              undefined, { timeout: 12000 });
            continue;
          }
          const climb = !key && (pier || /↑ (Fire|Launch|Rope)/.test(goal));
          // A log on the final bank can replace ↑ Leap with a directional
          // jump. Keep steering through that input to avoid spending a kit.
          const jump = key && goal.includes(key === "a" ? "Jump ←" : "Jump →");
          if (
            !climbing &&
            (climb || jump || goal.includes("↑ Bank") || goal.includes("↑ Leap")) &&
            Date.now() - lastJump > 400
          ) {
            if (climb) {
              await p.keyboard.down("w");
              try {
                // A rival's line can arrive between the prompt and the
                // input. Use the exact frame that showed the climb, even
                // if the next one already says to release at the landing.
                const moving = await waitForLayer("Climbing");
                if (follow) assert.match(moving, /Climbing · Shared rope/);
                if (moving.includes("Climbing · Shared rope")) {
                  rodeLine = true;
                  if (follow) console.log("P2 climbed the rope fired by P1");
                } else if (moving.includes("Climbing · climbing chalk")) {
                  assert.equal(++chalkUses, 1, "Shared bag was spent twice");
                  usedChalk = true;
                  await p.waitForFunction(
                    () => !document.querySelector("#raceGoal").innerText.includes("Climbing"),
                    undefined, { timeout: 20000 },
                  );
                } else {
                  assert.ok(moving.includes("Climbing · " + kits[j].replace(/^equip /, "")), moving);
                  launches++;
                }
              } finally {
                await p.keyboard.up("w");
              }
            } else await p.keyboard.press("w", { delay: 80 });
            lastJump = Date.now();
          }
          await p.waitForTimeout(30);
        }
        assert.match(await hud.innerText(), /↑ Jump/);
        assert.equal(launches, 1, "Expected one launch with " + kits[j]);
        // Seed 242035 has three bays above the personal launch. A racer
        // can also ride P1's rope AND spend the single chalk pickup.
        // Only discount climbs observed on this particular client.
        const bays = field.shelves.filter(p => p.kind === "viaduct").length;
        const onFoot = bays - Number(rodeLine) - Number(usedChalk);
        assert.ok(onFoot >= 1 && hops >= onFoot * 4,
          "Seed " + field.seed + ", P" + (j + 1) + " made " + hops + " jumps across " +
          onFoot + " unassisted bays (shared rope " + rodeLine + ", chalk " + usedChalk + ")");
        assert.match(await hud.innerText(), /Used 3\/3/);
        assert.match(await hud.innerText(), /Reach the red flag/);
        if (j < 2 || usedChalk) console.log("P" + (j + 1), "reached the upper mill with one", kits[j],
          "and", hops, "balcony jumps", { bays, rodeLine, usedChalk });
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
        // Verify the last landing rather than assuming a jump reached the flag.
        for (let attempt = 0; attempt < 6; attempt++) {
          await p.waitForTimeout(720);
          const cue = await hud.innerText();
          if (/You finished/.test(cue) || !(await hud.isVisible())) break;
          if (attempt === 5) throw Error("Missed final landing: " + cue);
          const delta = Number(cue.match(/[→←] (\d+)/)?.[1]);
          if (delta > 10) await p.keyboard.press(cue.includes("←") ? "a" : "d",
            {delay: Math.max(40,Math.min(170,delta * 3))});
          if (!cue.includes("Flume")) await p.keyboard.press("w", {delay:90});
        }
      } catch (error) {
        console.error("P" + (j + 1), await hud.innerText(), await p.innerText("section"));
        throw error;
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
    chalkRounds += chalkUses;
    records.push(points);
    console.log("Points", points);
    if (i < 5) await host.click("#go");
  }
  assert.ok(draws.some((seed, i) => seed !== draws[0] + i), "Old sequential maker seeds: " + draws);
  assert.ok(chalkRounds > 0, "Nobody used the maker’s shared chalk in six races");
  console.log("Single shared chalk climb in", chalkRounds, "of six races");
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
  // Confirm the rock on the quay needs equipment even with a loose end on
  // the new course, using only the actual action prompts on the client.
  await host.click("#go");
  await all((p) => checkReady(p, rematch));
  await all((p) => p.waitForFunction(() => document.querySelector("time").innerText.includes("GO")));
  const carrier = seats[1];
  const prompt = text => carrier.locator("#raceGoal small").filter({ hasText: text })
    .waitFor({ timeout: 5000 });
  await buildCrossing(carrier, "climbing rope");
  await prompt("Grab");
  await carrier.keyboard.press("f", { delay: 90 });
  await prompt("Tie here");
  await carrier.keyboard.press("e", { delay: 90 });
  await prompt("Grab");
  assert.doesNotMatch(await carrier.innerText("#raceGoal"), /↑ Rope|Climbing/);
  await carrier.keyboard.press("f", { delay: 90 });
  await prompt("Drop");
  await carrier.keyboard.press("w", { delay: 1100 });
  assert.doesNotMatch(await carrier.innerText("#raceGoal"), /Climbing|Hold ↑ Chalk/);
  await buildCrossing(carrier, "climbing chalk");
  await carrier.locator("#raceGoal").filter({ hasText: "Hold ↑ Chalk" }).waitFor({ timeout: 3500 });
  await carrier.keyboard.down("w");
  try {
    await carrier.locator("#raceGoal").filter({ hasText: "Climbing · climbing chalk" }).waitFor({ timeout: 3500 });
    await prompt("Tie end");
  } finally {
    await carrier.keyboard.up("w");
  }
  await carrier.keyboard.press("e", { delay: 90 });
  await carrier.locator("[role=status]").filter({ hasText: "tied the free end here" }).waitFor({ timeout: 3500 });
  console.log("P2 tied a climbing rope on the quay, picked up the coil and carried the free end up the rock");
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
        "\n\nP1–3 rode P5’s zip line and P4–6 crossed P3’s plank with All players selected by default. With Creator only selected, P1, P3 and P5 activated the raised apple from the ground. P2, P4 and P6 still needed it, then jumped to collect it. All six created crossings, climbed two layers, dropped one, climbed again and finished." +
        "\n\nEach finisher used one ascent kit and jumped the upper galleries. One racer used the maker’s chalk in " + chalkRounds + " races. Nobody reused it. P2 rode P1’s launched line in the first race. In the rematch P2 tied one end of a climbing rope on the quay, could not climb with the loose end alone, used climbing chalk and tied the free end at the top." +
        "\n\nVerified named noun and adjective conflicts, rejected build recovery and reuse in later rounds. P6 missed the unaided jump, climbed out of the water, kept switch credit, built a crossing and finished. Finishers used at least three different creations on each generated field. All six courses, scores, maker handoffs and rematch agreed.\n",
    );
} finally {
  await browser.close();
}

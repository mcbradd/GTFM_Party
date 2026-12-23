import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { currentCourseGeneration } from "../src/games/edition/terrain.ts";

const live = process.env.LIVE_URL;
const server = live
  ? null
  : await preview({ preview: { port: 4218, host: "127.0.0.1", strictPort: true } });
const site = new URL(live || server.resolvedUrls.local[0]);
const browser = await chromium.launch({
  args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
});
const errors = [];
const roomCode = /\b[A-Z]{6}\b/;
const room = "#raceRoom";

function layout(hash) {
  assert.match(hash, /^#race=7\./);
  const [profile, parcel, pieces, switches, snacks] = JSON.parse(
    decodeURIComponent(hash.slice("#race=7.".length)),
  );
  return [
    profile,
    parcel,
    pieces.map(([name, x, y, ...rest]) => [name, Math.fround(x), Math.fround(y), ...rest]),
    switches,
    snacks,
  ];
}

async function newPage(touch = false) {
  const page = await browser.newPage({
    hasTouch: touch,
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 800 },
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return page;
}

// Count only game commands on the two spectator connections. Never
// record invitation data, player text or identifiers, or alter packets.
async function spectator() {
  const page = await newPage();
  await page.addInitScript(() => {
    window.watchCommands = 0;
    const send = RTCDataChannel.prototype.send;
    RTCDataChannel.prototype.send = function (bytes) {
      const [kind] = JSON.parse(new TextDecoder().decode(bytes));
      if (["event", "keys", "buildCrossing"].includes(kind)) window.watchCommands++;
      return send.call(this, bytes);
    };
  });
  return page;
}

async function racing(page) {
  await page.locator("time").filter({ hasText: /^↑/ }).waitFor({ timeout: 25000 });
  await page.locator(room).waitFor({ state: "hidden", timeout: 15000 });
  assert.equal(await page.innerText("#inspectTerrain"), "Seed 1008");
}

async function checkWatch(page) {
  assert.equal(await page.innerText("h1"), "Chibinauts · Watch");
  for (const label of ["Course piece", "Your crossing", "Movement stick"])
    assert.equal(await page.getByLabel(label, { exact: true }).isVisible(), false);
  assert.equal(await page.locator("#go").isVisible(), false);
  await page.keyboard.press("ArrowRight", { delay: 120 });
  await page.keyboard.press("Enter");
  assert.equal(await page.getByLabel("Your crossing").isVisible(), false);
}

async function build(page, word) {
  const field = page.getByLabel("Your crossing");
  const before = Number((await page.innerText("#raceGoal")).match(/Made (\d+)/)?.[1]);
  assert(Number.isInteger(before));
  await field.fill(word);
  await field.press("Enter");
  await page
    .locator("#raceGoal")
    .filter({ hasText: `Made ${before + 1}` })
    .waitFor({ timeout: 8000 });
  assert.equal(await field.inputValue(), "");
}

// Use the same P1 kit and visible steering cues as online-match.mjs.
// On this voted course P1 must collect a parcel and use all three tools.
async function finish(host) {
  const hud = host.locator("#raceGoal");
  let up = false;
  let held = "";
  const deadline = Date.now() + 95000;
  try {
    while (Date.now() < deadline) {
      const goal = await hud.innerText();
      if (goal.includes("You finished")) {
        assert.match(goal, /Used 3\/3/);
        return;
      }
      const direction = goal.includes("←") ? "a" : "d";
      if (direction !== held) {
        if (held) await host.keyboard.up(held);
        await host.keyboard.down(direction);
        held = direction;
      }
      const rise = /↑ (Swim|Climb|Jump|Push|Fly|Grip)/.test(goal);
      if (rise !== up) {
        if (rise) await host.keyboard.down("w");
        else await host.keyboard.up("w");
        up = rise;
      }
      await host.waitForTimeout(65);
    }
    assert.fail(`P1 could not finish: ${await hud.innerText()}`);
  } finally {
    if (held) await host.keyboard.up(held);
    if (up) await host.keyboard.up("w");
  }
}
async function startWithHeldTouch(racer) {
  const stick = racer.getByLabel("Movement stick");
  const clock = racer.locator("time");
  const session = await racer.context().newCDPSession(racer);
  await clock.filter({ hasText: /^Ready / }).waitFor({ timeout: 25000 });
  assert.match(await racer.innerText("#raceGoal"), /Touch the parcel/);
  const box = await stick.boundingBox();
  assert.ok(box, "Movement stick must be available during Ready");
  const point = {
    id: 1,
    x: Math.round(box.x + box.width * 0.35),
    y: Math.round(box.y + box.height * 0.68),
  };
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  try {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ ...point, x: point.x + 42 }],
    });
    assert.ok(await stick.evaluate((element) => element.classList.contains("steering")));
    assert.match(await clock.innerText(), /^Ready /);
    await clock.filter({ hasText: /^↑/ }).waitFor({ timeout: 5000 });
    // Seed 1008 has a personal parcel on the far edge of the starting
    // platform. Only physical contact by this racer removes that task.
    await racer.waitForFunction(
      () => {
        const goal = document.querySelector("#raceGoal")?.textContent;
        return goal?.includes("Used 0/3") && !goal.includes("Touch the parcel");
      },
      undefined,
      { timeout: 6000 },
    );
    assert.ok(await stick.evaluate((element) => element.classList.contains("steering")));
  } finally {
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await session.detach();
  }
  await racer.locator(".touch-move.active").waitFor({ state: "hidden" });
  console.log("One continuous touch moved a racer from Ready into the shared race");
}

async function watchMatch() {
  const host = await newPage();
  const peers = [];
  for (let i = 0; i < 5; i++) peers.push(await newPage(i === 4));
  const watcher = await spectator();
  const lobby = new URL("?online", site);
  await Promise.all([host, ...peers, watcher].map((page) => page.goto(lobby.href)));
  await host
    .getByRole("combobox", { name: "Atlas route" })
    .selectOption({ label: "The Night Exchange" });
  await host.getByRole("button", { name: "Host a match" }).click();
  await host
    .locator(`${room} output`)
    .filter({ hasText: /Share code/ })
    .waitFor({ timeout: 25000 });
  const code = (await host.locator(`${room} output`).textContent()).match(roomCode)?.[0];
  assert.ok(code);
  await watcher.getByLabel("Room code").fill(code);
  await watcher.getByRole("button", { name: "Watch", exact: true }).click();
  await watcher
    .locator(`${room} output`)
    .filter({ hasText: /1 watching/ })
    .waitFor({ timeout: 25000 });
  await Promise.all(
    peers.map(async (page, index) => {
      const name = index < 3 ? "The Hanging Line" : "The Night Exchange";
      await page.getByRole("combobox", { name: "Atlas route" }).selectOption({ label: name });
      await page.getByLabel("Room code").fill(code);
      await page.getByRole("button", { name: "Join", exact: true }).click();
    }),
  );
  await startWithHeldTouch(peers[4]);
  const racers = [host, ...peers];
  await Promise.all([...racers, watcher].map(racing));
  const labels = await Promise.all(racers.map((page) => page.innerText("h1")));
  assert.deepEqual(
    labels.toSorted(),
    racers.map((_, i) => `Chibinauts · P${i + 1}`),
  );
  // Each side got three votes. P1 breaks the tie for The Night Exchange.
  // Supplies belong to Studio and stay hidden during a shared race.
  const supplies = host.locator('select[aria-label="Atlas supplies"]');
  assert(!(await supplies.isVisible()));
  assert((await supplies.locator("option").allTextContents()).includes("lamp"));
  assert.match(await host.innerText("#raceGoal"), /Touch the parcel/);
  await checkWatch(watcher);
  for (const item of ["equip wheel", "equip paddle", "equip gloves"]) await build(host, item);

  const late = await spectator();
  await late.goto(new URL(`?online&action=watch&code=${code}`, site).href);
  await racing(late);
  await checkWatch(late);
  const returning = peers[0];
  await returning.reload({ waitUntil: "domcontentloaded" });
  const resume = returning.getByRole("button", { name: "Resume", exact: true });
  await resume.waitFor({ timeout: 15000 });
  assert.match(await returning.innerText("#raceRoom output"), /CPU cover/);
  await resume.click();
  await racing(returning);
  assert.equal(await returning.innerText("h1"), labels[1], "Rejoin must keep the original seat");
  await returning.getByLabel("Your crossing").waitFor();
  await build(returning, "wings");

  const all = [...racers, watcher, late];
  await finish(host);
  await Promise.all(
    all.map((page) => page.locator("time").filter({ hasText: /^↓/ }).waitFor({ timeout: 15000 })),
  );
  const results = await Promise.all(
    all.map(async (page) => {
      await page
        .locator("p[role=status]")
        .filter({ hasText: "Settled" })
        .waitFor({ timeout: 95000 });
      assert.equal(await page.innerText("header strong"), "Round 1 complete");
      const dispatch = await page.innerText("#dispatch");
      assert.match(dispatch, /Round 1/);
      const cards = await page.locator("section article").allInnerTexts();
      assert.equal(cards.length, 6);
      assert.match(cards[0], /^P1\s*#1 \d+\.\d{3}s$/);
      for (let i = 1; i < 6; i++) assert.match(cards[i], new RegExp(`^P${i + 1}\\s*Missed .+`));
      return { dispatch, cards };
    }),
  );
  for (const result of results)
    assert.deepEqual(result, results[0], "All seats and both viewers agree");
  const touchSeat = Number(labels.at(-1).split("P").at(-1));
  assert.doesNotMatch(results[0].cards[touchSeat - 1], /parcel/i);
  for (const viewer of [watcher, late]) {
    assert.equal(await viewer.evaluate(() => window.watchCommands), 0);
    assert(!(await viewer.locator("#go").isVisible()));
  }
  console.log(
    "Six player seats and early and late Watch settled on Seed 1008 after reconnect and natural expiry",
    results[0].cards,
  );
}

try {
  const response = await fetch(new URL("build.json", site));
  assert.ok(response.ok);
  const build = await response.json();
  assert.equal(build.product, "Chibinauts");
  assert.match(build.upstream, /^[a-f0-9]{40}$/);
  assert.equal(build.courseGeneration, currentCourseGeneration);
  for (const path of ["game.webmanifest", "portrait.webmanifest", "chibinauts/game.webmanifest"]) {
    const url = new URL(path, site);
    const response = await fetch(url);
    assert.match(response.headers.get("content-type"), /json|manifest/, path);
    const manifest = await response.json();
    assert.equal(manifest.name, build.product);
    assert.equal(new URL(manifest.start_url, url).pathname, site.pathname);
    assert.equal(new URL(manifest.scope, url).href, site.href);
  }
  if (process.env.RELEASE_SHA) assert.equal(build.sha, process.env.RELEASE_SHA);
  if (process.env.RELEASE_UPSTREAM) assert.equal(build.upstream, process.env.RELEASE_UPSTREAM);

  const page = await newPage();
  page.setDefaultTimeout(8000);
  await page.goto(site.href);
  await page.locator("#raceRoom").waitFor();
  assert.equal(await page.locator("html").getAttribute("data-presentation"), "Chibinauts");
  await page.click("#homeSettings");
  const style = page.getByRole("combobox", { name: "Presentation", exact: true });
  await style.selectOption("GTFM_Party");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await page.reload();
  await page.locator("#raceRoom").waitFor();
  assert.equal(await page.locator("html").getAttribute("data-presentation"), "GTFM_Party");
  await page.click("#homeSettings");
  await style.selectOption("Chibinauts");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  const features = new URL("?features", site);
  await page.goto(features.href);
  await page.locator("#raceRoom").waitFor();
  assert.equal(page.url(), features.href);
  assert.equal(await page.locator("html").getAttribute("data-presentation"), "Chibinauts");
  await page.getByRole("link", { name: "Guide", exact: true }).click();
  await page.getByRole("button", { name: "Try a log" }).click();
  await page.getByRole("button", { name: "Try a cork" }).click();
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  assert.equal(await page.getByLabel("Atlas route").locator("option:checked").textContent(), "Automatic");
  await page.locator("#devPanel summary").click();
  const panel = page.locator("#devPanel");
  await panel.getByLabel("Map seed", { exact: true }).waitFor();
  await panel.getByLabel("Lock seed", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Host a match", exact: true }).waitFor();
  await page.goto(site.href);
  await page.getByRole("link", { name: "Studio library", exact: true }).click();
  const newCourse = page.getByRole("link", { name: "New generated course", exact: true });
  assert.equal(await newCourse.getAttribute("href"), "?studio");
  await newCourse.click();
  await page.getByRole("button", { name: "Inspect terrain", exact: true }).waitFor();
  await page.goto(site.href);
  await page.getByRole("link", { name: "Fieldbook" }).click();
  // The library mounts from a lazy module after document navigation.
  await page.getByRole("heading", { name: "Fieldbook", level: 1, exact: true }).waitFor();
  const attempts = page.getByRole("link", { name: "Attempt challenge", exact: true });
  const scenes = page.getByRole("link", { name: "Open in Studio", exact: true });
  await expect(attempts).toHaveCount(6);
  await expect(scenes).toHaveCount(6);
  for (let variant = 0; variant < 6; variant++) {
    const editor = await scenes.nth(variant).getAttribute("href");
    const hash = new URL(editor, site).hash;
    assert.equal(layout(hash)[0], 6 + variant, "Opening Fieldbook station seed");
    assert.equal(editor, `?studio${hash}`);
    assert.equal(
      await attempts.nth(variant).getAttribute("href"),
      `?studio&commission=0.${variant}${hash}`,
    );
  }
  const scene = scenes.nth(2);
  const starting = layout(new URL(await scene.getAttribute("href"), site).hash);
  assert.ok(starting[3], "The chosen Fieldbook commission must require a switch");
  await scene.click();
  const save = page.getByRole("button", { name: "Save scene", exact: true });
  await save.waitFor();
  await save.click();
  await page
    .getByRole("status")
    .getByText(/Saved to Studio slot 1/)
    .waitFor();
  await page.locator("#undo").click();
  await save.click();
  await page
    .getByRole("status")
    .getByText(/Saved to Studio slot 2/)
    .waitFor();

  await page.goto(new URL("?library=studio", site).href);
  const first = page.getByRole("link", { name: "Reopen scene" }).first();
  const second = page.getByRole("link", { name: "Reopen scene" }).nth(1);
  assert.deepEqual(layout(new URL(await first.getAttribute("href"), site).hash), starting);
  const edited = layout(new URL(await second.getAttribute("href"), site).hash);
  assert.equal(edited[3], false, "Undo must remove the native switch objective");
  await first.click();
  await save.waitFor();
  await page.locator("#go").click();
  await page.locator("header strong").filter({ hasText: /^Round 1\/6$/ }).waitFor();
  await page.getByLabel("Your crossing").waitFor();
  await page.locator("time").filter({hasText: /^Untimed$/}).waitFor();
  const rewind = page.getByRole("button", { name: "Rewind scene", exact: true });
  await rewind.waitFor();
  assert.equal(await page.locator("#courseName").isVisible(), false);
  await rewind.click();
  await save.waitFor();
  assert.deepEqual(layout(new URL(page.url()).hash), starting);
  assert.equal(await page.evaluate(() => Object.keys(localStorage).filter(k => k.includes(".proof")).length), 0);

  await page.goto(new URL("?library=studio", site).href);
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON", exact: true }).first().click();
  const file = await downloadEvent;
  const bytes = await readFile(await file.path());
  assert.deepEqual(layout(JSON.parse(bytes).course), starting);
  await page
    .getByLabel("Import scene JSON")
    .setInputFiles({ name: "scene.json", mimeType: "application/json", buffer: bytes });
  await page
    .getByRole("status")
    .getByText(/Saved to Studio slot 3/)
    .waitFor();

  const legacy = JSON.stringify({
    land: 0,
    variant: 0,
    seed: 1,
    wooden: true,
    version: "original",
    pieces: [{ phrase: "tiny crate", x: 250, y: 110, author: 0, facing: 1 }],
  });
  await page.evaluate((text) => localStorage.setItem("chibinauts.press.1.slot0", text), legacy);
  await page.reload();
  const archiveEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export original JSON" }).click();
  assert.equal(await readFile(await (await archiveEvent).path(), "utf8"), legacy);
  await page.getByRole("button", { name: "Remap to shared course" }).click();
  await page
    .getByRole("status")
    .getByText(/Remapped 1 of 1 starting prints/)
    .waitFor();

  await page.goto(site.href);
  await page
    .getByRole("combobox", { name: "Atlas route" })
    .selectOption({ label: "The Night Exchange" });
  await page.getByRole("button", { name: "Solo", exact: true }).click();
  await page.locator("time").filter({hasText: /^↑/}).waitFor();
  assert.equal(await page.innerText("#inspectTerrain"), "Seed 1008");
  assert.equal(await page.getByRole("button", { name: "Rewind scene" }).count(), 0);
  await page.goto(site.href);
  await page.getByLabel("Atlas route").selectOption({ label: "The Night Exchange" });
  await page.getByRole("link", {name:"Studio", exact:true}).click();
  const supplies = page.getByRole("combobox", { name: "Atlas supplies" });
  await supplies.waitFor();
  await supplies.selectOption({ label: "lamp" });
  assert.equal(await page.getByLabel("Course piece", { exact: true }).inputValue(), "lamp");
  assert.deepEqual(errors, []);
  console.log(
    "Verified Chibinauts landing, Fieldbook objective, shared Studio save/reopen/undo/race/rewind/export/import, legacy remap and Atlas supplies",
    build.sha,
  );
  if (process.env.WATCH === "1") await watchMatch();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}

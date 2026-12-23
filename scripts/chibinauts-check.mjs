import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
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

async function scoreNow(page) {
  await page.getByRole("button", { name: "End race" }).click();
  await page.getByRole("button", { name: "Score now" }).click();
}

async function startWithHeldTouch(host, racer) {
  const stick = racer.getByLabel("Movement stick");
  const status = racer.locator("header strong");
  const session = await racer.context().newCDPSession(racer);
  await host.locator("#go").click();
  await status.filter({ hasText: "Start right!" }).waitFor({ timeout: 5000 });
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
    assert.match(await status.innerText(), /Start right!/);
    await status.filter({ hasText: /Round 1\/6 .* finished/ }).waitFor({ timeout: 5000 });
    const start = Number((await racer.locator("#raceGoal").innerText()).match(/→ (\d+)/)?.[1]);
    assert.ok(Number.isFinite(start), "The race HUD must show the distance to the flag");
    await racer.waitForFunction(
      (distance) => {
        const current = document.querySelector("#raceGoal")?.textContent?.match(/→ (\d+)/);
        return current && Number(current[1]) < distance - 36;
      },
      start,
      { timeout: 4000 },
    );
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
  const watcher = await newPage();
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
  await Promise.all(
    [host, ...peers, watcher].map((page) =>
      page
        .locator("header strong")
        .filter({ hasText: /Round 1\/6/ })
        .waitFor({ timeout: 25000 }),
    ),
  );
  assert.match(await watcher.locator("h1").innerText(), /Chibinauts · Watch/);
  assert.equal(await watcher.getByLabel("Course piece").isVisible(), false);
  assert.equal(await watcher.locator("#go").isVisible(), false);
  // Three player votes plus P1 break the tie for the Night Exchange.
  const supplies = host.getByRole("combobox", { name: "Atlas supplies" });
  assert.ok((await supplies.locator("option").allTextContents()).includes("lamp"));
  await startWithHeldTouch(host, peers[4]);
  await Promise.all(
    [host, ...peers, watcher].map((page) =>
      page
        .locator("header strong")
        .filter({ hasText: /Round 1\/6 .* finished/ })
        .waitFor({ timeout: 12000 }),
    ),
  );
  assert.equal(await watcher.getByLabel("Your crossing").isVisible(), false);
  const late = await newPage();
  await late.goto(new URL(`?online&action=watch&code=${code}`, site).href);
  await late
    .locator("header strong")
    .filter({ hasText: /Round 1\/6 .* finished/ })
    .waitFor({ timeout: 25000 });
  assert.match(await late.locator("h1").innerText(), /Chibinauts · Watch/);
  assert.equal(await late.getByLabel("Your crossing").isVisible(), false);
  const returning = peers[0];
  const seat = await returning.locator("h1").innerText();
  await returning.reload({ waitUntil: "domcontentloaded" });
  await returning
    .locator("header strong")
    .filter({ hasText: /Round 1\/6 .* finished/ })
    .waitFor({ timeout: 15000 });
  assert.equal(
    await returning.locator("h1").innerText(),
    seat,
    "Rejoin must keep the original seat",
  );
  const crossing = returning.getByLabel("Your crossing");
  await crossing.fill("wings");
  await crossing.press("Enter");
  await returning.waitForFunction(() => document.querySelector("#crossing input")?.value === "");
  await scoreNow(host);
  await Promise.all(
    [host, ...peers, watcher, late].map((page) =>
      page
        .locator("#dispatch")
        .filter({ hasText: /Round 1/ })
        .waitFor({ timeout: 85000 }),
    ),
  );
  const result = await host.locator("#dispatch").innerText();
  assert.equal(await watcher.locator("#dispatch").innerText(), result);
  assert.equal(await late.locator("#dispatch").innerText(), result);
  console.log(
    "Six player seats plus read-only early and late Watch synchronized on the voted Atlas route, including a resumed race input after same-tab reconnect",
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
  assert.equal(await page.getByRole("link", { name: "Attempt challenge" }).count(), 6);
  const commission = await page
    .getByRole("link", { name: "Attempt challenge" })
    .nth(2)
    .getAttribute("href");
  assert.match(commission, /commission=0.2/);
  const scene = page.getByRole("link", { name: "Open in Studio" }).nth(2);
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

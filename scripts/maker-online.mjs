import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { buildPair, scoreTurn, standings } from "./studio/makerMatch.ts";
import { wallSample } from "./studio/wallSample.ts";

// Public proof: SITE + RELEASE_SHA, optionally ALT_SITE + ALT_RELEASE_SHA
// for the other product. Without SITE use this checkout's production preview.
// Six isolated browser contexts. No injected clocks, game hooks or test routes.
const env = process.env;
const artifacts = `test-results/maker-online/${Date.now()}`;
mkdirSync(artifacts, { recursive: true });
const report = env.MAKER_REPORT || `${artifacts}/report.json`;
const seats = [0, 1, 2, 3, 4, 5];
const peers = [];
const errors = [];
function trace(event, data) {
  appendFileSync(
    `${artifacts}/events.jsonl`,
    `${JSON.stringify({ time: Date.now(), event, ...data })}\n`,
  );
}
async function release(site, expected, upstream) {
  const url = new URL(site);
  const response = await fetch(new URL(`build.json?run=${Date.now()}`, url), {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200);
  const { sha, product, upstream: parent, version, time } = await response.json();
  if (expected || !["localhost", "127.0.0.1"].includes(url.hostname))
    assert.equal(sha, expected, `Pin RELEASE_SHA for ${site}`);
  if (upstream) assert.equal(parent, upstream);
  return { site: url.href, sha, product, upstream: parent, version, time };
}
function button(page, name) {
  return page.getByRole("button", { name, exact: true });
}
async function client(browser, player, code) {
  const { seat, style, product, site, sha } = player;
  const page = await browser.newPage({ viewport: { width: 980, height: 640 } });
  peers.push(page);
  page.setDefaultTimeout(16000);
  page.on("pageerror", (e) => {
    errors.push([seat, e.message]);
    trace("exception", { seat, error: e.message });
  });
  const target = new URL(site);
  target.searchParams.set("rev", sha);
  if (style !== product) {
    await page.goto(target.href);
    await page.click("#homeSettings");
    await page.getByRole("combobox", { name: "Presentation", exact: true }).selectOption(style);
    await button(page, "Apply").click();
  }
  target.searchParams.set("quick", code ?? "1");
  const [bundle] = await Promise.all([
    page.waitForResponse((r) => /\/assets\/quickSession-[\w-]+\.js$/.test(r.url())),
    page.goto(target.href),
  ]);
  assert((await bundle.text()).includes(sha), `P${seat + 1} loaded stale code`);
  if (!seat) await button(page, "Host").click();
  await page.locator(".quickWaiting").waitFor();
  const own = page.locator('.quickSeats li[data-local="true"]');
  await expect(own).toHaveAttribute("data-seat", String(seat));
  const room = (await page.locator(".quickCode").innerText()).trim();
  assert.match(room, /^[A-Z]{6}$/);
  if (code) assert.equal(room, code);
  await page.locator(".quickReady").click();
  await expect(own).toHaveAttribute("data-state", "ready");
  trace("ready", { ...player, code: room, bundle: bundle.url() });
  return room;
}
function all(fn) {
  assert.equal(peers.length, 6);
  assert.deepEqual(errors, []);
  return Promise.all(peers.map(fn));
}
function shot(page, seat, name) {
  return page.screenshot({ path: `${artifacts}/P${seat + 1}-${name}.png` });
}
async function session(players, code, build, match) {
  const seeds = await all(async (page, seat) => {
    const root = page.locator(".quickSession");
    await expect(root).toHaveAttribute("data-match", String(match), { timeout: 18000 });
    const data = await root.evaluate((el) => ({ ...el.dataset }));
    assert.equal(data.code, code);
    assert.equal(data.revision, players[seat].sha);
    assert.equal(data.cover, "");
    assert.equal(data.build, build);
    assert.equal(data.style, players[seat].style);
    assert.equal(data.local, String(seat));
    assert.match(data.seed, /^(0|[1-9]\d*)$/);
    assert(Number.isSafeInteger(Number(data.seed)));
    return Number(data.seed);
  });
  assert.equal(new Set(seeds).size, 1, "Seeds disagree");
  trace("session", { match, code, build, seeds });
  return seeds[0];
}
const toolOrder = ["spring", "fan", "glider", "drill", "boots", "anchor"];
async function opening(maker) {
  await all(async (page, seat) => {
    await page.locator(".ferryMake").waitFor();
    await expect(page.locator(".quickTop span")).toHaveText(
      `You · P${seat + 1} · Turn ${maker + 1}/6`,
    );
    await expect(page.locator(".ferryMake h2")).toHaveText(
      seat === maker ? "Your turn to make" : `P${maker + 1} is making`,
    );
    await expect(page.locator(".ferryBank")).toHaveText(6 - maker + " left");
    await expect(button(page, "Go")).toHaveCount(seat === maker ? 1 : 0);
  });
}
async function make(maker) {
  await opening(maker);
  const page = peers[maker];
  const phrase = toolOrder[maker];
  const word = page.getByRole("textbox", { name: "Your word" });
  const picker = page.getByLabel("Choose a tool");
  for (const name of toolOrder.slice(0, maker))
    assert(await picker.locator('option[value="' + name + '"]').evaluate((o) => o.disabled));
  if (maker) {
    await word.fill("trampoline");
    await word.press("Enter");
    await expect(page.locator(".ferryMake [role=status]")).toContainText(
      "Spring already used this match",
    );
  }
  await picker.selectOption(phrase);
  await expect(word).toHaveValue(phrase);
  await word.fill(phrase);
  await word.press("Enter");
  trace("print", { maker, phrase });
  await all(async (p) => {
    await expect(p.locator(".ferryPhase")).toHaveText("Proof");
    await expect(p.locator(".ferryBank")).toHaveText(
      phrase[0].toUpperCase() + phrase.slice(1) + " placed",
    );
    await expect(p.locator(".ferryLog")).toHaveText(`P${maker + 1} · ${phrase} · 1 placed`);
  });
  await shot(page, maker, "proof");
  await button(page, "Go").click();
  trace("go", { maker });
  return phrase;
}

// Read only positions of the current on-screen racer. Once another racer
// takes the camera, that view can no longer prove a crossing or a bounce.
async function pose(page, minX = 0, minY = 0, maxY = 36) {
  const sample = await page.waitForFunction(
    ({ minX, minY, maxY }) => {
      const canvas = document.querySelector(".quickRun canvas");
      if (!canvas || document.querySelector(".ferryObserver")) throw Error("Lost local racer");
      const x = Number(canvas.dataset.x),
        y = Number(canvas.dataset.y);
      if (x >= minX && y >= minY && y <= maxY) return { x, y };
      if (minY && x > 58) throw Error("Missed spring");
    },
    { minX, minY, maxY },
    { timeout: 30000 },
  );
  const point = await sample.jsonValue();
  await sample.dispose();
  return point;
}
async function probeWall(page, seat) {
  const action = ["hold", "hold", "repeat", "repeat", "walk", "walk"][seat];
  await pose(page, 55.66, 16.61, 16.62);
  await shot(page, seat, "post");
  const capture = page.evaluate(async () => {
    const samples = [];
    const start = performance.now();
    do {
      await new Promise(requestAnimationFrame);
      const view = document.querySelector(".quickRun canvas");
      if (!view || document.querySelector(".ferryObserver")) throw Error("Lost wall view");
      samples.push({
        x: Number(view.dataset.x),
        y: Number(view.dataset.y),
        t: performance.now() - start,
      });
    } while (performance.now() - start < 3200);
    return samples;
  });
  const press = async () => {
    await wait(150);
    if (action === "hold") {
      await page.keyboard.down("ArrowUp");
      await wait(2000);
      await page.keyboard.up("ArrowUp");
    } else if (action === "repeat") {
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press("ArrowUp", { delay: 150 });
        await page.keyboard.press("ArrowUp", { delay: 55 });
        await wait(640);
      }
    }
  };
  const [samples] = await Promise.all([capture, press()]);
  trace("wall", { seat, action, samples });
  return wallSample(action, samples);
}

// Alternate maker and rival pickups. Every seat gets a distinct tool once.
function collector(maker) {
  return maker % 2 ? (maker + 2) % 6 : maker;
}

async function run(page, seat, maker, wall = false) {
  const count = page.locator(".quickCount");
  await expect(count).toBeVisible({ timeout: 7000 });
  const start = await pose(page);
  assert.equal(start.x, 2);
  assert(Math.abs(start.y - 24.615) < 0.001);
  await expect(count).toBeHidden();
  const key = async (action, key) => {
    trace(action, { maker, seat, key });
    await page.keyboard[action](key);
  };
  const press = await pose(page);
  assert(press.x === start.x && Math.abs(press.y - start.y) < 0.01);
  await key("down", "ArrowRight");
  let jump = null,
    peak = null,
    turn = null,
    drop = null;
  let probe;
  if (collector(maker) === seat && !wall) {
    jump = await pose(page, 44.75);
    await key("down", "ArrowUp");
    if (!maker) peak = await pose(page, 47, 28);
    await expect(page.locator(".quickBank")).toHaveText(
      "P" + (seat + 1) + " used " + toolOrder[maker],
      { timeout: 6000 },
    );
    await key("up", "ArrowUp");
  }
  if (wall || collector(maker) !== seat || maker >= 4) {
    // Follow the visible switchback using this seat's own camera.
    turn = await pose(page, 50, 0, 17);
    assert(turn.x < 56 && turn.y > 16);
    if (wall) probe = await probeWall(page, seat);
    await key("up", "ArrowRight");
    await key("down", "ArrowLeft");
    drop = await pose(page, 0, 0, 11);
    assert(drop.x < 30 && drop.y > 4);
    await key("up", "ArrowLeft");
    await key("down", "ArrowRight");
  }
  // A gliding racer can still be airborne at x = 90. Observe the landing.
  const finish = await pose(page, 90, 0, 4.99);
  assert(finish.y < 5);
  const record = { seat, start, press, jump, peak, turn, drop, probe, finish, delayMs: 0 };
  trace("nearFlag", { maker, ...record });
  if (!wall && maker === 1 && seat === collector(maker)) {
    // The fan vanished before this seat finished. Its public receipt should
    // still be available, without disclosing the pin to the other players.
    const panel = page.locator(".ferryObserver");
    await panel.getByRole("combobox", { name: "Inspect", exact: true }).selectOption("10");
    await button(page, "Pin").click();
    const status = panel.locator("[role=status]");
    await expect(status).toContainText(/Pinned.*P2.*fan.*Used by P4.*gust/);
    record.pin = await status.innerText();
    trace("pinned", { maker, seat, text: record.pin });
  }
  return record;
}
async function readScores(page, seat) {
  const board = page.locator(".quickScores");
  await expect(board.locator(".quickVerdict [role=status]")).toHaveText("Agreed", {
    timeout: 15000,
  });
  const snapshot = await board.evaluate((el, local) => {
    const text = (root, selector) => {
      const n = root.querySelector(selector);
      if (!n.checkVisibility()) throw Error("Hidden score field");
      return n.textContent.trim().replace(/\s+/g, " ");
    };
    return {
      title: text(el, "h2"),
      verdict: text(el, ".quickVerdict [role=status]"),
      leaders: text(el, ".quickLeaders"),
      rows: Array.from(el.querySelectorAll("li"), (row) => {
        const seat = row.dataset.seat;
        const name = text(row, "strong");
        if (
          !name.startsWith(`P${Number(seat) + 1} · `) ||
          name.endsWith(" · You") !== (Number(seat) === local)
        )
          throw Error("Score belongs to a different player");
        return {
          seat,
          tick: row.dataset.finishTick,
          place: text(row, "span"),
          detail: text(row, "small"),
          sum: text(row, "b"),
        };
      }),
    };
  }, seat);
  trace("board", { seat, ...snapshot });
  return snapshot;
}
// A focused room, separate from the six-turn proof. Requests cross a
// real network. A later tick can see occupancy without competing in the
// winning batch. Only a same-tick loss proves that the winner was named.
async function disputedPrint(players, code, build, seed) {
  await opening(0);
  await button(peers[0], "Go").click();
  const phrases = ["spring", "springboard", "trampoline"];
  await all(async (page, seat) => {
    const count = page.locator(".quickCount");
    await expect(count).toBeVisible({ timeout: 7000 });
    await expect(count).toBeHidden();
    await page.getByRole("textbox", { name: "Your word" }).fill(phrases[seat % 3]);
  });
  await all((page) => page.keyboard.press("Enter"));
  const claims = await all(async (page, seat) => {
    const status = page.locator(".quickDock [role=status]");
    await expect(status).toHaveText(
      /^(Accepted|Occupied|Taken|(?:Spring|Tool) already placed|P[1-6] claimed)/,
    );
    const text = await status.innerText();
    const balance = await page.locator(".quickBank").innerText();
    await expect(page.getByRole("textbox", { name: "Your word" })).toHaveValue(phrases[seat % 3]);
    await shot(page, seat, "dispute");
    return { seat, text, balance };
  });
  trace("claims", { claims });
  console.log("H31c", claims);
  const paid = claims.filter((c) => c.balance === "2/3 stamps");
  assert.equal(paid.length, 1);
  assert.match(paid[0].text, /^Accepted/);
  const lost = claims.filter((c) => c.seat !== paid[0].seat);
  assert(lost.every((c) => c.balance === "3/3 stamps"));
  const tied = lost.filter((c) => !/^(Occupied|(?:Spring|Tool) already placed)/.test(c.text));
  assert(tied.length > 0, "No same-tick loss observed");
  for (const row of tied) assert.equal(row.text, `P${paid[0].seat + 1} claimed it · Stamp kept`);
  assert.equal(await session(players, code, build, 1), seed);
  assert.deepEqual(errors, []);
  writeFileSync(report, JSON.stringify({ check: "H31c", build, players, seed, claims }, null, 2));
}
async function play(browser) {
  const primary = await release(
    env.SITE ?? server.resolvedUrls.local[0],
    env.RELEASE_SHA,
    env.RELEASE_UPSTREAM,
  );
  const alternate = env.ALT_SITE
    ? await release(env.ALT_SITE, env.ALT_RELEASE_SHA, env.ALT_RELEASE_UPSTREAM)
    : undefined;
  const build = buildPair(primary, alternate);
  const other = primary.product === "Chibinauts" ? "GTFM_Party" : "Chibinauts";
  const players = seats.map((seat) => ({
    seat,
    ...(seat % 2 && alternate ? alternate : primary),
    style: seat % 2 ? other : primary.product,
  }));
  trace("start", { players, build });
  console.log("Quick six-seat proof", build, artifacts);
  let code;
  for (const player of players) code = await client(browser, player, code);
  await all(async (page, seat) => {
    await expect(page.locator('.quickSeats li[data-state="ready"]')).toHaveCount(6);
    if (seat !== 0) await expect(page.locator(".quickStart")).not.toBeVisible();
  });
  await peers[0].locator(".quickStart").click();
  const seed = await session(players, code, build, 1);
  if (env.CHECK_WALL === "1") {
    await opening(0);
    await button(peers[0], "Go").click();
    const controls = await all((page, seat) => run(page, seat, 0, true));
    const scores = await all(readScores);
    const result = scoreTurn(
      0,
      seats.map(() => 0),
      scores,
    );
    assert(!result.ticks.includes(null));
    assert.equal(await session(players, code, build, 1), seed);
    for (const site of [primary, alternate].filter(Boolean))
      assert.deepEqual(await release(site.site, site.sha, site.upstream), site);
    assert.deepEqual(errors, []);
    writeFileSync(
      report,
      JSON.stringify({ check: "J12", build, players, seed, controls, scores, result }, null, 2),
      { flag: "wx" },
    );
    console.log(
      "J12 wall",
      controls.map((c) => c.probe),
      result.ticks,
      report,
    );
    return;
  }
  if (env.CHECK_PRINT === "1") return disputedPrint(players, code, build, seed);
  let totals = seats.map(() => 0);
  const rounds = [];
  for (const maker of seats) {
    console.log(`Turn ${maker + 1}/6 · P${maker + 1} makes`);
    const phrase = await make(maker);
    const controls = await all((page, seat) => run(page, seat, maker));
    const scores = await all(readScores);
    await all(async (page, seat) => {
      trace("up", { maker, seat, key: "ArrowRight" });
      await page.keyboard.up("ArrowRight");
      await shot(page, seat, `agreed-${maker + 1}`);
    });
    const result = scoreTurn(maker, totals, scores);
    assert(!result.ticks.includes(null), "All six humans must finish");
    const user = collector(maker);
    assert(controls.every((c, i) => (i === user ? c.jump : c.turn && c.drop && !c.peak)));
    if (maker)
      assert(
        result.ticks.every((tick, i) => i === user || tick > result.ticks[user]),
        "Each tool must beat the road",
      );
    else
      assert(
        result.ticks.every((tick, i) => i === maker || tick - result.ticks[maker] > 120),
        "A spring crossing must beat every switchback by at least two seconds",
      );
    assert.equal(await session(players, code, build, 1), seed);
    const record = { maker, phrase, user, controls, scores, ...result };
    trace("turn", record);
    console.log("Crossings", result.ticks, "points", result.points);
    rounds.push(record);
    totals = result.totals;
  }
  await all((page) =>
    expect(page.locator(".quickScores h2")).toHaveText("Final standings", { timeout: 12000 }),
  );
  const final = await all(readScores);
  assert.deepEqual(
    standings(
      rounds.map((r) => r.points),
      final,
    ),
    totals,
  );
  await all(async (page, seat) => {
    await shot(page, seat, "final");
    await expect(button(page, "Rematch")).toHaveCount(seat ? 0 : 1);
    await button(page, "Recap").click();
    const select = page.getByRole("combobox", { name: "Turn", exact: true });
    await expect(select.locator("option")).toHaveCount(6);
  });
  for (const { maker, scores } of rounds) {
    await all((page) =>
      page.getByRole("combobox", { name: "Turn", exact: true }).selectOption(String(maker)),
    );
    assert.deepEqual(await all(readScores), scores, `Turn ${maker + 1} changed on recall`);
    await all(async (page, seat) => {
      const pin = page.locator(".quickPin");
      if (maker === 1 && seat === collector(maker)) {
        await expect(pin).toBeVisible();
        await expect(pin).toContainText(/Pinned.*P2.*fan.*Used by P4.*gust/);
      } else await expect(pin).toBeHidden();
    });
  }
  await button(peers[0], "Rematch").click();
  const rematch = { match: 2, seed: await session(players, code, build, 2) };
  await opening(0);
  await all(async (page, seat) => {
    await expect(page.getByRole("textbox", { name: "Your word" })).toHaveValue("");
    await shot(page, seat, "rematch");
  });
  const aim = peers[0].getByRole("button", { name: "Aim on course" });
  for (let i = 0; i < 16; i++) await aim.press("ArrowRight");
  for (let i = 0; i < 4; i++) await aim.press("ArrowUp");
  const word = peers[0].getByRole("textbox", { name: "Your word" });
  await word.fill("spring");
  await word.press("Enter");
  await expect(peers[0].locator(".ferryTray [role=status]")).toContainText("That spot is taken");
  await all(async (page) => {
    await expect(page.locator(".ferryBank")).toHaveText("6 left");
  });
  rematch.blocked = { x: 53, y: 26.5 };
  await button(peers[0], "Suggested spot").click();
  await make(0);
  rematch.accepted = { x: 49, y: 25.5 };
  for (const site of [primary, alternate].filter(Boolean))
    assert.deepEqual(
      await release(site.site, site.sha, site.upstream),
      site,
      "Build changed during proof",
    );
  assert.deepEqual(errors, []);
  mkdirSync(dirname(report), { recursive: true });
  writeFileSync(
    report,
    `${JSON.stringify({ code, build, seed, players, rounds, final, totals, rematch }, null, 2)}\n`,
    { flag: "wx" },
  );
  console.log("Quick six makers, 36 crossings, recap, totals and rematch", totals, report);
}

const server = env.SITE
  ? undefined
  : await preview({
      preview: { host: "127.0.0.1", port: Number(env.PREVIEW_PORT ?? 4195), strictPort: true },
    });
let browser;
try {
  browser = await chromium.launch({
    args: [
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
    ],
  });
  await play(browser);
} catch (error) {
  trace("failed", { error: String(error) });
  await Promise.allSettled(
    peers.map(async (p, seat) => {
      const text = await p.locator("body").innerText({ timeout: 3000 });
      trace("last", { seat, text });
      console.error(`P${seat + 1}`, text.slice(0, 360));
      await shot(p, seat, "failure");
    }),
  );
  throw error;
} finally {
  await browser?.close();
  await server?.close();
}

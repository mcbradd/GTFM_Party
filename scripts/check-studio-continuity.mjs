import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { suitNames } from "../src/games/edition/raceSuits.ts";
import { raceDrive, withinWindow } from "./studio/raceDrive.ts";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4195),
        strictPort: true,
      },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const button = (p, name) => p.getByRole("button", { name, exact: true });
const field = (p) => p.getByLabel("Your crossing");
const clock = (p) => p.locator("time");
const standings = (p) => p.locator("section article");
const seed = 1008;
// The Night Exchange carries a parcel at the start, followed by cliff,
// lake and hill. Leave balloon, boat and sail available to the substitute.
const opening = [
  ["helicopter", "paddle", "wheel"],
  ["drone", "swimsuit", "bike"],
  ["jetpack", "board", "skis"],
  ["fan", "mask", "shoe"],
  ["wing", "tube", "car"],
];
let kits = opening;
async function build(p, i, piece) {
  const input = field(p);
  await input.fill(`equip ${kits[i][piece]}`);
  await input.press("Enter");
  await expect(input).toHaveValue("");
  await expect(p.locator("#raceGoal")).toContainText(`Made ${piece + 1} ·`);
}

// Like online-match, drive from each player's own visible hints. No
// simulation access, clock overrides, forced progress or packet injection.
async function drive(p, i) {
  const pilot = raceDrive(p.keyboard, kits[i][0]);
  let used = 0,
    goal = "";
  const end = Date.now() + 100000;
  try {
    while (Date.now() < end) {
      const label = await p.evaluate(() => {
        if (document.querySelector("#raceRoom").open) return "Interrupted";
        if (document.querySelector("#courseName").getClientRects().length) return null;
        return document.querySelector("#raceGoal").textContent;
      });
      if (label === null) break;
      goal = label;
      assert.notEqual(goal, "Interrupted", `P${i + 2} lost the session`);
      const progress = Number(goal.match(/Used (\d)\/3/)?.[1]);
      if (Number.isFinite(progress)) {
        assert(progress >= used && progress <= 3, goal);
        used = progress;
      }
      if (goal.includes("You finished")) break;
      await pilot.steer(goal);
      await delay(75);
    }
    assert(Date.now() < end, `No result for P${i + 2}: ${goal}`);
    return { used, flew: pilot.flew };
  } finally {
    await pilot.release();
  }
}

// Hold only one renderer. The authority and other racers keep stepping.
async function pauseGuest(p) {
  const session = await p.context().newCDPSession(p);
  try {
    await session.send("Debugger.enable");
    const paused = new Promise((resolve) => session.once("Debugger.paused", resolve));
    await session.send("Debugger.pause");
    await Promise.race([paused, delay(2000).then(() => assert.fail("No renderer pause"))]);
    const start = performance.now();
    await delay(250);
    await session.send("Debugger.resume");
    console.log("P6 renderer paused", Math.round(performance.now() - start), "ms");
  } finally {
    await session.detach();
  }
}

function record(round, cards, used) {
  assert.equal(cards.length, 6);
  const cells = cards.map((card, i) => {
    assert.match(card, new RegExp(`^P${i + 1}\\s*(?:#\\d \\d+\\.\\d{3}s|Missed .+)$`));
    return card.replace(/^P\d\s*(?:#\d )?/, "");
  });
  const times = cells.map((c) => (c.startsWith("Missed") ? Infinity : Number.parseFloat(c)));
  const first = Math.min(...times);
  assert(first > 0 && Number.isFinite(first));
  assert(times.slice(1).some(Number.isFinite), "No human-controlled seat finished");
  for (const [i, t] of times.entries()) {
    if (!Number.isFinite(t)) continue;
    assert(withinWindow(first, t), cards[i]);
    if (i) {
      assert(used[i - 1].flew, cards[i]);
      assert.equal(used[i - 1].used, 3, cards[i]);
    }
    assert(cards[i].includes(`#${1 + times.filter((x) => x < t).length} `), cards[i]);
  }
  return `| ${round} | ${cells.join(" | ")} |`;
}

try {
  const { sha, product, upstream } = await (
    await fetch(new URL("build.json", site), { cache: "no-store" })
  ).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  if (process.env.RELEASE_UPSTREAM) assert.equal(upstream, process.env.RELEASE_UPSTREAM);
  assert(["GTFM_Party", "Chibinauts"].includes(product));
  const alternate = product === "Chibinauts" ? "GTFM_Party" : "Chibinauts";
  console.log("G06d4", product, sha, upstream ?? sha);
  async function player(_, index) {
    const p = await browser.newPage({ viewport: { width: 1080, height: 680 } });
    p.setDefaultTimeout(20000);
    p.on("pageerror", (error) => errors.push(error.message));
    await p.addInitScript(() => {
      // Count connected peers without reading friend codes or messages.
      const peers = new Set();
      const original = RTCPeerConnection.prototype.setRemoteDescription;
      RTCPeerConnection.prototype.setRemoteDescription = function (...args) {
        peers.add(this);
        return original.apply(this, args);
      };
      window.readyLinks = () => [...peers].filter((w) => w.connectionState === "connected").length;
      // As in online-match, isolate clipboard writes between devices.
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.matchCopy = text;
          },
        },
      });
    });
    const bundle = p.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await p.goto(new URL(`?online&rev=${sha}`, site).href);
    assert((await (await bundle).text()).includes(sha), "Loaded a stale party bundle");
    if (index % 2) {
      await p.click("#homeSettings");
      await p.locator("#displaySettings [name=presentation]").selectOption(alternate);
      await button(p, "Apply").click();
    }
    await expect(p.locator("html")).toHaveAttribute(
      "data-presentation",
      index % 2 ? alternate : product,
    );
    return p;
  }
  const [host, watch, ...guests] = await Promise.all(Array.from({ length: 7 }, player));
  const panel = host.locator("#devPanel");
  await panel.locator("summary").click();
  await host.getByLabel("Items built by racers").selectOption({ label: "Creator only" });
  await panel.locator(".map-seed-settings input[type=number]").fill(String(seed));
  await panel.locator(".map-seed-settings input[type=checkbox]").check();
  await panel.locator("summary").click();
  await button(host, "Host a match").click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  assert(/^[A-Z]{6}$/.test(code));
  async function join(p, name) {
    await p.getByLabel("Room code").fill(code);
    await button(p, name).click();
  }
  await join(watch, "Watch");
  await output.filter({ hasText: "1 watching" }).waitFor();
  await Promise.all(guests.map((p) => join(p, "Join")));
  await Promise.all(
    [host, watch, ...guests].map(async (p) => {
      await clock(p).filter({ hasText: /^↑/ }).waitFor();
      const rules = await p.locator("#invitationRules").textContent();
      assert(rules.includes(`Creator only · Locked ${seed}`));
      assert(rules.includes(`Build ${(upstream ?? sha).slice(0, 8)}`));
    }),
  );
  await expect(watch.locator("h1")).toContainText("Watch");
  await expect(field(watch)).toBeHidden();
  const ids = await Promise.all(
    guests.map(async (p) => (await p.innerText("h1")).split(" · ").at(-1)),
  );
  assert.deepEqual([...ids].sort(), ["P2", "P3", "P4", "P5", "P6"]);
  const seats = kits.map((_, i) => guests[ids.indexOf(`P${i + 2}`)]);
  const all = (fn) => Promise.all(seats.map(fn));
  const successor = seats[0];
  await all((p) => p.waitForFunction(() => window.readyLinks() === 5));
  await all((p, i) => build(p, i, 0));
  const draft = field(seats[3]);
  await draft.fill("draftcanary");
  const lost = performance.now();
  await host.close();
  const elapsed = () => Math.round(performance.now() - lost);
  const [handoff, recap] = await Promise.all([
    all(async (p) => {
      await expect(p.locator("#roomHelp")).toContainText("controls are frozen", { timeout: 6700 });
      await expect(p.locator("#raceRoom")).toBeVisible();
      const held = await clock(p).textContent();
      await delay(300);
      assert.equal(await clock(p).textContent(), held);
      await p
        .locator("#authorityNotice")
        .filter({ hasText: "P2 now hosts" })
        .waitFor({ timeout: Math.max(1, 13000 - elapsed()) });
      const duration = elapsed();
      assert(duration <= 13000, "Late takeover");
      await expect(p.locator("#raceRecap")).toHaveCount(0);
      await expect(p.locator("#raceGoal")).toContainText("Made 1 ·");
      return duration;
    }),
    (async () => {
      const card = watch.locator("#raceRecap");
      await card.waitFor({ timeout: 13000 });
      const duration = elapsed();
      assert(duration <= 13000, "Late spectator recap");
      await expect(card).toContainText("No settled rounds");
      await expect(watch.getByRole("link", { name: "Home", exact: true })).toBeVisible();
      const href = await card
        .getByRole("link", { name: "Open course in Studio" })
        .getAttribute("href");
      assert.match(href, /^\?studio#race=12\./);
      assert.equal(JSON.parse(decodeURIComponent(href.slice(href.indexOf(".") + 1)))[0], seed);
      assert(!href.includes(code) && !decodeURIComponent(href).includes("draftcanary"));
      return duration;
    })(),
  ]);
  await expect(draft).toHaveValue("draftcanary");
  await watch.close();
  console.log("P2 elected in", Math.max(...handoff), "ms, Watch recapped in", recap, "ms");
  const records = [];
  for (let round = 1; round <= 7; round++) {
    const current = round === 7 ? 1 : round;
    // On this locked course the substitute drafts from the start of the
    // roster. The five remaining seats choose fresh gear from the far end.
    kits =
      current === 1
        ? opening
        : opening.map((_, i) =>
            [suitNames.cliff, suitNames.lake, suitNames.hill].map((list) =>
              list.at(-1 - (current - 2) * 5 - i),
            ),
          );
    await all(async (p, i) => {
      await clock(p).filter({ hasText: /^↑/ }).waitFor();
      await expect(p.locator("header strong")).toHaveText(`Round ${current}/6 · CPU ×1`);
      await expect(p.locator("h1")).toContainText(`P${i + 2}`);
      await expect(p.locator("#inspectTerrain")).toHaveText(`Seed ${seed}`);
      await expect(standings(p).first()).toContainText("P1 · CPU");
      await expect(p.locator("#go")).toBeHidden();
      for (let piece = round === 1 ? 1 : 0; piece < (round === 7 ? 1 : 3); piece++)
        await build(p, i, piece);
    });
    if (round === 7) break;
    if (round === 2) await pauseGuest(seats[4]);
    const used = await all(drive);
    const tables = await all(async (p) => {
      await p.locator("p[role=status]").filter({ hasText: "Settled" }).waitFor({ timeout: 100000 });
      await expect(p.locator("#authorityNotice")).toContainText("P2 hosts · CPU controls P1");
      if (p === successor) await expect(p.locator("#go")).toBeEnabled();
      else await expect(p.locator("#go")).toBeHidden();
      return standings(p).allInnerTexts();
    });
    for (const cards of tables) assert.deepEqual(cards, tables[0]);
    records.push(record(round, tables[0], used));
    console.log(records.at(-1));
    if (round === 6) {
      const reports = await all(async (p) => {
        await button(p, "Copy match").click();
        await p.waitForFunction(() => !!window.matchCopy);
        return p.evaluate(() => window.matchCopy);
      });
      for (const report of reports) assert.equal(report, reports[0]);
      assert(reports[0].startsWith(`${product} ${sha.slice(0, 7)} · Online · Finish times`));
      assert.deepEqual(
        reports[0].split("\n").filter((line) => /^\| \d /.test(line)),
        records,
      );
    }
    await button(successor, round === 6 ? "Rematch" : "Next round").click();
  }
  assert.deepEqual(errors, []);
  console.log(
    "G06d4",
    sha,
    "five independent survivors, six settled rounds, identical exports and rematch",
  );
} finally {
  await browser.close();
  await server?.close();
}

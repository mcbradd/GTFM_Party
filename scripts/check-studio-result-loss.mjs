import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { compareRooms } from "./check-studio-style-parity.mjs";
import { buildPair } from "./studio/makerMatch.ts";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4192),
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

// Keep only public journal receipts and per-channel counts. In the first
// trial withhold one direct acknowledgement until its host disappears.
// The same player must confirm on the new term through normal game code.
function observe() {
  const trace = { diffs: [], acks: [], ready: [], held: 0 };
  window.resultTrace = trace;
  const peers = new Set();
  const describe = RTCPeerConnection.prototype.setRemoteDescription;
  RTCPeerConnection.prototype.setRemoteDescription = function (...args) {
    peers.add(this);
    return describe.apply(this, args);
  };
  window.connected = () => [...peers].filter((p) => p.connectionState === "connected").length;
  const channels = new Map();
  const original = RTCDataChannel.prototype.send;
  const decoder = new TextDecoder();
  RTCDataChannel.prototype.send = function (bytes) {
    const raw = JSON.parse(decoder.decode(bytes));
    const epoch = raw[0] === "continuation" ? raw[1] : 0;
    const packet = epoch ? raw[2] : raw;
    if (!channels.has(this)) channels.set(this, channels.size);
    const link = channels.get(this);
    if (packet[0] === "diff" && ["finish", "settled", "next"].includes(packet[2][0]))
      trace.diffs.push({ link, epoch, cursor: packet[1], event: packet[2] });
    if (packet[0] === "ready" && packet.length === 7 && packet[6]?.version === 1)
      trace.ready.push({ link, epoch: packet[3], cursor: packet[6] });
    if (packet[0] === "finishAck") {
      trace.acks.push({ epoch, cursor: packet[1] });
      if (!epoch && window.holdOriginal) {
        trace.held++;
        return;
      }
    }
    return original.call(this, bytes);
  };
}

async function joinRoom(sha, products) {
  const roster =
    products && Array.from({ length: 6 }, (_, seat) => ({ seat, ...products[seat % 2] }));
  const players = await Promise.all(
    Array.from({ length: 6 }, async (_, seat) => {
      const page = await browser.newPage();
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(20000);
      await page.addInitScript(observe);
      const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
      const release = roster?.[seat] ?? { site, sha };
      await page.goto(new URL(`?online&rev=${release.sha}`, release.site).href);
      assert((await (await bundle).text()).includes(release.sha));
      return page;
    }),
  );
  const [host, ...guests] = players;
  await host.getByLabel("Atlas route").selectOption({ label: "The Night Exchange" });
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  async function join(p) {
    await p.getByLabel("Room code").fill(code);
    await p.getByRole("button", { name: "Join", exact: true }).click();
  }
  // H26 must reverse every actual seat, independent of PeerJS arrival order.
  if (roster) {
    for (const [index, p] of guests.entries()) {
      await join(p);
      if (index < 4) await expect(output).toContainText(`${index + 2}/6`, { timeout: 20000 });
    }
  } else await Promise.all(guests.map(join));
  const ids = await Promise.all(
    players.map(async (p) => {
      await p.locator("time").filter({ hasText: /^↑/ }).waitFor();
      await p.waitForFunction(() => window.connected() === 5);
      return (await p.innerText("h1")).split(" · ").at(-1);
    }),
  );
  const seats = ["P1", "P2", "P3", "P4", "P5", "P6"];
  assert.deepEqual([...ids].sort(), seats);
  if (roster) {
    assert.deepEqual(ids, seats);
    await Promise.all(
      players.map(async (p, i) => {
        roster[i].style = await p.locator("html").getAttribute("data-presentation");
        assert.equal(roster[i].style, roster[i].product);
        await p.click("#inspectTerrain");
        assert.equal(await p.innerText("#terrainMapSeed"), "1008");
        roster[i].terrain = await p.innerText("#terrainId");
        await p
          .locator("#terrainInspector")
          .getByRole("button", { name: "Close", exact: true })
          .click();
      }),
    );
  }
  return { pages: seats.map((id) => players[ids.indexOf(id)]), code, roster };
}

// Use the same accepted equipment and public directions as online-match.
// P1 and P2 race for the flag. Keep other seats unfinished to test misses.
async function race(p, index) {
  const words = [
    ["wheel", "paddle", "gloves"],
    ["sail", "swimsuit", "steps"],
    ["bike"],
    ["skis"],
    ["shoe"],
    ["car"],
  ];
  const field = p.getByLabel("Your crossing");
  for (const word of words[index]) {
    await field.fill(`equip ${word}`);
    await field.press("Enter");
    await expect(field).toHaveValue("");
  }
  if (index > 1) return;
  let side = "",
    rising = false;
  const hud = p.locator("#raceGoal");
  let bell = (await hud.innerText()).includes("Use a switch");
  const end = Date.now() + 95000;
  try {
    while (Date.now() < end) {
      const label = await hud.innerText();
      if (label.includes("You finished") || !(await hud.isVisible())) return;
      const ring = label.includes("Use a switch") && label.includes("Activate");
      const next = ring ? "" : label.includes("←") ? "a" : "d";
      if (next !== side) {
        if (side) await p.keyboard.up(side);
        if (next) await p.keyboard.down(next);
        side = next;
      }
      const jump = bell && !label.includes("Use a switch");
      if (jump) bell = false;
      const rise = jump || /↑ (Swim|Climb|Jump|Push|Fly|Grip)/.test(label);
      if (rise !== rising) {
        if (rise) await p.keyboard.down("w");
        else await p.keyboard.up("w");
        rising = rise;
      }
      if (ring && !label.includes("Wait")) await p.keyboard.press("e", { delay: 95 });
      await p.waitForTimeout(65);
    }
    assert.fail(await hud.innerText());
  } finally {
    if (side) await p.keyboard.up(side);
    if (rising) await p.keyboard.up("w");
  }
}

const trace = (p) => p.evaluate(() => window.resultTrace);
const rows = (p) => p.locator("section article").allInnerTexts();
function broadcast(frames, count) {
  assert.equal(frames.length, count);
  assert.equal(new Set(frames.map((f) => f.link)).size, count);
  const clean = frames.map(({ link, ...frame }) => frame);
  for (const frame of clean) assert.deepEqual(frame, clean[0]);
  return clean[0];
}
function validate(cards, ticks) {
  assert.equal(ticks.length, 6);
  assert(ticks[0] > 0 && ticks[1] > 0);
  assert.deepEqual(ticks.slice(2), [null, null, null, null]);
  assert.equal(cards.length, 6);
  ticks.forEach((tick, i) => {
    const card = cards[i].replace(/\s+/g, " ");
    const prefix = `P${i + 1} `;
    if (tick === null) assert(card.startsWith(`${prefix}Missed `), card);
    else {
      const place = 1 + ticks.filter((other) => other !== null && other < tick).length;
      assert.equal(card, `${prefix}#${place} ${(tick / 120).toFixed(3)}s`);
    }
  });
}
async function trial(sha, pending, products) {
  const {
    pages: [host, ...guests],
    code,
    roster,
  } = await joinRoom(sha, products);
  const [successor, ...followers] = guests;
  const all = [host, ...guests];
  const phase = pending ? "Provisional" : "Settled";
  await Promise.all(
    guests.map(async (p) => {
      await p.locator("time").filter({ hasText: /^↑/ }).waitFor();
      assert.equal(
        await p.evaluate(() =>
          JSON.parse(sessionStorage.getItem("gtfm.recent-map-seeds") ?? "[]").at(-1),
        ),
        1008,
      );
    }),
  );
  console.log("G06d4", sha, phase, "six seats in Race");
  if (pending)
    await guests.at(-1).evaluate(() => {
      window.holdOriginal = true;
    });
  await Promise.all(all.map(race));
  await Promise.all(
    all.map((p) =>
      p.locator("p[role=status]").filter({ hasText: phase }).waitFor({ timeout: 115000 }),
    ),
  );
  assert.equal(await host.locator("#go").isDisabled(), pending);
  const before = await trace(host);
  const finish = broadcast(
    before.diffs.filter((f) => f.event[0] === "finish"),
    5,
  );
  assert.equal(finish.epoch, 0);
  assert.equal(finish.cursor.round, 0);
  assert.equal(finish.cursor.tick, 2 * Math.min(...finish.event[2].filter((t) => t !== null)));
  const ticks = finish.event[2];
  const cards = await rows(host);
  validate(cards, ticks);
  const prior = pending
    ? finish
    : broadcast(
        before.diffs.filter((f) => f.event[0] === "settled"),
        5,
      );
  assert.equal(before.diffs.length, pending ? 5 : 10);
  if (!pending) {
    assert.deepEqual(prior.event, ["settled", 0]);
    assert.equal(prior.cursor.sequence, finish.cursor.sequence + 1);
  }
  const start = performance.now();
  await host.close();
  await Promise.all(
    guests.map(async (p, i) => {
      await p.locator("#authorityNotice").filter({ hasText: "P2" }).waitFor({ timeout: 13000 });
      assert(performance.now() - start <= 13000);
      await expect(p.locator("p[role=status]")).toContainText("Settled");
      await expect(p.locator("#raceRecap")).toHaveCount(0);
      assert.deepEqual(await rows(p), cards);
      if (i === 0) await expect(p.locator("#go")).toBeEnabled();
      else await expect(p.locator("#go")).toBeHidden();
    }),
  );
  const [elected, ...rest] = await Promise.all(guests.map(trace));
  const { epoch } = broadcast(elected.ready, 4);
  assert(epoch > 0);
  for (const [i, t] of [elected, ...rest].entries()) {
    assert.deepEqual(broadcast(t.ready, 4), { epoch, cursor: prior.cursor });
    assert.deepEqual(t.acks[0], { epoch: 0, cursor: finish.cursor });
    assert.equal(t.held, Number(pending && i === 4));
    assert.equal(t.acks.length, pending && i !== 0 ? 2 : 1);
    if (i > 0) assert.deepEqual(t.diffs, []);
  }
  if (pending) {
    const renewed = rest[0].acks[1];
    assert.equal(renewed.epoch, epoch);
    for (const t of rest) assert.deepEqual(t.acks[1], renewed);
    assert.notEqual(renewed.cursor.digest, finish.cursor.digest);
    assert.deepEqual(renewed.cursor, {
      ...finish.cursor,
      digest: renewed.cursor.digest,
      sequence: finish.cursor.sequence + 1,
    });
    const receipt = broadcast(elected.diffs, 4);
    assert.equal(receipt.epoch, epoch);
    assert.deepEqual(receipt.event, ["settled", 0]);
    assert.equal(receipt.cursor.sequence, renewed.cursor.sequence + 1);
  } else assert.deepEqual(elected.diffs, []);
  console.log("G06d4", sha, phase, "host loss, one agreed result", ticks);
  const announced = Number((await successor.innerText("#nextMapSeed")).split(" ").at(-1));
  assert.notEqual(announced, 1008, "Successor must exclude the played opening");
  await successor.locator("#go").dblclick();
  await Promise.all(
    guests.map(async (p) => {
      await p.locator("time").filter({ hasText: /^↑/ }).waitFor();
      await expect(p.locator("header strong")).toHaveText("Round 2/6 · CPU ×1");
      await expect(p.locator("#inspectTerrain")).toHaveText(`Seed ${announced}`);
    }),
  );
  const after = (await trace(successor)).diffs;
  assert.equal(after.length, elected.diffs.length + 4);
  const next = broadcast(after.slice(elected.diffs.length), 4);
  assert.deepEqual(next.event, ["next", 0, announced]);
  assert.equal(next.epoch, epoch);
  assert.equal(next.cursor.round, 1);
  assert.equal(next.cursor.sequence, finish.cursor.sequence + 3);
  const second = performance.now();
  await successor.close();
  const line =
    "Round 1 · " +
    ticks
      .map((n, i) => `P${i + 1} ${n === null ? "missed" : `${(n / 120).toFixed(3)}s`}`)
      .join(" · ");
  await Promise.all(
    followers.map(async (p) => {
      const recap = p.locator("#raceRecap");
      await recap.waitFor({ timeout: 13000 });
      assert(performance.now() - second <= 13000);
      await expect(recap.locator("p")).toHaveText([line]);
      assert.deepEqual((await trace(p)).diffs, []);
      await p.close();
    }),
  );
  assert.deepEqual(errors, []);
  console.log(
    "G06d4",
    sha,
    phase,
    "one advance, second loss stopped four clients with the same settled round",
  );
  if (roster) return { code, build: buildPair(...products), seed: 1008, players: roster, ticks };
}

async function release(url, expected, parent) {
  const response = await fetch(new URL(`build.json?run=${Date.now()}`, url), {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200);
  const { product, sha, upstream } = await response.json();
  if (expected || !["127.0.0.1", "localhost"].includes(url.hostname))
    assert.equal(sha, expected, `Pin revision for ${url}`);
  if (parent) assert.equal(upstream, parent);
  return { site: url.href, product, sha, upstream };
}

try {
  if (process.env.ALT_SITE) {
    const alt = new URL(process.env.ALT_SITE);
    const a = await release(site, process.env.RELEASE_SHA, process.env.RELEASE_UPSTREAM);
    const b = await release(alt, process.env.ALT_RELEASE_SHA, process.env.ALT_RELEASE_UPSTREAM);
    const source = buildPair(a, b);
    const pair = [await trial(a.sha, true, [a, b]), await trial(b.sha, false, [b, a])];
    compareRooms(...pair);
    for (const product of [a, b])
      assert.deepEqual(
        await release(new URL(product.site), product.sha, product.upstream),
        product,
      );
    const file = process.env.RACE_REPORT ?? "test-results/style-parity/race.json";
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(pair, null, 2));
    console.log("H26 Race reverse hosts", source, file);
  } else {
    const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
    if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
    await trial(sha, true);
    await trial(sha, false);
  }
} finally {
  await browser.close();
  await server?.close();
}

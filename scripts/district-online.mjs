import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, expect } from "@playwright/test";

const dir = process.env.EVIDENCE ?? "test-results/district";
mkdirSync(dir, { recursive: true });
const site = process.env.SITE ?? "http://127.0.0.1:4202/GTFM_Party/";
const other = process.env.ALT_SITE;
const build = await (await fetch(new URL("build.json?district=" + Date.now(), site))).json();
if (process.env.RELEASE_SHA) assert.equal(build.sha, process.env.RELEASE_SHA);
const companion =
  other && (await (await fetch(new URL("build.json?district=" + Date.now(), other))).json());
if (companion) {
  assert.equal(companion.upstream, build.sha);
  assert.equal(companion.sha, process.env.ALT_RELEASE_SHA);
}
const browser = await chromium.launch();
const errors = [],
  journey = [];
const sizes = [
  [1200, 720],
  [320, 568],
  [568, 320],
  [390, 844],
  [800, 600],
  [1024, 720],
];
const paths = [
  [["EMl"], [], [], ["ESa"], [], ["EBl"]],
  [[], ["EFl", "EFa", "EFc"], [], ["ESl", "ESd"], ["EYd"], ["EBb"]],
  [[], [], ["ETd", "ETl", "EMl"], ["EYa"], ["ECd"], []],
  [[], [], [], ["EYs", "EFs", "EFc"], ["ECs"], []],
  [[], [], [], [], ["ECa", "EMa", "EMl"], ["EBl"]],
  [[], [], [], [], [], ["EBd", "EFa", "EFc"]],
];
const exitOnResult = process.env.DISTRICT_EXIT === "host";
const seats = [];
const all = (fn) => Promise.all(seats.map(fn));
const snap = async (step) => all((p, i) => p.screenshot({ path: `${dir}/${step}-${i}.png` }));
try {
  const pages = await Promise.all(
    sizes.map(async ([width, height]) => {
      const p = await browser.newPage({ viewport: { width, height }, hasTouch: true });
      p.setDefaultTimeout(16000);
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e.message);
      });
      return p;
    }),
  );
  const [host, ...guests] = pages;
  // Observe a single public broadcast stream. Never retain invitation
  // codes, rejoin credentials, private drafts or peer identifiers.
  await host.addInitScript(() => {
    window.districtTape = [];
    const send = RTCDataChannel.prototype.send;
    let first;
    RTCDataChannel.prototype.send = function (bytes) {
      const pkt = JSON.parse(typeof bytes === "string" ? bytes : new TextDecoder().decode(bytes));
      if (pkt[0] === "offer" && !first) {
        first = this;
        window.districtTape.push(["origin", pkt[5], pkt[6]]);
      }
      if (this === first && pkt[0] === "data" && ["open", "reveal", "cross"].includes(pkt[1][0]))
        window.districtTape.push(pkt[1]);
      return send.call(this, bytes);
    };
  });
  await host.goto(new URL("?estuary", site).href);
  await host.locator("#pace").selectOption("Express");
  await host.locator("#host").click();
  const code = await host.locator("#invite").innerText();
  await Promise.all(
    guests.map(async (p, i) => {
      await p.goto(new URL("?estuary=" + code, (i % 2 ? site : other) || site).href);
      await p.locator("#ready").click();
    }),
  );
  await expect(host.locator("#occupancy")).toHaveText("6 ready", { timeout: 24000 });
  for (const [idx, p] of pages.entries()) {
    const root = p.locator("#estuary");
    assert.equal(
      await root.getAttribute("data-build"),
      idx % 2 && companion ? companion.sha : build.sha,
    );
    seats[Number(await root.getAttribute("data-seat"))] = p;
  }
  assert.equal(seats.filter(Boolean).length, 6);
  console.log("Six seats", build.sha, companion?.sha);
  await host.locator("#ready").click();
  for (const [t, orders] of paths.entries()) {
    const fen = t % 2 === 1,
      maker = seats[t];
    console.log("Orders", t + 1);
    await all(async (p, i) => {
      await expect(p.locator("#estuary")).toHaveAttribute("data-turn", String(t + 1), {
        timeout: 9500,
      });
      await expect(p.locator("#lock")).toBeEnabled();
      if (!orders[i].length) await p.locator("#hold").click();
      for (const to of orders[i]) await p.locator(`[data-to=${to}]`).click();
      await p.waitForTimeout(120);
      await p.locator("#lock").click();
    });
    await all((p) => expect(p.locator("#joinRide")).toBeEnabled({ timeout: 22000 }));
    const kits = await all((p) => p.locator("#kit").innerText());
    assert.equal(new Set(kits).size, 1);
    if (!t) assert.match(kits[0], /Leaf wins.*P6 broke the tie/);
    const offers = await all((p) => p.locator("#rideOffer strong").innerText());
    assert.equal(new Set(offers).size, 1);
    assert(offers[0].includes(fen ? "Moth Hollow" : "Pin Ferry"));
    if (t < 2) await snap("arrival" + t);
    await all((p, i) => (i === 5 ? null : p.locator("#joinRide").click()));
    await expect(host.locator("#votes")).toHaveText("5 of 6 ready");
    await seats[5].locator("#joinRide").click();
    await all(async (p, i) => {
      await expect(p.locator("#estuary")).toHaveAttribute("data-phase", "make", { timeout: 18000 });
      assert.equal(await p.locator("#rideGo").count(), Number(i === t));
    });
    await maker.waitForTimeout(480);
    if (t < 2) await snap("make" + t);
    const position = maker.locator("[data-position]").first();
    if (await position.count()) {
      const before = await maker.locator("#rackPosition").innerText();
      await position.click();
      await all((p) => expect(p.locator("#rackPosition")).not.toHaveText(before));
      await maker.locator("#backEdit").click();
      await all((p) => expect(p.locator("#rackPosition")).toHaveText(before));
      await position.click();
      await all((p) => expect(p.locator("#rackPosition")).not.toHaveText(before));
    }
    const supply = await maker.locator("#rackPosition").innerText();
    console.log(offers[0], supply);
    if (fen && t > 1) {
      assert.match(supply, /Nectar spent by P2/);
      assert.equal(await position.count(), 0);
    }
    await maker.locator("#rideGo").click();
    await all((p) => expect(p.locator("#estuary")).toHaveAttribute("data-phase", "count"));
    // A tap that finishes during the countdown must not leak into Run.
    if (!t) {
      await seats[1].keyboard.press("Space");
      await seats[3].getByRole("button", { name: "pull", exact: true }).tap();
      await expect(host.locator("#estuary")).toHaveAttribute("data-phase", "count");
    }
    const first = fen ? "Left" : "Right",
      other = fen ? "Right" : "Left";
    const a = fen ? "←" : "→",
      b = fen ? "→" : "←";
    const drive = all(async (p, i) => {
      const info = p.locator("#rideInfo");
      const down = (key) => p.keyboard.down("Arrow" + key);
      const up = (key) => p.keyboard.up("Arrow" + key);
      await down(first);
      await expect(p.locator("#estuary")).toHaveAttribute("data-phase", "run");
      if (i === t && fen && t === 1) {
        await p.waitForFunction(
          () => document.getElementById("rideInfo").textContent.includes("Pull · Nectar"),
          null,
          { timeout: 12500 },
        );
        await p.keyboard.press("KeyE", { delay: 170 });
        await expect(info).toContainText("Nectar · P2", { timeout: 2500 });
      }
      await expect(info).toContainText("Post Road " + b, { timeout: 24000 });
      await up(first);
      await down(other);
      await expect(info).toContainText("Post Road " + a, { timeout: 12000 });
      await up(other);
      await down(first);
      await expect(p.locator("#rideScores")).toBeVisible({ timeout: 27000 });
      await up(first);
      return p.locator("#rideScores tbody").innerText();
    });
    if (t < 2) {
      await host.waitForTimeout(4900);
      await snap("run" + t);
    }
    const cards = await drive;
    assert.equal(new Set(cards).size, 1);
    assert(!cards[0].includes("Miss"));
    if (t < 2) await snap("result" + t);
    journey.push({ offers: offers[0], supply, kit: kits[0], result: cards[0] });
    writeFileSync(dir + "/results.json", JSON.stringify({ build, companion, journey }, null, 2));
    writeFileSync(
      dir + "/tape.json",
      JSON.stringify(await host.evaluate(() => window.districtTape)),
    );
    console.log(cards[0]);
    if (exitOnResult) {
      const totals = cards[0]
        .split("\n")
        .map((line, i) => "P" + (i + 1) + " " + line.split("\t")[3])
        .join(" / ");
      await host.close();
      await Promise.all(
        guests.map((p) =>
          expect(p.locator('[role="alert"]')).toContainText("Last agreed scores · " + totals, {
            timeout: 13500,
          }),
        ),
      );
      assert.deepEqual(errors, []);
      console.log("Five guests preserved", totals);
      break;
    }
  }
  if (!exitOnResult) {
    await all(async (p) => {
      await expect(p.locator("#estuary")).toHaveAttribute("data-turn", "7", { timeout: 9500 });
      await expect(p.locator("#lock")).toBeEnabled();
      await p.waitForTimeout(100);
      await p.locator("#lock").click();
    });
    await all((p) => expect(p.locator("#arrivals tbody tr")).toHaveCount(6, { timeout: 22000 }));
    assert.deepEqual(errors, []);
    const tape = await host.evaluate(() => window.districtTape);
    writeFileSync(dir + "/tape.json", JSON.stringify(tape));
    const { replayDistrict } = await import("./studio/replayDistrict.mjs");
    await replayDistrict(tape, journey);
    console.log("Six crossings and order seven matched", build.sha);
  }
} catch (e) {
  await all(async (p, i) => {
    if (p.isClosed()) return;
    console.error(i, (await p.locator("body").innerText()).slice(0, 220));
    await p.screenshot({ path: `${dir}/fail-${i}.png` });
  });
  throw e;
} finally {
  await browser.close();
}

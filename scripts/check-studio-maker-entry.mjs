import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { build, preview } from "vite";
import { raceScores } from "../src/core/raceScores.ts";

// Isolate the unreleased Quick entry. Compile the actual modules and licensed
// in-game crew and sky without adding routes to either public product.
const root = "test-results/maker-entry";
const shots = process.env.MAKER_SHOTS ?? root;
await mkdir(root, { recursive: true });
await mkdir(shots, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html><html lang="en"><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{margin:0;min-height:100dvh;background:#91ced6 center / cover fixed;display:grid;align-items:center}
#briefing{min-width:0;padding:clamp(8px,3vw,32px)}
</style>
<div id="briefing"></div>
<script type="module">
 import "../../src/chibinauts/art/fonts.css";
 import "../../src/games/edition/party.css";
 import "../../src/ui/makerEntry.css";
 import {makerEntry} from "../../src/ui/makerEntry.ts";
 import {drawSky} from "../../src/chibinauts/art/world.ts";
 import {portrait} from "../../src/chibinauts/art/crew.ts";
 const sky=document.createElement("canvas");
 sky.width=1440;sky.height=810;
 drawSky(sky.getContext("2d"),1440,810,0,0);
 document.body.style.backgroundImage="url("+sky.toDataURL("image/webp")+")";
 window.actions=[];
 window.briefing=makerEntry(document.getElementById("briefing"),{portrait,onAction:action=>window.actions.push(action)});
</script></html>`,
);
const settings = { root, configFile: false, logLevel: "error" };
await build(settings);
const server = await preview({
  ...settings,
  preview: { host: "127.0.0.1", port: 4196, strictPort: true },
});
const browser = await chromium.launch();
const errors = [];
try {
  const cases = JSON.parse(await readFile("docs/studio/fixtures/v1.json", "utf8")).cases;
  const sample = (id) => cases.find((row) => row.id === id).example;
  const room = { session: sample("six-seats"), receipts: [] };
  for (const [width, height, size] of [
    [1280, 800, 1],
    [320, 568, 1],
    [320, 568, 1.5],
    [568, 320, 1],
  ]) {
    const mobile = width < 1000;
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
    });
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(server.resolvedUrls.local[0]);
    await p.evaluate(async (scale) => {
      document.documentElement.style.setProperty("--menu-scale", String(scale));
      await document.fonts.ready;
    }, size);
    const button = (name) => p.getByRole("button", { name, exact: true });
    const use = async (name) => (mobile ? button(name).tap() : button(name).press("Enter"));
    const code = p.getByLabel("Room code");
    const snapshot = async (name) => {
      await p.evaluate(() => window.scrollTo(0, 0));
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        "Horizontal clipping",
      );
      const targets = await p
        .locator("button,input")
        .evaluateAll((list) => list.every((el) => el.offsetWidth >= 44 && el.offsetHeight >= 44));
      assert(targets, "Undersized touch control");
      await p.screenshot({ path: `${shots}/quick-${width}-${size}-${name}.png`, fullPage: true });
    };
    const actions = () => p.evaluate(() => window.actions);
    const menu = () => p.evaluate(() => window.briefing.menu());
    const show = (state, viewer) =>
      p.evaluate(([state, viewer]) => window.briefing.preview(state, viewer), [state, viewer]);
    const cards = p.getByRole("listitem");
    const score = p.locator(".makerScore");
    await expect(
      p.getByRole("heading", { name: "Build a challenge, then all six race it" }),
    ).toBeVisible();
    await expect(cards).toHaveCount(6);
    await expect(score).toContainText("4 + 1 = 5");
    await expect(score).toContainText("−5 total");
    await snapshot("entry");
    await p.keyboard.press("Tab");
    await expect(button("Host")).toBeFocused();
    await p.keyboard.press("Tab");
    await expect(button("Solo with five CPUs")).toBeFocused();
    await p.keyboard.press("Tab");
    await expect(code).toBeFocused();
    await code.fill("0123");
    await use("Join");
    await expect(code).toHaveAttribute("aria-invalid", "true");
    assert.deepEqual(await actions(), []);
    await code.fill("abcdef");
    await code.press("Enter");
    assert.deepEqual(await actions(), [{ action: "join", code: "ABCDEF" }]);
    assert.equal(await show({ ...room, session: { ...room.session, mode: "race" } }, 2), false);
    await expect(button("Ready")).toHaveCount(0);
    await expect(p.getByRole("status")).toContainText("invitation");
    await use("Watch");
    assert.deepEqual((await actions()).at(-1), { action: "watch", code: "ABCDEF" });
    assert(await show(room, null));
    await expect(button("Ready")).toHaveCount(0);
    await expect(p.locator(".makerTurn")).toContainText("Watching");
    await use("Back");
    assert.deepEqual((await actions()).at(-1), { action: "back" });
    await menu();
    await expect(code).toHaveValue("abcdef");
    await use("Solo with five CPUs");
    assert.deepEqual((await actions()).at(-1), { action: "solo" });
    await menu();
    await use("Host");
    assert.deepEqual((await actions()).at(-1), { action: "host" });
    const state = structuredClone(room);
    const viewer = mobile ? 5 : 0;
    for (let turn = 0; turn < 6; turn++) {
      state.session.round = turn + 1;
      assert(await show(state, viewer));
      assert.equal(await show(state, (viewer + 1) % 6), false);
      await expect(p.locator('[aria-current="step"]')).toContainText(`P${turn + 1}`);
      await expect(button("Ready")).toBeEnabled();
      if (turn === 0) await expect(cards.first()).toContainText("0 pts");
      if (turn === 1) {
        await snapshot("standings");
        assert.equal(await show(room, viewer), false);
        await expect(cards.first()).toContainText("#1 · 5 pts");
      }
      await use("Ready");
      await expect(button("Ready")).toBeDisabled();
      assert(await show(state, viewer));
      await expect(button("Ready")).toBeDisabled();
      const ticks = [null, null, null, null, null, null];
      state.receipts.push(
        turn === 0
          ? sample("quick-tie")
          : { kind: "receipt", mode: "quick", maker: turn, ticks, points: raceScores(turn, ticks) },
      );
    }
    assert(await show(state, viewer));
    await expect(button("Ready")).toHaveCount(0);
    await expect(p.getByRole("heading", { name: "P1 wins" })).toBeVisible();
    await expect(cards.last()).toContainText("Last -5");
    await button("Back").press("Escape");
    const sent = await actions();
    assert.deepEqual(sent.at(-1), { action: "back" });
    assert.equal(sent.filter((a) => a.action === "ready").length, 6);
    await menu();
    const ticks = [null, null, null, null, null, null];
    const receipts = room.session.seats.map((maker) => ({
      kind: "receipt",
      mode: "quick",
      maker,
      ticks,
      points: raceScores(maker, ticks),
    }));
    assert(await show({ session: { ...room.session, round: 6 }, receipts }, null));
    await expect(p.getByRole("heading", { name: /share first/ })).toBeVisible();
    await expect(button("Ready")).toHaveCount(0);
    await p.evaluate(() => window.briefing.dispose());
    assert.equal(await show(room, 0), false);
    await expect(cards).toHaveCount(0);
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "H10 isolated production fixture: entry, Race refusal, Watch, six turns, replay, Back and enlarged layout",
  );
} finally {
  await browser.close();
  await server.close();
}

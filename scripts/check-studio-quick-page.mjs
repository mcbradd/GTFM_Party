import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { build, preview } from "vite";
import { ferryRoute, pinFerry } from "../src/games/edition/maker/opening.ts";
import { quickRotation } from "../src/games/edition/maker/rotation.ts";

// Public state comes from a real six-racer rotation. One browser receives
// selected frames and private replies, with no new public route or wire.
const root = "test-results/quick-page";
await mkdir(root, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0}</style><main></main>
<script type="module">
import "../../src/chibinauts/art/fonts.css";
import {quickPage} from "../../src/ui/actions/quickPage.ts";
window.mount=({stage,local})=>{
  window.ui?.dispose();
  window.events=[];
  window.ui=quickPage(document.querySelector("main"),{stage,local,
    style:local===0?"GTFM_Party":"Chibinauts",
    submit:a=>events.push(a),rematch:()=>events.push("rematch"),leave:()=>events.push("leave")});
};
</script>`,
);
const config = { root, configFile: false, logLevel: "error" };
await build(config);
const stage = await pinFerry();
const game = quickRotation(stage);
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: 4196, strictPort: true },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  const mount = (local) => page.evaluate((arg) => window.mount(arg), { stage, local });
  await mount(0);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const word = page.getByRole("textbox", { name: "Your word" });
  const shot = (name) => page.screenshot({ path: `${root}/${name}.png` });
  const compact = async (name) => {
    for (const [width, height] of [
      [320, 568],
      [568, 320],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.body.style.setProperty("--menu-scale", "1.5"));
      await shot(`${name}-large-${width}`);
      assert.ok(
        await page.locator(".quickBody").evaluate((el) => el.scrollWidth <= el.clientWidth),
        `Clipped ${name} at ${width}`,
      );
      for (const b of await page.locator("button:visible,input:visible,select:visible").all()) {
        assert.ok(await b.evaluate((el) => el.offsetWidth >= 44 && el.offsetHeight >= 44));
      }
    }
    await page.evaluate(() => document.body.style.removeProperty("--menu-scale"));
    await page.setViewportSize({ width: 320, height: 568 });
  };
  const send = (reply, settled = false, state = game.read()) =>
    page.evaluate(({ state, reply, settled }) => window.ui.update(state, reply, settled), {
      state,
      reply,
      settled,
    });
  const take = () => page.evaluate(() => window.events.splice(0));
  const neutral = { axis: 0, jump: false };
  const sample = () => page.evaluate(() => window.ui.sample());
  const step = (commands = []) => game.step(game.cursor(), commands);
  const command = (seat, action) => ({ seat, seq: game.cursor().tick + 1, input: neutral, action });
  const stamp = { phrase: "spring", x: 49 * 1024, y: 25.5 * 1024, turn: 0 };
  const apply = async (expected) => {
    const [action, ...rest] = await take();
    assert.ok(action);
    assert.deepEqual(rest, []);
    const [reply] = await step([command(0, action)]);
    assert.equal(reply.reason, expected);
    await send(reply.reason);
  };
  const start = game.read();
  let race;
  for (let maker = 0; maker < 6; maker++) {
    assert.equal(game.cursor().contest, maker);
    await send();
    if (!maker) {
      await word.fill("unknown");
      await word.press("Enter");
      await expect(button("Print")).toBeDisabled();
      await send();
      await expect(button("Print")).toBeDisabled();
      await apply("Try spring");
      await expect(word).toHaveValue("unknown");
      await word.fill("spring");
      await word.press("Enter");
      await apply("accepted");
      await shot("proof");
      await button("Undo").click();
      await apply("undone");
      await button("Go").click();
      await apply("go");
    } else {
      await expect(word).toHaveValue("private");
      await word.press("Enter");
      assert.deepEqual(await take(), []);
      if (maker !== 1) {
        const phrase = ["fan", "glider", "drill", "boots"][maker - 2];
        const [reply] = await step([command(maker, { ...stamp, phrase })]);
        assert.equal(reply.reason, "accepted");
      }
      await step([command(maker, "go")]);
    }
    assert.equal(game.cursor().phase, "count");
    await send();
    assert.deepEqual(await sample(), neutral);
    if (!maker) await expect(word).toHaveValue("spring");
    for (let i = 0; i < 90; i++) await step();
    await send();
    if (!maker) {
      const position = await page
        .locator(".quickRun canvas")
        .evaluate((c) => [Number(c.dataset.x), Number(c.dataset.y)]);
      const racer = game.read().run.riders[0];
      assert.deepEqual(position, [racer.x, racer.y]);
      await word.fill("private");
      await page.keyboard.down("ArrowRight");
      assert.equal((await sample()).axis, 1);
      await page.keyboard.up("ArrowRight");
      await word.press("Enter");
      await expect(button("Print")).toBeDisabled();
      const [request] = await take();
      const [rejected] = await step([command(0, request)]);
      assert.equal(rejected.reason, "Try spring");
      await send(rejected.reason);
      await expect(button("Print")).toBeEnabled();
      while (game.read().run.riders[1].x < 45.1) {
        await step(
          game
            .read()
            .run.riders.map((r, seat) => ({
              ...command(seat, undefined),
              input: ferryRoute(r, false),
            })),
        );
      }
      const replies = await step([command(1, stamp)]);
      assert.equal(replies.find((r) => r.seat === 1)?.reason, "accepted");
      await send();
      await expect(button("Print")).toBeDisabled();
      await expect(word).toHaveValue("private");
      race = game.read();
      await shot("run");
    }
    let observed = false;
    while (game.cursor().phase === "run") {
      const { riders, finished } = game.read().run;
      if (!maker && finished[0] && !observed) {
        observed = true;
        await send();
        await expect(word).toHaveCount(0);
        await page.getByRole("combobox", { name: "Follow", exact: true }).selectOption("5");
        await page.getByRole("combobox", { name: "Inspect", exact: true }).selectOption("19");
        await button("Pin").click();
        await expect(page.locator(".ferryObserver [role=status]")).toContainText("Used by P1");
        await shot("observe");
        await page.keyboard.press("ArrowUp");
        assert.deepEqual(await sample(), neutral);
        assert.deepEqual(await take(), []);
      }
      await step(
        riders.map((r, seat) => ({
          seat,
          seq: game.cursor().tick + 1,
          input: maker === 1 && seat === 1 ? neutral : ferryRoute(r, seat === maker),
        })),
      );
    }
    if (!maker) assert.ok(observed);
    await send();
    await expect(page.getByText(/provisional/i).first()).toBeVisible();
    await send(undefined, true);
    await expect(page.getByText(/agreed/i).first()).toBeVisible();
    const settled = game.read().ledger;
    for (const [seat, row] of settled.rows[maker].entries()) {
      const card = page.locator(`[data-seat="${seat}"]`);
      await expect(card).toContainText(`P${seat + 1}`);
      const tick = settled.receipts[maker].ticks[seat];
      assert.equal(await card.getAttribute("data-finish-tick"), String(tick ?? "miss"));
      await expect(card).toContainText(
        tick === null ? "Missed" : `${((tick + 1) / 60).toFixed(2)}s`,
      );
      await expect(card).toContainText(String(row.after).replace("-", "−"));
    }
    if (maker === 1) await expect(page.getByText(/−5/).first()).toBeVisible();
    if (!maker) await shot("results");
    for (let i = 0; i < 300; i++) await step();
  }
  assert.equal(game.cursor().phase, "complete");
  const final = game.read();
  await send();
  await expect(button("Rematch")).toBeDisabled();
  await send(undefined, true);
  await expect(page.getByText(/share first/i).first()).toBeVisible();
  await expect(button("Rematch")).toBeEnabled();
  await shot("standings");
  await button("Recap").click();
  for (const sheet of final.ledger.receipts) {
    await page
      .getByRole("combobox", { name: "Turn", exact: true })
      .selectOption(String(sheet.maker));
    const ticks = await page
      .locator("[data-finish-tick]")
      .evaluateAll((cards) =>
        cards.map((card) =>
          card.dataset.finishTick === "miss" ? null : Number(card.dataset.finishTick),
        ),
      );
    assert.deepEqual(ticks, sheet.ticks);
  }
  await page.getByRole("combobox", { name: "Turn", exact: true }).selectOption("0");
  await expect(page.getByText(/Pinned.*spring/i).first()).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await shot("recap-phone");
  await compact("recap");
  await button("Rematch").click();
  await expect(button("Rematch")).toBeDisabled();
  assert.deepEqual(await take(), ["rematch"]);
  assert.ok(game.rematch());
  await send();
  await expect(word).toHaveValue("");
  await button("Leave").click();
  assert.deepEqual(await take(), ["leave"]);
  await mount(0);
  await send(undefined, false, start);
  const oldButton = await button("Go").elementHandle();
  await send(undefined, false, race);
  await oldButton.evaluate((el) => el.click());
  assert.deepEqual(await take(), [], "Retired editor sent a Make command during Run");
  await send(undefined, false, start);
  await expect(button("Go")).toHaveCount(0);
  for (const local of [null, 5]) {
    await mount(local);
    await send(undefined, false, start);
    await expect(button("Print")).toHaveCount(0);
    await expect(word).toHaveCount(local === null ? 0 : 1);
    await send(undefined, false, race);
    await shot(local === null ? "watch" : "guest");
    await compact(local === null ? "watch" : "guest");
    await page.keyboard.press("ArrowRight");
    assert.equal((await sample()).axis, local === null ? 0 : 1);
    await send(undefined, true, final);
    await expect(button("Rematch")).toHaveCount(0);
    assert.deepEqual(await take(), []);
  }
  await page.evaluate(() => window.ui.dispose());
  assert.equal(await page.locator("main>*").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "G27e six turns, draft, refund, Watch, pin, agreement, recap, rematch",
    final.ledger.totals,
  );
} finally {
  game.dispose();
  await browser.close();
  await server.close();
}

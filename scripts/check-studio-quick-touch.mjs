import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { build, preview } from "vite";

// Real touch pointers and a local six-body shared clock. Only the local
// seat consumes the adapter's samples. No network or hardware claims.
const root = "test-results/quick-touch";
await mkdir(root, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>body{margin:0;--menu-scale:1.5}</style><main></main>
<script type="module">
import "../../src/chibinauts/art/fonts.css";
import {quickPage} from "../../src/ui/actions/quickPage.ts";
import {preferences} from "../../src/ui/settings/store.ts";
import {pinFerry,ferryWorld,ferryStep} from "../../src/games/edition/maker/opening.ts";
import {startTravel} from "../../src/games/edition/matter/travel.ts";
const stage=await pinFerry(),seats=[0,1,2,3,4,5];
const motions=seats.map(seat=>({seat,dx:0,dy:0}));
let ui,state,field,local;
window.mount=async (seat,mirrored)=>{
  ui?.dispose();field?.dispose();
  local=seat;
  window.actions=[];
  preferences.preview({touchLayout:{mirrored,scale:mirrored?1.5:1}});
  preferences.apply();
  field=await ferryWorld([]);
  ui=quickPage(document.querySelector("main"),{stage,local,
    style:mirrored?"Chibinauts":"GTFM_Party",
    submit:r=>actions.push(r),leave:()=>actions.push("leave"),rematch:()=>{}});
  state={uses:{},match:1,contest:0,phase:"count",tick:0,run:{tick:0,remaining:90,
    riders:seats.map(()=>startTravel(stage.from)),edits:[],finished:seats.map(()=>false),seats:seats.map(()=>({spent:0}))}};
  ui.update(state);
};
window.start=()=>{
  state={...state,phase:"run",run:{...state.run,remaining:0}};
  ui.update(state);
};
window.sample=()=>ui.sample();
window.play=(ticks)=>{
  const jumps=seats.map(()=>0);
  const run=state.run;
  for(let i=0;i<ticks;i++){
    const input=ui.sample();
    field.step(motions,({seat},_,surfaces)=>{
      const n=ferryStep(run.riders[seat],seat===local?input:{axis:0,jump:false},surfaces);
      if(n.jumped)jumps[seat]++;
      return run.riders[seat]=n;
    });
    run.tick++;state.tick++;
  }
  ui.update(state);
  return {jumps,x:run.riders.map(r=>r.x),y:run.riders.map(r=>r.y)};
};
window.reply=()=>ui.update(state,"claimed:P4");
document.addEventListener("gotpointercapture",e=>window.capture=e.pointerId);
</script>`,
);
const config = { root, configFile: false, logLevel: "error" };
await build(config);
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: 4196, strictPort: true },
});
const browser = await chromium.launch({ channel: "chromium" });
try {
  const context = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 320, height: 568 },
  });
  const page = await context.newPage();
  const c = await context.newCDPSession(page);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(3000);
  await page.goto(server.resolvedUrls.local[0]);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const point = async (el, id) => {
    const b = await el.boundingBox();
    assert(b && b.width >= 44 && b.height >= 44, JSON.stringify(b));
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  };
  const touch = (type, ...touchPoints) =>
    c.send("Input.dispatchTouchEvent", { type: `touch${type}`, touchPoints });
  const down = (p) => touch("Start", p),
    up = (p) => touch("End", p);
  const sample = () => page.evaluate(() => window.sample());
  const check = async (axis, jump = false) => assert.deepEqual(await sample(), { axis, jump });
  const play = (ticks) => page.evaluate((t) => window.play(t), ticks);
  const word = page.getByRole("textbox", { name: "Your word" });
  const canvas = page.locator(".quickRun canvas");
  const keyboard = page.getByRole("group", { name: "Item keyboard" });
  const stick = page.getByLabel("Movement stick");
  const letter = (k) => keyboard.locator(`[data-letter="${k}"]`);
  const orient = async (landscape) => {
    await page.setViewportSize(
      landscape ? { width: 568, height: 320 } : { width: 320, height: 568 },
    );
    await c.send("Emulation.setSafeAreaInsetsOverride", {
      insets: landscape ? { bottom: 8, left: 12, right: 12 } : { top: 12, bottom: 18 },
    });
  };
  for (const mirrored of [false, true]) {
    const seat = mirrored ? 5 : 0;
    await orient(mirrored);
    await page.evaluate((args) => window.mount(...args), [seat, mirrored]);
    await expect(keyboard).toBeVisible();
    const box = await canvas.boundingBox();
    assert(box.height >= 100 && box.width >= 210, JSON.stringify(box));
    const origin = {
      id: 1,
      x: mirrored ? box.x + box.width - 82 : box.x + 66,
      y: box.y + box.height * 0.61,
    };
    const right = { ...origin, x: origin.x + 38 };
    const jump = await point(button("Jump"), 2);
    const print = await point(button("Print"), 3);
    const leave = await point(button("Leave"), 4);
    const checkLayout = async () =>
      assert.deepEqual(
        await page.evaluate(() => {
          const nodes = [...document.querySelectorAll("button, input,canvas")];
          return nodes.flatMap((el) => {
            const { width, height, x, y, right, bottom } = el.getBoundingClientRect();
            if (!width && !height) return [];
            return x < 0 ||
              y < 0 ||
              right > innerWidth ||
              bottom > innerHeight ||
              width < 44 ||
              height < 44 ||
              document.elementFromPoint(x + width / 2, y + height / 2) !== el
              ? [el.outerHTML.slice(0, 70)]
              : [];
          });
        }),
        [],
      );
    await checkLayout();
    await down(origin);
    await down(jump);
    await page.evaluate(() => window.start());
    await touch("Move", right);
    await check(0);
    await touch("End");
    await check(0);
    await word.tap();
    for (const k of "sprin") await letter(k).tap();
    await expect(word).toHaveValue("sprin");
    await down(origin);
    await expect(stick).toBeVisible();
    const ring = await stick.boundingBox();
    assert(
      Math.abs(origin.x - ring.x - ring.width / 2) < 1 &&
        Math.abs(origin.y - ring.y - ring.height / 2) < 1,
    );
    await touch("Move", right);
    await check(1);
    const g = await point(letter("g"), 5);
    // A print started on the old draft must not submit a different one.
    await down(print);
    await down(g);
    await up(g);
    await up(print);
    assert.deepEqual(await page.evaluate(() => window.actions), []);
    await expect(word).toHaveValue("spring");
    assert(await word.evaluate((el) => el.scrollWidth <= el.clientWidth), "Clipped spring");
    await down(print);
    await up(print);
    await check(1);
    assert.deepEqual(await page.evaluate(() => window.actions), [
      { phrase: "spring", x: 5632, y: Math.round((24 + 630 / 1024 + 0.9) * 1024), turn: 0 },
    ]);
    await page.evaluate(() => window.reply());
    const status = page.locator(".quickDock [role=status]");
    await expect(status).toHaveText("P4 claimed it · Stamp kept");
    await expect(page.locator(".quickBank")).toHaveText("3/3 stamps");
    await expect(word).toHaveValue("spring");
    await checkLayout();
    assert(
      await status.evaluate(
        (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
      ),
    );
    await check(1);
    await down(jump);
    await check(1, true);
    const move = await play(80);
    assert.equal(move.jumps[seat], 1);
    assert(move.x[seat] > 7 && move.y[seat] < 24.62);
    for (const i of [0, 1, 2, 3, 4, 5])
      if (i !== seat) assert(move.x[i] === 2 && move.jumps[i] === 0);
    await page.screenshot({ path: `${root}/${mirrored ? "landscape" : "portrait"}.png` });
    await up(jump);
    await check(1);
    await play(1);
    await down(jump);
    assert.equal((await play(2)).jumps[seat], 1);
    await up(right);
    await check(0, true);
    assert.equal((await play(41)).jumps[seat], 0);
    await touch("Cancel");
    await check(0);
    assert.equal((await play(40)).jumps[seat], 0);
    await down(jump);
    await touch("Move", { ...jump, x: jump.x + 3 });
    await page.evaluate(() => {
      const el = document.querySelector('[aria-label="Jump"]');
      el.releasePointerCapture(window.capture);
    });
    await touch("Move", { ...jump, x: jump.x + 6 });
    await check(0);
    await touch("End");
    await check(0);
    await canvas.tap({ position: { x: 66, y: 92 } });
    await expect(page.getByRole("status")).toContainText("Aim set");
    await button("Follow your racer").tap();
    await expect(page.getByRole("status")).toHaveText("Aim follows you");
    await down(origin);
    await touch("Move", right);
    await down(print);
    await page.bringToFront();
    await c.send("Emulation.setFocusEmulationEnabled", { enabled: false });
    const blank = await page.context().newPage();
    await blank.bringToFront();
    await page.waitForFunction(() => !document.hasFocus());
    await check(0);
    await blank.close();
    await page.bringToFront();
    await c.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await touch("End");
    await expect(stick).toBeHidden();
    await expect(word).toHaveValue("spring");
    assert.equal(await page.evaluate(() => window.actions.length), 1);
    await down(origin);
    await touch("Move", right);
    await page.keyboard.down("ArrowLeft");
    await check(0);
    await page.keyboard.up("ArrowLeft");
    await check(1);
    await touch("Move", { ...leave, id: 1 });
    await touch("End");
    await check(0);
    assert.equal(await page.evaluate(() => window.actions.length), 1);
    await down(origin);
    await touch("Move", right);
    await orient(!mirrored);
    await expect(stick).toBeHidden();
    await check(0);
    await touch("End");
    await expect(keyboard).toBeVisible();
    await expect(word).toHaveValue("spring");
    await checkLayout();
    await button("Leave").tap();
    assert.equal(await page.evaluate(() => window.actions.at(-1)), "leave");
  }
  assert.deepEqual(errors, []);
  console.log("H29b real touch, Jump, Print, orientation and release passed");
} finally {
  await browser.close();
  await server.close();
}

import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { build, preview } from "vite";
import { emulatePad } from "./studio/emulatePad.mjs";

// One browser and one real six-body opening. The clock and private receipts
// are driven locally. No public entry point or simulated network claims.
const root = "test-results/quick-controls";
await mkdir(root, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{margin:0}</style><main></main>
<script type="module">
import "../../src/chibinauts/art/fonts.css";
import {quickRun} from "../../src/ui/actions/quickRun.ts";
import {preferences} from "../../src/ui/settings/store.ts";
import {ferryPrint,pinFerry,ferryWorld,ferryStep} from "../../src/games/edition/maker/opening.ts";
import {startTravel} from "../../src/games/edition/matter/travel.ts";
const stage=await pinFerry(),inspect=ferryPrint(stage);
const field=await ferryWorld([]);
const motions=[0,1,2,3,4,5].map(seat=>({seat,dx:0,dy:0}));
let view,controls,seat;
window.mount=(local,remaining=0)=>{
  controls?.dispose();
  seat=local;
  window.actions=[];
  controls=quickRun(document.querySelector("main"),{local,stage,
    style:local%2?"Chibinauts":"GTFM_Party",draft:"private "+local,
    submit:request=>window.actions.push(request)});
  view={tick:0,remaining,riders:motions.map(()=>startTravel(stage.from)),
    edits:[],uses:{},finished:false,spent:0,pending:false,cooldown:0};
  controls.update(view);
};
window.update=patch=>{Object.assign(view,patch);controls.update(view)};
window.sample=()=>controls.sample();
window.play=()=>{
  const input=controls.sample();
  field.step(motions,({seat:id},_,surfaces)=>{
    const motion=id===seat?input:{axis:1,jump:false};
    return view.riders[id]=ferryStep(view.riders[id],motion,surfaces);
  });
  update({tick:view.tick+1});
  return view.riders;
};
window.valid=()=>typeof inspect(actions.at(-1),view.edits)==="object";
window.remap=shortcuts=>{
 preferences.preview({shortcuts,bindings:{"keyboard.run.left":"z","keyboard.run.jump":"x"}});
 preferences.apply();
};
window.lift=(generation=1)=>{
  const stamp=actions[0],body=inspect(stamp,[]);
  if(typeof body!=="object")throw Error(String(body));
  update({edits:[{stamp,body}],lifts:[{id:body.id,x:body.x,y:body.y,generation}]});
};
window.end=()=>controls.dispose();
mount(2,90);
</script></html>`,
);
const config = { root, configFile: false, logLevel: "error", build: { target: "esnext" } };
await build(config);
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: 4196, strictPort: true },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  const field = page.getByRole("textbox", { name: "Your word" });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const key = page.keyboard;
  const update = (patch) => page.evaluate((p) => window.update(p), patch);
  const sample = () => page.evaluate(() => window.sample());
  const neutral = async () => assert.deepEqual(await sample(), { axis: 0, jump: false });
  const actions = () => page.evaluate(() => window.actions);
  const shot = async (name) => page.screenshot({ path: `${root}/${name}.png` });
  await expect(field).toHaveValue("private 2", { timeout: 15000 });
  await key.down("ArrowRight");
  await key.down("ArrowUp");
  await neutral();
  await field.press("Enter");
  assert.deepEqual(await actions(), []);
  await shot("count");
  await update({ remaining: 0 });
  await neutral();
  await key.up("ArrowRight");
  await key.up("ArrowUp");
  await field.fill("");
  await key.down("ArrowRight");
  await key.type("sp ring");
  await expect(field).toHaveValue("sp ring");
  await key.press("ArrowUp");
  const riders = await page.evaluate(() => window.play());
  assert.ok(riders.every((r) => r.x > 2) && riders[2].jumped);
  assert.ok(!riders[0].jumped);
  await key.up("ArrowRight");
  await key.press("Shift+ArrowLeft");
  assert.deepEqual(await field.evaluate((n) => [n.selectionStart, n.selectionEnd]), [6, 7]);
  await neutral();
  await field.fill("spring");
  await field.dispatchEvent("compositionstart");
  await key.press("Enter");
  await key.press("ArrowUp");
  await neutral();
  assert.deepEqual(await actions(), []);
  await field.dispatchEvent("compositionend");
  await key.down("Enter");
  await key.down("Enter");
  await key.up("Enter");
  assert.equal((await actions()).length, 1);
  assert(await page.evaluate(() => window.valid()));
  await update({ pending: true });
  await field.press("Enter");
  assert.equal((await actions()).length, 1);
  await update({ pending: false, refusal: "claimed" });
  await expect(field).toHaveValue("spring");
  await expect(page.getByRole("status")).toContainText(/taken|claimed/i);
  const status = page.getByRole("status");
  await expect(status).toContainText("Stamp kept");
  for (const refusal of [
    "claimed:P0",
    "claimed:P7",
    "claimed:P3",
    "claimed:P4:private",
    "constructor",
  ]) {
    await update({ refusal });
    await expect(status).not.toContainText(/P\d|private|function|Accepted/);
  }
  for (const winner of [1, 2, 4, 5, 6]) {
    await update({ refusal: `claimed:P${winner}` });
    await expect(status).toHaveText(`P${winner} claimed it · Stamp kept`);
    await expect(field).toHaveValue("spring");
    await expect(page.locator(".quickBank")).toHaveText("3/3 stamps");
  }
  await key.down("ArrowLeft");
  assert.equal((await sample()).axis, -1);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await neutral();
  await key.up("ArrowLeft");
  await button("Print").click();
  assert.equal((await actions()).length, 2);
  await update({ pending: false, spent: 1, cooldown: 45, refusal: undefined });
  await expect(button("Print")).toBeDisabled();
  await update({ cooldown: 0 });
  await page.evaluate(() => window.lift());
  const lift = await button("Lift").boundingBox();
  await page.mouse.move(lift.x + 12, lift.y + 12);
  await page.mouse.down();
  await page.evaluate(() => window.lift(2));
  await page.mouse.up();
  assert.equal((await actions()).length, 2, "Stale press cannot lift the replacement");
  await button("Lift").click();
  assert.deepEqual((await actions()).at(-1), { lift: 10, generation: 2 });
  await update({ pending: true });
  await update({ pending: false, lifts: [], edits: [], refusal: "stale" });
  await key.press("Escape");
  await page.evaluate(() => window.remap(true));
  await key.press("a");
  await neutral();
  await key.down("z");
  await key.press("x");
  assert.deepEqual(await sample(), { axis: -1, jump: true });
  await key.up("z");
  await page.evaluate(() => window.remap(false));
  await key.press("z");
  await neutral();
  await key.press("ArrowUp");
  assert.equal((await sample()).jump, true);
  const right = await button("Move right").boundingBox();
  await page.mouse.move(right.x + 8, right.y + 8);
  await page.mouse.down();
  assert.equal((await sample()).axis, 1);
  await page.mouse.move(12, 12);
  await page.mouse.up();
  await neutral();
  await page.evaluate(() => window.lift());
  await update({ spent: 3 });
  await expect(button("Print")).toBeDisabled();
  await expect(button("Lift")).toBeDisabled();
  await update({ finished: true });
  await key.press("ArrowUp");
  await neutral();
  for (let seat = 0; seat < 6; seat++) {
    await page.evaluate((s) => window.mount(s), seat);
    await expect(field).toHaveValue(`private ${seat}`);
    assert.deepEqual(await actions(), []);
    await field.fill("spring");
    await key.press("Escape");
    await key.press("l");
    await field.press("Enter");
    const stamp = (await actions())[0];
    assert.ok(stamp.x > 5.5 * 1024 && stamp.x <= 6.5 * 1024);
    assert(await page.evaluate(() => window.valid()));
    await update({ pending: true });
    await update({ pending: false, refusal: "road" });
    await expect(field).toHaveValue("spring");
    if (!seat) await shot("private-reply");
  }
  for (const [width, height, scale = 1] of [
    [320, 568],
    [568, 320],
    [780, 390],
    [1280, 760],
    [320, 568, 1.5],
    [568, 320, 1.5],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      (s) => document.documentElement.style.setProperty("--menu-scale", String(s)),
      scale,
    );
    await page.evaluate(() => window.mount(1));
    await field.fill("spring");
    await expect(button("Print")).toBeEnabled();
    await page.locator("canvas").click({ position: { x: width * 0.25, y: height * 0.32 } });
    for (const control of await page.locator("button:visible,input:visible").all()) {
      const b = await control.boundingBox();
      assert.ok(
        b.x >= 0 &&
          b.y >= 0 &&
          b.x + b.width <= width &&
          b.y + b.height <= height &&
          b.width >= 44 &&
          b.height >= 44,
        JSON.stringify({ width, height, b }),
      );
    }
    await shot(`run-${width}${scale === 1 ? "" : "-large"}`);
  }
  await page.setViewportSize({ width: 1280, height: 760 });
  await page.evaluate(emulatePad);
  // Feed every local view the same standard pad edges. Other racers must
  // keep moving while the local operator writes or loses the controller.
  for (let seat = 0; seat < 6; seat++) {
    await page.evaluate((i) => window.mount(i, 90), seat);
    const press = (...buttons) =>
      page.evaluate((keys) => {
        window.padState(keys);
        return window.sample();
      }, buttons);
    await press(0, 15);
    await update({ remaining: 0 });
    await neutral();
    await press();
    assert.deepEqual(await press(0, 15), { axis: 1, jump: true });
    const observed = await page.evaluate((i) => {
      let launches = 0;
      for (let n = 0; n < 100; n++) {
        if (window.play()[i].jumped) launches++;
      }
      return launches;
    }, seat);
    assert.equal(observed, 1);
    await press();
    await press(3);
    await expect(page.locator("#wheel")).toBeVisible();
    await press();
    await press(0);
    await expect(field).toHaveValue(`private ${seat}c`);
    await page.evaluate(() => window.padState(null));
    await neutral();
    await expect(page.locator("#wheel")).toBeHidden();
    assert.deepEqual(await press(0), { axis: 0, jump: false });
    await expect(field).toHaveValue(`private ${seat}c`);
    await field.fill("spring");
    await press();
    await press(2);
    await press(2);
    assert.equal((await actions()).length, 1);
    await press();
    await press(3);
    await expect(page.locator("#wheel")).toBeVisible();
    await update({ activation: { tool: "spring", seat: 0 }, uses: { spring: 0 } });
    await expect(page.locator("#wheel")).toBeHidden();
    await expect(field).toBeDisabled();
    await press();
    await press(3);
    await expect(page.locator("#wheel")).toBeHidden();
    await press();
    assert.equal((await press(15)).axis, 1);
    await expect(field).toHaveValue("spring");
  }
  await page.evaluate(() => window.mount(null));
  await expect(field).toHaveCount(0);
  await key.press("ArrowUp");
  await neutral();
  await page.evaluate(() => window.end());
  await expect(page.locator("canvas")).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    "H29a six seat views, K02 movement, private prints, focus, remapping and pointer capture",
    root,
  );
} finally {
  await browser.close();
  await server.close();
}

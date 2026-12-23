import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { build, preview } from "vite";

// One local adapter, no room connection. The separate Run test covers actual
// crossings and placement. These buttons only advance its public frame.
const root = "test-results/ferry-observer";
await mkdir(root, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#132e3e;color:white}</style>
<main></main>
<p id="camera"></p>
<button id="finish">Finish</button><button id="lift">Lift</button>
<button id="remove">Dispose</button>
<script type="module">
import "../../src/chibinauts/art/fonts.css";
import "../../src/games/edition/maker/observer.css";
import {quickObserver,mountObserver} from "../../src/games/edition/maker/observer.ts";
const ticks=Array(6).fill(null);
const print=(id,phrase,x)=>({body:{id},stamp:{x:x*1024,y:25.5*1024,turn:0,phrase}});
const edits=[print(10,"spring",20),print(31,"springboard",49),print(28,"trampoline",47)];
const observer=quickObserver(4,1);
const panel=mountObserver(document.querySelector("main"),observer,seat=>{
 document.querySelector("#camera").textContent+="P"+(seat+1)+" ";
});
function update(){
 observer.update({ticks,edits,draft:"private"});
 panel.refresh();
}
document.querySelector("#finish").onclick=()=>{ticks[4]=1027;update()};
document.querySelector("#lift").onclick=()=>{edits.splice(1,1);ticks[5]=1312;update()};
document.querySelector("#remove").onclick=()=>panel.dispose();
update();
setInterval(update,1000/60);
</script>`,
);
const config = { root, configFile: false, logLevel: "error" };
await build(config);
const server = await preview({
  ...config,
  preview: { port: 4195, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4195/");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const follow = page.getByRole("combobox", { name: "Follow" });
  const inspect = page.getByRole("combobox", { name: "Inspect" });
  const status = page.getByRole("status");
  await expect(follow).toBeHidden();
  await button("Finish").tap();
  await expect(follow).toBeVisible();
  await expect(follow.locator("option")).toHaveCount(5);
  await follow.focus();
  await page.keyboard.press("End");
  await expect(page.locator("#camera")).toHaveText("P1 P6");
  await inspect.selectOption("28");
  await expect(button("Pin")).toBeDisabled();
  await inspect.selectOption("31");
  await expect(status).toContainText(/P6.*Run.*springboard.*49.*25.5.*launch/i);
  const detail = await status.innerText();
  await button("Pin").tap();
  await inspect.selectOption("10");
  await expect(status).toContainText(/P2.*Make.*spring/i);
  await button("Lift").tap();
  await expect(page.locator("#camera")).toHaveText("P1 P6 P1");
  await expect(inspect.locator("option[value='31']")).toHaveCount(0);
  await button("Recall").click();
  await expect(status).toHaveText(`Pinned · ${detail}`);
  await expect(button("Pin")).toBeDisabled();
  for (const [width, height, scale] of [
    [320, 568, 1],
    [568, 320, 1.25],
    [320, 568, 1.5],
    [1280, 720, 1],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate((s) => document.body.style.setProperty("--menu-scale", s), scale);
    await page.evaluate(() => document.fonts.ready);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (const el of [follow, inspect, button("Pin"), button("Recall"), status]) {
      assert(await el.evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight));
      if (el !== status)
        assert(
          await el.evaluate(
            (e) => e.getBoundingClientRect().height >= 44 && e.getBoundingClientRect().width >= 44,
          ),
        );
    }
    await page.screenshot({ path: `${root}/observer-${width}-${scale}.png` });
  }
  assert(!(await page.locator("main").innerText()).includes("private"));
  await button("Dispose").click();
  await expect(follow).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    "G25 one local observer, keyboard follow, touch pin, own print fenced, Lift, recall, compact controls and disposal",
  );
} finally {
  await browser.close();
  await server.close();
}

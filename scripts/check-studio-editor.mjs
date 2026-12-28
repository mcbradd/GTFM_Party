import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { build, preview } from "vite";

// This local fixture exercises controls and fan-out only. No public route,
// simulated network agreement or claims about a completed online rotation.
const root = "test-results/ferry-editor";
await mkdir(root, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#132e3e}</style><main></main>
<script type="module">
import "../../src/chibinauts/art/fonts.css";
import {ferryEditor} from "../../src/games/edition/maker/editor.ts";
import {makeTurn} from "../../src/games/edition/maker/edit.ts";
import {ferryProof} from "../../src/games/edition/maker/proof.ts";
import {ferryPrint,pinFerry} from "../../src/games/edition/maker/opening.ts";
const local=Number(location.search.slice(1));
const channel=new BroadcastChannel("editor-fixture");
let tick=0;
const stage=await pinFerry();
const turn=makeTurn(0,0,ferryPrint(stage),{proof:true});
const sheet=()=>({...turn.read(),tick,uses:{}});
const editor=ferryEditor(document.querySelector("main"),{local,stage,style:local%2?"Chibinauts":"GTFM_Party",submit(action){
  if(local)throw Error("draft left its device");
  const result=turn.request(local,tick,1000*tick/60,action);
  if(result!=="pending")throw Error(result);
  editor.update(sheet());
  setTimeout(async()=>{
   tick+=15;
   const decision=turn.advance(1000*tick/60);
   let riders;
   if(sheet().proof){
     const proof=await ferryProof(sheet());
     for(let i=0;i<30;i++) proof.step();
     riders=proof.read().riders;
     proof.dispose();
     if(riders.some(r=>r.x<=stage.from.x))throw Error("Proof did not move");
   }
   editor.update(sheet(),decision,riders);
   channel.postMessage({sheet:sheet(),riders});
  },75);
}});
editor.update(sheet());
channel.onmessage=e=>{if(local)editor.update(e.data.sheet,undefined,e.data.riders)};
</script>`,
);
const config = { root, configFile: false, logLevel: "error" };
await build(config);
const server = await preview({
  ...config,
  preview: { port: 4181, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch();
try {
  const errors = [];
  const context = await browser.newContext();
  const pages = [];
  for (let i = 0; i < 6; i++) {
    const p = await context.newPage();
    pages.push(p);
    p.on("pageerror", (err) => errors.push(err.message));
    await p.setViewportSize(
      [
        { width: 1280, height: 760 },
        { width: 320, height: 568 },
        { width: 780, height: 390 },
      ][i % 3],
    );
    await p.goto(`${server.resolvedUrls.local[0]}?${i}`);
  }
  const [host, ...others] = pages;
  const action = (p, name) => p.getByRole("button", { name, exact: true });
  const word = (p) => p.getByRole("textbox");
  const count = async (n) =>
    Promise.all(
      pages.map((p) =>
        expect(p.locator(".ferryBank")).toHaveText(n === 6 ? "6 left" : "Spring placed"),
      ),
    );
  await count(6);
  for (const [index, p] of others.entries()) {
    await word(p).fill(`private ${index}`);
    await word(p).press("Enter");
    await expect(action(p, "Print")).toHaveCount(0);
    await expect(action(p, "Go")).toHaveCount(0);
  }
  await word(host).fill("spring");
  const aim = host.getByRole("button", { name: "Aim on course" });
  await aim.focus();
  for (let i = 0; i < 4; i++) await host.keyboard.press("ArrowDown");
  await action(host, "Print").click();
  await expect(host.getByRole("status")).toContainText("Post Road");
  await count(6);
  await expect(word(host)).toHaveValue("spring");
  await action(host, "Suggested spot").click();
  await word(host).press("Enter");
  await count(5);
  await expect(action(host, "Back to start")).toBeVisible();
  for (const p of pages) {
    await expect(p.locator(".ferryLog")).toContainText("P1 · spring");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert(!(await p.locator("body").innerText()).includes("private "));
  }
  for (const [i, p] of pages.slice(0, 3).entries())
    await p.screenshot({ path: `${root}/proof-${i}.png`, fullPage: true });
  for (const p of others) {
    const field = p.getByRole("button", { name: "Aim on course" });
    await field.focus();
    await p.keyboard.press("ArrowRight");
    await expect(p.getByRole("status")).toContainText("high bounce");
  }
  for (const [width, height] of [
    [320, 568],
    [780, 390],
    [1280, 760],
  ]) {
    await host.setViewportSize({ width, height });
    assert(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert(
      await word(host).evaluate((e) => e.scrollWidth <= e.clientWidth),
      "Spring must fit the word field",
    );
    assert(
      await action(host, "Go").evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight),
      "Go must fit",
    );
    await host.screenshot({ path: `${root}/maker-${width}.png`, fullPage: true });
  }
  await action(host, "Undo").click();
  await count(6);
  const options = ["fan", "drill", "anchor", "boots", "glider", "spring"];
  for (const tool of options) {
    await host.getByLabel("Choose a tool").selectOption(tool);
    await expect(word(host)).toHaveValue(tool);
    await action(host, "Suggested spot").click();
    await action(host, "Print").click();
    for (const peer of pages)
      await expect(peer.locator(".ferryLog")).toHaveText("P1 · " + tool + " · 1 placed");
    await expect(action(host, "Print")).toBeDisabled();
    if (tool !== "spring") {
      await action(host, "Undo").click();
      await count(6);
    }
  }
  await expect(action(host, "Print")).toBeDisabled();
  for (const [i, p] of others.entries()) await expect(word(p)).toHaveValue(`private ${i}`);
  await action(host, "Go").click();
  for (const p of pages) await expect(p.getByRole("status")).toContainText("Ready");
  assert.deepEqual(errors, []);
  console.log(
    "G18d six browser views, five private drafts, rejected aim, read-only inspection, automatic Proof, Undo and six prints",
  );
} finally {
  await browser.close();
  await server.close();
}

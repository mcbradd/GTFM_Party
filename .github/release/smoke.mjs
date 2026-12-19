import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const live = process.env.LIVE_URL;
const server = live
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 4197, strictPort: true } });
const url = live || server.resolvedUrls.local[0];
const browser = await chromium.launch();
try {
  for (const [width, height] of [
    [1280, 720],
    [844, 390],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 900 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(url);
    assert.equal(await page.title(), "Chibinauts");
    await page.locator("canvas").first().waitFor({ state: "visible" });
    const demo = page.locator("#try");
    await demo.waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelector("#status")?.textContent === "");
    const before = await demo.innerText();
    await demo.click();
    await page.waitForFunction(
      (text) => document.querySelector("#try")?.innerText !== text,
      before,
    );
    assert.match(await demo.innerText(), /cork/i);
    await page.locator("#solo").click();
    await page.locator("#go").click();
    await page.locator("#draft").waitFor({ state: "visible" });
    assert.deepEqual(errors, []);
    console.log("Passed opening, Try a log, Solo, Atlas and Make at", url, width, height);
    await page.close();
  }
} finally {
  await browser.close();
  await server?.close();
}

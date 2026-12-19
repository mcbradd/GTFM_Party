import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const live = process.env.LIVE_URL;
const server = live
  ? null
  : await preview({ preview: { port: 4196, strictPort: true, host: "127.0.0.1" } });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(live || server.resolvedUrls.local[0]);
  await page.waitForFunction(() => document.querySelector("#status")?.textContent === "");
  await page.click("#Studio");
  await page.getByText("Try the heron and drum", { exact: true }).click();
  await page.getByText("Iron pin · Switch to wood", { exact: true }).click();
  await page.getByText("Open scene", { exact: true }).click();
  await page.click("#save");
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("chibinauts.press.1.slot0")),
  );
  assert.equal(saved.seed, 1);
  assert.equal(saved.wooden, true);
  assert.deepEqual(saved.pieces, [
    { phrase: "sleepy magnetic heron", x: 576, y: 135, author: 2, facing: 1 },
    { phrase: "noisy floating drum", x: 416, y: 96, author: 3, facing: 1 },
  ]);
  assert.match(saved.version, /^[a-f0-9]{16}$/);
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#status")?.textContent === "");
  await page.click("#Studio");
  await page.getByRole("button", { name: "Slot 1 · Millwater" }).click();
  await page.getByText("Wooden pin · Switch to iron", { exact: true }).waitFor();
  await page.getByText("Open scene", { exact: true }).click();
  await page.click("#rewind");
  await page.click("#save");
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.getItem("chibinauts.press.1.slot1"))),
    saved,
  );
  await page.evaluate(
    (course) =>
      localStorage.setItem(
        "chibinauts.press.1.slot0",
        JSON.stringify({ ...course, version: "old" }),
      ),
    saved,
  );
  await page.reload();
  await page.click("#Studio");
  assert(await page.getByRole("button", { name: "Slot 1 · Incompatible" }).isDisabled());
  const download = page.waitForEvent("download");
  await page.getByText("Export JSON", { exact: true }).first().click();
  const file = await download;
  assert.match(file.suggestedFilename(), /slot-1/);
  assert.deepEqual(errors, []);
  console.log("Saved, reloaded, rewound and exported incompatible scene", saved);
} finally {
  await browser.close();
  await server?.close();
}

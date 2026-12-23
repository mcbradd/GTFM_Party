import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { emulatePad } from "./studio/emulatePad.mjs";

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(emulatePad);
  await page.goto(new URL("?quick=1", process.env.SITE).href);
  const root = page.locator(".quickSession");
  await expect(root).toHaveAttribute("data-revision", process.env.RELEASE_SHA);
  await page.locator(".makerSolo").click();
  await page.locator(".ferryMake").waitFor({ timeout: 18000 });
  await page.locator('[data-op="go"]').click();
  const hold = async (keys, axes) => {
    await page.evaluate(([keys, axes]) => window.padState(keys, axes), [keys, axes]);
    await page.waitForTimeout(85);
  };
  await expect(root).toHaveAttribute("data-phase", "count");
  await hold([0, 15]);
  await expect(root).toHaveAttribute("data-phase", "run");
  const canvas = page.locator(".quickRun canvas");
  const location = () => canvas.evaluate((el) => [+el.dataset.x, +el.dataset.y]);
  const [x, y] = await location();
  await page.waitForTimeout(350);
  assert(Math.abs((await location())[0] - x) < 0.1);
  await hold([]);
  await hold([0, 15]);
  await expect.poll(async () => (await location())[1]).toBeGreaterThan(y + 0.5);
  await expect.poll(async () => (await location())[0]).toBeGreaterThan(x + 6);
  await hold([]);
  await hold([3]);
  await expect(page.locator("#wheel")).toBeVisible();
  // Clockwise wheel groups, with face buttons ordered top, right, bottom, left.
  for (const [angle, key] of [
    [4, 0],
    [3, 2],
    [4, 1],
    [2, 3],
    [3, 1],
    [1, 0],
  ]) {
    await hold([]);
    await hold([key], [Math.sin((angle * Math.PI) / 4), -Math.cos((angle * Math.PI) / 4), 0, 0]);
  }
  const field = page.getByRole("textbox", { name: "Your word" });
  await expect(field).toHaveValue("spring");
  await hold([]);
  await hold([10]);
  await expect(page.locator("#wheel")).toBeHidden();
  await hold([]);
  await hold([2]);
  await expect(page.locator(".quickBank")).toHaveText("2/3 stamps");
  await hold([2]);
  await hold(null);
  await expect(page.locator(".quickBank")).toHaveText("2/3 stamps");
  assert.deepEqual(errors, []);
  console.log(
    "H29d",
    process.env.RELEASE_SHA,
    "Solo held start, jump, steering, wheel and single print passed",
  );
} finally {
  await browser.close();
}

import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const browser = await chromium.launch();
try {
  for (const [width, height] of [
    [320, 568],
    [568, 320],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    const c = await page.context().newCDPSession(page);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(new URL("?quick=1", process.env.SITE).href);
    const root = page.locator(".quickSession");
    await expect(root).toHaveAttribute("data-revision", process.env.RELEASE_SHA);
    await page.locator(".makerSolo").tap();
    await page.locator(".ferryMake").waitFor({ timeout: 18000 });
    await page.locator('[data-op="go"]').tap();
    await expect(root).toHaveAttribute("data-phase", "run");
    const canvas = page.locator(".quickRun canvas");
    const keys = page.getByRole("group", { name: "Item keyboard" });
    for (const k of "spring") await keys.locator('[data-letter="' + k + '"]').tap();
    const word = page.getByRole("textbox", { name: "Your word" });
    await expect(word).toHaveValue("spring");
    const area = await canvas.boundingBox();
    const jump = await page.getByRole("button", { name: "Jump", exact: true }).boundingBox();
    const touch = (type, ...touchPoints) =>
      c.send("Input.dispatchTouchEvent", { type: "touch" + type, touchPoints });
    const start = { x: area.x + 60, y: area.y + area.height * 0.67, id: 1 };
    const press = { x: jump.x + jump.width / 2, y: jump.y + jump.height / 2, id: 2 };
    await canvas.evaluate((el) => {
      window.path = [];
      const observe = () => {
        if (el.isConnected) {
          window.path.push([+el.dataset.x, +el.dataset.y]);
          requestAnimationFrame(observe);
        }
      };
      observe();
    });
    await touch("Start", start);
    await touch("Move", { ...start, x: start.x + 36 });
    await touch("Start", press);
    await page.waitForTimeout(1650);
    await touch("End");
    await page.waitForTimeout(450);
    const path = await page.evaluate(() => window.path);
    const [[x, y]] = path;
    let launches = 0,
      ground = true,
      peak = 0;
    for (const [, h] of path) {
      peak = Math.max(peak, h - y);
      if (h - y < 0.08) ground = true;
      if (ground && h - y > 0.45) {
        launches++;
        ground = false;
      }
    }
    const distance = path.at(-1)[0] - x;
    console.log("H29b", process.env.RELEASE_SHA, width, { peak, launches, distance });
    assert(distance > 5 && peak > 1 && peak < 1.8 && ground);
    assert.equal(launches, 1);
    await expect(word).toHaveValue("spring");
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}

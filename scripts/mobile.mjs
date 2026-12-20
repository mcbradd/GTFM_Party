import assert from "node:assert/strict";
import { chromium } from "playwright";

const url = process.env.LIVE_URL || "https://mcbradd.github.io/GTFM_Party/";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
  const manifestUrl = await page.locator('link[rel="manifest"]').evaluate((link) => link.href);
  const manifest = await (await page.request.get(manifestUrl)).json();
  assert.equal(manifest.display, "fullscreen");
  assert.equal(manifest.orientation, "landscape");
  assert.equal(new URL(manifest.start_url, manifestUrl).href, new URL("./", url).href);
  await page.waitForSelector("#rotateDevice[open]");
  assert(await page.locator("#rotateDevice").evaluate((d) => d.matches(":modal")));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForSelector("#rotateDevice", { state: "hidden" });
  const solo = page.locator("#soloRace, #solo").filter({ visible: true }).first();
  if (await page.locator("#app").count())
    await page.waitForFunction(() => document.querySelector("#status")?.textContent === "");
  await solo.tap();
  await page.waitForFunction(() => !!document.fullscreenElement);
  if (await page.locator("#app").count()) await page.tap("#go");
  const input = page.locator(".play-surface input:not([hidden])").first();
  await input.fill("log");
  assert.equal(await input.inputValue(), "log");
  await page.getByRole("button", { name: "Start race", exact: true }).tap();
  const right = page.getByRole("button", { name: "Move right", exact: true });
  const jump = page.getByRole("button", { name: "Jump", exact: true });
  await jump.waitFor();
  const cdp = await page.context().newCDPSession(page);
  const dispatch = (type, touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  for (const [width, height] of [
    [568, 320],
    [667, 375],
    [844, 390],
    [932, 430],
    [1024, 768],
  ]) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    const center = async (node, id) => {
      const box = await node.boundingBox();
      assert(box.width >= 44 && box.height >= 44, JSON.stringify(box));
      assert(
        box.y + box.height <= height && box.y + box.height / 2 >= height * 0.55,
        JSON.stringify(box),
      );
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, id };
    };
    const a = await center(right, 1),
      b = await center(jump, 2);
    assert(a.x < width * 0.23 && b.x > width * 0.77);
    const field = await page.locator(".play-surface canvas").first().boundingBox();
    assert(field.x > a.x && field.x + field.width < b.x && field.height > 100);
    const issues = await page.locator(".play-surface").evaluate((root) => {
      const errors = [];
      for (const el of root.querySelectorAll("button,canvas,input,header")) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        if (r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < 0)
          errors.push(el.outerHTML.slice(0, 100));
        if (!el.matches("input") && getComputedStyle(el).userSelect !== "none")
          errors.push("selection " + el.tagName);
      }
      for (const type of ["contextmenu", "selectstart", "dragstart", "gesturestart", "dblclick"]) {
        if (
          root
            .querySelector("canvas")
            .dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))
        )
          errors.push(type);
      }
      if (getComputedStyle(root).touchAction !== "none") errors.push("touch-action");
      return errors;
    });
    assert.deepEqual(issues, []);
    await dispatch("touchStart", [a]);
    await dispatch("touchStart", [a, b]);
    await page.waitForFunction(() => document.querySelectorAll("button.held").length === 2, null, {
      timeout: 1500,
    });
    await dispatch("touchCancel", []);
    await page.waitForFunction(() => !document.querySelector("button.held"));
    await dispatch("touchStart", [{ x: width / 2, y: height * 0.65 }]);
    await dispatch("touchMove", [{ x: width / 2, y: height * 0.25 }]);
    await dispatch("touchEnd", []);
    assert.deepEqual(
      await page.evaluate(() => [scrollX, scrollY, visualViewport.scale]),
      [0, 0, 1],
    );
    console.log("PASS", width, height, "viewport, gestures, simultaneous Move + Jump and cancel");
  }
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await page.waitForSelector("#rotateDevice[open]");
  assert.deepEqual(errors, []);
  console.log("PASS fullscreen, landscape gate, word entry and rotation", url);
} finally {
  await browser.close();
}

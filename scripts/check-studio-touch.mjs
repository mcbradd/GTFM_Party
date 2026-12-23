import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4196),
        strictPort: true,
      },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
const errors = [];
async function check(sha, width, height) {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width, height } });
  p.on("pageerror", (e) => errors.push(e.message));
  const c = await p.context().newCDPSession(p);
  const button = (name) => p.getByRole("button", { name, exact: true });
  const link = (name) => p.getByRole("link", { name, exact: true });
  const code = p.getByLabel("Room code");
  const room = p.locator("#raceRoom");
  const tap = async (target) => {
    const box = await target.boundingBox();
    assert(box && box.width >= 44 && box.height >= 44, `${target} needs a 44px target`);
    await target.tap();
  };
  async function start(target) {
    await target.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await target.boundingBox();
    await c.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ id: 3, x: x + width / 2, y: y + height / 2 }],
    });
  }
  async function end(type) {
    await c.send("Input.dispatchTouchEvent", { type, touchPoints: [] });
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  }
  const bundle = p.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await p.goto(new URL(`?online&rev=${sha}`, site).href);
  assert((await (await bundle).text()).includes(sha));
  await room.waitFor();
  const before = await room.evaluate((dialog) => dialog.scrollTop);
  const swipe = (type, y) =>
    c.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: [{ id: 1, x: width / 2, y: height * y }],
    });
  await swipe("touchStart", 0.72);
  await swipe("touchMove", 0.52);
  await swipe("touchMove", 0.32);
  await end("touchEnd");
  await p.waitForFunction(
    (prior) => document.querySelector("#raceRoom").scrollTop > prior,
    before,
    { timeout: 2500 },
  );
  assert.equal(await p.evaluate(() => window.scrollY), 0);
  await p.evaluate(() => {
    window.attempts = 0;
    document.addEventListener(
      "submit",
      (event) => {
        if (event.target.closest("#raceRoom")) window.attempts++;
      },
      true,
    );
  });
  await tap(code);
  await p.keyboard.type("abc");
  const join = button("Join");
  await start(join);
  await p.keyboard.press("Tab");
  await end("touchEnd");
  assert.equal(
    await p.evaluate(() => window.attempts),
    0,
    "A stale touch submitted Join after switching focus",
  );
  await start(join);
  await end("touchCancel");
  assert.equal(await p.evaluate(() => window.attempts), 0, "A cancelled finger submitted Join");
  await tap(join);
  await expect(p.locator(".joinHint")).toHaveText("Tap Join.");
  assert.equal(await p.evaluate(() => window.attempts), 1);
  await expect(code).toBeFocused();
  await expect(p.locator("#roomHelp[aria-live=polite]")).toContainText("six letters");
  const dev = p.locator("#devPanel summary");
  await tap(dev);
  const seed = p.getByRole("spinbutton", { name: "Map seed" });
  await tap(seed);
  await p.keyboard.type("1");
  await tap(dev);
  await tap(button("Settings"));
  const size = p.getByLabel("Menu text size");
  await size.selectOption("125");
  await tap(button("Restore defaults"));
  await tap(button("Back"));
  await tap(button("Apply"));
  await expect(code).toHaveValue("abc");
  await expect(button("Settings")).toBeFocused();
  await tap(link("Fieldbook"));
  await tap(link("Main menu"));
  await tap(button("Host a match"));
  await room.locator("output").filter({ hasText: "Share code" }).waitFor({ timeout: 25000 });
  await tap(link("Leave room"));
  await expect(button("Stay")).toBeFocused();
  await start(button("Leave room"));
  await end("touchCancel");
  await expect(button("Stay")).toBeVisible();
  await tap(button("Stay"));
  await tap(link("Leave room"));
  await tap(button("Leave room"));
  await expect(code).toBeVisible({ timeout: 15000 });
  await p.close();
  console.log(
    "H27 touch",
    sha,
    width,
    height,
    "tap, cancel, switch, prompts and protected departure",
  );
}
try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  for (const [w, h] of [
    [320, 568],
    [568, 320],
  ])
    await check(sha, w, h);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}

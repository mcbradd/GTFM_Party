import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { build, preview } from "vite";

const root = "test-results/quick-waiting";
await mkdir(root, { recursive: true });
await writeFile(
  `${root}/index.html`,
  `<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{margin:0;overflow:hidden;background:#162d38}main{position:fixed;inset:0}</style>
<main></main><script type="module">
import "../../src/chibinauts/art/fonts.css";
import "../../src/ui/quickWaiting.css";
import {quickWaiting} from "../../src/ui/quickWaiting.ts";
window.calls=[];
const initial={code:"QUIZBX",game:"QUIZBX",seat:0,host:true,connected:true,membership:1,
members:[1,2,0,0,0,0],controllers:[1,2,0,0,0,0],ready:Array(6).fill(false),watchers:0,
started:false,review:false,canResume:false,build:"a".repeat(40),epoch:17,seed:0};
const waiting=quickWaiting(document.querySelector("main"),{invite:location.origin+"/?quick=QUIZBX",
  ready:()=>calls.push("ready"),start:()=>calls.push("start"),leave:()=>calls.push("leave")});
window.update=patch=>waiting.update({...initial,...patch});
window.end=()=>waiting.dispose();
update({});
</script></html>`,
);
const config = { root, configFile: false, logLevel: "error", build: { target: "esnext" } };
await build(config);
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: 4192, strictPort: true },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  const room = page.locator(".quickWaiting");
  const button = (name) => page.locator(`.quick${name}`);
  const ready = button("Ready"),
    start = button("Start");
  const show = (patch) => page.evaluate((value) => window.update(value), patch);
  const calls = () => page.evaluate(() => window.calls);
  const shot = (name) => page.screenshot({ path: `${root}/${name}.png` });
  const layout = async () => {
    assert(
      await room.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          [...el.querySelectorAll("button:not([hidden])")]
            .filter((b) => b.offsetWidth)
            .every((b) => {
              const rect = b.getBoundingClientRect();
              return (
                rect.width >= 44 && rect.height >= 44 && rect.left >= 0 && rect.right <= innerWidth
              );
            }),
      ),
    );
  };
  await expect(button("Code")).toHaveText("QUIZBX");
  await expect(room).toContainText("Pin Ferry");
  await expect(room).toContainText(/Six tools/i);
  await expect(room).toContainText(/Each class works once per match/i);
  await expect(room.locator(".quickSeats li")).toHaveCount(6);
  await expect(room.locator('[data-state="cpu"]')).toHaveCount(4);
  await expect(room.locator('[data-local="true"]')).toHaveCount(1);
  await expect(start).toBeDisabled();
  await page.evaluate(() => document.fonts.ready);
  await layout();
  await shot("host");
  await page.context().grantPermissions(["clipboard-write", "clipboard-read"]);
  await button("Copy").click();
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    `${server.resolvedUrls.local[0]}?quick=QUIZBX`,
  );
  await ready.focus();
  await page.keyboard.press("Enter");
  await expect(ready).toBeDisabled();
  await page.keyboard.press("Enter");
  assert.deepEqual(await calls(), ["ready"]);
  await show({ ready: [true, false, false, false, false, false] });
  await expect(start).toBeDisabled();
  await show({ ready: [true, true, false, false, false, false] });
  await expect(start).toBeEnabled();
  await show({
    ready: [true, true, false, false, false, false],
    members: [1, 2, 3, 0, 0, 0],
    controllers: [1, 2, 3, 0, 0, 0],
  });
  await expect(start).toBeDisabled();
  await show({ ready: [true, true, false, false, false, false] });
  await start.focus();
  await page.keyboard.press("Space");
  assert.deepEqual(await calls(), ["ready", "start"]);
  const guest = { host: false, seat: 1, membership: 2, watchers: 1 };
  await show(guest);
  await expect(start).toBeHidden();
  await expect(ready).toBeEnabled();
  await page.setViewportSize({ width: 320, height: 568 });
  await layout();
  await expect(ready).toBeInViewport({ ratio: 1 });
  await shot("guest");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await button("Copy").tap();
  await expect(room.getByRole("textbox")).toHaveValue(
    `${server.resolvedUrls.local[0]}?quick=QUIZBX`,
  );
  await ready.tap();
  await show({ ...guest, seat: null });
  await expect(room).toContainText(/watching/i);
  await expect(start).toBeHidden();
  await expect(ready).toBeHidden();
  const review = {
    ...guest,
    review: true,
    started: true,
    controllers: [1, 0, 0, 0, 0, 0],
    membership: 7,
  };
  await show(review);
  await expect(room).toContainText(/synchronizing/i);
  await expect(ready).toBeDisabled();
  await show({ ...review, canResume: true });
  await expect(ready).toHaveText("Resume");
  await page.setViewportSize({ width: 568, height: 320 });
  await layout();
  await expect(ready).toBeInViewport({ ratio: 1 });
  await shot("review");
  await ready.tap();
  assert.deepEqual(await calls(), ["ready", "start", "ready", "ready"]);
  await page.evaluate(() => document.documentElement.style.setProperty("--menu-scale", "1.5"));
  await page.setViewportSize({ width: 320, height: 510 });
  await show({ ...guest, ready: [true, true, false, false, false, false] });
  await layout();
  await button("Leave").tap();
  assert.deepEqual(await calls(), ["ready", "start", "ready", "ready", "leave"]);
  await page.evaluate(() => {
    window.end();
    window.update({});
  });
  await expect(room).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    "Quick waiting room: host and guest readiness, six seats, CPU fill, invite and fallback, Watch, Resume, keyboard and touch",
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

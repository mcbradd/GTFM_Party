import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const site = process.env.SITE ?? "http://localhost:5189/GTFM_Party/";
const shots = process.env.COVER_SHOTS;
if (shots) await mkdir(shots, { recursive: true });
if (process.env.RELEASE_SHA) {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  assert.equal(sha, process.env.RELEASE_SHA);
}
const browser = await chromium.launch();
try {
  for (const [width, height] of [
    [1280, 800],
    [320, 568],
    [568, 320],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 800,
      isMobile: width < 800,
      reducedMotion: "no-preference",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(7000);
    await page.addInitScript(() => {
      window.sounds = 0;
      for (const [target, method] of [
        [HTMLMediaElement, "play"],
        [AudioScheduledSourceNode, "start"],
      ]) {
        const original = target.prototype[method];
        target.prototype[method] = function (...args) {
          window.sounds++;
          return original.apply(this, args);
        };
      }
    });
    const scene = page.getByRole("img", { name: /bridge.*lake/i });
    const solo = page.locator("#soloRace");
    async function phase(name) {
      await scene.and(page.locator(`[data-phase="${name}"]`)).waitFor();
      if (shots) await page.screenshot({ path: `${shots}/${width}-${name}.png` });
    }
    const image = () => scene.evaluate((canvas) => canvas.toDataURL());

    // H03P. Check the actual painted scene and access to the first choice throughout.
    await page.goto(site);
    await page.locator("#raceRoom[open]").waitFor();
    assert.ok(await scene.isVisible(), "Six-racer bridge preview missing");
    await phase("typing");
    for (const target of [scene, solo]) {
      const box = await target.boundingBox();
      assert.ok(
        box && box.y >= 0 && box.y + box.height <= height,
        "Preview and Solo in first view",
      );
    }
    const before = await image();
    await solo.click({ trial: true });
    await phase("crossing");
    const during = await image();
    assert.notEqual(before, during);
    assert.match(await page.locator(".raceCover").innerText(), /Type .bridge. to cross the lake/);
    await phase("across");
    assert.notEqual(during, await image());
    assert.equal(await page.evaluate(() => window.sounds), 0);
    assert.ok(
      await page.locator("#raceRoom").evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );

    // H03N. Suppression applies on a live preference change and from a cold visit.
    await page.reload();
    await phase("typing");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await phase("still");
    const still = await image();
    assert.match(await page.locator(".raceCover").innerText(), /Type .bridge. to cross the lake/);
    await page.waitForTimeout(250);
    assert.equal(await image(), still);
    await page.reload();
    await phase("still");
    assert.ok(
      await page.locator(".raceCover span").evaluate((caption) => {
        const area = caption.parentElement;
        const box = caption.getBoundingClientRect();
        const left = area.getBoundingClientRect().left + area.clientLeft;
        return box.left >= left && box.right <= left + area.clientWidth;
      }),
      `Bridge caption clipped at ${width}x${height}`,
    );
    const cold = await image();
    await page.waitForTimeout(250);
    assert.equal(await image(), cold);
    assert.equal(await page.evaluate(() => window.sounds), 0);

    // H03I. Skip straight into a real Solo run while the racers are moving.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.reload();
    await phase("crossing");
    await solo.click();
    await page.locator("time").filter({ hasText: /^↑/ }).waitFor({ timeout: 5000 });
    assert.equal(await page.locator("#raceRoom canvas").count(), 0);
    const draft = page.getByLabel("Your crossing");
    assert.equal(await draft.inputValue(), "");
    if (height > width) {
      await page.locator('[data-letter="b"]').tap();
      assert.equal(await draft.inputValue(), "b");
    }
    assert.deepEqual(errors, []);
    console.log("H03P/N/I", width, height, "pass");
    await page.close();
  }
} finally {
  await browser.close();
}

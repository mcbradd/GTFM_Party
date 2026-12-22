// A UI diagnostic, separate from the six-device network and scoring proof.
// Observe the deployed canvas and ordinary controls without touching race state.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: { host: "127.0.0.1", port: 4273, strictPort: true },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const browser = await chromium.launch();
const failures = [];

// The clipped inset draws the viewport, six exact position dots and six
// displaced labels. Project the first dot back to the world canvas to check
// the followed player's position even when every badge has moved aside.
function observeMap() {
  const ctx = CanvasRenderingContext2D.prototype;
  const { rect, strokeRect, fillRect, fillText, restore } = ctx;
  let area;
  ctx.rect = function (x, y, w, h) {
    if (this.canvas.id === "worldView") {
      const { a, d, e, f } = this.getTransform();
      area = {
        left: a * x + e,
        top: d * y + f,
        right: a * (x + w) + e,
        bottom: d * (y + h) + f,
        dots: [],
        labels: [],
      };
    }
    return rect.call(this, x, y, w, h);
  };
  ctx.strokeRect = function (x, y, w, h) {
    if (area) area.view = { x, y, w, h };
    return strokeRect.call(this, x, y, w, h);
  };
  ctx.fillRect = function (x, y, w, h) {
    if (area?.view && w === 3 && h === 3)
      area.dots.push({
        x: (x + w / 2 - area.view.x) / area.view.w,
        y: (y + h / 2 - area.view.y) / area.view.h,
      });
    return fillRect.call(this, x, y, w, h);
  };
  ctx.fillText = function (text, ...args) {
    if (area?.view) area.labels.push(text);
    return fillText.call(this, text, ...args);
  };
  ctx.restore = function () {
    if (this.canvas.id === "worldView" && area) {
      if (area.view) window.raceMap = area;
      area = undefined;
    }
    return restore.call(this);
  };
}

const overlays = [
  "header",
  "#raceGoal",
  "[role=status]",
  "section",
  "#personalBuilds",
  "#crossing",
  "#crossingWords",
  ".touch-act",
];
const targets = [
  "#raceScores",
  "#inspectTerrain",
  "#endRace",
  "#crossing input",
  "#crossing [type=submit]",
  ".touch-act [data-key=KeyW]",
];
const measured = ["#worldView", ".hud-space", ".item-keys", ...overlays, ...targets];

async function exercise(width, height, minimum, demo = false) {
  const portrait = height > width;
  const mobile = width < 1000;
  const name = `${demo ? "demo" : "race"}-${width}x${height}`;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const url = new URL(site);
  if (portrait) url.searchParams.set("portrait", "");
  const screenshot = (phase) => page.screenshot({ path: `test-results/${name}-${phase}.png` });
  async function frame(phase) {
    // Allow the form ResizeObserver, HUD and painted map to agree.
    await page.evaluate(() => {
      window.raceMap = undefined;
    });
    await page.waitForFunction(() => !!window.raceMap);
    await screenshot(phase);
    const { boxes, map } = await page.evaluate((selectors) => {
      const boxes = {};
      for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el?.checkVisibility({ visibilityProperty: true }))
          boxes[selector] = el.getBoundingClientRect().toJSON();
      }
      return { boxes, map: window.raceMap };
    }, measured);
    const world = boxes["#worldView"];
    const space = boxes[".hud-space"];
    const top = Math.max(space.top, boxes.header.bottom, boxes["#raceGoal"].bottom);
    const bottom = Math.min(world.bottom, space.bottom, boxes["#crossing"]?.top ?? world.bottom);
    const ratio = (bottom - top) / world.height;
    const stamp = `${name} ${phase}`;
    console.log(
      stamp,
      Math.round(bottom - top),
      "/",
      Math.round(world.height),
      `${(100 * ratio).toFixed(1)}% clear`,
    );
    if (phase === "open" || phase === "rivals")
      assert.ok(ratio >= minimum, `${stamp} expected at least ${minimum * 100}% clear`);
    assert.deepEqual(map.labels.sort(), ["1", "2", "3", "4", "5", "6"]);
    assert.equal(map.dots.length, 6);
    const separated = (a, b) =>
      !a ||
      !b ||
      a.right <= b.left + 1 ||
      a.left >= b.right - 1 ||
      a.top >= b.bottom - 1 ||
      a.bottom <= b.top + 1;
    assert.ok(
      map.left >= 0 && map.top >= 0 && map.right <= world.width && map.bottom <= world.height,
      `${stamp} inset clipped`,
    );
    const local = map.dots[0];
    const x = local.x * world.width,
      y = local.y * world.height;
    const body = { left: x - 6, right: x + 6, top: y - 8, bottom: y + 8 };
    if (!demo)
      assert.ok(x >= 0 && x < world.width && y >= 0 && y < world.height, `${stamp} P1 off camera`);
    for (const selector of overlays) {
      const box = boxes[selector];
      if (!box) continue;
      assert.ok(separated(box, map), `${stamp} map beneath ${selector}`);
      if (!demo) assert.ok(separated(box, body), `${stamp} P1 beneath ${selector}`);
      if (selector !== ".touch-act")
        assert.ok(separated(box, boxes[".touch-act"]), `${stamp} action overlap ${selector}`);
    }
    if (demo) return;
    assert.ok(boxes["#crossing"].height <= 62, `${stamp} creation controls wrapped`);
    if (portrait)
      assert.ok(boxes[".item-keys"]?.top >= boxes["#crossing"].bottom - 1, `${stamp} keyboard`);
    if (mobile) {
      for (const selector of targets) {
        const target = boxes[selector];
        assert.ok(
          target?.height >= 24 &&
            target.width >= 24 &&
            target.left >= 0 &&
            target.right <= width &&
            target.top >= 0 &&
            target.bottom <= height,
          `${stamp} unusable ${selector}`,
        );
      }
    }
  }
  try {
    page.on("pageerror", (error) => failures.push(`${name} ${error.message}`));
    await page.addInitScript(observeMap);
    const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await page.goto(url.href);
    assert.ok(
      (await (await bundle).text()).includes(site.searchParams.get("rev")),
      "Loaded party differs from build.json",
    );
    await page.click("#devPanel summary");
    await page.locator("#devPanel .map-seed-settings input[type=number]").fill("294336");
    await page.click("#devPanel summary");
    await page.click(demo ? "#demo" : "#soloRace");
    if (!demo) await page.click("#go");
    await page.locator("time").filter({ hasText: "Ready" }).waitFor();
    await page.locator("time").filter({ hasText: "Untimed" }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await frame("open");
    assert.match(await page.innerText("header strong"), /1\/6/);
    assert.match(await page.innerText("#inspectTerrain"), /294336/);
    const scores = page.locator("#raceScores");
    const cards = page.locator("section article:visible");
    if (!demo) {
      assert.ok(await page.locator("#endRace").isVisible());
      assert.equal(await scores.getAttribute("aria-expanded"), "false");
      assert.equal(await cards.count(), 0);
      await scores.click();
      assert.equal(await scores.getAttribute("aria-expanded"), "true");
      await frame("scores");
    }
    assert.equal(await cards.count(), 6);
    for (const [index, card] of (await cards.allInnerTexts()).entries()) {
      assert.match(card, new RegExp(`P${index + 1}`));
      assert.match(card, /Used/);
    }
    if (demo) return;
    await scores.click();
    assert.equal(await scores.getAttribute("aria-expanded"), "false");
    assert.equal(await cards.count(), 0);
    const goal = page.locator("#raceGoal");
    assert.match(await goal.innerText(), /Made 0\b/);
    assert.doesNotMatch(await goal.innerText(), /Made \d+\s*\//);
    assert.match(await goal.innerText(), /Used 0\/3/);
    // On 294336 the first bank starts just 175 units ahead. Five racers
    // can legitimately occupy the brick's footprint at different frames.
    // Walk onto clear quay behind the pack before testing a fixed build.
    const distance = Number((await goal.innerText()).match(/→ (\d+)/)?.[1]);
    await page.keyboard.down("a");
    await page.waitForFunction((from) =>
      Number(document.querySelector("#raceGoal").innerText.match(/→ (\d+)/)?.[1]) > from + 90,
      distance, { timeout: 3500 });
    await page.keyboard.up("a");
    const input = page.getByLabel("Your crossing");
    if (portrait) {
      for (const letter of "bri") await page.locator(`[data-letter="${letter}"]`).tap();
    } else await input.fill("bri");
    assert.equal(await input.inputValue(), "bri");
    await page.locator("#crossingWords").waitFor();
    await frame("typing");
    await input.fill("brick");
    await page.click("#crossing [type=submit]");
    await goal.filter({ hasText: /Made 1\b/ }).waitFor({ timeout: 4000 });
    assert.equal(await input.inputValue(), "");
    await frame("made");
    assert.match(await goal.innerText(), /Used 0\/3/);
    assert.doesNotMatch(await goal.innerText(), /Reach the red flag/i);
    await scores.click();
    assert.match(await page.innerText("#personalBuilds"), /Unlimited builds.*○ brick/i);
    await scores.click();
    await input.fill("brick");
    await input.press("Enter");
    await page
      .locator("[role=status]")
      .filter({ hasText: /already.*brick/i })
      .waitFor({ timeout: 4000 });
    assert.equal(await input.inputValue(), "brick");
    assert.match(await goal.innerText(), /Made 1\b/);
    await frame("blocked");
    if (width === 804) {
      await input.fill("");
      await input.blur();
      // A shared brick can hold up the pack. Use the player's own zoom
      // and movement so separation does not depend on CPU route choices.
      for (let i = 0; i < 5; i++) await page.keyboard.press("=");
      await page.keyboard.down("a");
      await page.waitForFunction(
        () => window.raceMap.dots.slice(1).some((p) => p.x > 1 || p.y < 0),
        undefined,
        { timeout: 8000 },
      );
      await page.keyboard.up("a");
      assert.doesNotMatch(await page.innerText("[role=status]"), /keep typing/);
      await frame("rivals");
    }
  } catch (e) {
    await screenshot("failure");
    console.error(name, await page.locator("#raceGoal, [role=status]").allInnerTexts());
    throw e;
  } finally {
    await page.close();
  }
}

try {
  const response = await fetch(new URL(`build.json?probe=${Date.now()}`, site));
  assert.ok(response.ok);
  const { sha } = await response.json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  site.searchParams.set("rev", sha);
  console.log("Checking HUD", site.href);
  for (const [w, h, target] of [
    [568, 320, 0.6],
    [804, 368, 0.6],
    [320, 568, 0.5],
    [390, 844, 0.6],
    [1280, 720, 0.75],
  ]) {
    await exercise(w, h, target);
    if (w > h) await exercise(w, h, 0.7, true);
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
  await server?.close();
}

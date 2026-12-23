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

async function open(sha, viewport, mobile, deviceScaleFactor = 1) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor,
    isMobile: mobile,
    hasTouch: mobile,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  const bundle = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.goto(new URL(`?online&rev=${sha}`, site).href);
  assert((await (await bundle).text()).includes(sha));
  await page.locator("#raceRoom").waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function mobile(sha) {
  const p = await open(sha, { width: 320, height: 568 }, true);
  const c = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) =>
    c.send("Input.dispatchTouchEvent", { type: `touch${type}`, touchPoints });
  const field = p.getByLabel("Your crossing");
  const board = p.getByRole("group", { name: "Item keyboard" });
  const build = p.getByRole("button", { name: "Build", exact: true });
  const letter = (k) => board.locator(`[data-letter="${k === " " ? "Space" : k}"]`);
  const tick = () =>
    p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  async function orient(width, height) {
    const upright = height > width;
    await c.send("Emulation.setSafeAreaInsetsOverride", {
      insets: upright
        ? { top: 12, bottom: 18, left: 0, right: 0 }
        : { top: 0, bottom: 8, left: 12, right: 12 },
    });
    await c.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      screenWidth: width,
      screenHeight: height,
      mobile: true,
      deviceScaleFactor: 1,
      screenOrientation: {
        type: upright ? "portraitPrimary" : "landscapePrimary",
        angle: upright ? 0 : 90,
      },
    });
    await tick();
  }
  async function press(k) {
    const box = await letter(k).boundingBox();
    await touch("Start", { id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 });
  }
  async function verify() {
    await expect(p.locator("#rotateDevice[open]")).toHaveCount(0);
    const keys = await board.boundingBox();
    const world = await p.locator("#worldView").boundingBox();
    assert(world.width > 180 && world.height > 200, "Race world collapsed behind the keyboard");
    assert(
      world.y + world.height <= keys.y + 1 || world.x + world.width <= keys.x + 1,
      "Keyboard overlaps course",
    );
    for (const target of [field, build, p.getByRole("button", { name: "Jump", exact: true })]) {
      await expect(target).toBeInViewport({ ratio: 1 });
      const rect = await target.boundingBox();
      assert(rect.width >= 44 && rect.height >= 44, `Undersized action ${target}`);
      assert(
        rect.y + rect.height <= keys.y + 1 || rect.x + rect.width <= keys.x + 1,
        "Input or action under keys",
      );
      assert(
        await target.evaluate((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        }),
        `Occluded action ${target}`,
      );
    }
    const sizes = await board.locator("button").evaluateAll((items) =>
      items.map((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width >= 44 &&
          r.height >= 44 &&
          r.left >= 0 &&
          r.right <= innerWidth &&
          r.bottom <= innerHeight - (innerWidth > innerHeight ? 8 : 18)
        );
      }),
    );
    assert.equal(sizes.length, 30);
    assert(sizes.every(Boolean), "All keys must fit above the safe area at 44px");
  }
  await p.getByLabel("Atlas route").selectOption({ label: "The Night Exchange" });
  await p.getByRole("button", { name: "Solo", exact: true }).tap();
  await p.locator("time").filter({ hasText: /^↑/ }).waitFor();
  await orient(320, 568);
  await field.fill("tiny ball");
  await press("Enter");
  await touch("Cancel");
  await expect(field).toHaveValue("tiny ball", { timeout: 600 });
  await expect(p.locator("#raceGoal")).toContainText("Made 0");
  await field.fill("");
  await press("k");
  await touch("Cancel");
  await expect(field).toHaveValue("");
  await verify();

  const stick = p.getByLabel("Movement stick");
  const rect = await stick.boundingBox();
  const origin = { id: 3, x: Math.round(rect.width * 0.35), y: Math.round(rect.height * 0.72) };
  await touch("Start", origin);
  await touch("Move", { ...origin, x: origin.x + 22 });
  await expect(stick).toHaveClass(/steering/);
  const ring = await stick.locator(":scope > div").boundingBox();
  assert(
    Math.abs(ring.x + ring.width / 2 - origin.x) <= 1 &&
      Math.abs(ring.y + ring.height / 2 - origin.y) <= 1,
    "Stick must follow the thumb's starting point",
  );
  await touch("Cancel");
  await expect(stick).not.toHaveClass(/active|steering/);

  // Preserve each prefix and the insertion point across a gap, real blur,
  // rotation, backspace and a late release from a previous draft.
  let prefix = "";
  const word = "tiny ball";
  for (const [i, char] of [...word].entries()) {
    if (i === 3) {
      const box = await board.boundingBox();
      await p.touchscreen.tap(box.x + 1, box.y + 18);
      await expect(field).toBeFocused();
      await field.blur();
    }
    if (i === 4 || i === 7) {
      if (i === 4) await orient(568, 320);
      else await orient(320, 568);
      await verify();
    }
    await letter(char).tap();
    prefix += char;
    await expect(field).toHaveValue(prefix);
    assert.equal(await field.evaluate((input) => input.selectionStart), prefix.length);
  }
  await letter("Backspace").tap();
  await expect(field).toHaveValue("tiny bal");
  await letter("l").tap();
  await press("Enter");
  await field.blur();
  await touch("End");
  await expect(field).toHaveValue(word);
  await field.fill("");
  await c.send("Input.imeSetComposition", {
    text: word,
    selectionStart: word.length,
    selectionEnd: word.length,
  });
  await p.keyboard.press("Enter");
  await tick();
  await expect(field).toHaveValue(word);
  await expect(p.locator("#raceGoal")).toContainText("Made 0");
  await c.send("Input.insertText", { text: word });
  await expect(field).toHaveValue(word);
  await letter("Enter").tap();
  await expect(p.locator("#raceGoal")).toContainText("Made 1");
  await expect(field).toHaveValue("");
  await p.close();
}

try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  await mobile(sha);
  for (const [width, height, scale] of [
    [1280, 800, 1],
    [640, 400, 2],
  ]) {
    const p = await open(sha, { width, height }, false, scale);
    const room = p.locator("#raceRoom");
    assert(await room.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await p.getByLabel("Room code").click();
    await p.keyboard.type("abc");
    await p.getByRole("button", { name: "Join", exact: true }).click();
    await expect(p.getByLabel("Room code")).toBeFocused();
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "H28",
    sha,
    "portrait and rotated keyboard, safe areas, blur, cancellation, IME and desktop reflow",
  );
} finally {
  await browser.close();
  await server?.close();
}

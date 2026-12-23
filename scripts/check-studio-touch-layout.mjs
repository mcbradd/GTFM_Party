import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";
import { observeMap } from "./observe-race-map.mjs";

const shots = process.env.VIEWPORT_SHOTS;
if (shots) await mkdir(shots, { recursive: true });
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
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();

async function phone(mirrored, scale) {
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(observeMap);
  const c = await p.context().newCDPSession(p);
  const touch = (type, ...touchPoints) =>
    c.send("Input.dispatchTouchEvent", { type: `touch${type}`, touchPoints });
  const loaded = p.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await p.goto(new URL(`?online&rev=${sha}`, site).href);
  assert((await (await loaded).text()).includes(sha));
  await p.locator("#homeSettings").tap();
  const select = (name, value) =>
    p.getByRole("combobox", { name, exact: true }).selectOption(value);
  await select("Menu text size", "150");
  await select("Movement thumb", mirrored ? "right" : "left");
  await select("Touch size", String(scale));
  await p.getByRole("button", { name: "Apply", exact: true }).tap();
  const stick = p.getByLabel("Movement stick");
  const field = p.getByLabel("Your crossing");
  const jump = p.getByRole("button", { name: "Jump", exact: true });
  const build = p.getByRole("button", { name: "Build", exact: true });
  const board = p.getByRole("group", { name: "Item keyboard" });
  async function start() {
    await p.locator("time").filter({ hasText: /^↑/ }).waitFor({ timeout: 30000 });
    assert.equal(await p.innerText("#inspectTerrain"), "Seed 1008");
    await p.evaluate(async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
    });
    return (await p.textContent("h1")).split(" · ").at(-1);
  }
  async function orient(rotated) {
    const width = rotated ? 568 : 320,
      height = rotated ? 320 : 568;
    await p.setViewportSize({ width, height });
    await c.send("Emulation.setSafeAreaInsetsOverride", {
      insets: rotated
        ? { top: 0, bottom: 8, left: 12, right: 12 }
        : { top: 12, bottom: 18, left: 0, right: 0 },
    });
    await c.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      screenWidth: width,
      screenHeight: height,
      mobile: true,
      deviceScaleFactor: 1,
      screenOrientation: {
        type: rotated ? "landscapePrimary" : "portraitPrimary",
        angle: rotated ? 90 : 0,
      },
    });
    await p.evaluate(() => {
      window.raceMap = undefined;
    });
    await p.waitForFunction(() => window.raceMap?.marks.length === 6);
    await expect(stick).not.toHaveClass(/active|steering/);
    const world = await p.locator("#worldView").boundingBox();
    const zone = await stick.boundingBox();
    const pad = await jump.boundingBox();
    const keys = await board.boundingBox();
    const map = await p.evaluate(() => window.raceMap);
    assert(
      map.left >= 0 && map.right <= world.width && map.top >= 0 && map.bottom <= world.height,
      "Map outside course",
    );
    assert.equal(map.dots.length, 6);
    assert(world.height >= 200 && world.width >= 200);
    const terrain = p.locator("#inspectTerrain");
    assert(await terrain.evaluate((el) => el.scrollWidth <= el.clientWidth), "Seed clipped");
    await expect(terrain).toBeInViewport({ ratio: 1 });
    for (const control of [jump, field, build]) {
      assert(
        await control.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return el.contains(
            document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
          );
        }),
        `Obscured ${control}`,
      );
    }
    assert.equal(zone.x > width / 2 - 1, mirrored, "Movement belongs to the chosen thumb");
    assert.equal(pad.x + pad.width / 2 < width / 2, mirrored, "Jump belongs to the other thumb");
    assert(pad.width >= 54 * scale - 1, "Jump must grow with touch size");
    const separate = (a, b) =>
      a.x + a.width <= b.x + 1 ||
      b.x + b.width <= a.x + 1 ||
      a.y + a.height <= b.y + 1 ||
      b.y + b.height <= a.y + 1;
    const actions = [world, keys, pad, await field.boundingBox(), await build.boundingBox()];
    for (const [i, box] of actions.entries()) {
      assert(box.width >= 44 && box.height >= 44);
      assert(
        box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height,
      );
      for (const other of actions.slice(i + 1))
        assert(separate(box, other), JSON.stringify({ box, other }));
    }
    assert(
      await board.locator("button").evaluateAll(
        (buttons) =>
          buttons.length === 30 &&
          buttons.every((button) => {
            const r = button.getBoundingClientRect();
            return (
              r.width >= 44 &&
              r.height >= 44 &&
              r.left >= 0 &&
              r.right <= innerWidth &&
              r.bottom <= innerHeight - (innerWidth > innerHeight ? 8 : 18)
            );
          }),
      ),
    );
    if (shots)
      await p.screenshot({
        path: `${shots}/${sha}-${width}-${mirrored ? "right" : "left"}-${scale}-${(await field.inputValue()) ? "draft" : "run"}.png`,
      });
  }
  async function steer(distance = 48) {
    const zone = await stick.boundingBox();
    const origin = {
      id: 1,
      x: Math.round(zone.x + zone.width * (mirrored ? 0.61 : 0.36)),
      y: Math.round(zone.height * 0.78),
    };
    await touch("Start", origin);
    await expect(stick).toHaveClass(/active/);
    const ring = await stick.locator(":scope > div").boundingBox();
    assert(
      Math.abs(ring.x + ring.width / 2 - origin.x) <= 1 &&
        Math.abs(ring.y + ring.height / 2 - origin.y) <= 1,
      "Floating origin drift",
    );
    assert(Math.abs(ring.width - 90 * scale) < 1, "Movement size");
    await touch("Move", { ...origin, x: origin.x + distance });
    await expect(stick).toHaveClass(/running/);
  }
  async function inspect() {
    await field.fill("tiny ball");
    await orient(false);
    const b = await build.boundingBox();
    await touch("Start", { id: 2, x: b.x + 20, y: b.y + 22 });
    await touch("Cancel");
    await expect(field).toHaveValue("tiny ball");
    await expect(p.locator("#raceGoal")).toContainText("Made 0");
    await steer(-42);
    // Rotation invalidates the old pointer even before it lifts.
    await orient(true);
    await touch("Cancel");
    await expect(field).toHaveValue("tiny ball");
    await steer(-42);
    await touch("Cancel");
    await expect(stick).not.toHaveClass(/active|steering/);
    const pad = await jump.boundingBox();
    await touch("Start", { id: 4, x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 });
    await expect(jump).toHaveClass(/held/);
    // Simulate blur before the captured touch ends. Its stale release must
    // not matter when a fresh movement starts on the other side.
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await expect(jump).not.toHaveClass(/held/);
    await touch("End");
    await expect(field).toHaveValue("tiny ball");
    await field.fill("");
    await field.blur();
    await orient(false);
  }
  return {
    p,
    start,
    inspect,
    steer,
    release: async () => {
      await touch("End");
      await expect(stick).not.toHaveClass(/active|steering/);
    },
  };
}

try {
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const host = await phone(true, 1.5);
  await host.p.getByLabel("Atlas route").selectOption({ label: "The Night Exchange" });
  await host.p.getByRole("button", { name: "Host a match" }).tap();
  const invite = host.p.locator("#raceRoom output").filter({ hasText: "Share code" });
  await invite.waitFor({ timeout: 25000 });
  const code = (await invite.innerText()).split(" ")[2];
  assert(/^[A-Z]{6}$/.test(code));
  const guests = await Promise.all(
    [
      [false, 1],
      [true, 1],
      [false, 1.25],
      [true, 1.25],
      [false, 1.5],
    ].map(async ([mirrored, scale]) => {
      const guest = await phone(mirrored, scale);
      await guest.p.getByLabel("Room code").fill(code);
      await guest.p.getByRole("button", { name: "Join", exact: true }).tap();
      return guest;
    }),
  );
  const phones = [host, ...guests];
  const seats = await Promise.all(phones.map((x) => x.start()));
  assert.deepEqual(seats.toSorted(), ["P1", "P2", "P3", "P4", "P5", "P6"]);
  await Promise.all(phones.map((x) => x.inspect()));
  await Promise.all(
    phones.map((x) => expect(x.p.locator("#raceGoal")).toContainText("Touch the parcel")),
  );
  await Promise.all(phones.map((x) => x.steer()));
  await Promise.all(
    phones.map((x) => expect(x.p.locator("#raceGoal")).not.toContainText("Touch the parcel")),
  );
  await Promise.all(phones.map((x) => x.release()));
  assert.deepEqual(errors, []);
  console.log(
    "H15c",
    sha,
    seats,
    "six parcel pickups, both thumbs, three sizes, rotation and canceled Build",
  );
} finally {
  await browser.close();
  await server?.close();
}

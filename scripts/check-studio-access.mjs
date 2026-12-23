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
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
const button = (page, name) => page.getByRole("button", { name, exact: true });
const code = (page) => page.getByLabel("Room code");
const hostButton = (page) => button(page, "Host a match");
const dev = (page) => page.locator("#devPanel summary");

// Exercise the browser's tab order. Locator.focus() and locator.press()
// would allow a test to jump straight to an unreachable control.
async function reach(page, target, key = "Tab") {
  await target.waitFor();
  for (let i = 0; i < 36; i++) {
    if (await target.evaluate((e) => document.activeElement === e)) {
      await expect(target).toBeInViewport();
      const box = await target.evaluate((e) => {
        const hit = e.type === "checkbox" && e.labels.length ? e.labels[0] : e;
        const { width, height } = hit.getBoundingClientRect();
        return { width, height };
      });
      assert(box.width >= 44 && box.height >= 44, `${target}: ${box.width}x${box.height}`);
      return;
    }
    await page.keyboard.press(key);
  }
  assert.fail(`Cannot reach ${target} with ${key}`);
}

async function hold(page, key) {
  await page.keyboard.down(key);
  await page.keyboard.down(key);
  await page.keyboard.up(key);
}

async function keyboard(page) {
  const k = page.keyboard;
  await expect(hostButton(page)).toBeFocused();
  await reach(page, dev(page), "Shift+Tab");
  await hold(page, "Enter");
  assert(await page.locator("#devPanel").evaluate((d) => d.open), "Holding Enter closed Dev panel");
  await reach(page, page.getByLabel("Items built by racers"));
  await k.press("ArrowDown");
  await expect(page.locator("#itemSharing")).toHaveValue("creator");
  await reach(page, page.getByRole("spinbutton", { name: "Map seed" }));
  await k.type("0");
  const lock = page.getByRole("checkbox", { name: "Lock seed" });
  await reach(page, lock);
  await k.press("Space");
  await expect(lock).toBeChecked();
  await k.press("Escape");
  await expect(dev(page)).toBeFocused();

  const settings = button(page, "Settings");
  await reach(page, settings, "Shift+Tab");
  await k.press("Space");
  const size = page.getByLabel("Menu text size");
  await expect(size).toBeFocused();
  await k.press("ArrowDown");
  await expect(size).toHaveValue("125");
  const defaults = button(page, "Restore defaults");
  await reach(page, defaults);
  await k.press("Enter");
  await expect(button(page, "Back")).toBeFocused();
  await hold(page, "Escape");
  await expect(defaults).toBeFocused();
  await reach(page, button(page, "Apply"));
  await k.press("Enter");
  await expect(settings).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("--menu-scale", "1.25");

  await reach(page, code(page));
  await k.type("abc");
  await hold(page, "Enter");
  await expect(code(page)).toBeFocused();
  await expect(code(page)).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#roomHelp[aria-live=polite]")).toContainText("six letters");
  assert.equal(
    await page.evaluate(() => window.joinAttempts),
    1,
    "Held Enter submitted the code twice",
  );
}

async function switchAway(page, target, key) {
  await target.scrollIntoViewIfNeeded();
  const { x, y, width, height } = await target.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await expect(target).not.toBeFocused();
  await page.mouse.down();
  await expect(target).toBeFocused();
  await page.keyboard.press(key);
  await page.mouse.up();
}

async function mixed(page) {
  await code(page).click();
  await page.keyboard.type("abc");
  const join = button(page, "Join");
  await switchAway(page, join, "Tab");
  assert.equal(
    await page.evaluate(() => window.joinAttempts),
    0,
    "Stale pointer release submitted Join after keyboard navigation",
  );
  await expect(button(page, "Watch")).toBeFocused();
  const hint = () =>
    page
      .locator(".homeJoin .joinHint:visible")
      .evaluate(
        (node) => new Promise((resolve) => requestAnimationFrame(() => resolve(node.textContent))),
      );
  assert.match(await hint(), /Enter to join/);
  await join.click();
  assert.match(await hint(), /Click Join/);
  assert.equal(await page.evaluate(() => window.joinAttempts), 1);
  await expect(code(page)).toBeFocused();
  await dev(page).click();
  await page.getByRole("spinbutton", { name: "Map seed" }).click();
  await page.keyboard.type("0");
  await page.keyboard.press("Escape");
  await expect(dev(page)).toBeFocused();
  await button(page, "Settings").click();
  await expect(page.getByLabel("Menu text size")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await button(page, "Apply").click();
  await expect(button(page, "Settings")).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("--menu-scale", "1.25");
  await code(page).click();
  await expect(code(page)).toHaveValue("abc");
}

async function explore(page, pointer) {
  const link = page.getByRole("link", { name: "Fieldbook", exact: true });
  if (pointer) await link.click();
  else {
    await reach(page, link);
    await page.keyboard.press("Enter");
  }
  await reach(page, page.getByRole("link", { name: "Main menu", exact: true }));
  await page.keyboard.press("Enter");
  await expect(hostButton(page)).toBeFocused();
}

async function confirmExit(page) {
  await page.keyboard.press("Escape");
  await expect(button(page, "Stay")).toBeFocused();
  await reach(page, button(page, "Leave room"));
}

// The browser can complete Escape's history traversal after Enter has
// already started hosting. Hold that one real traversal until admission
// to exercise the ordering deterministically on fast and slow devices.
async function rapidHost(page) {
  await reach(page, dev(page), "Shift+Tab");
  await page.keyboard.press("Enter");
  await page.evaluate(() => {
    const go = history.go.bind(history);
    history.go = (steps) => {
      history.go = go;
      window.finishMenuReturn = () =>
        new Promise((resolve) => {
          window.addEventListener("popstate", () => resolve(), { once: true });
          go(steps);
        });
    };
  });
  await page.keyboard.press("Escape");
  await reach(page, hostButton(page));
  await page.keyboard.press("Enter");
  await page.locator("#raceRoom output").filter({ hasText: "Share code" }).waitFor();
  await page.evaluate(() => window.finishMenuReturn());
  await expect(page.locator("#roomExit[open]")).toHaveCount(0, { timeout: 500 });
  await page.goBack();
  await expect(button(page, "Stay")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button(page, "Settings")).toBeFocused();
}

async function match(sha, pointer) {
  const pages = await Promise.all(
    Array.from({ length: 6 }, async () => {
      const p = await browser.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(() => {
        window.joinAttempts = 0;
        document.addEventListener(
          "submit",
          (event) => {
            if (event.target.closest("#raceRoom")) window.joinAttempts++;
          },
          true,
        );
      });
      const bundle = p.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
      await p.goto(new URL(`?online&rev=${sha}`, site).href);
      assert((await (await bundle).text()).includes(sha));
      if (pointer) await mixed(p);
      else await keyboard(p);
      return p;
    }),
  );
  const [host, ...guests] = pages;
  await explore(host, pointer);
  if (pointer) await hostButton(host).click();
  else await rapidHost(host);
  const status = host.locator("#raceRoom output[aria-live=polite]");
  await status.filter({ hasText: "Share code" }).waitFor();
  const invite = (await status.innerText()).split(" ")[2];
  assert(/^[A-Z]{6}$/.test(invite));
  await expect(button(host, "Settings")).toBeFocused();
  await reach(host, host.locator("#startRoom"));
  await host.keyboard.press("Escape");
  await expect(button(host, "Stay")).toBeFocused();
  await host.keyboard.press("Enter");
  await expect(host.locator("#startRoom")).toBeFocused();
  await Promise.all(
    guests.map(async (guest) => {
      await guest.keyboard.press("Control+a");
      await guest.keyboard.type(invite);
      if (pointer) await button(guest, "Join").click();
      else await guest.keyboard.press("Enter");
      assert.equal(await guest.evaluate(() => window.joinAttempts), 2);
    }),
  );
  await Promise.all(pages.map((page) => page.locator("time").filter({ hasText: /^↑/ }).waitFor()));
  // One confirmed departure ends this session. Everyone must be able
  // to reach both choices first, then return via the normal closed-room link.
  await Promise.all(pages.map(confirmExit));
  if (pointer) {
    await host.keyboard.press("Shift+Tab");
    await switchAway(host, button(host, "Leave room"), "Shift+Tab");
    await expect(button(host, "Stay")).toBeFocused();
  }
  await Promise.all(guests.map((guest) => guest.keyboard.press("Escape")));
  if (pointer) await button(host, "Leave room").click();
  else await host.keyboard.press("Enter");
  await expect(hostButton(host)).toBeFocused({ timeout: 15000 });
  await Promise.all(
    guests.map(async (guest) => {
      await expect(guest.locator("#raceRoom output[aria-live=polite]")).toContainText(
        "P1 closed the room",
      );
      await reach(guest, guest.getByRole("link", { name: "Home", exact: true }));
      await guest.keyboard.press("Enter");
      await expect(hostButton(guest)).toBeFocused({ timeout: 15000 });
    }),
  );
  assert.deepEqual(errors, []);
  await Promise.all(pages.map((page) => page.close()));
  console.log(
    "H27",
    sha,
    pointer ? "pointer + keys" : "keyboard",
    "six users entered, edited, joined and left",
  );
}

try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  await match(sha, false);
  await match(sha, true);
} finally {
  await browser.close();
  await server?.close();
}

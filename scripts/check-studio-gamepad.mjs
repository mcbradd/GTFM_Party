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
const buttons = { a: 0, b: 1, x: 2, y: 3, menu: 9, up: 12, down: 13, left: 14, right: 15 };
const button = (p, name) => p.getByRole("button", { name, exact: true });
const hostButton = (p) => button(p, "Host a match");
const prompt = (p) => p.locator(".padPrompt:visible");
const code = (p) => p.getByLabel("Room code", { exact: true });

// The only substitution is the browser's standard controller sample.
// Menus, focus, room admission and server traffic use the ordinary game.
function hardware() {
  const pad = {
    index: 0,
    id: "Standard test pad",
    mapping: "standard",
    connected: false,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  };
  Object.defineProperty(navigator, "getGamepads", { value: () => [pad.connected ? pad : null] });
  window.sample = async ({ held = [], axes = [0, 0], connected = true, frames = 2 }) => {
    pad.connected = connected;
    pad.axes = [...axes, 0, 0];
    pad.buttons.forEach((button, i) => {
      button.pressed = held.includes(i);
      button.value = Number(button.pressed);
    });
    for (let i = 0; i < frames; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
  };
}
const sample = (page, options = {}) => page.evaluate((o) => window.sample(o), options);
async function press(page, key) {
  await sample(page, { held: [buttons[key]] });
  await sample(page);
}
async function reach(page, target, direction = "down") {
  await target.waitFor();
  for (let i = 0; i < 36; i++) {
    if (await target.evaluate((e) => e === document.activeElement)) {
      await expect(target).toBeInViewport();
      return;
    }
    await press(page, direction);
  }
  assert.fail(`Gamepad cannot reach ${target}`);
}
async function enter(page, word, digits = false) {
  const keys = digits ? "0123456789" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const cols = digits ? 5 : 6;
  for (const letter of word) {
    const from = keys.indexOf(await page.locator("#padKeys :focus").textContent());
    const to = keys.indexOf(letter);
    assert(from >= 0 && to >= 0);
    const dx = (to % cols) - (from % cols);
    const dy = Math.floor(to / cols) - Math.floor(from / cols);
    for (let i = 0; i < Math.abs(dx); i++) await press(page, dx > 0 ? "right" : "left");
    for (let i = 0; i < Math.abs(dy); i++) await press(page, dy > 0 ? "down" : "up");
    assert.equal(await page.locator("#padKeys :focus").textContent(), letter);
    await press(page, "a");
  }
}
async function navigate(page, target) {
  await sample(page, { held: [buttons.a] }).catch((error) => {
    if (!error.message.includes("Execution context was destroyed")) throw error;
  });
  await target.waitFor();
  await sample(page);
}
async function testMenus(p) {
  const dev = p.locator("#devPanel summary");
  await reach(p, dev, "up");
  await sample(p, { held: [buttons.a], frames: 6 });
  await expect(p.locator("#devPanel[open]")).toBeVisible();
  await sample(p);
  await press(p, "down");
  await press(p, "right");
  await expect(p.locator("#itemSharing")).toHaveValue("creator");
  await press(p, "down");
  const seed = p.getByRole("spinbutton", { name: "Map seed" });
  await expect(seed).toBeFocused();
  await press(p, "a");
  await enter(p, "10", true);
  await press(p, "x");
  await press(p, "y");
  await expect(seed).toHaveValue("1");
  await press(p, "down");
  await press(p, "a");
  await expect(p.getByRole("checkbox", { name: "Lock seed" })).toBeChecked();
  await press(p, "b");
  await expect(dev).toBeFocused();
  await press(p, "up");
  await press(p, "a");
  const size = p.getByLabel("Menu text size");
  await expect(size).toBeFocused();
  await press(p, "right");
  await expect(size).toHaveValue("125");
  await reach(p, button(p, "Restore defaults"));
  await press(p, "a");
  await expect(button(p, "Back")).toBeFocused();
  await press(p, "b");
  await expect(button(p, "Restore defaults")).toBeFocused();
  await reach(p, button(p, "Apply"));
  await press(p, "a");
  await expect(button(p, "Settings")).toBeFocused();
  await expect(p.locator("html")).toHaveCSS("--menu-scale", "1.25");
  await reach(p, p.getByRole("link", { name: "Fieldbook", exact: true }));
  const menu = p.getByRole("link", { name: "Main menu", exact: true });
  await navigate(p, menu);
  await expect(menu).toBeFocused();
  await navigate(p, hostButton(p));
  await expect(hostButton(p)).toBeFocused();
}

async function join(page, invite) {
  await reach(page, code(page));
  await press(page, "a");
  const keys = page.locator("#padKeys button");
  assert.equal(await keys.count(), 39);
  assert(
    await keys.evaluateAll((items) =>
      items.every((item) => {
        const box = item.getBoundingClientRect();
        return box.width >= 44 && box.height >= 44;
      }),
    ),
  );
  await enter(page, "X");
  await press(page, "b");
  await expect(code(page)).toHaveValue("");
  await press(page, "a");
  await enter(page, "A");
  await sample(page, { connected: false });
  await expect(prompt(page)).toHaveCount(0);
  await sample(page, { held: [buttons.y], frames: 5 });
  await expect(page.locator("#padKeys")).toBeVisible();
  await sample(page);
  await press(page, "y");
  await expect(code(page)).toHaveValue("A");
  await press(page, "down");
  await press(page, "a");
  await expect(page.locator("#roomHelp[aria-live=polite]")).toContainText("six letters");
  await expect(code(page)).toBeFocused();
  await press(page, "a");
  await press(page, "x");
  await enter(page, invite);
  await press(page, "y");
  await press(page, "down");
  await expect(button(page, "Join")).toBeFocused();
  await press(page, "a");
}

try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const pages = await Promise.all(
    Array.from({ length: 6 }, async () => {
      const p = await browser.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(10000);
      await p.addInitScript(hardware);
      const bundle = p.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
      await p.goto(new URL(`?online&rev=${sha}`, site).href);
      assert((await (await bundle).text()).includes(sha));
      await expect(hostButton(p)).toBeFocused();
      await sample(p, { held: [buttons.a], frames: 5 });
      await expect(prompt(p)).toContainText("A");
      await expect(hostButton(p)).toBeFocused();
      await sample(p, { axes: [0.11, -0.12], frames: 4 });
      await expect(hostButton(p)).toBeFocused();
      await sample(p, { axes: [0, -0.95], frames: 5 });
      const quick = p.getByRole("link", { name: "Make & Race", exact: true });
      await expect(quick).toBeFocused();
      await sample(p);
      await press(p, "up");
      await expect(p.locator("#devPanel summary")).toBeFocused();
      await sample(p);
      await press(p, "down");
      await expect(quick).toBeFocused();
      await press(p, "down");
      await expect(hostButton(p)).toBeFocused();
      return p;
    }),
  );
  const [host, ...guests] = pages;
  await testMenus(host);
  await press(host, "a");
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor({ timeout: 25000 });
  const invite = (await output.textContent()).split(" ")[2];
  assert(/^[A-Z]{6}$/.test(invite));
  await press(host, "b");
  await expect(button(host, "Stay")).toBeFocused();
  await press(host, "b");
  await expect(button(host, "Settings")).toBeFocused();
  await Promise.all(guests.map((p) => join(p, invite)));
  const seats = await Promise.all(
    pages.map(async (p) => {
      await p.locator("time").filter({ hasText: /^↑/ }).waitFor({ timeout: 30000 });
      assert.equal(await p.innerText("#inspectTerrain"), "Seed 1");
      await expect(prompt(p)).toHaveCount(0);
      return (await p.innerText("h1")).split(" · ").at(-1);
    }),
  );
  assert.deepEqual(seats.toSorted(), ["P1", "P2", "P3", "P4", "P5", "P6"]);
  await Promise.all(
    pages.map(async (p) => {
      await sample(p, { held: [buttons.menu], frames: 5 });
      await expect(button(p, "Stay")).toBeFocused();
      await sample(p);
      await press(p, "down");
      await expect(button(p, "Leave room")).toBeFocused();
      await press(p, "menu");
      await expect(p.locator("#roomExit")).toHaveCount(0);
    }),
  );
  await press(host, "menu");
  await expect(button(host, "Stay")).toBeFocused();
  await press(host, "down");
  await navigate(host, hostButton(host));
  await Promise.all(
    guests.map(async (p) => {
      await reach(p, p.getByRole("link", { name: "Home", exact: true }));
      await navigate(p, hostButton(p));
    }),
  );
  // Changing the prompt on pointerdown must not move the click target
  // out from under a player switching back to mouse and keyboard.
  await expect(prompt(host)).toBeVisible();
  await host.locator("#devPanel summary").click();
  await expect(host.locator("#devPanel[open]")).toBeVisible();
  await host.keyboard.press("Escape");
  await expect(prompt(host)).toHaveCount(0);
  await sample(host);
  await press(host, "up");
  await expect(button(host, "Settings")).toBeFocused();
  await expect(prompt(host)).toBeVisible();
  assert.deepEqual(errors, []);
  console.log(
    "H27",
    sha,
    "six browser-emulated standard pads, neutral wake, unplug, menu edits, independent entry and exit",
  );
} finally {
  await browser.close();
  await server?.close();
}

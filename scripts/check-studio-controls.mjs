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
const key = "gtfm.preferences.1";
const errors = [];
try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const p = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true });
  // Force a readable response body on each reload instead of a cached 304.
  await p.route("**/assets/party-*.js", (route) => route.continue());
  p.on("pageerror", (e) => errors.push(e.message));
  const open = async () => {
    const loaded = p.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await p.goto(new URL(`?online&rev=${sha}`, site).href);
    assert((await (await loaded).text()).includes(sha));
    await settings();
  };
  const settings = () => p.locator("#homeSettings").tap();
  const dialog = p.locator("#displaySettings");
  const label = (name) => dialog.getByRole("combobox", { name, exact: true });
  const button = (name) => dialog.getByRole("button", { name, exact: true });
  const saved = () => p.evaluate((k) => localStorage.getItem(k), key);
  const finish = async (name) => {
    await button(name).click();
    await expect(dialog).toHaveCount(0);
  };
  const action = label("Race command");
  const binding = label("Shortcut key");
  const mirror = label("Movement thumb");
  const scale = label("Touch size");
  const shortcuts = dialog.getByRole("checkbox", {
    name: "Letter and number shortcuts",
    exact: true,
  });
  const prompt = dialog.locator(".controlPrompt");
  const trial = button("Test keys");
  await open();
  await expect(action).toBeVisible({ timeout: 2000 });
  const initial = await saved();
  await label("Menu text size").selectOption("150");
  await action.selectOption("jump");
  await binding.selectOption("g");
  await expect(prompt).toContainText("G / ↑ / Space");
  await mirror.selectOption("right");
  await scale.selectOption("1.5");
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    await p.setViewportSize(viewport);
    for (const locator of [
      action,
      binding,
      mirror,
      scale,
      shortcuts,
      trial,
      button("Restore controls"),
      button("Apply"),
      button("Cancel"),
    ]) {
      await locator.scrollIntoViewIfNeeded();
      const box = await locator.boundingBox();
      assert(box.width >= 44 && box.height >= 44, `Undersized ${locator}`);
      await expect(locator).toBeInViewport({ ratio: 1 });
      await locator.click({ trial: true });
    }
    assert(
      await dialog.locator(".settingFields").evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await p.setViewportSize({ width: 320, height: 568 });
  await finish("Cancel");
  assert.equal(await saved(), initial);
  await settings();
  await action.selectOption("jump");
  await expect(binding).toHaveValue("w");
  for (const reserved of ["0", "i", "j", "k", "l", "Enter", "Escape", "Tab"])
    await expect(binding.locator(`option[value="${reserved}"]`)).toHaveCount(0);
  await binding.selectOption("a");
  await expect(button("Apply")).toBeDisabled();
  await button("Keep keys").click();
  await expect(binding).toHaveValue("w");
  await binding.selectOption("a");
  await button("Swap keys").click();
  await trial.click();
  await p.keyboard.press("w");
  await expect(prompt).toContainText("Move left");
  await p.keyboard.press("a");
  await expect(prompt).toContainText("Jump");
  await shortcuts.uncheck();
  await trial.click();
  await p.keyboard.press("a");
  await expect(prompt).toContainText("off");
  await p.keyboard.press("ArrowUp");
  await expect(prompt).toContainText("Jump");
  await mirror.selectOption("right");
  await scale.selectOption("1.25");
  await finish("Apply");
  const applied = JSON.parse(await saved());
  assert.deepEqual(applied.bindings, { "keyboard.run.left": "w", "keyboard.run.jump": "a" });
  assert.deepEqual(applied.touchLayout, { mirrored: true, scale: 1.25 });
  assert.equal(applied.shortcuts, false);
  await open();
  await action.selectOption("jump");
  await expect(binding).toHaveValue("a");
  await expect(mirror).toHaveValue("right");
  await expect(scale).toHaveValue("1.25");
  await expect(shortcuts).not.toBeChecked();
  await button("Restore controls").click();
  await button("Back").click();
  await expect(binding).toHaveValue("a");
  await trial.click();
  await p.keyboard.down("ArrowUp");
  await trial.blur();
  await button("Restore controls").click();
  await button("Restore").click();
  await expect(binding).toHaveValue("w");
  await finish("Apply");
  await p.keyboard.up("ArrowUp");
  const reset = JSON.parse(await saved());
  assert.deepEqual(reset.bindings, {});
  assert.deepEqual(reset.touchLayout, { mirrored: false, scale: 1 });
  assert.equal(reset.shortcuts, true);
  await p.evaluate(
    ([k, raw]) => localStorage.setItem(k, raw),
    [key, JSON.stringify({ ...reset, bindings: { "keyboard.run.jump": "j" } })],
  );
  await open();
  await expect(dialog.locator(".controlNotice")).toContainText("default");
  await action.selectOption("jump");
  await expect(binding).toHaveValue("w");
  await finish("Cancel");
  await p.evaluate((k) => localStorage.setItem(k, "{"), key);
  await open();
  await expect(dialog.locator("#displayStatus")).toContainText("session");
  await action.selectOption("jump");
  await binding.selectOption("g");
  await button("Apply").click();
  await finish("Close");
  assert.equal(await saved(), "{");
  await settings();
  await action.selectOption("jump");
  await expect(binding).toHaveValue("g");
  await finish("Cancel");
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("denied");
      },
    }),
  );
  await open();
  await mirror.selectOption("right");
  await button("Apply").click();
  await expect(dialog.locator("#displayStatus")).toContainText("session");
  await finish("Close");
  await settings();
  await expect(mirror).toHaveValue("right");
  await finish("Cancel");
  assert.deepEqual(errors, []);
  console.log(
    "H15a",
    sha,
    "remap, conflicts, shortcuts, touch layout, 150% type, reload, held restore and denied storage",
  );
} finally {
  await browser.close();
  await server?.close();
}

import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { createServer } from "vite";

// Isolate the H14 menu from room admission. Use the real H12 singleton, lobby
// styles and start selector. The public root and six clients need a separate run.
const server = await createServer({
  server: {
    host: "127.0.0.1",
    port: Number(process.env.DISPLAY_PORT ?? 5185),
    strictPort: true,
    hmr: false,
  },
  preview: { port: Number(process.env.PREVIEW_PORT ?? 4185) },
});
await server.listen();
const browser = await chromium.launch();
const key = "gtfm.preferences.1";
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/display-check", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html>
      <meta name="viewport" content="width=device-width">
      <button id="homeSettings">Settings</button>`,
    }),
  );
  const open = page.getByRole("button", { name: "Settings", exact: true });
  const dialog = page.getByRole("dialog", { name: "Settings", exact: true });
  const size = page.getByLabel("Menu text size");
  const contrast = page.getByLabel("High contrast");
  const motion = page.getByLabel("Reduced motion");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const raw = () => page.evaluate((name) => localStorage.getItem(name), key);
  const styles = async (scale, high, reduced) => {
    const root = page.locator("html");
    await expect(root).toHaveCSS("--menu-scale", scale);
    await expect
      .poll(() =>
        root.evaluate((el) => [
          el.hasAttribute("data-high-contrast"),
          el.hasAttribute("data-reduced-motion"),
        ]),
      )
      .toEqual([high, reduced]);
  };
  const load = async (mode = "") => {
    await page.goto(new URL("display-check", server.resolvedUrls.local[0]).href);
    await page.evaluate(
      async ({ mode, key }) => {
        if (mode === "denied")
          Object.defineProperty(window, "localStorage", {
            get() {
              throw Error("blocked");
            },
          });
        if (mode === "full")
          Storage.prototype.setItem = () => {
            throw Error("quota");
          };
        if (mode === "corrupt") localStorage.setItem(key, "{");
        await import("./src/games/edition/party.css");
        const { landscapePrompt } = await import("./src/games/edition/landscape.ts");
        landscapePrompt(
          () => {},
          ".play-surface, #raceRoom",
          "#raceRoom button, #go, canvas",
          false,
        );
        const { preferences } = await import("./src/ui/settings/store.ts");
        if (mode === "seed") {
          preferences.preview({
            music: 0.25,
            mute: true,
            presentation: "Chibinauts",
            textSize: 115,
          });
          preferences.apply();
          preferences.preview({ captions: false });
        }
        const { applyDisplaySettings, openDisplaySettings } = await import(
          "./src/ui/settings/display.ts"
        );
        applyDisplaySettings();
        const trigger = document.getElementById("homeSettings");
        trigger.onclick = () => openDisplaySettings(trigger);
      },
      { mode, key },
    );
  };
  const closed = async () => {
    await expect(page.locator("dialog")).toHaveCount(0);
    await expect(open).toBeFocused();
    assert.equal(await page.evaluate(() => document.fullscreenElement === null), true);
  };
  await load("seed");
  const initial = await raw();
  await styles("1.15", false, false);
  await open.tap();
  await expect(dialog).toBeVisible();
  await expect(size).toBeFocused();
  const flag = dialog.locator("#displayTitle span");
  await expect(flag).toHaveCSS("animation-name", "displayFlag");
  await size.selectOption({ label: "150%" });
  await contrast.selectOption({ label: "On" });
  await motion.selectOption({ label: "On" });
  await styles("1.5", true, true);
  await expect(flag).toBeVisible();
  await expect(flag).toHaveCSS("animation-name", "none");
  await expect(dialog).toHaveCSS("font-size", "24px");
  await expect(dialog).toHaveCSS("color", "rgb(0, 0, 0)");
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(viewport);
    assert.equal(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth), true);
    for (const control of await dialog.locator("button:visible, select").all()) {
      const rect = await control.boundingBox();
      assert.ok(rect.width >= 44 && rect.height >= 44, JSON.stringify(rect));
      await control.click({ trial: true });
    }
  }
  assert.equal(await raw(), initial);
  await page.keyboard.press("Escape");
  await closed();
  await styles("1.15", false, false);
  await page.emulateMedia({ reducedMotion: "reduce", contrast: "more" });
  await styles("1.15", true, true);
  await open.press("Enter");
  await size.selectOption({ label: "125%" });
  await motion.selectOption({ label: "Off" });
  await contrast.selectOption({ label: "Off" });
  await button("Apply").click();
  await closed();
  assert.equal(
    await page.evaluate(async () => {
      const { preferences } = await import("./src/ui/settings/store.ts");
      return preferences.draft.captions;
    }),
    false,
  );
  await load();
  await styles("1.25", false, false);
  assert.deepEqual(JSON.parse(await raw()), {
    ...JSON.parse(initial),
    textSize: 125,
    contrast: false,
    reducedMotion: false,
  });
  await open.click();
  const reset = button("Restore defaults");
  await reset.click();
  await page.keyboard.press("Escape");
  await expect(reset).toBeFocused();
  await styles("1.25", false, false);
  await reset.click();
  await button("Restore").click();
  await styles("1", true, true);
  await button("Cancel").click();
  await closed();
  await styles("1.25", false, false);
  await open.click();
  await reset.click();
  await button("Restore").click();
  await button("Apply").click();
  await closed();
  assert.deepEqual(JSON.parse(await raw()), {
    ...JSON.parse(initial),
    textSize: 100,
    presentation: "GTFM_Party",
  });
  for (const mode of ["full", "denied", "corrupt"]) {
    await load(mode);
    await open.click();
    await reset.click();
    await button("Restore").click();
    await size.selectOption({ label: "150%" });
    await button("Apply").click();
    await expect(dialog.getByText(/session/i)).toBeVisible();
    await button("Close").click();
    await closed();
    await open.click();
    await expect(size.locator("option:checked")).toHaveText("150%");
    await styles("1.5", true, true);
    await expect(flag).toBeVisible();
    await expect(flag).toHaveCSS("animation-name", "none");
    await expect(dialog).toHaveCSS("font-size", "24px");
    await expect(dialog).toHaveCSS("color", "rgb(0, 0, 0)");
    await button("Cancel").click();
    await closed();
    if (mode === "corrupt") assert.equal(await raw(), "{");
  }
  assert.deepEqual(errors, []);
  console.log(
    "H14 menu: preview, OS overrides, layout, cancel, focus, defaults, persistence and session fallback passed",
  );
} finally {
  await browser.close();
  await server.close();
}

import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("renders the released scene and toggles audio", async ({ page, request }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const build = JSON.parse(readFileSync("dist/build.json", "utf8"));
  const query = `?release=${encodeURIComponent(build.time)}`;
  expect(await (await request.get(`build.json${query}`)).json()).toEqual(build);
  await page.goto(`./${query}`);
  await expect(page.locator("body")).toHaveAttribute("data-scene", "ready");
  await expect(page).toHaveTitle("GTFM_Party");
  await expect(page.locator("header span")).toHaveText("GTFM_Party • PREVIEW");
  await expect(page.getByRole("heading")).toHaveText("GTFM_Party");
  await expect(page.locator("#version")).toHaveText(`v${build.version} / ${build.sha.slice(0, 7)}`);
  await expect(page.locator("time")).toHaveAttribute("datetime", build.time);
  expect(build.version).toMatch(/^\d+\.\d+\.\d+\+(?:local|\d+)\.\d+$/);
  const zone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const locale = await page.evaluate(() => navigator.language);
  const local = new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "long",
    timeZone: zone,
  }).format(new Date(build.time));
  await expect(page.locator("time")).toHaveText(`BUILT ${local}`);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator("canvas")).toBeVisible();
  const rendered = () =>
    page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      return new Set(new Uint32Array(pixels.buffer)).size > 32;
    });
  await expect.poll(rendered).toBe(true);
  await page.screenshot({ path: info.outputPath("title.png") });
  const sound = page.locator("#sound");
  await expect(sound).toHaveAccessibleName("SOUND OFF");
  await page.setViewportSize({ width: 844, height: 390 });
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 844, height: 390 });
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("canvas")).toHaveAttribute(
    "width",
    String(Math.round((320 * 844) / 390)),
  );
  await expect.poll(rendered).toBe(true);
  await expect(page.locator("time")).toBeInViewport({ ratio: 1 });
  expect(errors).toEqual([]);
});

for (const [locale, timezoneId] of [
  ["en-US", "America/Los_Angeles"],
  ["en-GB", "Asia/Kolkata"],
]) {
  test.describe(timezoneId, () => {
    test.use({ locale, timezoneId });
    test("build time follows the viewer's local timezone", async ({ page }, info) => {
      const build = JSON.parse(readFileSync("dist/build.json", "utf8"));
      await page.setViewportSize({ width: 667, height: 375 });
      await page.goto(`./?release=${encodeURIComponent(build.time)}`);
      const expected = new Intl.DateTimeFormat(locale, {
        timeZone: timezoneId,
        dateStyle: "short",
        timeStyle: "long",
      }).format(new Date(build.time));
      await expect(page.locator("time")).toHaveText(`BUILT ${expected}`);
      await expect(page.locator("time")).toHaveAttribute("datetime", build.time);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("time")).toBeInViewport({ ratio: 1 });
      await expect(page.locator("#version")).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: info.outputPath("local-build.png") });
    });
  });
}

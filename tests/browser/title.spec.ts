import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("renders the released scene and toggles audio", async ({ page, request }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const build = JSON.parse(readFileSync("dist/build.json", "utf8"));
  const query = `?release=${encodeURIComponent(build.time)}`;
  expect(await (await request.get(`build.json${query}`)).json()).toEqual(build);
  await page.goto(`./${query}&classic`);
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
  async function checkTitle() {
    const viewport = page.viewportSize();
    if (!viewport) throw Error("A fixed viewport is required");
    const { width, height } = viewport;
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute("height", "720");
    await expect(canvas).toHaveAttribute("width", String(Math.round((720 * width) / height)));
    expect(await canvas.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    await expect
      .poll(() =>
        canvas.evaluate((el: HTMLCanvasElement) => {
          const ctx = el.getContext("2d");
          if (!ctx) return false;
          const pixels = ctx.getImageData(0, 0, el.width, el.height).data;
          return new Set(new Uint32Array(pixels.buffer)).size > 32;
        }),
      )
      .toBe(true);
    // The portrait rotation prompt covers the menu until the screen turns.
    // Measure real letters and button edges so overflow clipping cannot pass.
    if (width < height) await expect(page.locator("#rotate")).toBeInViewport({ ratio: 1 });
    else await expect(page.locator("#rotate")).toBeHidden();
    const clipped = await page.evaluate(() => {
      const failures: string[] = [];
      function check(name: string, box: DOMRect) {
        if (
          box.width <= 0 ||
          box.height <= 0 ||
          box.left < 0 ||
          box.right > innerWidth ||
          box.top < 0 ||
          box.bottom > innerHeight
        )
          failures.push(name);
      }
      for (const name of ["h1", "h1 em"]) {
        const range = document.createRange();
        const text = document.querySelector(name)?.firstChild;
        if (!text) throw Error(name);
        range.selectNodeContents(text);
        check(name, range.getBoundingClientRect());
      }
      for (const name of [
        "#solo",
        "#host",
        "#join",
        "#watch",
        "#rules",
        "#sound",
        "#version",
        "time",
      ]) {
        const el = document.querySelector(name);
        if (!el) throw Error(name);
        const box = el.getBoundingClientRect();
        check(name, box);
        if (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight)
          failures.push(`${name} text`);
        if (
          innerWidth > innerHeight &&
          !el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
        )
          failures.push(`${name} covered`);
      }
      return failures;
    });
    expect(clipped).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await checkTitle();
  await page.screenshot({ path: info.outputPath("title.png") });
  const sound = page.locator("#sound");
  await expect(sound).toHaveAccessibleName("SOUND OFF");
  for (const [width, height, pressed] of [
    [844, 390, true],
    [667, 375, false],
  ] as const) {
    await page.setViewportSize({ width, height });
    await checkTitle();
    await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", String(pressed));
    await expect(page.locator("time")).toBeInViewport({ ratio: 1 });
  }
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
      await page.goto(`./?classic&release=${encodeURIComponent(build.time)}`);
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

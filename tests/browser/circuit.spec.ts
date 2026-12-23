import { expect, test } from "@playwright/test";

for (const mode of ["Solo", "Watch"]) {
  test(`${mode} through six turns and home`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const original = window.setInterval.bind(window);
      window.setInterval = ((fn: TimerHandler, ms: number, ...args: unknown[]) =>
        original(fn, ms === 100 ? 4 : ms, ...args)) as typeof window.setInterval;
    });
    await page.goto("./?classic");
    if (info.project.name === "phone") {
      await expect(page.locator("#rotate")).toBeVisible();
      await page.setViewportSize({ width: 640, height: 360 });
    }
    await page.getByRole("button", { name: mode, exact: true }).click();
    await expect(page.locator("#course")).toBeVisible();
    await expect(page.locator("body")).toHaveAttribute("data-phase", "final", { timeout: 22000 });
    await expect(page.locator("#panel")).toBeVisible();
    await page.screenshot({ path: info.outputPath("final.png") });
    await page.locator("#home").click();
    await expect(page.getByRole("button", { name: "Host", exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
test("maker rejects an adjacent exit and survives rotation", async ({ page }, info) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("./?classic");
  await page.locator("#solo").click();
  await expect(page.locator("body")).toHaveAttribute("data-phase", "build");
  const rect = await page.locator("#course").boundingBox();
  if (!rect) throw Error("missing course");
  expect(rect.width / 13).toBeGreaterThanOrEqual(24);
  const tap = async (cell: number) =>
    page.mouse.click(
      rect.x + (((cell % 13) + 0.5) * rect.width) / 13,
      rect.y + ((Math.floor(cell / 13) + 0.5) * rect.height) / 7,
    );
  await tap(0);
  await tap(0);
  await expect(page.locator("#notice")).not.toBeEmpty();
  await tap(90);
  await page.setViewportSize({ width: 360, height: 640 });
  await expect(page.locator("#rotate")).toBeVisible();
  await page.setViewportSize({ width: 640, height: 360 });
  await expect(page.locator("#editor input").first()).toBeVisible();
  await page.screenshot({ path: info.outputPath("maker.png") });
  await page.locator("#home").click();
  await expect(page.locator("#game")).toHaveCount(0);
});
test("holding right can finish and input releases for the next phase", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("./?classic");
  await page.locator("#solo").click();
  await page.waitForSelector('body[data-phase="build"]');
  const box = await page.locator("#course").boundingBox();
  if (!box) throw Error("No course");
  for (const x of [0, 6])
    await page.mouse.click(box.x + (box.width * (x + 0.5)) / 13, box.y + box.height / 14);
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await page.waitForSelector('body[data-phase="race"]');
  await page.keyboard.down("ArrowRight");
  await expect(page.locator("#scores .local")).toContainText("✓");
  await page.keyboard.up("ArrowRight");
});
test("rules teach the maker risk and return to title", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("./?classic");
  await page.getByRole("button", { name: "How to play" }).click();
  const rules = page.locator("#lobby p").filter({ hasText: "Score" });
  await expect(rules).toBeVisible();
  await expect(rules).toContainText("+1 per player behind, including misses");
  await expect(rules).toContainText("Ties give no extra points");
  await expect(rules).toContainText("Maker gets +1 more for finishing or −5 for missing");
  await page.locator("#back").click();
  await expect(page.locator("#solo")).toBeVisible();
});

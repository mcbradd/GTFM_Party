import { expect, test } from "@playwright/test";

test("Solo preserves a bridge through cancel, edit and a supported jump", async ({
  page,
}, info) => {
  // Drive the real animation loop and keyboard at reproducible frame boundaries.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(60_000);
  await page.goto("./?solo");
  const viewport = page.viewportSize();
  if (viewport && viewport.height > viewport.width) {
    const rotate = page.getByRole("dialog", { name: "Rotate your device" });
    await expect(rotate).toBeVisible();
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
    await expect(rotate).toBeHidden();
  }
  const field = page.getByRole("combobox", { name: "Create an object" });
  const status = page.locator("main").getByRole("status");
  const canvas = page.locator('canvas[aria-label^="Cross the river"]');
  const undo = page.getByRole("button", { name: "Undo" });
  await expect(status).toContainText("Up jumps · Down drops");
  const box = await canvas.boundingBox();
  if (!box) throw Error("River is missing");
  const click = (x: number, y: number) =>
    canvas.click({ position: { x: (x * box.width) / 1000, y: (y * box.height) / 480 } });

  await field.fill("plank");
  await field.press("Enter");
  await click(503, 180);
  await page.clock.runFor(1200);
  await expect(undo).toBeEnabled();
  await click(503, 312);
  await expect(field).toHaveValue("plank");
  await expect(field).toBeFocused();
  await page.keyboard.type("floating zzzyyy log");
  await field.press("Enter");
  await expect(status).toContainText("I don’t know “zzzyyy”");
  await expect(field).toHaveValue("floating zzzyyy log");
  await expect(field).toBeFocused();
  await field.press("Escape");
  await expect(undo).toBeEnabled();
  await click(503, 312);
  await expect(field).toHaveValue("plank");
  await field.fill("heavy plank");
  await field.press("Enter");
  await expect(field).toHaveValue("");
  await click(503, 312);
  await expect(field).toHaveValue("heavy plank");
  await page.screenshot({ path: info.outputPath("edit-bridge.png") });
  await field.press("Escape");
  const delivered = page.getByRole("button", { name: /Delivered!/ });
  await page.keyboard.down("ArrowRight");
  try {
    // Walking alone cannot step up onto the 16 px lip.
    await page.clock.runFor(1220);
    await expect(status).toContainText("Back on the bank");
    await expect(delivered).toBeHidden();
    // Keep running after respawn. Jump from the bank and tap Down midair.
    await page.clock.runFor(365);
    await page.keyboard.press("ArrowUp");
    await page.clock.runFor(80);
    await page.keyboard.press("ArrowDown");
    await page.clock.runFor(2800);
    await expect(delivered).toBeVisible();
    await expect(status).toContainText("You made it!");
  } finally {
    await page.keyboard.up("ArrowRight");
  }
  await delivered.click();
  await page.clock.runFor(50);
  await expect(delivered).toBeHidden();
  await expect(undo).toBeDisabled();
});

test("the original invitation still opens Classic", async ({ page }) => {
  await page.goto("./?game=classic");
  await expect(page.getByRole("button", { name: "Solo" })).toBeVisible();
});

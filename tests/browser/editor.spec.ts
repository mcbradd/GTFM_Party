import { expect, test } from "@playwright/test";

test("builds a course with typed words and touch shortcuts", async ({ page }, info) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("./?classic");
  await page.getByRole("button", { name: "Solo", exact: true }).click();
  const editor = page.locator("#editor");
  const course = page.locator("#course");
  const tap = async (cell: number) => {
    const bounds = await course.boundingBox();
    if (!bounds) throw new Error("The course is not visible");
    const x = bounds.x + (((cell % 13) + 0.5) / 13) * bounds.width;
    const y = bounds.y + ((Math.floor(cell / 13) + 0.5) / 7) * bounds.height;
    if (info.project.use.hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };

  await expect(editor).toContainText("Tap a floor tile for the entry");
  await tap(0);
  await expect(editor).toContainText("Tap a distant floor tile for the exit");
  await tap(90);

  const words = editor.getByRole("textbox", { name: "Stamp words" });
  await words.fill("purple moon");
  await words.press("Enter");
  await expect(editor).toContainText("Use an object and an optional modifier");
  await tap(1);
  await expect(editor).toContainText("5 classes left");
  await words.fill(" Frozen  Rock ");
  await words.press("Enter");
  await expect(words).not.toBeFocused();
  await expect(editor).toContainText("Slides runners");
  await tap(1);
  await expect(editor).toContainText("3 classes left");

  await editor.getByRole("combobox", { name: "Modifier" }).selectOption("bouncy");
  await editor.getByRole("combobox", { name: "Object" }).selectOption("star");
  await expect(words).toHaveValue("bouncy star");
  await expect(editor).toContainText("Launches runners");
  await tap(2);
  await expect(editor).toContainText("2 classes left");
  await editor.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(editor).toContainText("3 classes left");
  await expect(editor.locator('option[value="spring"]')).toBeEnabled();
  await expect(editor.locator('option[value="tree"]')).toBeDisabled();
  await expect(editor.locator('option[value="frozen"]')).toBeDisabled();
  await words.fill("crate");
  await tap(3);
  await expect(editor).toContainText("Class reserved or used");
  await expect(editor).toContainText("3 classes left");
  await page.screenshot({ path: info.outputPath("editor.png") });
  await editor.getByRole("button", { name: "Go", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-phase", /^(ready|race)$/);
  await expect(words).toBeHidden();
});

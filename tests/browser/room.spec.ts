import { expect, test } from "@playwright/test";

test("H06 keeps room corrections interactive and requests fullscreen only on play", async ({
  page,
}) => {
  // Count attempts even if the browser would refuse fullscreen in this environment.
  await page.addInitScript(() => {
    Object.defineProperty(document, "fullscreenEnabled", { value: true });
    Element.prototype.requestFullscreen = async () => {
      document.documentElement.dataset.fullscreenAttempt = "yes";
    };
  });
  await page.goto("./");
  const code = page.getByLabel("Room code", { exact: true });
  const mode = page.getByLabel("Room type", { exact: true });
  const root = page.locator("html");
  for (const room of ["race", "quick", "estuary"]) {
    await mode.selectOption(room);
    await code.fill("aßcde");
    await code.press("Enter");
    await expect(code).toHaveAttribute("aria-invalid", "true");
    await expect(code).toHaveValue("aßcde");
    await expect(code).toBeFocused();
    await expect(root).not.toHaveAttribute("data-fullscreen-attempt", "yes");
  }
  await page.getByRole("button", { name: "Demo", exact: true }).click();
  await expect(page.locator("#raceRoom")).toBeHidden();
  await expect(root).toHaveAttribute("data-fullscreen-attempt", "yes");
});

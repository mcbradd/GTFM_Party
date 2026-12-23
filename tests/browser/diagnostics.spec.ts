import { expect, test } from "@playwright/test";

for (const timezoneId of ["America/Los_Angeles", "Asia/Tokyo"]) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId, locale: "en-US" });
    test("H16 shows this build in local time and copies a redacted snapshot", async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
          value: {
            async writeText(value: string) {
              document.body.dataset.attempt = value;
              throw new Error("Clipboard blocked");
            },
          },
        });
      });
      const build = await (await page.request.get("build.json")).json();
      await page.goto("./?dev&token=PRIVATE-TOKEN");
      const panel = page.locator("#devPanel");
      await expect(panel).toBeVisible();
      const info = panel.getByRole("region", { name: "Diagnostics" });
      await expect(info).toBeVisible();
      await expect(info).toContainText(build.version);
      await expect(info).toContainText(build.sha);
      await expect(info).toContainText("Default generation" + build.courseGeneration);
      const date = new Date(build.time).toLocaleString("en-US", {
        dateStyle: "short",
        timeStyle: "long",
        timeZone: timezoneId,
      });
      await expect(info).toContainText(date);
      await expect(info).toContainText(/Browser frames.*[\d.]+ ms.*intervals/);
      await page.getByLabel("Room code").fill("SECRET");
      await panel.locator("input[type=number]").fill("123456");
      await info.getByRole("button", { name: "Copy diagnostics" }).click();
      const fallback = info.getByLabel("Diagnostics for manual copying");
      await expect(fallback).toBeFocused();
      const copy = await fallback.inputValue();
      expect(copy).toBe(await page.locator("body").getAttribute("data-attempt"));
      expect(
        await fallback.evaluate((el: HTMLTextAreaElement) =>
          el.value.slice(el.selectionStart, el.selectionEnd),
        ),
      ).toBe(copy);
      expect(copy).toContain(build.sha);
      expect(copy).toContain("Mode · Lobby");
      expect(copy).toContain("Connection · Not connected");
      expect(copy).toContain("Geometry · Unknown");
      expect(copy).toContain("Profile · Unknown");
      expect(copy).not.toMatch(/SECRET|PRIVATE-TOKEN/);
      expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    });
  });
}

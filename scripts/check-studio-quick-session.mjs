import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const site = process.env.SITE;
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(8000);
try {
  await page.goto(new URL("?quick=!!", site).href);
  await expect(page.locator(".makerNotice")).toContainText("six-letter");
  await page.goto(new URL("?quick=1", site).href);
  const session = page.locator(".quickSession");
  if (process.env.RELEASE_SHA)
    await expect(session).toHaveAttribute("data-revision", process.env.RELEASE_SHA);
  await page.locator(".makerSolo").click();
  await expect(page.locator(".ferryMake")).toBeVisible({ timeout: 18000 });
  await page.getByRole("textbox", { name: "Your word" }).fill("spring");
  await page.locator(".ferrySpot").click();
  await page.getByRole("button", { name: "Print", exact: true }).click();
  await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeEnabled();
  await page.locator('[data-op="go"]').click();
  await expect(session).toHaveAttribute("data-phase", "run");
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(
    () => Number(document.querySelector(".quickRun canvas")?.dataset.x) > 12,
  );
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.locator("#roomExit")).toBeVisible();
  await page.getByText("Stay", { exact: true }).click();
  await page.getByRole("button", { name: "Leave", exact: true }).click();
  await page.getByText("Leave room", { exact: true }).click();
  await page.waitForURL((url) => !url.searchParams.has("quick"));
  assert.deepEqual(errors, []);
  console.log("Quick invalid invitation, Solo, spring, movement and protected exit passed");
} finally {
  await browser.close();
}

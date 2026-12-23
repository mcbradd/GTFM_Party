import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const site = new URL(process.env.SITE);
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  const script = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
  await page.goto(new URL(`?online&rev=${sha}`, site).href);
  assert((await (await script).text()).includes(sha));
  await page.getByRole("button", { name: "Host a match" }).click();
  await page.locator("#raceRoom output").filter({ hasText: "Share code" }).waitFor();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Stay" })).toBeFocused();
  // The browser restores focus before queueing close. Run the next real
  // Tab navigation before delivering that previously queued notification.
  await page.evaluate(() => {
    const dialog = document.querySelector("#roomExit");
    // Without a fresh activation the browser may put both modal dialogs
    // in a single close-watcher group. Only this dialog owns Escape.
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") window.handledHere = event.defaultPrevented;
    });
    window.lateClose = new Promise((resolve) =>
      dialog.addEventListener(
        "close",
        (e) => {
          e.stopImmediatePropagation();
          resolve(() => dialog.dispatchEvent(new Event("close")));
        },
        { once: true },
      ),
    );
  });
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => window.handledHere), true, "Escape escaped the prompt");
  const start = page.locator("#startRoom");
  for (let i = 0; i < 32 && !(await start.evaluate((e) => e === document.activeElement)); i++)
    await page.keyboard.press("Tab");
  await expect(start).toBeFocused();
  await page.evaluate(async () => (await window.lateClose)());
  await expect(start).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Stay" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(start).toBeFocused();
  await expect(page.locator("#raceRoom output")).toContainText("Share code");
  console.log("H27", sha, "late close did not steal keyboard focus from Start");
} finally {
  await browser.close();
}

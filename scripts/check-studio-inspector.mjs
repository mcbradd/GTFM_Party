import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: { host: "127.0.0.1", port: 4181, strictPort: true },
    });
const root = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const { sha } = await (await fetch(new URL("build.json", root), { cache: "no-store" })).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const browser = await chromium.launch();
try {
  for (const [action, mode] of [
    ["demo", "Demo"],
    ["solo", "Solo race"],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(5000);
    await page.goto(new URL(`?online&action=${action}`, root).href);
    await page.locator("#inspectTerrain").tap();
    const inspector = page.locator("#terrainInspector");
    await inspector.getByText("Dev panel", { exact: true }).tap();
    const details = inspector.getByRole("region", { name: "Diagnostics" });
    await details.getByText(sha, { exact: true }).waitFor();
    const text = await details.innerText();
    for (const value of [
      sha,
      mode,
      "Local",
      await page.innerText("#terrainId"),
      await page.innerText("#terrainMapSeed"),
    ]) {
      assert.ok(text.includes(value), `Missing ${value} in ${text}`);
    }
    assert.ok(
      await inspector.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Inspector overflow",
    );
    await inspector.getByRole("button", { name: "Close", exact: true }).tap();
    await page.close();
    console.log("H16", sha, mode, "pass");
  }
} finally {
  await browser.close();
  await server?.close();
}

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
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          async writeText(value) {
            document.body.dataset.attempt = value;
            if (window.allowCopy) return;
            if (!window.rejectPending) {
              return new Promise((_, reject) => {
                window.rejectPending = reject;
              });
            }
            throw Error("Permission denied");
          },
        },
      });
    });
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
    if (action === "demo") {
      const report = inspector.getByRole("button", { name: "Copy terrain report" });
      const fallback = inspector.getByLabel("Terrain report for manual copying");
      await page.locator("#inspectTerrain").tap();
      const original = await page.innerText("#terrainMapSeed");
      await report.tap();
      const next = original === "10" ? "11" : "10";
      await inspector.locator("#terrainSeedControls input[type=number]").fill(next);
      await inspector.getByRole("button", { name: "Restart demo" }).tap();
      await page.locator("#inspectTerrain").tap();
      assert.equal(await page.innerText("#terrainMapSeed"), next);
      await page.evaluate(() => window.rejectPending(Error("old invocation")));
      assert.equal(await fallback.isVisible(), false);
      await report.tap();
      await fallback.waitFor();
      const expected = await inspector
        .locator("dl")
        .first()
        .locator("dt")
        .evaluateAll((labels) =>
          labels
            .map((label) => `${label.textContent} · ${label.nextElementSibling.textContent}`)
            .join("\n"),
        );
      assert.equal(await fallback.inputValue(), expected);
      assert.equal(await page.evaluate(() => document.body.dataset.attempt), expected);
      assert.equal(
        await fallback.evaluate((el) => el.selectionEnd - el.selectionStart),
        expected.length,
      );
    }
    if (action === "solo") {
      await page.evaluate(() => {
        window.allowCopy = true;
      });
      await page.locator("#inspectTerrain").tap();
      await inspector.getByRole("button", { name: "Copy terrain report" }).tap();
      await inspector.getByRole("button", { name: "Copied", exact: true }).waitFor();
      const report = await page.evaluate(() => document.body.dataset.attempt);
      assert.equal(report.split("\n").length, 5);
      assert.ok(report.includes(await page.innerText("#terrainId")));
      await page.evaluate(() => {
        window.allowCopy = false;
        window.rejectPending = true;
      });
      await inspector.locator("#copyTerrain").tap();
      const manual = inspector.getByLabel("Terrain report for manual copying");
      await manual.waitFor();
      assert.equal(await manual.inputValue(), report);
      assert.equal(await inspector.locator("#copyTerrain").innerText(), "Copy terrain report");
      assert.match(report, /Lake width.*units\nElevation change.*units\nObstacles/);
    }
    await page.close();
    console.log("H16/H17", sha, mode, "pass");
  }
} finally {
  await browser.close();
  await server?.close();
}

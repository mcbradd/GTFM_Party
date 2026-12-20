import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

export async function verify(root) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("requestfailed", (request) => errors.push(request.url()));
    await page.goto(pathToFileURL(root + "/index.html").href);
    const first = await page.evaluate(() => window.audit.rows.find((x) => x.recognition).input);
    await page.locator("#search").fill(first);
    await page
      .locator("#list button")

      .first()
      .click();
    assert.match(await page.locator("#detail").innerText(), /Word recognition/);
    const coverage = await page.evaluate(() => {
      const d = window.audit;
      return {
        rows: d.rows.length,
        scored: d.rows.filter((r) => r.recognition).length,
        expected: d.totals.scored,
        broken: d.issues.filter((i) => i.id !== undefined && !d.rows[i.id]).length,
        empty: d.rows.filter((r) => r.name && (!r.logic || !r.simulation)).length,
      };
    });
    assert(
      coverage.rows > 0 &&
        coverage.scored === coverage.expected &&
        !coverage.broken &&
        !coverage.empty,
    );
    for (const tab of ["Findings", "Interactions", "Seat views", "Coverage"]) {
      await page.getByRole("button", { name: tab, exact: true }).click();
      if (tab === "Seat views") {
        await page.locator("#detail img").evaluate((img) => img.decode());
        assert.equal(await page.locator("#list button").count(), 42);
      }
      if (tab !== "Findings") assert(await page.locator("#detail").innerText());
    }
    assert.deepEqual(errors, []);
    console.log("Offline viewer verified", coverage);
  } finally {
    await browser.close();
  }
}

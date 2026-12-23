import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({ preview: { host: "127.0.0.1", port: 4181, strictPort: true } });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 780 }, hasTouch: true });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  await p.goto(new URL(`?library=studio&rev=${sha}`, site).href);
  await p.getByRole("heading", { name: "Studio", exact: true }).waitFor();
  const original = await p.evaluate(() => {
    localStorage.setItem("gtfm.course-studio.1.pinned", JSON.stringify(["log", "iron drum"]));
    localStorage.setItem("chibinauts.press.1.replyWish", JSON.stringify("tiny crate"));
    localStorage.setItem("chibinauts.fieldbook.2.proof0.0", "[3758]");
    localStorage.setItem("gtfm.match-seat.EXAMPLE", "private");
    return { ...localStorage };
  });
  const download = p.waitForEvent("download");
  await p.getByRole("button", { name: "Export progress" }).click();
  const bytes = await readFile(await (await download).path());
  assert(!bytes.toString().includes("private"));
  const parsed = JSON.parse(bytes);
  assert.deepEqual(parsed.records.map((r) => r.kind).sort(), ["pins", "proof", "reply"]);
  const upload = p.getByLabel("Preview progress file");
  const file = { name: "progress.json", mimeType: "application/json", buffer: bytes };
  await upload.setInputFiles(file);
  const panel = p.locator("#transferPreview");
  await expect(panel).toContainText("3 records");
  await expect(panel).toContainText("Archived times");
  await expect(panel).toContainText("tiny crate");
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.getByRole("button", { name: "Cancel preview" }).click();
  await expect(panel).toBeHidden();
  await upload.setInputFiles(file);
  await expect(panel).toBeVisible();
  await upload.setInputFiles({
    ...file,
    buffer: Buffer.from(JSON.stringify({ ...parsed, version: 999 })),
  });
  await expect(panel).toBeHidden();
  await expect(p.locator("#transferStatus")).toContainText("Could not preview");
  assert.deepEqual(await p.evaluate(() => ({ ...localStorage })), original);
  assert.deepEqual(errors, []);
  console.log(
    "H23",
    sha,
    "export, private-key exclusion, preview, cancellation and future file refusal passed",
  );
} finally {
  await browser.close();
  await server?.close();
}

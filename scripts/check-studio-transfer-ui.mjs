import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({ preview: { host: "127.0.0.1", port: 4181, strictPort: true } });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const { sha, product, upstream } = await (
  await fetch(new URL("build.json", site), { cache: "no-store" })
).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
if (process.env.RELEASE_UPSTREAM) assert.equal(upstream, process.env.RELEASE_UPSTREAM);
assert(["GTFM_Party", "Chibinauts"].includes(product));
const alternate = product === "Chibinauts" ? "GTFM_Party" : "Chibinauts";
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
  // A real shared course, one collision and a source-only reply. Keep the
  // destination proof separate from the archive, even after a reload.
  const pins = "gtfm.course-studio.1.pinned";
  const slot = "gtfm.course-studio.1.slot0";
  const proof = "chibinauts.fieldbook.2.proof0.0";
  const course = "#race=7.%5B6%2Cnull%2C%5B%5D%2Cfalse%2C0%5D";
  const transfer = {
    ...file,
    buffer: Buffer.from(
      JSON.stringify({
        ...parsed,
        records: [
          ...parsed.records,
          {
            kind: "scene",
            key: slot,
            raw: JSON.stringify({ format: "shared-race-link", title: "First crossing", course }),
          },
        ],
      }),
    ),
  };
  const dst = await browser.newPage({ viewport: { width: 360, height: 780 }, hasTouch: true });
  dst.on("pageerror", (error) => errors.push(error.message));
  await dst.goto(new URL("?library=studio", site).href);
  await expect(dst.locator("html")).toHaveAttribute("data-presentation", product);
  await dst.evaluate((key) => localStorage.setItem(key, JSON.stringify(["plank"])), pins);
  const selector = dst.getByLabel("Preview progress file");
  const choice = dst.locator("#transferPreview select");
  const apply = dst.getByRole("button", { name: "Apply import" });
  const review = dst.getByRole("button", { name: "Review import" });
  const info = dst.locator("#transferStatus");
  await selector.setInputFiles(transfer);
  await expect(review).toBeDisabled();
  await choice.selectOption("both");
  await review.click();
  await dst.getByRole("button", { name: "Back to choices" }).click();
  assert.deepEqual(await dst.evaluate(() => ({ ...localStorage })), { [pins]: '["plank"]' });
  await review.click();
  await dst.evaluate((key) => localStorage.setItem(key, '["cork"]'), pins);
  await apply.click();
  await expect(info).toContainText(/changed/i);
  assert.deepEqual(await dst.evaluate(() => ({ ...localStorage })), { [pins]: '["cork"]' });
  await selector.setInputFiles(transfer);
  await choice.selectOption("both");
  await review.click();
  await apply.click();
  await expect(info).toContainText("Import complete");
  await dst.reload();
  const data = await dst.evaluate(() => ({ ...localStorage }));
  assert.equal(data[proof], undefined);
  assert.equal(data["gtfm.transfer.1.proof0.0"], "[3758]");
  assert.equal(data["gtfm.transfer.1.pending"], undefined);
  assert.deepEqual(JSON.parse(data[pins]), ["cork", "log", "iron drum"]);
  assert.equal(JSON.parse(data[slot]).course, course);
  await selector.setInputFiles(transfer);
  await expect(dst.locator("#transferPreview")).toContainText("Already saved");
  await expect(review).toBeDisabled();
  await dst.getByRole("link", { name: "Main menu" }).click();
  await dst.locator("#homeSettings").click();
  await dst.getByRole("combobox", { name: "Presentation", exact: true }).selectOption(alternate);
  await dst.getByRole("button", { name: "Apply", exact: true }).click();
  await dst.getByRole("link", { name: "First crossing" }).click();
  await expect(dst.locator("p[role=status]")).toContainText("Shared course");
  await expect(dst.locator("html")).toHaveAttribute("data-presentation", alternate);
  assert.notEqual(await dst.locator("html").getAttribute("data-presentation"), product);
  assert.equal(new URL(dst.url()).hash, course);
  // Interrupt a preferences transaction after its first write. The restored
  // device style must be the very first one read on the next page.
  await dst.evaluate(async (presentation) => {
    const key = "gtfm.preferences.1";
    const before = localStorage.getItem(key);
    const after = JSON.stringify({ ...JSON.parse(before), presentation });
    const changes = [{ key, before, after }];
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify(changes)),
    );
    localStorage.setItem(
      "gtfm.transfer.1.pending",
      JSON.stringify({ version: 1, changes, digest: [...new Uint8Array(digest)] }),
    );
    localStorage.setItem(key, after);
  }, product);
  await dst.goto(site.href);
  await dst.locator("#raceRoom").waitFor();
  await expect(dst.locator("html")).toHaveAttribute("data-presentation", alternate);
  assert.equal(await dst.evaluate(() => localStorage.getItem("gtfm.transfer.1.pending")), null);
  const archived = await dst.evaluate(() => {
    localStorage.setItem("gtfm.transfer.1.pending", "broken");
    return { ...localStorage };
  });
  await dst.reload();
  await expect(dst.locator("#raceRoom")).toBeVisible();
  await expect(dst.locator("#raceRoom")).toContainText("temporary");
  await dst.click("#homeSettings");
  await dst.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(dst.locator("#displaySettings")).toContainText("session");
  await dst.getByRole("button", { name: "Close", exact: true }).click();
  await dst.getByRole("link", { name: "Studio library" }).click();
  await expect(dst.locator("main")).toContainText("temporary");
  await expect(dst.getByRole("link", { name: "Reopen scene" })).toHaveCount(0);
  assert.deepEqual(await dst.evaluate(() => ({ ...localStorage })), archived);
  assert.deepEqual(errors, []);
  console.log(
    "H24",
    sha,
    "choice, cancel, stale refusal, keep both, archival time, repeat import, replay passed",
  );
} finally {
  await browser.close();
  await server?.close();
}

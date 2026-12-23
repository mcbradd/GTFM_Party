import assert from "node:assert/strict";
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
const errors = [];
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(10000);
  const heading = (name) => p.getByRole("heading", { name, exact: true, level: 1 });
  const link = (name) => p.getByRole("link", { name, exact: true });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  async function open(name) {
    await p.goto(new URL(`?library=${name.toLowerCase()}&rev=${sha}`, site).href);
    await heading(name).waitFor();
    await expect(p.locator("#raceRoom")).toHaveCount(0);
    await link("Main menu").click();
    await p.locator("#raceRoom").waitFor();
    await link(name === "Studio" ? "Studio library" : name).click();
    await heading(name).waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    );
  }
  async function scene() {
    await p.waitForURL(/\?studio.*#race=/);
    await expect(p.locator("p[role=status]")).toContainText("Shared course");
  }
  for (const [width, height] of [
    [1280, 800],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height });
    if (width === 320) {
      await p.goto(site.href);
      await p.click("#homeSettings");
      await p.getByRole("combobox", { name: "Presentation", exact: true }).selectOption(alternate);
      await btn("Apply").click();
    }
    const style = width === 320 ? alternate : product;
    await open("Fieldbook");
    await expect(p.locator("html")).toHaveAttribute("data-presentation", style);
    const station = p.getByLabel("Settlement");
    const ids = new Set();
    for (let i = 0; i < 8; i++) {
      await station.selectOption({ index: i });
      const attempts = link("Attempt challenge");
      await expect(attempts).toHaveCount(6);
      for (const href of await attempts.evaluateAll((list) => list.map((a) => a.href))) {
        const u = new URL(href);
        assert.match(u.hash, /^#race=/);
        ids.add(u.searchParams.get("commission"));
      }
    }
    assert.equal(ids.size, 48);
    await expect(p.locator("main")).toContainText("0 of 48");
    await link("Attempt challenge").first().click();
    await scene();
    await open("Studio");
    await p
      .getByLabel("Import scene JSON")
      .setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from("{}") });
    await expect(p.getByRole("status")).toContainText("recognized");
    await btn("Open template").click();
    await scene();
    await open("Index");
    const field = p.getByLabel("Look up");
    await field.fill("");
    await expect(btn("Pin phrase").first()).toBeDisabled();
    await field.fill("iron drum");
    await btn("Pin phrase").first().click();
    await p.reload();
    await expect(btn("iron drum")).toBeVisible();
    await btn("iron drum").click();
    await btn("Try in Studio").first().click();
    await scene();
    await open("Guide");
    await btn("Try a log").click();
    await btn("Try a cork").click();
    await expect(p.locator("main")).toContainText("first");
    await open("Community");
    const answer = p.getByLabel("Wish answer");
    await answer.fill("");
    await expect(btn("Try in Studio").first()).toBeDisabled();
    await answer.fill("wooden ladder");
    await btn("Try in Studio").first().click();
    await scene();
    await p.goBack();
    await p.reload();
    await expect(answer).toHaveValue("wooden ladder");
    await expect(p.locator("html")).toHaveAttribute("data-presentation", style);
    console.log(
      "H21",
      sha,
      width,
      "five library routes, 48 commission links, trials, pins and replies passed",
    );
  }
  await p.goto(new URL("?library=unknown", site).href);
  await p.locator("#raceRoom").waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}

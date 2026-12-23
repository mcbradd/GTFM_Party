import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { preview } from "vite";

const server = process.env.SITE
  ? undefined
  : await preview({
      preview: {
        host: "127.0.0.1",
        port: Number(process.env.PREVIEW_PORT ?? 4195),
        strictPort: true,
      },
    });
const site = new URL(process.env.SITE ?? server.resolvedUrls.local[0]);
const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ hasTouch: true });
  page.setDefaultTimeout(7000);
  const peers = [];
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.routeWebSocket(/.*/, (socket) => peers.push(socket.url()));
  const menu = page.locator("#raceRoom .homeExplore");
  const link = (name) => page.getByRole("link", { name, exact: true });
  const save = page.getByRole("button", { name: "Save scene", exact: true });
  async function home() {
    await link("Home").click();
    await expect(menu).toBeVisible();
    await expect(page).toHaveURL(site.href);
  }
  await page.goto(site.href);
  await menu.getByRole("button", { name: "Sandbox" }).click({ trial: true });
  await link("Studio").click();
  await save.click();
  await page.getByRole("button", { name: "Saved scenes" }).click();
  const saved = new URL(await link("Open Studio slot 1").getAttribute("href"), site);
  assert.match(saved.href, /\?studio#race=.+/);
  await page.keyboard.press("Escape");
  await home();
  await link("Studio slot 1").click();
  await expect(page).toHaveURL(saved.href);
  await expect(page.locator("p[role=status]")).toContainText("Shared course");
  await home();
  await expect(menu).toContainText("Archive");
  await link("Classic").click();
  await expect(page.locator("#menu")).toBeVisible();
  await home();

  for (const [label, query, draft] of [
    ["Building", "?object=building", "building"],
    ["Shirt", "?object=shirt", "shirt"],
    ["Rubberized crate", "?adjective=rubberized", "rubberized crate"],
  ]) {
    await link(label).click();
    await expect(page).toHaveURL(new URL(query, site).href);
    await expect(page.getByLabel("Course piece")).toHaveValue(draft);
    await expect(page.locator("#raceRoom")).toHaveCount(0);
    await home();
  }

  for (const [control, chunk, target] of [
    ["Studio slot 1", /\/assets\/party-[\w-]+\.js$/, saved],
    ["Classic", /\/assets\/classic-[\w-]+\.js$/, new URL("?classic", site)],
  ]) {
    // The module preload and import may each request this bundle.
    await page.route(chunk, (route) => route.abort());
    await link(control).click();
    await expect(link("Home")).toBeVisible();
    const retry = page.getByRole("button", { name: "Retry" });
    await expect(retry).toBeVisible();
    await page.unroute(chunk);
    await retry.click();
    await expect(page).toHaveURL(target.href);
    if (control === "Classic") await expect(page.locator("#menu")).toBeVisible();
    else await expect(page.locator("p[role=status]")).toContainText("Shared course");
    await home();
  }

  await page.setViewportSize({ width: 320, height: 568 });
  await page.reload();
  await expect(menu).toBeVisible();
  assert.ok(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  for (const a of await menu.getByRole("link").all()) {
    await a.click({ trial: true });
    assert.ok((await a.boundingBox()).height >= 44);
  }
  for (const [tool, selector] of [
    ["Studio", ".item-keys"],
    ["Shirt", "#rotateDevice"],
    ["Classic", "#rotate"],
  ]) {
    await link(tool).tap();
    await expect(page.locator(selector)).toBeVisible();
    await home();
  }
  assert.deepEqual(peers, []);
  assert.deepEqual(errors, []);
  console.log("H08", sha, "Studio, archive, previews, retry and Home passed");
} finally {
  await browser.close();
  await server?.close();
}

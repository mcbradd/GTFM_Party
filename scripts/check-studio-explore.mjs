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
  const page = await browser.newPage();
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
  assert.deepEqual(peers, []);
  assert.deepEqual(errors, []);
  console.log("H08", sha, "Saved Studio layout reopened from Explore");
} finally {
  await browser.close();
  await server?.close();
}

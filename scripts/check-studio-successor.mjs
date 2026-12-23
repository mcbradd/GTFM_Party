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
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
try {
  const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
  if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
  async function player() {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      const peers = new Set();
      const original = RTCPeerConnection.prototype.setRemoteDescription;
      RTCPeerConnection.prototype.setRemoteDescription = function (...args) {
        peers.add(this);
        return original.apply(this, args);
      };
      window.readyLinks = () => [...peers].filter((p) => p.connectionState === "connected").length;
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(20000);
    const loaded = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await page.goto(new URL(`?online&rev=${sha}`, site).href);
    assert((await (await loaded).text()).includes(sha));
    return page;
  }
  const [host, ...guests] = await Promise.all(Array.from({ length: 6 }, player));
  await host.getByLabel("Atlas route").selectOption({ label: "The Night Exchange" });
  await host.getByRole("button", { name: "Host a match" }).click();
  const output = host.locator("#raceRoom output");
  await output.filter({ hasText: "Share code" }).waitFor();
  const code = (await output.innerText()).split(" ")[2];
  async function join(page, name) {
    await page.getByLabel("Room code").fill(code);
    await page.getByRole("button", { name, exact: true }).click();
  }
  await Promise.all(guests.map((page) => join(page, "Join")));
  const ids = await Promise.all(
    guests.map(async (page) => {
      await page.locator("time").filter({ hasText: /^↑/ }).waitFor();
      return (await page.innerText("h1")).split(" · ").at(-1);
    }),
  );
  assert.deepEqual([...ids].sort(), ["P2", "P3", "P4", "P5", "P6"]);

  const successor = guests[ids.indexOf("P2")];
  const draft = guests[ids.indexOf("P5")].getByLabel("Your crossing");
  await Promise.all(guests.map((p) => p.waitForFunction(() => window.readyLinks() === 5)));
  await draft.fill("private draft");
  const stamp = performance.now();
  await host.close();
  await Promise.all(
    guests.map(async (p, i) => {
      const notice = p.locator("#authorityNotice");
      await expect(notice).toContainText("P2", { timeout: 12900 });
      await expect(notice).toContainText("P1", { timeout: 300 });
      await expect(notice).toBeInViewport();
      assert(performance.now() - stamp <= 13000);
      await expect(p.locator("h1")).toContainText(ids[i]);
      await expect(p.locator("#inspectTerrain")).toContainText("Seed 1008");
      await expect(p.locator("#raceRecap")).toHaveCount(0);
      await expect(p.locator("section article").first()).toContainText("P1 · CPU");
      await expect(p.getByLabel("Your crossing")).toBeVisible();
    }),
  );
  await expect(draft).toHaveValue("private draft");
  console.log(
    "G06d3",
    sha,
    "independent seats, retained course and draft, five survivors elected P2 in",
    Math.round(performance.now() - stamp),
    "ms",
  );
  for (const [who, word] of [
    ["P2", "equip wheel"],
    ["P6", "equip wings"],
  ]) {
    const p = guests[ids.indexOf(who)];
    const field = p.getByLabel("Your crossing");
    await field.fill(word);
    await field.press("Enter");
    await expect(field).toHaveValue("");
    await expect(p.locator("#raceGoal")).toContainText("Made 1");
  }
  const tables = await Promise.all(
    guests.map(async (p) => {
      await p.locator("p[role=status]").filter({ hasText: "Settled" }).waitFor({ timeout: 115000 });
      if (p === successor) await expect(p.locator("#go")).toBeEnabled();
      else await expect(p.locator("#go")).toBeHidden();
      return p.locator("section article").allInnerTexts();
    }),
  );
  for (const table of tables) assert.deepEqual(table, tables[0]);
  assert(tables[0].length === 6 && tables[0].some((row) => row.includes("#1 ")));
  await successor.click("#go");
  await Promise.all(guests.map((p) => p.locator("time").filter({ hasText: /^↑/ }).waitFor()));
  assert.deepEqual(errors, []);
  console.log(
    "G06d3",
    sha,
    "former host covered, first and last surviving racers built, one result and one advance",
  );
} finally {
  await browser.close();
  await server?.close();
}

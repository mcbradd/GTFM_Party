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
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(20000);
    const loaded = page.waitForResponse((r) => /\/assets\/party-[\w-]+\.js$/.test(r.url()));
    await page.goto(new URL(`?online&rev=${sha}`, site).href);
    assert((await (await loaded).text()).includes(sha));
    return page;
  }
  const [host, ...guests] = await Promise.all(Array.from({ length: 6 }, player));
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
  const [leaving, lost, silent, ...rest] = guests;
  const active = [host, ...rest];
  const covered = async (p, i) => {
    await expect(p.locator("header strong")).toContainText(/CPU/);
    await expect(p.locator("section article").nth(Number(ids[i].slice(1)) - 1)).toContainText(
      `${ids[i]} · CPU`,
    );
  };
  // Reload while all five rivals remain active. The host must still
  // show this seat in CPU control until its owner explicitly takes over.
  await lost.reload();
  const reclaim = lost.getByRole("button", { name: "Resume", exact: true });
  await reclaim.waitFor();
  await Promise.all([host, leaving, silent, ...rest].map((page) => covered(page, 1)));
  await expect(lost.getByLabel("Your crossing")).toBeHidden();
  await reclaim.click();
  await expect(lost.getByLabel("Your crossing")).toBeVisible();
  await expect(host.locator("header strong")).not.toContainText(/CPU/);
  await leaving.keyboard.press("Escape");
  await leaving.locator("#roomExit button[value=leave]").click();
  await expect(leaving.getByRole("button", { name: "Host a match" })).toBeVisible();
  await Promise.all(active.map((page) => covered(page, 0)));
  await lost.goto("about:blank");
  await Promise.all(active.map((page) => covered(page, 1)));
  // This client keeps its transport open but sends no further messages.
  await silent.evaluate(() => {
    RTCDataChannel.prototype.send = () => {};
  });
  await Promise.all(active.map((page) => covered(page, 2)));
  await expect(silent.locator("#retryRoom")).toBeVisible();
  await silent.locator("#retryRoom").click();
  const resume = silent.getByRole("button", { name: "Resume", exact: true });
  await resume.waitFor();
  await expect(silent.locator("#raceRoom output")).toContainText(ids[2]);
  await expect(silent.getByLabel("Your crossing")).toBeHidden();
  const watcher = await player();
  await join(watcher, "Watch");
  await watcher.locator("#raceRoom").waitFor({ state: "hidden" });
  for (let i = 0; i < 3; i++) await covered(watcher, i);
  await join(leaving, "Join");
  await expect(leaving.locator("#raceRoom output")).toContainText("Room already playing");
  const tables = await Promise.all(
    [...active, watcher].map(async (page) => {
      await page
        .locator("p[role=status]")
        .filter({ hasText: "Settled" })
        .waitFor({ timeout: 115000 });
      return page.locator("section article").allInnerTexts();
    }),
  );
  for (const table of tables) assert.deepEqual(table, tables[0]);
  assert(tables[0].length === 6 && tables[0].some((v) => v.includes("#1 ")));
  await expect(host.locator("#go")).toBeEnabled();
  // Retain the seat in review through the phase change. Acknowledgement
  // belongs to the current players, never a returning or expired wire.
  await expect(silent.locator("#raceRoom output")).toContainText("Result");
  await resume.click();
  await expect(silent.locator("#raceRoom")).toBeHidden();
  assert.deepEqual(await silent.locator("section article").allInnerTexts(), tables[0]);
  await silent.reload();
  await resume.waitFor();
  await resume.click();
  await expect(silent.locator("#raceRoom")).toBeHidden();
  assert.deepEqual(await silent.locator("section article").allInnerTexts(), tables[0]);
  await lost.goto(new URL(`?online&action=join&code=${code}`, site).href);
  await expect(lost.locator("#raceRoom output")).toContainText("Room already playing", {
    timeout: 15000,
  });
  await host.click("#go");
  await silent.locator("time").filter({ hasText: /^↑/ }).waitFor();
  await expect(silent.getByLabel("Your crossing")).toBeVisible();
  assert.deepEqual(errors, []);
  console.log(
    "G05b/c",
    sha,
    "six-seat Resume, leave, close, silence, three substitutes, Watch, settled result, repeated and expired claims",
  );
} finally {
  await browser.close();
  await server?.close();
}
